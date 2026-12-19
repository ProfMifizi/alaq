/* constance.js — la régularité de l'élève et ses récompenses.
   · les rangs (7 stations, النية → النور ; 50 % constance · 30 % révision · 20 % apprentissage) :
     RANKS, rankFor, RANK_COLORS, lampSVG, updRankBadge, rankTrackHTML / rankBarHTML
     (leurs modales, showRank / rankInfo / showSucces, sont dans ui/parametres.js) ;
   · les succès : BADGES, SUCCES_DESC, ecussonHTML, confettiBurst, award, badgesAttendre, badgeSuivant, badgeVu, checkBadges ;
   · les graines : GRAINES, gagnerGraines ;
   · l'objectif du jour : objMinutes, objGoal, objAddSec, objFete, objRingHTML ;
   · la série : today / yesterday / _dayNum / daysGap / _addDays (heure locale), validerJour,
     feteJourPending, et l'écran des 7 épis (showStreak, streakPrecharger, streakRecite, streakContinue) ;
   · le Ghufrān : GHUF_MAX_JOURS, detecterAbsence, maybeGhufranPrompt, ghufPlusTard, ghufranUtilisable, showGhufranInfo, closeGhufran, useGhufran,
     ABSENCE_TAUX, retrogradation, acceptMiss ;
   · l'écran de fin : fillFinishConstance, ICO_*_FIN, caseHTML, fillFinishCases ;
   · le passage de minuit : majJour et ses trois branchements, rollConstance, la migration v7.

   Script classique, jamais un module : refreshStats() (ui/accueil.js) appelle updRankBadge() sans
   garde au premier rendu — différé, ReferenceError et accueil vide ; feteJourPending est réassignée
   par src/player et revision.js (un module la copierait) ; majJour() écrit #st-hearts avant le
   premier rendu ; le HTML statique appelle streakRecite() et streakContinue().
   ⛔ Ni defer, ni type="module", ni import, ni export.

   AU CHARGEMENT : majJour(), ses deux écouteurs, la minuterie, rollConstance() et la migration v7
   ne lisent que S, HEARTS_MAX, saveLocal (progression.js) et le DOM statique (#st-hearts, #p-hearts).
   ⛔ Rien du grand script : le banc l'exige.
   À L'APPEL seulement — cette liste est le contrat, mesurée par le banc :
   S, HEARTS_MAX, save, saveLocal, unitValidated (progression.js) · UNITS (donnees.js)
   · spkSVG, spkOn, spkOff, stopAudio, playSfx, _curAudio, _sndGen (son.js)
   · icoImg, icoEcran (assets.js) · qariCur, qariUrlCdn (revision.js)
   · refreshStats (ui/accueil.js) · renderProg (ui/parametres.js)
   · toast, fatihaPct, returnFromPlayer, obAccountPending (index.html) · showObAccount (comptes.js)
   · serieMotsOuvrir, serieMotsSuivre, serieMotsArret, serieMotsFermer (serie-mots.js : l'illumination et la loupe de l'écran des 7 épis, derrière try).

   ⚠️ Chargé après signalements.js : ses deux capteurs d'erreur doivent être debout avant le roulement du jour.
   Gardes : outils/verifier-constance.mjs, previews/_verif_constance.html, garderLaConstance()
   (vite.config.mjs), CORE de sw.js, outils/verifier-serie-assiduite.mjs.
   (journal : constance.js · en-tête d'origine) */

function showStreak(){ // l'épi pousse du tas de terre ; le chiffre reste le titre au-dessus
  var n=S.streak||1;
  /* l'animation ne se rejoue pas seule (loop=1) : on la redémarre (même URL, servie par le sw) */
  var pl=document.querySelector('.streak-plant');
  if(pl){ var src=pl.getAttribute('src'); pl.src=''; pl.src=src; }
  document.getElementById('streakNum').textContent=n;
  document.getElementById('streakUnit').textContent=(n>1?'jours':'jour');
  var s=document.getElementById('streakSpk'); if(s&&!s.innerHTML)s.innerHTML=spkSVG();
  document.getElementById('streak').classList.add('on');
  try{ serieMotsOuvrir(); }catch(e){}   // les mots du verset et la loupe (serie-mots.js)
  streakPrecharger();
  /* La récitation de 2:261 part toute seule : exception voulue par Myriam, pour que le verset soit
     entendu chaque jour — aucun autre écran ne doit réciter seul (journal : constance.js · récitation automatique).
     ⚠️ Après le préchargement et dans un setTimeout : dans le même tour, le son partirait avant la fête.
     ⚠️ L'autoplay peut être refusé : streakRecite a son propre catch, le refus reste silencieux. */
  setTimeout(function(){
    if(!document.getElementById('streak').classList.contains('on'))return; // écran déjà quitté
    try{ streakRecite(); }catch(e){}
  },420);
}
/* Le verset se précharge à l'ouverture de l'écran, pas au clic (sinon ~30 s de téléchargement devant la fête).
   ⚠️ Le service worker ne le met pas en cache (requêtes Range) : le préchargement est le seul levier.
   ⚠️ L'URL est gardée avec l'élément : le récitateur peut changer entre deux écrans. */
let _streakA=null, _streakUrl='';
function streakPrecharger(){
  try{
    const url=qariUrlCdn(qariCur(),268);
    if(_streakA&&_streakUrl===url)return;
    _streakA=new Audio(); _streakA.preload='auto'; _streakA.src=url; _streakUrl=url;
    try{_streakA.load();}catch(e){}
  }catch(e){ _streakA=null; _streakUrl=''; }
}
/* 2:261 dans la voix choisie : numéro 268 du mushaf continu (la Fātiḥa compte 7 versets).
   ⚠️ Fichier non hébergé chez nous : il passe par le flux, et hors ligne on le dit. */
function streakRecite(){
  var b=document.getElementById('streakSpk');
  if(_curAudio&&!_curAudio.paused){ stopAudio(); try{ serieMotsArret(); }catch(e){} spkOff(b&&b.querySelector('.spk')); return; }
  stopAudio();
  var url=qariUrlCdn(qariCur(),268);
  /* on reprend l'élément préchargé s'il porte LA MÊME voix, sinon on en fait un */
  var a=(_streakA&&_streakUrl===url)?_streakA:new Audio(url);
  try{ a.currentTime=0; }catch(e){}
  var gen=_sndGen; _curAudio=a;
  spkOn(b&&b.querySelector('.spk'));
  var fin=function(){ if(gen===_sndGen)spkOff(b&&b.querySelector('.spk')); };
  a.addEventListener('ended',fin,{once:true});
  a.addEventListener('error',function(){ fin(); toast('Récitation indisponible sans connexion'); },{once:true});
  var p=a.play(); if(p&&p.catch)p.catch(function(){ fin(); toast('Récitation indisponible sans connexion'); });
  try{ serieMotsSuivre(a); }catch(e){}   // les mots s'allument au fil du son (serie-mots.js)
}
function streakContinue(){
  stopAudio();
  try{ serieMotsFermer(); }catch(e){}
  document.getElementById('streak').classList.remove('on');
  if(obAccountPending){ obAccountPending=false; showObAccount(); return; }
  returnFromPlayer();
}

/* ===== Badges & confettis ===== */
const BADGES=[
 // les premières fois — une pousse, trois métaux
 ['unite1','\u{1F331}','Première unité validée'],
 ['sourate1','\u{1F331}','Première sourate lisible'],
 // la perfection
 ['sansfaute','\u{1F48E}','Leçon 100\u00a0% réussie'],   // Myriam, 01/10 : l'ancien titre laissait « erreur » seul
 ['unite-sansfaute','\u2734\uFE0F','Une unité entière sans erreur'],
 // les leçons — chaque leçon est un pas vers Allah (bronze · argent · or · émeraude)
 ['lecons1','\u{1F949}','1 leçon terminée'],
 ['lecons2','\u{1F949}','2 leçons terminées'],
 ['lecons3','\u{1F949}','3 leçons terminées'],
 ['lecons10','\u{1F948}','10 leçons terminées'],
 ['lecons20','\u{1F948}','20 leçons terminées'],
 ['lecons50','\u{1F948}','50 leçons terminées'],
 ['lecons100','\u{1F947}','100 leçons terminées'],
 ['lecons200','\u{1F947}','200 leçons terminées'],
 ['lecons500','\u{1F947}','500 leçons terminées'],
 ['lecons1000','\u{1F48D}','1000 leçons terminées'],
 // l'assiduité — l'épi dans son pot
 ['serie3','\u{1F33E}','3 jours d\u2019affilée'],
 ['serie7','\u{1F33E}','7 jours d\u2019affilée'],
 ['serie30','\u{1F33E}','30 jours d\u2019affilée'],
 ['serie120','\u{1F33E}','120 jours d\u2019affilée'],
 ['serie360','\u{1F33E}','360 jours d\u2019affilée'],
 // les révisions — le livre et sa pastille bleue
 ['revision','\u{1F4D6}','Première révision'],
 ['revision3','\u{1F4D6}','3 révisions'],
 ['revision7','\u{1F4D6}','7 révisions'],
 ['revision30','\u{1F4D6}','30 révisions'],
 ['revision50','\u{1F4D6}','50 révisions'],
 ['revision120','\u{1F4D6}','120 révisions'],
 ['revision360','\u{1F4D6}','360 révisions'],
];
/* Les écussons des sourates : un gabarit doré, le nom composé par le code en Noto Naskh.
   L'IA ne sait pas écrire l'arabe — jamais de nom généré. */
function ecussonHTML(ar,taille){
  taille=taille||64;
  return '<span class="ecu" style="width:'+taille+'px;height:'+taille+'px">'+
    '<img src="badges/ecusson-vierge.png" alt="">'+
    '<i style="font-size:'+Math.round(taille*0.165)+'px">'+ar+'</i></span>';
}
// Descriptions des succès (affichées dans le popup détail)
const SUCCES_DESC={
 unite1:'Tu as validé ta première unité de la Fātiḥa.',
 sourate1:'Tu peux lire une sourate entière. Allāhumma bārik.',
 sansfaute:'Une leçon entière réussie sans la moindre faute.',
 'unite-sansfaute':'Toute une unité validée sans commettre d’erreur.',
 lecons1:'Une leçon terminée. Chaque leçon est un pas vers Allah.',
 lecons2:'Deux leçons derrière toi.',
 lecons3:'Trois leçons — la régularité s’installe.',
 lecons10:'Dix leçons terminées.',
 lecons20:'Vingt leçons terminées.',
 lecons50:'Cinquante leçons. Le chemin se dessine.',
 lecons100:'Cent leçons terminées, ma shā’ Allāh !',
 lecons200:'Deux cents leçons.',
 lecons500:'Cinq cents leçons — une assiduité rare.',
 lecons1000:'Mille leçons. Qu’Allah te préserve sur ce chemin.',
 serie3:'Tu es venue 3 jours de suite.',
 serie7:'Une semaine complète sans manquer un jour.',
 serie30:'Un mois entier de régularité.',
 serie120:'Cent vingt jours d’affilée.',
 serie360:'Une année de régularité, ou presque. Allāhumma bārik.',
 revision:'Tu as terminé ta première révision.',
 revision3:'Trois révisions terminées.',
 revision7:'Sept révisions — ta mémoire se renforce.',
 revision30:'Trente révisions. La sagesse de la constance.',
 revision50:'Cinquante révisions.',
 revision120:'Cent vingt révisions.',
 revision360:'Trois cent soixante révisions. Ce que tu sais ne s’effacera plus.',
};
function confettiBurst(){
  try{
    const cv=document.createElement('canvas');
    cv.style.cssText='position:fixed;inset:0;z-index:95;pointer-events:none';
    const dpr=window.devicePixelRatio||1;
    cv.width=innerWidth*dpr;cv.height=innerHeight*dpr;
    document.body.appendChild(cv);
    const ctx=cv.getContext('2d');ctx.scale(dpr,dpr);
    const cols=['#D0870D','#E8A94F','#F2E9DA','#6FB08A'];
    const P=[];for(let i=0;i<110;i++)P.push({
      x:innerWidth/2+(Math.random()-.5)*150, y:innerHeight*0.35,
      vx:(Math.random()-.5)*9, vy:-4-Math.random()*7,
      sz:4+Math.random()*5, c:cols[i%cols.length], r:Math.random()*Math.PI, vr:(Math.random()-.5)*.3});
    let t0=null;
    function fr(ts){
      if(t0===null)t0=ts;const el=(ts-t0)/1000;
      ctx.clearRect(0,0,innerWidth,innerHeight);
      P.forEach(q=>{
        q.x+=q.vx;q.y+=q.vy;q.vy+=0.22;q.r+=q.vr;
        ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.r);
        ctx.globalAlpha=Math.max(0,1-el/1.9);
        ctx.fillStyle=q.c;ctx.fillRect(-q.sz/2,-q.sz/2,q.sz,q.sz*0.6);ctx.restore();
      });
      if(el<1.9)requestAnimationFrame(fr);else cv.remove();
    }
    requestAnimationFrame(fr);
  }catch(e){}
}
function award(id){
  if(S.badges[id])return false;
  S.badges[id]=true;
  /* 30/09 : plus de toast de 2,6 s (on n'avait pas le temps de le lire, et 2 badges gagnés ensemble
     s'écrasaient). Le badge attend son tour dans S.badgesAVoir — sauvé : s'il n'a pas été vu, il revient. */
  if(BADGES.some(x=>x[0]===id)){ S.badgesAVoir=S.badgesAVoir||[]; S.badgesAVoir.push(id); }
  save(); badgesAttendre();
  return true;
}
/* Le badge ne passe pas par-dessus la fin de leçon, la série ou la création du compte :
   il attend qu'aucun de ces écrans ne soit ouvert, puis se montre, un à la fois. */
let _badgesMinuteur=null;
function badgesAttendre(){ if(!_badgesMinuteur)_badgesMinuteur=setInterval(badgeSuivant,400); }
function _badgeGene(){
  if(document.querySelector('.finish.on:not(#badgeNeuf)'))return true;
  /* le lecteur du Coran aussi : 3 minutes de lecture valident le jour, et un badge de série ne passe pas par-dessus la lecture */
  const pl=document.getElementById('player'), ob=document.getElementById('onb'), co=document.getElementById('coran'), fl=document.getElementById('film'), dz=document.getElementById('douas'), il=document.getElementById('islam');
  /* le récit de la naissance (src/film/) aussi : un badge ne passe pas par-dessus l'histoire ; ni sous les douas ou les piliers et la prière (posés en fin de page) */
  return !!((pl&&pl.classList.contains('on'))||(ob&&ob.classList.contains('on'))||(co&&co.classList.contains('on'))||(fl&&fl.classList.contains('on'))||(dz&&dz.classList.contains('on'))||(il&&il.classList.contains('on')));
}
function badgeSuivant(){
  const file=S.badgesAVoir||[];
  const m0=document.getElementById('badgeNeuf');
  if(m0&&m0.classList.contains('on'))return;
  if(!file.length){ clearInterval(_badgesMinuteur); _badgesMinuteur=null; return; }
  if(_badgeGene())return;
  if(file[0].indexOf('fete:')===0){ peindreFete(m0,file[0],file.length-1); return; }
  const b=BADGES.find(x=>x[0]===file[0]);
  if(!b){ file.shift(); save(); return; }
  let m=m0;
  if(!m){ m=document.createElement('div'); m.className='finish'; m.id='badgeNeuf'; document.body.appendChild(m); }
  const reste=file.length-1;
  m.innerHTML='<div class="bn-lab">Nouveau badge</div>'+
    '<div class="succ-big bn-img pop"><img src="badges/'+b[0]+'.png" alt=""></div>'+
    '<h2 class="bn-titre">'+escHTML(b[2])+'</h2>'+
    '<button class="cta bn-cta" onclick="badgeVu()">'+(reste?'BADGE SUIVANT':'CONTINUER')+'</button>';
  m.classList.add('on');
  confettiBurst(); try{chime();}catch(e){}
}
/* les deux récompenses de fin de sourate (Myriam, 26/11) : la mascotte DANSE (pas une image) ; puis la halte débloquée. Chacune une
   seule fois (S.fetes), dans la file des badges (après les écrans de fin), sans case de succès au Profil. Plus tard : une danse par sourate */
function peindreFete(m0,id,reste){
  let m=m0;
  if(!m){ m=document.createElement('div'); m.className='finish'; m.id='badgeNeuf'; document.body.appendChild(m); }
  const danse=id==='fete:fatiha', modele=document.querySelector('#finish .masc-wrap');
  m.innerHTML='<div class="bn-lab">'+(danse?'Sourate terminée':'Halte débloquée')+'</div>'+
    (danse ? '<div class="masc-wrap">'+(modele?modele.innerHTML.replace(/ id="masc"/,''):'')+'</div>'
           : '<div class="succ-big bn-img bn-halte pop"><img src="images-app-alaq/recit-naissance/0.1.jpg" alt=""></div>')+
    '<h2 class="bn-titre">'+(danse?'Al-Fātiḥa':'La porte de la naissance')+'</h2>'+
    '<button class="cta bn-cta" onclick="badgeVu()">'+(reste?'BADGE SUIVANT':'CONTINUER')+'</button>';
  m.classList.add('on');
  confettiBurst();
  try{ if(danse){ playSfx('fin-lecon'); mascotteDanse(m); } else chime(); }catch(e){}
}
function sourateFinie(){
  try{ return unitValidated(11) && UNITS.every((U,u)=>!U||!U.ready||!U.letters||!U.letters.length||unitValidated(u)); }catch(e){ return false; }
}
function feter(){
  if(!sourateFinie())return;
  S.fetes=S.fetes||{};
  ['fatiha','halte'].forEach(id=>{ if(S.fetes[id])return; S.fetes[id]=1; (S.badgesAVoir=S.badgesAVoir||[]).push('fete:'+id); save(); });
  if((S.badgesAVoir||[]).length) badgesAttendre();
}
function badgeVu(){
  try{ mascotteStop(); }catch(e){}
  const m=document.getElementById('badgeNeuf'); if(m)m.classList.remove('on');
  (S.badgesAVoir||[]).shift(); save();
  if((S.badgesAVoir||[]).length){ setTimeout(badgeSuivant,250); badgesAttendre(); }
}
function checkBadges(ctx){
  ctx=ctx||{};
  feter();
  const nLecons=Object.keys(S.done||{}).length;          // chaque leçon est un pas vers Allah
  [1,2,3,10,20,50,100,200,500,1000].forEach(function(n){ if(nLecons>=n)award('lecons'+n); });
  /* 30/09 : plus de badge « Première leçon terminée » (disque1) — il doublait « 1 leçon terminée » (Myriam) */
  if(UNITS.some((U,i)=>unitValidated(i)))award('unite1'); // pousse d'argent
  if(ctx.noMistake)award('sansfaute');
  if(ctx.unitPerfect)award('unite-sansfaute');
  [3,7,30,120,360].forEach(function(j){ if((S.streak||0)>=j)award('serie'+j); });
  if(ctx.review||(S.nrev||0)>=1)award('revision');
  [3,7,30,50,120,360].forEach(function(n){ if((S.nrev||0)>=n)award('revision'+n); });
  if(fatihaPct()>=100)award('sourate1');                 // pousse d'or : la 1re sourate lisible
}

function _addDays(d,n){ return new Date((_dayNum(d)+n)*864e5).toISOString().slice(0,10); }

function today(){ // heure LOCALE : en UTC la journée basculait à 02 h à Paris
  const d=new Date();
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function yesterday(){ return _addDays(today(),-1); } // la veille DANS LE MÊME REPÈRE que today() (sinon la série casse entre 00 h et 02 h)

/* ===== Rang de constance : 50% constance · 30% révision · 20% apprentissage ===== */
const RANKS=[
 {ar:'النية',    tr:'An-Niyya',    fr:'l’intention', min:0,   epi:0,  desc:'Chaque acte ne vaut que par son intention.'},
 {ar:'الهمّة',   tr:'Al-Himma',    fr:'l’élan',      min:10,  epi:7,  desc:'Le savoir est le fruit, l’élan en est la graine.'},
 {ar:'الاجتهاد', tr:'Al-Ijtihād',  fr:'l’effort',    min:25,  epi:14, desc:'Le savoir est le trésor, l’effort en est la clé.'},
 {ar:'المثابرة', tr:'Al-Muthābara',fr:'l’assiduité', min:50,  epi:21, desc:'L’élan ouvre la voie, mais seule la persévérance mène au bout.'},
 {ar:'الصبر',    tr:'Aṣ-Ṣabr',     fr:'la patience', min:100, epi:28, desc:'Le savoir s’acquiert avec l’effort et mûrit avec la patience.'},
 {ar:'الاستقامة',tr:'Al-Istiqāma', fr:'la constance',min:200, epi:56, desc:'La constance dans l’effort est le secret de la réussite.'},
 {ar:'النور',    tr:'An-Nūr',      fr:'la lumière',  min:300, epi:84, desc:'La connaissance est la lumière qui dissipe les ténèbres de l’ignorance.'},
];
/* Un rang demande des points ET un nombre d'épis (Myriam, 24/11 : « points ET épi minimum »). C'est le MEILLEUR épi qui compte,
   jamais l'épi du jour : une absence retire déjà 15 % des points (ABSENCE_TAUX) — si l'épi en cours comptait aussi, un seul jour
   manqué ferait redescendre deux fois. Les élèves d'avant n'ont pas de record écrit : il se déduit de l'épi du jour, de celui d'avant
   une absence en attente et des badges de série. Barème relevé le 27/11 et appliqué à TOUS : aucun rang n'est mémorisé comme acquis.
   (journal : constance.js · le rang demande des épis) */
const SERIE_BADGES=[[360,'serie360'],[120,'serie120'],[30,'serie30'],[7,'serie7'],[3,'serie3']];
function meilleureSerie(){
  var m=Math.max(S.serieMax||0, S.streak||0, S._streakAvantMiss||0), b=S.badges||{};
  for(var i=0;i<SERIE_BADGES.length;i++){ if(b[SERIE_BADGES[i][1]]){ m=Math.max(m,SERIE_BADGES[i][0]); break; } }
  return m;
}
function noterSerieMax(){ var m=meilleureSerie(); if((S.serieMax||0)<m) S.serieMax=m; }   // écrit AVEC l'épi : avant qu'une absence ne le remette à zéro
/* Le rang suit la série EN COURS (Myriam, 19/12 : la série retombée à 1 laissait Al-Muthābara). Seule exception : un Ghufrān encore
   utilisable garde la série d'avant l'absence — le rang ne bouge pas tant que l'élève peut la sauver. meilleureSerie() reste le
   record (badges, carte) mais ne fixe plus le rang. (journal : constance.js · le rang suit la série en cours) */
function serieCourante(){
  var s=S.streak||0;
  if((S.pendingMiss||0)>0&&typeof S._streakAvantMiss==='number'&&(S.pendingMiss<=GHUF_MAX_JOURS)&&(S.ghufLeft||0)>=S.pendingMiss)
    return S._streakAvantMiss+(S.lastDay===today()?Math.max(1,s):0);   // ce que useGhufran rendrait
  return s;
}
function rankFor(score,serie){
  score=Math.max(0,score||0); serie=Math.max(0,(serie===undefined?serieCourante():serie)||0); var idx=0;
  for(var i=0;i<RANKS.length;i++){ if(score>=RANKS[i].min&&serie>=(RANKS[i].epi||0))idx=i; }
  var cu=RANKS[idx], nx=RANKS[idx+1], prog=100;
  if(nx){   // la jauge avance au rythme du MOINS avancé des deux : les points ou les épis
    var pp=(score-cu.min)/(nx.min-cu.min), pe=(serie-(cu.epi||0))/((nx.epi||0)-(cu.epi||0));
    prog=Math.round(Math.max(0,Math.min(1,pp,pe))*100);
  }
  return {idx:idx, rank:cu, next:nx, prog:prog};
}
/* La lumière de la lanterne (mishkât, 24:35), une couleur par rang (Myriam, 29/11) : les teintes des cartes joueur,
   éclaircies pour se voir sur le fond sombre comme sur le clair.
   1 rouge · 2 orange · 3 jaune · 4 vert · 5 bleu · 6 bleu foncé · 7 violet */
const RANK_COLORS=['#e0404f','#f08a24','#f5cf3a','#3fa662','#3c95de','#4555cc','#9a52cf'];
function lampSVG(color,size){
  size=size||20;
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 32 32">'+
    '<rect x="13" y="2.5" width="6" height="2.6" rx="1.2" fill="'+color+'"/>'+
    '<path d="M16 6c-4.6 0-7.5 3.4-7.5 8.2 0 4 2.2 7 4.6 8.3h5.8c2.4-1.3 4.6-4.3 4.6-8.3C23.5 9.4 20.6 6 16 6z" fill="none" stroke="'+color+'" stroke-width="2.1"/>'+
    '<path d="M16 10.2c2 2.2 3 3.9 3 5.6a3 3 0 0 1-6 0c0-1.7 1-3.4 3-5.6z" fill="'+color+'"/>'+
    '<path d="M11.5 24.6h9l1 2.9h-11z" fill="'+color+'"/></svg>';
}
function updRankBadge(){
  try{
    var rf=rankFor(S.consScore), c=RANK_COLORS[rf.idx]||RANK_COLORS[0];
    var l=document.getElementById('st-lamp');
    if(l){ l.innerHTML=lampSVG(c,23); l.style.filter=rf.idx>=6?'drop-shadow(0 0 6px '+c+')':(rf.idx>=5?'drop-shadow(0 0 3px '+c+')':''); }
  }catch(e){}
}
function rankTrackHTML(){ // le tracé seul (points + remplissage) — réutilisable, imbriqué ou non
  var rf=rankFor(S.consScore), cur=rf.idx, dots='';
  for(var i=0;i<7;i++){
    var reached=(i<=cur), isCur=(i===cur), last=(i===6);
    var c=reached?RANK_COLORS[i]:'#4A403A';
    var sz=last?22:15; // le rang courant garde la même taille : seule sa lumière le distingue
    var sh=isCur?';box-shadow:0 0 0 3px rgba(232,169,79,.3),0 0 14px 3px rgba(244,208,137,.75)':(last&&reached?';box-shadow:0 0 8px '+c:'');
    dots+='<i onclick="event.stopPropagation();rankInfo('+i+')" style="width:'+sz+'px;height:'+sz+'px;background:'+c+sh+'">'+((last&&!reached)?repereSL(true,'rep-rang'):'')+'</i>';
  }
  // la progression fine au sein du rang est fondue dans le remplissage du chemin : plus de petite barre
  // ni de légende à part (journal : constance.js · le chemin des rangs)
  var fill=Math.min(100,Math.max(4,Math.round((cur+(rf.prog||0)/100)/6*100)));
  return '<div class="rbar-track"><div class="rbar-line"></div><div class="rbar-fill" style="width:'+fill+'%"></div><div class="rbar-dots">'+dots+'</div></div>';
}
function rankBarHTML(){ // le chemin des 7 rangs, النية → النور — avec son en-tête (écran de fin de leçon, fond sombre)
  return '<div class="rbar"><div class="rbar-head"><span>TA CONSTANCE</span><span>OBJECTIF : النور</span></div>'+rankTrackHTML()+'</div>';
}
function fillFinishConstance(){ // écran de fin fusionné : la barre des 7 rangs de constance
  var r=document.getElementById('fin-rank'); if(r)r.innerHTML=rankBarHTML();
  var v=document.getElementById('fin-verse'); if(v)v.innerHTML='';
}
/* Les trois cases de fin, les mêmes partout (fin de leçon, bilan, révision) :
   réussite · graines · assiduité (journal : constance.js · les trois cases de fin). */
const ICO_COCHE_FIN='<svg viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
const ICO_GRAIN_FIN='<svg viewBox="0 0 24 24" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9"/><path d="M12 9c0-3 2-5 5-5 0 3-2 5-5 5z"/><path d="M12 13c0-3-2-5-5-5 0 3 2 5 5 5z"/><path d="M12 15c0-3 2-5 5-5 0 3-2 5-5 5z"/></svg>';
const ICO_EPI_FIN='<svg viewBox="0 0 24 24" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V8"/><path d="M12 8c0-2.6 1.6-4.6 4-5 0 2.6-1.6 4.6-4 5z"/><path d="M12 12c0-2.6-1.6-4.6-4-5 0 2.6 1.6 4.6 4 5z"/><path d="M12 16c0-2.6 1.6-4.6 4-5 0 2.6-1.6 4.6-4 5z"/><path d="M12 20c0-2.6-1.6-4.6-4-5 0 2.6 1.6 4.6 4 5z"/></svg>';
function caseHTML(cl,ic,lab,val){
  return '<div class="case '+cl+'"><div class="case-in">'+
    '<div class="ic">'+ic+'</div><div class="lab">'+lab+'</div><div class="val">'+val+'</div></div></div>';
}
function fillFinishCases(pct,graines){
  try{ if(typeof rappelNoterFin==='function')rappelNoterFin(); }catch(x){}   // un écran de fin s'ouvre : le retour qui suit est une FIN (rappels.js)
  var e=document.getElementById('fin-cases'); if(!e)return;
  var j=S.streak||0;
  /* Gain nul : pas de case Graines (décision de Myriam), règle générale — un examen raté non plus.
     Deux cases tiennent sans retouche CSS (.cases est un flex, .case porte flex:1). */
  var boites=[caseHTML('c-reus',ICO_COCHE_FIN,'Réussite',pct+' %')];
  if(graines>0)boites.push(caseHTML('c-grain',ICO_GRAIN_FIN,'Graines','+'+graines));
  boites.push(caseHTML('c-assid',ICO_EPI_FIN,'Assiduité',j+' j'));
  e.innerHTML='<div class="cases">'+boites.join('')+'</div>';
  // Le grand pourcentage seul ne coexiste pas avec la case qui dit la même chose.
  var fs=document.querySelector('#finish .fin-score'); if(fs)fs.style.display='none';
}
function _dayNum(x){ if(!x)return 0; var p=x.split('-'); return Math.round(Date.UTC(+p[0],(+p[1])-1,+p[2])/864e5); }
function daysGap(a,b){ return _dayNum(b)-_dayNum(a); }
/* L'absence se lit aussi sur S.lastDay (le dernier jour VALIDÉ), pas seulement sur consDay (le dernier jour où l'app
   s'est ouverte) : qui ouvre l'app chaque jour sans rien terminer garde consDay à jour, et le jour manqué ne
   s'annonçait qu'APRÈS la leçon — la série était déjà repassée à 1 sans qu'on ait proposé le Ghufrān.
   Idempotent ; ne fait rien sans série à protéger. (journal : constance.js · l'absence lue sur lastDay) */
function detecterAbsence(){
  if(!S.lastDay||!(S.streak>0)||S.lastDay>=yesterday())return false;
  var g=Math.max(0,daysGap(S.lastDay,today())-1);
  if(g<=(S.pendingMiss||0))return false;
  S.pendingMiss=g;
  if(typeof S._streakAvantMiss!=='number')S._streakAvantMiss=S.streak;   // la série à rendre si le Ghufrān est utilisé
  return true;
}
function rollConstance(){
  var t=today(), mk=t.slice(0,7);
  if(typeof S.consScore!=='number')S.consScore=0;
  if(typeof S.ghufLeft!=='number')S.ghufLeft=2;
  if(S.ghufMonth!==mk){ S.ghufMonth=mk; S.ghufLeft=2; }              // recharge mensuelle
  detecterAbsence();
  if(!S.consDay){ S.consDay=t; S.consFlags={}; saveLocal(); return; }
  if(S.consDay!==t){
    var missed=daysGap(S.consDay,t)-1;                               // jours pleins sautés
    if(missed>0)S.pendingMiss=(S.pendingMiss||0)+missed;
    S.consDay=t; S.consFlags={};
  }
  /* ⚠️ saveLocal, pas save : tout ce qu'écrit cette fonction se redéduit de la date ; save() rajeunirait
     S._ts à chaque chargement et ferait gagner l'état le plus pauvre. Le score passe par bumpConstance(). */
  saveLocal();
}
/* L'objectif quotidien : les minutes réelles (lecteur ouvert, page visible) remplissent l'anneau du
   Profil, et l'objectif atteint valide l'épi du jour. S.lastDay = le dernier jour validé. */
let feteJourPending=false;   // l'écran « 7 épis » se montre après la leçon où l'objectif est tombé
/* Les graines, monnaie d'Alaq (2:261) : 10 par leçon ou révision, +5 sans faute, +10 à l'objectif.
   ⛔ Elles n'achètent jamais de cœurs : racheter son erreur, c'est apprendre à payer pour se tromper. */
const GRAINES={lecon:10,sansFaute:5,objectif:10};
function gagnerGraines(n){ if(!(n>0))return 0; S.graines=(S.graines||0)+n; save(); return n; }
function objMinutes(){ var t=today(); if(S.objDay!==t){S.objDay=t;S.objMin=0;S.objSec=0;} return S.objMin||0; }
function objGoal(){ var m=parseInt((S.onb&&S.onb.objectif)||'',10); return (m>=5)?m:10; }  // 10 min par défaut
function objAddSec(sec){
  var avant=objMinutes()>=objGoal();          // objMinutes remet aussi les compteurs à zéro au changement de jour
  S.objSec=(S.objSec||0)+sec;
  if(S.objSec>=60){ S.objMin=(S.objMin||0)+Math.floor(S.objSec/60); S.objSec%=60;
    save(); }                                 // on n'écrit qu'à la minute pleine, pas d'upsert toutes les 15 s
  if(!avant&&(S.objMin||0)>=objGoal())objFete();
}
/* validerJour : le seul endroit qui fait avancer S.streak (useGhufran la restaure, acceptMiss la remet à zéro). Le jour se valide à l'objectif atteint OU à une
   leçon/révision terminée : qui pratique ne perd jamais sa série. */
function validerJour(){
  var t=today(), y=yesterday();
  /* Un jour déjà validé ne vaut jamais 0 : acceptMiss a pu remettre la série à zéro APRÈS la leçon du jour.
     (journal : constance.js · l'épi resté à 0 après une leçon) */
  if(S.lastDay===t){
    if(S.streak>0)return false;
    S.streak=1; noterSerieMax(); feteJourPending=true; return true;
  }
  /* Le filet : pendingMiss est aussi alimenté depuis S.lastDay, sinon une élève qui ouvre l'app sans rien
     terminer perdait sa série en silence ; maybeGhufranPrompt le proposera, useGhufran sait la rendre après coup.
     ⚠️ Si consDay et lastDay sont tous deux en retard, le compte peut être trop haut, jamais trop bas.
     (journal : constance.js · le filet de la série) */
  if(S.lastDay&&S.lastDay!==y){
    var _gJ=Math.max(0,daysGap(S.lastDay,t)-1);
    if(_gJ>0){ S.pendingMiss=Math.max(S.pendingMiss||0,_gJ); S._streakAvantMiss=S.streak; S._casseJour=t; }
  }
  S.streak=(S.lastDay===y)?S.streak+1:1; S.lastDay=t; noterSerieMax();
  feteJourPending=true;                       // l'écran « 7 épis » se montrera à la fin de l'exercice
  try{checkBadges({});}catch(e){}             // les badges de série (3/7/30…) tombent au bon moment
  return true;
}
/* Une réussite ne s'annonce jamais par un message en bas de l'écran (Myriam, 01/11) : l'épi planté se montre sur l'écran
   des 7 épis, après la fin de leçon (journal : constance.js · plus aucun message de réussite en bas). */
function objFete(){
  validerJour();
  save();
  try{refreshStats();}catch(e){}
}
function objRingHTML(){ // l'anneau, SEUL, entre la carte du rang et « Ton parcours »
  var m=objMinutes(), g=objGoal(), ok=m>=g, C=2*Math.PI*50, off=C*(1-Math.min(1,m/g));
  return '<div class="obj-ring"><div class="anneau'+(ok?' fete':'')+'" title="Objectif quotidien : '+g+' min — se règle dans Paramètres">'+
    '<svg viewBox="0 0 118 118"><circle class="fond" cx="59" cy="59" r="50"/>'+
    '<circle class="prog" cx="59" cy="59" r="50" style="stroke-dasharray:'+C.toFixed(1)+';stroke-dashoffset:'+off.toFixed(1)+'"/></svg>'+
    (ok?'<div class="mn"><b>✓</b><small>'+m+' min</small></div>'+icoImg('tb-epi','obj-epi')
       :'<div class="mn">'+m+'<small>/ '+g+' min</small></div>')+
    '</div></div>';
}
function bumpConstance(kind){
  rollConstance();
  var f=S.consFlags||(S.consFlags={});
  if(!f.came){ S.consScore=(S.consScore||0)+3; f.came=1; }           // venir = constance (50%)
  if(kind==='revise'&&!f.revised){ S.consScore+=2; f.revised=1; }    // révision (30%)
  if(kind==='learn'&&!f.learned){ S.consScore+=1; f.learned=1; }     // apprentissage (20%)
  save();
}
/* Ghufrān غفران : gel de série activé par l’élève (2/mois, jamais à vendre) */
const GHUF_MAX_JOURS=2; // un Ghufrān par jour manqué, deux jours au plus ; au-delà, aucun rattrapage (Myriam, 09/12)
let _ghufReporte=false;   // « plus tard » : la proposition ne revient pas avant la prochaine ouverture de l'app
function maybeGhufranPrompt(){
  try{ if(detecterAbsence())saveLocal(); }catch(e){}   // l'état peut venir d'arriver du nuage : on relit l'absence avant de décider
  if(!(S.pendingMiss>0)) return;
  if(_ghufReporte) return;
  if(document.getElementById('ghufModal')) return;
  var m=document.createElement('div'); m.className='finish on'; m.id='ghufModal';
  /* Un Ghufrān par jour manqué (2 jours : 2 Ghufrān), 2 par mois ; 3 jours, ou pas assez de Ghufrān : la série repart à zéro.
     L’écran qui propose un Ghufrān : un titre et des boutons, pas de texte (la définition vit dans Progrès). */
  var perdu = S.pendingMiss>GHUF_MAX_JOURS || (S.ghufLeft||0)<S.pendingMiss;
  if(perdu){
    /* Le rang perdu est annoncé avant le bouton, et calculé ici, avant acceptMiss() : après, l'ancien
       rang n'est plus lisible. Trois cas, trois phrases vraies : on redescend, on garde son rang de
       justesse, ou on est déjà au premier (journal : constance.js · le rang perdu est dit). */
    var r=retrogradation();
    var P='<p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:var(--muted)">';
    var ligne = r.perdu
      ? P+'Tu redescends au rang<br><b style="color:var(--gold);font-size:17px">'+
        RANKS[r.vers].tr+'</b> \u00b7 '+RANKS[r.vers].fr+'</p>'
      : (r.avant>0
         ? P+'Tu gardes le rang <b style="color:var(--gold)">'+RANKS[r.avant].tr+
           '</b> \u2014 de justesse.</p>'
         : P+'Tu es au premier rang : il n\u2019y a rien \u00e0 redescendre.</p>');
    m.innerHTML='<div style="max-width:340px;width:100%;margin:0 auto;text-align:center;position:relative">'+
      icoEcran('ecran-pousse','width:96px;height:auto;margin:0 auto')+
      '<h2 style="margin:6px 0 10px">Ta s\u00e9rie repart \u00e0 z\u00e9ro</h2>'+
      ligne+
      '<button class="cbtn" onclick="acceptMiss()">JE REPRENDS AUJOURD\u2019HUI</button>'+
      '</div>';
    document.body.appendChild(m); return;
  }
  m.innerHTML='<div style="max-width:340px;width:100%;margin:0 auto;text-align:center;position:relative">'+
    icoEcran('ecran-ghufran','width:104px;height:auto;margin:0 auto')+
    '<h2 style="margin:6px 0 18px">Tu as manqu\u00e9 '+S.pendingMiss+' jour'+(S.pendingMiss>1?'s':'')+'</h2>'+
    '<button class="cbtn" onclick="useGhufran()">Utiliser '+(S.pendingMiss>1?S.pendingMiss:'un')+' Ghufr\u0101n</button>'+
    '<button class="cbtn" style="background:var(--panel2);color:var(--cream);border:1px solid var(--line);margin-top:8px" onclick="acceptMiss()">Non, j\u2019assume</button>'+
    '<button class="cbtn" style="background:none;color:var(--muted);border:none;margin-top:4px;box-shadow:none" onclick="ghufPlusTard()">Décider plus tard</button>'+
    '</div>';
  document.body.appendChild(m);
}
/* Décider plus tard : rien n'est tranché, la série reste rattrapable — le bouton du Profil (colombes) propose le Ghufrān tant qu'il sert. */
function ghufPlusTard(){ _ghufReporte=true; closeGhufran(); }
/* Un Ghufrān peut-il servir MAINTENANT ? Une série à compléter, des Ghufrān en réserve, et l'absence dans la limite. */
function ghufranUtilisable(){
  try{ detecterAbsence(); }catch(e){}
  var m=S.pendingMiss||0;
  return m>0 && m<=GHUF_MAX_JOURS && (S.ghufLeft||0)>=m;
}
/* La tuile 🕊️ de Progrès explique la règle — l'écran qui propose un Ghufrān, lui, reste muet */
function showGhufranInfo(){
  /* une popup, jamais un écran plein (Myriam, 11/12, LOT 3) : le compte du mois, la règle en trois lignes, la phrase de fin */
  var m=document.getElementById('ghufInfoModal');
  if(!m){ m=document.createElement('div'); m.className='ghi-voile'; m.id='ghufInfoModal'; document.body.appendChild(m);
    m.onclick=function(e){ if(e.target===m)m.classList.remove('on'); }; }
  var n=typeof S.ghufLeft==='number'?S.ghufLeft:2;
  m.innerHTML='<div class="ghi-pop" role="dialog" aria-label="Le Ghufr\u0101n">'+
    '<button class="ghi-x" onclick="document.getElementById(\'ghufInfoModal\').classList.remove(\'on\')" aria-label="Fermer">\u2715</button>'+
    icoEcran('ecran-ghufran','width:78px;height:auto;margin:0 auto')+
    '<h2 class="ghi-t">Le Ghufr\u0101n <span class="arw">\u063a\u0641\u0631\u0627\u0646</span></h2>'+
    '<p class="ghi-reste">Il te reste <b>'+n+'</b> sur 2 ghufran.</p>'+
    '<ul class="ghi-regles"><li>1 ghufran = 1 jour manqu\u00e9 pardonn\u00e9</li><li>2 ghufran par mois</li>'+
      '<li>'+(GHUF_MAX_JOURS+1)+' jours manqu\u00e9s : ta s\u00e9rie repart \u00e0 z\u00e9ro</li></ul>'+
    '<p class="ghi-fin">La r\u00e9gularit\u00e9 est cl\u00e9 de la r\u00e9ussite.</p>'+
    (ghufranUtilisable()
      ? '<button class="cbtn ghi-use" style="margin-top:14px" onclick="document.getElementById(\'ghufInfoModal\').classList.remove(\'on\');useGhufran()">Utiliser '+(S.pendingMiss>1?S.pendingMiss+' Ghufr\u0101n':'un Ghufr\u0101n')+'</button>'
      : '')+
    '</div>';
  m.classList.add('on');
}
function closeGhufran(){ var m=document.getElementById('ghufModal'); if(m)m.remove(); }
function _progVisible(){ var v=document.getElementById('view-prog'); return v && v.offsetParent!==null; }
/* validerJour a-t-il déjà cassé la série pour CETTE absence ? Vrai dès qu'un jour a été validé depuis la casse (_casseJour),
   même si le Ghufrān n'est accepté que le lendemain ; un état sans marque ne compte que la leçon du jour (vieil état). */
function _casseEnCours(){
  if(typeof S._streakAvantMiss!=='number'||!S.lastDay)return false;
  return S._casseJour ? S.lastDay>=S._casseJour : S.lastDay===today();
}
function useGhufran(){
  var m=S.pendingMiss||0; if(m<=0){ closeGhufran(); return; }
  if(m>GHUF_MAX_JOURS||(S.ghufLeft||0)<m){ acceptMiss(); return; }  // le plafond est une RÈGLE, pas un affichage
  S.ghufLeft-=m;               // un Ghufrān par jour manqué
  S.pendingMiss=0;
  /* Deux moments pour ce clic : ① avant toute leçon depuis l'absence, le pont par hier suffit ;
     ② après (validerJour a remis la série à 1, le jour même OU la veille) : la série mise de côté + les jours validés depuis.
     (journal : constance.js · Ghufrān rendu après coup · le Ghufrān du lendemain) */
  if(_casseEnCours()) S.streak=S._streakAvantMiss+Math.max(1,S.streak||0);
  else S.lastDay=yesterday();       // pont : la série continue comme si elle était venue
  delete S._streakAvantMiss; delete S._casseJour;
  noterSerieMax(); save(); closeGhufran();
  toast('Ghufr\u0101n utilis\u00e9 — '+(S.ghufLeft||0)+' restant'+((S.ghufLeft||0)>1?'s':'')+' ce mois');
  try{refreshStats();}catch(e){}
  if(_progVisible())renderProg();
}
/* La rétrogradation : chaque jour manqué retire 15 % du score qu'avait l'élève à la casse.
   Linéaire, jamais composé (la sanction est à la hauteur exacte, 6:160) ; un pourcentage et pas un
   montant fixe, car les fourchettes des rangs sont très inégales. Sept jours ramènent à An-Niyya.
   ⚠️ 15 % est mesuré : le plus petit taux qui fait vraiment descendre de rang sur le cas réel de Myriam.
   (journal : constance.js · la rétrogradation en rangs) */
const ABSENCE_TAUX = 0.15;   // du score au moment de la casse, PAR jour manqué
function retrogradation(){
  var m=S.pendingMiss||0;
  var base=Math.max(0,S.consScore||0);
  /* le rang suit aussi la série : « avant » avec la série d'avant l'absence, « vers » avec celle qui reste après (acceptMiss) */
  var serieAvant=Math.max(S.streak||0, S._streakAvantMiss||0);
  var serieApres=_casseEnCours()?Math.max(1,S.streak||0):((S.lastDay===today())?1:0);
  var avant=rankFor(base,serieAvant).idx;
  /* linéaire : chaque jour retire la MÊME part, jamais une part de ce qui reste */
  var score=Math.max(0, Math.round(base*(1-ABSENCE_TAUX*m)));
  var vers=rankFor(score,serieApres).idx;
  return {m:m, avant:avant, vers:vers, score:score, perdu:vers<avant};
}
function acceptMiss(){
  var r=retrogradation();
  noterSerieMax();   // le record est écrit AVANT que l'absence remette l'épi à zéro
  S.consScore=Math.max(0,r.score);
  /* les jours validés depuis l'absence comptent déjà (la leçon du jour, ou celle de la veille si l'élève tranche le lendemain) */
  S.streak=_casseEnCours()?Math.max(1,S.streak||0):((S.lastDay===today())?1:0); S.pendingMiss=0; delete S._streakAvantMiss; delete S._casseJour;
  /* L'absence est TRANCHÉE : un pont jusqu'à hier, comme useGhufran, mais série à 0. Sans lui, la leçon du jour revoyait
     le même trou depuis lastDay : second Ghufrān, seconde rétrogradation (journal : constance.js · le Ghufrān redemandé après la leçon) */
  if(S.lastDay&&S.lastDay!==today())S.lastDay=yesterday();
  save();
  closeGhufran(); if(_progVisible())renderProg();
}
/* Le passage de minuit : sur iPhone l'app n'est jamais rechargée, elle est mise en veille. Le jour est
   revérifié à chaque reprise (visibilitychange, focus) et chaque minute ; idempotent tant que la date locale ne change pas. */
function majJour(){
  if(S.heartDay===today())return false;
  S.hearts=HEARTS_MAX;S.heartDay=today();S.bigNext=0;saveLocal(); // recharge quotidienne : elle se rejoue sur chaque appareil, elle ne date pas la progression
  try{rollConstance();}catch(e){}
  var a=document.getElementById('st-hearts');if(a)a.textContent=S.hearts;
  var b=document.getElementById('p-hearts');if(b)b.textContent=S.hearts;
  return true;
}
/* Un jour déjà validé ne vaut jamais 0 : répare l'état laissé par l'ancien acceptMiss (l'épi resté à 0 après 9 min, Myriam 03/11).
   Rejouée avec le roulement du jour : le nuage peut rapporter un état à 0 après le chargement. */
function repareSerie(){
  if(S.lastDay!==today()||S.streak>0)return false;
  S.streak=1; saveLocal();
  try{refreshStats();}catch(e){}
  return true;
}
majJour(); repareSerie();
badgesAttendre(); // un badge gagné mais pas vu (app fermée trop tôt) revient au lancement
document.addEventListener('visibilitychange',function(){ if(!document.hidden)majJour(); });
window.addEventListener('focus',function(){ majJour(); repareSerie(); });
setInterval(function(){ majJour(); repareSerie(); },60000);
try{rollConstance();}catch(e){}
// Migration unique vers les 7 vies : les anciennes sauvegardes (5 cœurs) sont remontées à 7
(function(){ if(!S.v7){S.v7=1;S.hearts=HEARTS_MAX;S.heartDay=today();saveLocal();} })();
