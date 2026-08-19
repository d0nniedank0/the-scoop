"use strict";
if (typeof document !== "undefined") {
(function () {
  var S = window.TheScoop;
  var STORE_KEY = "theScoop.progress.v1";
  var LABELS = ["nah", "kinda", "hmm", "yes", "SO me"];

  var answers = null;
  var idx = 0;
  var chosenId = null;

  function $(id) { return document.getElementById(id); }

  function save() { try { window.localStorage.setItem(STORE_KEY, JSON.stringify(answers)); } catch (e) {} }
  function load() {
    var raw = null;
    try { raw = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null"); } catch (e) {}
    return S.migrateProgress(raw);
  }
  function url() { return window.location.href; }
  function show(name) {
    var views = document.querySelectorAll(".view");
    for (var i = 0; i < views.length; i++) views[i].classList.remove("active");
    $("view-" + name).classList.add("active");
  }
  function visible(name) { return $("view-" + name).classList.contains("active"); }

  function renderIntro() {
    var done = S.answeredCount(answers);
    var complete = done === S.TOTAL;
    $("btn-resume").hidden = !(done > 0 && !complete);
    $("btn-resume").textContent = "Continue \u2014 " + done + " answered";
    $("result-cta").hidden = !complete;
  }

  function renderQuestion() {
    var item = S.ITEMS[idx];
    $("q-count").textContent = "Question " + (idx + 1) + " of " + S.TOTAL;
    $("q-progress-fill").style.width = (S.answeredCount(answers) / S.TOTAL * 100).toFixed(1) + "%";
    $("q-text").textContent = item.text;
    var row = $("answer-row");
    row.textContent = "";
    LABELS.forEach(function (label, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "answer";
      b.setAttribute("data-value", String(i + 1));
      b.setAttribute("aria-pressed", answers[idx] === i + 1 ? "true" : "false");
      if (answers[idx] === i + 1) b.classList.add("chosen");
      b.textContent = label;
      b.addEventListener("click", function () { choose(i + 1); });
      row.appendChild(b);
    });
    $("q-back").style.visibility = idx > 0 ? "visible" : "hidden";
    window.scrollTo(0, 0);
  }

  function choose(v) {
    answers[idx] = v;
    save();
    if (idx < S.TOTAL - 1) { idx += 1; renderQuestion(); }
    else { finish(); }
  }

  function prev() { if (idx > 0) { idx -= 1; renderQuestion(); } }

  function finish() {
    chosenId = null;
    var res = S.resultFor(answers, null, url());
    if (res === null) { renderTie(); return; }
    renderResult(res);
  }

  function renderTie() {
    var sc = S.score(answers);
    var tied = sc.ranking.filter(function (r) { return r.score === sc.topScore; });
    $("tie-text").textContent = "Your soul refuses to pick between " +
      tied.map(function (r) { return r.name; }).join(" and ") +
      ". Choose your scoop:";
    var wrap = $("tie-choices");
    wrap.textContent = "";
    tied.forEach(function (r) {
      var f = S.FLAVORS.filter(function (x) { return x.id === r.id; })[0];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn flavor-choice";
      b.style.background = f.color;
      b.style.color = f.deep;
      b.textContent = f.name;
      b.addEventListener("click", function () {
        chosenId = r.id;
        var res = S.resultFor(answers, chosenId, url());
        renderResult(res);
      });
      wrap.appendChild(b);
    });
    $("tie-card").hidden = false;
    $("result-body").hidden = true;
    show("result");
    window.scrollTo(0, 0);
  }

  function renderResult(res) {
    $("tie-card").hidden = true;
    $("result-body").hidden = false;
    var stage = $("result-stage");
    stage.textContent = "";
    var cone = document.createElement("div"); cone.className = "cone"; stage.appendChild(cone);
    var sc = document.createElement("div"); sc.className = "scoop primary"; sc.style.background = res.primary.color; stage.appendChild(sc);
    if (res.secondary) {
      var sc2 = document.createElement("div"); sc2.className = "scoop secondary"; sc2.style.background = res.secondary.color; stage.appendChild(sc2);
    } else {
      var cherry = document.createElement("div"); cherry.className = "cherry"; stage.appendChild(cherry);
    }
    $("result-headline").textContent = res.headline;
    $("result-sub").textContent = res.sub;
    $("result-blurb").textContent = res.primary.blurb;
    $("result-weekend").textContent = "How you take your weekends: " + res.primary.weekend;
    $("result-topping").textContent = res.toppingText;
    var note = $("result-note");
    note.hidden = !res.chosen;
    note.textContent = "You chose " + res.primary.name + ". The Scoop respects the call.";
    var bars = $("bars");
    bars.textContent = "";
    res.ranking.forEach(function (r) {
      var f = S.FLAVORS.filter(function (x) { return x.id === r.id; })[0];
      var row = document.createElement("div"); row.className = "bar-row";
      var name = document.createElement("span"); name.className = "bar-name"; name.textContent = f.name;
      var track = document.createElement("span"); track.className = "bar-track";
      var fill = document.createElement("span"); fill.className = "bar-fill"; fill.style.background = f.color; fill.style.width = "0%";
      track.appendChild(fill);
      var num = document.createElement("span"); num.className = "bar-num"; num.textContent = String(res.bars[r.id]) + "%";
      row.appendChild(name); row.appendChild(track); row.appendChild(num);
      bars.appendChild(row);
      window.requestAnimationFrame(function () { fill.style.width = res.bars[r.id] + "%"; });
    });
    $("share-text").value = res.share;
    $("btn-x").href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(res.share);
    var theme = document.querySelector("meta[name=theme-color]");
    if (theme) theme.setAttribute("content", res.primary.deep);
    show("result");
    window.scrollTo(0, 0);
  }

  function fallbackCopy(el, done) {
    try { el.select(); document.execCommand("copy"); done(); } catch (e) {}
  }
  function copyShare() {
    var el = $("share-text");
    var done = function () {
      var b = $("btn-copy");
      b.textContent = "Copied!";
      setTimeout(function () { b.textContent = "Copy"; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(el.value).then(done)["catch"](function () { fallbackCopy(el, done); });
    } else {
      fallbackCopy(el, done);
    }
  }

  function restart() {
    answers = S.migrateProgress(null);
    save();
    idx = 0;
    chosenId = null;
    renderIntro();
    show("intro");
    window.scrollTo(0, 0);
  }

  function goQuiz(i) {
    idx = Math.max(0, i < 0 ? 0 : i);
    show("quiz");
    renderQuestion();
  }

  function boot() {
    answers = load();
    $("btn-start").addEventListener("click", function () {
      var fi = S.firstUnanswered(answers);
      if (fi === -1) { finish(); } else { goQuiz(fi); }
    });
    $("btn-resume").addEventListener("click", function () {
      var fi = S.firstUnanswered(answers);
      goQuiz(fi === -1 ? 0 : fi);
    });
    $("result-cta").addEventListener("click", finish);
    $("q-back").addEventListener("click", prev);
    $("btn-copy").addEventListener("click", copyShare);
    $("btn-again").addEventListener("click", restart);
    window.addEventListener("keydown", function (e) {
      if (!visible("quiz")) return;
      if (e.key >= "1" && e.key <= "5") { choose(parseInt(e.key, 10)); return; }
      if (e.key === "Enter" && answers[idx] != null) {
        if (idx < S.TOTAL - 1) { idx += 1; renderQuestion(); } else { finish(); }
      }
    });
    renderIntro();
    show("intro");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
}