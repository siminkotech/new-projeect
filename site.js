// Numéro WhatsApp au format international, sans + ni espaces
var C = CONTENT, NUMERO = String(C.numero||"").replace(/\D/g,"");
// Sécurité : seuls les liens http(s) sont acceptés
function sur(u){return /^https:\/\//i.test(u||"")||/^http:\/\//i.test(u||"")?u:"";}
function surImg(u){u=u||"";return /^data:image\/(webp|jpeg|png);base64,/i.test(u)||/^(?!\w+:|\/\/)[\w\-\/.]+$/.test(u)||/^https:\/\//i.test(u)?u:"";}
function lien(t){ return "https://wa.me/" + NUMERO + "?text=" + encodeURIComponent(t); }

function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
document.querySelectorAll("[data-t]").forEach(function(n){var v=C.textes[n.getAttribute("data-t")];if(v!=null){if(/\{px:/.test(v))n.setAttribute("data-tpl",v);n.textContent=Px.tpl(v);}});
// Prix : tout vient de prix-config.js, affiché par prix.js (devise choisie par le visiteur)
var prixOk=function(t){return !t.surDevis&&!!t.cle&&Px.has(t.cle);};

// Email principal (content.js), sinon celui écrit dans la page
(function(){
  var m = String(C.email||"").trim();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return;
  var a = document.getElementById("mailLink");
  if(a){ a.href = "mailto:" + m; a.textContent = m; }
  document.querySelectorAll('footer a[href^="mailto:"]').forEach(function(x){ x.href = "mailto:" + m; });
})();

// Données structurées : offres (SEO). L'adresse du site vient de la balise canonical de la page.
(function(){var cn=document.querySelector('link[rel="canonical"]'),SITE=cn?cn.href:location.origin+"/";var d=document.createElement("script");d.type="application/ld+json";
d.textContent=JSON.stringify({"@context":"https://schema.org","@type":"ItemList","name":"Services Siminkotech","itemListElement":C.tarifs.map(function(t,i){return {"@type":"ListItem","position":i+1,"item":{"@type":"Service","name":t.nom,"description":t.inclus,"provider":{"@id":SITE+"#entreprise"},"areaServed":["Guinée","Afrique de l’Ouest","Afrique","Europe"],"offers":prixOk(t)?["GNF","USD"].map(function(c){return {"@type":"Offer","price":Px.n(t.cle,c),"priceCurrency":c,"url":SITE+"#tarifs"};}):{"@type":"Offer","url":SITE+"#tarifs"}}};})});
document.head.appendChild(d);})();

// Tableau des tarifs
var SVC={"Publicité Facebook & Instagram":"Publicité Facebook et Instagram","Maintenance et support":"Maintenance","Site vitrine":"Création de site vitrine"};
document.getElementById("tbody").textContent="";
C.tarifs.forEach(function(t){var tr=el("tr"),a=el("td");a.appendChild(el("b",null,t.nom));tr.appendChild(a);tr.appendChild(el("td",null,t.inclus));var px=el("td","px"),sp=el("span");if(prixOk(t)){sp.appendChild(document.createTextNode("À partir de "));var v=el("span");v.setAttribute("data-px",t.cle);sp.appendChild(v);}else sp.textContent="Sur devis";px.appendChild(sp);var rc=el("a","rowcta","Demander un devis");rc.href="#contact";rc.setAttribute("data-s",SVC[t.nom]||t.nom);px.appendChild(rc);tr.appendChild(px);document.getElementById("tbody").appendChild(tr);});

// Calculateur de devis
function cases(liste,g,box){liste.forEach(function(it,i){var l=el("label","ck"),c=document.createElement("input");c.type="checkbox";c.dataset.g=g;c.dataset.i=i;l.appendChild(c);l.appendChild(el("span",null,it.nom));var em=el("em",null,prixOk(it)?"":"Sur devis");if(prixOk(it))em.setAttribute("data-px",it.cle);l.appendChild(em);document.getElementById(box).appendChild(l);c.addEventListener("change",calc);});}
cases(C.tarifs,"s","dvS");cases(C.options,"o","dvO");
function calc(){
  var u=0,m=0,lg=[],dev=Px.get();
  document.querySelectorAll("#devis input:checked").forEach(function(c){
    var it=(c.dataset.g==="s"?C.tarifs:C.options)[c.dataset.i],ok=prixOk(it);
    if(ok){if(Px.mensuel(it.cle))m+=Px.n(it.cle);else u+=Px.n(it.cle);}
    lg.push("- "+it.nom+" : "+(ok?Px.text(it.cle):"sur devis"));
  });
  document.getElementById("rU").textContent=Px.fmt(u)+"\u00A0"+dev;
  document.getElementById("rM").textContent=m?"+ "+Px.fmt(m)+"\u00A0"+dev+" par mois":"";
  var b=document.getElementById("rB");
  if(!lg.length){b.setAttribute("aria-disabled","true");b.removeAttribute("href");b.removeAttribute("target");b.removeAttribute("rel");return;}
  b.removeAttribute("aria-disabled");b.target="_blank";b.rel="noopener noreferrer";
  b.href=lien("Bonjour, voici mon estimation de devis ("+dev+") :\n"+lg.join("\n")+"\nTotal : "+Px.fmt(u)+"\u00A0"+dev+(m?" + "+Px.fmt(m)+"\u00A0"+dev+" par mois":"")+"\nPrix de départ indicatifs, à confirmer au devis. Je voudrais en discuter.");
}
Px.apply(document);calc();
document.addEventListener("skdevise",calc);

// Galerie filtrable
var cats=["Tous"];C.galerie.forEach(function(g){if(cats.indexOf(g.cat)<0)cats.push(g.cat);});
function galerie(cat){
  var box=document.getElementById("gal");box.textContent="";
  C.galerie.filter(function(g){return cat==="Tous"||g.cat===cat;}).forEach(function(g){
    var it=el("div","item"+(g.bientot?" soon":"")),tx=el("div","txt");
    var pic=el("div","pic"),src=surImg(g.image);
    if(src){var im=document.createElement("img");im.src=src;im.alt=g.titre||"Réalisation Siminkotech";im.loading="lazy";im.decoding="async";pic.appendChild(im);}else pic.textContent=g.emoji||"🌐";
    it.appendChild(pic);tx.appendChild(el("h3",null,g.titre));tx.appendChild(el("p",null,g.texte));
    [["Besoin",g.besoin],["Solution",g.solution],["Technologies",g.tech]].forEach(function(x){if(x[1]){var p=el("p");p.appendChild(el("b",null,x[0]+" : "));p.appendChild(document.createTextNode(x[1]));tx.appendChild(p);}});
    if(sur(g.lien)){var a=el("a",null,"Voir le projet");a.href=sur(g.lien);a.target="_blank";a.rel="noopener noreferrer";tx.appendChild(a);}
    it.appendChild(tx);box.appendChild(it);
  });
}
cats.forEach(function(c,i){var b=el("button",null,c);b.type="button";b.setAttribute("aria-pressed",i===0);b.addEventListener("click",function(){document.querySelectorAll("#chips button").forEach(function(x){x.setAttribute("aria-pressed",x===b);});galerie(c);});document.getElementById("chips").appendChild(b);});
galerie("Tous");

// Blog (les articles vides sont ignorés)
document.getElementById("posts").textContent="";
C.blog.filter(function(p){return p.titre&&p.titre.trim();}).forEach(function(p){
  var a=el("article","post");a.appendChild(el("small",null,new Date(p.date).toLocaleDateString("fr-FR",{day:"numeric",month:"long",year:"numeric"})));
  a.appendChild(el("h3",null,p.titre));a.appendChild(el("p",null,p.resume));
  var b=el("a",null,"Lire l’article");b.href=p.slug+".html";
  a.appendChild(b);document.getElementById("posts").appendChild(a);
});

// Assistant
var bb=document.getElementById("botbtn"),bot=document.getElementById("bot"),bl=document.getElementById("botlog"),bq=document.getElementById("botq");
function dire(t,moi){bl.appendChild(el("div","m "+(moi?"me":"bt"),t));bl.scrollTop=bl.scrollHeight;}
var QR=[
  ["Vos services",function(){return "Nous proposons : "+C.tarifs.map(function(t){return t.nom;}).join(", ")+".";}],
  ["Les prix",function(){return "Nos prix de départ ("+Px.get()+") : "+C.tarifs.map(function(t){return t.nom+" "+(prixOk(t)?Px.text(t.cle):"sur devis");}).join(" ; ")+". Prix de départ indicatifs, confirmés au devis. Changez de devise (GNF, FCFA, USD) au-dessus des tarifs, ou utilisez le calculateur de devis.";}],
  ["Délai",function(){return "Un site vitrine est prêt en 5 jours maximum après validation du projet et réception de vos contenus. Pour le reste, le délai est précisé au devis.";}],
  ["Hébergement",function(){return "L’hébergement est gratuit pendant 1 an. Le nom de domaine est proposé en option.";}]
];
QR.push(["Paiement",function(){return "Le mode de paiement est convenu ensemble sur WhatsApp, avant le début du travail.";}]);
QR.forEach(function(q){var b=el("button",null,q[0]);b.type="button";b.addEventListener("click",function(){dire(q[0],true);setTimeout(function(){dire(q[1]());},250);});bq.appendChild(b);});
var w=el("a",null,"Parler sur WhatsApp");w.href=lien("Bonjour, j’ai une question sur vos services.");w.target="_blank";bq.appendChild(w);
// Saisie libre (mots-clés) et demande de devis guidée : la demande remplit le formulaire de contact.
(function(){
  var etape=-1,dem={};
  var QS=["Quel est votre nom ?","Votre numéro de téléphone (avec l’indicatif) ?","Décrivez votre besoin en une phrase."];
  var form=el("form","bf"),champ=el("input"),ok=el("button",null,"Envoyer");
  champ.type="text";champ.maxLength=300;champ.placeholder="Écrivez ici…";champ.setAttribute("aria-label","Votre message");champ.autocomplete="off";
  ok.type="submit";form.appendChild(champ);form.appendChild(ok);bot.appendChild(form);
  function devis(){etape=0;dem={};dire("Ces informations servent à vous recontacter. Écrivez « annuler » pour arrêter.");dire(QS[0]);champ.focus();}
  function preparer(){
    etape=-1;
    document.getElementById("nom").value=dem.n;
    document.getElementById("tel").value=dem.t;
    document.getElementById("msg").value=dem.b;
    dire("Merci "+dem.n+" ! Votre demande est prête dans le formulaire. Vérifiez le service souhaité, puis appuyez sur le bouton d’envoi.");
    var a=el("button","vf","Voir le formulaire");a.type="button";
    a.addEventListener("click",function(){ouvrirBot(false);document.getElementById("form").scrollIntoView({block:"start"});document.getElementById("svc").focus({preventScroll:true});});
    bl.appendChild(a);bl.scrollTop=bl.scrollHeight;
  }
  function repondre(q){
    for(var i=0;i<QR.length;i++)if(QR[i][0]===q){dire(QR[i][1]());return;}
  }
  form.addEventListener("submit",function(e){
    e.preventDefault();
    var v=champ.value.trim();if(!v)return;champ.value="";dire(v,true);
    var n=v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
    if(etape>=0){
      if(n==="annuler"){etape=-1;dire("Demande annulée.");return;}
      if(etape===1&&v.replace(/\D/g,"").length<8){dire("Ce numéro semble trop court. Réessayez, ou écrivez « annuler ».");return;}
      dem[["n","t","b"][etape]]=v;etape++;
      if(etape<QS.length)dire(QS[etape]);else preparer();
      return;
    }
    if(/devis|commander/.test(n))devis();
    else if(/\b(prix|tarifs?|coute?|coutent)\b/.test(n))repondre("Les prix");
    else if(/delai|combien de temps|\bjours?\b/.test(n))repondre("Délai");
    else if(/heberg|domaine/.test(n))repondre("Hébergement");
    else if(/paiement|payer/.test(n))repondre("Paiement");
    else if(/service|proposez/.test(n))repondre("Vos services");
    else if(/^(bonjour|salut|salam|bonsoir)/.test(n))dire("Bonjour ! Que puis-je faire pour vous ?");
    else dire("Je n’ai pas compris. Choisissez un bouton, ou écrivez-nous sur WhatsApp.");
  });
  var d=el("button",null,"Demander un devis");d.type="button";
  d.addEventListener("click",function(){dire("Demander un devis",true);devis();});
  bq.insertBefore(d,w);
})();
// Ouvre/ferme l'assistant : le focus entre dans la fenêtre à l'ouverture, revient au bouton à la fermeture, Échap ferme.
function ouvrirBot(o){
  bot.hidden=!o; bb.setAttribute("aria-expanded",o);
  if(o){ if(!bl.childNodes.length)dire("Bonjour ! Je peux répondre à vos questions sur nos services, nos prix et nos délais. Pour une demande précise, écrivez-nous sur WhatsApp."); bot.setAttribute("tabindex","-1"); bot.focus(); }
  else bb.focus();
}
bb.addEventListener("click",function(){ ouvrirBot(bot.hidden); });
document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&!bot.hidden) ouvrirBot(false); });
w.rel="noopener noreferrer";

// Boutons WhatsApp
document.querySelectorAll("[data-wa]").forEach(function(a){ a.href = lien(a.getAttribute("data-wa")); });
document.getElementById("an").textContent = new Date().getFullYear();

// Menu mobile animé
var burger = document.getElementById("burger"), menu = document.getElementById("menu");
function setMenu(o){ menu.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); burger.setAttribute("aria-label", o ? "Fermer le menu" : "Ouvrir le menu"); }
burger.addEventListener("click", function(){ setMenu(!menu.classList.contains("open")); });
menu.addEventListener("click", function(e){ if(e.target.tagName === "A") setMenu(false); });
document.addEventListener("keydown", function(e){ if(e.key === "Escape") setMenu(false); });
document.addEventListener("click", function(e){ if(!menu.contains(e.target) && !burger.contains(e.target)) setMenu(false); });

// "Demander un devis" présélectionne le service
document.querySelectorAll("[data-s]").forEach(function(a){
  a.addEventListener("click", function(){ document.getElementById("svc").value = a.getAttribute("data-s"); });
});

// Lien actif du menu selon la section visible
var liens = document.querySelectorAll("nav a");
function actif(){
  var y = window.scrollY + 120, cur = liens[0];
  liens.forEach(function(a){ var t = document.querySelector(a.getAttribute("href")); if(t && t.offsetTop <= y) cur = a; });
  liens.forEach(function(a){ a.classList.toggle("act", a === cur); });
}
var hd = document.querySelector("header");
function ombre(){ hd.classList.toggle("sc", window.scrollY > 8); }
window.addEventListener("scroll", function(){ actif(); ombre(); }, {passive:true}); actif(); ombre();

// Apparition progressive au défilement (désactivée si l’appareil demande moins d’animations)
var calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".card,.work .item,.post,.pcard,.dom,.eq-hero .wrap,.eq-cta .wrap,.tw,.dv,.steps li,.faq details,.band .wrap").forEach(function(n){
  if(!n.classList.contains("rv") && !(n.parentElement && n.parentElement.closest(".rv"))) n.classList.add("rv");
});
document.querySelectorAll(".cards,.work,.posts,.pgrid,.doms,.steps").forEach(function(g){ var i = 0; [].forEach.call(g.children, function(c){ c.style.setProperty("--d", (Math.min(i++, 5) * 0.08) + "s"); }); });
var rv = document.querySelectorAll(".rv");
function fini(n){ setTimeout(function(){ n.classList.remove("rv", "on"); n.style.removeProperty("--d"); }, 1000); }
if(calme || !("IntersectionObserver" in window)){ rv.forEach(function(n){ n.classList.add("on"); fini(n); }); }
else {
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("on"); fini(e.target); io.unobserve(e.target); } });
  }, {threshold: .12});
  rv.forEach(function(n){ io.observe(n); });
}

// FAQ animée (le comportement natif reste actif sans JavaScript)
document.querySelectorAll(".faq details").forEach(function(d){
  var s = d.querySelector("summary"), an = null;
  s.addEventListener("click", function(e){
    if(calme || !d.animate) return;
    e.preventDefault();
    if(an) an.cancel();
    var h0 = d.offsetHeight;
    d.style.overflow = "hidden";
    if(d.open){
      an = d.animate({height: [h0 + "px", (s.offsetHeight + 2) + "px"]}, {duration: 300, easing: "ease"});
      an.onfinish = function(){ d.open = false; d.style.overflow = ""; an = null; };
    } else {
      d.open = true;
      an = d.animate({height: [h0 + "px", d.offsetHeight + "px"]}, {duration: 300, easing: "ease"});
      an.onfinish = function(){ d.style.overflow = ""; an = null; };
    }
  });
});

// Formulaire : validation, puis envoi par e-mail (Worker Cloudflare) si content.js > formEndpoint est renseigné ; sinon WhatsApp.
// Si l'envoi par e-mail échoue, la demande n'est jamais perdue : WhatsApp s'ouvre avec le message déjà rédigé.
var t0=Date.now(),tsId=null;
var MAIL_OK=/^https:\/\//.test(C.formEndpoint||""), TS_OK=MAIL_OK&&!!C.turnstileSiteKey;
var envoi=document.getElementById("envoi");
if(MAIL_OK){
  envoi.textContent="Envoyer";
  var ct=document.querySelector('[data-t="contact.texte"]');
  if(ct)ct.textContent=C.textes["contact.texteMail"]||"Remplissez le formulaire : votre demande nous parvient directement par e-mail. Vous pouvez aussi nous écrire sur WhatsApp.";
}
// Cloudflare Turnstile (anti-robot) : chargé seulement si formEndpoint et turnstileSiteKey sont renseignés
if(TS_OK){var sc=document.createElement("script");sc.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";sc.async=true;sc.onload=function(){tsId=window.turnstile.render("#ts",{sitekey:C.turnstileSiteKey});};document.head.appendChild(sc);}
document.getElementById("form").addEventListener("submit", function(e){
  e.preventDefault();
  var nom=document.getElementById("nom"), tel=document.getElementById("tel"), err=document.getElementById("err");
  [nom,tel].forEach(function(c){ c.classList.remove("bad"); c.removeAttribute("aria-invalid"); });
  var erreur=function(c,m){ c.classList.add("bad"); c.setAttribute("aria-invalid","true"); err.textContent=m; c.focus(); };
  if(!nom.value.trim()){ erreur(nom,"Indiquez votre nom."); return; }
  if(tel.value.replace(/\D/g,"").length<8){ erreur(tel,"Indiquez un numéro de téléphone valide (8 chiffres minimum)."); return; }
  err.textContent="";
  var v=function(id){ return document.getElementById(id).value.trim(); };
  var t="Bonjour, je m’appelle "+v("nom")+".\nService souhaité : "+v("svc")+".\nMon téléphone : "+v("tel")+".";
  if(v("ent")) t+="\nEntreprise : "+v("ent")+".";
  if(v("bud")) t+="\nBudget : "+v("bud")+".";
  if(v("msg")) t+="\nMessage : "+v("msg");
  // Anti-spam : champ piège, délai minimal, une demande toutes les 30 s
  if(document.getElementById("site").value) return;
  if(Date.now()-t0<3000){ err.textContent="Un instant, puis réessayez."; return; }
  try{ var last=+sessionStorage.getItem("sk_last")||0; if(Date.now()-last<30000){ err.textContent="Votre message vient d’être envoyé. Patientez quelques secondes."; return; } }catch(x){}
  var marque=function(){ try{ sessionStorage.setItem("sk_last",Date.now()); }catch(x){} };
  // Pas de Worker configuré : WhatsApp directement
  if(!MAIL_OK){ marque(); window.open(lien(t),"_blank","noopener,noreferrer"); return; }
  var tok=tsId!==null&&window.turnstile ? window.turnstile.getResponse(tsId) : "";
  if(TS_OK&&!tok){ err.textContent="Validez la vérification anti-robot, puis renvoyez."; return; }
  err.textContent="Envoi en cours…"; envoi.disabled=true;
  var ctl=window.AbortController ? new AbortController() : null, to=setTimeout(function(){ if(ctl) ctl.abort(); },12000);
  var fin=function(){ clearTimeout(to); envoi.disabled=false; if(window.turnstile&&tsId!==null) try{ window.turnstile.reset(tsId); }catch(x){} };
  // Plan de secours : lien WhatsApp visible (les navigateurs bloquent souvent une fenêtre ouverte après un envoi réseau) + tentative d'ouverture
  var whatsapp=function(){
    err.textContent="L’envoi par e-mail a échoué. Envoyez plutôt votre message sur WhatsApp : ";
    var a=el("a","btn btn-wa","Ouvrir WhatsApp avec mon message"); a.href=lien(t); a.target="_blank"; a.rel="noopener noreferrer"; err.appendChild(a);
    window.open(lien(t),"_blank","noopener,noreferrer");
  };
  fetch(C.formEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl?ctl.signal:undefined,body:JSON.stringify({nom:v("nom"),ent:v("ent"),tel:v("tel"),svc:v("svc"),bud:v("bud"),msg:v("msg"),site:"",token:tok})})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ return {s:r.status,ok:r.ok&&d.ok!==false,d:d}; }); })
    .then(function(x){
      fin();
      if(x.ok){ marque(); err.textContent="Merci, votre message est envoyé. Nous vous répondons vite."; document.getElementById("form").reset(); return; }
      // Erreur de saisie ou anti-robot : on l'explique ; panne du service : plan de secours WhatsApp
      if(x.s===400||x.s===403){ err.textContent=(x.d.error ? x.d.error+". " : "")+(x.s===403 ? "Validez la vérification anti-robot puis renvoyez." : "Corrigez puis renvoyez."); return; }
      whatsapp();
    })
    .catch(function(){ fin(); whatsapp(); });
});

(function(){
  var t=document.getElementById("toast"),h;
  function hide(){if(!t)return;t.classList.remove("show");clearTimeout(h);setTimeout(function(){t.hidden=true},300)}
  function show(){if(!t)return;t.hidden=false;void t.offsetWidth;t.classList.add("show");clearTimeout(h);h=setTimeout(hide,5000)}
  document.querySelectorAll("[data-soon]").forEach(function(b){b.addEventListener("click",show)});
  if(t){t.querySelector(".to-x").addEventListener("click",hide);document.addEventListener("keydown",function(e){if(e.key==="Escape")hide()})}
  var box=document.querySelector(".ap-video");
  if(box){var v=box.querySelector("video"),pb=box.querySelector(".ap-play");
    pb.addEventListener("click",function(){v.play()});
    v.addEventListener("play",function(){box.classList.add("on")});
    v.addEventListener("ended",function(){box.classList.remove("on");v.load()});}
})();

// Équipe : fiche détaillée d'un membre dans une modale accessible (Échap, clic extérieur, focus piégé, retour du focus)
(function(){
  var pm = document.getElementById("pm"); if(!pm) return;
  var box = pm.querySelector(".pm-box"), membres = (C.equipe && C.equipe.membres) || [], dernier = null, tempo = 0;
  var FOC = 'a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function par(id){ for(var i=0;i<membres.length;i++){ if(membres[i].id===id) return membres[i]; } return null; }
  function txt(id,v){ document.getElementById(id).textContent = v || ""; }
  function liste(id,items,cls){ var ul=document.getElementById(id); ul.textContent=""; (items||[]).forEach(function(t){ ul.appendChild(el("li",null,t)); }); }
  function remplir(m){
    var im = document.getElementById("pm-img"); im.src = m.photo; im.alt = m.alt || ("Portrait de " + m.nom); im.width = m.w || 800; im.height = m.h || 1000; im.style.setProperty("--op", m.pos || "50% 20%");
    txt("pm-role", m.role); txt("pm-nom", m.affiche || m.nom); txt("pm-pos", m.positionnement); txt("pm-bio", m.bio);
    liste("pm-resp", m.detail || m.resp); liste("pm-tags", m.competences);
    var lk = document.getElementById("pm-lk"); lk.textContent = "";
    (m.liens||[]).forEach(function(l){ var u = sur(l.url); if(!u||!l.label) return; var a = el("a",null,l.label); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", l.label + " de " + (m.affiche||m.nom)); lk.appendChild(a); });
    box.querySelector(".pm-tx").scrollTop = 0;
  }
  function ouvrir(id, declencheur){
    var m = par(id); if(!m) return;
    clearTimeout(tempo); dernier = declencheur || document.activeElement; remplir(m);
    pm.hidden = false; document.body.classList.add("pm-lock"); void pm.offsetWidth; pm.classList.add("open");
    box.focus();
  }
  function fermer(){
    if(pm.hidden) return;
    pm.classList.remove("open"); document.body.classList.remove("pm-lock");
    tempo = setTimeout(function(){ pm.hidden = true; }, 300);
    if(dernier && dernier.focus) dernier.focus();
  }
  document.querySelectorAll("[data-profil]").forEach(function(b){ b.addEventListener("click", function(){ ouvrir(b.getAttribute("data-profil"), b); }); });
  pm.addEventListener("click", function(e){ if(e.target.closest("[data-close]")) fermer(); });
  document.addEventListener("keydown", function(e){
    if(pm.hidden) return;
    if(e.key === "Escape"){ e.preventDefault(); e.stopImmediatePropagation(); fermer(); return; }
    if(e.key === "Tab"){
      var f = [].filter.call(box.querySelectorAll(FOC), function(n){ return n.offsetParent !== null; });
      if(!f.length){ e.preventDefault(); box.focus(); return; }
      var a = f[0], z = f[f.length-1];
      if(e.shiftKey && (document.activeElement === a || document.activeElement === box)){ e.preventDefault(); z.focus(); }
      else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); }
    }
  }, true);
})();
