/* Siminkotech : affichage des prix et choix de la devise (GNF, FCFA, USD).
   Lit prix-config.js (window.PRIX). Le choix du visiteur est mémorisé dans son navigateur et suit d'une page à l'autre.
   Éléments pilotés : [data-px="cle"] (montant + devise), [data-px-n="cle"] (nombre), [data-px-u="cle"] (devise),
   [data-tpl] (texte contenant {px:cle}) et [data-devise] (le sélecteur lui-même). */
(function () {
  var P = window.PRIX; if (!P) return;
  var KEY = "sk_devise", D = P.devises, cur = P.defaut;
  function valide(c) { return D.indexOf(c) >= 0; }
  try { var s = localStorage.getItem(KEY); if (valide(s)) cur = s; } catch (e) { }
  var NB = "\u00A0";
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB); }
  function ent(k) { return (P.services && P.services[k]) || (P.options && P.options[k]) || null; }
  var Px = {
    get: function () { return cur; },
    fmt: fmt,
    has: function (k) { return !!ent(k); },
    n: function (k, c) { var e = ent(k); return e && e[c || cur] != null ? e[c || cur] : null; },
    mensuel: function (k) { var e = ent(k); return !!(e && e.mensuel); },
    unit: function (k, c) { return (c || cur) + (Px.mensuel(k) ? "/mois" : ""); },
    text: function (k, c) { var v = Px.n(k, c); return v == null ? "" : fmt(v) + NB + (c || cur) + (Px.mensuel(k) ? " / mois" : ""); },
    tpl: function (s) { return String(s).replace(/\{px:(\w+)\}/g, function (m, k) { return Px.text(k); }); },
    apply: function (root) {
      root = root || document;
      [].forEach.call(root.querySelectorAll("[data-px]"), function (n) { n.textContent = Px.text(n.getAttribute("data-px")); });
      [].forEach.call(root.querySelectorAll("[data-px-n]"), function (n) { var v = Px.n(n.getAttribute("data-px-n")); n.textContent = v == null ? "" : fmt(v); });
      [].forEach.call(root.querySelectorAll("[data-px-u]"), function (n) { n.textContent = Px.unit(n.getAttribute("data-px-u")); });
      [].forEach.call(root.querySelectorAll("[data-tpl]"), function (n) { n.textContent = Px.tpl(n.getAttribute("data-tpl")); });
    },
    set: function (c, garder) {
      if (!valide(c)) return;
      cur = c;
      if (garder !== false) { try { localStorage.setItem(KEY, c); } catch (e) { } }
      [].forEach.call(document.querySelectorAll("[data-devise] button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-d") === cur ? "true" : "false"); });
      document.documentElement.setAttribute("data-devise", cur);
      Px.apply(document);
      document.dispatchEvent(new CustomEvent("skdevise", { detail: cur }));
    }
  };
  window.Px = Px;
  // Sélecteur « GNF | FCFA | USD » : construit dans chaque conteneur [data-devise]
  [].forEach.call(document.querySelectorAll("[data-devise]"), function (box) {
    box.textContent = "";
    box.setAttribute("role", "group"); box.setAttribute("aria-label", "Devise d’affichage des prix");
    var l = document.createElement("span"); l.className = "dl"; l.textContent = "Devise"; box.appendChild(l);
    D.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = c; b.setAttribute("data-d", c);
      b.setAttribute("aria-pressed", c === cur ? "true" : "false");
      b.addEventListener("click", function () { Px.set(c); });
      box.appendChild(b);
    });
  });
  document.documentElement.setAttribute("data-devise", cur);
  Px.apply(document);
  // Même choix dans un autre onglet
  window.addEventListener("storage", function (e) { if (e.key === KEY && valide(e.newValue) && e.newValue !== cur) Px.set(e.newValue, false); });
})();
