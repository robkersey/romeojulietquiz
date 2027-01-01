import assert from "node:assert/strict";
import { test } from "node:test";
import { QUOTES, getQuote } from "../src/content/quotes";
import { addDays, applyOutcome, buildPayload, gapSegments, newProgress, pickLayers, pickNext, promptFor, streak, today, type Layer, type Progress } from "../src/lib/engine";
import { markSpeaker, markTechnique, markWording, tokens } from "../src/lib/marking";

const D = "2027-01-01";
const w = (id: string, a: string) => markWording(a, [getQuote(id).quote, ...getQuote(id).alsoAccept]);

test("every quote, variant, speaker and technique in the bank marks as correct", () => {
  for (const q of QUOTES) {
    for (const v of [q.quote, ...q.alsoAccept]) assert.ok(w(q.id, v).correct, `${q.id}: ${v}`);
    for (const s of [q.speaker, ...q.speakerAliases]) assert.ok(markSpeaker(s, q), `${q.id}: ${s}`);
    for (const t of [q.technique, ...q.techniqueAliases]) assert.equal(markTechnique(t, q), "correct", `${q.id}: ${t}`);
    gapSegments(q);
  }
});
test("no wrong option is accepted", () => {
  for (const q of QUOTES) {
    for (const v of q.wrong.wording) assert.ok(!w(q.id, v).correct, v);
    for (const v of q.wrong.speaker) assert.ok(!markSpeaker(v, q), v);
    for (const v of q.wrong.technique) assert.notEqual(markTechnique(v, q), "correct", v);
  }
});
test("spelling, capitals and punctuation are forgiven; slips are reported", () => {
  assert.deepEqual(w("Q1", "a pair of star crossed lovers"), { correct: true, slips: [], missed: [] });
  const r = w("Q5", "A PLAUGE on both your houses!");
  assert.ok(r.correct);
  assert.deepEqual(r.slips, [{ typed: "plauge", target: "plague" }]);
  assert.ok(w("Q2", "i am fortunes fool").correct);
  assert.ok(w("Q6", "what drawn and talk of piece i hate the word").correct);
});
test("missing, extra, swapped and look-alike words are wrong", () => {
  assert.deepEqual(w("Q1", "a pair of lovers").missed, ["star", "crossed"]);
  assert.ok(!w("Q2", "I am a fortune's fool").correct);
  assert.ok(!w("Q7", "slow and wisely they stumble that run fast").correct);
  assert.ok(!w("Q4", "O she doth teach the touches to burn bright").correct);
  assert.ok(!w("Q6", "what drawn and talk of peace I hate the world").correct);
  assert.ok(!w("Q3", "").correct);
});
test("speaker and technique answers", () => {
  assert.ok(markSpeaker("friar lawrence", getQuote("Q7")));
  assert.ok(markSpeaker("Romeo, after killing him", getQuote("Q2")));
  assert.ok(!markSpeaker("Romeo and Juliet", getQuote("Q3")));
  assert.ok(!markSpeaker("", getQuote("Q3")));
  assert.equal(markTechnique("its a similie", getQuote("Q3")), "correct");
  assert.equal(markTechnique("metaphor, simile, hyperbole, personification", getQuote("Q3")), "wrong");
  assert.equal(markTechnique("sibilance", getQuote("Q3")), "ask");
  assert.equal(markTechnique("", getQuote("Q3")), "wrong");
});
test("levels go up when clean, stay when assisted, drop when wrong", () => {
  const p = { ...newProgress("Q1"), level: 2 };
  assert.equal(applyOutcome(p, "clean", D).level, 3);
  assert.equal(applyOutcome(p, "assisted", D).level, 2);
  assert.equal(applyOutcome(p, "wrong", D).level, 1);
  assert.equal(applyOutcome(newProgress("Q1"), "wrong", D).level, 1);
});
test("mastery takes three dates, then reviews at 7, 14, 30, 30 days", () => {
  let p: Progress = { ...newProgress("Q1"), level: 4 };
  p = applyOutcome(p, "clean", D);
  p = applyOutcome(p, "clean", D);
  assert.equal(p.mastery_days, 1);
  p = applyOutcome(p, "assisted", addDays(D, 1));
  assert.equal(p.mastery_days, 1);
  p = applyOutcome(applyOutcome(p, "clean", addDays(D, 1)), "clean", addDays(D, 2));
  assert.ok(p.mastered);
  assert.equal(p.next_review, "2027-01-10");
  assert.equal(applyOutcome(p, "wrong", addDays(D, 3)), p);
  const gaps = [];
  for (let i = 0; i < 3; i++) gaps.push((p = applyOutcome(p, "clean", p.next_review!)).gap_days);
  assert.deepEqual(gaps, [14, 30, 30]);
  const failed = applyOutcome(p, "wrong", p.next_review!);
  assert.deepEqual([failed.mastered, failed.level, failed.mastery_days], [false, 3, 0]);
});
test("question order: due reviews, then dropped quotes, then lowest level; never twice in a row", () => {
  const ps = QUOTES.map((q) => ({ ...newProgress(q.id), level: 3 }));
  ps[4] = { ...ps[4], mastered: true, next_review: D };
  ps[2].went_down = true;
  ps[6].level = 1;
  assert.equal(pickNext(ps, [], D).quote_id, "Q5");
  assert.equal(pickNext(ps, [{ quote_id: "Q5", correct: true }], D).quote_id, "Q3");
  const asked = ["Q5", "Q3"].map((quote_id) => ({ quote_id, correct: true }));
  assert.equal(pickNext(ps, asked, D).quote_id, "Q7");
  const missed = [{ quote_id: "Q1", correct: false }, { quote_id: "Q5", correct: true }, { quote_id: "Q3", correct: true }];
  assert.equal(pickNext(ps, missed, D).quote_id, "Q1");
  for (let run = 0; run < 200; run++) {
    const h: { quote_id: string; correct: boolean }[] = [];
    for (let i = 0; i < 10; i++) {
      const id = pickNext(ps, h, D).quote_id;
      assert.notEqual(id, h.at(-1)?.quote_id);
      h.push({ quote_id: id, correct: Math.random() > 0.5 });
    }
  }
});
test("prompts and cues never contain the answer being tested", () => {
  const all: Layer[] = ["W", "S", "T", "E"];
  for (const q of QUOTES) {
    const has = (text: string, phrase: string) => tokens(text).join(" ").includes(tokens(phrase).join(" "));
    assert.ok(!has(promptFor(q, 1, ["W"]), q.quote) && !has(promptFor(q, 3, ["W", "T"]), q.quote));
    assert.ok(!has(promptFor(q, 1, ["S"]), q.speaker) && !has(promptFor(q, 2, ["W", "S"]), q.speaker));
    assert.ok(!has(promptFor(q, 4, all), q.quote) && !has(promptFor(q, 4, all), q.speaker.replace("The ", "")), q.id);
    for (const g of q.gapWords) assert.ok(!gapSegments(q).some((s) => "text" in s && has(s.text, g)), `${q.id} ${g}`);
    const p = buildPayload(q, 1, "W");
    assert.equal(p.options![p.right!], q.quote);
    assert.equal(new Set(p.options).size, 4);
  }
  assert.deepEqual(pickLayers(1, { W: 1, S: 1, E: 1 }), ["T"]);
  assert.deepEqual(pickLayers(4, {}), all);
});
test("dates use UK time, and streaks survive until the end of the next day", () => {
  assert.equal(today(new Date("2027-07-01T23:30:00Z")), "2027-07-02");
  assert.equal(streak([D, addDays(D, -1), addDays(D, -3)], D), 2);
  assert.equal(streak([addDays(D, -1)], D), 1);
  assert.equal(streak([addDays(D, -2)], D), 0);
});
