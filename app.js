"use strict";
var KEY = "tontine-ci-v1";
var S = charger();
var cur = null;

function charger() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { t: [] }; } catch (e) { return { t: [] }; }
}
function sauver() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function $(s) { return document.querySelector(s); }
function fcfa(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f") + "\u00a0FCFA"; }
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function courant() { return S.t.filter(function (x) { return x.id === cur; })[0]; }
function nbPayes(t) { return t.members.filter(function (m, i) { return t.paid[i]; }).length; }
function lienWa(tel, texte) {
  var num = tel ? "225" + tel.replace(/^225/, "") : "";
  return "https://wa.me/" + num + "?text=" + encodeURIComponent(texte);
}

function render() {
  var t = cur && courant();
  if (cur && !t) cur = null;
  $("#retour").hidden = !t;
  $("#nouveau").hidden = !!t;
  $("#titre").textContent = t ? t.name : "Tontine CI";
  $("#app").innerHTML = t ? detail(t) : accueil();
}

function accueil() {
  if (!S.t.length) {
    return '<div class="vide"><strong>Aucune tontine pour l’instant</strong>Créez votre première tontine pour suivre qui a cotisé et qui reçoit le pot. Tout reste sur votre téléphone, même sans connexion.</div>';
  }
  return '<ul class="liste">' + S.t.map(function (t) {
    var n = t.members.length, fini = t.round >= n;
    var pct = fini ? 100 : Math.round(nbPayes(t) / n * 100);
    return '<li><button class="ligne" data-act="open" data-id="' + t.id + '"><span><b>' + esc(t.name) + "</b><small>" +
      fcfa(t.amount) + " " + esc(t.freq) + ", " + (fini ? "cycle terminé" : "tour " + (t.round + 1) + " sur " + n) +
      '</small></span><span class="jauge"><i style="width:' + pct + '%"></i></span></button></li>';
  }).join("") + "</ul>";
}

function detail(t) {
  var n = t.members.length, fini = t.round >= n, payes = nbPayes(t);
  var benef = fini ? null : t.members[t.round];
  var dots = t.members.map(function (m, i) {
    var a = i / n * 360 - 90;
    return '<i class="dot' + (t.paid[i] ? " on" : "") + (i === t.round && !fini ? " me" : "") +
      '" style="transform:rotate(' + a + "deg) translate(100px) rotate(" + -a + 'deg)"></i>';
  }).join("");
  var centre = fini
    ? "<strong>Cycle terminé</strong><span>Chacun a reçu le pot</span>"
    : "<small>Reçoit le pot</small><strong>" + esc(benef.n) + "</strong><span>" + fcfa(n * t.amount) + "</span>";
  var h = '<div class="anneau" role="img" aria-label="' + payes + " cotisations sur " + n + '">' + dots +
    '<div class="centre">' + centre + "</div></div>";

  if (fini) {
    h += '<div class="bloc"><button class="btn" data-act="restart">Recommencer un cycle</button></div>';
  } else {
    h += '<div class="bilan"><div>Tour ' + (t.round + 1) + " sur " + n + "<br><span>" + esc(t.freq) + "</span></div>" +
      '<div style="text-align:right">' + fcfa(payes * t.amount) + "<br><span>sur " + fcfa(n * t.amount) + "</span></div></div>" +
      '<div class="jauge"><i style="width:' + Math.round(payes / n * 100) + '%"></i></div>';
    h += "<h2>Cotisations du tour</h2>";
    h += t.members.map(function (m, i) {
      var ok = t.paid[i];
      var texte = "Bonjour " + m.n + ", petit rappel pour la tontine « " + t.name + " » : la cotisation de " +
        fcfa(t.amount) + " du tour " + (t.round + 1) + " est attendue. Merci !";
      return '<div class="membre"><div class="nom">' + esc(m.n) + (i === t.round ? "<small>Bénéficiaire</small>" : "") +
        "</div>" +
        (!ok && m.p ? '<a class="btn small ghost" target="_blank" rel="noopener" href="' + lienWa(m.p, texte) + '">Relancer</a>' : "") +
        '<button class="btn small' + (ok ? "" : " ghost") + '" data-act="toggle" data-i="' + i + '" aria-pressed="' + !!ok + '">' +
        (ok ? "A payé" : "Pas payé") + "</button></div>";
    }).join("");
    h += '<div class="bloc">';
    if (payes < n) h += '<a class="btn wa" style="text-align:center;text-decoration:none;padding-top:11px" target="_blank" rel="noopener" href="' +
      lienWa("", rappelGroupe(t)) + '">Relancer le groupe sur WhatsApp</a>';
    h += '<button class="btn" data-act="close">Clôturer le tour</button></div>';
  }

  if (t.history.length) {
    h += "<h2>Tours passés</h2><ul class=\"histo\">" + t.history.map(function (x) {
      return "<li>Tour " + x.r + " : " + esc(x.b) + " a reçu " + fcfa(x.total) + " le " + x.d + "</li>";
    }).join("") + "</ul>";
  }
  h += '<div class="bloc"><button class="btn danger" data-act="del">Supprimer cette tontine</button></div>';
  return h;
}

function rappelGroupe(t) {
  var manque = t.members.filter(function (m, i) { return !t.paid[i]; }).map(function (m) { return m.n; }).join(", ");
  return "Rappel tontine « " + t.name + " », tour " + (t.round + 1) + " : cotisation de " + fcfa(t.amount) +
    " attendue. Il manque : " + manque + ". Merci de payer rapidement !";
}

document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-act]");
  if (!b) return;
  var a = b.dataset.act, t = courant();
  if (a === "open") { cur = b.dataset.id; render(); window.scrollTo(0, 0); }
  else if (a === "back") { cur = null; render(); }
  else if (a === "new") { $("#form").reset(); $("#dlg").showModal(); }
  else if (a === "cancel") { $("#dlg").close(); }
  else if (!t) { return; }
  else if (a === "toggle") { t.paid[b.dataset.i] = !t.paid[b.dataset.i]; sauver(); render(); }
  else if (a === "close") {
    var p = nbPayes(t), n = t.members.length;
    if (p < n && !confirm("Tous les membres n’ont pas payé. Clôturer quand même ce tour ?")) return;
    t.history.unshift({ r: t.round + 1, b: t.members[t.round].n, total: p * t.amount, d: new Date().toLocaleDateString("fr-FR") });
    t.round++; t.paid = {}; sauver(); render(); window.scrollTo(0, 0);
  }
  else if (a === "restart") { t.round = 0; t.paid = {}; sauver(); render(); }
  else if (a === "del") {
    if (confirm("Supprimer « " + t.name + " » et son historique ? Cette action est définitive.")) {
      S.t = S.t.filter(function (x) { return x.id !== t.id; }); cur = null; sauver(); render();
    }
  }
});

$("#form").addEventListener("submit", function (e) {
  e.preventDefault();
  var f = new FormData(e.target);
  var members = String(f.get("members")).split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
    var parts = l.split(",");
    return { n: parts[0].trim(), p: parts.slice(1).join("").replace(/\D/g, "") };
  });
  if (members.length < 2) { alert("Ajoutez au moins 2 membres, un par ligne."); return; }
  var t = {
    id: Date.now().toString(36), name: String(f.get("name")).trim(),
    amount: Math.max(1, parseInt(f.get("amount"), 10) || 0), freq: f.get("freq"),
    members: members, round: 0, paid: {}, history: []
  };
  S.t.push(t); sauver(); $("#dlg").close(); cur = t.id; render();
});

render();
