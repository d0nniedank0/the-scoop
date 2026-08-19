"use strict";
const assert = require("assert");
const S = require("../js/engine.js");

/* Deterministic answer plans, in item order per flavor: [pos1, pos2, pos3, neg].
   Fixture numbers verified by running the engine, not by hand (neg-keyed math). */
function plan(pl) {
  const arr = new Array(S.TOTAL).fill(null);
  const queues = {};
  Object.keys(pl).forEach(function (k) { queues[k] = pl[k].slice(); });
  S.ITEMS.forEach(function (item, i) { arr[i] = queues[item.flavor].shift(); });
  return arr;
}

const A_VANILLA_MAX = plan({
  vanilla: [5, 5, 5, 1], chocolate: [1, 1, 1, 5], strawberry: [1, 1, 1, 5],
  mint_chip: [1, 1, 1, 5], pistachio: [1, 1, 1, 5], cookies_cream: [1, 1, 1, 5]
});
const B_NEAR = plan({
  vanilla: [4, 4, 4, 2], chocolate: [4, 4, 3, 2], strawberry: [1, 1, 1, 5],
  mint_chip: [1, 1, 1, 5], pistachio: [1, 1, 1, 5], cookies_cream: [1, 1, 1, 5]
});
const C_TIE = plan({
  vanilla: [3, 3, 3, 2], chocolate: [3, 3, 2, 1], strawberry: [1, 1, 1, 5],
  mint_chip: [1, 1, 1, 5], pistachio: [1, 1, 1, 5], cookies_cream: [1, 1, 1, 5]
});
const D_CHOC_MAX = plan({
  chocolate: [5, 5, 5, 1], vanilla: [1, 1, 1, 5], strawberry: [1, 1, 1, 5],
  mint_chip: [1, 1, 1, 5], pistachio: [1, 1, 1, 5], cookies_cream: [1, 1, 1, 5]
});

// structure
assert.strictEqual(S.FLAVORS.length, 6, "6 flavors");
assert.strictEqual(S.ITEMS.length, 24, "24 items");
S.FLAVORS.forEach(function (f) {
  const items = S.ITEMS.filter(function (i) { return i.flavor === f.id; });
  assert.strictEqual(items.length, 4, f.id + " has 4 items");
  assert.strictEqual(items.filter(function (i) { return i.neg; }).length, 1, f.id + " has exactly 1 reverse-keyed item");
});

// scoring math (fixtures verified against engine output)
let r = S.score(A_VANILLA_MAX);
assert.strictEqual(r.sums.vanilla, 20, "vanilla max is 20");
["chocolate", "strawberry", "mint_chip", "pistachio", "cookies_cream"].forEach(function (id) {
  assert.strictEqual(r.sums[id], 4, id + " floor is 4");
});
assert.strictEqual(r.topId, "vanilla");
assert.strictEqual(r.gap, 16);
assert.strictEqual(r.mode, "single");
assert.strictEqual(r.maxScore, 20);

r = S.score(B_NEAR);
assert.strictEqual(r.sums.vanilla, 16);
assert.strictEqual(r.sums.chocolate, 15);
assert.strictEqual(r.topId, "vanilla");
assert.strictEqual(r.secondId, "chocolate");
assert.strictEqual(r.gap, 1);
assert.strictEqual(r.mode, "double");
r.ranking.forEach(function (row) {
  assert.ok(row.score >= 4 && row.score <= 20, row.id + " within [4,20]: " + row.score);
});

r = S.score(C_TIE);
assert.strictEqual(r.mode, "tie");
assert.strictEqual(r.gap, 0);
assert.strictEqual(r.topScore, 13);

r = S.score(D_CHOC_MAX);
assert.strictEqual(r.topId, "chocolate");
assert.strictEqual(r.mode, "single");

// validation
assert.throws(function () { S.score(new Array(23).fill(3)); }, /24 answers/);
assert.throws(function () { S.score(new Array(24).fill(0)); });
assert.throws(function () { S.score(new Array(24).fill(6)); });
assert.throws(function () { const a = new Array(24).fill(3); a[5] = 2.5; S.score(a); });
assert.throws(function () { const a = new Array(24).fill(3); a[5] = "3"; S.score(a); });
assert.throws(function () { const a = new Array(24).fill(3); a[5] = null; S.score(a); });

// result assembly
let res = S.resultFor(A_VANILLA_MAX, null, "https://x.test/");
assert.strictEqual(res.mode, "single");
assert.strictEqual(res.primary.id, "vanilla");
assert.strictEqual(res.secondary, null);
assert.ok(res.share.includes("Vanilla"), "share names vanilla");
assert.ok(res.share.includes("https://x.test/"), "share carries url");
assert.ok(res.toppingText.includes("whipped cream"), "topping text for single");
assert.strictEqual(res.bars.vanilla, 50, "vanilla bar is 50%");
assert.strictEqual(res.bars.chocolate, 10, "others at 10%");
assert.strictEqual(res.ranking[0].id, "vanilla");

res = S.resultFor(B_NEAR, null, "https://x.test/");
assert.strictEqual(res.mode, "double");
assert.strictEqual(res.primary.id, "vanilla");
assert.strictEqual(res.secondary.id, "chocolate");
assert.ok(res.share.includes("double scoop"), "share mentions double scoop");
assert.ok(res.share.includes("Chocolate"), "share names secondary");
assert.ok(Math.abs(res.bars.vanilla - 34) <= 1, "vanilla ~34%");
assert.ok(Math.abs(res.bars.chocolate - 32) <= 1, "chocolate ~32%");
const sum = Object.keys(res.bars).reduce(function (s, k) { return s + res.bars[k]; }, 0);
assert.ok(sum >= 99 && sum <= 103, "bar percents sum near 100: " + sum);

assert.strictEqual(S.resultFor(C_TIE, null, "x"), null, "unresolved tie returns null");

res = S.resultFor(C_TIE, "chocolate", "https://x.test/");
assert.strictEqual(res.chosen, true);
assert.strictEqual(res.primary.id, "chocolate");
assert.strictEqual(res.secondary.id, "vanilla");
assert.strictEqual(res.mode, "double");
assert.ok(res.share.includes("chose"), "chosen share notes the choice");

// migration
let m = S.migrateProgress(null);
assert.strictEqual(m.length, 24);
assert.ok(m.every(function (v) { return v === null; }), "null input -> all nulls");
m = S.migrateProgress([5, 5, 5]);
assert.strictEqual(m.length, 24);
assert.strictEqual(m[0], 5);
assert.strictEqual(m[3], null, "padded with nulls");
m = S.migrateProgress(new Array(30).fill(3));
assert.strictEqual(m.length, 24, "truncated to 24");
m = S.migrateProgress([1, "x", 3, null, 5]);
assert.deepStrictEqual(m.slice(0, 5), [1, null, 3, null, 5], "invalid entries nulled");
m = S.migrateProgress([0, 7, 2.5]);
assert.deepStrictEqual(m.slice(0, 3), [null, null, null], "out-of-range entries nulled");
m = S.migrateProgress({ bad: 1 });
assert.strictEqual(m.length, 24);
assert.ok(m.every(function (v) { return v === null; }), "object input -> all nulls");

// helpers
assert.strictEqual(S.answeredCount(A_VANILLA_MAX), 24);
const partial = new Array(24).fill(null);
partial[0] = 5; partial[3] = 2;
assert.strictEqual(S.answeredCount(partial), 2);
assert.strictEqual(S.firstUnanswered(partial), 1, "first unanswered after index 0");
assert.strictEqual(S.firstUnanswered(A_VANILLA_MAX), -1);
assert.strictEqual(S.firstUnanswered(new Array(24).fill(null)), 0);

console.log("engine tests passed");