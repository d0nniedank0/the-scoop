"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const S = require("../js/engine.js");
const SEED_KEY = "theScoop.progress.v1";

function inlineScripts(html) {
  // attribute-tolerant: script tags carry defer
  return html.replace(/<script src="([^"]+)"[^>]*><\/script>/g, function (_, src) {
    return "<script>" + fs.readFileSync(path.join(ROOT, src), "utf8") + "</scr" + "ipt>";
  });
}

function plan(pl) {
  const arr = new Array(S.TOTAL).fill(null);
  const queues = {};
  Object.keys(pl).forEach(function (k) { queues[k] = pl[k].slice(); });
  S.ITEMS.forEach(function (item, i) { arr[i] = queues[item.flavor].shift(); });
  return arr;
}

const SCENARIO_VANILLA = plan({
  vanilla: [5, 5, 5, 1], chocolate: [1, 1, 1, 5], strawberry: [1, 1, 1, 5],
  mint_chip: [1, 1, 1, 5], pistachio: [1, 1, 1, 5], cookies_cream: [1, 1, 1, 5]
});
const SCENARIO_TIE = plan({
  vanilla: [3, 3, 3, 2], chocolate: [3, 3, 2, 1], strawberry: [1, 1, 1, 5],
  mint_chip: [1, 1, 1, 5], pistachio: [1, 1, 1, 5], cookies_cream: [1, 1, 1, 5]
});

function buildDom(seed) {
  const html = inlineScripts(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"));
  const errors = [];
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "http://localhost/",
    pretendToBeVisual: true,
    beforeParse(window) {
      window.matchMedia = window.matchMedia || function () {
        return { matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } };
      };
      window.scrollTo = function () {};
      window.navigator.clipboard = { text: "", writeText(t) { this.text = t; return Promise.resolve(); } };
      if (seed) window.localStorage.setItem(SEED_KEY, JSON.stringify(seed));
      window.addEventListener("error", function (e) { errors.push(e.message || String(e.error)); });
    }
  });
  return { dom, errors, document: dom.window.document };
}

function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }
function qCount(doc) { return doc.getElementById("q-count").textContent; }
function stored(doc) { return JSON.parse(doc.defaultView.localStorage.getItem(SEED_KEY)); }

async function completeQuiz(doc) {
  for (let i = 0; i < S.TOTAL; i++) {
    const want = SCENARIO_VANILLA[i];
    const buttons = doc.querySelectorAll("#answer-row .answer");
    assert.strictEqual(buttons.length, 5, "5 answer buttons at question " + (i + 1));
    let btn = null;
    for (let j = 0; j < buttons.length; j++) {
      if (Number(buttons[j].getAttribute("data-value")) === want) { btn = buttons[j]; break; }
    }
    assert.ok(btn, "button for value " + want + " at question " + (i + 1));
    btn.click();
    await tick();
  }
}

(async function main() {
  let assertions = 0;
  function check(cond, msg) { assertions++; assert.ok(cond, msg); }

  // 1. boot: intro active, no progress controls
  let ctx = buildDom(null);
  await tick();
  let doc = ctx.document;
  check(doc.getElementById("view-intro").classList.contains("active"), "intro active on boot");
  check(doc.getElementById("btn-resume").hidden, "resume hidden with no progress");
  check(doc.getElementById("result-cta").hidden, "result cta hidden with no progress");
  check(ctx.errors.length === 0, "boot: no console errors: " + ctx.errors);

  // 2. start -> quiz Q1
  doc.getElementById("btn-start").click();
  await tick();
  check(doc.getElementById("view-quiz").classList.contains("active"), "quiz active after start");
  check(qCount(doc) === "Question 1 of 24", "progress label on Q1");
  check(doc.getElementById("q-text").textContent === S.ITEMS[0].text, "first question text");
  check(doc.querySelectorAll("#answer-row .answer").length === 5, "5 answer buttons");

  // 3. keyboard answer (3) advances and saves
  doc.defaultView.dispatchEvent(new doc.defaultView.KeyboardEvent("keydown", { key: "3" }));
  await tick();
  check(qCount(doc) === "Question 2 of 24", "advances on keyboard answer");
  check(stored(doc)[0] === 3, "answer persisted");

  // 4. click "yes" (=4), then back shows saved choice
  doc.querySelectorAll("#answer-row .answer")[3].click();
  await tick();
  check(qCount(doc) === "Question 3 of 24", "advances on click answer");
  doc.getElementById("q-back").click();
  await tick();
  check(qCount(doc) === "Question 2 of 24", "back returns to previous question");
  const chosen = doc.querySelectorAll("#answer-row .answer.chosen");
  check(chosen.length === 1, "one chosen button on return");
  check(chosen[0].getAttribute("data-value") === "4", "chosen reflects saved answer");

  // 5. Enter advances using the saved answer
  doc.defaultView.dispatchEvent(new doc.defaultView.KeyboardEvent("keydown", { key: "Enter" }));
  await tick();
  check(qCount(doc) === "Question 3 of 24", "enter advances with saved answer");

  // 6. full playthrough (fresh dom): vanilla-max pattern -> single verdict
  ctx = buildDom(null);
  doc = ctx.document;
  await tick();
  doc.getElementById("btn-start").click();
  await tick();
  await completeQuiz(doc);
  await tick();
  check(doc.getElementById("view-result").classList.contains("active"), "result view after completion");
  check(doc.getElementById("result-headline").textContent.includes("Vanilla"), "verdict names vanilla: " + doc.getElementById("result-headline").textContent);
  check(doc.getElementById("tie-card").hidden, "tie card hidden for clear winner");
  check(doc.querySelectorAll("#bars .bar-row").length === 6, "six bars rendered");
  check(doc.getElementById("share-text").value.includes("The Scoop says"), "share text built");
  check(doc.querySelector("meta[name=theme-color]").getAttribute("content") === "#8A6D3B", "theme color set to vanilla deep");
  check(stored(doc).filter(function (v) { return v != null; }).length === 24, "all 24 answers persisted");
  check(ctx.errors.length === 0, "quiz flow: no console errors: " + ctx.errors);

  // 7. resume at first unanswered
  const partial = SCENARIO_VANILLA.slice(0, 10).concat(new Array(14).fill(null));
  ctx = buildDom(partial);
  doc = ctx.document;
  await tick();
  check(!doc.getElementById("btn-resume").hidden, "resume visible with partial progress");
  check(doc.getElementById("btn-resume").textContent === "Continue \u2014 10 answered", "resume label counts answers");
  doc.getElementById("btn-resume").click();
  await tick();
  check(qCount(doc) === "Question 11 of 24", "resumes at first unanswered");

  // 8. completed save -> result CTA
  ctx = buildDom(SCENARIO_VANILLA);
  doc = ctx.document;
  await tick();
  check(!doc.getElementById("result-cta").hidden, "result cta shown when complete");
  doc.getElementById("result-cta").click();
  await tick();
  check(doc.getElementById("view-result").classList.contains("active"), "result view via cta");
  check(doc.getElementById("result-headline").textContent.includes("Vanilla"), "cta result names vanilla");

  // 9. tie flow: picker names ALL tied flavors, choice reinterprets result
  ctx = buildDom(SCENARIO_TIE);
  doc = ctx.document;
  await tick();
  doc.getElementById("result-cta").click();
  await tick();
  check(!doc.getElementById("tie-card").hidden, "tie card shown");
  check(doc.getElementById("result-body").hidden, "result body hidden until choice");
  const tieText = doc.getElementById("tie-text").textContent;
  check(tieText.includes("Chocolate") && tieText.includes("Vanilla"), "tie text names both tied flavors");
  const tieBtns = doc.querySelectorAll("#tie-choices .flavor-choice");
  check(tieBtns.length === 2, "two tie choices");
  let chocBtn = null;
  for (let i = 0; i < tieBtns.length; i++) { if (tieBtns[i].textContent === "Chocolate") chocBtn = tieBtns[i]; }
  chocBtn.click();
  await tick();
  check(doc.getElementById("tie-card").hidden, "tie card hidden after choice");
  check(!doc.getElementById("result-body").hidden, "result body visible after choice");
  check(doc.getElementById("result-headline").textContent.includes("Chocolate"), "chosen verdict names chocolate");
  check(!doc.getElementById("result-note").hidden, "chosen note visible");
  check(doc.getElementById("result-note").textContent.includes("You chose"), "chosen note text");
  check(doc.getElementById("share-text").value.includes("chose"), "share text notes the choice");
  check(ctx.errors.length === 0, "tie flow: no console errors: " + ctx.errors);

  // 10. copy button puts share text on the clipboard
  ctx = buildDom(SCENARIO_VANILLA);
  doc = ctx.document;
  await tick();
  doc.getElementById("result-cta").click();
  await tick();
  doc.getElementById("btn-copy").click();
  await new Promise(function (r) { setTimeout(r, 10); });
  check(doc.defaultView.navigator.clipboard.text.includes("The Scoop says"), "clipboard received share text");

  // 11. restart clears progress and returns to intro
  doc.getElementById("btn-again").click();
  await tick();
  check(doc.getElementById("view-intro").classList.contains("active"), "intro after restart");
  check(stored(doc).filter(function (v) { return v != null; }).length === 0, "restart clears answers");
  check(ctx.errors.length === 0, "restart: no console errors: " + ctx.errors);

  console.log("ui tests passed (" + assertions + " assertions)");
})().catch(function (e) { console.error(e); process.exit(1); });