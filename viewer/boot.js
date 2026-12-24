"use strict";
// This module receives data only. Imported project HTML is never executed.
(() => {
  const project = JSON.parse(document.getElementById("starlight-project").textContent)
    || window.frameElement.previewProject;
  window.cardData = project;
  const el = selector => document.querySelector(selector);
  function text(selector, value) {
    const node = el(selector);
    node.textContent = value;
    node.hidden = !value;
  }
  function updateLetter(letter) {
    document.title = letter.name || "星光圣诞夜";
    text(".brand span", letter.year);
    text(".greet p", letter.intro);
    text("article h2", letter.heading);
    const scripted = /^[a-zA-Z '!,.-]+$/.test(letter.heading);
    el("article h2").classList.toggle("plain", !scripted);
    el("article h2").classList.toggle("long", letter.heading.length > 19);
    text(".message",letter.message);
    text(".dedication",letter.sign);
    el(".divider").hidden = !letter.sign;
    const node = el("#countdown");
    node.dataset.meeting = letter.when ? letter.when + ":00+08:00" : "";
    node.title = letter.when ? "北京时间 " + letter.when.replace("T"," ") : "";
    node.dataset.label = letter.label || "离见面还有";
    node.dataset.end = letter.end || "见面的时间到了";
    el("#meeting-label").textContent = node.dataset.label;
    node.hidden = el("#meeting-label").hidden = !letter.when;
    document.dispatchEvent(new Event("letterchange"));
  }
  window.updateLetter = updateLetter;
  updateLetter(project.letter);
})();
