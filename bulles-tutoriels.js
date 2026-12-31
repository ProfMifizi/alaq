/* bulles-tutoriels.js — sous-lot 8 : les bulles, la grille des 28 lettres, les tutoriels, le micro.
   · le jeu de bulles des unités 1 à 7 (alphabet, formes, syllabes ou mots à faire éclater) — des enveloppes de la pièce
     commune src/exercises/_bulles.js : BUL, bulStop, bulPose, bulStart, bulTick, plop, bulEclat, bulPop ;
   · la grille des 28 lettres dans les leçons : la hamza et ses sièges (HAMZA_SON,
     SIEGES_DE_LETTRE, roleTap, hamzaRailHTML, hamzaTap) et les deux familles de 14
     (SOLAIRES_14, LUNAIRES_14, estSolaire — lues aussi par badgeSolaire de revision.js et
     par les résumés de grammaire de ui/reviser.js) ;
   · les tutoriels (moteur letterTut, coach marks) : letterTut, maybeShowLetterTut, homeTut,
     _tutCompteurs, tutoRejouer, _tutAttente, _tutPret, maybeShowHomeTut, vocabTut, maybeShowVocabTut, coursTut, maybeShowCoursTut — un simple
     drapeau S.tut… 0→1, jamais une progression (saveLocal, pas save) ;
   · le micro (reconnaissance vocale, lecture à voix haute) : normReco, recoMatch, startReco,
     recoSelf, recoSkip — repli immédiat si SpeechRecognition manque (Safari/iOS).

   Script CLASSIQUE, chargé sous comptes.js et juste avant le grand script — ni defer, ni
   type="module", ni import/export. ⚠️ MESURÉ, pas supposé : ui/accueil.js.renderHome() (appelée
   en synchrone par showTab('home'), la dernière ligne du grand script) écrit
   `setTimeout(maybeShowHomeTut,300)` — cette ligne ÉVALUE l'identifiant maybeShowHomeTut
   immédiatement ; en module différé il n'existe pas encore à cet instant et lève ReferenceError,
   qui interromprait renderHome() en plein milieu (accueil à moitié peint).
   ⚠️ objectifFilet, lettreTap et toc (le filet de sécurité, la carte d'une lettre neuve, le
   timbre d'erreur) restent dans index.html / son.js : bulStart les appelle par leur nom, résolus
   À L'APPEL, jamais au chargement — même contrat que tous les fichiers déjà sortis.
   AU CHARGEMENT : LUNAIRES_14 lit ALPHABET (donnees.js, déjà chargé). Rien d'autre n'agit.
   À L'APPEL seulement : sayLetterName, speak, toc (son.js) · shuffle, joinsL, formGlyph,
   letterKey (donnees.js) · icoImg (assets.js) · ctaOn, advance (src/player / src/ecrans,
   modules) · objectifFilet, S, saveLocal (index.html) · showTab (ui/navigation.js) · LM (mysteres/couche.js, facultatif) ·
   window.__alaqBulles (src/exercises/_bulles.js, le moteur des bulles).
   Lu par : src/player/index.js (bulStart, bulStop, hamzaRailHTML, hamzaTap, roleTap, startReco,
   recoSkip — en bare-call, résolus au global comme les ~110 autres noms qu'il consulte à l'appel) ·
   revision.js (badgeSolaire lit SOLAIRES_14/LUNAIRES_14/estSolaire, letterGridHTML appelle
   letterTut) · ui/accueil.js (maybeShowHomeTut) · ui/reviser.js (maybeShowLetterTut,
   maybeShowVocabTut, maybeShowCoursTut, LUNAIRES_14/SOLAIRES_14/estSolaire dans les résumés de
   grammaire, et en ligne coursTut()/vocabTut()/letterTut()/hamzaTap()/roleTap()).
   Gardes : outils/verifier-bulles-tutoriels.mjs, previews/_verif_bulles-tutoriels.html,
   garderLesBullesEtTutoriels() dans vite.config.mjs, CORE du sw, hors-ligne, paquet natif. */

/* ═══ LES BULLES ═══
   Le MOTEUR est la pièce commune src/exercises/_bulles.js (window.__alaqBulles, chargée par entree.js) : la montée, les chocs,
   le dessin, l'éclat et le plop y vivent pour toutes les unités. Ici ne restent que les noms que le lecteur et les bancs
   appellent, et la règle des unités 1 à 7 : le nom de la lettre juste après le plop, l'objectif, le timbre doux sur un leurre.
   Le lecteur n'appelle bulStart qu'après le bundle (setTimeout de renderStep) : __alaqBulles est résolu À L'APPEL. */
var BUL={items:[],reste:0};   // la taille, la vitesse, les chocs : le moteur les pose à demarrer, jamais ici
function bulStop(){ var M=window.__alaqBulles; if(M)M.arreter(BUL); else BUL.items=[]; }
function bulPose(m,b){ var M=window.__alaqBulles; if(M)M.pose(m||BUL,b); }
function bulTick(dt,m){ var M=window.__alaqBulles; if(M)M.tick(dt,m||BUL); }
function plop(){ var M=window.__alaqBulles; if(M)M.plop(); }
function bulEclat(x,y){ var M=window.__alaqBulles; if(M)M.eclat(BUL,x,y); }
function bulPop(b){ var M=window.__alaqBulles; if(M)M.toucher(BUL,b); }
function bulStart(lettres,parLettre,formes,syllabes,mots){
  var M=window.__alaqBulles, z=document.getElementById('bulzone'); if(!M||!z)return;
  var sac=[];
  if(mots){ // leçon 7 : une bulle par MOT — seules les cibles éclatent, un leurre secoue et reste
    mots.forEach(function(m){ sac.push({L:m.w,g:m.w,cible:!!m.cible}); });
  }else if(syllabes){ // leçons 5/6 : chaque syllabe UNE fois (Myriam, 25/11 : 18 bulles → 9) — le son d'une bulle est SA syllabe
    syllabes.forEach(function(s){ sac.push({L:s,g:s}); });
  }else if(formes){ // leçon 3 : chaque forme DISTINCTE UNE fois (Myriam, 25/11 : 24 bulles → 12 pour م ل ن)
    lettres.forEach(function(L){
      (joinsL(L)?[0,1,2,3]:[0,3]).forEach(function(p){
        sac.push({L:L,g:formGlyph(L,p)});
      });
    });
  }else{
    lettres.forEach(function(L){ for(var i=0;i<parLettre;i++)sac.push({L:L,g:L}); });
  }
  shuffle(sac);
  M.demarrer(z,{m:BUL,sac:sac,mode:mots?'mots':(syllabes?'syllabes':(formes?'formes':'lettres')),
    compteur:document.getElementById('bul-c'),
    surLeurre:function(){ toc(); },                 // ce mot ne porte pas le signe : la secousse + un timbre doux
    surEclat:function(b,derniere){                  // le plop d'abord, le nom juste après
      setTimeout(function(){ sayLetterName(b.L, derniere?objectifAtteint:null); if(derniere)objectifFilet(); },80);
    }});
}

/* ═══ LA GRILLE DES 28 LETTRES ═══ */

/* Toucher un siège : il s'allume et il SONNE. La hamza seule dit son nom, les sièges
   disent la voyelle qu'ils permettent — c'est exactement ce que la hamza sert à faire. */
const HAMZA_SON={'ء':'ء','أ':'أَ','إ':'إِ','ؤ':'ؤُ','ئ':'ئِ'};
/* Toucher une des trois lettres faibles de l'écran des rôles : elle se fonce, elle SONNE,
   et ses sièges se posent en bas. Idempotent — retoucher la même lettre ne rejoue que le son
   et ne débloque pas deux fois le bouton. */
const SIEGES_DE_LETTRE={'ا':['أ','إ'],'و':['ؤ'],'ي':['ئ']};
function roleTap(el,L){
  try{ sayLetterName(L); }catch(e){}
  el.classList.add('lit');
  (SIEGES_DE_LETTRE[L]||[]).forEach(function(s){
    var c=document.querySelector('.rl-sieges .hz[data-s="'+s+'"]');
    if(!c||!c.classList.contains('vide'))return;
    c.classList.remove('vide'); c.classList.add('neuf');
    /* le siège se découvre au toucher, sans annotation (journal : index.html · annotations des sièges) */
    c.innerHTML=s;
    c.setAttribute('onclick','hamzaTap(this,\''+s+'\')');
  });
  if(!window._rl)window._rl=new Set();
  window._rl.add(L);
  if(window._rl.size>=3)document.getElementById('cta').disabled=false;
}
/* La ligne de la hamza dans les exercices, dès l'unité 2 (curU ≥ 1 : l'alif est enseigné).
   ⚠️ ces cases ne comptent pas : on y touche pour entendre (explorer n'est pas être évalué), jamais un
   cœur. (journal : index.html · la hamza dans les exercices) */
function hamzaRailHTML(){
  if(!(curU>=1))return '';
  // le siège est écrit EN ARABE (14/08) : aucune translittération sous un glyphe arabe
  var SIEGES=[['ء','seule',1],['أ','ا',1],['إ','ا',1],['ؤ','و',supportWawOuvert()?1:0],['ئ','ي',supportYaOuvert()?1:0]];
  return '<div class="lg-hamza ex-hamza">'+SIEGES.map(function(s){
    return s[2]
      ? '<div class="hz" onclick="hamzaTap(this,\''+s[0]+'\')">'+s[0]+'<span class="hzl">'+s[1]+'</span></div>'
      : '<div class="hz locked">'+s[0]+'<span class="hzl">'+s[1]+'</span></div>';
  }).join('')+'</div>';
}
function hamzaTap(el,s){
  try{ document.querySelectorAll('.lg-hamza .hz.lit').forEach(function(x){x.classList.remove('lit');}); }catch(e){}
  el.classList.add('lit');
  try{ if(window.bxGrande&&!el.classList.contains('vide')&&!el.classList.contains('locked'))window.bxGrande(el); }catch(e){}
  var t=HAMZA_SON[s]||s;
  if(s==='ء')sayLetterName('ء'); else speak(t);
}
/* Les 28 lettres en deux familles de 14 : un fait de la langue, pas une donnée de leçon (le Cours montre
   les deux listes entières). ☀️ solaire : le ل de l'article est muet, la lettre double (chedda) ;
   🌙 lunaire : le ل se prononce, il porte un soukoun. */
const SOLAIRES_14='تثدذرزسشصضطظلن';
const LUNAIRES_14=ALPHABET.map(function(e){return e[0];})
  .filter(function(L){return SOLAIRES_14.indexOf(L)<0;}).join('');
function estSolaire(L){ return SOLAIRES_14.indexOf(letterKey(L))>=0; }

/* ═══ LES TUTORIELS (moteur letterTut, coach marks) ═══ */
function letterTut(customSteps){
  if(!customSteps&&document.querySelector('#view-reviser .jp-grille')&&window.jadeGuideLettres)customSteps=window.jadeGuideLettres();
  var steps=(customSteps||[
    {t:function(){return document.querySelector('.lg-cell.locked');},ti:'Les lettres grises',tx:'Elles ne sont pas encore débloquées : elles s’ouvriront au fur et à mesure que tu termineras tes leçons.'},
    {t:function(){return document.querySelectorAll('.lg-cell.avail')[0];},ti:'Les lettres dorées',tx:'Ce sont les lettres que tu as débloquées dans tes leçons.'},
    {t:function(){var a=document.querySelectorAll('.lg-cell.avail');return a[Math.min(3,a.length-1)]||a[0];},ti:'Ton choix ✓',tx:'Touche une lettre dorée : elle passe en JAUNE FONCÉ, avec un ✓. Tu peux en prendre plusieurs.',enter:function(){var a=document.querySelectorAll('.lg-cell.avail');var c=a[Math.min(3,a.length-1)]||a[0];if(c&&!c.querySelector('.ck')){c.classList.remove('avail');c.classList.add('sel','coachdemo');c.insertAdjacentHTML('afterbegin','<span class="ck">✓</span>');}},leave:function(){var c=document.querySelector('.lg-cell.coachdemo');if(c){c.classList.remove('sel','coachdemo');c.classList.add('avail');var k=c.querySelector('.ck');if(k)k.remove();}}},
    /* le seul endroit où la hamza s'explique (Myriam) : pas de texte permanent à l'écran */
    {t:function(){return document.querySelector('.lg-hamza');},ti:'La hamza ء',
     tx:'La hamza ء est une <b>vraie lettre</b>.<br>Elle reste seule, ou se pose sur un <b>support</b> : le alif (أ إ), le wāw (ؤ) ou le yāʾ (ئ).<br>Touche-la pour l’entendre.'},
    {t:function(){return document.querySelector('.lg-rev');},ti:'On révise !',tx:'Appuie sur « Réviser » : tu traceras chaque lettre choisie sous toutes ses formes. Bismillah !'}
  ]).filter(function(x){return x.t();});
  if(!steps.length)return;
  var ov=document.getElementById('letterTut');
  if(!ov){ ov=document.createElement('div');ov.id='letterTut';
    ov.innerHTML='<div id="ltHole"></div><div id="ltBubble"><div class="lt-arrow" id="ltArrow"></div><div class="lt-t" id="ltTitle"></div><div class="lt-x" id="ltText"></div><div class="lt-row"><span class="lt-step" id="ltStep"></span><span class="lt-btns"><button class="lt-skip" id="ltSkip">Passer</button><button class="lt-next" id="ltNext"></button></span></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('#ltSkip').onclick=function(){var c=ov._steps&&ov._steps[ov._si];if(c&&c.leave)try{c.leave();}catch(e){}ov.style.display='none';};
    ov.querySelector('#ltNext').onclick=function(){var c=ov._steps[ov._si];if(c&&c.leave)try{c.leave();}catch(e){}if(ov._si>=ov._steps.length-1){ov.style.display='none';return;}ov._si++;var n=ov._steps[ov._si];if(n&&n.enter)try{n.enter();}catch(e){}ov._place();};
  }
  ov._steps=steps;ov._si=0;if(steps[0]&&steps[0].enter)try{steps[0].enter();}catch(e){}
  ov._place=function(){
    var st=ov._steps[ov._si], el=st.t(); if(!el){ov.style.display='none';return;}
    try{el.scrollIntoView({block:'center'});}catch(e){}
    requestAnimationFrame(function(){
      var r=el.getBoundingClientRect(),pad=6;
      var hole=ov.querySelector('#ltHole');
      hole.style.top=(r.top-pad)+'px';hole.style.left=(r.left-pad)+'px';hole.style.width=(r.width+pad*2)+'px';hole.style.height=(r.height+pad*2)+'px';
      ov.querySelector('#ltTitle').textContent=st.ti;
      ov.querySelector('#ltText').innerHTML=st.tx;
      ov.querySelector('#ltStep').textContent=(ov._si+1)+' / '+ov._steps.length;
      ov.querySelector('#ltNext').textContent=(ov._si===ov._steps.length-1)?'C’est parti !':'Suivant →';
      var bub=ov.querySelector('#ltBubble'),arrow=ov.querySelector('#ltArrow');
      var bw=Math.min(290,window.innerWidth-24);bub.style.width=bw+'px';
      /* ⚠️ la hauteur réelle de la bulle est mesurée avant de choisir dessous ou dessus, jamais un seuil
         deviné. (journal : index.html · le tuto 4/5 débordait) */
      var bh=bub.offsetHeight||160, below=r.bottom+bh+12<window.innerHeight;
      var top=below?(r.bottom+pad+12):(r.top-pad-12-bh);
      /* ⚠️ et la bulle reste dans l'écran même si bh est mal estimée */
      top=Math.max(8,Math.min(top,window.innerHeight-bh-8));
      var left=Math.max(12,Math.min(window.innerWidth-bw-12,r.left+r.width/2-bw/2));
      bub.style.top=top+'px';bub.style.left=left+'px';
      var ax=Math.max(16,Math.min(bw-28,r.left+r.width/2-left-8));arrow.style.left=ax+'px';
      if(below){arrow.style.top='-9px';arrow.style.transform='rotate(45deg)';}else{arrow.style.top=(bh-8)+'px';arrow.style.transform='rotate(225deg)';}
    });
  };
  ov.style.display='block';setTimeout(ov._place,40);
}
function maybeShowLetterTut(){
  if(S.tutLetters)return;
  if(!document.querySelector('.lg-cell.avail'))return; // rien de débloqué : pas de tuto
  /* saveLocal, pas save : afficher un tuto n'est pas une progression, et save() rajeunit S._ts (règle
     complète : progression.js, au-dessus de saveLocal). (journal : index.html · les tutos et save) */
  S.tutLetters=1;saveLocal();
  letterTut();
}
/* Le tuto d'accueil, sept étapes (Myriam, 28/11) : un NOUVEL élève (S.tutNeuf, posé à la fin de l'inscription) le voit au
   retour sur l'accueil après sa première leçon ; chacun le rejoue par « Rejouer le tuto » (menu Plus). Ses textes sont les siens. */
function homeTut(){ letterTut([
  {t:function(){return document.querySelector('.unit-head');},ti:'Ton parcours',tx:'Ta sourate et ton unité. Le parchemin ouvre le sommaire.'},
  {t:function(){return document.querySelector('.unit-head [data-lm^="indices-unite"]');},ti:'Les indices',tx:'Chaque leçon réussie dévoile un indice du mystère.'},
  {t:function(){return document.querySelector('.node .bubble')||document.querySelector('.bubble');},ti:'Les leçons',tx:'Chaque disque est une leçon. Continue avec le suivant, bismillah !'},
  {t:_tutCompteurs,ti:'Tes compteurs',tx:'L’épi : tes jours d’affilée.<br>La goutte : tes qatarāt.<br>La lampe : ton niveau.'},
  {t:function(){return document.getElementById('bn-coran');},ti:'Le Coran',tx:'Lis, écoute et retrouve un verset.'},
  {t:function(){return document.getElementById('bn-reviser');},ti:'Le puits du savoir',tx:'Retrouve tes cours et révise tes mots, la grammaire et les lettres.'},
  {t:function(){return document.getElementById('bn-islam');},ti:'Islam',tx:'Retrouve les piliers, la prière et les douas.'}
]); }
/* les compteurs : en haut sur téléphone ; sur ordinateur, ces compteurs sont cachés et vivent dans la colonne de droite */
function _tutCompteurs(){
  var vu=function(s){ var e=document.querySelector(s); return e&&e.getClientRects().length?e:null; };
  var haut=vu('.topbar .stats'); if(haut)return haut;
  var a=vu('#deskrail .dr-rank'), b=vu('#deskrail .dr-stats'); if(!a||!b)return a||b;
  return {scrollIntoView:function(){}, getBoundingClientRect:function(){ var p=a.getBoundingClientRect(), q=b.getBoundingClientRect(),
    l=Math.min(p.left,q.left), t=Math.min(p.top,q.top), r=Math.max(p.right,q.right), bas=Math.max(p.bottom,q.bottom);
    return {left:l, top:t, right:r, bottom:bas, width:r-l, height:bas-t}; }};
}
function tutoRejouer(){ showTab('home'); window.scrollTo(0,0); setTimeout(homeTut,350); }
/* le tuto passe APRÈS tout ce qui suit une leçon (7 épis, compte, rappel, indice neuf, badge) : il attend l'accueil au repos,
   et la couche des Mystères (ses carrés d'indices) quelques secondes au plus */
var _tutAttente=0;
function _tutPret(){
  if(document.querySelector('#home[data-retour-inscription]'))return false;
  var h=document.getElementById('home');
  if(!h||h.style.display==='none'||!document.querySelector('.unit-head'))return false;
  if(document.querySelector('body > .on, .rq-voile, #revPopVoile, .disc-tip'))return false;
  return !(window.LM&&LM.enAttente&&LM.enAttente());
}
/* saveLocal : ce tuto part au simple rendu de l'accueil, et save() y redaterait la progression avant que
   cloudPull arbitre. (journal : index.html · les tutos et save) */
function maybeShowHomeTut(){
  if(!S.onboarded||S.tutHome||!S.tutNeuf||_tutAttente||!Object.keys(S.done||{}).length)return;
  var essais=0;
  (function attendre(){
    _tutAttente=0;
    if(S.tutHome||!S.tutNeuf)return;
    if((window.LM||essais>12)&&_tutPret()){ S.tutHome=1; saveLocal(); homeTut(); return; }
    if(++essais<240)_tutAttente=setTimeout(attendre,500);
  })();
}
/* Le tuto de la liste de vocabulaire (moteur letterTut) : une fois (S.tutVocab), le « ? » le rejoue. */
function vocabTut(){ letterTut([
  {t:function(){return document.querySelector('#view-reviser .wspk');},ti:'Écouter',
   tx:'Touche la ligne : le mot se dit.'},
  {t:function(){return document.querySelector('#view-reviser .wpen');},ti:'Écrire',
   tx:'Entraîne-toi quand tu veux. Ça ne compte pas dans tes révisions.'},
  {t:function(){return document.querySelector('#view-reviser .wdot:not(.off)');},ti:'Le point bleu',
   tx:'Ce mot fait partie de ta série d\u2019aujourd\u2019hui.'},
  {t:function(){return document.querySelector('#view-reviser .revcount');},ti:'Ta série',
   tx:'Le nombre de mots à revoir aujourd\u2019hui. Il descend à mesure que tu révises.'}
]); }
function maybeShowVocabTut(){
  if(S.tutVocab)return;
  if(!document.querySelector('#view-reviser .wpen'))return;   // liste vide : pas de tuto
  S.tutVocab=1; saveLocal();   /* afficher un tuto n'est pas une progression */
  setTimeout(vocabTut,320);
}
/* Le tuto de l'onglet Cours (moteur letterTut) : dit une fois ce qu'un sous-titre permanent disait
   (S.tutCours) ; le « ? » le rejoue. */
function coursTut(){ letterTut([
  {t:function(){return document.querySelectorAll('#view-cours .itab')[0];},ti:'Les vidéos',
   tx:'La leçon filmée de chaque unité.'},
  {t:function(){return document.querySelectorAll('#view-cours .itab')[1];},ti:'Le résumé',
   tx:'Tes lettres, leurs sons, leur mot du Qorān.'},
  {t:function(){return document.querySelectorAll('#view-cours .itab')[2];},ti:'Le vocabulaire',
   tx:'Tous les mots que tu sais lire.'},
  {t:function(){return document.querySelector('#view-cours .ccard');},ti:'Une carte par unité',
   tx:'Elle s\u2019ajoute quand tu débloques l\u2019unité.'}
]); }
function maybeShowCoursTut(){
  if(S.tutCours)return;
  if(!document.querySelector('#view-cours .ccard'))return;   // aucune unité débloquée : pas de tuto
  S.tutCours=1; saveLocal();   /* afficher un tuto n'est pas une progression */
  setTimeout(coursTut,320);
}

/* ═══ LE MICRO : reconnaissance vocale (lecture à voix haute, modèle Duolingo) ═══ */
// ===== Reconnaissance vocale (lecture à voix haute, modèle Duolingo) =====
function normReco(s){
  return (s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z\u0600-\u06ff]/g,'').trim();
}
function recoMatch(said,w){
  const n=normReco(said);if(!n)return false;
  const arBare=normReco(w.b);
  if(n.includes(arBare)||arBare.includes(n))return true;
  return (w.alts||[w.say]).some(a=>{const na=normReco(a);return na&&(n.includes(na)||na.includes(n));});
}
function startReco(btn){
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const fb=document.getElementById('recoFb');
  if(!SR){
    fb.innerHTML='<div class="reco-warn">Ton appareil ne permet pas d\u2019écouter ta voix ici. '+
      'Lis le mot à voix haute, puis confirme.</div>'+
      '<button class="cta" style="margin-top:10px" onclick="recoSelf()">Je l\u2019ai lu</button>';
    return;
  }
  let rec;try{rec=new SR();}catch(e){recoSelf();return;}
  rec.lang='ar-SA';rec.interimResults=false;rec.maxAlternatives=5;
  btn.classList.add('listening');btn.innerHTML=icoImg('tab-micro','ic-inline')+' J\u2019écoute…';
  fb.innerHTML='<div class="hint">Parle maintenant…</div>';
  let got=false;
  rec.onresult=(ev)=>{
    got=true;const alts=[];
    for(let i=0;i<ev.results[0].length;i++)alts.push(ev.results[0][i].transcript);
    const ok=alts.some(a=>recoMatch(a,window._reco.w));
    btn.classList.remove('listening');btn.innerHTML=icoImg('tab-micro','ic-inline')+' Réessayer';
    if(ok){window._reco.ok=true;
      fb.innerHTML='<div class="reco-ok">Très bien ! ماشاء الله</div>';
      speak(window._reco.w.w);ctaOn();
    }else{
      fb.innerHTML='<div class="reco-retry">Pas tout à fait — réécoute le modèle et réessaie.</div>'+
        '<button class="narr-link" style="margin-top:4px" onclick="recoSelf()">Valider quand même</button>';
    }
  };
  rec.onerror=(e)=>{
    btn.classList.remove('listening');btn.innerHTML=icoImg('tab-micro','ic-inline')+' Lis le mot';
    fb.innerHTML='<div class="reco-warn">Micro indisponible. Lis à voix haute puis confirme.</div>'+
      '<button class="cta" style="margin-top:10px" onclick="recoSelf()">Je l\u2019ai lu</button>';
  };
  rec.onend=()=>{btn.classList.remove('listening');
    if(!got&&!window._reco.ok)btn.innerHTML=icoImg('tab-micro','ic-inline')+' Lis le mot';};
  try{rec.start();}catch(e){recoSelf();}
}
function recoSelf(){
  window._reco.ok=true;const fb=document.getElementById('recoFb');
  if(fb)fb.innerHTML='<div class="reco-ok">Continue !</div>';
  speak(window._reco.w.w);ctaOn();
}
function recoSkip(){QUEUE.oralSuspendu=true;ctaOn();advance();}
