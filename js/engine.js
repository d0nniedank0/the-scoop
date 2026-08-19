"use strict";
/* The Scoop engine — pure logic, no DOM. Node-testable.
   Careful: the export guard below is the ONLY place the module export
   machinery is referenced. */

var TOTAL = 24;

var FLAVORS = [
  { id: "vanilla",       name: "Vanilla",         tagline: "The Classic",            color: "#F2DFA8", deep: "#8A6D3B",
    weekend: "You take your weekends like everything else: unhurried, and exactly right.",
    topping: "a soft cloud of whipped cream",
    blurb: "You know what you like, and you like it because it's good, not because it's loud. Trends and chaos bounce right off you. People find you steady, and they're quietly grateful for it. You're not boring. You're the calm everyone else is trying to copy." },
  { id: "chocolate",     name: "Chocolate",       tagline: "The Bold",               color: "#7B4A2F", deep: "#3E2415",
    weekend: "You take your weekends the way you take decisions: fast, decisive, zero regrets.",
    topping: "a pour of hot fudge",
    blurb: "You feel things all the way down, and you'd rather burn bright than flicker politely. You say what you mean, even when it costs you — and people come to you when they want the truth, not comfort. Depth isn't a mood for you. It's the default." },
  { id: "strawberry",    name: "Strawberry",      tagline: "The Romantic",           color: "#F6B8C4", deep: "#A84A5E",
    weekend: "You take your weekends in full color, preferably with the people you love.",
    topping: "a single perfect cherry",
    blurb: "You remember the small kind things people did years ago. You fall for people faster than you'd like to admit, and you've stopped apologizing for being a hopeless romantic. The world could use more of your sweetness and none of your doubt." },
  { id: "mint_chip",     name: "Mint Chip",       tagline: "The Spark",              color: "#A5E8D3", deep: "#2E7D6B",
    weekend: "You take your weekends like a launchpad: new plans by Friday, new lore by Monday.",
    topping: "a shower of rainbow sprinkles",
    blurb: "You have at least three hobbies living rent-free in your head, and your friends describe your energy as \u201Ca lot\u201D — lovingly. You pick up interests the way other people pick up groceries. Life is a buffet of fresh and strange, and you intend to try every tray." },
  { id: "pistachio",     name: "Pistachio",       tagline: "The Connoisseur",        color: "#C9D9A0", deep: "#5C6B3A",
    weekend: "You take your weekends with intention: one perfect thing, savored slowly.",
    topping: "crushed honeycomb",
    blurb: "You'd rather have one perfect coffee than three okay ones, and small details done badly bother you for days. You're picky about your alone time and you guard it like treasure. What looks like fussiness to the world is just you, refusing to spend your life on the mediocre." },
  { id: "cookies_cream", name: "Cookies & Cream", tagline: "The Heart of the Party", color: "#E4D9C8", deep: "#5A4A38",
    weekend: "You take your weekends in a group — the more laughter, the better.",
    topping: "a mountain of cookie crumble",
    blurb: "You're the one who makes sure nobody at the party is left out, and your social battery runs on laughter. You collect friends the way other people collect vinyl — everywhere you go, with real fondness. Wherever you are, that's the good table." }
];

var ITEMS = [
  // vanilla
  { id: "v1", text: "When a plan changes at the last minute, I feel it in my bones.", flavor: "vanilla" },
  { id: "v2", text: "People always know exactly where they stand with me.", flavor: "vanilla" },
  { id: "v3", text: "I'm at my best when things are exactly where they should be.", flavor: "vanilla" },
  { id: "v4", text: "I get bored easily.", flavor: "vanilla", neg: true },
  // chocolate
  { id: "c1", text: "I'd rather feel everything intensely than feel nothing at all.", flavor: "chocolate" },
  { id: "c2", text: "I say what I mean, even when it costs me.", flavor: "chocolate" },
  { id: "c3", text: "People come to me when they need a straight answer — not a soft one.", flavor: "chocolate" },
  { id: "c4", text: "I keep my opinions to myself until I'm asked twice.", flavor: "chocolate", neg: true },
  // strawberry
  { id: "s1", text: "I remember small kind things people did for me years ago.", flavor: "strawberry" },
  { id: "s2", text: "I'm a hopeless romantic, and I've stopped apologizing for it.", flavor: "strawberry" },
  { id: "s3", text: "I get attached to people faster than I'd like to admit.", flavor: "strawberry" },
  { id: "s4", text: "I keep people at arm's length until I'm sure.", flavor: "strawberry", neg: true },
  // mint chip
  { id: "m1", text: "I have at least three hobbies living rent-free in my head.", flavor: "mint_chip" },
  { id: "m2", text: "My friends describe my energy as \u201Ca lot\u201D — lovingly.", flavor: "mint_chip" },
  { id: "m3", text: "I pick up new interests the way other people pick up groceries.", flavor: "mint_chip" },
  { id: "m4", text: "I like my weekends planned down to the hour.", flavor: "mint_chip", neg: true },
  // pistachio
  { id: "p1", text: "I'd rather have one perfect thing than three okay ones.", flavor: "pistachio" },
  { id: "p2", text: "Small details done badly bother me for days.", flavor: "pistachio" },
  { id: "p3", text: "I'm picky about my alone time, and I guard it.", flavor: "pistachio" },
  { id: "p4", text: "I don't particularly care where we eat.", flavor: "pistachio", neg: true },
  // cookies & cream
  { id: "cc1", text: "I'm the one who makes sure nobody at the party is left out.", flavor: "cookies_cream" },
  { id: "cc2", text: "My social battery runs on laughter.", flavor: "cookies_cream" },
  { id: "cc3", text: "I collect friends the way other people collect vinyl — fondly.", flavor: "cookies_cream" },
  { id: "cc4", text: "I'd honestly rather read alone than hang out with people.", flavor: "cookies_cream", neg: true }
];

function byId(id) {
  for (var i = 0; i < FLAVORS.length; i++) { if (FLAVORS[i].id === id) return FLAVORS[i]; }
  return null;
}

function validateAnswers(a) {
  if (!Array.isArray(a) || a.length !== TOTAL) throw new Error("score expects exactly " + TOTAL + " answers");
  for (var i = 0; i < a.length; i++) {
    var v = a[i];
    if (typeof v !== "number" || !isFinite(v) || Math.floor(v) !== v || v < 1 || v > 5)
      throw new Error("answer " + i + " is not an integer 1-5: " + v);
  }
}

function score(answers) {
  validateAnswers(answers);
  var sums = {};
  FLAVORS.forEach(function (f) { sums[f.id] = 0; });
  ITEMS.forEach(function (item, i) {
    var v = answers[i];
    sums[item.flavor] += item.neg ? (6 - v) : v;
  });
  var ranking = FLAVORS.map(function (f) {
    return { id: f.id, name: f.name, score: sums[f.id] };
  }).sort(function (a, b) {
    return (b.score - a.score) || (a.id < b.id ? -1 : 1);
  });
  var top = ranking[0], second = ranking[1];
  var gap = top.score - second.score;
  var mode = gap === 0 ? "tie" : (gap <= 2 ? "double" : "single");
  return {
    sums: sums, ranking: ranking,
    topId: top.id, secondId: second.id,
    topScore: top.score, secondScore: second.score,
    gap: gap, mode: mode, maxScore: 20
  };
}

function percentBars(sums) {
  var total = 0;
  FLAVORS.forEach(function (f) { total += sums[f.id]; });
  var out = {};
  FLAVORS.forEach(function (f) { out[f.id] = Math.round(sums[f.id] / total * 100); });
  return out;
}

/* Builds the full result object. Pass chosen = flavor id when the user
   picked their scoop from a tie. Returns null when a tie is unresolved. */
function resultFor(answers, chosen, siteUrl) {
  var res = score(answers);
  var site = siteUrl || "https://the-scoop.pages.dev";
  var primaryId, secondaryId, mode;
  if (chosen) {
    primaryId = chosen;
    var others = res.ranking.filter(function (r) { return r.id !== chosen; });
    secondaryId = others[0].id;
    var pScore = res.sums[chosen], sScore = res.sums[secondaryId];
    mode = (Math.max(0, pScore - sScore) <= 2) ? "double" : "single";
  } else {
    if (res.mode === "tie") return null;
    primaryId = res.topId;
    secondaryId = res.mode === "double" ? res.secondId : null;
    mode = res.mode;
  }
  var primary = byId(primaryId);
  var secondary = secondaryId ? byId(secondaryId) : null;
  var bars = percentBars(res.sums);
  var headline, share;
  if (mode === "single") {
    headline = "You're " + primary.name + ".";
    share = "The Scoop says my soul's flavor is " + primary.name + " \u2014 " + primary.tagline.toLowerCase() + ". What's yours? " + site;
  } else {
    headline = "You're a double scoop: " + primary.name + " with a taste for " + secondary.name + ".";
    share = "The Scoop says I'm a double scoop: " + primary.name + " with a real taste for " + secondary.name + ". What's your flavor? " + site;
  }
  if (chosen) {
    share = "I chose " + primary.name + " myself \u2014 though The Scoop says I'm a double scoop with a taste for " + secondary.name + ". What's your flavor? " + site;
  }
  var toppingText = mode === "single"
    ? "Finishing touch: " + primary.topping + ". Obviously."
    : "Two scoops. No topping needed \u2014 it's already a lot.";
  return {
    mode: mode, chosen: !!chosen,
    primary: primary, secondary: secondary,
    bars: bars, ranking: res.ranking,
    headline: headline, sub: primary.tagline + (secondary ? " + a dollop of " + secondary.tagline.toLowerCase() : ""),
    share: share, toppingText: toppingText
  };
}

function migrateProgress(raw) {
  var out = new Array(TOTAL).fill(null);
  if (!Array.isArray(raw)) return out;
  for (var i = 0; i < Math.min(TOTAL, raw.length); i++) {
    var v = raw[i];
    if (typeof v === "number" && isFinite(v) && Math.floor(v) === v && v >= 1 && v <= 5) out[i] = v;
  }
  return out;
}

function answeredCount(a) {
  if (!a) return 0;
  var n = 0;
  for (var i = 0; i < a.length; i++) { if (a[i] != null) n++; }
  return n;
}

function firstUnanswered(a) {
  for (var i = 0; i < a.length; i++) { if (a[i] == null) return i; }
  return -1;
}

var TheScoop = {
  TOTAL: TOTAL, FLAVORS: FLAVORS, ITEMS: ITEMS,
  score: score, resultFor: resultFor, percentBars: percentBars,
  migrateProgress: migrateProgress,
  answeredCount: answeredCount, firstUnanswered: firstUnanswered
};

if (typeof module !== "undefined" && module.exports) module.exports = TheScoop;
if (typeof window !== "undefined") window.TheScoop = TheScoop;