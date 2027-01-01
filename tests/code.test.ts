import assert from "node:assert/strict";
import { test } from "node:test";
import { normaliseCode } from "../src/lib/code";

test("setup codes survive phone keyboards and copy-paste", () => {
  const want = normaliseCode("don't tell-tybalt 99");
  for (const typed of ["Don’t tell-tybalt 99 ", "don't  tell–tybalt 99\n", '"don\'t tell-tybalt 99"', "DON'T TELL--TYBALT 99"]) assert.equal(normaliseCode(typed), want, typed);
  assert.notEqual(normaliseCode("dont tell-tybalt 99"), want);
  assert.equal(normaliseCode(" \n"), "");
});
