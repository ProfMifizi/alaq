/* Couche « Les Mystères de Diya » — dans l'app (build 280, 25/11/2026). GÉNÉRÉE par outils/preparer-mysteres-prod.py depuis la préview v17 : on corrige les préviews, puis on relance le script.
   Elle ENVELOPPE les vraies fonctions de rendu (renderHome, renderIslam, renderProg, showTab, setBanner) et ajoute ses écrans : les neuf indices d'une unité, la scène à compléter, l'histoire, la collection,
   le Profil en trois volets avec la carte joueuse, le disque qui change de tenue et d'arrière-plan. Script classique chargé À LA DEMANDE par mysteres-chargeur.js (chez tout le monde).
   ÉTAT : ce qui se garde vit dans S.louma (créé au premier besoin, jamais dans DEF : doReset ne recharge pas la page), l'état d'écran vit ici. L'attribution des indices est DÉRIVÉE des disques faits
   (S.done) : la leçon k de l'unité u donne une pièce du puzzle de SON histoire ; une histoire par unité (histoire n = unité n, 09/12 : DV5_HIST), une unité sans histoire montre ses neuf carrés vides et « Mystère à venir ». LA BOUTIQUE EST OUVERTE : l'achat se fait chez le SERVEUR (acheter_diya), jamais sur le téléphone. */
(function(){
'use strict';
if(window.LM) return;
const D = document;
const DV = window.DV5, DY = window.DIYA;
const $ = s => D.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NB = 9;
/* l'état : ce qui se garde vit dans S.louma (réparé à chaque lecture), l'état d'écran dans UI, les choix de Myriam du 24/11 dans FIXE */
const UI = {page:null, onglet:'carte', depuis:'prog', vue:null};
const FIXE = {bandeau:'integre', filmAr:18, filmPos:'haut', coins:'epi', valo:3, retouches:true, nom:'Diya'};
const DEFAUT = () => ({ordre:DV5_ORDRE, acquises:{}, poses2:{}, vus2:{}, collectees2:{}, habillage:'classique', possedes:['classique'], fondsPoss:['nuit'], fondCarte:'uni', fondProfil:'uni', coulCarte:'', coulProfil:'', recitBonus:false, frSous:true});
function L(){
  const s = window.S; if(!s.louma || typeof s.louma !== 'object' || Array.isArray(s.louma)) s.louma = DEFAUT();
  const l = s.louma, d = DEFAUT();
  DV5_MIGRER(l, u => Array.from({length:NB}, (_, k) => !!(s.done || {})[dkey(u, k)]));       // le nouvel ordre des histoires (09/12) : avant toute réparation, à chaque lecture (idempotent)
  for(const k in d){ if(l[k] == null || typeof l[k] !== typeof d[k] || Array.isArray(l[k]) !== Array.isArray(d[k])) l[k] = d[k]; }
  if(l.possedes.indexOf('classique') < 0) l.possedes.unshift('classique');
  if(l.fondsPoss.indexOf('nuit') < 0) l.fondsPoss.unshift('nuit');
  if(!(l.fondCarte === 'uni' || CARTE.fondDeBoutique(l.fondCarte))) l.fondCarte = 'uni';
  if(!(l.fondProfil === 'uni' || CARTE.fondDeBoutique(l.fondProfil))) l.fondProfil = 'uni';
  if(!CARTE.couleurOk(l.coulCarte)) l.coulCarte = '';
  if(!CARTE.couleurOk(l.coulProfil)) l.coulProfil = '';
  return l;
}
const mailCompte = () => { try{ return (CLOUD && CLOUD.user && CLOUD.user.email) || ''; }catch(e){ return ''; } };
const P = new Proxy({}, {
  get(_, k){ if(k in UI) return UI[k]; if(k in FIXE) return FIXE[k]; if(k === 'graines') return window.S.graines || 0; if(k === 'mail') return mailCompte(); return L()[DV5_CHAMPS[k] || k]; },      // P.poses lit poses2 : le nouvel ordre (09/12)
  set(_, k, v){ if(k in UI){ UI[k] = v; return true; } if(k in FIXE || k === 'mail') return true; if(k === 'graines'){ window.S.graines = v; return true; } L()[DV5_CHAMPS[k] || k] = v; return true; }
});
/* les arrière-plans (Boutique) — possédés, celui de la carte et celui du disque ; « uni » (crème en mode sombre, marron foncé en mode clair) est le défaut des DEUX */
const fondConnu = id => !!CARTE.fondDeBoutique(id);
const aFond = id => P.fondsPoss.indexOf(id) >= 0;
const fondCarteEff = () => (P.fondCarte === 'uni' || (fondConnu(P.fondCarte) && aFond(P.fondCarte))) ? P.fondCarte : 'uni';     // jamais un arrière-plan qu'on n'a pas acheté
/* la couleur de l'uni (gratuite) ; vide = le défaut */
const coulCarteEff = () => CARTE.couleurOk(P.coulCarte) ? P.coulCarte : '';
const coulProfilEff = () => CARTE.couleurOk(P.coulProfil) ? P.coulProfil : '';
const fondProfilEff = () => (P.fondProfil === 'uni' || (fondConnu(P.fondProfil) && aFond(P.fondProfil))) ? P.fondProfil : 'uni';

/* ——— les neuf objets, dans l'ordre où ils arrivent (un par leçon) : les VRAIS objets (Artlist), leurs emplacements viennent de la couverture ——— */
const OBJ = [
  {id:'lune',     nom:'La lune'},
  {id:'sacs',     nom:'Les sacs de blé'},
  {id:'jarres',   nom:'Les jarres'},
  {id:'lanterne', nom:'La lanterne'},
  {id:'porte',    nom:'La porte d’entrée'},
  {id:'natte',    nom:'La natte, le coussin et la couverture'},
  {id:'feuillet', nom:'Le feuillet d’Āyat al-Kursī'},
  {id:'bulle',    nom:'La bulle de protection'},
  {id:'sandales', nom:'Les sandales et le turban'}
];
/* ——— une histoire par unité (histoire n = unité n, 09/12) : DV5_HIST[u] (u = l'indice de l'unité, 0 = unité 1) porte son récit et son identifiant PERMANENT `id`
   (le nom de ses fichiers : puzzle-<id>, recit-<id>, mystere-<id>-mNN), la graine du mélange de ses pièces et l'encre de son titre : une histoire qui change d'unité
   garde son visage. La bulle en deux couches n'existe que dans le visiteur de la nuit. ——— */
const HIST = window.DV5_HIST || {};
const SCENES = {}, RECIT = {}, ENCRES = {};
Object.keys(HIST).forEach(k => {
  const h = HIST[k], u = +k; RECIT[u] = h.recit; ENCRES[u] = h.encre;
  SCENES[u] = h.visiteur ? {obj: OBJ, base: DV.base, positions: DV.positions, emplacements: DV.emplacements, couverture: 'couverture-v3', bulle: 7, lieu: 'la cour de nuit'}
                         : {obj: h.objets, base: h.base, positions: h.positions, emplacements: h.emplacements, couverture: 'couverture', bulle: -1, lieu: h.lieu};
});
const U_VISITEUR = +(Object.keys(HIST).find(k => HIST[k].visiteur) || 0);
const GRAINE = u => HIST[u] ? HIST[u].graine : u;
const SC = u => SCENES[u] || SCENES[U_VISITEUR];
const objDe = (u, i) => SC(u).obj[i];
const objSrc = (u, i) => SC(u).base + (i === SC(u).bulle ? 'bulle-icone' : objDe(u, i).id) + '.webp';
const objImg = (u, i) => '<img src="'+objSrc(u, i)+'" alt="">';
const IMG_CARTE = 'images-app-alaq/mysteres/carte/';
const IMG_VENIR = () => 'images-app-alaq/mysteres/indices/venir-v2.webp';
const venirHTML = u => '<div class="lm-venir" role="img" aria-label="Mystère à venir, unité '+UNITS[u].no+'"><img class="lm-venir-img" src="'+IMG_VENIR()+'" alt=""></div>';
CARTE.cfg.objBase = DV.base; CARTE.cfg.policesBase = 'polices/'; CARTE.cfg.images = IMG_CARTE; CARTE.cfg.cssUrl = 'mysteres/carte.css';       // la carte vit ici dans l'app : ses images et ses polices ont d'autres adresses que dans sa préview

/* ——— le récit : des DIAPOS (une image, l'arabe du hadith, sa traduction), coupées ENTRE deux phrases du hadith ; chaque histoire dit où vivent ses images ——— */
const COUV_NAS = 11401;
if(window.DV5_OMAR){
  RECIT[COUV_NAS] = window.DV5_OMAR;
  ENCRES[COUV_NAS] = 'sombre';
}
const imagesDe = u => RECIT[u].base_images;
const DUREE_DIAPO = d => d.voix ? Math.round(d.voix.duree * 1000) + 1400 : 4500 + d.ar.length * 28;     // avec la voix : sa durée + 1,4 s de souffle ; sans : le temps de lire (6 à 9 s)
/* la voix de Sara : une prise = une clé de SONS (son.js) ; rien n'est assemblé à la lecture. Une diapo peut avoir PLUSIEURS parties, sur le même élément audio :
   la 16 = Sara, le verset d'al-Ḥuṣarī STREAMÉ (jamais copié : son adresse est dans la donnée, coupé à `de` + `duree`), Sara. Les horaires des cases sont sur la ligne du temps de la diapo entière. */
const voixPartiesDe = d => d.voix ? (d.voix.parties || [{ src: d.voix.src, duree: d.voix.duree }]) : [];
Object.keys(RECIT).forEach(u => RECIT[u].slides.forEach(d => voixPartiesDe(d).forEach((p, k) => { if(p.src && typeof inscrireLeSon === 'function') inscrireLeSon('mystere:' + u + ':' + d.n + (k ? ':' + k : ''), p.src); })));
let VOIX = null, voixDe = null;                                     // la façade de la voix (même interface qu'un élément audio) et la diapo dont elle porte la voix
let AUD = null, vParts = [], vK = 0, vDeb = [], vVeille = 0, vFini = false, vEveil = false;   // l'élément audio (un seul), les parties de la diapo, la partie en cours, leurs débuts, le guet du flux, la fin, le silence du réveil
const voixUrl = (d, k) => { try{ const p = voixPartiesDe(d)[k || 0]; if(!p) return null; return p.flux || (typeof urlDe === 'function' ? urlDe('mystere:' + filmU + ':' + d.n + (k ? ':' + k : '')) : null); }catch(x){ return null; } };
function voixFacade(){
  return {
    get currentTime(){ const p = vParts[vK]; return AUD ? Math.max(0, (vDeb[vK] || 0) + AUD.currentTime - (p && p.de || 0)) : 0; },   // l'heure de la DIAPO
    get paused(){ return !AUD || AUD.paused; },
    get ended(){ return vFini; },
    pause(){ clearInterval(vVeille); if(AUD) AUD.pause(); },
    play(){ voixVeiller(); return AUD ? AUD.play() : undefined; }
  };
}
/* un flux n'est qu'une COUPE : on le surveille à l'horloge ; un fichier dit sa fin lui-même (« ended ») */
function voixVeiller(){ clearInterval(vVeille); vVeille = setInterval(() => { const p = vParts[vK]; if(AUD && !AUD.paused && p && p.flux && AUD.currentTime >= (p.de || 0) + p.duree) voixSuivante(); }, 80); }
function voixSuivante(){
  clearInterval(vVeille);
  if(vK + 1 < vParts.length) voixLancer(vK + 1, 0);
  else{ vFini = true; try{ AUD.pause(); }catch(x){} }
}
function voixLancer(k, localS){
  const p = vParts[k], url = voixUrl(voixDe, k); vK = k;
  if(!p || !url){ voixSuivante(); return; }                          // une partie introuvable (hors ligne, flux muet) : silence, la suivante part
  if(AUD.getAttribute('data-url') !== url){ AUD.src = url; AUD.setAttribute('data-url', url); }
  try{ AUD.currentTime = (p.de || 0) + Math.max(0, localS || 0); }catch(x){}
  const q = AUD.play(); if(q && q.catch) q.catch(() => {});        // refus (réseau, iOS) : silence
  voixVeiller();
}
function voixDemarrer(d, depuisMs){
  if(!d || !d.voix) return;
  try{
    voixCreer(); vEveil = false;
    AUD.pause(); clearInterval(vVeille); voixDe = d; vParts = voixPartiesDe(d); vFini = false;
    let cum = 0; vDeb = vParts.map(p => { const x = cum; cum += p.duree; return x; });
    const t = Math.max(0, (depuisMs || 0) / 1000); let k = 0;
    while(k < vParts.length - 1 && t >= vDeb[k] + vParts[k].duree) k++;
    voixLancer(k, t - vDeb[k]);
    const s = RECIT[filmU].slides[shot + 1]; const u2 = s && s.voix && voixUrl(s, 0);
    if(u2 && !/^https?:/.test(u2)){ const a = new Audio(); a.preload = 'auto'; a.src = u2; }   // la suivante se charge d'avance (jamais un flux)
  }catch(x){}
}
/* l'élément audio, créé une fois ; tant qu'il joue le silence du réveil (vEveil), ses événements ne comptent pas */
function voixCreer(){
  if(AUD) return;
  AUD = new Audio(); AUD.preload = 'auto';
  AUD.addEventListener('playing', () => { if(!vEveil) voixPartie(); });
  AUD.addEventListener('ended', () => { if(!vEveil) voixSuivante(); });
  AUD.addEventListener('error', () => { if(!vEveil) voixSuivante(); });
  VOIX = voixFacade();
}
/* la voix démarre vraiment (après le chargement) : l'horloge de la diapo se cale sur elle, la diapo ne finit jamais AVANT sa voix */
function voixPartie(){
  if(!VOIX || !voixDe || !playing || RECIT[filmU].slides[shot] !== voixDe) return;
  restant = Math.max(300, DUREE_DIAPO(voixDe) - Math.round(VOIX.currentTime * 1000)); planifier();
}
function voixArreter(){ try{ if(VOIX) VOIX.pause(); }catch(x){} }
const voixEnCours = d => !!(VOIX && voixDe === d && !VOIX.paused && !VOIX.ended && VOIX.currentTime > 0);
/* l'heure de la diapo, en secondes : celle de la voix quand elle est lancée, sinon celle de l'horloge (les mêmes horaires, sans le son) */
function heureDiapo(d, reste, total){ return VOIX && voixDe === d && VOIX.currentTime > 0 ? VOIX.currentTime : (total - reste) / 1000; }
function finDiapo(){ const d = RECIT[filmU] && RECIT[filmU].slides[shot]; if(d && voixEnCours(d) && d.voix && VOIX.currentTime < d.voix.duree + 0.3){ timer = setTimeout(finDiapo, 300); return; } avancer(); }
/* LA MASCOTTE, comme dans la halte (src/film) : celle de l'app, dont la bouche et les anses suivent la voix de Sara (au repos pendant le verset d'al-Ḥuṣarī).
   Chaque image indique le côté de Diya. Sa taille et la place de ses pieds dépendent du lecteur. Sans le film (module pas encore chargé) ou sans mascotte dans l'app, l'histoire se passe de mascotte. */
let MASC = null, mascPrise = null, mascSegs = null, mascDe = null;
const mascAPI = () => { try{ return window.__alaqRecit && window.__alaqRecit.mascotte || null; }catch(x){ return null; } };
function mascCreer(e){
  if(MASC && MASC.obs) MASC.obs.disconnect();
  MASC = null; const A = mascAPI(); if(!A) return;
  const svg = A.creer(), film = e.querySelector('#lm5Film'); if(!svg || !film) return;
  const w = D.createElement('div'); w.className = 'lm-masc'; w.id = 'lmMasc'; w.appendChild(svg); film.appendChild(w);
  MASC = { w, svg }; A.bouche(svg, A.REPOS); A.bras(svg, { g: 0, d: 0 });
  // La légende et les commandes incluent déjà les marges de sécurité de l'appareil.
  const legende = e.querySelector('#lmLegende'), commandes = e.querySelector('.lm-film-actions');
  function calerDiya(){
    if(!film.clientHeight) return;
    const haut = e.dataset.pos === 'haut';
    const plafond = haut ? legende.offsetTop + legende.offsetHeight : e.querySelector('.lm-x').offsetTop + 44;
    const pieds = (haut ? commandes : legende).offsetTop - 10;
    const vb = svg.viewBox.baseVal;
    const largeur = Math.min(120, Math.max(74, film.clientWidth * .23), film.clientWidth * .27,
      Math.max(0, pieds - plafond - 6) * vb.width / vb.height);
    w.style.width = largeur + 'px';
    w.style.top = (pieds - film.offsetTop) + 'px';
  }
  calerDiya();
  if(window.ResizeObserver){
    MASC.obs = new ResizeObserver(calerDiya);
    [film, legende, commandes].forEach(el => MASC.obs.observe(el));
  }
}
function mascPoser(d){
  if(!MASC || !d) return; const m = d.masc || [50], A = mascAPI();
  MASC.w.style.left = Math.max(18, Math.min(82, m[0])) + '%';
  mascDe = d; mascPrise = null; mascSegs = null;
  const v = d.voix && d.voix.mascotte;
  if(v && A){ mascPrise = { jetons: [{ mots: v.mots }], env: Array.from(v.env, c => (c.charCodeAt(0) - 32) / 94), envPas: 0.02 }; mascSegs = A.segments(mascPrise); }
}
function mascAnimer(d, t){
  const A = mascAPI(); if(!MASC || !A) return;
  if(mascDe === d && mascPrise && voixEnCours(d)){ A.bouche(MASC.svg, A.poids(mascSegs, t)); A.bras(MASC.svg, A.angles(mascPrise, t, 'voix')); }
  else{ A.bouche(MASC.svg, A.REPOS); A.bras(MASC.svg, { g: 0, d: 0 }); }
}
/* les soudures (espaces insécables, typographie française, jamais un mot seul en bout de diapo) sont faites UNE FOIS dans les données (outils/preparer-secrets-diya-v7.py (copie fidèle de _apercu-secrets-diya-v7/donnees.js)) ; ici : seulement la mise en page */
const typo = t => String(t).replace(/\bal-/g, 'al\u2011').replace(/n° /g, 'n°\u00a0').replace(/Sharḥ as-sunna/g, 'Sharḥ\u00a0as\u2011sunna');    // le trait d'union insécable : « al-/Baghawī » ne se coupe plus

/* ——— v22 (02/12) : le PUZZLE — les neuf indices deviennent neuf pièces (3 × 3) de la couverture ; mêmes formes pour toutes les histoires, ordre mélangé (fixe pour une histoire) ——— */
const IMG_PUZZLE = 'images-app-alaq/mysteres/puzzle/';
const puzzleSrc = u => u === COUV_NAS ? window.__alaqNas.couverture : IMG_PUZZLE + 'puzzle-' + (HIST[u] ? HIST[u].id : HIST[U_VISITEUR].id) + '.webp';
const PZ_W = 1080, PZ_H = 1350, PZ_CW = 360, PZ_CH = 450, PZ_S = 360, PZ_T = 0.1, PZ_K_CASIER = 0.13, PZ_MARGE_G = 112;
/* le hasard est FIXE (une graine) : les formes ne changent jamais d'un appareil à l'autre ni d'une histoire à l'autre */
function pzAlea(a){ return function(){ let t = a += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pzArrondi = v => Math.round(v * 10) / 10;
/* un bord à tenon (le dessin du générateur de puzzle de Draradech) : dix points, trois courbes ; même taille de tenon sur les bords courts et longs */
function pzBord(L, k){
  const s = PZ_S, t = PZ_T, m = L / 2, b = k.b, c = k.c, d = k.d;
  return [[0, 0], [.2 * L, 0], [m + (b + d) * s, (c - t) * s], [m + (b - t) * s, (t + c) * s], [m + (b - 2 * t - d) * s, (3 * t + c) * s], [m + (b + 2 * t - d) * s, (3 * t + c) * s], [m + (b + t) * s, (t + c) * s], [m + (b + d) * s, (c - t) * s], [.8 * L, 0], [L, 0]];
}
const PZ_BORDS = (function(){
  const r = pzAlea(20261202), j = () => (r() * 2 - 1) * 0.04, k = () => ({b:j(), c:j(), d:j()});
  const H = [0, 1].map(y => [0, 1, 2].map(x => { const sg = (y + x) % 2 ? 1 : -1; return pzBord(PZ_CW, k()).map(([a, w]) => [x * PZ_CW + a, (y + 1) * PZ_CH + w * sg]); }));
  const V = [0, 1, 2].map(y => [0, 1].map(x => { const sg = (y + x) % 2 ? -1 : 1; return pzBord(PZ_CH, k()).map(([a, w]) => [(x + 1) * PZ_CW + w * sg, y * PZ_CH + a]); }));
  return {H, V};
})();
/* le contour d'une pièce, dans le sens des aiguilles d'une montre : un bord droit au bord de l'image, un bord à tenon partagé avec la voisine ailleurs */
function pzSegments(p){
  const r = Math.floor(p / 3), c = p % 3, x0 = c * PZ_CW, y0 = r * PZ_CH, x1 = x0 + PZ_CW, y1 = y0 + PZ_CH, segs = [];
  const bord = (pts, inv) => { const q = inv ? pts.slice().reverse() : pts; segs.push([q[0], q[1], q[2], q[3]], [q[3], q[4], q[5], q[6]], [q[6], q[7], q[8], q[9]]); };
  const ligne = (a, b) => segs.push([a, b]);
  if(r === 0) ligne([x0, y0], [x1, y0]); else bord(PZ_BORDS.H[r - 1][c], false);
  if(c === 2) ligne([x1, y0], [x1, y1]); else bord(PZ_BORDS.V[r][c], false);
  if(r === 2) ligne([x1, y1], [x0, y1]); else bord(PZ_BORDS.H[r][c], true);
  if(c === 0) ligne([x0, y1], [x0, y0]); else bord(PZ_BORDS.V[r][c - 1], true);
  return segs;
}
function pzChemin(p){
  const segs = pzSegments(p), f = q => pzArrondi(q[0]) + ' ' + pzArrondi(q[1]);
  return 'M' + f(segs[0][0]) + segs.map(s => s.length === 2 ? 'L' + f(s[1]) : 'C' + f(s[1]) + ' ' + f(s[2]) + ' ' + f(s[3])).join('') + 'Z';
}
/* la boîte d'une pièce, tenons compris (les courbes sont échantillonnées), avec 6 unités de marge pour le trait */
function pzBoite(p){
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const vu = (x, y) => { if(x < x0) x0 = x; if(y < y0) y0 = y; if(x > x1) x1 = x; if(y > y1) y1 = y; };
  pzSegments(p).forEach(s => {
    if(s.length === 2){ vu(s[0][0], s[0][1]); vu(s[1][0], s[1][1]); return; }
    for(let i = 0; i <= 24; i++){ const t = i / 24, m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t; vu(a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]); }
  });
  const x = Math.floor(x0 - 6), y = Math.floor(y0 - 6);
  return {x, y, w: Math.ceil(x1 + 6) - x, h: Math.ceil(y1 + 6) - y};
}
const PZ_CHEMINS = Array.from({length:NB}, (_, p) => pzChemin(p));
const PZ_BOITES = Array.from({length:NB}, (_, p) => pzBoite(p));
const PZ_JOINTS = PZ_BORDS.H.flat().concat(PZ_BORDS.V.flat()).map(q => { const f = v => pzArrondi(v[0]) + ' ' + pzArrondi(v[1]); return 'M' + f(q[0]) + 'C' + f(q[1]) + ' ' + f(q[2]) + ' ' + f(q[3]) + 'C' + f(q[4]) + ' ' + f(q[5]) + ' ' + f(q[6]) + 'C' + f(q[7]) + ' ' + f(q[8]) + ' ' + f(q[9]); }).join('');
const NOMS_PLACES = ['en haut à gauche', 'en haut au milieu', 'en haut à droite', 'au milieu à gauche', 'au centre', 'au milieu à droite', 'en bas à gauche', 'en bas au milieu', 'en bas à droite'];
/* la leçon k donne la pièce ordre(u)[k] : un mélange FIXE par histoire (jamais d'ordre de lecture), et rien à migrer — l'état garde toujours « la k-ième reçue » */
const ORDRES = {};
function ordre(u){
  if(ORDRES[u]) return ORDRES[u];
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8], r = pzAlea(9001 + 131 * GRAINE(u));
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return (ORDRES[u] = a);
}
const poseesPieces = u => { const o = ordre(u), pk = poses(u), r = Array(NB).fill(false); o.forEach((p, k) => { if(pk[k]) r[p] = true; }); return r; };
/* Myriam, 02/12 : dans les petits carrés, chaque pièce a une case TIRÉE AU HASARD par unité (jamais l'ordre de lecture, jamais le même d'une unité à l'autre) ;
   une graine à part de celle des arrivées : la case ne dit rien de la prochaine pièce */
const CASES = {};
function cases(u){
  if(CASES[u]) return CASES[u];
  const a = [0, 1, 2, 3, 4, 5, 6, 7, 8], r = pzAlea(5003 + 977 * GRAINE(u));
  for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return (CASES[u] = a);
}
const recuesPieces = u => { const o = ordre(u), r = rec(u), x = Array(NB).fill(false); o.forEach((p, k) => { if(r[k]) x[p] = true; }); return x; };
let pzId = 0, pzNeuve = null, pzFin = null;          // un identifiant neuf par découpe ; la pièce qui vient d'être posée et le puzzle qui vient d'être fini (le temps d'UN rendu)
let casierHaut = 0;                                   // la hauteur du casier avant une pose : il la garde, le plateau ne remonte pas sous le doigt
let casierFige = null;                                // les places du casier pendant qu'on pose ({u, places}) : remises à zéro avec casierHaut
const pzRot = p => [-6, 4, -3, 7, -5, 3, -7, 5, -2][p];
/* une pièce dessinée seule : sa découpe de la couverture, cadrée sur sa boîte ; « casier » a une taille fixe (la même échelle pour toutes) */
function pieceSVG(u, p, mode){
  const b = PZ_BOITES[p], id = 'lmzC' + (++pzId), src = esc(puzzleSrc(u));
  /* « mini » (les petits carrés) : cadrée au ras de la découpe, sans la marge du trait ; « meet » la rend aussi grande que sa case le permet */
  const m = mode === 'mini' ? 6 : 0, vw = b.w - 2 * m, vh = b.h - 2 * m;
  const taille = mode === 'casier' ? ' width="'+Math.round(b.w * PZ_K_CASIER)+'" height="'+Math.round(b.h * PZ_K_CASIER)+'" style="--w:'+b.w+';--h:'+b.h+'"' : '';
  /* « grande » (Nouvelle pièce) : un cadre COMMUN, centré sur la case (les tenons vont jusqu'à 104 au-delà) : le corps a toujours la même taille, au milieu de l'écran */
  const vb = mode === 'grande' ? ((p % 3) * PZ_CW - PZ_MARGE_G)+' '+(Math.floor(p / 3) * PZ_CH - PZ_MARGE_G)+' '+(PZ_CW + 2 * PZ_MARGE_G)+' '+(PZ_CH + 2 * PZ_MARGE_G) : (b.x + m)+' '+(b.y + m)+' '+vw+' '+vh;
  return '<svg class="lmz-pc lmz-pc-'+mode+'" viewBox="'+vb+'"'+taille+' preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs><clipPath id="'+id+'"><path d="'+PZ_CHEMINS[p]+'"/></clipPath></defs><image href="'+src+'" xlink:href="'+src+'" x="0" y="0" width="'+PZ_W+'" height="'+PZ_H+'" preserveAspectRatio="none" clip-path="url(#'+id+')"/><path class="lmz-pc-l" d="'+PZ_CHEMINS[p]+'"/></svg>';
}
/* une pièce MANQUANTE (Myriam, 02/12) : sa forme, en marron foncé, à la place du carré pointillé ; cadrée comme une pièce gagnée */
function pieceVide(p){
  const b = PZ_BOITES[p], m = 6;
  return '<svg class="lmz-pc lmz-pc-mini lmz-pc-vide" viewBox="'+(b.x + m)+' '+(b.y + m)+' '+(b.w - 2 * m)+' '+(b.h - 2 * m)+'" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><path class="lmz-pc-f" d="'+PZ_CHEMINS[p]+'"/></svg>';
}
/* une case des petits carrés : la pièce gagnée, ou la forme vide */
const caseMini = (u, p, gagnee, cls) => '<span class="'+cls+' '+(gagnee ? 'on' : 'vide')+'" data-p="'+p+'">'+(gagnee ? pieceSVG(u, p, 'mini') : pieceVide(p))+'</span>';
/* « pièces déjà à toi » (Myriam, 02/12) : 1 à 5 sur une ligne ; 6 → 3 + 3, 7 → 4 + 3, 8 → 4 + 4, 9 → 5 + 4 : --k cases par ligne */
function minis(cellules){
  const n = cellules.length, lignes = n <= 5 ? 1 : Math.ceil(n / 5), k = Math.ceil(n / lignes);
  return '<div class="lm-minis lm-minis-resume" style="--k:'+k+'" aria-hidden="true">'+cellules.join('')+'</div>';
}
/* le casier : les pièces reçues et pas encore posées, légèrement de travers comme sur une table */
function casier(u){
  const r = rec(u), pk = poses(u), o = ordre(u), liste = [];
  for(let k = 0; k < NB; k++) if(r[k] && !pk[k]) liste.push(k);
  /* les places sont celles du début de la pose : une pièce posée laisse sa place vide (invisible), ni l'échelle ni les rangées ne changent,
     rien ne bouge sous le doigt (recalculées, les pièces restantes grossissaient et poussaient le plateau) ; ouvrir la page les refait */
  if(!casierFige || casierFige.u !== u || liste.some(k => casierFige.places.indexOf(k) < 0)) casierFige = liste.length ? {u, places:liste} : null;
  /* vidé par la dernière pose : sa place reste (invisible), le plateau ne remonte pas sous le doigt */
  if(!casierFige) return casierHaut > 0 ? '<div class="lmz-casier lmz-casier-vide" style="min-height:'+casierHaut+'px" aria-hidden="true"></div>' : '';
  const places = casierFige.places, vide = !liste.length;
  /* Myriam, 02/12 : jusqu'à 5 pièces sur une rangée, au-delà deux rangées égales (3+3, 4+3, 4+4, 5+4) ; une seule échelle pour tout le casier,
     la plus grande qui fait tenir la rangée la plus large (largeur des pièces + 8 px de marge chacune + 8 px entre elles) */
  const par = places.length <= 5 ? places.length : Math.ceil(places.length / 2), rangees = [places.slice(0, par), places.slice(par)].filter(x => x.length);
  const k = rangees.map(x => 'calc((100cqw - '+(x.length * 16 - 6)+'px) / '+x.reduce((s, q) => s + PZ_BOITES[o[q]].w, 0)+')').join(',');
  return '<div class="lmz-casier'+(vide ? ' lmz-casier-vide" aria-hidden="true"' : '" role="group" aria-label="Les pièces à placer"')+' style="--pzk:min('+PZ_K_CASIER+'px,'+k+')'+(casierHaut > 0 ? ';min-height:'+casierHaut+'px' : '')+'">'+places.map((k, i) => (i === par ? '<span class="lmz-saut" aria-hidden="true"></span>' : '')+(liste.indexOf(k) < 0 ? '<span class="lmz-piece-trou" aria-hidden="true">'+pieceSVG(u, o[k], 'casier')+'</span>' : '<button class="lmz-piece" data-lm="choisir:'+k+'" data-i="'+k+'" aria-pressed="'+(sel === k)+'" aria-label="Une pièce à placer : elle va '+NOMS_PLACES[o[k]]+'" style="--rot:'+pzRot(o[k])+'deg">'+pieceSVG(u, o[k], 'casier')+'</button>')).join('')+'</div>';
}
/* le titre est COMPOSÉ (jamais dans l'image) : il se traduira ; son encre suit le ciel de chaque couverture (ENCRES, plus haut : DV5_HIST) */
/* un petit mot (article, préposition, « Abū ») reste avec le mot qui le suit : jamais « de la » seul en fin de ligne ; sans lookbehind (iOS < 16.4) */
const COURTS = new Set(['la','le','les','un','une','des','du','de','à','au','aux','et','abū','abu','umm','ibn','a','y','sa','son','ses','ma','mon','mes','ta','ton','tes','ce','ces','ne']);
const colleMots = t => String(t).split(' ').map((m, i, a) => m + (i === a.length - 1 ? '' : COURTS.has(m.toLowerCase().replace(/^[dl]['’]/, '')) ? '\u00a0' : ' ')).join('');
/* v22 : un texte courant (la morale, son attribution) — jamais « : » ni ﷺ en début de ligne, jamais « an- / Nawawī » */
const typoTexte = t => colleMots(typo(t)).replace(/ ([:;!?»ﷺ])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(^|[\s(])(a[nrstdzṣḍṭẓ]|ash|ath|adh)-/g, '$1$2\u2011').replace(/ (\S+)$/, '\u00a0$1');      // le dernier mot jamais seul sur sa ligne
/* v23 : la morale passe à la ligne entre ses propositions (après « , : ; . »), jamais au milieu ; un morceau trop court (« obéit : », « loue Allah. ») reste avec son voisin.
   Chaque groupe est un bloc en ligne : il ne se coupe que s'il est plus large que la ligne, et alors en lignes égales */
const groupesMorale = t => {
  const g = [];
  typoTexte(t).replace(/([,.;:]) /g, '$1\u0000').split('\u0000').forEach(x => { const p = g[g.length - 1]; if(p !== undefined && !/\.$/.test(p) && (x.length < 14 || p.length < 14)) g[g.length - 1] = p + ' ' + x; else g.push(x); });      // jamais par-dessus la fin d'une phrase
  return g.map(x => '<span class="lm5-g">'+esc(x)+'</span>').join(' ');
};
const titreLivre = (t, encre) => '<span class="lmz-titre" data-encre="'+encre+'"'+(t.length > 28 ? ' data-long="1"' : '')+'>'+esc(colleMots(t))+'</span>';      // un titre long passe en plus petit : il reste dans le ciel de l'image
const titreCouv = u => titreLivre(RECIT[u] ? RECIT[u].titre : '', ENCRES[u] || 'clair');
/* v27 : la halte est un livre comme les autres — sa couverture peinte, son titre composé en haut (Myriam, 03/12) */
const HALTE_TITRE = 'La porte de la naissance';
const couvHalteHTML = () => '<div class="lmz-couv" role="img" aria-label="Couverture : '+esc(HALTE_TITRE)+'"><img class="lmz-couv-img" src="'+esc(IMG_PUZZLE + 'puzzle-halte.webp')+'" alt="">'+titreLivre(HALTE_TITRE, 'sombre')+'</div>';
function couvHTML(u, joints){
  return '<div class="lmz-couv" role="img" aria-label="Couverture : '+esc(RECIT[u] ? RECIT[u].titre : '')+'"><img class="lmz-couv-img" src="'+esc(puzzleSrc(u))+'" alt="">'+
    (u === COUV_NAS ? '<img class="lmz-couv-img lm-omar-masque" src="'+esc(puzzleSrc(u))+'" alt="">' : '')+
    (joints ? '<svg class="lmz-couv-j" viewBox="0 0 '+PZ_W+' '+PZ_H+'" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="'+PZ_JOINTS+'"/></svg>' : '')+titreCouv(u)+'</div>';
}
const puzzleFini = u => couvHTML(u, true);
/* le plateau : les pièces posées (une seule découpe pour toutes : aucune couture claire entre deux voisines), les places vides en pointillé avec l'image en filigrane */
function plateau(u){
  const pp = poseesPieces(u), n = cnt(pp), complet = n === NB, idP = 'lmzP' + (++pzId), idV = 'lmzV' + (++pzId), src = esc(puzzleSrc(u));
  const pleins = [], vides = [];
  for(let p = 0; p < NB; p++) (pp[p] ? pleins : vides).push(p);
  const dispo = rec(u).some((x, k) => x && !poses(u)[k]);
  const img = (cls, clip) => '<image class="'+cls+'" href="'+src+'" xlink:href="'+src+'" x="0" y="0" width="'+PZ_W+'" height="'+PZ_H+'" preserveAspectRatio="none"'+(clip ? ' clip-path="url(#'+clip+')"' : '')+'/>';
  const union = (id, ps) => ps.length ? '<clipPath id="'+id+'">'+ps.map(p => '<path d="'+PZ_CHEMINS[p]+'"/>').join('')+'</clipPath>' : '';
  const neuve = pzNeuve && pzNeuve.u === u ? pzNeuve.p : -1;
  const s = '<svg class="lmz-plateau" viewBox="0 0 '+PZ_W+' '+PZ_H+'" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>'+union(idP, complet ? [] : pleins)+union(idV, vides)+(neuve>=0 ? union(idP+'Pose',[neuve]) : '')+'</defs>'+
    '<rect class="lmz-fond" x="0" y="0" width="'+PZ_W+'" height="'+PZ_H+'"/>'+
    (vides.length ? img('lmz-fantome', idV) : '')+
    (complet ? img('lmz-img', '') : pleins.length ? img('lmz-img', idP) : '')+
    (pleins.length && !complet ? '<path class="lmz-couture" d="'+pleins.map(p => PZ_CHEMINS[p]).join('')+'"/>' : '')+
    (vides.length ? '<path class="lmz-trou-l" d="'+vides.map(p => PZ_CHEMINS[p]).join('')+'"/>' : '')+
    vides.map(p => '<path class="lmz-cible" data-p="'+p+'" d="'+PZ_CHEMINS[p]+'"/>').join('')+
    (neuve >= 0 ? '<g class="lmz-aimant" style="transform-origin:'+((neuve%3+.5)/3*100)+'% '+((Math.floor(neuve/3)+.5)/3*100)+'%">'+img('lmz-img',idP+'Pose')+'</g><path class="lmz-neuve" d="'+PZ_CHEMINS[neuve]+'"/>' : '')+'</svg>';
  let h = '<div class="lmz-plateau-w'+(complet ? ' complet' : '')+(pzFin === u ? ' lmz-fin' : '')+(sel !== null && dispo ? ' choix' : '')+'" id="lmzPlateau" role="group" aria-label="Le puzzle : '+n+' pièce'+(n > 1 ? 's' : '')+' posée'+(n > 1 ? 's' : '')+' sur 9">'+s;
  if(complet) h += titreCouv(u);
  if(neuve >= 0) h += '<span class="lmz-eclats" aria-hidden="true" style="left:'+((neuve % 3) * 33.333 + 16.667)+'%;top:'+(Math.floor(neuve / 3) * 33.333 + 16.667)+'%">'+[0, 45, 90, 135, 180, 225, 270, 315].map(a => '<i style="transform:rotate('+a+'deg)"><b></b></i>').join('')+'</span>';
  if(dispo) h += vides.map(p => '<button class="lmz-place" data-lm="trou:'+p+'" style="left:'+((p % 3) * 33.333)+'%;top:'+(Math.floor(p / 3) * 33.333)+'%" aria-label="Place '+NOMS_PLACES[p]+'"></button>').join('');
  return h + '</div>';
}

/* ——— la garde-robe : les tenues de diya.js ; prix d'EXEMPLE, payés en graines (les temps forts du calendrier 80, les saisons 60) ——— */
const TEMPS = (DY.GROUPES[0] || {ids:[]}).ids;
const HAB = DY.TENUES.filter(t => t.id !== 'classique').map(t => ({id:t.id, nom:t.nom, quand:t.quand, note:t.note, prix: TEMPS.indexOf(t.id) >= 0 ? 80 : 60}));
const CLASSIQUE = {id:'classique', nom:'Classique', quand:'Toute l’année', note:'La Diya de l’app, telle qu’elle est.', prix:0};
const sans = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const periode = hb => (hb.quand && sans(hb.quand).indexOf(sans(hb.nom)) < 0) ? hb.quand : '';        // « Pendant le Ramadan » sous « Ramadan » ne dit rien de plus : on ne l'écrit pas
const GROUPES_COURTS = {'Temps forts du calendrier musulman':'Calendrier musulman', 'Saisons et jours de l’année':'Saisons et jours'};
const BONUS = {titre:'La coupe de lait', qui:'Abū Hurayra', prix:100};
const tenueDe = id => id === 'classique' ? CLASSIQUE : HAB.find(x => x.id === id);

/* ——— la mascotte : le dessin de diya.js (même corps que celle de l'app), jamais une image ; le contour sombre ne s'allume qu'en thème clair ——— */
const tenue = () => (P.habillage && tenueDe(P.habillage)) ? P.habillage : 'classique';      // v8 : jamais autre chose qu'une tenue connue (l'adresse de la préview peut en proposer une)
const diya = (id, W, portrait) => DY.svg(id, {taille:W, anime:false, vue:portrait ? 'portrait' : undefined});
// Dessins retenus le 04/12. Chaque SVG est isolé dans une image.
const amis = [
  {
    "id": "houda",
    "nom": "Houda",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" class=\"masc perso\" data-perso=\"guide3\" data-variante=\"B\" viewBox=\"0 0 200 236\" aria-hidden=\"true\" focusable=\"false\"><style>.mjambe{transform-box:fill-box;transform-origin:50% 0%}.mhalo{display:none}</style><defs><radialGradient id=\"hlp17\"><stop offset=\"0\" stop-color=\"#C7B5F0\" stop-opacity=\".98\"/><stop offset=\"52%\" stop-color=\"#8E6FD0\" stop-opacity=\".62\"/><stop offset=\"100%\" stop-color=\"#8E6FD0\" stop-opacity=\"0\"/></radialGradient><filter id=\"ctp17\" x=\"-12%\" y=\"-12%\" width=\"124%\" height=\"124%\" color-interpolation-filters=\"sRGB\"><feMorphology in=\"SourceAlpha\" operator=\"dilate\" radius=\"0.76\" result=\"e\"/><feFlood flood-color=\"#957650\"/><feComposite in2=\"e\" operator=\"in\" result=\"o\"/><feMerge><feMergeNode in=\"o\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs><ellipse class=\"mhalo\" cx=\"100\" cy=\"126\" rx=\"98\" ry=\"102\" fill=\"url(#hlp17)\"/><g class=\"dy-sil\" filter=\"url(#ctp17)\"><g class=\"mcorps\"><rect x=\"96\" y=\"58\" width=\"8\" height=\"31\" rx=\"3\" fill=\"#6F55A8\"/><g data-bras=\"g\"><path d=\"M62 104 Q26 108 26 146 L26 192\" fill=\"none\" stroke=\"#A88CD9\" stroke-width=\"14\" stroke-linecap=\"round\"/></g><g data-bras=\"d\"><path d=\"M138 104 Q174 108 174 146 L174 192\" fill=\"none\" stroke=\"#A88CD9\" stroke-width=\"14\" stroke-linecap=\"round\"/></g><circle cx=\"100\" cy=\"133\" r=\"50\" fill=\"#A88CD9\"/><path d=\"M57.2 117.4A45.6 45.6 0 0 1 80.7 91.7\" fill=\"none\" stroke=\"#DED2F6\" stroke-width=\"4.4\" stroke-linecap=\"round\" opacity=\".85\"/><circle cx=\"100\" cy=\"133\" r=\"40\" fill=\"#FAF4E6\"/><g class=\"aiguille\" data-pivot=\"100 58\"><path d=\"M100 33.3L109.3 58H90.7Z\" fill=\"#E0483C\" stroke=\"#FFF6E2\" stroke-width=\"2.2\" stroke-linejoin=\"round\"/><path d=\"M100 82.8L109.3 58H90.7Z\" fill=\"#3B4A73\" stroke=\"#FFF6E2\" stroke-width=\"2.2\" stroke-linejoin=\"round\"/><circle cx=\"100\" cy=\"58\" r=\"4.6\" fill=\"#6F55A8\" stroke=\"#FFF6E2\" stroke-width=\"1.8\"/><circle cx=\"100\" cy=\"58\" r=\"2\" fill=\"#FFF6E2\"/></g><g transform=\"translate(0 13)\"><g class=\"yeux\"><ellipse cx=\"82\" cy=\"120\" rx=\"13\" ry=\"16\" fill=\"#fff\"/><ellipse cx=\"118\" cy=\"120\" rx=\"13\" ry=\"16\" fill=\"#fff\"/><g class=\"regard\"><ellipse cx=\"84\" cy=\"122\" rx=\"7.5\" ry=\"10\" fill=\"#1B2A3A\"/><ellipse cx=\"120\" cy=\"122\" rx=\"7.5\" ry=\"10\" fill=\"#1B2A3A\"/><circle cx=\"81\" cy=\"117\" r=\"2.8\" fill=\"#fff\"/><circle cx=\"117\" cy=\"117\" r=\"2.8\" fill=\"#fff\"/></g></g><g class=\"bouche\"><g data-f=\"repos\"><path d=\"M88 142 Q100 152 112 142\" fill=\"none\" stroke=\"#E2622A\" stroke-width=\"5.5\" stroke-linecap=\"round\"/></g><g data-f=\"fermee\" opacity=\"0\"><path d=\"M91 146 H109\" fill=\"none\" stroke=\"#E2622A\" stroke-width=\"5.5\" stroke-linecap=\"round\"/></g><g data-f=\"ouverte\" opacity=\"0\"><path d=\"M88 141 Q100 139 112 141 Q111 158 100 158 Q89 158 88 141Z\" fill=\"#1B2A3A\"/><ellipse cx=\"100\" cy=\"154.6\" rx=\"6\" ry=\"3.2\" fill=\"#E07A5F\"/></g><g data-f=\"ronde\" opacity=\"0\"><ellipse cx=\"100\" cy=\"148\" rx=\"6\" ry=\"7.5\" fill=\"#1B2A3A\"/></g><g data-f=\"etiree\" opacity=\"0\"><path d=\"M85 143 Q100 141 115 143 Q111 150.5 100 150.5 Q89 150.5 85 143Z\" fill=\"#1B2A3A\"/></g></g></g><g class=\"mbassin\"><path d=\"M74 172H126L132 192H68Z\" fill=\"#8D71C8\"/><rect x=\"54\" y=\"191\" width=\"92\" height=\"14\" rx=\"7\" fill=\"#B8A2E2\"/></g></g><rect class=\"mjambe mjg\" x=\"70\" y=\"203\" width=\"18\" height=\"30\" rx=\"9\" fill=\"#9277D0\" transform=\"rotate(15)\"/><rect class=\"mjambe mjd\" x=\"112\" y=\"203\" width=\"18\" height=\"30\" rx=\"9\" fill=\"#9277D0\" transform=\"rotate(-15)\"/></g></svg>"
  },
  {
    "id": "zamaan",
    "nom": "Zamaan",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" class=\"masc perso\" data-perso=\"temps3\" data-variante=\"A\" viewBox=\"0 0 200 236\" aria-hidden=\"true\" focusable=\"false\"><style>.mjambe{transform-box:fill-box;transform-origin:50% 0%}.mhalo{display:none}</style><defs><radialGradient id=\"hlp10\"><stop offset=\"0\" stop-color=\"#A9CBF0\" stop-opacity=\".98\"/><stop offset=\"52%\" stop-color=\"#5E92CE\" stop-opacity=\".62\"/><stop offset=\"100%\" stop-color=\"#5E92CE\" stop-opacity=\"0\"/></radialGradient><filter id=\"ctp10\" x=\"-12%\" y=\"-12%\" width=\"124%\" height=\"124%\" color-interpolation-filters=\"sRGB\"><feMorphology in=\"SourceAlpha\" operator=\"dilate\" radius=\"0.76\" result=\"e\"/><feFlood flood-color=\"#957650\"/><feComposite in2=\"e\" operator=\"in\" result=\"o\"/><feMerge><feMergeNode in=\"o\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs><ellipse class=\"mhalo\" cx=\"100\" cy=\"126\" rx=\"98\" ry=\"102\" fill=\"url(#hlp10)\"/><g class=\"dy-sil\" filter=\"url(#ctp10)\"><g class=\"mcorps\"><g data-bras=\"g\"><path d=\"M60 80 Q24 88 24 130 L24 186\" fill=\"none\" stroke=\"#4F8FC4\" stroke-width=\"14\" stroke-linecap=\"round\"/></g><g data-bras=\"d\"><path d=\"M140 80 Q176 88 176 130 L176 186\" fill=\"none\" stroke=\"#4F8FC4\" stroke-width=\"14\" stroke-linecap=\"round\"/></g><path d=\"M58 52H142C148 100 132 134 106 150V154C132 168 142 182 142 196H58C58 182 68 168 94 154V150C68 134 52 100 58 52Z\" fill=\"#EDF7FA\"/><path d=\"M77 132.6Q100 128.6 123 132.6C118 139 111.7 144.8 104.6 148.8V155H95.4V148.8C88.3 144.8 82 139 77 132.6Z\" fill=\"#F0B93F\"/><path class=\"coule\" d=\"M100 153V178\" stroke=\"#F0B93F\" stroke-width=\"3.6\" stroke-linecap=\"round\"/><path class=\"tas\" d=\"M67 193Q82 177 100 175Q118 177 133 193Z\" fill=\"#F0B93F\"/><path d=\"M58 52H142C148 100 132 134 106 150V154C132 168 142 182 142 196H58C58 182 68 168 94 154V150C68 134 52 100 58 52Z\" fill=\"none\" stroke=\"#3D74A6\" stroke-width=\"3.4\" stroke-linejoin=\"round\"/><path d=\"M66 64Q63 92 74 114\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5.5\" stroke-linecap=\"round\" opacity=\".85\"/><rect x=\"45\" y=\"37\" width=\"110\" height=\"17\" rx=\"8.5\" fill=\"#4F8FC4\"/><path d=\"M56 42.5H92\" stroke=\"#BFDCF2\" stroke-width=\"3\" stroke-linecap=\"round\"/><g transform=\"translate(0 -30)\"><g class=\"yeux\"><ellipse cx=\"82\" cy=\"120\" rx=\"13\" ry=\"16\" fill=\"#fff\"/><ellipse cx=\"118\" cy=\"120\" rx=\"13\" ry=\"16\" fill=\"#fff\"/><g class=\"regard\"><ellipse cx=\"84\" cy=\"122\" rx=\"7.5\" ry=\"10\" fill=\"#1B2A3A\"/><ellipse cx=\"120\" cy=\"122\" rx=\"7.5\" ry=\"10\" fill=\"#1B2A3A\"/><circle cx=\"81\" cy=\"117\" r=\"2.8\" fill=\"#fff\"/><circle cx=\"117\" cy=\"117\" r=\"2.8\" fill=\"#fff\"/></g></g><g class=\"bouche\"><g data-f=\"repos\"><path d=\"M88 142 Q100 152 112 142\" fill=\"none\" stroke=\"#E2622A\" stroke-width=\"5.5\" stroke-linecap=\"round\"/></g><g data-f=\"fermee\" opacity=\"0\"><path d=\"M91 146 H109\" fill=\"none\" stroke=\"#E2622A\" stroke-width=\"5.5\" stroke-linecap=\"round\"/></g><g data-f=\"ouverte\" opacity=\"0\"><path d=\"M88 141 Q100 139 112 141 Q111 158 100 158 Q89 158 88 141Z\" fill=\"#1B2A3A\"/><ellipse cx=\"100\" cy=\"154.6\" rx=\"6\" ry=\"3.2\" fill=\"#E07A5F\"/></g><g data-f=\"ronde\" opacity=\"0\"><ellipse cx=\"100\" cy=\"148\" rx=\"6\" ry=\"7.5\" fill=\"#1B2A3A\"/></g><g data-f=\"etiree\" opacity=\"0\"><path d=\"M85 143 Q100 141 115 143 Q111 150.5 100 150.5 Q89 150.5 85 143Z\" fill=\"#1B2A3A\"/></g></g></g><g class=\"mbassin\"><rect x=\"45\" y=\"193\" width=\"110\" height=\"16\" rx=\"8\" fill=\"#4F8FC4\"/></g></g><rect class=\"mjambe mjg\" x=\"70\" y=\"204\" width=\"18\" height=\"30\" rx=\"9\" fill=\"#4585BA\" transform=\"rotate(15)\"/><rect class=\"mjambe mjd\" x=\"112\" y=\"204\" width=\"18\" height=\"30\" rx=\"9\" fill=\"#4585BA\" transform=\"rotate(-15)\"/></g></svg>"
  },
  {
    "id": "saajid",
    "nom": "Saajid",
    "svg": "<svg xmlns=\"http://www.w3.org/2000/svg\" class=\"masc perso\" data-perso=\"foi3\" data-variante=\"A\" viewBox=\"0 0 200 236\" aria-hidden=\"true\" focusable=\"false\"><style>.mjambe{transform-box:fill-box;transform-origin:50% 0%}.mhalo{display:none}</style><defs><radialGradient id=\"hlp12\"><stop offset=\"0\" stop-color=\"#A3DAC4\" stop-opacity=\".98\"/><stop offset=\"52%\" stop-color=\"#4C9E7F\" stop-opacity=\".62\"/><stop offset=\"100%\" stop-color=\"#4C9E7F\" stop-opacity=\"0\"/></radialGradient><filter id=\"ctp12\" x=\"-12%\" y=\"-12%\" width=\"124%\" height=\"124%\" color-interpolation-filters=\"sRGB\"><feMorphology in=\"SourceAlpha\" operator=\"dilate\" radius=\"0.76\" result=\"e\"/><feFlood flood-color=\"#957650\"/><feComposite in2=\"e\" operator=\"in\" result=\"o\"/><feMerge><feMergeNode in=\"o\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs><ellipse class=\"mhalo\" cx=\"100\" cy=\"126\" rx=\"98\" ry=\"102\" fill=\"url(#hlp12)\"/><g class=\"dy-sil\" filter=\"url(#ctp12)\"><g class=\"mcorps\"><g data-bras=\"g\"><path d=\"M60 80 Q24 88 24 130 L24 186\" fill=\"none\" stroke=\"#3E9E7C\" stroke-width=\"14\" stroke-linecap=\"round\"/></g><g data-bras=\"d\"><path d=\"M140 80 Q176 88 176 130 L176 186\" fill=\"none\" stroke=\"#3E9E7C\" stroke-width=\"14\" stroke-linecap=\"round\"/></g><path class=\"frange fh\" d=\"M60 36V47M70 36V47M80 36V47M90 36V47M100 36V47M110 36V47M120 36V47M130 36V47M140 36V47\" stroke=\"#E5BB54\" stroke-width=\"3.6\" stroke-linecap=\"round\"/><rect x=\"51\" y=\"45\" width=\"98\" height=\"147\" rx=\"9\" fill=\"#3E9E7C\"/><rect x=\"57\" y=\"51\" width=\"86\" height=\"135\" rx=\"6\" fill=\"none\" stroke=\"#E5BB54\" stroke-width=\"3\"/><path d=\"M64 178V104Q64 85 82 77Q95 71 100 59Q105 71 118 77Q136 85 136 104V178Z\" fill=\"#F6EFD8\" stroke=\"#E5BB54\" stroke-width=\"2.4\" stroke-linejoin=\"round\"/><g class=\"yeux\"><ellipse cx=\"82\" cy=\"120\" rx=\"13\" ry=\"16\" fill=\"#fff\"/><ellipse cx=\"118\" cy=\"120\" rx=\"13\" ry=\"16\" fill=\"#fff\"/><g class=\"regard\"><ellipse cx=\"84\" cy=\"122\" rx=\"7.5\" ry=\"10\" fill=\"#1B2A3A\"/><ellipse cx=\"120\" cy=\"122\" rx=\"7.5\" ry=\"10\" fill=\"#1B2A3A\"/><circle cx=\"81\" cy=\"117\" r=\"2.8\" fill=\"#fff\"/><circle cx=\"117\" cy=\"117\" r=\"2.8\" fill=\"#fff\"/></g></g><g class=\"bouche\"><g data-f=\"repos\"><path d=\"M88 142 Q100 152 112 142\" fill=\"none\" stroke=\"#E2622A\" stroke-width=\"5.5\" stroke-linecap=\"round\"/></g><g data-f=\"fermee\" opacity=\"0\"><path d=\"M91 146 H109\" fill=\"none\" stroke=\"#E2622A\" stroke-width=\"5.5\" stroke-linecap=\"round\"/></g><g data-f=\"ouverte\" opacity=\"0\"><path d=\"M88 141 Q100 139 112 141 Q111 158 100 158 Q89 158 88 141Z\" fill=\"#1B2A3A\"/><ellipse cx=\"100\" cy=\"154.6\" rx=\"6\" ry=\"3.2\" fill=\"#E07A5F\"/></g><g data-f=\"ronde\" opacity=\"0\"><ellipse cx=\"100\" cy=\"148\" rx=\"6\" ry=\"7.5\" fill=\"#1B2A3A\"/></g><g data-f=\"etiree\" opacity=\"0\"><path d=\"M85 143 Q100 141 115 143 Q111 150.5 100 150.5 Q89 150.5 85 143Z\" fill=\"#1B2A3A\"/></g></g><g class=\"mbassin\"><rect x=\"45\" y=\"182\" width=\"110\" height=\"23\" rx=\"11.5\" fill=\"#2F8266\"/><path d=\"M60 188H140\" stroke=\"#E5BB54\" stroke-width=\"3\" stroke-linecap=\"round\"/><circle cx=\"56.5\" cy=\"193.5\" r=\"8.6\" fill=\"#3E9E7C\" stroke=\"#E5BB54\" stroke-width=\"2\"/><circle cx=\"56.5\" cy=\"193.5\" r=\"2.8\" fill=\"#E5BB54\"/><circle cx=\"143.5\" cy=\"193.5\" r=\"8.6\" fill=\"#3E9E7C\" stroke=\"#E5BB54\" stroke-width=\"2\"/><circle cx=\"143.5\" cy=\"193.5\" r=\"2.8\" fill=\"#E5BB54\"/></g></g><rect class=\"mjambe mjg\" x=\"70\" y=\"201\" width=\"18\" height=\"30\" rx=\"9\" fill=\"#368E70\" transform=\"rotate(15)\"/><rect class=\"mjambe mjd\" x=\"112\" y=\"201\" width=\"18\" height=\"30\" rx=\"9\" fill=\"#368E70\" transform=\"rotate(-15)\"/></g></svg>"
  }
];
const ami = () => amis.find(a=>a.id===P.personnage);
const sourcesAmis = new WeakMap();
// Les costumes reprennent le catalogue et les palettes de Diya. Les dessins
// originaux restent intacts ; les pièces sont ajustées dans leur repère 200 × 236.
const skinsAmis = (()=>{
  const or='#ffce55', miel='#c67a22', ivoire='#fff5cf', rouge='#d44c38', marine='#213763', jade='#138879';
  const g=(x,y,k,r,d)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${d}</g>`;
  const trait=(s,w)=>s?` stroke="${s}" stroke-width="${w}"`:'';
  const p=(d,f='none',s,w=2)=>`<path d="${d}" fill="${f}"${trait(s,w)}/>`;
  const l=(d,s,w=2)=>p(d,'none',s,w);
  const c=(x,y,r,f,s,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${trait(s,w)}/>`;
  const e=(x,y,rx,ry,f,s,w=2)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${trait(s,w)}/>`;
  const b=(x,y,a,h,r,f,s,w=2)=>`<rect x="${x}" y="${y}" width="${a}" height="${h}" rx="${r}" fill="${f}"${trait(s,w)}/>`;
  const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const gradient=(id,...stops)=>'<linearGradient id="'+id+'" x2="0.35" y2="1">'+stops.map((col,i)=>'<stop offset="'+i/(stops.length-1)+'" stop-color="'+col+'"/>').join('')+'</linearGradient>';
  const metal='url(#metal)', fil='url(#fil)', tissu='url(#tissu)';
  const etoile=(x,y,k=1,f=or)=>g(x,y,k,0,p('M0-15Q1-2 12 0Q1 2 0 15Q-2 2-12 0Q-2-2 0-15',f));
  const lune=(x,y,k=1,r=-26)=>g(x,y,k,r,p('M4-22A23 23 0 1 0 4 22A25 25 0 0 1 4-22',metal,miel,1.2)+etoile(9,0,.7,or));
  const gemme=(x,y,k=1,f=jade)=>g(x,y,k,0,p('M0-12L10 0 0 12-10 0Z',metal,miel,1)+p('M0-8L6 0 0 8-6 0Z',f)+p('M0-7V0H-5Z','#fff9'));
  const ruban=(x,y,k,r,f=metal,s=miel)=>g(x,y,k,r,
    p('M-3 0Q-9 24-28 31L-17 32-14 40Q-2 30 2 4Q6 24 19 27L17 19 28 17Q12 14 6 0Z',f,s)+
    p('M0-3Q-34-32-31-5Q-32 19 0 4Q32 20 31-5Q34-31 0-3Z',f,s)+l('M-22-6L-7 0  -20 3M22-6L7 0 20 4',s,2.5)+b(-7,-8,14,16,5,f,s));
  const fleur=(x,y,k,f='#ff8da5')=>g(x,y,k,0,rep(5,i=>g(0,0,1,72*i,p('M0 0C-17-12-5-23 0-17C8-22 13-9 0 0',f,'#be6344',.85)))+c(0,0,6,or,miel,1)+c(-1,-2,2,ivoire));
  const feuille=(x,y,k,r,f='#5aae65',s='#2a754e')=>g(x,y,k,r,p('M0 0Q-11-23 25-35Q32 0 0 0',f,s,1.2)+l('M-4 4L18-24M6-9L16-11M11-16V-24',s,1.8));
  const bouquet=(x,y,k,r)=>g(x,y,k,r,feuille(6,2,1,-101)+feuille(2,2,.95,30)+feuille(-4,1,.97,-31)+fleur(-18,-5,.68,ivoire)+fleur(17,-4,.71,'#ffb74c')+fleur(0,0,1));
  const flocon=(x,y,k)=>g(x,y,k,0,rep(6,i=>g(0,0,1,i*60,l('M0 0V-16M-5-12L0-7 5-12','#67b8e4',3)))+c(0,0,4,'#fff'));
  const lampe=(x,y,k)=>g(x,y,k,0,c(0,-29,6,'none',miel,3)+p('M-16-12Q-15-21 0-26Q15-21 16-12L13 18H-13Z',marine,miel)+
    b(-12,-11,24,27,6,metal)+p('M0-11Q-12 0 0 15Q12 0 0-11',ivoire)+b(-18,-16,36,6,3,metal)+b(-16,15,32,6,3,metal)+c(0,23,4,or));
  const livre=(x,y,k,r,f=rouge)=>g(x,y,k,r,b(-19,-24,38,48,5,f,'#693925')+b(-13,-21,30,7,3,ivoire)+p('M4-19V-8L8-11 12-8V-19',or)+b(-18,-16,37,40,4,f,'#693925')+l('M-11-15V21',or)+gemme(4,3,.94,marine));
  const ouvert=(x,y,k,r)=>g(x,y,k,r,p('M0-9Q-19-22-43-13V19Q-20 13 0 23Q20 13 43 19V-13Q19-22 0-9',marine,miel)+
    [-1,1].map(s=>`<g transform="scale(${s} 1)">`+p('M0-9Q15-22 38-18V14Q19 9 0 19Z',ivoire,'#bf884b')+l('M7-5Q17-11 30-10M7 2Q17-4 30-3M7 9Q17 4 28 5','#be8f57',2.4)+'</g>').join('')+p('M22-19V-1L26-5 30-1V-19',rouge));
  const plume=(x,y,k,r,f=jade)=>g(x,y,k,r,p('M0 0Q-22-32 11-68C25-55 21-33 10-26L18-28Q14-7 0 0',f,'#643823',1.4)+l('M-8 16Q4-8 9-51M1-13L-7-27M4-27L15-39',or,3));
  const crayon=(x,y,k,r,f=or)=>g(x,y,k,r,b(-8,-28,16,64,3,f,'#924421')+l('M-3-26V24',ivoire,3)+p('M-8-28L0-48 8-28Z','#ffe4b2','#924421')+p('M0-48L-4-38H4Z',marine)+b(-9,20,18,8,2,'#acccdb')+b(-8,28,16,9,3,'#f37166'));
  const sac=(x,y,k,r,f='#995432',s='#cc8043')=>g(x,y,k,r,b(-10,-20,20,12,5,'none','#703d24',4)+b(-26,-13,52,39,7,f,'#773c2a')+p('M-26-10Q-28-15-20-15H20Q28-15 26-10V1Q0 14-26 1Z',s,'#743627')+b(-5,0,10,14,3,metal,'#994b20')+l('M-21 19H17',s));
  const carte=(x,y,k,r)=>g(x,y,k,r,p('M-23-21L-9-15 8-22 24-15V22L8 16-9 23-23 17Z',ivoire,'#a45922')+p('M-9-15L8-22V16L-9 23Z','#e7c386')+l('M-19 6Q-10-10 0 2T16-4',jade,3)+l('M10-12L20-2M10-2L20-12',rouge,3));
  const compas=(x,y,k)=>g(x,y,k,0,c(0,-22,5,'none',miel,4)+c(0,0,20,metal,'#854722')+c(0,0,15,ivoire)+p('M-5-3L9-13 5 3Z',rouge)+p('M-5-3L-9 13 5 3Z',marine)+c(0,0,3,miel));
  const chapeau=(x,y,k,r,accent)=>g(x,y,k,r,p('M-47 1Q-42-34-25-34L25-34Q42-34 47 1',metal,miel)+l('M-41-14Q0-8 41-14',accent,10)+e(0,1,74,10,metal,miel)+l('M-59 2Q-22 9 30 6',ivoire,2.5));
  const echarpe=(x,y,k,r,f=rouge,s='#952f3b')=>g(x,y,k,r,
    p('M14 4Q53 5 69 37L74 28 84 30Q73 3 35-6',s)+p('M22 1Q24 31 16 41L37 45Q45 13 35 0Z',f,s)+l('M21 31L39 35M20 36L38 40',ivoire,3)+l('M20 43L19 49M27 44L26 51M34 45L33 52',s,3)+
    p('M-37-11Q0 3 37-11Q46-4 38 8Q0 22-38 8Q-46-4-37-11',f,s)+l('M-37-5Q0 9 37-5M-37 3Q0 16 37 3',ivoire,2.6)+b(19,-11,20,24,8,f,s));
  const bonnet=(x,y,k,r,f=rouge,s='#a7363a')=>g(x,y,k,r,p('M-49 2Q-45-39 6-37Q41-36 50 0',f,s)+l('M-32-17L-23-11-14-18-5-11 4-18 13-11 22-18 31-12',ivoire,4)+c(5,-38,12,'#fffaf1','#9cc6da')+b(-55,-6,110,16,8,'#fffaf1','#9cc6da')+rep(10,i=>l('M'+(-44+10*i)+'-2v7','#c5deeb',2.5)));
  const confetti=(x,y,k)=>g(x,y,k,0,rep(9,i=>g(0,0,1,40*i,b(-3,-34,6,12,2,[jade,or,rouge][i%3]))));
  const cadeau=(x,y,k,r,f=jade,noeud=true)=>g(x,y,k,r,b(-21,-10,42,38,3,f,miel)+b(-24,-15,48,10,2,f,miel)+b(-5,-15,10,43,0,metal)+(noeud?ruban(0,-16,.53,0):g(0,4,.72,0,c(0,0,12,metal,'#965424',2)+etoile(0,0,.68,ivoire))));
  const vagues=(x,y,k,r)=>g(x,y,k,r,p('M-34-5Q-22 8-10-4Q1-14 12-5Q23 3 34-6L32 10H-32Z','#80cbe3')+l('M-32 1Q-21 10-10 1T12 1T32 1','#fff',3));

  // Chaque thème dispose de sa propre mise en scène. Les points gauche et droite
  // indiquent où se referme chaque bras sur l'objet, dans le repère du personnage.
  function dessiner(a,t){
    const H=a.id==='houda', Z=a.id==='zamaan';
    const palette={...DY.BASE,...t.pal};
    const {m,md,domeHi,leg,glass,halo,mb}=palette;
    const nuit=t.id==='dixnuits'||t.id==='ramadan';
    const accent=nuit?or:md;
    const orClair=t.id==='achoura'||t.id==='hiver';
    const bord=orClair?'#507aa0':t.id==='fitr'?'#b38739':m;
    const defs=gradient('metal','#fff5a6','#ffc449','#e38922','#ffce46')+
      gradient('tissu',domeHi,m,m,bord)+gradient('fil',orClair?'#fff':ivoire,mb,md)+gradient('verre','#fffcf2',glass);
    const teintes=H?{A88CD9:tissu,B8A2E2:fil,'9277D0':leg,'8D71C8':m,'6F55A8':bord,DED2F6:domeHi,FAF4E6:'url(#verre)'}:
      Z?{'4F8FC4':tissu,'4585BA':leg,'3D74A6':bord,BFDCF2:domeHi,F0B93F:nuit?or:halo,EDF7FA:orClair?'#f1fcff':'#fff6df'}:
      {'3E9E7C':tissu,'2F8266':m,'368E70':leg,E5BB54:fil,F6EFD8:'url(#verre)'};

    const haut=H?86:Z?42:49;
    const taille=H?181:Z?150:173;
    let avant='',fond='',mains='',gauche=[29,181],droite=[171,181];
    const scintille=(col)=>etoile(23,65,.77,col)+etoile(43,32,.39,col)+etoile(171,43,.9,col)+etoile(185,75,.36,col);
    const bordure=rep(7,i=>gemme(64+12*i,194,.36,m));
    const col=(f,s)=>p('M61 0Q100 24 139 0L144 11Q100 40 56 11Z',f,s)+l('M62 7Q100 30 138 7',ivoire,2.4);
    // Accessoires des compagnons. La position des visages est propre à chaque silhouette.
    const encre='#162a49', sauge='#3e945e', vert='#0c5944', cacao='#4c2b22';
    const piqure=(y,col)=>l('M54 '+y+'h92',col,3);
    const visiere=(y,f,s,clair)=>{
      const face=p('M-51-4Q-49-33-9-35Q38-39 49-3Q-3-7-51-4Z',f,s)
        +l('M-17-34Q-3-31 0-5M-19-33Q-41-26-42-5',clair,2.4)
        +e(-11,-35,7,3.8,clair,s,1.3)+p('M-6-4Q23-9 49-4Q75 1 77 9Q55 17-6-4Z',clair,s,2)
        +p('M-51-4Q-17-9 4-5L8 6Q-27 4-51 8Z',s)
        +l('M-46 0L-3-2',clair,2.7);
      return g(100,y,1,0,face);
    };
    const bonnetBrode=(y,f,bord,clair)=>g(100,y,1,0,
      p('M-48 1L-43-25Q-2-36 43-25L48 1Z',f,bord,2)+l('M-39-21Q0-29 40-21',clair,2.2)+
      b(-48,-14,96,12,4,bord)+rep(9,i=>p('M'+(-44+10*i)+'-5l4-6 4 6','none',clair,2.4))+
      b(-53,-3,106,7,3,f,bord,1.8));
    const veste=(y,k,f,trait,brod)=>g(100,y,k,0,
      p('M-27 0L0 13 27 0 42 13 48 36H-48L-42 13Z',f,trait,2)
      +p('M-19 2L0 32 19 2 0 8Z','#fff7e2',brod,2)
      +p('M-27 0L-19 2 0 32 18 2 27 0 21 17 10 18 13 24 0 35-13 24-10 18-21 17Z',trait)
      +l('M-24 3L0 33 24 3M-46 32H-12M12 32H46',brod,3)+c(0,20,2.4,trait));
    const pousse=(x,y,k,r)=>g(x,y,k,r,
      l('M0 0Q-3-19 5-30','#276a3e',4)+p('M1-12C-18-9-25-20-26-33C-13-34 2-29 1-12Z','#93c94b','#386b31')
      +p('M1-22Q1-49 26-51Q30-25 1-22Z','#4aad58','#266c36')+l('M-17-27L0-13M2-23L18-41','#d9ef91',2.4));
    const douceur=(x,y,k,r)=>g(x,y,k,r,
      e(0,9,37,8,metal,miel)
      +[-22,0,22,-11,11].map((x,i)=>g(x,i<3?0:-14,1,0,b(-11,-7,22,14,5,i===1?'#e59236':'#ffd987','#a2531e',1.8)+l('M-5-3L-2 2M0-3L3 2M5-3L8 2','#f8f2bf',2.5)+c(0,-6,3,vert))).join('')
      +p('M-37 7Q0 14 37 7L28 18H-28Z',metal,'#965424')+l('M-23 13H23','#fff7cc',2.5));
    const fanion=(x,y,k,r)=>g(x,y,k,r,'<g transform="scale(-1 1)">'+
      l('M0 4V-84','#754223',5)+p('M0-80Q-21-85-39-75T-73-73L-62-57-70-40Q-46-35-32-43T0-49Z',cacao,'#be6c15')
      +l('M-4-76Q-22-81-39-72T-66-69M-5-53Q-20-58-34-50T-63-44',or,2.7)+c(0,-85,5,metal,'#976020')
      +g(-31,-61,.93,-10,p('M0-6Q-9-12-17-10V5Q-10 4 0 10Q10 4 17 5V-10Q9-12 0-6Z',or)+l('M0-5V8',cacao,2.5))+'</g>');
    const maillot=(y,k,f,bord,rayure)=>g(100,y,k,0,
      p('M-24 0L0 11 24 0Q44 4 51 24L38 30V42H-38V30L-51 24Q-44 4-24 0Z',f,bord,2.5)+
      p('M-24 0L0 11 24 0 0 24Z',rayure,bord,1.5)
      +l('M-26 5L-43 20M26 5L43 20M-35 36H35',rayure,4)
      +p('M11 19H26V25Q25 30 18 32Q11 30 11 25Z',rayure,bord,1.3)+l('M18 22v6',bord,2));
    const ceinture=(f)=>g(0,taille-9,1,0,col(f,miel)+gemme(100,16,1.15,m));
    const tresse=(y,f)=>g(0,y,1,0,l('M54 0H146',f,10)+rep(7,i=>gemme(64+i*12,0,.49,bord)));
    const pendants=(y)=>[52,148].map(x=>l('M'+x+' '+y+'v25',miel,2)+c(x,y+13,3,or)+gemme(x,y+27,.66,accent)).join('');
    const fleurs=()=>bouquet(64,haut+1,.89,-21)+fleur(94,haut-7,.58,ivoire)+feuille(109,haut-10,.6,28);
    switch(t.id){
      case 'ramadan':
        fond=scintille(or);
        if(H){
          avant=l('M68 92Q64 56 86 41',or,3)+lune(74,54,1.16,-20)+gemme(100,187,.91,marine)+bordure;
          droite=[166,122]; mains=lampe(166,154,1);
        }else if(Z){
          avant=p('M50 40Q56 25 80 22Q95 18 100 8Q105 18 120 22Q144 25 150 40Z',tissu,miel)+tresse(45,md)+
            lune(102,21,.58)+rep(5,i=>etoile(78+i*11,186-(i%3)*4,.26,ivoire));
          gauche=[31,136]; mains=lampe(31,162,.88);
        }else{
          avant=pendants(50)+lune(102,77,.82,-48)+tresse(49,marine)+bordure+
            rep(4,i=>etoile(61+i*26,i===0||i===3?62:68,.29,or));
          droite=[168,133]; mains=lampe(168,159,.9);
        }
        break;
      case 'dixnuits': {
        // Trois lectures de la veille. Boussole sous les étoiles, lecture et lanterne.
        const ciel='#86dcff', bleu='#3c5891';
        fond=etoile(18,73,.58,ivoire)+etoile(173,32,.55,or)+etoile(38,23,.4,ciel)+etoile(185,59,.32,ivoire);
        if(H){
          avant=p('M50 161Q99 192 147 161Q147 183 165 205L129 195Q76 206 50 176Z','#5358a7','#20275b')
            +l('M55 170Q101 194 147 169M60 179Q102 201 143 179',or,3.3)
            +p('M143 166Q154 181 174 189L155 192 151 207 135 182Z','#7676cf','#323174')
            +l('M145 179L158 189',ciel,3)+etoile(101,188,.62,ivoire)
            +g(100,58,1,0,l('M-25 0A25 25 0 1 0 25 0',or,4)+etoile(-25,-4,.56,or)+etoile(25,-4,.46,ciel))
            +l('M8 100Q18 48 66 40',ciel,2.3)+etoile(57,42,1.08,metal)+etoile(57,42,.49,ivoire);
          droite=[166,122];mains=lampe(166,151,.96);
        }else if(Z){
          avant=bonnetBrode(42,bleu,encre,or)+piqure(200,or)
            +l('M52 49H148',ciel,3)+l('M11 68Q22 52 41 50',ciel,2.1)+etoile(36,51,.93,metal)+etoile(161,72,.54,ivoire);
          gauche=[58,168];droite=[142,168];mains=ouvert(100,166,1.31,0);
        }else{
          avant=bonnetBrode(53,'#eaf6ff',bleu,ciel)+lune(103,82,.65,-36)
            +p('M56 162L100 180 144 162V176L100 191 56 176Z',bleu,encre)+l('M60 168L100 185 140 168',or,3.2)
            +rep(5,i=>etoile(70+15*i,195-(i%2)*2,.29,ivoire));
          gauche=[31,122];droite=[166,161];mains=lampe(31,149,.96)+livre(165,160,1.08,13,'#226875');
        }
        break;
      }
      case 'fitr':
        fond=scintille('#f3ae26')+confetti(154,54,.68);
        if(H){
          avant=ruban(60,82,.99,-20)+g(0,169,1,0,col(metal,miel))+gemme(100,184,.91,rouge);
          droite=[163,162];mains=cadeau(163,160,1.07,9,'#d94e54');
        }else if(Z){
          avant=p('M63 40L68 12Q96 2 131 12L138 40Z','#b52f35','#792628',2.4)
            +l('M73 15Q100 8 127 15','#f37953',3)+l('M64 34H135',or,3.8)
            +l('M102 10Q58 8 51 24L44 46',marine,4)+b(36,43,13,22,4,marine)+b(37,43,12,5,2,metal)
            +veste(146,1.22,'#fff6db','#ac3739',or)+l('M54 183V171M146 183V171','#ac3739',5)+piqure(202,miel);
          gauche=[37,166];mains=douceur(37,145,.96,-5);
        }else{
          fond+=p('M45 52Q50 11 100 19Q150 11 155 52L168 121 141 109 100 59 59 109 32 121Z','#fffdf2','#b88437');
          avant=p('M43 47Q47 11 100 15Q151 11 157 47L166 107 141 96 132 55Q100 64 68 55L59 96 34 107Z','#fffdf2','#bb883e')
            +l('M56 48Q40 75 43 97M144 48Q160 75 157 97','#efd59b',4)
            +l('M47 36Q96 30 153 36M45 44Q94 38 155 44','#263142',6)
            +veste(155,1.02,'#fff7df','#13756e',or);
          droite=[165,155];mains=cadeau(165,152,1.07,8,'#0a8c85',false);
        }
        break;
      case 'hajj':
        if(H){
          avant=chapeau(99,89,.84,-7,'#ad5631')+echarpe(100,177,.79,-4,jade,'#175958');
          gauche=[37,176];mains=sac(37,175,1.1,-15);
        }else if(Z){
          avant=p('M44 47Q55 3 114 11Q157 15 156 47Z',tissu,'#94522d')+l('M52 44Q98 18 151 35M65 26Q107 40 148 47',ivoire,8)+echarpe(100,148,.84,0,'#bf6840','#8c4627');
          droite=[170,143];mains=compas(170,165,1);
        }else{
          avant=tresse(55,md)+g(0,155,1,0,col('#b96030','#783516'))+gemme(100,169,.79,jade);
          gauche=[31,172];droite=[168,162];mains=carte(31,168,1,-9)+sac(168,166,1,10);
        }
        break;
      case 'adha':
        fond=scintille(or);
        avant=pendants(haut+7)+bordure;
        if(H){
          avant+=g(100,133,1,0,rep(22,i=>g(0,0,1,i*360/22,gemme(0,-46,.39,jade))))+ruban(136,88,.78,24);
          gauche=[32,162];mains=bouquet(39,151,.73,-14);
        }else if(Z){
          // Un turban croisé et le petit mouton de l'Aïd.
          avant=p('M47 40Q47 12 88 9Q143 1 152 39L148 45H51Z',vert,'#164d38')
            +p('M49 32Q84 7 125 15Q101 17 58 47Z','#75c78c','#1c5844')+p('M56 21Q76 16 117 35L141 43H101Z','#319a70','#175837')
            +l('M59 22Q92 32 114 42M73 44Q118 15 144 25',or,3.1)
            +veste(146,1.19,vert,'#113f37',or)+piqure(202,or);
          droite=[157,171];mains=g(156,155,.84,4,
            b(-24,40,11,23,5,'#a6643e','#724631')+b(15,40,11,23,5,'#a6643e','#724631')
            +p('M-25 16C-42 17-44 35-33 38Q-39 49-18 50Q-12 62 0 52Q13 60 18 49Q41 52 34 36Q49 21 24 15Z','#fffbea','#986842')
            +e(-21,32,8,7,'#a6643e','#724631')+e(20,32,8,7,'#a6643e','#724631')
            +g(0,-8,1,0,
            p('M-29-8Q-45-21-26-26L-16-16M25-8Q43-21 26-26L15-16','#a6643e','#724631')
            +p('M-28 4Q-39-5-27-13Q-32-26-17-26Q-11-40 1-33Q16-42 22-26Q34-25 29-10Q42 1 29 10Q32 24 15 24Q5 36-6 28Q-20 34-24 19Q-37 18-28 4Z','#fffdf2','#986842')
            +e(0,0,20,19,'#ab6544','#78442d')+e(0,9,13,9,'#ffdaaa')
            +c(-9,-4,3.3,'#201923')+c(9,-4,3.3,'#201923')+p('M-4 5H4L0 9Z','#613928')
            +p('M-19-12Q-28-26-14-26Q-8-35 2-29Q19-36 19-23Q31-16 17-11Q5-15-1-11Q-9-16-19-12','#fffdf2','#986842',1.6)));
        }else{
          avant=p('M48 53Q53 13 100 8Q147 13 152 53Q99 49 48 53Z',vert,'#124436')
            +l('M63 39Q66 25 94 17M106 17Q133 25 137 39','#51b188',3.3)
            +b(46,39,108,17,5,'#114b3d',miel)
            +rep(7,i=>l('M'+(52+i*14)+' 48l6-5 6 5-6 5Z',or,2.4))
            +veste(156,1.03,vert,'#123f34',or)+l('M75 199H125',or,3);
          gauche=[39,158];mains=g(38,155,1,-7,
            l('M-28-5Q-25-49-2-49Q23-50 26-8','#955629',6)+l('M-27-10Q-25-47-2-47Q23-48 24-9',or,2)
            +c(-17,-12,14,'#e99822','#a8532b')+c(15,-13,15,'#afc949','#617f29')+c(-1,-17,15,'#df5535','#a53823')
            +l('M-1-31L-3-38','#65381b',3)+feuille(0,-29,.42,33)
            +p('M-33-10H33L24 23H-24Z','#d08a3b','#8c531e')+l('M-28 1H29M-26 13H26M-15-8L-11 20M0-8V20M15-8L11 20','#ffda7c',3)
            +b(-36,-12,72,8,4,metal,'#975123'));
        }
        break;
      case 'hijri':
        fond=scintille('#eca754');
        if(H){
          avant=ruban(62,81,.9,-25,'#c77d52','#90452c')+echarpe(100,180,.82,-4,'#935079','#5e2c51');
          droite=[160,167];mains=livre(160,166,1.29,11,'#97475f');
        }else if(Z){
          avant=p('M45 47Q47 11 109 12Q151 16 153 46Z',tissu,'#5e2c51')+l('M51 44Q98 18 149 36M61 25Q97 44 145 47',md,6)+gemme(100,35,1.07,m)+gemme(100,150,.87,m);
          gauche=[32,153];droite=[167,143];mains=livre(32,150,1.13,-13,'#b66b35')+plume(168,143,1,8,'#b24366');
        }else{
          avant=tresse(52,md)+plume(137,65,.86,23,metal)+ceinture(m);
          gauche=[69,183];droite=[131,183];mains=ouvert(100,179,.96,2);
        }
        break;
      case 'achoura':
        fond=rep(3,i=>e(100,124,80+i*8,90+i*7,'none','#a2d4ef',2.4));
        if(H){
          avant=c(100,133,47,'none','#d8f6ff',3)+vagues(100,189,1.15,0)+g(100,58,1,0,c(0,0,23,'none','#76afdd',3));
          droite=[167,132];mains=c(166,112,17,'#c1eaff','#548ec2')+etoile(161,108,.61,'white');
        }else if(Z){
          avant=vagues(100,42,1.5,0)+vagues(100,186,.88,0)+gemme(100,152,.72,'#4caeda');
          gauche=[31,132];mains=c(29,109,15,'#99d6ff','#5381ae')+etoile(25,105,.6,'white');
        }else{
          avant=vagues(100,53,1.34,0)+vagues(100,170,1.05,0)+gemme(100,73,.8,'#4caeda')+pendants(54);
        }
        break;
      case 'printemps': {
        const papillon=(x,y,k,r)=>g(x,y,k,r,p('M0 0C-35-43-34 7-14 3C-28 19-4 24 0 7C7 24 27 19 14 3C34 7 35-43 0 0','#feaa47','#b34d32')+
          e(-15,-6,5,4,ivoire)+e(15,-6,5,4,ivoire)+l('M0 8V-6L-5-12M0-6L5-12','#743926',3));
        if(H){
          avant=fleurs()+bouquet(133,181,.74,12)+feuille(102,61,.64,26);
          droite=[166,111];mains=papillon(166,88,.8,17);
        }else if(Z){
          avant=visiere(43,sauge,'#205641','#ffc549')
            +l('M64 28L73 20 82 28','#ffcd48',5)+maillot(147,1.09,'#307799','#21405a','#ffbd40');
          gauche=[31,168];droite=[171,156];
          mains=g(33,162,.95,-10,pousse(0,-9,1.05,0)+p('M-21-10H21L15 25H-15Z','#dd7341','#923f1e')+b(-25,-15,50,12,3,'#ffab5e','#9e4e25')+l('M-12 2L-10 16','#ffba7b',4))
            +g(170,143,.93,12,b(-6,-18,12,54,5,'#e7a848','#804524')+p('M-15-37L0-56 15-37 10-12H-10Z','#9ed8da','#23516b')+l('M0-12V-39','#518a9a',4)+b(-8,10,16,24,5,'#266987','#224a64'));
        }else{
          // Le cerf-volant printanier et sa bobine.
          avant=b(46,41,108,20,7,'#198069','#155541')+l('M50 46H150M50 55H150','#ffc342',3)+b(84,39,32,24,6,ivoire,sauge)
            +p('M90 45H110L100 56Z','#087661')+maillot(157,1.02,'#2ea478','#164d44','#ffcf4c');
          droite=[169,162];mains=l('M168 162C192 120 154 94 173 51','#7d4625',2.4)+g(169,50,.94,14,
            p('M0-36L28-9 0 35-28-9Z','#f5823c','#914420')+p('M0-35L27-9H0ZM0 34L-27-9H0Z','#149db0')
            +l('M-27-9H27M0-35V34',ivoire,2.7)+p('M-2 34Q-21 46-3 66L2 66Q-13 47 4 35Z','#fa953c','#954826',1.2))
            +g(168,160,.96,-18,b(-17,-12,34,24,4,ivoire,miel)+b(-20,-17,8,34,3,'#196973')+b(12,-17,8,34,3,'#196973')+l('M-10-6H10M-10 0H10M-10 6H10','#d28c44',2.4));
        }
        break;
      }
      case 'ete': {
        const glace=(x,y,k,r)=>g(x,y,k,r,p('M-16 0L0 40 16 0Z','#f3ac54','#b45622')+l('M-10 8L5 20M10 8L-5 20',ivoire)+c(0,-17,14,'#ff8b89','#c75852')+b(-20,-10,40,17,8,ivoire,'#b9713c')+c(0,-33,6,rouge));
        const soleil=(x,y)=>g(x,y,1,0,rep(9,i=>g(0,0,1,40*i,l('M0-19V-24','#f89621',4)))+c(0,0,14,metal));
        if(H){
          avant=chapeau(96,89,.91,-11,'#eb6037')+fleur(138,68,.76,'#ff705f')+echarpe(100,181,.7,-3,'#ff9354','#b5512b');
          droite=[167,155];mains=glace(164,136,.94,12);
        }else if(Z){
          avant=chapeau(99,46,1.09,4,jade)+vagues(100,184,.9,0)+l('M53 201H147',or,3);
          gauche=[33,158];mains=g(33,150,.8,-8,p('M-29 1L-14 16H15L29 1Z',rouge,'#9b4524')+l('M0 0V-47','#945635',3)+p('M-3-45L-26-4H-3Z',ivoire,'#c7762f')+p('M4-34L23-4H4Z',or));
        }else{
          fond=soleil(166,35);
          avant=chapeau(98,58,.93,7,'#ef6b35')+vagues(100,169,1,0)+e(100,179,67,16,'none','#f6763a',17)+
            l('M43 171L52 183M90 164H110M148 183L157 171M90 194H110',ivoire,16);
        }
        break;
      }
      case 'automne': {
        const arbre=(x,y,k,r)=>g(x,y,k,r,p('M0 0L-21-9-13-13-24-30-6-24 0-48 7-24 24-30 14-13 22-10Z','#e65624','#9c311d')+l('M0 11V-34M0-7L-12-19M0-7L13-19','#ffb33f',3));
        fond=feuille(28,71,.75,-54,'#fea12f','#b55720')+feuille(181,59,.8,-84,'#de5129','#9b3625');
        if(H){
          avant=echarpe(102,182,.82,-7,'#bd3c2a','#86311e')+arbre(68,96,.86,-34)+feuille(67,95,.65,-107,or,miel);
          gauche=[35,167];mains=arbre(35,162,.95,-10);
        }else if(Z){
          avant=p('M43 48Q40 11 99 10Q161 13 157 48Q86 40 43 48','#a54526','#743b23')+
            l('M97 14Q76 18 67 36M105 14Q129 20 134 36','#e18c42',4)+l('M99 18L106 5','#783426',6)+
            feuille(105,12,.61,64,'#70a64d','#386237')+arbre(100,192,.65,0);
          droite=[164,174];mains=g(164,162,1,-9,c(11,2,11,'none','#974727',5)+b(-18,-12,34,32,8,ivoire,miel)+e(-1,-10,16,5,'#863d24')+l('M-7-21q-5-6 0-11t0-11M4-22q-5-5 0-10','#df9c50',3));
        }else{
          avant=feuille(57,61,.88,-4,or,miel)+arbre(70,61,.96,-16)+echarpe(101,179,1.02,0,'#e68833','#932e26');
          gauche=[30,133];mains=l('M30 140L30 73','#833e1b',4)+g(44,69,.74,-12,arbre(0,18,1.54,5));
        }
        break;
      }
      case 'hiver':
        fond=flocon(21,51,.88)+flocon(175,73,.78)+flocon(179,26,.55)+flocon(12,104,.45);
        if(H){
          avant=echarpe(100,178,.93,-4)+l('M45 134C34 60 163 60 155 134',rouge,10)+
            e(50,134,14,22,'#fff','#74a9d1',3)+e(150,134,14,22,'#fff','#74a9d1',3)+flocon(50,134,.61)+flocon(150,134,.61);
        }else if(Z){
          avant=bonnet(99,50,.84,-6)+echarpe(100,148,.84,-4)+flocon(102,185,.48);
          gauche=[28,141];mains=c(27,124,16,'#fff','#8eb7d8')+c(22,120,4,'#cff2ff');
        }else{
          avant=echarpe(100,176,1,0)+p('M50 54Q40 31 63 32Q82 12 103 29Q129 17 141 35Q164 36 150 56Q130 48 124 59Q106 68 101 53Q74 47 50 54','#fcffff','#83b6da')+flocon(102,79,.94);
          droite=[169,150];mains=g(169,137,.92,9,p('M-12 12Q-28-25-3-24Q13-24 12-6Q26-15 17 5L9 16Z',rouge,'#922839')+b(-14,10,28,10,4,'#fff','#91bfd7')+etoile(0,-6,.62,ivoire));
        }
        break;
      case 'rentree':
        if(H){
          avant=ruban(61,85,.82,-24,jade,'#145853')+g(0,168,1,0,col(jade,'#175753'));
          gauche=[36,169];droite=[167,150];mains=sac(36,171,1.09,-13,'#146870',jade)+crayon(167,142,1.02,14);
        }else if(Z){
          avant=p('M47 48Q64-3 116 11Q148 17 151 49Z',jade,'#165565')+b(41,40,119,13,6,'#165565')+p('M89 23H111V30L100 37 89 30Z',or,'#165565')+maillot(147,1.11,jade,'#165565','#ffca54');
          gauche=[35,163];mains=livre(34,166,1.12,-10);
        }else{
          avant=crayon(96,51,1.16,-91,jade)+p('M59 164L100 172 141 164 129 186 100 175 71 186Z',ivoire,miel)+p('M94 172H106L110 197 100 204 90 197Z',jade);
          droite=[165,165];mains=sac(165,165,1.04,9,'#146870',jade);
        }
        break;
      case 'vacances':
        if(H){
          avant=echarpe(100,181,.81,-7,'#35ad9e','#11675a')+c(100,58,27,'none','#ae6522',4)+g(100,58,1,0,rep(8,i=>g(0,0,1,i*45,l('M0-27V-32',miel,4))));
          gauche=[32,165];droite=[167,142];mains=carte(34,164,1.09,-10)+compas(166,157,1.03);
        }else if(Z){
          avant=chapeau(100,47,1.16,-3,'#965528')+echarpe(101,148,.72,-4,jade,'#135f4e');
          droite=[160,163];mains=g(160,166,1,7,b(-16,-23,18,10,3,miel)+b(-29,-16,58,39,7,'#284653','#512b21')+l('M-27-6H26',ivoire,5)+c(1,4,16,'#5087aa',ivoire,3)+c(1,4,11,marine)+c(-3,-1,4,'#8de1e0'));
        }else{
          avant=chapeau(101,62,.91,4,jade)+feuille(126,55,1.15,10)+g(0,162,1,0,col('#b65b21',miel));
          gauche=[63,185];droite=[137,185];mains=carte(100,180,1.32,-4);
        }
        break;
      case 'anniv':
        fond=confetti(38,45,.83)+confetti(167,61,.79)+scintille(miel);
        if(H){
          avant=ruban(64,81,.97,-23,rouge,'#ac3129')+tresse(196,miel);
          droite=[166,137];mains=l('M166 135Q157 119 167 91','#7e4f20',2)+e(166,73,22,28,jade,'#146058')+etoile(160,62,.55,ivoire)+p('M166 99L160 106H172Z',jade);
        }else if(Z){
          avant=visiere(43,'#e59721',cacao,'#ffde6e')
            +g(76,29,.46,0,p('M0-5Q-11-14-20-10V8Q-12 5 0 13Q12 5 20 8V-10Q11-14 0-5Z',cacao)+l('M0-5V10',or,3))
            +maillot(147,1.14,cacao,'#8e4a1f',or)+piqure(202,cacao);
          gauche=[28,145];droite=[167,162];mains=fanion(28,145,.76,-18)
            +g(167,152,.9,12,p('M-18 20L-27-12H27L18 20Z',jade,'#0e534e')+
              l('M-14-7L-10 15M0-7V15M14-7L10 15','#9adbc3',3)+
              p('M-27-9Q-36-25-18-28Q-23-40-7-40Q-1-51 8-41Q26-42 20-29Q35-23 27-9Z',ivoire,'#a65c31')+
              c(2,-45,8,rouge,'#952b2f')+l('M-19-22L-14-18M4-30L10-28M14-18L20-22','#e78d21',4));
        }else{
          avant=maillot(156,1.05,cacao,'#904b1f',or)+b(48,41,104,17,5,cacao,'#c6751b')+
            l('M53 46H147M53 53H147',or,2.4)+g(100,50,.72,0,c(0,0,19,cacao,or,2)+p('M0-5Q-8-11-13-7V6Q-8 4 0 9Q8 4 13 6V-7Q8-11 0-5Z',or)+l('M0-4V8',cacao,2));
          gauche=[33,157];droite=[167,130];mains=cadeau(33,156,1.03,-9,'#06978c',false)+
            l('M167 130Q180 98 169 68',cacao,2.7)+g(170,41,1,7,e(0,0,24,30,'#ed573f','#9e3525')+p('M0 29L-5 36H5Z','#ed573f','#9e3525')+l('M-16-9Q-15-17-7-21','#ffdfb6',4)+etoile(4,3,.84,ivoire));
        }
        break;
      case 'langue': {
        const arabesque=(x,y,k,r)=>g(x,y,k,r,l('M-41 0C-41-33-9-32-14-14C-16-5-28-9-23-15M41 0C41-33 9-32 14-14C16-5 28-9 23-15M0 1V-30',or,3)+gemme(0,-25,.83,m));
        fond=scintille(or);
        if(H){
          avant=arabesque(100,89,.97,0)+tresse(198,m);
          droite=[164,158];mains=plume(166,151,1.18,7,metal);
        }else if(Z){
          avant=p('M46 42Q106-23 155 42Z',tissu,miel)+arabesque(100,44,.96,0)+gemme(100,150,.9,m)+tresse(201,m);
          gauche=[36,164];mains=g(36,157,1,-9,b(-19,-8,38,34,6,marine,miel)+b(-14,-16,28,10,3,metal)+gemme(0,7,.8,m)+plume(0,-15,.91,-7,jade));
        }else{
          avant=arabesque(100,66,1,0)+arabesque(100,193,.8,0)+rep(5,i=>gemme(58,85+18*i,.52,jade)+gemme(142,85+18*i,.52,jade));
          droite=[163,149];mains=plume(164,151,1.19,3,'#49b6a7');
        }
        break;
      }
      case 'alpha':
        if(H){
          avant=ruban(60,86,.74,-21)+c(82,134,17,'none',marine,3)+c(118,134,17,'none',marine,3)+l('M98 132Q100 128 102 132',marine,3);
          gauche=[60,192];droite=[140,192];mains=ouvert(100,192,1,0);
        }else if(Z){
          avant=g(100,38,1,0,p('M-59-10L0-29 59-10 0 9Z',marine,miel)+l('M0-10L49-4V28',or,4)+b(44,23,10,18,4,metal)+c(0,-10,5,or));
          gauche=[63,176];droite=[137,176];mains=ouvert(100,175,.93,0);
        }else{
          avant=ouvert(100,48,1,0)+gemme(100,175,1.05,m);
          gauche=[30,150];droite=[169,168];mains=crayon(30,144,1.12,-10)+livre(167,163,1.07,8,jade);
        }
        break;
      }
    const bras=(sens,[x,y])=>{
      const sx=sens===-1?61:139,sy=H?111:84;
      const d=`M${sx} ${sy}Q${100+sens*84} ${sy+7} ${100+sens*77} ${y-14}Q${100+sens*76} ${y} ${x} ${y}`;
      return l(d,bord,16)+l(d,m,13)+l(d,domeHi,2.4)+c(x,y,9,md,bord);
    };
    const pieces=avant+mains;
    const joues=(!H && (['printemps','dixnuits','fitr','adha','anniv'].includes(t.id)||(Z&&t.id==='rentree')))?'':e(74,135,6,3.8,'#ff977e90')+e(126,135,6,3.8,'#ff977e90');
    const base=a.svg.replace(/#([0-9A-F]{6})\b/g,(hex,key)=>teintes[key]||hex)
      .replace('</defs>',defs+'</defs>')
      .replace('<g class="dy-sil"',fond+'<g class="dy-sil"')
      .replace(/<g data-bras="g">.*?<\/g><g data-bras="d">.*?<\/g>/s,bras(-1,gauche)+bras(1,droite))
      .replace('<g class="yeux">',joues+'<g class="yeux">')
      .replace('</svg>','<g stroke-linecap="round" stroke-linejoin="round">'+pieces+'</g></svg>')
      .replace('<svg ','<svg stroke-linecap="round" stroke-linejoin="round" ');
    return base;
  }
  return DY.TENUES.filter(t=>t.id!=='classique').flatMap(t=>amis.map(a=>({
    id:a.id+'-'+t.id,parent:a.id,theme:t.id,nom:a.nom+' · '+(t.id==='hajj'?'Voyage':t.nom),
    prix:HAB.find(h=>h.id===t.id).prix,quand:t.quand,
    get svg(){ return dessiner(a,t); }
  })));
})();
HAB.push(...skinsAmis);
const skinPorte = a => skinsAmis.find(t=>t.parent===a.id && t.id===P.skinAmi && P.possedes.includes(t.id));
const surMoi = id => ami() ? skinPorte(ami())?.id===id : P.habillage===id;

function portraitAmi(a,w){
  if(!sourcesAmis.has(a))sourcesAmis.set(a,encodeURIComponent(a.svg));
  return '<img class="ami-dessin" width="'+w+'" alt="" src="data:image/svg+xml;charset=utf-8,'+sourcesAmis.get(a)+'">';
}
const masc = (W, portrait) => ami() ? portraitAmi(skinPorte(ami()) || ami(),W) : diya(tenue(), W, portrait);

/* ——— l'état dérivé ——— */
const poses = u => (P.poses[u] = P.poses[u] || Array(NB).fill(false));
const vus = u => (P.vus[u] = P.vus[u] || Array(NB).fill(false));
const rec = u => RECIT[u] ? Array.from({length:NB}, (_, k) => !!S.done[dkey(u, k)] || !!(P.acquises[u] || [])[k]) : Array(NB).fill(false);      // v16 : une unité SANS histoire n'a aucun indice (les neuf objets sont ceux du mystère n° 1, pas les siens)
const cnt = a => a.filter(Boolean).length;
function uniteCourante(){ let der = 0; for(let u=0; u<UNITS.length; u++){ if(!UNITS[u].ready) continue; der = u; if(!unitValidated(u)) return u; } return der; }
function unitesAvecObjets(){ const r = []; for(let u=0; u<UNITS.length; u++) if(UNITS[u].ready && RECIT[u] && cnt(rec(u)) > 0) r.push(u); return r; }
function dus(){ const r = []; unitesAvecObjets().forEach(u => { const a = rec(u), v = vus(u); for(let k=0; k<NB; k++) if(a[k] && !v[k]) r.push({u, k}); }); return r; }
const nCartes = () => Object.keys(P.collectees).filter(u => P.collectees[u] && RECIT[u]).length + (P.recitBonus ? 1 : 0);
const totalIndices = () => { let n = 0; for(let u=0; u<UNITS.length; u++) if(UNITS[u].ready && RECIT[u]) n += cnt(rec(u)); return n; };
/* le mystère EN COURS : celui qu'on a demandé (le bandeau d'une unité), s'il n'est pas déjà résolu ; sinon le premier qui a des objets sans carte gardée ; sinon l'unité courante */
function uniteEnCours(){
  if(P.vue != null && !P.collectees[P.vue]) return P.vue;
  const a = unitesAvecObjets().filter(u => !P.collectees[u]);
  return a.length ? a[0] : uniteCourante();
}
const titre = () => esc('Les Mystères de ' + P.nom);
const grain = () => '<img class="lm10-gr" src="'+IMG_CARTE+'icone-graine.webp" alt="">';        // v10 : la graine d'Artlist (l'ancien dessin ressemblait à un épi)
const chev = () => '<svg class="lm-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const crayon = () => '<svg class="lm7-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.3 4.3a2.1 2.1 0 0 1 3 3L8.2 18.8z"/><path d="M14.6 6l3.4 3.4"/></svg>';
const LIVRE = '<span class="lm-livre"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4z"/><path d="M20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6z"/></svg></span>';
const LBL = {home:'Apprendre', islam:'Islam', prog:'Profil'};
/* une région live qui existe AVANT que son texte change : seule façon d'être annoncée (le contenu de la page, lui, est repeint à chaque geste) */
const live = (function(){ let e = D.getElementById('lmLive'); if(!e){ e = D.createElement('p'); e.id = 'lmLive'; e.className = 'lm-sr'; e.setAttribute('role', 'status'); e.setAttribute('aria-live', 'polite'); D.body.appendChild(e); } return e; })();
const annonce = t => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 60); };
let sel = null, shot = 0, playing = false, restant = 6000, debut = 0, timer = null, filmU = 0, _interne = false;

/* ——— les neuf petits carrés : la pièce gagnée, ou sa forme en marron foncé ; chaque pièce à sa case tirée au hasard pour l'unité (v22) ——— */
function carres(u, cls){
  const g = recuesPieces(u);
  return '<span class="lm7-neuf'+(cls ? ' '+cls : '')+'" aria-hidden="true">'+cases(u).map(p => caseMini(u, p, g[p], 'lm7-c')).join('')+'</span>';
}

/* ——— les morceaux d'écran ——— */
const cleBandeau = u => u + '|' + (ami() ? (skinPorte(ami()) || ami()).id : tenue()) + '|' + cnt(rec(u)) + '|' + P.bandeau;
function bandeauApprendre(u){
  if(P.bandeau === 'integre') return '';
  const n = cnt(rec(u));
  return '<button class="lm-bandeau lm7-ban" id="lmBandeau" data-cle="'+esc(cleBandeau(u))+'" data-lm="indices-unite:'+u+'" aria-label="'+titre()+(RECIT[u] ? ' : voir mes pièces, '+n+' sur 9' : ' : mystère à venir')+'"><span class="lm7-ban-h"><span class="lm-m lm7-bm">'+masc(28, true)+'</span><span class="lm-bt">'+titre()+'</span>'+chev()+'</span>'+carres(u)+'</button>';
}
/* v8 : les neuf carrés DANS la boîte de l'unité (#unitBanner, la première boîte) : une seule boîte collante, sans titre */
function integrerIndices(u){
  const ub = D.getElementById('unitBanner'); if(!ub) return;
  const ex = ub.querySelector('.lm8-int');
  if(P.bandeau !== 'integre'){ if(ex) ex.remove(); ub.classList.remove('lm8-avec'); return; }
  const n = cnt(rec(u)), cle = u + '|' + n;
  if(ex && ex.dataset.cle === cle) return;
  if(ex) ex.remove();
  ub.classList.add('lm8-avec');
  ub.insertAdjacentHTML('beforeend', '<button class="lm8-int" data-cle="'+cle+'" data-lm="indices-unite:'+u+'" aria-label="'+(RECIT[u] ? 'Mes pièces : '+n+' sur 9. Les voir' : 'Mystère à venir pour cette unité. Voir')+'">'+carres(u)+'</button>');
}
/* la hauteur du bandeau est donnée à l'app : la pastille « Réviser » collante se cale juste dessous */
function hauteurBandeau(){
  const b = D.getElementById('lmBandeau'), ub = D.getElementById('unitBanner');
  if(b && ub) b.style.top = (parseFloat(getComputedStyle(ub).top) + ub.offsetHeight + 8) + 'px';       // sous le titre d'unité, quelle que soit sa hauteur (grands caractères)
  D.documentElement.style.setProperty('--lm-bh', b ? (b.offsetHeight + 8) + 'px' : '0px');
  try{ if(typeof revPilHauteur === 'function') revPilHauteur(); }catch(e){}       // la pastille « Réviser » se cale sous la boîte, quelle que soit sa hauteur
}
/* le bandeau est RECOMPOSÉ en entier à chaque fois (la mascotte aussi : une tenue équipée ne doit pas rester l'ancienne sur l'accueil) */
function majBandeau(u){
  if(nasActif()) return;
  integrerIndices(u);
  let b = D.getElementById('lmBandeau');
  if(P.bandeau === 'integre'){ if(b) b.remove(); hauteurBandeau(); return; }
  if(!b){ const ub = D.getElementById('unitBanner'); if(ub) ub.insertAdjacentHTML('afterend', bandeauApprendre(u)); hauteurBandeau(); return; }
  hauteurBandeau();
  if(b.dataset.cle === cleBandeau(u)) return;      // rien n'a changé : on ne touche à rien (un appui en cours ne se perd pas)
  b.outerHTML = bandeauApprendre(u); hauteurBandeau();
}
function bandeauIslam(){
  return '<button class="lm-bandeau" data-lm="ouvrir:collection:islam" aria-label="'+titre()+' : ouvrir mes livres"><span class="lm-m lm5-bm">'+masc(36, true)+'</span><span class="lm-bt">'+titre()+'</span>'+chev()+'</button>';
}

/* ——— v22 : la fiche du livre gagné (« Mystère résolu ! » depuis la v25) ——— */
function ficheHTML(u){
  const R = RECIT[u];
  /* v22 : la couverture a l'allure du livre (comme dans la collection) et porte déjà le titre composé : plus de titre répété dessous */
  return '<article class="lm-fiche"><div class="lm-fiche-img"><span class="lmz-livre">'+couvHTML(u)+'</span></div><div class="lm-fiche-t"><p class="lm-eyebrow">Unité '+UNITS[u].no+'</p><p>'+esc(R.narrateur)+'</p><p class="lm5-src">'+esc(typo(R.source))+'</p><p class="lm21-imag">Les lieux et les gestes sont imaginés.</p></div></article>'+(R.morale ? '<p class="lm5-morale">'+groupesMorale(R.morale)+(R.attribution ? '<span class="lm5-attr">'+esc(typoTexte(R.attribution))+'</span>' : '')+'</p>' : '');      // v21 : la mention pour toutes les histoires (Myriam, 30/11) ; v23 : sous la source, elle ne défile jamais
}
const entete = () => '<button class="lm-back" data-lm="retour" aria-label="Retour à '+(LBL[P.depuis] || 'Profil')+'">'+(LBL[P.depuis] || 'Profil')+'</button>';

/* ——— le Profil : l'utilisateur, la carte, les succès ——— */
const champ = (id, lib, val) => '<button class="lm7-champ" data-lm="modifier:'+id+'" aria-label="Modifier ton '+lib.toLowerCase()+' : '+esc(val || 'vide')+'"><span class="lm7-champ-t"><span class="lm7-lib">'+lib+'</span><span class="lm7-val'+(val ? '' : ' vide')+'">'+(val ? esc(val) : 'Ajoute ton '+lib.toLowerCase())+'</span></span>'+crayon()+'</button>';
const champLecture = (lib, val) => '<div class="lm7-champ lm7-champ-ro"'+(val ? '' : ' role="button" tabindex="0" aria-label="Créer mon compte" onclick="showObAccount()"')+'><span class="lm7-champ-t"><span class="lm7-lib">'+lib+'</span><span class="lm7-val'+(val ? '' : ' vide')+'">'+(val ? esc(val) : 'Pas encore de compte')+'</span></span></div>';
function ghufranLigne(){
  const n = typeof S.ghufLeft === 'number' ? S.ghufLeft : 2, colombe = on => icoImg('ecran-ghufran', 'lm7-gh-j' + (on ? '' : ' off'));
  return '<button class="lm7-gh" onclick="showGhufranInfo()" aria-label="Ghufrān : '+n+' sur 2 ce mois"><span class="lm7-gh-lib">Ghufrān</span>'+colombe(n >= 1)+colombe(n >= 2)+'</button>';
}
/* Voyage · début du portrait */
/* Portrait de Voyage. Les tenues, les décors et leurs droits restent ceux de la couche. */
const AVATAR_VOYAGE = (() => {
 const humeurs=[['sourire','Sourire'],['clin','Clin d’œil'],['reflexion','Réflexion'],['sommeil','Sommeil']];
 const dessins=new Map();
 function visage(humeur,anime){
   const pense=humeur==='reflexion', clin=humeur==='clin', dort=humeur==='sommeil';
   const blanc='<ellipse rx="12.7" ry="14.8" fill="#fff"/>';
   const trait=(d,largeur)=>'<path d="'+d+'" stroke="#252d3b" fill="none" stroke-width="'+largeur+'" stroke-linecap="round"/>';
   const oeil=(cote)=>{
     const ferme=clin&&cote===1;
     const iris='<g clip-path="url(#vt-iris)"><g transform="translate('+(pense?'2.6 -2.7':(-cote*1.35)+' 1')+')">'+
       '<g class="regard-vt"><ellipse rx="8.5" ry="10.6" fill="#192b3a"/>'+
       '<circle cx="-2.7" cy="-4.8" r="3.1" fill="#fff"/><circle cx="3.6" cy="3.5" r="1.5" fill="#a2dffa"/></g></g></g>';
     const ouvert='<g class="'+(ferme?'ouvre':'bat')+'">'+blanc+iris+'</g>';
     const paupiere=dort?trait('M-9 -2 Q0 7 9 -2',5.7):
       (ferme?'<g class="clin">'+trait('M-9 4 Q-1 -8 10 3',6)+'</g>':'');
     return '<g transform="translate('+16*cote+' '+(dort?3:0)+')">'+
       (dort?'':ouvert)+paupiere+'</g>';
   };
   const sourire='<g transform="translate(0 17)"><g class="rire">'+
      '<path d="M-15 2 Q-15 -1 -11 0 Q1 2 11 0 Q15 -1 15 2 Q12 17 0 17 Q-12 17 -15 2" fill="#542838"/>'+
      '<path d="M-8 12 Q0 4 8 12 Q0 19 -8 12" fill="#fa857b"/>'+
      '<path d="M-11 0 Q0 2 11 0 Q10 5 7 5 H-7 Q-10 5 -11 0" fill="#fff"/></g></g>';
   const bouche=dort?'<g transform="translate(0 23)"><ellipse class="souffle" rx="5" ry="6.8" fill="#4a3041"/></g>':
     pense?trait('M-7 21 Q0 26 7 20',5.1):
     clin?'<path d="M-13 21 Q0 34 14 17" stroke="#c6522c" fill="none" stroke-linecap="round" stroke-width="6.2"/>':sourire;
   const sourcils=pense?'<g class="sourcil">'+trait('M-23 -19 Q-18 -26 -10 -23',4)+'</g>'+trait('M10 -19 Q17 -21 23 -18',4):'';
   const joues='<g fill="#f27866" opacity="'+(pense ? .33 : .59)+'"><ellipse cx="-22" cy="18" rx="6.5" ry="3.9"/><ellipse cx="22" cy="18" rx="6.5" ry="3.9"/></g>';
   const animation=!anime?'':
     (dort?'.souffle{animation:respire 3.8s ease-in-out infinite}@keyframes respire{50%{transform:scale(1.13,.53)}}':
     clin?'.ouvre{animation:ouvre 3.6s ease infinite}.clin{animation:ferme 3.6s ease infinite}'+
       '@keyframes ouvre{0%,58%,88%,100%{transform:scaleY(0)}63%,83%{transform:scaleY(1)}}'+
       '@keyframes ferme{0%,54%,92%,100%{transform:scaleY(1)}58%,88%{transform:scaleY(0)}}':
     '.bat{animation:bat 4.1s ease-in-out infinite}@keyframes bat{0%,67%,72%,100%{transform:scaleY(1)}69.5%{transform:scaleY(.04)}}'+
     (pense?'.sourcil{animation:leve 4.1s ease-in-out infinite}.regard-vt{animation:pense 4.1s ease-in-out infinite}'+
       '@keyframes leve{0%,62%,100%{transform:translateY(0)}25%,49%{transform:translateY(-3px)}}'+
       '@keyframes pense{0%,53%,87%,100%{transform:translate(0)}61%,78%{transform:translate(-5px,2.7px)}}':
       '.rire{animation:rire 4.1s ease-in-out infinite}@keyframes rire{0%,21%,100%{transform:scaleY(.82)}7%,16%{transform:scaleY(1)}11%{transform:scaleY(.88)}}'));
   return '<defs><clipPath id="vt-iris">'+blanc+'</clipPath></defs>'+
     '<style>.ouvre{transform:scaleY(0)}'+animation+'</style>'+
     '<g transform="translate(100 120)">'+joues+sourcils+oeil(-1)+oeil(1)+bouche+'</g>';
 }
 function humeur(){
   const choix=P.humeur;
   return humeurs.some(([k])=>k===choix)?choix:'sourire';
 }
 function modele(){
   const a=ami(), costume=a&&(skinPorte(a)||a);
   const id=tenue();
   return a ? {id:costume.id, nom:a.nom, ami:a.id, costume} :
     {id:P.possedes.includes(id)?id:'classique', nom:'Diya', ami:'diya'};
 }
 function illustration(t,h,anime){
   const cle=t.ami+':'+t.id+':'+h+':'+anime;
   if(dessins.has(cle))return dessins.get(cle);
   // Les yeux et la bouche du dessin restent sous les accessoires, avec le
   // décalage d'origine du visage. Les images autonomes isolent les identifiants SVG.
   let svg;
   // Sur WebKit, le filtre de contour (feMorphology) pixellise toute la
   // silhouette à 36 px. Garder les tracés vectoriels du portrait, sans
   // changer le dessin de la carte, de la boutique ni des Mystères.
   if(t.costume){
     svg=t.costume.svg.replace(/(<g class="dy-sil") filter="url\(#ctp\d+\)"/,'$1')
       .replace(/(?:<ellipse cx="74" cy="135"[^>]*\/><ellipse cx="126" cy="135"[^>]*\/>)?<g class="yeux">[\s\S]*?<g data-f="etiree"[^>]*>[\s\S]*?<\/g><\/g>/,visage(h,anime));
   }else{
     svg=DY.svg(t.id,{taille:200,anime:false,contour:0})
       .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
       .replace('<defs>', '<style>.mjambe{transform-box:fill-box;transform-origin:50% 0%}.mhalo{opacity:.55}</style><defs>')
       .replace(/<ellipse cx="82" cy="120"[\s\S]*?(?=<g class="mbassin">)/,visage(h,anime));
   }
   const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
   if(dessins.size>=32)dessins.delete(dessins.keys().next().value);
   dessins.set(cle,src);return src;
 }
 function portrait(h=humeur(),t=modele()){
   const f=fondProfilEff(), couleur=coulProfilEff();
   const decor=f!=='uni'?'<img alt="" class="lmv-decor" draggable="false" src="'+IMG_CARTE+'fond-'+f+'.webp">':'';
   return '<span class="lmv-avatar" data-humeur="'+h+'" data-ami="'+t.ami+'" aria-hidden="true"'+
     (f==='uni'&&couleur?' style="background:'+couleur+'"':'')+'>'+decor+
     '<picture><source media="(prefers-reduced-motion: reduce)" srcset="'+illustration(t,h,false)+'">'+
     '<img alt="" class="lmv-dessin" draggable="false" src="'+illustration(t,h,true)+'"></picture></span>';
 }
 function contenu(){
   const t=modele(), actuel=humeur();
   return '<div class="disque-tenues lmv-humeurs"><div class="disque-liste"><div class="lmv-grille" role="group" aria-label="Humeur de '+esc(t.nom)+'">'+
     humeurs.map(([k,lib])=>'<button type="button" class="lmv-choix" aria-pressed="'+(k===actuel)+'" data-lm="humeur:'+k+'">'+
       '<span class="lmv-medaille">'+portrait(k,t)+'<i aria-hidden="true">✓</i></span>'+lib+'</button>').join('')+
     '</div></div></div>';
 }
 function libelle(){
   return 'Mon avatar, personnage, humeur et décor. '+modele().nom+' · '+humeurs.find(([k])=>k===humeur())[1];
 }
 function choisir(k){
   if(pop?.type!=='avatar'||pop.onglet!=='humeurs'||!humeurs.some(([i])=>k===i))return;
   if(P.humeur!==k){ P.humeur=k; save(); }
   voile().querySelectorAll('.lmv-choix').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lm==='humeur:'+k)));
   const bouton=$('#view-prog .lm7-avatar');
   if(bouton){
     bouton.setAttribute('aria-label',libelle());
     bouton.querySelector('.lmv-avatar').outerHTML=portrait();
   }
   actualiser();
 }
 // Les deux boutons n'emportent aucune donnée d'élève. Le logo d'origine
 // reste présent pour les écrans sans couche, les tests et l'appui long.
 let precedent='';
 function actualiser(){
   const l=window.S?.louma||{};
   const cle=JSON.stringify([l.habillage,l.personnage,l.skinAmi,l.humeur,l.fondProfil,l.coulProfil,
     l.possedes?.includes?.(l.habillage),l.possedes?.includes?.(l.skinAmi),l.fondsPoss?.includes?.(l.fondProfil)]);
   if(cle===precedent&&D.querySelectorAll('.lmv-profil').length===2)return;
   const dessin=portrait();
   for(const zone of D.querySelectorAll('#brand,.deskbrand')){
     let b=zone.querySelector('.lmv-profil');
     if(!b){
       b=D.createElement('button');b.type='button';b.className='lmv-profil';
       b.setAttribute('aria-label','Mon profil');b.dataset.lm='profil-direct';
       zone.appendChild(b);
       const logo=zone.querySelector('#blogo,.dlg');if(logo)logo.hidden=true;
     }
     b.innerHTML=dessin;
   }
   precedent=cle;
 }
 function ouvrirProfil(){
   if($('#confirmReset.on'))return;
   P.onglet='carte';
   window.showTab('prog');
   $('#view-prog [data-lm="avatar"]')?.focus({preventScroll:true});
 }
 let suiviNom=null;
 function compte(v){
   suiviNom?.disconnect();
   const surnom=v.querySelector('[data-lm="modifier:prenom"] .lm7-val:not(.vide)');
   if(surnom){
     const ajuster=()=>{
       if(!surnom.isConnected||!surnom.clientWidth)return;
       surnom.style.fontSize='';
       let taille=parseFloat(getComputedStyle(surnom).fontSize);
       while(taille>8&&surnom.scrollWidth>surnom.clientWidth)surnom.style.fontSize=(--taille)+'px';
     };
     ajuster();D.fonts?.ready.then(ajuster);
     if(window.ResizeObserver){
       suiviNom=new ResizeObserver(ajuster);
       suiviNom.observe(surnom.parentElement);
     }
   }
   // La vraie grille contient deux boutons suivis de deux compteurs.
   for(const [icone,action,texte] of [['graine','ouvrir:boutique:prog','Ouvrir la boutique'],['livre','aller:reviser','Réviser']]){
     const valeur=v.querySelector('.dv-grid .dv-'+icone)?.closest('div.dv-box');
     if(!valeur)continue;
     const b=D.createElement('button');b.type='button';b.className=valeur.className;
     b.dataset.lm=action;b.setAttribute('aria-label',valeur.textContent.trim()+' · '+texte);
     b.append(...valeur.childNodes);valeur.replaceWith(b);
   }
 }
 D.addEventListener('keydown',e=>{
   const groupe=e.target.closest?.('#lmPopup .lm12-ong');
   if(!groupe||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   const boutons=[...groupe.querySelectorAll('button')],i=boutons.indexOf(e.target);
   if(i<0)return;
   e.preventDefault();
   const index=e.key==='Home'?0:e.key==='End'?boutons.length-1:(i+(e.key==='ArrowRight'?1:-1)+boutons.length)%boutons.length;
   boutons[index].click();
 });
 return {contenu,choisir,libelle,portrait,actualiser,ouvrirProfil,compte};
})();
/* Voyage · fin du portrait */
function profilUtilisateur(){
  return '<section class="lm7-user" aria-label="Mon profil"><button type="button" class="lm7-avatar" data-lm="avatar" data-fond="'+fondProfilEff()+'"'+(fondProfilEff()==='uni'&&coulProfilEff()?' data-couleur="1" style="background:'+coulProfilEff()+'"':'')+' aria-label="'+esc(AVATAR_VOYAGE.libelle())+'">'+AVATAR_VOYAGE.portrait()+'<span class="lm7-pen" aria-hidden="true">'+crayon()+'</span></button>'+
    '<div class="lm7-champs">'+champ('prenom', 'Surnom', S.prenom || '')+champLecture('Mail', mailCompte())+'</div></section>'+profilDivision();
}
/* les valeurs de la carte viennent de l'app elle-même : les VRAIES statistiques du Profil sont lues avant d'être retirées */
function statsReelles(v){
  const o = {};
  v.querySelectorAll('.pgrid .pstat').forEach(c => { const l = c.querySelector('.pl'), n = c.querySelector('.pv'); if(l && n) o[l.textContent.trim()] = n.textContent.trim(); });
  return o;
}
function leconEnCours(){
  const u = uniteCourante(), n = discsFor(u).length; let k = 0;
  while(k < n && S.done[dkey(u, k)]) k++;
  if(k >= n && u === UNITS.reduce((m, x, i) => x.ready ? i : m, 0)) return 'Parcours terminé';
  return 'Unité ' + UNITS[u].no + ' · leçon ' + Math.min(k + 1, n) + ' sur ' + n;
}
/* v9 : la carte joueuse (piste B, code partagé : _apercu-carte-joueuse-v3/carte.js) ; les valeurs viennent de l'app. Le niveau est celui du rang actuel (la règle « points ET épi » n'est qu'une proposition) */
let derniereCarte = null;
/* v11 : le MEILLEUR épi (la règle « points ET épi » déployée au build 273 : constance.js · meilleureSerie) ; la vraie app d'ici peut être plus ancienne, on le recalcule */
function record(){
  if(typeof meilleureSerie === 'function') return meilleureSerie();
  let m = Math.max(S.serieMax || 0, S.streak || 0, S._streakAvantMiss || 0); const b = S.badges || {};
  for(const [n, k] of [[360, 'serie360'], [120, 'serie120'], [30, 'serie30'], [7, 'serie7'], [3, 'serie3']]) if(b[k]){ m = Math.max(m, n); break; }
  return m;
}
function etatCarte(st){
  const r = rankFor(S.consScore || 0), u = uniteCourante(), n = discsFor(u).length; let k = 0;
  while(k < n && S.done[dkey(u, k)]) k++;
  const sour = (typeof SOURATES !== 'undefined' ? SOURATES : []).find(x => (x.units || []).some(y => y.no === UNITS[u].no)) || {nom:'Al-Fātiḥa'};
  const num = t => parseInt(String(t || '0').replace(/\D/g, ''), 10) || 0;
  return {nom:(S.prenom || '').trim() || 'Toi', points:S.consScore || 0, epi:S.streak || 0, mots:unitVocabCount(), mysteres:nCartes(), graines:S.graines || P.graines || 0, tenue:tenue(), fond:fondCarteEff(), couleur:coulCarteEff(), modifiable:true, coins:P.coins, valo:P.valo, cit:0, station:r.idx, sourate:sour.nom, unite:UNITS[u].no, lecon:Math.min(k + 1, n)};
}
const ICO_PARTAGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
function carteJoueuse(st){
  derniereCarte = etatCarte(st);
  return '<section class="lm9-carte-w" aria-label="Ma carte joueuse">'+CARTE.html(derniereCarte)+'<button class="lm9-partage" data-lm="partager">'+ICO_PARTAGE+'Partager ma carte</button></section>';
}
function tabs(o){
  return '<nav class="lm-tabs" aria-label="Rubriques du profil">'+[['carte','Profil'],['indices','Mes pièces'],['collection','Mes livres']].map(([id, lab]) => '<button'+(o===id ? ' aria-current="page"' : '')+' data-lm="onglet:'+id+'">'+lab+'</button>').join('')+'</nav>';
}
/* le Profil est la variante B (décidée par Myriam) : trois volets. Le premier : l'utilisateur, la carte, puis les VRAIS succès ; les blocs que la carte remplace (rang, objectif, parcours, statistiques, compte) sont retirés */
function profilB(){
  const v = $('#view-prog'); if(!v) return;
  const o = P.onglet || 'carte';
  // Même solde que la carte Graines, sur les trois onglets du profil.
  const barre = $('.topbar .stats');
  if(barre && v.style.display !== 'none'){
    const n = Number(S.graines || 0), solde = n.toLocaleString('fr-FR');
    let compteur = barre.querySelector('.lmv-solde');
    if(!compteur){
      compteur = D.createElement('span');
      compteur.className = 'stat dv-box lmv-solde';
      compteur.setAttribute('role','img');
      compteur.innerHTML = '<i aria-hidden="true" class="dv-graine"></i>';
      barre.prepend(compteur);
    }
    compteur.setAttribute('aria-label',solde+(n>1 ? ' graines' : ' graine'));
    compteur.replaceChildren(compteur.firstElementChild,solde);
  }
  if(o === 'carte'){
    const st = statsReelles(v);
    const succes = Array.from(v.children).find(e => e.classList.contains('ccard') && /Succès/.test((e.querySelector('h3') || {}).textContent || ''));
    /* la connexion (déconnectée) et la sortie (connectée) restent : sans elles, plus aucun moyen de se connecter ni de sortir */
    const compte = Array.from(v.children).filter(e => e.classList.contains('ccard') && /Mon compte/.test((e.querySelector('h3') || {}).textContent || ''));
    const suppr = v.querySelector('.compte-suppr');                                  // le lien posé par ui/parametres.js quand un compte est connecté
    v.replaceChildren();
    v.insertAdjacentHTML('beforeend', tabs(o) + profilUtilisateur() + carteJoueuse(st));
    try{ CARTE.ajuster(v); const cw = v.querySelector('.cw'); if(cw) CARTE.brancher(cw); }catch(e){ console.error('LM carte', e); }
    AVATAR_VOYAGE.compte(v);
    if(succes) v.appendChild(succes);
    compte.forEach(e => v.appendChild(e));
    if(suppr) v.appendChild(suppr);
  } else { v.innerHTML = tabs(o) + (o === 'indices' ? pageIndices() : pageCollection()); }
}

/* ——— l'onglet Indices : le mystère en cours, puis les mystères résolus par sourate ——— */
function pageIndices(){
  const u = uniteEnCours();
  /* Myriam, 26/11 : plus de titre (l'onglet le dit) ; « Unité N » sur la même ligne que l'instruction */
  const tete = instr => '<div class="lm-page lm7-indices"><section class="lm7-sect" aria-label="Mystère de l’unité '+UNITS[u].no+'"><div class="lm-titre lm7-ligne-instr"><span class="lmy-compte">Unité '+UNITS[u].no+'</span><p class="lm-instr">'+instr+'</p></div>';
  if(!RECIT[u]) return tete('') + venirHTML(u) + '<button class="lm-sec" data-lm="aller:home">Continuer mon unité</button></section>' + resolus() + '</div>';
  const r = rec(u), p = poses(u), n = cnt(r), np = cnt(p), tout = np === NB;
  const dispo = r.some((x, k) => x && !p[k]);
  const instr = sel !== null ? 'Touche sa place.' : dispo ? 'Glisse une pièce à sa place.' : (n < NB ? 'D’autres pièces arrivent.' : '');
  /* v22 : le casier des pièces AU-DESSUS du plateau : on glisse une pièce sans faire défiler la page */
  let h = tete(instr)+casier(u)+plateau(u);
  /* v25 : la dernière pièce posée, le livre arrive avec son propre LIRE L'HISTOIRE : celui du plateau attend, invisible mais à sa place (Myriam, 02/12) */
  if(tout) h += '<button class="cta lm-cta'+(pzFin === u && RECIT[u] && !P.collectees[u] ? ' lmz-attend' : '')+'" data-lm="film">LIRE L’HISTOIRE</button>';
  if(n < NB) h += '<button class="lm-sec" data-lm="aller:home">Continuer mon unité</button>';
  return h + '</section>' + resolus() + '</div>';
}
function resolus(){
  const us = []; for(let u=0; u<UNITS.length; u++) if(P.collectees[u] && RECIT[u]) us.push(u);
  let h = '<section class="lm7-sect" aria-labelledby="lm7H2"><h2 class="lm7-h2" id="lm7H2">Mystères résolus</h2>';
  if(!us.length) return '';      // rien de résolu : pas de section vide sous le plateau
  const groupes = [];
  us.forEach(u => {
    const s = (typeof SOURATES !== 'undefined' ? SOURATES : []).find(x => (x.units || []).some(y => y.no === UNITS[u].no)) || {nom:'Al-Fātiḥa', ar:'الفاتحة'};
    let g = groupes.find(x => x.s === s); if(!g){ g = {s, us:[]}; groupes.push(g); } g.us.push(u);
  });
  groupes.forEach(g => {
    h += '<h3 class="lm7-sourate"><span class="lm7-sar" lang="ar" dir="rtl">'+esc(g.s.ar)+'</span><span>'+esc(g.s.nom)+'</span></h3><ul class="lm7-lignes">'+
      g.us.map(u => '<li><button class="lm7-ligne" data-lm="zoom:'+u+'" aria-label="Unité '+UNITS[u].no+' : voir le puzzle"><span class="lm7-no">'+UNITS[u].no+'</span>'+carres(u)+'</button></li>').join('')+'</ul>';
  });
  return h + '</section>';
}
/* ——— l'onglet Collection : uniquement les images ; un toucher ouvre l'histoire ——— */
function nasActif(){ return !!(window.__alaqNas && window.__alaqNas.actif()); }
function livresNas(){
  const nas = window.__alaqNas;
  if(!nas || !nas.disponible()) return '';
  // Le chapitre s’ouvre sur le paysage du premier plan. La couverture du
  // mystère reste celle du puzzle, dévoilée après les neuf disques.
  const recit = RECIT[COUV_NAS];
  const paysage = recit?.slides?.[0]?.img ? imagesDe(COUV_NAS)+recit.slides[0].img+'.webp' : IMG_VENIR();
  const page = '<button type="button" class="lm7-tuile lmz-tuile" data-lm="nas" aria-label="Ouvrir la sourate An-Nās">'+
    '<span class="lmz-livre"><span class="lmz-couv"><img class="lmz-couv-img" src="'+esc(paysage)+'" alt="">'+
    titreLivre('An-Nās', 'sombre')+'</span></span></button>';
  if(!nas.histoireDisponible()) return page;
  const titreOmar = recit?.titre || 'L’âne du père d’Omar';
  return page + '<button type="button" class="lm7-tuile lmz-tuile" data-lm="nas-omar" aria-label="Relire le mystère d’An-Nās, '+esc(titreOmar)+'">'+
    '<span class="lmz-livre">'+couvHTML(COUV_NAS)+'</span></button>';
}
function pageCollection(){
  const cartes = []; for(let u=0; u<UNITS.length; u++) if(P.collectees[u] && RECIT[u]) cartes.push(u);
  const venir = []; for(let u=0; u<UNITS.length; u++) if(UNITS[u].ready && !RECIT[u]) venir.push(u);
  let h = '<div class="lm-page lm7-coll">';
  /* la halte rejoint la collection dès que la sourate est finie (Myriam, 26/11), en livre comme les histoires (03/12) */
  const halte = typeof sourateFinie === 'function' && sourateFinie();
  if(!cartes.length && !P.recitBonus && !halte){
    h += '<div class="lm-vide"><span class="lm-m lm5-vm">'+masc(88, true)+'</span><p>Ton puzzle deviendra ton premier livre.</p><button class="lm-sec" data-lm="onglet:indices">Voir mes pièces</button></div>';
  }
  h += '<div class="lm7-vit lm7-vit2'+(cartes.length || P.recitBonus || halte ? '' : ' lm-venir-seul')+'">'+cartes.map(u => '<button class="lm7-tuile lmz-tuile" data-lm="film-revoir:'+u+'" aria-label="Relire l’histoire : '+esc(RECIT[u].titre)+'"><span class="lmz-livre">'+couvHTML(u)+'</span></button>').join('')+
    (halte ? '<button class="lm7-tuile lmz-tuile" data-lm="halte" aria-label="Revoir la halte : '+esc(HALTE_TITRE)+'"><span class="lmz-livre">'+couvHalteHTML()+'</span></button>' : '')+
    livresNas()+
    (P.recitBonus ? '<button class="lm7-tuile lm7-tuile-livre" data-lm="bientot" aria-label="'+esc(BONUS.titre)+'">'+LIVRE+'</button>' : '')+
    /* v26 : une histoire pas encore débloquée a aussi l'allure d'un livre, comme celles de la collection (Myriam, 02/12) */
    venir.map(u => '<div class="lm7-tuile lmz-tuile lm7-tuile-venir" role="img" aria-label="Mystère à venir, unité '+UNITS[u].no+'"><span class="lmz-livre"><span class="lmz-couv"><img class="lm7-couv" src="'+IMG_VENIR()+'" alt=""></span><span class="lm-venir-leg"><b>'+UNITS[u].no+'</b><i>À venir</i></span></span></div>').join('')+'</div>';
  return h + '</div>';
}

/* ——— la Boutique : des images ; un toucher ouvre la fenêtre d'achat ——— */
/* v9 : le contour de Diya (le filtre « dct ») est rallumé par un style en ligne : la carte d'une tenue est crème en mode sombre, où le contour est éteint par défaut */
const AVEC_CONTOUR = svg => svg.replace(/(<g class="dy-sil" filter="(url\(#[^)]+\))")/, '$1 style="filter:$2"');
/* Boutique. Les filtres sont éphémères. Les articles, leur prix et leur propriété viennent
   de la couche, comme les achats et la synchronisation avec le compte. */
const BQ=((compagnons)=>{
const amis=[{id:'diya',nom:'Diya'},...compagnons];
const modeles=DY.TENUES,decors=CARTE.BOUTIQUE_FONDS;
const bases=compagnons.map(a=>({id:'base-'+a.id,parent:a.id,theme:'classique',nom:a.nom,prix:0,base:a}));
const tenues=[CLASSIQUE,...HAB.filter(t=>!t.parent)].map(h=>({id:h.id,nom:h.nom,parent:'diya',theme:h.id,get prix(){return h.prix}})).concat(skinsAmis,bases);
const titrePersonne=id=>amis.find(a=>a.id===id).nom;
const tenue=(ami,theme)=>tenues.find(t=>t.parent===ami&&t.theme===theme);
const decor=id=>CARTE.fondDeBoutique(id);
const produit=id=>id.startsWith('fond-')?decor(id.slice(5)):tenues.find(t=>t.id===id);
const cle=t=>t.parent?t.id:'fond-'+t.id;
const titres={hajj:'Voyage',anniv:'Anniversaire d’Alaq',langue:'Langue arabe',alpha:'Alphabétisation',dixnuits:'Les dix dernières nuits',hijri:'Nouvel an hégirien'};
const nom=t=>t.parent?(titres[t.theme]||modeles.find(m=>m.id===t.theme).nom):t.nom;
const nomEntier=t=>!t.parent?t.nom:t.theme==='classique'?'Classique':(t.theme==='hajj'&&t.parent!=='diya'?'Voyage':modeles.find(m=>m.id===t.theme).nom);
const fonds={printemps:'printemps',ete:'ete',automne:'automne',hiver:'hiver',ramadan:'ramadan',dixnuits:'nuit',hajj:'aube',fitr:'printemps',adha:'ete',hijri:'nuit',achoura:'hiver',rentree:'automne',vacances:'ete',anniv:'ramadan',langue:'aube',alpha:'printemps',classique:'aube'};
const palettes={diya:['#ffebc1','#edca89'],houda:['#f0e2fc','#d8bceb'],zamaan:['#dff1fe','#b6d9eb'],saajid:['#dcf2dc','#acd7b5']};
const rubriques=[
 ['saisons','Les saisons','leaf',['printemps','ete','automne','hiver']],
 ['fetes','Temps forts','moonstar',DY.GROUPES[0].ids],
 ['annee','Au fil de l’année','calendar',DY.GROUPES[1].ids.slice(4)]
];
const chemins={
 moon:'<path d="M20.9 14.2A9.1 9.1 0 0 1 9.8 3.1a9.1 9.1 0 1 0 11.1 11.1Z"/>',
 sun:'<circle cx="12" cy="12" r="4.25"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42"/>',
 moonstar:'<path d="M21 13.7A9.1 9.1 0 0 1 10.3 3a9 9 0 1 0 10.7 10.7Z"/><path d="M17 2q.4 4 4 4-3.6.4-4 4-.5-3.6-4-4 3.5-.3 4-4Z" fill="currentColor" stroke="none"/>',
 leaf:'<path d="M3 21c4-5 8-10 15-15M7.5 16C4.8 6 14 5.7 21 2.7c.7 9-2.7 17.4-13.5 13.3Zm4.7-5v-2m-2.7 5L15 13"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 10h18m-13 5 2.5 2.5 5-5"/>',
 wear:'<path d="M9.6 6.5a2.45 2.45 0 1 1 3.8 2L12 9.6v1.5m0 0-9.2 5.65c-1.4.83-1.1 2.55.55 2.55h17.3c1.65 0 1.95-1.72.55-2.55L12 11.1Z"/>',
 landscape:'<rect x="2.35" y="3.1" width="19.3" height="17.8" rx="3"/><path d="m3 17.5 5-5.3 3.4 3.2 4.8-5.5 5.3 6M11.4 15.4 9 18"/><circle cx="8" cy="8.2" r="1.45"/>',
 bag:'<path d="M5.2 8h13.6c.7 0 1 .3 1.1 1.1l1 10.15c.13 1.2-.8 2-1.9 2H5c-1.1 0-2-.8-1.9-2l1-10.15c.1-.8.4-1.1 1.1-1.1Z"/><path d="M8.2 10V6.6a3.8 3.8 0 0 1 7.6 0V10m-7 4a3.6 3.6 0 0 0 6.4 0"/>',
 down:'<path d="m6 9 6 6 6-6"/>',left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',check:'<path d="m4 12 5 5L20 6"/>',
 sparkle:'<g stroke="none" fill="currentColor"><path d="M15 5q1 7.5 7 8-6 .95-7 8-1-7-7-8 6-1 7-8M5 1q.6 4 4 5-3.4.6-4 5-.7-4.4-4-5 3.3-.9 4-5" /></g>'
};
const icon=(name,cls='')=>'<svg class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+chemins[name]+'</svg>';

const seed=grain().replace('class="lm10-gr"','class="lm10-gr seed"');
const uni=()=>({id:'uni',nom:'Fond uni',coul:coulProfilEff()||(clair()?'#332a24':'#f2e9da')});
const clair=()=>D.documentElement.classList.contains('clair');
function fondActuel(){return decor(fondProfilEff())||uni()}
function paysage(f){return f.id==='uni'?'<span class="scenery" style="background:'+f.coul+'"></span>':'<img alt="" class="scenery" draggable="false" src="'+IMG_CARTE+'fond-'+f.id+'.webp">'}
function dessin(t,classe=''){
 const im=t.parent==='diya'?diya(t.id,138,false):portraitAmi(t.base||t,138);
 return '<span class="bq-masc '+classe+'">'+im+'</span>';
}
const courant=()=>ami()?(skinPorte(ami())||tenue(ami().id,'classique')):(produit(P.habillage)||produit("classique"));
function initial(){return {rayon:'wear',ami:ami()?.id||'diya',ferme:new Set()}}
let s=initial();
function ouvrirRayon(){s=initial()}
const possede=t=>t.parent?(!t.prix||P.possedes.includes(t.id)):aFond(t.id);
const equipe=t=>t.parent?courant()?.id===t.id:fondProfilEff()===t.id;
function store(largeur){
 const n=Math.max(9,Math.round(largeur/80)*2+1), w=n*40;
 let html='<svg viewBox="0 0 '+w+' 38" preserveAspectRatio="none"><defs><linearGradient id="ambre" x2="0" y2="1"><stop stop-color="#f8c667"/><stop offset=".73" stop-color="#eca639"/><stop offset=".74" stop-color="#d88919"/><stop offset="1" stop-color="#eaa136"/></linearGradient><linearGradient id="lin" x2="0" y2="1"><stop stop-color="#fff5dc"/><stop offset=".73" stop-color="#ffe7b0"/><stop offset=".74" stop-color="#f7d48e"/><stop offset="1" stop-color="#ffebb2"/></linearGradient></defs>';
 for(let i=0;i<n;i++){
 let a=i*40,k=(n/2-i)*1.5,top=a+k;
 html+='<path d="M'+a+' 0h40v19h-40Z" fill="#ffefc8"/><path d="M'+top+' 0h38.65L'+(a+40.18)+' 21C'+(a+39)+' 42 '+(a+1)+' 42 '+(a-.18)+' 21Z" fill="url(#'+(i%2?'lin':'ambre')+')"/>';
 }
 return html+'</svg>';
}
const nomsRayons=[['wear','Tenues'],['landscape','Décors'],['bag','À moi']];
function etat(t){
 if(!possede(t))return '';
 if(equipe(t))return t.parent?'Portée':'Profil';
 return t.prix?'À moi':t.parent?'Offerte':'Offert';
}
function carte(t,large=false,avecNom=false){
 const garcon=t.parent==='zamaan'||t.parent==='saajid';
 const fondTemoin=garcon&&fonds[t.theme]==='printemps'?(t.theme==='printemps'?'ete':'aube'):fonds[t.theme];
 const fond=t.parent?decor(fondTemoin):t;
 const nomCourt=avecNom?titrePersonne(t.parent)+' · '+nom(t):nom(t);
 const statut=etat(t), actif=equipe(t);
 return '<button data-lm="produit:'+cle(t)+'" class="product'+(actif?' isOn':'')+(!t.parent?' decor':'')+(large||avecNom?' long':'')+'" aria-label="'+(t.parent?titrePersonne(t.parent)+' · ':'')+nomEntier(t)+', '+(statut||t.prix+' graines')+'">'+
 '<span class="visual'+(t.parent?' attire':'')+(['nuit','ramadan'].includes(fond.id)?' night':'')+'">'+paysage(fond)+(t.parent?dessin(t,'personage'):'')+'</span>'+
 '<span class="label"><span class="caption">'+nomCourt+'</span>'+(statut?'<span class="state">'+(actif?icon('check'):'')+statut+'</span>':'<span class="cost">'+seed+t.prix+'</span>')+'</span></button>';
}
function groupe(id,nomG,logo,items,large=false,avecNom=false){
 const replie=s.ferme.has(id);
 return '<section class="collection"><h2><button class="heading" data-lm="bq-plier:'+id+'" aria-controls="liste-'+id+'" aria-expanded="'+!replie+'">'+icon(logo,'ornament')+nomG+'<span class="rule"></span>'+icon('down','fold')+'</button></h2><div class="grid" id="liste-'+id+'"'+(replie?' hidden':'')+'>'+items.map(x=>carte(x,large,avecNom)).join('')+'</div></section>';
}
function voirProfil(){
 const actuel=courant(), profil=fondActuel();
 return '<section class="applied"><button data-lm="produit:'+actuel.id+'" class="me" aria-label="Voir ma tenue actuelle"><span class="medal">'+paysage(profil)+dessin(actuel,'personage')+'</span><span><b>Sur mon profil</b><strong>'+titrePersonne(actuel.parent)+' · '+nom(actuel)+'</strong><span>Décor · '+profil.nom+'</span></span>'+icon('right','fold')+'</button><button class="me" data-lm="bq-onglet:landscape"><span class="stamp">'+paysage(profil)+'</span><span><b>Mon décor</b><strong>'+profil.nom+'</strong></span>'+icon('right','fold')+'</button></section>';
}
function inventaire(){
 const tous=tenues.filter(possede), achetes=tous.filter(t=>t.prix);
 return voirProfil()+(achetes.length?groupe('miens','Mes tenues','wear',achetes,true,true):'')+
 groupe('mesFonds','Mes décors','landscape',decors.filter(possede),true)+
 groupe('bases','Les classiques','sparkle',tous.filter(t=>!t.prix),true,true);
}
function portraits(id,action){
 return amis.map(a=>'<button class="person" data-lm="'+action+':'+a.id+'" aria-pressed="'+(id===a.id)+'"><span class="portrait" style="--pastel:'+palettes[a.id][0]+';--bord:'+palettes[a.id][1]+'">'+dessin(tenue(a.id,'classique'))+'</span>'+a.nom+'</button>').join('');
}
function page(){
 const rubans=store(Math.min(964,$('#view-prog')?.clientWidth||innerWidth));
 const nav=nomsRayons.map(([r,n])=>'<button data-lm="bq-onglet:'+r+'" aria-pressed="'+(s.rayon===r)+'">'+icon(r)+n+'</button>').join('');
 const cast=s.rayon!=='wear'?'':portraits(s.ami,'bq-ami');
 const contenu=s.rayon==='wear'?rubriques.map(([id,n,logo,choix],i)=>groupe(id,n,logo,choix.map(x=>tenue(s.ami,x)),i!==0)).join(''):s.rayon==='landscape'?groupe('tousFonds','Les décors','landscape',decors,true):inventaire();
 const etoiles='<span class="star" aria-hidden="true">'+icon('sparkle')+'</span>';
 return '<div class="bq bq-page"><div class="canopy" aria-hidden="true">'+rubans+'</div><header class="mast"><div class="bq-tools"><button class="round" data-lm="retour" aria-label="Retour à '+esc(LBL[P.depuis]||'Profil')+'">'+icon('left')+'</button><button class="round" data-lm="bq-theme" aria-label="Passer en mode '+(clair()?'sombre':'clair')+'">'+icon(clair()?'moon':'sun')+'</button></div><h1>'+etoiles+'Boutique'+etoiles+'</h1><div id="bq-balance" role="status" aria-label="'+P.graines+' graines">'+seed+P.graines+'</div></header>'+
 '<div class="bq-top"><nav id="bq-nav" aria-label="Boutique">'+nav+'</nav><div id="bq-cast" role="group" aria-label="Voir les tenues par personnage">'+cast+'</div></div><div id="bq-goods">'+contenu+'</div></div>';
}
function position(){
 const v=$('#view-prog .bq-page');if(!v)return;
 const barre=$('.topbar')?.getBoundingClientRect();
 const haut=barre?Math.max(0,barre.bottom):0;
 const facteur=v.getBoundingClientRect().width/v.offsetWidth||1;
 v.style.setProperty('--bq-haut',(haut/facteur)+'px');
 v.style.setProperty('--sticky',(haut/facteur+v.querySelector('.bq-top').offsetHeight)+'px');
}
function rubrique(a,x){
 if(a==='bq-comparer'||a==='bq-masque'){
  if(!pop||pop.type!=='produit'||achatEnCours)return;
  const t=produit(pop.id);
  if(a==='bq-comparer'&&t?.parent){
   const i=amis.findIndex(m=>m.id===t.parent);
   pop.id=tenue(amis[(i+(x==='left'?-1:1)+amis.length)%amis.length].id,t.theme).id;
   erreurAchat='';
  }else if(a==='bq-masque')pop.seul=!pop.seul;
  rendrePopup();
  voile().querySelector('[data-lm="'+a+(x?':'+x:'')+'"]')?.focus({preventScroll:true});
  return;
 }
 if(P.page!=='boutique')return;
 if(a==='bq-plier'){
  const replie=!s.ferme.has(x);
  if(replie)s.ferme.add(x);else s.ferme.delete(x);
  const titre=$('.bq [data-lm="bq-plier:'+x+'"]');
  titre.setAttribute('aria-expanded',String(!replie));
  $('#liste-'+x).hidden=replie;
  if(!replie&&titre.getBoundingClientRect().top>innerHeight*.45)titre.parentElement.parentElement.scrollIntoView({block:'start'});
  return;
 }
 if(a==='bq-onglet')s.rayon=x;
 if(a==='bq-ami')s.ami=x;
 if(a==='bq-theme')setThemeClair(!clair());
 rerendre();
 if(a==='bq-onglet')window.scrollTo(0,0);
}
function fiche(q){
 const t=produit(q.id);if(!t)return null;
 const vet=!!t.parent,acquis=possede(t),porte=equipe(t);
 const arriere=vet?fondActuel():t;
 const prix=t.prix;
 let action='';
 if(!acquis){
  action=P.graines<prix?'<p class="lm7-pop-manque">Il te manque '+(prix-P.graines)+' graines.</p><button class="cta lm7-pop-cta lm7-achat" disabled>ACHETER '+bouton(prix)+'</button>':boutonAchat(q.id,prix);
 }else if(vet){
  action='<button class="cta lm7-pop-cta'+(porte?' lm7-fait':'')+'" '+(porte?'disabled':'data-lm="'+(t.base?'personnage:'+t.parent:'equiper:'+t.id)+'"')+'>'+(porte?'✓ ÉQUIPÉE':'ÉQUIPER')+'</button>';
 }else{
  action='<button class="cta lm7-pop-cta'+(porte?' lm7-fait':'')+'" data-lm="fond-pour-profil:'+t.id+'"'+(porte?' disabled':'')+'>'+(porte?'✓ SUR MON PROFIL':'POUR MON PROFIL')+'</button>';
 }
 const fleche=(dir,txt)=>'<button class="round '+dir+'" data-lm="bq-comparer:'+dir+'" aria-label="'+txt+'"'+(achatEnCours?' disabled':'')+'>'+icon(dir)+'</button>';
 const controls=vet?fleche('left','Personnage précédent')+fleche('right','Personnage suivant'):'<button data-lm="bq-masque" class="mask">'+(q.seul?'Avec mon personnage':'Voir le décor seul')+'</button>';
 const copy=vet?'Sur ton décor · '+arriere.nom:(acquis?'Derrière ton personnage sur ton profil.':t.note);
 const label=vet?'Tenue de '+titrePersonne(t.parent):'Décor';
 const titre=nomEntier(t);
 return {label:label+' · '+titre,boutique:true,html:'<div class="bq"><div class="scene">'+paysage(arriere)+(vet||!q.seul?dessin(vet?t:courant(),'personage'):'')+controls+'</div>'+
 '<div class="info"><p class="eyebrow">'+label+'</p><h2 class="lm7-pop-t">'+esc(titre)+'</h2><p class="note">'+esc(copy)+'</p>'+action+'</div></div>'};
}
 function grilleProfil(titre,articles,carteProfil){
  return articles.length?'<section><h3>'+titre+'</h3><div class="lm7-vit disque-grille">'+articles.map(carteProfil).join('')+'</div></section>':'';
 }
function fondsProfil(){
 const courant=fondProfilEff();
 function vignette(f){
  const actif=courant===f.id, verrou=f.id!=='uni' && !aFond(f.id);
  const action=verrou?'produit:fond-':'fond-choisir-profil:';
  return '<button class="disque-case disque-fond'+(verrou?' sombre':'')+'" data-lm="'+action+f.id+'" aria-label="'+
   esc(f.nom)+(verrou?', à débloquer':'')+'"'+(verrou?'':' aria-pressed="'+actif+'"')+'>'+paysage(f)+
   (actif?'<i aria-hidden="true">✓</i>':'')+'</button>';
 }
 const disponibles=[{id:'uni',nom:'Fond uni',coul:coulProfilEff()||(clair()?'#2a1a0c':'#f2e9da')},...decors.filter(f=>aFond(f.id))];
 return '<div class="disque-tenues disque-fonds"><div class="disque-liste"><div class="bq">'+
  grilleProfil('Mes arrière-plans',disponibles,vignette)+grilleProfil('À débloquer',decors.filter(f=>!aFond(f.id)),vignette)+
  '</div>'+blocCouleurs('profil')+'</div></div>';
}
function vestiaire(choix){
 const id=amis.find(a=>a.id===choix)?.id || ami()?.id || 'diya';
 const actuel=courant()?.id;
 const liste=tenues.filter(t=>t.parent===id);
 const libres=liste.filter(possede).sort((a,b)=>a.prix-b.prix);
 const reste=liste.filter(t=>!possede(t));
 function carteProfil(t){
  const porte=t.id===actuel, verrou=!possede(t);
  const action=verrou?'produit:'+t.id:t.base?'personnage:'+t.parent:'equiper-ferme:'+t.id;
  const titre=esc(t.theme==='classique'?'Classique':nom(t));
  const etat=porte?', équipée':verrou?', à débloquer':'';
  return '<button class="disque-case'+(verrou?' sombre':'')+'" data-lm="'+action+'" aria-label="'+titre+etat+'"'+
   (verrou?'':' aria-pressed="'+porte+'"')+'>'+dessin(t)+
   (porte?'<i aria-hidden="true">✓</i>':'')+'</button>';
 }
 return '<div class="bq disque-tenues"><div class="disque-amis" role="group" aria-label="Choisir un personnage">'+portraits(id,'avatar-ami')+
  '</div><div class="disque-liste">'+grilleProfil('Mes tenues',libres,carteProfil)+grilleProfil('À débloquer',reste,carteProfil)+'</div></div>';
}
window.addEventListener('resize',position);
return {vestiaire,fondsProfil,ouvrirRayon,page,position,rubrique,fiche};
})(amis);

function rendrePage(){
  const v = $('#view-prog'); if(!v) return;
  v.innerHTML = BQ.page(); BQ.position();
}

/* ——— les fenêtres (feuille qui monte du bas) : un produit, la mascotte, un champ à modifier, les neuf indices en 3 × 3 ——— */
let pop = null;     // {type, id, opener}
let erreurAchat = '', achatEnCours = false;      /* v17 : l'achat se fait chez le serveur ; ni l'un ni l'autre ne se garde */
const compteOk = () => { try{ return !!(CLOUD && CLOUD.user && CLOUD.user.id && SB && typeof SB.rpc === 'function'); }catch(e){ return false; } };       /* une session vivante ET un client qui sait appeler le serveur (le mode vitrine n'en a pas) */
function voile(){
  let e = D.getElementById('lmPopup');
  if(!e){ e = D.createElement('div'); e.id = 'lmPopup'; e.className = 'lm7-voile'; D.body.appendChild(e); }
  return e;
}
function bouton(prix){ return grain()+'<b>'+prix+'</b>'; }
/* le bouton ACHETER, quand les graines suffisent : sans compte, ME CONNECTER à la place ; hors ligne, la phrase d'échec ; pendant l'achat, le bouton éteint */
function boutonAchat(id, prix){
  const b = (dis) => '<button class="cta lm7-pop-cta lm7-achat"'+(dis ? ' disabled' : ' data-lm="acheter:'+id+'"')+'>ACHETER '+bouton(prix)+'</button>';
  if(!compteOk()) return '<button class="cta lm7-pop-cta" data-lm="se-connecter">ME CONNECTER</button>';       /* sans compte : UN bouton vif qui ouvre la connexion — ni phrase, ni bouton mort */
  /* chaque phrase d'avertissement est insécable : à deux lignes, la coupe tombe ENTRE les phrases, jamais un mot seul (grands caractères, 360 et 390) */
  const dit = erreurAchat.split('. ').map((x, i, t) => i < t.length - 1 ? x + '.' : x).map(x => '<span class="lm-nb">'+esc(x)+'</span>').join(' ');
  return (erreurAchat ? '<p class="lm7-pop-manque" role="alert">'+dit+'</p>' : '')+b(achatEnCours);
}
function casesFond(cible){
  const cur = cible === 'carte' ? fondCarteEff() : fondProfilEff();
  const uni = '<button class="lm7-t lm12-c lm12-uni'+(cur === 'uni' ? ' eq' : '')+'" data-lm="fond-choisir-'+cible+':uni" aria-pressed="'+(cur === 'uni')+'" aria-label="Uni : crème en mode sombre, marron foncé en mode clair"><span class="lm12-fimg lm12-unie"'+((cible === 'carte' ? coulCarteEff() : coulProfilEff()) ? ' style="background:'+(cible === 'carte' ? coulCarteEff() : coulProfilEff())+'"' : '')+'></span><span class="lm12-cap">Uni</span></button>';
  return uni + CARTE.BOUTIQUE_FONDS.map(f => aFond(f.id)
    ? '<button class="lm7-t lm12-c'+(cur === f.id ? ' eq' : '')+'" data-lm="fond-choisir-'+cible+':'+f.id+'" aria-pressed="'+(cur === f.id)+'" aria-label="'+esc(f.nom)+(cur === f.id ? ', choisi' : '')+'"><span class="lm12-fimg"><img src="'+IMG_CARTE+'fond-'+f.id+'.webp" alt=""></span></button>'
    : '<button class="lm7-t sombre lm12-c" data-lm="produit:fond-'+f.id+'" aria-label="'+esc(f.nom)+', pas encore acheté : voir"><span class="lm12-fimg"><img src="'+IMG_CARTE+'fond-'+f.id+'.webp" alt=""></span></button>').join('');
}
function blocCouleurs(cible){
  const cur = (cible === 'carte' ? coulCarteEff() : coulProfilEff()).toLowerCase(), actif = (cible === 'carte' ? fondCarteEff() : fondProfilEff()) === 'uni';
  const sw = c => { const on = actif && cur === c[2].toLowerCase(); return '<button class="lm12-sw'+(on ? ' on' : '')+'" style="background:'+c[2]+'" data-lm="couleur-'+cible+':'+c[2]+'" aria-pressed="'+on+'" aria-label="'+esc(c[1])+'"></button>'; };
  const def = '<button class="lm12-sw lm12-sw-def'+(actif && !cur ? ' on' : '')+'" data-lm="couleur-'+cible+':defaut" aria-pressed="'+(actif && !cur)+'" aria-label="Par défaut : crème en mode sombre, marron foncé en mode clair"></button>';
  const perso = !!cur && !CARTE.COULEURS.some(c => c[2].toLowerCase() === cur);
  const autre = '<label class="lm12-sw lm12-sw-autre'+(actif && perso ? ' on' : '')+'" aria-label="Une autre couleur"><input type="color" data-cible="'+cible+'" value="'+(cur || '#f2e9da')+'" aria-label="Choisir une autre couleur"></label>';
  return '<h3 class="lm12-st">Couleur de l’uni</h3><div class="lm12-sws">'+def+CARTE.COULEURS.map(sw).join('')+autre+'</div>';
}
function contenuPopup(q){
  if(q.type==='produit' && P.page==='boutique'){
    const fiche=BQ.fiche(q); if(fiche)return fiche;
  }
  if(q.type === 'produit' && /^fond-/.test(q.id)){
    const f = CARTE.fondDeBoutique(q.id.slice(5)); if(!f) return {label:'', html:''};
    const poss = aFond(f.id), sp = fondProfilEff() === f.id;
    const manque = P.graines < f.prix;
    const act = poss
      ? '<button class="cta lm7-pop-cta'+(sp ? ' lm7-fait' : '')+'" data-lm="fond-pour-profil:'+f.id+'"'+(sp ? ' disabled' : '')+'>'+(sp ? '✓ SUR MON PROFIL' : 'POUR MON PROFIL')+'</button>'
      : manque ? '<p class="lm7-pop-manque">Il te manque '+(f.prix - P.graines)+' graines.</p><button class="cta lm7-pop-cta lm7-achat" disabled>ACHETER '+bouton(f.prix)+'</button>'
      : boutonAchat('fond-'+f.id, f.prix);
    return {label:f.nom, html:'<span class="lm12-pop-fond"><img src="'+IMG_CARTE+'fond-'+f.id+'.webp" alt=""></span><h2 class="lm7-pop-t">'+esc(f.nom)+'</h2>'+(f.quand ? '<p class="lm7-pop-q">'+esc(f.quand)+'</p>' : '')+'<p class="lm7-pop-d">'+esc(f.note || '')+'</p>'+act};
  }
  if(q.type === 'fondcarte') return {label:'Arrière-plan de ma carte', html:'<h2 class="lm7-pop-t">Arrière-plan de ma carte</h2><div class="lm7-vit lm7-vit3 lm7-vit-p">'+casesFond('carte')+'</div>'+blocCouleurs('carte')+'<div class="lm7-pied"><button class="lm-sec lm7-pop-cta" data-lm="boutique-popup">Boutique</button></div>'};
  if(q.type === 'produit'){
    const recit = q.id === 'recit', hb = recit ? null : tenueDe(q.id);
    if(!recit && !hb) return {label:'', html:''};
    const poss = recit ? P.recitBonus : (q.id === 'classique' || P.possedes.indexOf(q.id) >= 0), eq = !recit && surMoi(q.id), prix = recit ? BONUS.prix : hb.prix;
    const nom = recit ? BONUS.titre : hb.nom, desc = recit ? 'Le récit d’' + BONUS.qui + '.' : (hb.note || ''), quand = recit ? '' : periode(hb);
    const image = recit ? '<span class="lm7-pop-livre">'+LIVRE+'</span>' : '<span class="lm-m lm7-pop-img">'+(hb.parent ? portraitAmi(hb,150) : diya(q.id, 150, true))+'</span>';
    let act;
    if(recit) act = poss ? '<p class="lm7-pop-ok">Dans tes livres</p><button class="cta lm7-pop-cta" data-lm="onglet-collection">VOIR MES LIVRES</button>'
      : P.graines < prix ? '<p class="lm7-pop-manque">Il te manque '+(prix - P.graines)+' graines.</p><button class="cta lm7-pop-cta lm7-achat" disabled>ACHETER '+bouton(prix)+'</button>'
      : boutonAchat('recit', prix);
    else if(eq) act = '<button class="cta lm7-pop-cta lm7-fait" disabled>✓ ÉQUIPÉE</button>';
    else if(poss) act = '<button class="cta lm7-pop-cta" data-lm="equiper:'+q.id+'">ÉQUIPER</button>';
    else if(P.graines < prix) act = '<p class="lm7-pop-manque">Il te manque '+(prix - P.graines)+' graines.</p><button class="cta lm7-pop-cta lm7-achat" disabled>ACHETER '+bouton(prix)+'</button>';
    else act = boutonAchat(q.id, prix);
    return {label:nom, html: image+'<h2 class="lm7-pop-t">'+esc(nom)+'</h2>'+(quand ? '<p class="lm7-pop-q">'+esc(quand)+'</p>' : '')+'<p class="lm7-pop-d">'+esc(desc)+'</p>'+act};
  }
  if(q.type === 'avatar'){
    const onglet = ['fond','humeurs'].includes(q.onglet) ? q.onglet : 'tenue';
    const ong = '<div class="lm12-ong" role="tablist" aria-label="Personnaliser mon avatar">'+[['tenue','Personnage'],['humeurs','Humeurs'],['fond','Décors']].map(([k, l]) => '<button role="tab" tabindex="'+(onglet===k?0:-1)+'" aria-selected="'+(onglet === k)+'" class="'+(onglet === k ? 'on' : '')+'" data-lm="avatar-onglet:'+k+'">'+l+'</button>').join('')+'</div>';
    let corps;
    if(onglet === 'tenue') corps = BQ.vestiaire(q.perso);
    else if(onglet === 'humeurs') corps = AVATAR_VOYAGE.contenu();
    else corps = BQ.fondsProfil();
    return {label:'Mon avatar', html:'<h2 class="lm7-pop-t">Mon avatar</h2>'+ong+corps+'<div class="lm7-pied"><button class="lm-sec lm7-pop-cta" data-lm="boutique-popup">Boutique</button></div>'};
  }
  if(q.type === 'modifier'){
    const prenom = q.id === 'prenom', lib = prenom ? 'Surnom' : 'Mail', val = prenom ? (S.prenom || '') : P.mail;
    return {label:'Modifier ' + lib.toLowerCase(), html:'<h2 class="lm7-pop-t">'+lib+'</h2><label class="lm-sr" for="lmChamp">'+lib+'</label><input class="lm7-input" id="lmChamp" type="'+(prenom ? 'text' : 'email')+'" value="'+esc(val)+'" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="'+(prenom ? 16 : 80)+'" data-champ="'+q.id+'"><p class="lm7-erreur" id="lmErreur" role="alert"></p><button class="cta lm7-pop-cta" data-lm="enregistrer:'+q.id+'">ENREGISTRER</button>'};
  }
  if(q.type === 'zoom'){
    const u = +q.id;
    return {label:'Unité ' + UNITS[u].no + ' : le puzzle', html:'<h2 class="lm7-pop-t">Unité '+UNITS[u].no+'</h2><div class="lmz-pop-couv">'+puzzleFini(u)+'</div>'+(RECIT[u] ? '<button class="cta lm7-pop-cta" data-lm="film-revoir:'+u+'">LIRE L’HISTOIRE</button>' : '')};
  }
  if(q.type === 'partage') return {label:'Partager ma carte', html:'<h2 class="lm7-pop-t">Partager ma carte</h2><img class="lm9-apercu" id="lm9Img" alt="Aperçu de l’image qui serait partagée"><p class="lm9-txt" id="lm9Txt">'+esc(derniereCarte ? CARTE.texte(derniereCarte) : '')+'</p><div class="lm9-actions"><button class="cta lm7-pop-cta" data-lm="partage-envoi">Envoyer…</button><a class="lm-sec lm9-creme" id="lm9Dl" download="carte-alaq.png" href="#">Enregistrer l’image</a><button class="lm-sec lm9-creme" data-lm="partage-copie">Copier le texte</button></div><p class="lm9-msg" id="lm9Msg" role="status" aria-live="polite"></p>'};
  if(q.type === 'bientot') return {label:BONUS.titre, html:'<span class="lm7-pop-livre">'+LIVRE+'</span><h2 class="lm7-pop-t">'+esc(BONUS.titre)+'</h2><p class="lm7-pop-d">'+esc(BONUS.qui)+' · bientôt dans l’app.</p>'};
  return {label:'', html:''};
}
function rendrePopup(){
  if(!pop) return; const e = voile(), c = contenuPopup(pop); e.classList.toggle('haut', pop.type === 'modifier'); e.classList.toggle('bq-fiche',!!c.boutique);
  e.innerHTML = '<div class="lm7-feuille" role="dialog" aria-modal="true" aria-label="'+esc(c.label)+'"><button class="lm7-fermer" data-lm="fermer-popup" aria-label="Fermer">✕</button><div class="lm7-defile">'+c.html+'</div></div>';
  if(pop.type === 'partage') majPartage();
}
const partage = {blob:null, url:null, msg:''};
function majPartage(){
  const i = D.getElementById('lm9Img'), a = D.getElementById('lm9Dl'), m = D.getElementById('lm9Msg');
  if(i && partage.url) i.src = partage.url; if(a && partage.url) a.href = partage.url; if(m) m.textContent = partage.msg;
}
function lancerPartage(){
  partage.blob = null; partage.msg = 'Dessin de l’image…'; ouvrirPopup('partage');
  CARTE.png().then(b => { partage.blob = b; if(partage.url) URL.revokeObjectURL(partage.url); partage.url = URL.createObjectURL(b); partage.msg = ''; majPartage(); window.__lmPartage = {octets:b.size, type:b.type}; })
    .catch(e => { partage.msg = 'L’image n’a pas pu être dessinée ici (' + e.message + ') : fais une capture d’écran de la carte.'; majPartage(); window.__lmPartage = {erreur:e.message}; });
}
function envoyerCarte(){
  if(!partage.blob){ partage.msg = 'L’image n’est pas encore prête.'; return majPartage(); }
  const f = new File([partage.blob], 'carte-alaq.png', {type:'image/png'}), t = CARTE.texte(derniereCarte);
  if(navigator.canShare && navigator.canShare({files:[f]})) return navigator.share({files:[f], text:t, title:'Ma carte Alaq'}).then(() => { partage.msg = 'Envoyée.'; majPartage(); }).catch(e => { partage.msg = (e && e.name === 'AbortError') ? '' : 'Partage impossible ici : « Enregistrer l’image ».'; majPartage(); });
  if(navigator.share) return navigator.share({text:t}).then(() => { partage.msg = 'Texte envoyé (l’image ne passe pas sur cet appareil : « Enregistrer l’image »).'; majPartage(); }).catch(() => {});
  partage.msg = 'La feuille de partage du téléphone n’existe pas sur cet ordinateur (elle existe sur iPhone, en https). Utilise « Enregistrer l’image ».'; majPartage();
}
function copierTexte(){
  (navigator.clipboard ? navigator.clipboard.writeText(CARTE.texte(derniereCarte)) : Promise.reject()).then(() => { partage.msg = 'Texte copié.'; majPartage(); }, () => { partage.msg = 'Copie impossible ici : sélectionne le texte ci-dessus.'; majPartage(); });
}
function ouvrirPopup(type, id){
  erreurAchat = '';
  pop = {type, id, opener: D.activeElement};
  rendrePopup(); const e = voile(); e.classList.add('on');
  let b = null; for(const q of (type === 'modifier' ? ['.lm7-input'] : type === 'avatar' ? ['.lm12-ong .on'] : []).concat(['.cta:not([disabled])', '.lm7-input', '.lm7-t:not(.sombre)', '.lm-sec'])){ b = e.querySelector(q); if(b) break; }      // la saisie : le champ ; sinon l'action principale d'abord, jamais la croix
  if(!b){ e.setAttribute('tabindex', '-1'); b = e; }       // rien d'actif : le focus va à la feuille elle-même (aucun anneau sur la croix)
  try{ b.focus({preventScroll:true}); }catch(x){}
}
function fermerPopup(){
  const e = D.getElementById('lmPopup'); if(e){ e.classList.remove('on'); e.innerHTML = ''; }
  const o = pop && pop.opener; pop = null;
  if(o && o !== D.body && D.contains(o)) try{ o.focus({preventScroll:true}); }catch(x){}
}
const popupOuvert = () => !!pop;
/* après un achat ou une tenue équipée : la fenêtre ET la page derrière se repeignent */
function majPopup(){ if(pop) rendrePopup(); }

/* ——— les enveloppes des vraies fonctions ——— */
const _rh = window.renderHome;
window.renderHome = function(){
  const f = (typeof _homeFocusPending !== 'undefined') ? _homeFocusPending : false;
  const r = _rh.apply(this, arguments);
  if(nasActif()){ hauteurBandeau(); return r; }
  try{
    /* juste sous le bandeau d'unité, donc AVANT l'ancre collante de la pastille « révision » : elle retombe sous nous, jamais dessus ; recomposé à chaque rendu (la mascotte suit la tenue) */
    const b = D.getElementById('unitBanner'), ex = D.getElementById('lmBandeau'), u = b && b.dataset.u != null && b.dataset.u !== '' ? +b.dataset.u : uniteCourante();
    if(ex) ex.remove();
    if(b){ const hb = bandeauApprendre(u); if(hb) b.insertAdjacentHTML('afterend', hb); integrerIndices(u); hauteurBandeau(); setTimeout(hauteurBandeau, 60); }
    if(f && typeof focusCurrentDisc === 'function') focusCurrentDisc();
  }catch(e){ console.error('LM renderHome', e); }
  return r;
};
const _sbn = window.setBanner;
window.setBanner = function(u){ if(nasActif()) return; const r = _sbn.apply(this, arguments); try{ majBandeau(+u); }catch(e){} return r; };
const _ri = window.renderIslam;
window.renderIslam = function(){
  const r = _ri.apply(this, arguments);
  try{ const g = $('#view-islam .isl-grille'); if(g) g.insertAdjacentHTML('beforebegin', bandeauIslam()); }catch(e){ console.error('LM renderIslam', e); }
  return r;
};
const _rp = window.renderProg;
window.renderProg = function(){
  AVATAR_VOYAGE.actualiser();
  if(P.page){ rendrePage(); return; }
  _rp.apply(this, arguments);
  try{ profilB(); ajusterPuzzle(); }catch(e){ console.error('LM renderProg', e); }
};
const _st = window.showTab;
window.showTab = function(name, sub){
  AVATAR_VOYAGE.actualiser();
  if(!_interne){ P.page = null; sel = null; casierHaut = 0; casierFige = null; if(name !== 'prog') P.onglet = 'carte'; }
  if(name !== 'prog' || P.page) $('.topbar .lmv-solde')?.remove();
  if(pop) fermerPopup();
  return _st.apply(this, arguments);
};

/* ——— navigation entre les pages ——— */
function ouvrir(page, depuis){
  if(page === 'boutique'){ BQ.ouvrirRayon(); synchroAchats(true); }                      // la Boutique s'ouvre sur les achats à jour
  P.depuis = depuis || 'prog';
  if(page === 'indices'){ P.vue = null; sel = null; casierHaut = 0; casierFige = null; }
  if(page === 'indices' || page === 'collection'){ P.onglet = page; P.page = null; } else P.page = page;
  _interne = true; try{ showTab('prog'); } finally { _interne = false; }
  /* les trois volets SONT le Profil : « Plus » reste allumé ; la Boutique (page à part) laisse allumé l'onglet d'où l'on vient */
  const dansLeProfil = (page === 'indices' || page === 'collection');
  if(P.depuis !== 'prog' && !dansLeProfil){ const bp = D.getElementById('bn-plus'); if(bp) bp.classList.remove('active'); const b = D.getElementById('bn-'+P.depuis); if(b) b.classList.add('active'); }
}
function retour(){ P.page = null; showTab(P.depuis || 'prog'); }
/* le plateau : la plus grande largeur (4:5) qui tient entre son haut et ce qui le suit (« Continuer mon unité »), au-dessus du menu du bas ; jamais plus large que sa colonne */
function ajusterPuzzle(){
  const p = D.querySelector('#view-prog .lmz-plateau-w'); if(!p || p.offsetParent === null) return;
  const c = p.parentElement.querySelector(':scope > .lmz-casier');
  if(c) c.style.justifyContent = c.scrollWidth > c.clientWidth + 1 ? 'flex-start' : 'center';      // centré s'il tient, sinon la rangée part du bord (le reste glisse)
  const nav = D.getElementById('botnav'), rn = nav ? nav.getBoundingClientRect() : null, bas = (rn && rn.height ? rn.top : innerHeight) + scrollY;
  let apres = 0; for(let e = p.nextElementSibling; e; e = e.nextElementSibling) apres += e.getBoundingClientRect().height + 10;
  const rp = p.getBoundingClientRect(), z = p.offsetWidth ? rp.width / p.offsetWidth : 1;           // z : le zoom des grands caractères
  const l = Math.max(200, Math.min(p.parentElement.getBoundingClientRect().width, (bas - 10 - apres - (rp.top + scrollY)) * .8));
  p.style.width = (l / z) + 'px';
}
window.addEventListener('resize', ajusterPuzzle);
/* une pièce posée (ou reposée) : la rangée garde où le doigt l'avait fait glisser, et les pièces qui suivent glissent vers la gauche boucher le trou */
function glisserCasier(sx, avant){
  const c = D.querySelector('#view-prog .lmz-casier'); if(!c) return;
  c.scrollLeft = sx;
  if(!avant.size || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  c.querySelectorAll('.lmz-piece[data-i]').forEach(b => {
    const x0 = avant.get(b.dataset.i), dx = x0 === undefined ? 0 : x0 - b.getBoundingClientRect().left; if(Math.abs(dx) < 1) return;
    b.style.transition = 'none'; b.style.translate = dx + 'px 0'; void b.offsetWidth;
    b.style.transition = 'translate .35s ease'; b.style.translate = '0px 0px';
    setTimeout(() => { b.style.transition = ''; b.style.translate = ''; }, 400);
  });
}
function rerendre(){
  const y = window.scrollY, f = !pop && D.activeElement && D.activeElement.getAttribute ? D.activeElement.getAttribute('data-lm') : null;
  const c0 = D.querySelector('#view-prog .lmz-casier'), sx = c0 ? c0.scrollLeft : 0, avant = new Map();
  if(c0) c0.querySelectorAll('.lmz-piece[data-i]').forEach(b => avant.set(b.dataset.i, b.getBoundingClientRect().left));
  window.renderProg(); window.scrollTo(0, y); glisserCasier(sx, avant);
  if(f){ const n = Array.from(D.querySelectorAll('[data-lm]')).find(x => x.getAttribute('data-lm') === f); if(n) try{ n.focus({preventScroll:true}); }catch(x){} }
}

/* ——— poser les pièces (v22) : une récompense à chaque pièce (éclat, son), le livre quand le puzzle est complet ——— */
function poser(k){
  const u = uniteEnCours(); if(!rec(u)[k] || poses(u)[k]) return;
  const c0 = D.querySelector('#view-prog .lmz-casier'); if(c0) casierHaut = Math.max(casierHaut, parseFloat(getComputedStyle(c0).height) || 0);   // hauteur CSS (sous le zoom des grands caractères)
  poses(u)[k] = true; sel = null;
  const fini = cnt(poses(u)) === NB;
  pzNeuve = {u, p:ordre(u)[k]}; pzFin = fini ? u : null;           // le temps d'UN rendu : la pièce brille, le plateau fini s'illumine
  try{ saveLocal(); }catch(e){}
  rerendre(); pzNeuve = null; pzFin = null;
  try{ window.voyageSon?.('clip'); }catch(e){}
  annonce(fini ? 'Le puzzle est complet !' : 'Pièce posée : ' + cnt(poses(u)) + ' sur 9.');
  /* complet : plus rien à glisser, le casier vide se replie (LIRE L'HISTOIRE remonte si le livre ne s'ouvre pas) */
  if(fini) setTimeout(() => { casierHaut = 0; casierFige = null; const cv = D.querySelector('#view-prog .lmz-casier-vide'); if(cv){ cv.textContent = ''; cv.classList.add('replie'); cv.style.minHeight = '0px'; } }, 1000);      // ses places invisibles (48 px) le tiendraient ouvert
  if(fini && RECIT[u] && !P.collectees[u]) setTimeout(() => { const pl = D.querySelector('#view-prog .lmz-plateau-w.complet'); if(pl && pl.offsetParent !== null && !gene()) ouvrirLivre(u); else montrerLireDuPlateau(); }, 1700);    // la voix attend un toucher (iPhone) : le livre finit sur LIRE L'HISTOIRE
}
/* toucher une place : la pièce choisie y va si c'est la sienne ; sinon elle tremble et reste choisie (ni qatra ni son d'erreur : c'est un jeu) */
function essayerPlace(p){
  if(sel === null){ const c = D.querySelector('#view-prog .lmz-casier'); if(c){ c.classList.remove('appel'); void c.offsetWidth; c.classList.add('appel'); } annonce('Choisis d’abord une pièce.'); return; }
  if(ordre(uniteEnCours())[sel] === p) return poser(sel);
  secouer(sel); rougir(p); annonce('Pas ici : regarde bien l’image.');
}
function secouer(k){ const b = D.querySelector('#view-prog .lmz-piece[data-i="'+k+'"]'); if(b){ b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); } }
/* la place refusée rougit un instant (un élément SVG n'a pas d'offsetWidth : getBoundingClientRect relance l'animation) */
function rougir(p){ const t = D.querySelector('#view-prog .lmz-cible[data-p="'+p+'"]'); if(t){ t.classList.remove('non'); t.getBoundingClientRect(); t.classList.add('non'); } }
const plateauDeLaPage = () => D.querySelector('#view-prog .lmz-plateau-w');
/* la place (0 à 8) sous un point de l'écran, -1 hors du plateau (le plateau garde le 4:5 de la couverture) */
function placeSous(pl, x, y){
  const r = pl.getBoundingClientRect(); if(x < r.left || x > r.right || y < r.top || y > r.bottom) return -1;
  return Math.min(2, Math.floor((y - r.top) / r.height * 3)) * 3 + Math.min(2, Math.floor((x - r.left) / r.width * 3));
}
/* la pièce qui glisse est à l'échelle du plateau, le centre de sa case sous le point visé */
function placerClone(c, pl, p, x, y){
  const r = pl.getBoundingClientRect(), kx = r.width / PZ_W, ky = r.height / PZ_H, b = PZ_BOITES[p], cx = (p % 3 + .5) * PZ_CW, cy = (Math.floor(p / 3) + .5) * PZ_CH;
  c.style.width = (b.w * kx) + 'px'; c.style.height = (b.h * ky) + 'px';
  c.style.left = (x - (cx - b.x) * kx) + 'px'; c.style.top = (y - (cy - b.y) * ky) + 'px';
}

/* la bande où la page se voit : sous la barre du haut, au-dessus du menu bas (sur ordinateur, le menu est à gauche : tout l'écran) */
function bandeVisible(){
  const tb = D.querySelector('.topbar'), bn = D.getElementById('botnav');
  const haut = tb && getComputedStyle(tb).display !== 'none' ? tb.getBoundingClientRect().bottom : 0;
  const rb = bn && getComputedStyle(bn).display !== 'none' ? bn.getBoundingClientRect() : null;
  return {haut, bas: rb && rb.top > innerHeight / 2 ? rb.top : innerHeight};
}
/* « La placer » : la page descend juste assez pour montrer tout le plateau (petit écran, casier sur deux rangées), jamais au-delà de la ligne « Unité N » */
function amenerAuPlateau(){
  const pl = plateauDeLaPage(), li = D.querySelector('#view-prog .lm7-ligne-instr'); if(!pl || !li) return;
  const {haut, bas} = bandeVisible(), manque = pl.getBoundingClientRect().bottom + 8 - bas;
  if(manque > 0) window.scrollBy(0, Math.max(0, Math.min(manque, li.getBoundingClientRect().top - haut - 8)));
}

/* ——— glisser une pièce à sa place (souris, doigt et stylet de la même façon) ——— */
let drag = null, apresDrag = false;
D.addEventListener('pointerdown', e => {
  const b = e.target.closest && e.target.closest('.lmz-piece'); if(!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
  drag = {u:uniteEnCours(), k:+b.dataset.i, b, x0:e.clientX, y0:e.clientY, actif:false, clone:null, t:e.pointerType, raf:0};
});
/* la pièce suit le point visé ; la place sous elle s'allume */
function suivre(pl){
  const p = ordre(drag.u)[drag.k], y = drag.py - (drag.t === 'touch' ? 46 : 0), sous = placeSous(pl, drag.px, y);      // au doigt, la pièce monte au-dessus de lui : on la voit
  placerClone(drag.clone, pl, p, drag.px, y);
  pl.querySelectorAll('.lmz-cible').forEach(t => t.classList.toggle('on', +t.dataset.p === sous));
}
/* le doigt au bas de l'écran : la page descend d'elle-même tant que le bas du plateau est caché, jamais plus (on ne fait pas défiler en glissant) */
const BORD = 64;
function defiler(){
  if(!drag || !drag.actif){ if(drag) drag.raf = 0; return; }
  const pl = plateauDeLaPage(), {bas} = bandeVisible(), dedans = drag.py - (bas - BORD);
  const manque = pl ? pl.getBoundingClientRect().bottom + 8 - bas : 0;
  if(!pl || manque <= 0 || dedans <= 0){ drag.raf = 0; return; }
  window.scrollBy(0, Math.min(manque, Math.ceil(Math.min(1, dedans / BORD) * 12)));
  suivre(pl); drag.raf = requestAnimationFrame(defiler);
}
D.addEventListener('pointermove', e => {
  if(!drag) return;
  const pl = plateauDeLaPage(); if(!pl){ drag = null; return; }
  if(!drag.actif){
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0; if(dx * dx + dy * dy < 49) return;
    const c = D.createElement('div'); c.className = 'lmz-glisse'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = pieceSVG(drag.u, ordre(drag.u)[drag.k], 'glisse');
    D.body.appendChild(c); drag.clone = c; drag.actif = true; sel = drag.k; drag.br = drag.b.getBoundingClientRect(); drag.b.classList.add('part');
  }
  drag.px = e.clientX; drag.py = e.clientY; suivre(pl);
  if(!drag.raf && drag.py > bandeVisible().bas - BORD) drag.raf = requestAnimationFrame(defiler);
  e.preventDefault();
}, {passive:false});
function finDrag(e, annule){
  if(!drag) return; const d = drag; drag = null;
  if(d.raf) cancelAnimationFrame(d.raf);
  if(!d.actif) return;
  if(d.b.isConnected) d.br = d.b.getBoundingClientRect();       // la page a pu descendre : la pièce rentre à sa place d'aujourd'hui
  apresDrag = true; setTimeout(() => { apresDrag = false; }, 60);               // le clic qui suit un vrai glisser ne doit rien faire
  const pl = plateauDeLaPage(), p = ordre(d.u)[d.k], ici = pl && !annule ? placeSous(pl, e.clientX, e.clientY - (d.t === 'touch' ? 46 : 0)) : -1;
  d.clone.classList.add('vole');
  if(ici === p){
    const r = pl.getBoundingClientRect();
    placerClone(d.clone, pl, p, r.left + (p % 3 + .5) / 3 * r.width, r.top + (Math.floor(p / 3) + .5) / 3 * r.height);
    setTimeout(() => { d.clone.remove(); poser(d.k); }, 200);
  } else {
    const s = d.clone.style; s.left = (d.br.left + d.br.width / 2) + 'px'; s.top = (d.br.top + d.br.height / 2) + 'px'; s.width = '0px'; s.height = '0px'; s.opacity = '0';
    setTimeout(() => { d.clone.remove(); }, 220); sel = null; rerendre();
    if(ici >= 0){ secouer(d.k); rougir(ici); annonce('Pas ici : regarde bien l’image.'); } else annonce('Pièce reposée.');
  }
}
D.addEventListener('pointerup', e => finDrag(e, false));
D.addEventListener('pointercancel', e => finDrag(e, true));

/* ——— l'histoire : les images du récit, sous-titrées en arabe (grand) et en français (la traduction) ——— */
const NOMS_ECRANS = {lmIndices:'Mes pièces', lmObjetNeuf:'Nouvelle pièce', lmRecompense:'Mystère résolu', lmFilm:'Histoire', lmLivre:'Ton livre'};
function ecran(id, cls){
  let e = D.getElementById(id);
  if(!e){ e = D.createElement('div'); e.id = id; e.className = cls; e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', NOMS_ECRANS[id] || ''); D.body.appendChild(e); }
  return e;
}
const montre = e => { e.classList.add('on'); const b = e.querySelector('.cta') || e.querySelector('button:not(.lm-x)') || e.querySelector('button'); if(b) try{ b.focus({preventScroll:true}); }catch(x){} };
/* l'arabe en grand (UNE taille pour toute l'histoire ; seules les phrases les plus longues rapetissent, jamais sous 20 px), le français dessous ; la case FR cache la traduction, comme dans les haltes */
function sousTitres(d){
  /* v9 : chaque mot est une case (les soudures insécables restent dans leur mot) : il s'allume quand sa voix arrive */
  let mots = String(d.ar).split(' ').filter(Boolean).map(m => '<span class="lm9-w">'+esc(m)+'</span>');
  /* v21 : quand la donnée dit où couper (« | »), chaque proposition forme un bloc qui passe à la ligne entier */
  const c = d.coupes || {};
  const coupeAr = c.ar || (d.coupes ? propositions(d.ar) : '');      // sans coupe écrite, l'arabe se coupe après la ponctuation (règle de la page relue)
  if(coupeAr){
    const tailles = coupeAr.split('|').map(x => x.split(' ').filter(Boolean).length);
    if(tailles.reduce((a, b) => a + b, 0) === mots.length){ let k = 0; mots = tailles.map(n => '<span class="lm21-bloc">'+mots.slice(k, k += n).join(' ')+'</span>'); }
  }
  const fr = c.fr ? c.fr.split('|').map(x => '<span class="lm21-bloc">'+esc(x.trim())+'</span>').join(' ') : esc(d.fr);
  return '<p class="lm7-ar" dir="rtl" lang="ar">'+mots.join(' ')+'</p>'+(P.frSous ? '<p class="lm7-fr">'+fr+'</p>' : '');
}
/* v21 : des cœurs dorés montent autour d'Abū Hurayra sur la dernière image du n° 3 (choix de Myriam, 30/11) */
const COEUR = 'M12 21.4C5.2 16.2 1 12.2 1 7.3 1 3.8 3.7 1 7.1 1c2 0 3.8 1 4.9 2.6C13.1 2 14.9 1 16.9 1 20.3 1 23 3.8 23 7.3c0 4.9-4.2 8.9-11 14.1z';
const coeursHTML = d => '<div class="lm21-coeurs'+(d.coeurs ? ' on' : '')+'" id="lmCoeurs" aria-hidden="true">'+[[24,70,0],[48,66,.5],[28,57,1],[46,55,1.6],[36,48,2.1],[22,62,2.7],[50,74,1.9],[38,72,.9]].map(h => '<svg viewBox="0 0 24 22" style="left:'+h[0]+'%;top:'+h[1]+'%;animation-delay:'+h[2]+'s"><path d="'+COEUR+'"/></svg>').join('')+'</div>';
const propositions = t => { const out = []; let c = []; String(t).split(' ').filter(Boolean).forEach(w => { c.push(w); if(/[،:.؟]$/.test(w) && c.length > 2){ out.push(c.join(' ')); c = []; } }); if(c.length) out.push(c.join(' ')); return out.join('|'); };
/* la zone des sous-titres a une hauteur FIXE (l'image ne saute pas d'une diapo à l'autre) : si le texte est plus long, l'arabe et le français rapetissent par pas, jamais sous 20 et 14,5 px */
function ajusterSous(){
  const s = $('#lmLegende'); if(!s) return;
  const ar = s.querySelector('.lm7-ar'), fr = s.querySelector('.lm7-fr'); if(!ar) return;
  ar.style.fontSize = ''; if(fr) fr.style.fontSize = '';
  let a = parseFloat(getComputedStyle(ar).fontSize), f = fr ? parseFloat(getComputedStyle(fr).fontSize) : 0, n = 0;
  const amin = Math.max(14, Math.round(a * 0.7));      // v8 : le plancher suit la taille choisie (la v7 : 32 → 20)
  while(s.scrollHeight > s.clientHeight + 1 && n++ < 20){
    if(a <= amin && (!fr || f <= 14.5)) break;
    a = Math.max(amin, a - 1); ar.style.fontSize = a + 'px'; if(fr){ f = Math.max(14.5, f - 0.5); fr.style.fontSize = f + 'px'; }
  }
  /* v21 : un bloc plus long qu'une ligne redevient du texte courant */
  s.querySelectorAll('.lm21-bloc').forEach(x => { x.style.display = ''; if(x.offsetHeight > 1.5 * parseFloat(getComputedStyle(x.parentElement).lineHeight)) x.style.display = 'inline'; });
}
const sousTitresMaj = d => { const l = $('#lmLegende'); if(!l) return; l.innerHTML = sousTitres(d); ajusterSous(); boucleMots(); };
/* v9 : les mots de l'arabe s'allument au fil de la lecture. Ici l'horloge est celle de la diapo (la voix de Myriam n'est pas encore enregistrée : avec elle, ce sera l'horloge de l'audio, comme dans la halte) ; chaque mot pèse ses lettres */
let raf = 0;
function boucleMots(){
  cancelAnimationFrame(raf);
  const e = D.getElementById('lmFilm'); if(!e || !e.classList.contains('on') || !RECIT[filmU]) return;
  const ws = e.querySelectorAll('.lm9-w');
  if(ws.length){
    const d = RECIT[filmU].slides[shot], total = DUREE_DIAPO(d), reste = playing ? Math.max(0, restant - (Date.now() - debut)) : restant;
    const p = Math.min(1, Math.max(0, (1 - reste / total) / 0.8));        // la lecture occupe les 80 % premiers du temps de la diapo
    const t = d.voix ? heureDiapo(d, reste, total) : 0;
    mascAnimer(d, t);
    let tot = 0; ws.forEach(w => { tot += w.textContent.length + 1; });
    let cum = 0;
    ws.forEach((w, i) => {
      const deb = cum / tot; cum += w.textContent.length + 1; const fin = cum / tot;
      const h = d.voix && d.voix.mots[i];
      const lu = h ? t >= h[1] : p >= fin, ici = h ? (!lu && t >= h[0] && t > 0) : (!lu && p >= deb && p > 0);
      if(w.classList.contains('lu') !== lu) w.classList.toggle('lu', lu);
      if(w.classList.contains('ici') !== ici) w.classList.toggle('ici', ici);
    });
  }
  raf = requestAnimationFrame(boucleMots);
}
const TAILLES_AR = [18, 22, 26, 32];
/* v8 : la taille de l'arabe et la place des sous-titres se lisent sur l'écran de l'histoire (data-ar, data-pos) */
function reglerFilm(){
  const e = D.getElementById('lmFilm'); if(!e) return;
  e.dataset.ar = String(P.filmAr); e.dataset.pos = P.filmPos;
  const t = e.querySelector('[data-lm="film-taille"]'); if(t) t.textContent = 'Aa ' + P.filmAr;
  ajusterSous();
}
function filmHTML(u){
  const R = RECIT[u], d = R.slides[shot];
  const imgs = R.images.map(n => {
    const plan = '<img class="lm5-plan'+(n === d.img ? ' on' : '')+'" data-img="'+n+'" src="'+imagesDe(u)+n+'.webp" alt="">';
    return u === COUV_NAS && ['04', '05', '06'].includes(n) ? plan + plan.replace('lm5-plan', 'lm5-plan lm-omar-masque') : plan;
  }).join('');
  return '<div class="lm7-prog" aria-hidden="true"><i id="lmProg" style="width:'+Math.round((shot+1)/R.slides.length*100)+'%"></i></div><button class="lm-x" data-lm="fermer-film" aria-label="Fermer">✕</button><label class="lm7-fr-opt"><input type="checkbox" id="lmFr"'+(P.frSous ? ' checked' : '')+'><span>'+(u === COUV_NAS ? 'Traduction' : 'FR')+'</span></label>'+
    '<div class="lm5-film'+(playing ? '' : ' is-paused')+'" id="lm5Film" data-lm="pause">'+imgs+coeursHTML(d)+'</div>'+
    '<p class="lm-pas" id="lmPas">'+(shot+1)+'/'+R.slides.length+'</p><div class="lm7-sub" id="lmLegende" aria-live="polite">'+sousTitres(d)+'</div>'+
    '<div class="lm-film-actions"><button class="lm-sec" id="lmPause" data-lm="pause">'+(playing ? 'Pause' : 'Reprendre')+'</button><button class="lm-sec" data-lm="suite">Suite</button></div>';
}
function planifier(){ clearTimeout(timer); debut = Date.now(); timer = setTimeout(finDiapo, restant); }
function lancerFilm(u){
  const r = D.getElementById('lmRecompense'); if(r) r.classList.remove('on');
  if(pop) fermerPopup();
  filmU = u; shot = 0; restant = DUREE_DIAPO(RECIT[u].slides[0]);
  playing = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);    // « réduire les animations » : l'histoire démarre en pause
  const e = ecran('lmFilm', 'finish'); e.classList.add('surimp'); e.innerHTML = filmHTML(u); e.dataset.ar = String(P.filmAr); e.dataset.pos = P.filmPos; montre(e); e.setAttribute('tabindex', '-1'); try{ e.focus({preventScroll:true}); }catch(x){} mascCreer(e); mascPoser(RECIT[u].slides[0]); ajusterSous(); boucleMots(); if(playing){ planifier(); voixDemarrer(RECIT[u].slides[0]); }      // le focus va à l'écran lui-même : aucun anneau sur Pause ; la voix part dans le geste du toucher
}
function avancer(){
  clearTimeout(timer);
  const R = RECIT[filmU], e = D.getElementById('lmFilm'); if(!e || !e.classList.contains('on')) return;
  if(shot >= R.slides.length - 1){
    // Omar est déjà acquis à la fin du neuvième disque. Pas de deuxième récompense.
    if(filmU === COUV_NAS) return fermerFilm();
    ecranRecompense(filmU); return;
  }
  shot++; const d = R.slides[shot]; restant = DUREE_DIAPO(d);
  e.querySelectorAll('.lm5-plan').forEach(i => i.classList.toggle('on', i.dataset.img === d.img));
  const cr = $('#lmCoeurs'); if(cr) cr.classList.toggle('on', !!d.coeurs);
  sousTitresMaj(d); mascPoser(d); $('#lmPas').textContent = (shot+1)+'/'+R.slides.length; const pg = $('#lmProg'); if(pg) pg.style.width = Math.round((shot+1)/R.slides.length*100)+'%';
  if(playing){ planifier(); voixDemarrer(d); } else voixArreter();
}
function pause(){
  const f = $('#lm5Film');
  if(playing){ restant = Math.max(1, restant - (Date.now() - debut)); clearTimeout(timer); playing = false; voixArreter(); }
  else{
    playing = true; planifier();
    const d = RECIT[filmU].slides[shot];
    if(VOIX && voixDe === d){ try{ const q = VOIX.play(); if(q && q.catch) q.catch(() => {}); }catch(x){} }     // la même diapo : la voix reprend où elle s'est arrêtée
    else voixDemarrer(d, DUREE_DIAPO(d) - restant);                  // une autre diapo (Suite en pause, ou démarrage en pause) : la voix part de l'heure de l'horloge
  }
  if(f) f.classList.toggle('is-paused', !playing);
  const b = $('#lmPause'); if(b) b.textContent = playing ? 'Pause' : 'Reprendre';
}
function fermerFilm(){ clearTimeout(timer); voixArreter(); const e = D.getElementById('lmFilm'); if(e) e.classList.remove('on'); rerendre(); }
function ecranRecompense(u){
  clearTimeout(timer); voixArreter(); const f = D.getElementById('lmFilm'); if(f) f.classList.remove('on');
  const e = ecran('lmRecompense', 'finish');
  e.innerHTML = '<h2>Mystère résolu !</h2>'+ficheHTML(u)+'<div class="lm-rec-pied"><button class="cta" style="max-width:300px" data-lm="conserver:'+u+'">CONSERVER</button><button class="lm-lien" data-lm="film-revoir:'+u+'">Revoir l’histoire</button></div>';
  montre(e); ajusterRecompense(); confettisDerriere(e);
}
/* les confettis de l'app passent DERRIÈRE le texte de l'écran, jamais sur le titre ni sur les boutons : leur canvas est rangé dans l'écran (qui a son z-index), à -1 */
function confettisDerriere(e){
  const avant = new Set(D.querySelectorAll('body > canvas'));
  try{ confettiBurst(); }catch(x){ return; }
  D.querySelectorAll('body > canvas').forEach(c => { if(!avant.has(c) && e.isConnected){ c.style.zIndex = '-1'; e.insertBefore(c, e.firstChild); } });
}
/* v22 : CONSERVER et « Revoir l'histoire » restent dans l'écran. Écran trop court : il se resserre, puis le livre rapetisse (jamais sous FICHE_MIN, le titre reste lisible) ;
   si ça ne suffit pas (grands caractères, longue morale), les deux boutons restent posés en bas et le reste défile au-dessus. Mesures en px de l'écran zoomé (scrollHeight, offsetWidth) */
const FICHE_MIN = 180, FICHE_MIN_GROS = 150;      // grands caractères avec une morale : le livre descend à 150 px, pour qu'au moins trois lignes de morale restent visibles
function ajusterRecompense(){
  const e = D.getElementById('lmRecompense'); if(!e || !e.classList.contains('on')) return;
  const f = e.querySelector('.lm-fiche'); if(!f) return;
  const trop = () => e.scrollHeight - e.clientHeight, min = D.documentElement.classList.contains('gtexte') && e.querySelector('.lm5-morale') ? FICHE_MIN_GROS : FICHE_MIN;
  f.style.maxWidth = ''; e.classList.remove('lm-serre', 'lm-deborde');
  if(trop() <= 1) return;
  e.classList.add('lm-serre');
  for(let n = 0; n < 4 && trop() > 1 && f.offsetWidth > min; n++) f.style.maxWidth = Math.max(min, Math.floor(f.offsetWidth - trop() * 0.8) - 1) + 'px';      // la couverture est en 4:5 : 1 px de large = 1,25 px de haut
  if(trop() > 1) e.classList.add('lm-deborde');
}
function conserver(u){
  P.collectees[u] = true; const e = D.getElementById('lmRecompense'); if(e) e.classList.remove('on');
  try{ saveLocal(); }catch(x){}
  ouvrir('collection', P.depuis);
}

/* ——— le puzzle complet devient un LIVRE — il arrive FERMÉ, LIRE L'HISTOIRE dessous ; au toucher il s'ouvre, puis LE LIVRE avance (une caméra) jusqu'à ce que
   la première image remplisse le cadre de l'histoire, qui démarre dessous (Myriam, 02/12). « Réduire les animations » : le livre reste fermé, l'histoire s'ouvre tout de suite ——— */
const LIVRE_OUVRE = 1450, CAMERA = 1250;      // ms : le rabat tourne en 1,1 s, le livre reste ouvert un instant ; puis la caméra avance
let livreTimer = 0, livreAnims = [];
function ouvrirLivre(u){
  const R = RECIT[u]; if(!R) return;
  const e = ecran('lmLivre', 'finish lmz-livre-ecran'), calme = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  fermerLivre(true); e.classList.remove('sans-anim'); if(calme) e.classList.add('sans-anim');      // remis à zéro : le bouton du plateau attend toujours
  casierHaut = 0; casierFige = null;      // le casier vide n'a plus à garder sa place
  /* ouvert : à gauche, le revers de la couverture porte le titre (page de titre) ; à droite, la première image, sans rien dessus */
  e.innerHTML = '<button class="lm7-fermer" data-lm="livre-fermer" aria-label="Fermer">✕</button>'+
    '<div class="lmz-camera"><div class="lmz-scene3d"><div class="lmz-livre3d"><div class="lmz-page"><img src="'+imagesDe(u)+R.slides[0].img+'.webp" alt=""></div>'+
    '<div class="lmz-rabat"><div class="lmz-rabat-av">'+couvHTML(u)+'</div><div class="lmz-rabat-ar"><span class="lmz-rabat-t">'+esc(colleMots(R.titre))+'</span></div></div></div></div></div>'+
    '<div class="lmz-livre-actions"><button class="cta" data-lm="livre-lire:'+u+'">LIRE L’HISTOIRE</button></div>';
  e.classList.add('on'); e.setAttribute('tabindex', '-1'); try{ e.focus({preventScroll:true}); }catch(x){}
  if(!calme) livreTimer = setTimeout(() => { if(e.classList.contains('on')) confettisDerriere(e); }, 750);
  annonce('Le puzzle devient un livre : ' + R.titre + '.');
}
/* LIRE L'HISTOIRE : la voix ne part qu'après l'ouverture du livre, loin du toucher ; l'iPhone ne laisse jouer qu'un élément déjà joué dans un geste : on le réveille ici, sur un silence */
function voixReveil(){
  try{
    voixCreer(); voixArreter(); vEveil = true; AUD.removeAttribute('data-url'); AUD.src = typeof _SIL === 'string' ? _SIL : '';
    const fin = () => { if(vEveil && !AUD.getAttribute('data-url')) try{ AUD.pause(); }catch(x){} };
    const q = AUD.play(); if(q && q.then) q.then(fin, fin); else fin();
  }catch(x){}
}
function lireLivre(u){
  const e = D.getElementById('lmLivre'); if(!e || !e.classList.contains('on') || e.classList.contains('lit')) return;
  voixReveil();
  if(e.classList.contains('sans-anim')){ fermerLivre(); return lancerFilm(u); }
  clearTimeout(livreTimer); e.classList.add('lit', 'ouvert');
  livreTimer = setTimeout(() => avancerCamera(u), LIVRE_OUVRE);
}
/* le cadre de l'histoire (#lmFilm.surimp : tout l'écran, ou sa colonne sur un écran large — plus large en grands caractères, l'écran est zoomé) :
   MESURÉ sur l'écran de l'histoire lui-même, posé invisible le temps de la mesure, jamais recalculé à part */
function cadreFilm(){
  const f = ecran("lmFilm", "finish"), cls = f.className, vis = f.style.visibility;
  f.style.visibility = "hidden"; f.classList.add("on", "surimp");
  const r = f.getBoundingClientRect();
  f.className = cls; f.style.visibility = vis;
  return {left: r.left, top: r.top, width: r.width, height: r.height};
}
/* LA CAMÉRA AVANCE (Myriam, 02/12 : « le livre s’ouvre puis zoom sur la première illustration ») : le livre entier (.lmz-camera) grandit et glisse jusqu’à ce que
   la page de droite couvre le cadre de l’histoire. Le cadre est plus allongé que la page (4:5) : pendant le même mouvement, les deux pages s’allongent autour de
   leur milieu, et l’image (cover, cadrée 50 % 30 % comme dans l’histoire) arrive exactement comme l’histoire la montre. Puis l’histoire s’ouvre DESSOUS
   (#lmLivre est au-dessus de #lmFilm) et le livre s’efface quand l’image de l’histoire est prête : aucun saut, aucune copie */
function avancerCamera(u){
  const e = D.getElementById("lmLivre"); if(!e || !e.classList.contains("on") || !e.classList.contains("lit")) return;
  const cam = e.querySelector(".lmz-camera"), page = e.querySelector(".lmz-page"), rabat = e.querySelector(".lmz-rabat"), img = page && page.querySelector("img");
  const a = page ? page.getBoundingClientRect() : null;
  if(!cam || !img || !cam.animate || !a.width || !a.height){ fermerLivre(); return lancerFilm(u); }
  const b = cadreFilm();
  /* combien d’écran vaut un px de la caméra (grands caractères : l’écran est zoomé) : mesuré, jamais supposé */
  cam.style.transform = "translate(100px,0)"; const k = (page.getBoundingClientRect().left - a.left) / 100 || 1; cam.style.transform = "";
  const c = cam.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const s = b.width / a.width, f = (b.height / b.width) / (a.height / a.width);      // s : l’avancée de la caméra ; f : l’allongement des pages
  const bord = Math.round((1 - f) / 2 * 1e5) / 1e3 + "%";
  const opt = {duration: CAMERA, easing: "cubic-bezier(.5,0,.25,1)", fill: "forwards"};
  cam.style.transformOrigin = (ax - c.left) / k + "px " + (ay - c.top) / k + "px";
  e.classList.add("zoom");
  livreAnims = [cam.animate([{transform: "none"}, {transform: "translate(" + (b.left + b.width / 2 - ax) / k + "px," + (b.top + b.height / 2 - ay) / k + "px) scale(" + s + ")"}], opt)];
  [page, rabat].forEach(p => { if(p) livreAnims.push(p.animate([{top: "0%", bottom: "0%"}, {top: bord, bottom: bord}], opt)); });
  let fait = false;
  const fin = () => {
    if(fait || !e.classList.contains("lit")) return; fait = true; clearTimeout(livreTimer);
    lancerFilm(u);                                       // dessous : le livre le couvre encore
    img.style.animation = "lm5Zoom 7s ease-out both";    // la page avance avec l’image de l’histoire, à la même heure
    const pl = D.querySelector("#lmFilm .lm5-plan.on");
    const pret = pl && pl.decode ? pl.decode().catch(() => {}) : Promise.resolve();
    Promise.race([pret, new Promise(ok => setTimeout(ok, 700))]).then(() => requestAnimationFrame(() => {
      if(!e.classList.contains("lit")) return;
      e.classList.add("part"); livreTimer = setTimeout(fermerLivre, 320);
    }));
  };
  livreAnims[0].finished.then(fin, () => {});
  livreTimer = setTimeout(fin, CAMERA + 800);           // secours : l’histoire s’ouvre même si la fin de l’animation n’arrive pas
}
const montrerLireDuPlateau = () => D.querySelectorAll('#view-prog .lmz-attend').forEach(b => b.classList.remove('lmz-attend'));      // le livre ne vient pas, ou il est refermé
function fermerLivre(remiseAZero){
  clearTimeout(livreTimer); if(remiseAZero !== true) montrerLireDuPlateau();
  livreAnims.forEach(a => { try{ a.cancel(); }catch(x){} }); livreAnims = [];
  const e = D.getElementById("lmLivre"); if(!e) return;
  e.classList.remove("on", "ouvert", "lit", "zoom", "part");
  const cam = e.querySelector(".lmz-camera"); if(cam) cam.style.transformOrigin = "";
  const i = e.querySelector(".lmz-page img"); if(i) i.style.animation = "";
}

/* ——— la Boutique : un achat est un seul toucher, dans la fenêtre du produit ; il se fait chez le SERVEUR (acheter, plus bas) ——— */
function choisirFond(cible, id, ferme){
  if(cible === 'carte'){ if(!(id === 'uni' || (fondConnu(id) && aFond(id)))) return; P.fondCarte = id; }
  else { if(!(id === 'uni' || (fondConnu(id) && aFond(id)))) return; P.fondProfil = id; }
  save();
  rerendre(); if(ferme) fermerPopup(); else majPopup();
  annonce(cible === 'carte' ? 'Arrière-plan de ta carte changé.' : 'Arrière-plan de ton avatar changé.');
}
function choisirCouleur(cible, v){
  const hex = v === 'defaut' ? '' : v;
  if(hex !== '' && !CARTE.couleurOk(hex)) return;
  if(cible === 'carte'){ P.coulCarte = hex; P.fondCarte = 'uni'; } else { P.coulProfil = hex; P.fondProfil = 'uni'; }
  try{ save(); }catch(e){}
  rerendre(); majPopup();
  annonce(hex ? 'Couleur choisie.' : 'Couleur par défaut : crème en mode sombre, marron foncé en mode clair.');
}
/* ——— l'achat se fait chez le SERVEUR (acheter_diya) : il certifie le solde, fixe le prix et ne vend qu'une fois chaque objet ; le téléphone demande, puis écrit ce que le serveur a répondu ——— */
let achatsFait = false, achatsEnVol = false, achatsSeq = 0, achatsPour = '', achatsEssai = 0;
async function synchroAchats(force){
  if(!compteOk() || achatsEnVol) return;
  const uid = CLOUD.user.id;
  if(!force && (achatsFait && achatsPour === uid || Date.now() - achatsEssai < 30000)) return;       // sans réponse, on ne réessaie qu'une fois par demi-minute
  achatsEnVol = true; achatsEssai = Date.now(); const seq = achatsSeq;
  try{
    try{ await _depiler(); }catch(e){}
    const rep = await _rpcDe(uid, 'diya_mes_achats', {}, 12000, 'achats Diya');
    if(!CLOUD.user || CLOUD.user.id !== uid || seq !== achatsSeq || achatEnCours || !rep || rep.error || !Array.isArray(rep.data)) return;     // un achat ou un autre compte est passé entre-temps : cette réponse est périmée
    achatsFait = true; achatsPour = uid;
    const tenues = ['classique'], fonds = ['nuit'];
    rep.data.forEach(it => {
      const m = /^(tenue|fond):([a-z0-9-]{1,40})$/.exec(String(it)); if(!m) return;
      if(m[1] === 'tenue'){ if(tenues.indexOf(m[2]) < 0 && HAB.some(h => h.id === m[2])) tenues.push(m[2]); }
      else if(fonds.indexOf(m[2]) < 0 && fondConnu(m[2])) fonds.push(m[2]);
    });
    const l = L(), memes = (a, b) => a.length === b.length && a.every(x => b.indexOf(x) >= 0);
    if(memes(tenues, l.possedes) && memes(fonds, l.fondsPoss)) return;
    if(l.skinAmi && !tenues.includes(l.skinAmi)) l.skinAmi='';
    l.possedes = tenues; l.fondsPoss = fonds;                                   // le serveur fait foi : ce qui a été payé, rien d'autre
    if(l.possedes.indexOf(l.habillage) < 0) l.habillage = 'classique';
    try{ saveLocal(); }catch(e){}
    rerendre(); majPopup();
  }catch(e){ /* hors ligne : on garde ce qu'on sait */ }
  finally{ achatsEnVol = false; }
}
async function acheter(id){
  if(achatEnCours || !compteOk()) return;
  const fond = /^fond-/.test(id), obj = fond ? CARTE.fondDeBoutique(id.slice(5)) : HAB.find(x => x.id === id);
  if(!obj || (fond ? aFond(obj.id) : P.possedes.indexOf(id) >= 0) || P.graines < obj.prix) return;
  const uid = CLOUD.user.id;
  achatEnCours = true; erreurAchat = ''; achatsSeq++; majPopup();
  let msg = '', ok = false;
  try{
    try{ await _depiler(); }catch(e){}                                          // les graines gagnées partent d'abord : le serveur compte ce qu'il a reçu
    const rep = await _rpcDe(uid, 'acheter_diya', {p_item: (fond ? 'fond:' + obj.id : 'tenue:' + id), p_prix_vu: obj.prix}, 12000, 'achat Diya');
    if(!CLOUD.user || CLOUD.user.id !== uid) return;                            // un autre compte est arrivé pendant l'attente : on ne touche à rien
    if(rep && rep.error) throw rep.error;
    const d = rep && rep.data;
    if(!d || typeof d !== 'object') throw new Error('réponse illisible');
    if(typeof d.solde === 'number' && isFinite(d.solde)) S.graines = d.solde;     // le solde du serveur fait foi
    if(d.ok){ ok = true; if(fond){ if(!aFond(obj.id)) P.fondsPoss.push(obj.id); } else if(P.possedes.indexOf(id) < 0) P.possedes.push(id); }
    else if(d.motif === 'prix' && typeof d.prix === 'number'){ obj.prix = d.prix; }              // le prix du serveur a changé : l'écran se redessine avec le bon
    else if(d.motif !== 'solde') msg = 'Achat impossible pour le moment.';                       // « solde » : l'écran dit déjà « Il te manque N graines. » avec le solde certifié
  }catch(e){ msg = 'Pas de réseau. Réessaie dans un instant.'; }
  finally{
    achatEnCours = false; erreurAchat = msg; achatsSeq++;
    try{ saveLocal(); }catch(e){}
    rerendre(); majPopup();
    if(ok) annonce(fond ? 'Arrière-plan acheté : ' + obj.nom + '. Choisis-le pour ton profil.' : 'Tenue achetée : ' + tenueDe(id).nom + '. Touche Équiper pour la mettre.');
    else if(msg) annonce(msg);
  }
}
function equiper(id){
  if(id !== 'classique' && P.possedes.indexOf(id) < 0) return;
  const modele = tenueDe(id);
  if(!modele)return;
  if(modele.parent){ P.personnage=modele.parent; P.skinAmi=id; }
  else { P.habillage=id; P.personnage=''; P.skinAmi=''; }
  save(); rerendre(); majPopup(); majBandeauxVisibles(); annonce('Tenue équipée : ' + tenueDe(id).nom + '.');
}
function majBandeauxVisibles(){ const ub = D.getElementById('unitBanner'); if(ub) majBandeau(ub.dataset.u != null && ub.dataset.u !== '' ? +ub.dataset.u : uniteCourante()); }
function enregistrer(champ){
  const i = $('#lmChamp'), er = $('#lmErreur'); if(!i || champ !== 'prenom') return;
  const v = i.value.trim();
  if(!v){ er.textContent = 'Écris un surnom.'; i.focus(); return; }
  S.prenom = v; try{ save(); }catch(e){}
  fermerPopup(); rerendre(); annonce('Enregistré.');
}

/* ——— les neuf carrés de l'accueil (Myriam, 27/11) : l'écran « N indices déjà à toi » PAR-DESSUS l'accueil, avec une croix — plus de saut dans « Mes indices » ——— */
function ouvrirIndices(u){
  const e = ecran('lmIndices', 'finish'), a = rec(u), n = cnt(a);
  let h = '<button class="lm7-fermer" data-lm="indices-fermer" aria-label="Fermer">✕</button><p class="lm-eyebrow">'+titre()+'</p>';
  if(!RECIT[u]) h += '<h2 class="bn-titre">Mystère à venir</h2>' + venirHTML(u);
  else { const g = recuesPieces(u), np = cnt(poses(u));
    h += '<div class="lm-gros">'+n+'</div><h2 class="bn-titre" style="margin-top:0!important">'+(n > 1 ? 'pièces' : 'pièce')+' déjà à toi</h2>'+minis(cases(u).map(p => caseMini(u, p, g[p], 'lm-mini')))
    + (P.collectees[u] || np === NB ? '<button class="cta bn-cta" data-lm="indices-film:'+u+'">LIRE L’HISTOIRE</button>' : n > np ? '<button class="cta bn-cta" data-lm="indices-placer:'+u+'">LES PLACER</button>' : n ? '<button class="cta bn-cta" data-lm="indices-placer:'+u+'">VOIR MON PUZZLE</button>' : ''); }
  e.innerHTML = h; e.classList.add('on');
  let b = e.querySelector('.cta'); if(!b){ e.setAttribute('tabindex', '-1'); b = e; }      // sans bouton d'action, le focus va à l'écran : aucun anneau sur la croix
  try{ b.focus({preventScroll:true}); }catch(x){}
}
function fermerIndices(){ const e = D.getElementById('lmIndices'); if(e) e.classList.remove('on'); }

/* ——— « Un nouvel indice » : un écran à part, comme les badges (il attend que rien d'autre ne soit ouvert) ——— */
function gene(){
  if(D.querySelector('#home[data-retour-inscription]'))return true;
  if(D.querySelector('.finish.on:not(#lmObjetNeuf)')) return true;     // y compris un badge : le premier arrivé passe, l'autre attend
  for(const id of ['player', 'onb', 'coran', 'film']){ const e = D.getElementById(id); if(e && e.classList.contains('on')) return true; }
  const tu = D.getElementById('letterTut'); if(tu && tu.style.display === 'block') return true;
  return !!D.querySelector('.rq-voile, #revPopVoile, .disc-tip') || popupOuvert();
}
function guet(){
  AVATAR_VOYAGE.actualiser();
  if(!achatsFait && compteOk()) synchroAchats();                    // les achats de ce compte, relus une fois connecté
  const o = D.getElementById('lmObjetNeuf'); if(o && o.classList.contains('on')) return;
  if(gene()) return;
  const d = dus(); if(!d.length) return;
  const e = ecran('lmObjetNeuf', 'finish');
  if(d.length > 1){
    e.innerHTML = '<p class="lm-eyebrow">'+titre()+'</p><div class="lm-gros">'+d.length+'</div><h2 class="bn-titre" style="margin-top:0!important">pièces déjà à toi</h2>'+minis(d.map(o => '<span class="lm-mini on">'+pieceSVG(o.u, ordre(o.u)[o.k], 'mini')+'</span>'))+'<button class="cta bn-cta" data-lm="objet-ok-tous">CONTINUER</button><button class="lm-lien" data-lm="objet-placer-tous">Les placer</button>';
    montre(e);
  } else {
    const {u, k} = d[0];
    e.innerHTML = '<div class="bn-lab">Nouvelle pièce</div><div class="succ-big bn-img pop lmz-neuve-img">'+pieceSVG(u, ordre(u)[k], 'grande')+'</div><h2 class="bn-titre">'+cnt(rec(u))+'/9</h2><button class="cta bn-cta" data-lm="objet-ok:'+u+':'+k+'">CONTINUER</button><button class="lm-lien" data-lm="objet-placer:'+u+':'+k+'">La placer</button>';
    montre(e); try{ confettiBurst(); }catch(x){}
  }
}

/* ——— les gestes ——— */
function agir(a, x, y){
  switch(a){
    case 'ouvrir': return ouvrir(x, y);
    case 'indices-unite': return ouvrirIndices(+x);
    case 'indices-fermer': return fermerIndices();
    case 'indices-film': fermerIndices(); return lancerFilm(+x);
    case 'indices-placer': fermerIndices(); P.vue = +x; ouvrir('indices', 'home'); P.vue = +x; rerendre(); return amenerAuPlateau();
    case 'retour': return retour();
    case 'choisir': sel = (sel === +x) ? null : +x; rerendre(); annonce(sel === null ? 'Pièce reposée.' : 'Pièce choisie. Touche sa place sur le plateau.'); return;
    case 'poser': return poser(+x);
    case 'trou': return essayerPlace(+x);
    case 'livre-lire': return lireLivre(+x);
    case 'livre-fermer': return fermerLivre();
    case 'onglet': P.onglet = x; sel = null; if(x === 'indices') P.vue = null; return rerendre();
    case 'onglet-collection': fermerPopup(); P.onglet = 'collection'; P.page = null; _interne = true; try{ showTab('prog'); } finally { _interne = false; } return;
    case 'film': return lancerFilm(uniteEnCours());
    case 'film-revoir': return lancerFilm(+x);
    case 'nas': if(window.__alaqNas && window.__alaqNas.disponible()) window.__alaqNas.ouvrir(); return;
    case 'nas-omar': if(window.__alaqNas && window.__alaqNas.disponible() && window.__alaqNas.histoireDisponible()) window.__alaqNas.histoire(); return;
    case 'halte': return window.__alaqRecit ? window.__alaqRecit.ouvrir({quandFerme:function(){}}) : undefined;
    case 'fermer-film': return fermerFilm();
    case 'pause': return pause();
    case 'suite': return avancer();
    case 'conserver': return conserver(+x);
    case 'bq-onglet': case 'bq-ami': case 'bq-plier': case 'bq-theme':
    case 'bq-comparer': case 'bq-masque': return BQ.rubrique(a,x);
    case 'produit': return ouvrirPopup('produit', x);
    case 'acheter': return acheter(x);
    case 'equiper': return equiper(x);
    case 'equiper-ferme': equiper(x); return fermerPopup();
    case 'personnage': {
      const a = amis.find(v=>v.id===x); if(!a)return;
      P.personnage=a.id; P.skinAmi=''; save(); if(pop) fermerPopup();
      rerendre(); majBandeauxVisibles(); annonce(a.nom+' sur ton profil.'); return;
    }
    case 'profil-direct': return AVATAR_VOYAGE.ouvrirProfil();
    case 'humeur': return AVATAR_VOYAGE.choisir(x);
    case 'avatar': return ouvrirPopup('avatar');
    case 'avatar-ami':
      if(pop?.type==='avatar' && pop.onglet!=='fond'){
        pop.perso=x;
        rendrePopup();
        voile().querySelector('.disque-amis [aria-pressed=true]')?.focus({preventScroll:true});
      }
      return;
    case 'avatar-onglet': if(pop && pop.type === 'avatar'){ pop.onglet = ['fond','humeurs'].includes(x) ? x : 'tenue'; rendrePopup(); const t = voile().querySelector('.lm12-ong .on'); if(t) try{ t.focus({preventScroll:true}); }catch(e){} } return;
    case 'fond-carte': return ouvrirPopup('fondcarte');
    case 'couleur-carte': return choisirCouleur('carte', x);
    case 'couleur-profil': return choisirCouleur('profil', x);
    case 'fond-choisir-carte': return choisirFond('carte', x, true);
    case 'fond-choisir-profil': return choisirFond('profil', x, true);
    case 'fond-pour-carte': return choisirFond('carte', x, false);
    case 'fond-pour-profil': return choisirFond('profil', x, false);
    case 'boutique-popup': fermerPopup(); return ouvrir('boutique', 'prog');
    case 'se-connecter': fermerPopup(); try{ obLoginOpen(); }catch(e){} return;
    case 'modifier': return ouvrirPopup('modifier', x);
    case 'enregistrer': return enregistrer(x);
    case 'zoom': return ouvrirPopup('zoom', +x);
    case 'bientot': return ouvrirPopup('bientot');
    case 'partager': return lancerPartage();
    case 'partage-envoi': return envoyerCarte();
    case 'partage-copie': return copierTexte();
    case 'fermer-popup': return fermerPopup();
    case 'ghufran': try{ showGhufranInfo(); }catch(e){} return;
    case 'aller': P.page = null; return showTab(x);
    case 'objet-ok': { vus(+x)[+y] = true; try{ saveLocal(); }catch(er){} const e = D.getElementById('lmObjetNeuf'); if(e) e.classList.remove('on'); majBandeauxVisibles(); return; }
    /* « La placer » : la pièce arrive DÉJÀ choisie dans le casier — il ne reste qu'à toucher sa place */
    case 'objet-placer': { vus(+x)[+y] = true; try{ saveLocal(); }catch(er){} const e = D.getElementById('lmObjetNeuf'); if(e) e.classList.remove('on'); P.vue = +x; ouvrir('indices', 'home'); P.vue = +x; sel = poses(+x)[+y] ? null : +y; rerendre(); return amenerAuPlateau(); }
    case 'objet-placer-tous': { const premier = dus()[0]; dus().forEach(o => { vus(o.u)[o.k] = true; }); try{ saveLocal(); }catch(er){} const e = D.getElementById('lmObjetNeuf'); if(e) e.classList.remove('on'); P.vue = premier ? premier.u : null; ouvrir('indices', 'home'); P.vue = premier ? premier.u : null; sel = premier && !poses(premier.u)[premier.k] ? premier.k : null; rerendre(); return amenerAuPlateau(); }
    case 'rang': try{ showRank(); }catch(e){} return;
    case 'objet-ok-tous': { dus().forEach(o => { vus(o.u)[o.k] = true; }); try{ saveLocal(); }catch(er){} const e = D.getElementById('lmObjetNeuf'); if(e) e.classList.remove('on'); majBandeauxVisibles(); return; }
  }
}
D.addEventListener('click', e => {
  if(apresDrag) return;
  if(e.target.id === 'lmPopup'){ fermerPopup(); return; }                      // un toucher sur le voile ferme la fenêtre
  const b = e.target.closest('[data-lm]');
  if(!b || b.disabled) return;
  const [a, x, y] = b.dataset.lm.split(':'); agir(a, x, y);
});
D.addEventListener('change', e => { if(e.target && e.target.type === 'color' && e.target.dataset && e.target.dataset.cible){ choisirCouleur(e.target.dataset.cible, e.target.value); return; } if(e.target && e.target.id === 'lmFr'){ P.frSous = !!e.target.checked; if(filmU === COUV_NAS && typeof saveLocal === 'function') saveLocal(); if(RECIT[filmU]) sousTitresMaj(RECIT[filmU].slides[shot]); } });
window.addEventListener('resize', hauteurBandeau);
window.addEventListener('resize', ajusterRecompense);
D.addEventListener('keydown', e => {
  if(e.key === 'Escape'){ if(pop){ fermerPopup(); return; } const l = D.getElementById('lmLivre'); if(l && l.classList.contains('on')){ fermerLivre(); return; } const g = D.getElementById('lmIndices'); if(g && g.classList.contains('on')){ fermerIndices(); return; } const f = D.getElementById('lmFilm'); if(f && f.classList.contains('on')) fermerFilm(); }
  if(e.key === 'Enter' && e.target && e.target.id === 'lmChamp'){ e.preventDefault(); enregistrer(e.target.dataset.champ); }
  if((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset && e.target.dataset.lm === 'ghufran'){ e.preventDefault(); agir('ghufran'); }
  if((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset && e.target.dataset.lm === 'fond-carte'){ e.preventDefault(); agir('fond-carte'); }
});

/* ——— la porte « Boutique » du feuillet Plus (décidée : le Profil ET le feuillet Plus) ——— */
function appliquerPortes(){
  const f = $('#plusFeuille'); if(!f) return;
  const ex = f.querySelector('[data-porte]'); if(ex) ex.remove();
  const b = D.createElement('button'); b.className = 'plus-item'; b.setAttribute('role', 'menuitem'); b.dataset.porte = '1'; b.dataset.lm = 'ouvrir:boutique:prog';
  b.innerHTML = '<img src="'+IMG_CARTE+'icone-boutique.webp" alt=""><span>Boutique</span>';       /* comme les autres entrées du feuillet : une image d'Artlist, sans rond */
  f.insertBefore(b, f.children[1] || null);
}

/* ——— ce que l'atelier peut demander ——— */
function env(o){
  const h = D.documentElement;
  if('clair' in o){ h.classList.toggle('clair', !!o.clair); try{ localStorage.setItem('alaq_theme', o.clair ? 'clair' : 'sombre'); }catch(e){} }
  if('gros' in o){ h.classList.toggle('gtexte', !!o.gros); try{ localStorage.setItem('alaq_gtexte', o.gros ? '1' : '0'); }catch(e){} }
  if('bande' in o){ h.style.setProperty('--edge', o.bande ? '44px' : '0px'); }
}
function onglet(){
  for(const [id, nom] of [['home', 'Apprendre'], ['view-cours', 'Cours'], ['view-reviser', 'Réviser'], ['view-prog', 'Profil'], ['view-params', 'Paramètres'], ['view-islam', 'Islam']]){
    const e = D.getElementById(id); if(e && e.style.display !== 'none') return nom;
  }
  return '';
}
let suiviOmar;
const LMAPI = {
  lireNas(compteValide){
    if(!RECIT[COUV_NAS] || !window.__alaqNas?.histoireDisponible() || !compteValide()) return false;
    clearInterval(suiviOmar);
    ouvrirLivre(COUV_NAS);
    suiviOmar = setInterval(() => {
      const livre = $('#lmLivre.on [data-lm="livre-lire:'+COUV_NAS+'"]');
      const film = filmU === COUV_NAS && $('#lmFilm.on');
      if(!livre && !film){ clearInterval(suiviOmar); return; }
      if(compteValide() && window.__alaqNas.histoireDisponible()) return;
      clearInterval(suiviOmar);
      if(livre) fermerLivre();
      if(film) fermerFilm();
    }, 350);
    return true;
  },
  bandeauNas(bandeau,acquis,ouvrir){
    bandeau.classList.add('lm8-avec');
    const bouton=D.createElement('button');
    bouton.className='lm8-int';
    bouton.setAttribute('aria-label','Mes pièces, '+acquis.filter(Boolean).length+' sur 9');
    bouton.innerHTML=LMAPI.piecesNas(acquis);
    bouton.onclick=ouvrir;
    bandeau.appendChild(bouton);
  },
  piecesNas(acquis){
    const parcours = ordre(COUV_NAS);
    const grille = cases(COUV_NAS).map(p => caseMini(COUV_NAS, p, acquis[parcours.indexOf(p)], 'lm7-c'));
    return '<span class="lm7-neuf" aria-hidden="true">'+grille.join('')+'</span>';
  },
  actualiserCoffreNas(){
    const profil = D.getElementById('view-prog');
    if(profil && profil.style.display !== 'none' && !P.page && P.onglet === 'collection') rerendre();
  },
  coffreNas(){
    if(!window.__alaqNas || !window.__alaqNas.disponible()) return;
    ouvrir('collection','home');
    const page = D.querySelector('#view-prog [data-lm="nas"]');
    if(page) page.scrollIntoView({block:'center'});
  },
  env,
  U_VISITEUR,
  enAttente(){ return dus().length; },
  etat(){ const u = uniteCourante(); return {unite:UNITS[u].no, recoltes:cnt(rec(u)), poses:cnt(poses(u)), graines:P.graines, cartes:nCartes(), tenue:tenue(), ecran:onglet(), page:P.page, onglet:P.onglet}; },
  reglerFilm,
  ouvrirHalte(){ try{ window.__alaqRecit.ouvrir({quandFerme(){}}); }catch(e){ console.error('LM halte', e); } },
  rafraichir(){ appliquerPortes(); const t = onglet(); if(t === 'Apprendre') showTab('home'); else if(t === 'Islam') showTab('islam'); else if(t === 'Profil') window.renderProg(); },
  aller(tab, page, depuis){ if(page){ ouvrir(page, depuis || 'prog'); } else { P.page = null; showTab(tab); } },
  scenePresqueComplete(){
    const u = U_VISITEUR; for(let k = 0; k < NB; k++) S.done[dkey(u, k)] = true;
    P.poses[u] = Array(NB).fill(false).map((_, i) => i < 8); P.vus[u] = Array(NB).fill(true); P.collectees[u] = false;
    try{ saveLocal(); }catch(e){}
    ouvrir('indices', 'home'); P.vue = u; rerendre();
  },
  eleveExistante(){
    S.done = {}; for(let k = 0; k < NB; k++) S.done[dkey(U_VISITEUR, k)] = true; for(let k = 0; k < 3; k++) S.done[dkey(U_VISITEUR + 1, k)] = true;
    P.poses = {}; P.vus = {}; P.collectees = {}; P.recitBonus = false; P.vue = null;
    try{ saveLocal(); }catch(e){}
    P.page = null; try{ _homeFocusPending = true; }catch(e){} showTab('home');      // comme l'app à l'ouverture : l'accueil se recentre sur le disque courant
  },
  guetMaintenant: guet,
  recompense: ecranRecompense,      // « Mystère résolu ! » sans rejouer l'histoire (les bancs)
  livre: ouvrirLivre                // le livre fermé, sans reposer la dernière pièce (les bancs)
};
window.LM = LMAPI;

/* ——— départ : l'écran courant est repeint avec la couche (l'app est déjà ouverte), puis le guet des indices ——— */
AVATAR_VOYAGE.actualiser();
appliquerPortes();
setInterval(guet, 400);
try{ LMAPI.rafraichir(); }catch(e){ console.error('LM départ', e); }
})();
