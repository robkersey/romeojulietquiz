/**
 * The quote bank and answer key. Import it from server code only.
 *
 * To add a quote: copy an entry, give it the next free id, fill in every field, then run
 * `npm run wordlist` and `npm test`. Never renumber or reuse an id: saved progress refers to them.
 */
export interface Quote {
  id: string;
  quote: string;
  /** Other wordings that count as fully correct. */
  alsoAccept: string[];
  speaker: string;
  speakerAliases: string[];
  where: string;
  theme: string;
  technique: string;
  /** Equally correct techniques (any spelling of these, plus the main one, is accepted). */
  techniqueAliases: string[];
  effect: string;
  gapWords: string[];
  /** Level 4 cue: points to the moment without naming the speaker or using the quote's words. */
  cue: string;
  /** Level 1 wrong options. None of them may be arguably right. */
  wrong: { wording: string[]; speaker: string[]; technique: string[]; effect: string[] };
  /** Level 1 right option for "what does it show?" */
  effectShort: string;
  hints: { W: string; S: string; T: string; E: string };
}

export const QUOTES: Quote[] = [
  {
    id: "Q1",
    quote: "A pair of star-crossed lovers",
    alsoAccept: ["A pair of star-cross'd lovers"],
    speaker: "The Chorus",
    speakerAliases: ["chorus"],
    where: "in the Prologue",
    theme: "Fate",
    technique: "Metaphor (astrological imagery)",
    techniqueAliases: ["metaphor", "astrological imagery", "star imagery", "celestial imagery", "foreshadowing"],
    effect:
      "Their deaths are predetermined by the stars, so the audience knows the ending from the start. This creates dramatic irony and makes the lovers seem powerless against fate.",
    gapWords: ["pair", "star-crossed", "lovers"],
    cue: "The Fate quote from the Prologue",
    wrong: {
      wording: ["A pair of star-struck lovers", "A couple of star-crossed lovers", "A pair of star-crossed enemies"],
      speaker: ["Friar Laurence", "Romeo", "Prince Escalus"],
      technique: ["Simile", "Onomatopoeia", "Rhetorical question"],
      effect: [
        "The lovers are proud of being famous in Verona",
        "The lovers can change their future if they try",
        "The families have agreed to end their quarrel",
      ],
    },
    effectShort: "The lovers are doomed, and fate controls them",
    hints: {
      W: "Think of the night sky: the stars are working against them.",
      S: "This is spoken before any of the main characters come on stage.",
      T: "They are not literally crossed by stars. What do we call describing one thing as another?",
      E: "Who or what decides how their story ends, and when does the audience find out?",
    },
  },
  {
    id: "Q2",
    quote: "I am fortune's fool",
    alsoAccept: ["O, I am fortune's fool"],
    speaker: "Romeo",
    speakerAliases: ["romeo", "romeo montague"],
    where: "straight after killing Tybalt (Act 3 Scene 1)",
    theme: "Fate",
    technique: "Personification (of Fortune)",
    techniqueAliases: ["personification", "metaphor", "alliteration"],
    effect:
      "Romeo sees himself as the plaything or victim of fate rather than responsible for his own actions. Fortune is in control and he is its \"fool\".",
    gapWords: ["fortune's", "fool"],
    cue: "The Fate quote spoken just after Tybalt is killed",
    wrong: {
      wording: ["I am fate's fool", "I am fortune's slave", "I was fortune's fool"],
      speaker: ["Mercutio", "Benvolio", "Paris"],
      technique: ["Simile", "Onomatopoeia", "Rhetorical question"],
      effect: [
        "Romeo is proud that he has won the fight",
        "Romeo thinks he is going to become rich",
        "Romeo accepts that it was all his own fault",
      ],
    },
    effectShort: "Romeo feels he is a victim that fate is playing with",
    hints: {
      W: "He names luck as if it were a person, and calls himself its plaything.",
      S: "He has just killed Tybalt.",
      T: "Fortune is treated as if it were a person who can own a fool.",
      E: "Does he blame himself for what happened, or something else?",
    },
  },
  {
    id: "Q3",
    quote: "My bounty is as boundless as the sea",
    alsoAccept: [],
    speaker: "Juliet",
    speakerAliases: ["juliet", "juliet capulet"],
    where: "in the balcony scene (Act 2 Scene 2)",
    theme: "Love",
    technique: "Simile",
    techniqueAliases: ["simile", "natural imagery", "nature imagery", "sea imagery", "hyperbole", "exaggeration"],
    effect:
      "Juliet's love is limitless and generous, as vast and deep as the sea. It shows the depth and sincerity of her love for Romeo.",
    gapWords: ["bounty", "boundless", "sea"],
    cue: "The Love quote from the balcony scene",
    wrong: {
      wording: ["My bounty is as endless as the sea", "My beauty is as boundless as the sea", "My bounty is as boundless as the sky"],
      speaker: ["Romeo", "The Nurse", "Lady Capulet"],
      technique: ["Personification", "Rhetorical question", "Oxymoron"],
      effect: [
        "Juliet is afraid of travelling away from Verona",
        "Juliet wants Romeo to give her expensive gifts",
        "Juliet thinks her feelings will soon wash away",
      ],
    },
    effectShort: "Juliet's love is generous and has no limit",
    hints: {
      W: "She compares how much she has to give with the biggest, deepest thing she can think of.",
      S: "She is on a balcony, talking to Romeo.",
      T: "Look at the small word used twice to compare her bounty with the sea.",
      E: "What is the sea like, and what does that say about how much she loves him?",
    },
  },
  {
    id: "Q4",
    quote: "O, she doth teach the torches to burn bright",
    alsoAccept: ["she doth teach the torches to burn bright"],
    speaker: "Romeo",
    speakerAliases: ["romeo", "romeo montague"],
    where: "on first seeing Juliet at the Capulet ball (Act 1 Scene 5)",
    theme: "Love",
    technique: "Hyperbole",
    techniqueAliases: ["hyperbole", "exaggeration", "metaphor", "light imagery", "imagery of light", "personification"],
    effect:
      "Juliet's beauty outshines the torches; she is a source of light in the dark. It shows Romeo's instant, overwhelming attraction (love at first sight).",
    gapWords: ["teach", "torches", "burn", "bright"],
    cue: "The Love quote from the Capulet ball",
    wrong: {
      wording: [
        "O, she doth teach the candles to burn bright",
        "O, she doth tell the torches to burn bright",
        "O, she doth teach the torches to shine bright",
      ],
      speaker: ["Paris", "Mercutio", "Lord Capulet"],
      technique: ["Simile", "Onomatopoeia", "Rhetorical question"],
      effect: [
        "Romeo is worried that the ball is too dark",
        "Romeo is still in love with Rosaline that night",
        "Romeo thinks Juliet would make a good teacher",
      ],
    },
    effectShort: "Romeo is instantly dazzled by Juliet's beauty",
    hints: {
      W: "She is so bright that she could give lessons to the lights in the room.",
      S: "He has just seen Juliet for the first time.",
      T: "Could she really do this? He is going far beyond the truth to make a point.",
      E: "What is Juliet like next to the lights, and how quickly has he fallen for her?",
    },
  },
  {
    id: "Q5",
    quote: "A plague o' both your houses",
    alsoAccept: ["A plague on both your houses", "A plague a' both your houses"],
    speaker: "Mercutio",
    speakerAliases: ["mercutio"],
    where: "as he is dying, after Tybalt stabs him (Act 3 Scene 1)",
    theme: "Conflict / Violence",
    technique: "Curse",
    techniqueAliases: ["curse", "cursing", "metaphor", "repetition", "foreshadowing"],
    effect:
      "Mercutio blames both families and their feud for his death. The curse foreshadows the tragedy that then strikes both houses, and shows that the violence destroys people outside the two families too.",
    gapWords: ["plague", "both", "houses"],
    cue: "The Conflict / Violence quote from Act 3 Scene 1, just after a stabbing",
    wrong: {
      wording: ["A plague o' all your houses", "A poison o' both your houses", "A plague o' both your families"],
      speaker: ["Tybalt", "Benvolio", "Lord Capulet"],
      technique: ["Simile", "Onomatopoeia", "Oxymoron"],
      effect: [
        "Mercutio is warning that a real illness is coming",
        "Mercutio forgives both of the families before he dies",
        "Mercutio blames only Tybalt's family for the fight",
      ],
    },
    effectShort: "Mercutio blames both families' feud for his death",
    hints: {
      W: "He wishes a terrible disease on the two families.",
      S: "He is Romeo's close friend, and his name begins with M.",
      T: "He is wishing harm on people. What do we call that?",
      E: "Who does he blame, and what happens to them later in the play?",
    },
  },
  {
    id: "Q6",
    quote: "What, drawn, and talk of peace? I hate the word",
    alsoAccept: [],
    speaker: "Tybalt",
    speakerAliases: ["tybalt", "tybalt capulet"],
    where: "to Benvolio in the opening brawl (Act 1 Scene 1)",
    theme: "Individual vs Society",
    technique: "Rhetorical question",
    techniqueAliases: [
      "rhetorical question",
      "violent language",
      "aggressive language",
      "contrast",
      "juxtaposition",
      "antithesis",
    ],
    effect:
      "Tybalt scorns peace and is eager to fight. It shows his aggression and pride, and how the feud and family honour push individuals towards violence.",
    gapWords: ["drawn", "peace", "hate", "word"],
    cue: "The Individual vs Society quote from the opening brawl",
    wrong: {
      wording: [
        "What, armed, and talk of peace? I hate the word",
        "What, drawn, and speak of peace? I hate the word",
        "What, drawn, and talk of peace? I hate the thought",
      ],
      speaker: ["Mercutio", "Benvolio", "Sampson"],
      technique: ["Simile", "Onomatopoeia", "Personification"],
      effect: [
        "Tybalt wants everyone to put away their swords",
        "Tybalt is frightened of fighting the Montagues",
        "Tybalt does not understand what Benvolio said",
      ],
    },
    effectShort: "Tybalt despises peace and is eager to fight",
    hints: {
      W: "He mocks someone for holding a sword while asking for calm.",
      S: "He is Juliet's hot-headed cousin.",
      T: "He asks something but does not want an answer.",
      E: "How does he feel about peace, and what is pushing him to feel that way?",
    },
  },
  {
    id: "Q7",
    quote: "Wisely and slow. They stumble that run fast",
    alsoAccept: [],
    speaker: "Friar Laurence",
    speakerAliases: ["friar laurence", "friar lawrence", "friar", "laurence", "lawrence"],
    where: "advising Romeo (Act 2 Scene 3)",
    theme: "Youth vs Age",
    technique: "Proverb",
    techniqueAliases: ["proverb", "aphorism", "metaphor", "foreshadowing"],
    effect:
      "The Friar warns that rushing leads to mistakes. It contrasts the caution of the old with the impulsiveness of the young, and foreshadows the harm done by the lovers' haste.",
    gapWords: ["wisely", "slow", "stumble", "fast"],
    cue: "The Youth vs Age quote from Act 2 Scene 3",
    wrong: {
      wording: [
        "Wisely and slow. They fall that run fast",
        "Calmly and slow. They stumble that run fast",
        "Wisely and slow. They stumble that go fast",
      ],
      speaker: ["Lord Capulet", "The Nurse", "Benvolio"],
      technique: ["Simile", "Onomatopoeia", "Oxymoron"],
      effect: [
        "The Friar is angry about the fight with Tybalt",
        "The Friar thinks the young are wiser than the old",
        "The Friar wants Romeo to leave Verona quickly",
      ],
    },
    effectShort: "The Friar warns that rushing leads to mistakes",
    hints: {
      W: "It is advice about taking your time, and what happens to people who don't.",
      S: "He is a religious man who marries the couple.",
      T: "It sounds like a wise old saying.",
      E: "What goes wrong when people rush, and how do old and young differ here?",
    },
  },
];

const byId = new Map(QUOTES.map((q) => [q.id, q]));
export function getQuote(id: string): Quote {
  const q = byId.get(id);
  if (!q) throw new Error(`Unknown quote ${id}`);
  return q;
}
