/* constance.js — la régularité de l'élève et ses récompenses.
   · les rangs (7 stations, النية → النور ; 50 % constance · 30 % révision · 20 % apprentissage) :
     RANKS, rankFor, RANK_COLORS, lampSVG, updRankBadge, rankTrackHTML / rankBarHTML
     (leurs modales, showRank / rankInfo / showSucces, sont dans ui/parametres.js) ;
   · les succès : BADGES, SUCCES_DESC, ecussonHTML, confettiBurst, award, badgesAttendre, badgeSuivant, badgeVu, checkBadges ;
   · les graines : GRAINES, gagnerGraines ;
   · l'objectif du jour : objMinutes, objGoal, objAddSec, objFete, objRingHTML ;
   · la série : today / yesterday / _dayNum / daysGap / _addDays (heure locale), validerJour,
     feteJourPending, et l'écran des 7 épis (showStreak, streakPrecharger, streakRecite, streakContinue) ;
   · le Ghufrān : GHUF_MAX_JOURS, maybeGhufranPrompt, showGhufranInfo, closeGhufran, useGhufran,
     division, perteDivision, acceptMiss ;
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
   S, HEARTS_MAX, save, saveLocal, unitValidated, uniteDeLaFatiha (progression.js) · UNITS (donnees.js)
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
  /* La récitation de 2:261 est l'exception quotidienne. Le haut-parleur
     manuel, une sortie ou la mise en veille annulent le départ différé. */
  clearTimeout(_streakDepart);
  const gen=_sndGen;
  if(!document.hidden)_streakDepart=setTimeout(function(){
    if(gen!==_sndGen||document.hidden||!document.getElementById('streak').classList.contains('on'))return;
    try{ streakRecite(); }catch(e){}
  },420);
}
/* Le verset 2:261 porte le numéro continu 268. La copie locale de Ḥuṣarī
   et le flux de repli correspondent à la même prise. Les autres voix
   conservent leur propre flux et leurs propres repères. */
let _streakA=null, _streakUrl='', _streakDepart=0;
function streakPrecharger(){
  try{
    const v=qariCur(), url=v.id==='ar.husary'?'audios-app-alaq/recit/ar.husary/268.mp3':qariUrlCdn(v,268);
    if(_streakA&&_streakUrl===url&&!_streakA.error&&
       (!_streakA.getAttribute||_streakA.getAttribute('src')===url))return;
    // Au geste « Continuer », réserver le lecteur déjà autorisé sur iOS.
    // Le même élément jouera après le semis, sans nouveau geste.
    _streakA=typeof audioBeni==='function'?audioBeni(url):new Audio(url);
    _streakA.preload='auto'; _streakUrl=url;
    try{_streakA.load();}catch(e){}
  }catch(e){ _streakA=null; _streakUrl=''; }
}
function streakInterrompre(){
  clearTimeout(_streakDepart);
  if(_streakA&&_curAudio===_streakA){
    _streakA.onended=_streakA.onerror=null;
    stopAudio();
    try{serieMotsArret();}catch(e){}
    spkOff(document.getElementById('streakSpk')?.querySelector('.spk'));
  }
}
function streakRecite(){
  clearTimeout(_streakDepart);
  if(document.hidden)return;
  var b=document.getElementById('streakSpk');
  if(_curAudio&&_curAudio===_streakA&&!_curAudio.paused){ streakInterrompre(); return; }
  stopAudio();
  streakPrecharger();
  var a=_streakA;
  if(!a){toast('Récitation indisponible sans connexion');return;}
  var gen=_sndGen, flux=qariUrlCdn(qariCur(),268);
  _curAudio=a;
  spkOn(b&&b.querySelector('.spk'));
  function actif(){return gen===_sndGen&&_curAudio===a;}
  function fin(){
    if(!actif())return;
    a.onended=a.onerror=null;
    _curAudio=null;
    spkOff(b&&b.querySelector('.spk'));
    try{serieMotsArret();}catch(e){}
  }
  function lancer(url){
    // L'événement error et le rejet de play() peuvent viser le même essai.
    function echec(err){
      if(!actif()||url!==_streakUrl||document.hidden)return;
      if(err&&err.name==='AbortError'){fin();return;}
      if(err&&err.name==='NotAllowedError'){fin();toast('Touche le haut-parleur pour écouter le verset');return;}
      if(url!==flux){
        a.onerror=null;
        a.src=_streakUrl=flux;
        lancer(flux);
        return;
      }
      fin();toast('Récitation indisponible sans connexion');
    }
    globalThis.AlaqEcoute?.lier(a,b);
    a.onended=fin;a.onerror=echec;
    try{ a.currentTime=0; }catch(e){}
    try{
      var p=a.play(); if(p&&p.catch)p.catch(echec);
      if(actif()&&url===_streakUrl)try{serieMotsSuivre(a);}catch(e){}
    }catch(e){echec(e);}
  }
  lancer(_streakUrl);
}
function streakContinue(){
  clearTimeout(_streakDepart);
  if(_streakA&&_streakA===_curAudio)_streakA.onended=_streakA.onerror=null;
  stopAudio();
  _streakA=null; _streakUrl='';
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
      // La clôture Voyage installe ses propres étoiles dans le même tour.
      // Laisser les autres fêtes utiliser leur effet habituel.
      if(t0===null && document.querySelector('#finish.on.voyage-bilan')){cv.remove();return}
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
let retourBadges=null;
function badgesAvantRetour(){
  if(!S.badgesAVoir?.length || _badgeGene())return false;
  retourBadges=S;
  badgesAttendre();
  badgeSuivant();
  return true;
}
function finirBadges(){
  clearInterval(_badgesMinuteur);_badgesMinuteur=null;
  const profil=retourBadges;retourBadges=null;
  if(profil===S)returnFromPlayer();
}
function badgesAttendre(){ if(!_badgesMinuteur)_badgesMinuteur=setInterval(badgeSuivant,400); }
function _badgeGene(){
  if(document.querySelector('.nas-dialog[open]'))return true;
  if(document.querySelector('.finish.on:not(#badgeNeuf)'))return true;
  if(document.getElementById('essaiOral'))return true;   // l'essai du micro n'existe dans la page qu'ouvert
  /* le lecteur du Coran aussi : 3 minutes de lecture valident le jour, et un badge de série ne passe pas par-dessus la lecture */
  const pl=document.getElementById('player'), ob=document.getElementById('onb'), co=document.getElementById('coran'), fl=document.getElementById('film'), dz=document.getElementById('douas'), il=document.getElementById('islam');
  /* le récit de la naissance (src/film/) aussi : un badge ne passe pas par-dessus l'histoire ; ni sous les douas ou les piliers et la prière (posés en fin de page) */
  return !!((pl&&pl.classList.contains('on'))||(ob&&ob.classList.contains('on'))||(co&&co.classList.contains('on'))||(fl&&fl.classList.contains('on'))||(dz&&dz.classList.contains('on'))||(il&&il.classList.contains('on')));
}
function badgeSuivant(){
  const file=S.badgesAVoir||[];
  const m0=document.getElementById('badgeNeuf');
  if(m0&&m0.classList.contains('on'))return;
  if(!file.length){ finirBadges(); return; }
  if(_badgeGene())return;
  if(file[0].indexOf('fete:')===0){ peindreFete(m0,file[0],file.length-1); return; }
  const b=BADGES.find(x=>x[0]===file[0]);
  if(!b){ file.shift(); save(); return; }
  let m=m0;
  if(!m){ m=document.createElement('div'); m.className='finish'; m.id='badgeNeuf'; document.body.appendChild(m); }
  if(window.voyageSucces && window.voyageSucces.coffre(m,file))return;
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
  try{ return unitValidated(11) && UNITS.every((U,u)=>!uniteDeLaFatiha(U)||!U.ready||!U.letters||!U.letters.length||unitValidated(u)); }catch(e){ return false; }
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
  if(S.badgesAVoir?.length)badgeSuivant();
  else finirBadges();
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
/* Les anciens seuils en points ne servent qu’à la migration. */
const SERIE_BADGES=[[360,'serie360'],[120,'serie120'],[30,'serie30'],[7,'serie7'],[3,'serie3']];
function meilleureSerie(){
  var m=Math.max(S.serieMax||0, S.streak||0, S._streakAvantMiss||0), b=S.badges||{};
  for(var i=0;i<SERIE_BADGES.length;i++){ if(b[SERIE_BADGES[i][1]]){ m=Math.max(m,SERIE_BADGES[i][0]); break; } }
  return m;
}
function noterSerieMax(){ var m=meilleureSerie(); if((S.serieMax||0)<m) S.serieMax=m; }   // écrit AVEC l'épi : avant qu'une absence ne le remette à zéro
// Le jour du déploiement est le premier jour de grâce des anciens comptes.
const DIVISION_DEPART='2026-12-25';
function division(){
  if(!S.division){
    var idx=0, record=meilleureSerie();
    RANKS.forEach(function(r,i){if(record>=r.epi && (S.consScore||0)>=r.min)idx=i;});
    S.division={idx:idx,sommet:idx,jour:S.lastDay||'',semaines:0};
  }
  return S.division;
}
function absenceDivision(date){
  var j=division().jour;
  return j?Math.max(0,daysGap(j<DIVISION_DEPART?DIVISION_DEPART:j,date)-1):0;
}
function cranDivision(date){
  return Math.min(7,Math.max(0,absenceDivision(date)-7*division().semaines));
}
function perteDivision(){
  var d=division();
  return Math.max(0,Math.min(d.idx,Math.floor(absenceDivision(today())/7)-d.semaines));
}
function descendreDivision(){
  var d=division(), perte=perteDivision();
  if(!perte)return;
  if(!d.avant)d.avant=d.idx;
  d.idx-=perte;
  d.semaines+=perte;
  d.base=0;
}
function avancerDivision(){
  var d=division(), n=S.streak||0;
  d.jour=S.lastDay; d.semaines=0;
  if(d.idx<d.sommet){
    while(d.idx<d.sommet && n-(d.base||0)>=7){d.idx++;d.base=(d.base||0)+7;}
  }
  while(d.idx<6 && n>=RANKS[d.idx+1].epi)d.idx++;
  d.sommet=Math.max(d.sommet,d.idx);
}
function rankFor(){
  var d=division(), idx=d.idx, next=RANKS[idx+1], retour=idx<d.sommet;
  var n=Math.max(0,(S.streak||0)-(retour?(d.base||0):0)), cible=retour?7:next?next.epi:0;
  return {idx:idx,rank:RANKS[idx],next:next,retour:retour,n:n,cible:cible,
    prog:cible?Math.min(100,Math.round(100*n/cible)):100};
}
const RANK_COLORS=['#e0404f','#f08a24','#f5cf3a','#3fa662','#3c95de','#4555cc','#9a52cf'];
// Globe D. La couleur vient du rang de l’élève, indépendamment de l’unité affichée.
// Un jeu de dégradés par globe évite que les sept rangs héritent de la première teinte.
let numeroGlobe = 0;
function lampSVG(color, size=20, filter='none', nom='Division'){
  const id='dv-globe-'+(++numeroGlobe);
  const i=RANK_COLORS.indexOf(color);
  // Émail et verre, du reflet au bord. Les montures restent en or.
  const [haut,ombre,reflet,email,bord,coeur,lumiere,verre]=[
    ['#ff8065','#ae2038','#ffb683','#ff6560','#d43446','#fff9c5','#ffd878','#ff8852'],
    ['#ffb250','#b5490b','#ffdd8f','#ff922b','#df6110','#fffac8','#ffe588','#ffae3c'],
    ['#ffea62','#bb7807','#fff8a4','#ffdc31','#e39a08','#fffeda','#fff7a4','#ffe530'],
    ['#70e39c','#0a684d','#b0ffb3','#38ce88','#0c895c','#eeffce','#acff92','#46e692'],
    ['#78ddff','#1255a6','#a6f3ff','#45bcff','#1777d4','#e4fdff','#9befff','#4fceff'],
    ['#849dff','#282b93','#b2caff','#616bff','#3737af','#f1f5ff','#b1caff','#758bff'],
    ['#ce83ff','#681d9d','#efb6ff','#bc67ff','#9039c5','#fff1ff','#ebbeff','#d082ff']
  ][i] || Array(8).fill(color);
  return `<svg class="fanous dv-lamp" width="${size}" height="${size}" style="filter:${filter}" viewBox="-1.53 -2.65 99.06 123.82" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${nom}">
<defs>
<linearGradient id="${id}-or" x1=".19" x2=".64" y1="0" y2="1"><stop stop-color="#fff1a7"/><stop offset=".53" stop-color="#ffd162"/><stop offset="1" stop-color="#ee9126"/></linearGradient>
<linearGradient id="${id}-rubis" x1=".19" x2=".64" y1="0" y2="1"><stop stop-color="${haut}"/><stop offset=".53" stop-color="${color}"/><stop offset="1" stop-color="${ombre}"/></linearGradient>
<linearGradient id="${id}-corail" x1=".19" x2=".64" y1="0" y2="1"><stop stop-color="${reflet}"/><stop offset=".53" stop-color="${email}"/><stop offset="1" stop-color="${bord}"/></linearGradient>
<radialGradient id="${id}-globe" cx=".49" cy=".51" r=".6"><stop stop-color="#fffef0"/><stop offset=".18" stop-color="${coeur}"/><stop offset=".42" stop-color="${lumiere}"/><stop offset=".72" stop-color="${verre}"/><stop offset="1" stop-color="${email}"/></radialGradient>
</defs>
<circle cx="48" cy="15" r="9" stroke="url(#${id}-or)" fill="none" stroke-width="7"/>
<path d="M48 16C58 27 70 23 71 39H25C26 23 38 27 48 16" fill="url(#${id}-corail)"/>
<path d="M24 39C5 51 3 82 26 96H70C93 82 91 51 72 39Z" fill="url(#${id}-rubis)"/>
<path d="M27 40C7 54 8 82 29 94H67C88 82 89 54 69 40Z" fill="url(#${id}-globe)"/>
<path d="M22 64Q23 56 29 51" fill="none" stroke="#ffefc0" stroke-linecap="round" stroke-width="4.6"/>
<path d="M24 91Q26 106 48 113Q70 106 72 91" fill="url(#${id}-corail)"/>
<rect x="17.5" y="36" width="61" height="9" rx="4.5" fill="#ca6429"/>
<rect x="17.5" y="33" width="61" height="9" rx="4.5" fill="url(#${id}-or)"/>
<path d="M23.5 35.6h17.69" fill="none" stroke="#fff5ba" stroke-linecap="round" stroke-width="2.8"/>
<rect x="18" y="93" width="60" height="9" rx="4.5" fill="#ca6429"/>
<rect x="18" y="90" width="60" height="9" rx="4.5" fill="url(#${id}-or)"/>
<path d="M24 92.6h17.4" fill="none" stroke="#fff5ba" stroke-linecap="round" stroke-width="2.8"/>
<circle cx="48" cy="110" r="6" fill="url(#${id}-or)"/>
</svg>`;
}
function updRankBadge(){
  if(window.__ciel2 && window.__ciel2.lanterne){window.__ciel2.lanterne();return;}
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
// consDay date une visite. Seul un jour réellement validé peut commencer une série.
function sansPremierJour(){
  return !S.lastDay && !(S.streak>0) && !(S._streakAvantMiss>0);
}
function rollConstance(){
  var t=today(), mk=t.slice(0,7);
  if(typeof S.consScore!=='number')S.consScore=0;
  if(typeof S.ghufLeft!=='number')S.ghufLeft=2;
  if(S.ghufMonth!==mk){ S.ghufMonth=mk; S.ghufLeft=2; }              // recharge mensuelle
  if(sansPremierJour() && S.pendingMiss>0)S.pendingMiss=0; // anciennes visites sans pratique
  division();
  if(!S.consDay){ S.consDay=t; S.consFlags={}; saveLocal(); return; }
  if(S.consDay!==t){
    var missed=S.lastDay?daysGap(S.lastDay,t)-1:0;                               // jours pleins sautés
    if(missed>0&&!sansPremierJour())S.pendingMiss=Math.max(S.pendingMiss||0,missed);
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
  descendreDivision();
  if(sansPremierJour() && S.pendingMiss>0)S.pendingMiss=0;
  var t=today(), y=yesterday();
  /* Un jour déjà validé ne vaut jamais 0 : acceptMiss a pu remettre la série à zéro APRÈS la leçon du jour.
     (journal : constance.js · l'épi resté à 0 après une leçon) */
  if(S.lastDay===t){
    if(S.streak>0)return false;
    S.streak=1; noterSerieMax(); avancerDivision(); feteJourPending=true; return true;
  }
  /* Le filet : pendingMiss est aussi alimenté depuis S.lastDay, sinon une élève qui ouvre l'app sans rien
     terminer perdait sa série en silence ; maybeGhufranPrompt le proposera, useGhufran sait la rendre après coup.
     ⚠️ Si consDay et lastDay sont tous deux en retard, le compte peut être trop haut, jamais trop bas.
     (journal : constance.js · le filet de la série) */
  if(S.lastDay&&S.lastDay!==y){
    var _gJ=Math.max(0,daysGap(S.lastDay,t)-1);
    if(_gJ>0){ S.pendingMiss=Math.max(S.pendingMiss||0,_gJ); S._streakAvantMiss=S.streak; S._casseJour=t; }
  }
  S.streak=(S.lastDay===y)?S.streak+1:1; S.lastDay=t; noterSerieMax(); avancerDivision();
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
var attenteDivision;
function maybeGhufranPrompt(){
  clearTimeout(attenteDivision);
  if(document.getElementById('ghufModal'))return;
  if(document.querySelector('.player.on,#film.on,#onb.on,.finish.on,#coran.on')){
    if(!document.hidden && (S.pendingMiss || perteDivision() || division().avant))
      attenteDivision=setTimeout(maybeGhufranPrompt,500);
    return;
  }
  var chute=perteDivision()||division().avant;
  if(chute)S.pendingMiss=Math.max(7,S.pendingMiss||0);
  if(!(S.pendingMiss>0)) return;
  if(sansPremierJour()){ S.pendingMiss=0; saveLocal(); return; }
  if(document.getElementById('ghufModal')) return;
  var m=document.createElement('div'); m.className='finish on'; m.id='ghufModal';
  /* Un Ghufrān par jour manqué (2 jours : 2 Ghufrān), 2 par mois ; 3 jours, ou pas assez de Ghufrān : la série repart à zéro.
     L’écran qui propose un Ghufrān : un titre et des boutons, pas de texte (la définition vit dans Progrès). */
  var perdu = S.pendingMiss>GHUF_MAX_JOURS || (S.ghufLeft||0)<S.pendingMiss;
  if(perdu){
    if(chute){repriseDivision(m);return;}
    var ligne='';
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
    '</div>';
  document.body.appendChild(m);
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
  if(perteDivision()){acceptMiss();return;}
  S.ghufLeft-=m;               // un Ghufrān par jour manqué
  S.pendingMiss=0;
  /* Deux moments pour ce clic : ① avant toute leçon depuis l'absence, le pont par hier suffit ;
     ② après (validerJour a remis la série à 1, le jour même OU la veille) : la série mise de côté + les jours validés depuis.
     (journal : constance.js · Ghufrān rendu après coup · le Ghufrān du lendemain) */
  if(_casseEnCours()) S.streak=S._streakAvantMiss+Math.max(1,S.streak||0);
  else S.lastDay=yesterday();       // pont : la série continue comme si elle était venue
  delete S._streakAvantMiss; delete S._casseJour;
  noterSerieMax(); avancerDivision(); save(); closeGhufran();
  toast('Ghufr\u0101n utilis\u00e9 — '+(S.ghufLeft||0)+' restant'+((S.ghufLeft||0)>1?'s':'')+' ce mois');
  try{refreshStats();}catch(e){}
  if(_progVisible())renderProg();
}
function acceptMiss(reprise){
  descendreDivision();
  var d=division();
  delete d.avant;
  if(!_casseEnCours() || (S.streak||0)<(d.base||0))d.base=0;
  noterSerieMax();
  /* les jours validés depuis l'absence comptent déjà (la leçon du jour, ou celle de la veille si l'élève tranche le lendemain) */
  S.streak=_casseEnCours()?Math.max(1,S.streak||0):((S.lastDay===today())?1:0); S.pendingMiss=0; delete S._streakAvantMiss; delete S._casseJour;
  /* L'absence est TRANCHÉE : un pont jusqu'à hier, comme useGhufran, mais série à 0. Sans lui, la leçon du jour revoyait
     le même trou depuis lastDay : second Ghufrān, seconde rétrogradation (journal : constance.js · le Ghufrān redemandé après la leçon) */
  if(S.lastDay&&S.lastDay!==today())S.lastDay=yesterday();
  save();
  if(reprise!==true){closeGhufran(); if(_progVisible())renderProg();}
  updRankBadge();
}
/* Le passage de minuit : sur iPhone l'app n'est jamais rechargée, elle est mise en veille. Le jour est
   revérifié à chaque reprise (visibilitychange, focus) et chaque minute ; idempotent tant que la date locale ne change pas. */
function majJour(){
  if(!document.hidden && (S.heartDay!==today() || S.pendingMiss || perteDivision()))setTimeout(maybeGhufranPrompt,500);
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
try{
  document.addEventListener('visibilitychange',function(){ if(document.hidden)streakInterrompre(); else majJour(); });
  window.addEventListener('pagehide',streakInterrompre);
}catch(e){}
window.addEventListener('focus',function(){ majJour(); repareSerie(); });
setInterval(function(){ majJour(); repareSerie(); },60000);
try{rollConstance();}catch(e){}
// Migration unique vers les 7 vies : les anciennes sauvegardes (5 cœurs) sont remontées à 7
(function(){ if(!S.v7){S.v7=1;S.hearts=HEARTS_MAX;S.heartDay=today();saveLocal();} })();

function lampeDivision(i,taille,cran,halo){
  const d=cran/7, c=RANK_COLORS[i];
  let filtre='grayscale('+d+') brightness('+(1-.5*d)+') drop-shadow(0 1px 1px #46160a22)';
  if(halo!==false && d<.3)filtre+=' drop-shadow(0 0 '+(taille<=24?4:7)+'px '+c+'88)';
  return lampSVG(c,taille,filtre,RANKS[i].tr);
}
function repriseDivision(m){
  var d=division(), avant=d.avant||d.idx;
  m.innerHTML='<div class="dv-reprise"><div></div><h2 aria-live="polite">Oh non !<br>Tu as chuté de division…</h2><button class="cbtn" disabled>JE REPRENDS AUJOURD’HUI</button></div>';
  document.body.appendChild(m);
  var image=m.querySelector('.dv-reprise>div'), titre=m.querySelector('h2'), bouton=m.querySelector('button');
  image.innerHTML=lampeDivision(avant,144,0);
  var reduit=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  image.firstChild.style.transition='filter '+(reduit?0:4.5)+'s ease-in-out';
  image.firstChild.getBoundingClientRect();
  image.firstChild.style.filter='grayscale(1) brightness(.42)';
  setTimeout(function(){
    if(!m.isConnected)return;
    if(d!==S.division){closeGhufran();return;}
    titre.innerHTML="Ta lumière s'est éteinte,<br>rallume-la !";
    bouton.disabled=false;
    bouton.onclick=function(){
      if(d!==S.division){closeGhufran();return;}
      acceptMiss(true);
      var r=rankFor();
      image.innerHTML=lampeDivision(r.idx,144,0);
      titre.innerHTML=nomDivision(r.rank)+'<br>'+epiDivision(r);
      titre.className='dv-rise';
      bouton.textContent='JE REMONTE';
      bouton.onclick=function(){closeGhufran();if(_progVisible())renderProg();};
    };
  },reduit?0:4500);
}
