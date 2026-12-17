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

// Réalisations : filtres sur les fiches écrites par build.js
(function(){
  var chips=document.getElementById("chips"), vide=document.getElementById("pf-vide"), fiches=document.querySelectorAll("#gal .proj");
  if(!chips) return;
  ["Tous","Sites web","Boutiques en ligne","Applications","Design graphique","Communication digitale"].forEach(function(c,i){
    var b=el("button",null,c); b.type="button"; b.setAttribute("aria-pressed",i===0);
    b.addEventListener("click",function(){
      chips.querySelectorAll("button").forEach(function(x){ x.setAttribute("aria-pressed",x===b); });
      var n=0; fiches.forEach(function(f){ var ok=c==="Tous"||f.getAttribute("data-cat")===c; f.hidden=!ok; if(ok){ n++; f.classList.remove("rv"); } });
      vide.hidden=n>0;
    });
    chips.appendChild(b);
  });
})();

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

// Lien actif du menu : la dernière rubrique dont le haut a dépassé le menu fixe (indépendant de l'ordre des liens)
var liens = document.querySelectorAll("nav#menu a");
function actif(){
  var seuil = document.querySelector("header").offsetHeight + 40, cur = liens[0], haut = -Infinity;
  liens.forEach(function(a){ var t = document.querySelector(a.getAttribute("href")); if(!t) return; var y = t.getBoundingClientRect().top; if(y <= seuil && y > haut){ haut = y; cur = a; } });
  if(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = liens[liens.length-1];
  liens.forEach(function(a){ a.classList.toggle("act", a === cur); if(a === cur) a.setAttribute("aria-current","location"); else a.removeAttribute("aria-current"); });
}
var hd = document.querySelector("header");
function ombre(){ hd.classList.toggle("sc", window.scrollY > 8); }
window.addEventListener("scroll", function(){ actif(); ombre(); }, {passive:true}); actif(); ombre();

// Apparition progressive au défilement (désactivée si l’appareil demande moins d’animations)
var calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".card,.proj,.post,.sec,.tm,.at-grid figure,.pcard,.dom,.eq-hero .wrap,.eq-cta .wrap,.tw,.dv,.steps li,.faq details,.band .wrap").forEach(function(n){
  if(!n.classList.contains("rv") && !(n.parentElement && n.parentElement.closest(".rv"))) n.classList.add("rv");
});
document.querySelectorAll(".cards,.pf,.posts,.pgrid,.doms,.steps,.secs").forEach(function(g){ var i = 0; [].forEach.call(g.children, function(c){ c.style.setProperty("--d", (Math.min(i++, 5) * 0.08) + "s"); }); });
var rv = document.querySelectorAll(".rv");
function fini(n){ setTimeout(function(){ n.classList.remove("rv", "on"); n.style.removeProperty("--d"); }, 1000); }
if(calme || !("IntersectionObserver" in window)){ rv.forEach(function(n){ n.classList.add("on"); fini(n); }); }
else {
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add("on"); fini(e.target); io.unobserve(e.target); } });
  }, {threshold: .08});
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

// Formulaires (contact et devis par secteur) : une seule chaîne d'envoi.
// Envoi par e-mail (Worker Cloudflare) si content.js > formEndpoint est renseigné ; sinon WhatsApp.
// Un succès n'est affiché que si le Worker répond { ok: true }. Si l'envoi échoue, la demande n'est pas perdue : WhatsApp.
var t0=Date.now();
var MAIL_OK=/^https:\/\//.test(C.formEndpoint||""), TS_OK=MAIL_OK&&!!C.turnstileSiteKey;
// Cloudflare Turnstile (anti-robot) : chargé seulement si formEndpoint et turnstileSiteKey sont renseignés
var tsPret=[], tsCharge=false;
function turnstileDans(boite, fait){
  if(!TS_OK) return;
  var rendre=function(){ fait(window.turnstile.render(boite,{sitekey:C.turnstileSiteKey})); };
  if(window.turnstile){ rendre(); return; }
  tsPret.push(rendre);
  if(tsCharge) return; tsCharge=true;
  var sc=document.createElement("script"); sc.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; sc.async=true;
  sc.onload=function(){ tsPret.splice(0).forEach(function(f){ f(); }); };
  sc.onerror=function(){ tsCharge=false; tsPret.length=0; };
  document.head.appendChild(sc);
}
// o : { data, texte (message WhatsApp), piege, zone (message d'état), bouton, tsId(), reussi(), redige() }
function envoyer(o){
  var z=o.zone;
  var etat=function(m,ok){ z.textContent=m; z.classList.toggle("ok",!!ok); };
  var lienWa=function(avant){ etat(avant); var a=el("a","btn btn-wa","Ouvrir WhatsApp avec mon message"); a.href=lien(o.texte); a.target="_blank"; a.rel="noopener noreferrer"; z.appendChild(a); };
  if(o.piege) return;
  if(Date.now()-t0<3000){ etat("Un instant, puis réessayez."); return; }
  try{ var last=+sessionStorage.getItem("sk_last")||0; if(Date.now()-last<30000){ etat("Votre message vient d’être envoyé. Patientez quelques secondes."); return; } }catch(x){}
  var marque=function(){ try{ sessionStorage.setItem("sk_last",Date.now()); }catch(x){} };
  // Pas de Worker configuré : WhatsApp. Rien n'est transmis tant que le visiteur n'appuie pas sur « Envoyer » dans WhatsApp.
  if(!MAIL_OK){
    window.open(lien(o.texte),"_blank","noopener,noreferrer");
    lienWa("Dernière étape : appuyez sur « Envoyer » dans WhatsApp pour nous transmettre votre demande. Si WhatsApp ne s’est pas ouvert : ");
    if(o.redige) o.redige();
    return;
  }
  var id=o.tsId(), tok=id!=null&&window.turnstile ? window.turnstile.getResponse(id) : "";
  if(TS_OK&&!tok){ etat("Validez la vérification anti-robot, puis renvoyez."); return; }
  etat("Envoi en cours…"); o.bouton.disabled=true;
  var ctl=window.AbortController ? new AbortController() : null, to=setTimeout(function(){ if(ctl) ctl.abort(); },12000);
  var fin=function(){ clearTimeout(to); o.bouton.disabled=false; if(window.turnstile&&id!=null) try{ window.turnstile.reset(id); }catch(x){} };
  var secours=function(){ lienWa("L’envoi par e-mail a échoué. Envoyez plutôt votre message sur WhatsApp : "); window.open(lien(o.texte),"_blank","noopener,noreferrer"); };
  var corps=o.data; corps.site=""; corps.token=tok;
  fetch(C.formEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl?ctl.signal:undefined,body:JSON.stringify(corps)})
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ return {s:r.status,ok:r.ok&&d.ok===true,d:d}; }); })
    .then(function(x){
      fin();
      if(x.ok){ marque(); etat("Merci, votre demande est envoyée. Nous vous répondons vite.",true); o.reussi(); return; }
      // Erreur de saisie ou anti-robot : on l'explique ; panne du service : plan de secours WhatsApp
      if(x.s===400||x.s===403){ etat((x.d.error ? x.d.error+". " : "")+(x.s===403 ? "Validez la vérification anti-robot puis renvoyez." : "Corrigez puis renvoyez.")); return; }
      if(x.s===429){ etat("Trop de demandes : réessayez dans quelques minutes."); return; }
      secours();
    })
    .catch(function(){ fin(); secours(); });
}
// Validation : un message sous chaque champ fautif, le premier reçoit le focus
function verifier(regles){
  var premier=null;
  regles.forEach(function(r){
    var c=document.getElementById(r[0]), id=r[0]+"-err", m=document.getElementById(id), faux=!r[1](c.value.trim());
    if(!m){ m=el("span","ferr"); m.id=id; c.parentNode.appendChild(m); c.setAttribute("aria-describedby",id); }
    m.textContent=faux?r[2]:""; c.classList.toggle("bad",faux);
    if(faux){ c.setAttribute("aria-invalid","true"); premier=premier||c; } else c.removeAttribute("aria-invalid");
  });
  if(premier) premier.focus();
  return !premier;
}
var rempli=function(v){ return v.length>0; }, telOk=function(v){ return v.replace(/\D/g,"").length>=8 && !/[^\d\s+().-]/.test(v); };
var val=function(id){ return document.getElementById(id).value.trim(); };

// --- Formulaire de contact ---
(function(){
  var form=document.getElementById("form"), bouton=document.getElementById("envoi"), zone=document.getElementById("err"), tsId=null;
  if(MAIL_OK){
    bouton.textContent="Envoyer";
    var ct=document.querySelector('[data-t="contact.texte"]');
    if(ct)ct.textContent=C.textes["contact.texteMail"]||"Remplissez le formulaire : votre demande nous parvient directement par e-mail. Vous pouvez aussi nous écrire sur WhatsApp.";
  }
  turnstileDans("#ts",function(i){ tsId=i; });
  form.addEventListener("submit",function(e){
    e.preventDefault(); zone.textContent="";
    if(!verifier([["nom",rempli,"Indiquez votre nom."],["tel",telOk,"Indiquez un numéro de téléphone valide (8 chiffres minimum)."]])) return;
    var t="Bonjour, je m’appelle "+val("nom")+".\nService souhaité : "+val("svc")+".\nMon téléphone : "+val("tel")+".";
    if(val("ent")) t+="\nEntreprise : "+val("ent")+".";
    if(val("bud")) t+="\nBudget : "+val("bud")+".";
    if(val("msg")) t+="\nMessage : "+val("msg");
    envoyer({data:{nom:val("nom"),ent:val("ent"),tel:val("tel"),svc:val("svc"),bud:val("bud"),msg:val("msg")}, texte:t, piege:!!val("site"),
      zone:zone, bouton:bouton, tsId:function(){ return tsId; }, reussi:function(){ form.reset(); }});
  });
})();

// --- Devis par secteur : une seule fenêtre, préremplie selon l'activité choisie ---
(function(){
  var dlg=document.getElementById("dq"); if(!dlg || typeof dlg.showModal!=="function") return; // sinon le lien WhatsApp reste actif
  var form=document.getElementById("dq-form"), bouton=document.getElementById("dq-envoi"), zone=document.getElementById("dq-etat"), sec=document.getElementById("dq-sec");
  var tsId=null, tsDemande=false, retour=null;
  if(MAIL_OK) bouton.textContent="Envoyer ma demande";
  function ouvrir(id, origine){
    var i=-1; [].forEach.call(sec.options,function(o,n){ if(o.getAttribute("data-id")===id) i=n; });
    if(i<0) return false;
    retour=origine||null; sec.selectedIndex=i;
    var o=sec.options[i];
    document.getElementById("dq-titre").textContent="Devis : "+o.value;
    document.getElementById("dq-svc").value=o.getAttribute("data-svc");
    zone.textContent=""; zone.classList.remove("ok");
    form.querySelectorAll(".ferr").forEach(function(m){ m.textContent=""; });
    form.querySelectorAll(".bad").forEach(function(c){ c.classList.remove("bad"); c.removeAttribute("aria-invalid"); });
    dlg.showModal(); document.body.classList.add("pm-lock"); dlg.scrollTop=0;
    document.getElementById("dq-nom").focus({preventScroll:true});
    if(TS_OK&&!tsDemande){ tsDemande=true; turnstileDans("#dq-ts",function(n){ tsId=n; }); }
    return true;
  }
  document.querySelectorAll("a[data-secteur]").forEach(function(a){
    a.setAttribute("aria-haspopup","dialog");
    a.addEventListener("click",function(e){ if(ouvrir(a.getAttribute("data-secteur"),a)) e.preventDefault(); });
  });
  dlg.querySelector(".dq-x").addEventListener("click",function(){ dlg.close(); });
  dlg.addEventListener("click",function(e){ if(e.target===dlg) dlg.close(); });
  dlg.addEventListener("close",function(){ document.body.classList.remove("pm-lock"); if(retour) retour.focus({preventScroll:true}); });
  sec.addEventListener("change",function(){ document.getElementById("dq-titre").textContent="Devis : "+sec.value; });
  form.addEventListener("submit",function(e){
    e.preventDefault(); zone.textContent="";
    if(!verifier([["dq-nom",rempli,"Indiquez votre nom et votre prénom."],["dq-ent",rempli,"Indiquez le nom de votre entreprise ou de votre activité."],
      ["dq-tel",telOk,"Indiquez un numéro de téléphone valide (8 chiffres minimum)."],["dq-ville",rempli,"Indiquez votre ville en Guinée."],
      ["dq-svc",rempli,"Choisissez le service recherché."],["dq-msg",function(v){ return v.length>=10; },"Décrivez votre projet en quelques mots (10 caractères minimum)."]])) return;
    // Le secteur et la ville voyagent dans le message : le Worker existant les transmet sans modification
    var msg="Secteur d’activité : "+sec.value+"\nVille : "+val("dq-ville")+"\n\n"+val("dq-msg");
    var svc=(val("dq-svc")+" – "+sec.options[sec.selectedIndex].getAttribute("data-court")).slice(0,80);
    var t="Bonjour, je demande un devis.\nNom : "+val("dq-nom")+"\nEntreprise : "+val("dq-ent")+"\nTéléphone : "+val("dq-tel")+"\nService : "+val("dq-svc")+(val("dq-bud")?"\nBudget : "+val("dq-bud"):"")+"\n"+msg;
    envoyer({data:{nom:val("dq-nom"),ent:val("dq-ent"),tel:val("dq-tel"),svc:svc,bud:val("dq-bud"),msg:msg}, texte:t, piege:!!val("dq-site"),
      zone:zone, bouton:bouton, tsId:function(){ return tsId; }, reussi:function(){ var s=sec.selectedIndex; form.reset(); sec.selectedIndex=s; }});
  });
  var q=/[?&]secteur=([a-z]+)/.exec(location.search); if(q) ouvrir(q[1]);
})();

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
