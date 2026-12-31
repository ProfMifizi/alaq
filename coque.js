
/* ═══ LA CARTE : ce qui vit hors de ce script (chaque fichier dit son contrat dans son en-tête) ═══
   · squelette.js         tout le HTML statique (écrans, #player, menu), injecté par la première balise de
                          <body> ; lu ici AU CHARGEMENT (#blogo, sans garde)
   · content/unites.js    les unités 1 à 7, générées (node outils/semer-unites.mjs)
   · assets.js            LOGO, ICONES, ico, icoImg
   · trace-lettres.js     LT, setupTrace
   · donnees.js           l'alphabet, les harakāt, FATIHA, UNITS, SOURATES, les outils arabes
   · generateurs.js       les constructeurs de disques (buildAlphabet … buildReview), shuffle, mcq
   · son.js               SONS, jouer, speak, sayLetterName, stopAudio, playSfx, SND
   · progression.js       S, DEF, save, saveLocal, dkey, unitUnlocked ; le nuage (SB, CLOUD, cloudPull,
                          cloudInit), dont localStorage reste la source immédiate
   · signalements.js      le drapeau ⚑, les tickets 🤖, les deux capteurs d'erreur
   · parcours.js          discsFor et la table paresseuse des disques
   · ui/accueil.js        renderHome, refreshStats, setBanner, discTip
   · ui/navigation.js     showTab
   · ui/parametres.js     renderParams, renderProg (le Profil), showRank, showSucces
   · ui/reviser.js        renderCours, RESUME_GRAM, renderReviser
   · revision.js          le hub Réviser : le Qorān et ses voix, startReview, finishReview, NOMS_ALLAH
   · constance.js         rangs, succès (checkBadges), graines, objectif du jour, série, Ghufrān, majJour
   · comptes.js           connexion, verrou, onboarding (onbStart), prénom, effacement (doReset et
                          l'appui long sur le logo)
   · src/player/index.js  module : startDisque, renderStep, ctaClick, advance, finishDisque, ecranRate
   · src/ecrans/index.js  module : les gabarits des unités 1 à 7 (setupDrag, setupRead,
                          objectifAtteint)
   · bulles-tutoriels.js  les bulles, la grille des 28 lettres (hamza, solaire/lunaire), les
                          tutoriels (letterTut), le micro (startReco)
   · vitrine.js           le mode vitrine (l'app dans le téléphone de www.alaq.fr) et les arrivées
                          #supprimer-compte : arriveeSuppression (comptes.js)
                          #bienvenue et #retour : vitrineArrivee, appelée à la fin de ce script

   Restent ici, entre autres : l'état du joueur (let), l'hôte de l'unité 8, « Plus de cœurs », escHTML,
   toast, lecteurPret, fatihaPct, returnFromPlayer, BUILD et VERSION, le démarrage.
   ⚠️ les scripts classiques partagent la portée lexicale globale : ce script lit ces noms nus, et les
   fichiers ci-dessus ne lisent d'ici qu'à l'appel, jamais au chargement. ═══ */

/* ═══ L'UNITÉ 8 EST UN MODULE (src/units/unit-8/, importé par src/entree.js) ═══
   Ce script publie son contrat (__alaqHoteU8) et une porte d'enregistrement ; l'unité s'annonce à
   l'arrivée de son module. Sûr parce qu'un module s'exécute après ce script et avant DOMContentLoaded,
   et que rien du premier rendu (refreshStats, showTab('home')) ne touche à l'unité 8.
   (journal : index.html · l'unité 8 devient un module) ═══ */

/* Le talon : un U8 inerte, jamais null, tant que le module n'est pas arrivé (ou s'il échoue).
   parcours.js, revision.js et ui/reviser.js lisent U8 ; disque() lève alors un message clair. */
const U8_TALON = {
  disque(k){ throw new Error('unité 8 : module non chargé (disque '+k+')'); },
  dessine(){ throw new Error('unité 8 : module non chargé'); },
  repos(){}, titre(){ return ''; }, mots:{}, sons(){ return null; },
};
let U8 = U8_TALON;

/* Le contrat de l'unité 8. ⚠️ l'état passe par des accesseurs, jamais par une copie : S est réaffecté
   (cloudPull, réinitialisation), QUEUE et MISSED repartent à zéro à chaque leçon.
   Une référence capturée serait morte : cœurs écrits dans un objet jeté, MISSED retombé dans la boucle
   de rattrapage du 17/08. Les fonctions déclarées, elles, peuvent être capturées. */

window.__alaqHoteU8 = {
  /* déclarées par des scripts classiques chargés avant (goNoHearts : plus bas, hissée), donc sûres en raccourci */
  audioBeni, playSfx, save, goNoHearts, stopAudio, icoImg, toc, jouer,
  /* ⚠️ ces quatre-là vivent dans src/ecrans, un module exécuté après ce script : en raccourci, capturées
     au chargement, elles lèveraient ReferenceError et tueraient ce script avant l'accueil. Des accesseurs
     les résolvent à l'appel ; l'unité 8 les lit à son initialisation.
     (journal : index.html · modules capturés par l'hôte de l'unité 8) */
  get objectifAtteint(){ return objectifAtteint; },
  get elogeHTML(){ return elogeHTML; },
  get draggable(){ return draggable; },
  get dansRectMarge(){ return dansRectMarge; },
  /* … et advance, pour la même raison : il vit dans src/player, importé en premier par src/entree.js */
  get advance(){ return advance; },
  /* l'état, lu à chaque appel */
  get S(){ return S; },  get QUEUE(){ return QUEUE; },  get qi(){ return qi; },
  get MISSED(){ return MISSED; },  get curU(){ return curU; },
  get _sndGen(){ return _sndGen; },
  get _ecranGen(){ return _ecranGen; },   // le jeton d'écran : un rappel armé sur l'écran d'avant ne revient pas sur le suivant (jouerSonPuis)
  get REVIEW(){ return REVIEW; },  get RECHARGE(){ return RECHARGE; },
  get EXAM(){ return EXAM; },      get inRetry(){ return inRetry; },
  /* les deux écritures */
  compterFaute(){ wrongCount++; gramFaute(); },
  poserSonCourant(a){ _curAudio = a; },
  /* Perdre un cœur passe par l'arbitre ecranRate (src/player) : ni la révision ni la reprise « recharge »
     n'en coûtent. ⚠️ ne pas toucher cta.onclick ici : ce cœur peut se perdre en plein milieu d'un exercice
     à plusieurs manches, et river le bouton sur goNoHearts figerait une décision périmée. À 0 qatra,
     ecranRate arrête lui-même l'exercice (repos puis goNoHearts) ; objectifAtteint ne décide que la
     cible de CONTINUER sur un écran réussi. */
  coeur(partie){ ecranRate(partie); },   /* `partie` : l'indice de la partie fautive, pour le rattrapage partiel (src/player · les parties fautives) */
};

/* L'enregistrement, appelé par src/entree.js à l'arrivée du module : les mots viennent de U8.mots
   (src/units/unit-8/donnees/mots.js), jamais retapés ici. */
let _u8Branchee = false;
window.__alaqEnregistrerU8 = function(api){
  if (_u8Branchee) return;            /* idempotent : deux poses ne doublent pas le vocabulaire */
  _u8Branchee = true;
  U8 = api;
  const m = U8.mots;
  /* les mots entrent au vocabulaire en forme de citation, indéfinie (قَلَمٌ et non الْقَلَمُ).
     ⚠️ Un mot déjà enseigné par une unité précédente n'y entre pas une seconde fois (Myriam, 21/10 :
     بَابٌ, unité 3) — le Cours l'affichait deux fois. Comparé en NFC, comme le vivier de la révision. */
  const U = UNITS[7];
  const dejaVus = new Set();
  UNITS.slice(0,7).forEach(function(A){ (A.words||[]).forEach(function(x){ dejaVus.add((x.w||'').normalize('NFC')); }); });
  Object.keys(m).forEach(function(k){
    if (dejaVus.has(m[k].nu.normalize('NFC'))) return;
    U.words.push({w:m[k].nu, fr:m[k].fr, say:m[k].tr});
  });
  /* et leurs deux sons : le mot nu et le mot défini */
  Object.keys(m).forEach(function(k){
    inscrireLeSon(m[k].nu ,'mot-'+m[k].an);
    inscrireLeSon(m[k].def,'mot-'+m[k].ad);
  });
  /* Les mots de la Fātiḥa que le disque 8 fait repérer : le résumé du Cours les fait entendre.
     ⚠️ on n'écrase jamais une prise en place : un vocabulaire qui citerait la même graphie garde sa
     prise (un fichier, un mot). (journal : index.html · les mots de la Fātiḥa de l'unité 8) */
  const mv=U8.versets||{};
  Object.keys(mv).forEach(function(w){ if(!SONS[w])inscrireLeSon(w,'mot-'+mv[w]); });
};

/* Les champs de S que ce script complète s'ils manquent (S vient de progression.js). */
if(!S.tests||typeof S.tests!=='object')S.tests={};   // examens d'unité réussis : { [noUnité]:true }
if(!S.err||typeof S.err!=='object')S.err={};         // erreurs par item (répétition espacée)
if(!S.rev||typeof S.rev!=='object')S.rev={};         // répétition espacée du vocabulaire : { mot:{n,next} }
/* ⚠️ S.revGram doit exister avant toute écriture (finishReview) : il n'était créé que par cloudPull, et
   une élève sans compte perdait toute sa session. (journal : index.html · S.revGram absent) */
if(!S.revGram||typeof S.revGram!=='object')S.revGram={}; // maîtrise par notion : { unité:{n,ko,maj} }
if(!S.revIn||typeof S.revIn!=='object')S.revIn={d:'',n:0}; // §2.5 : admissions du jour { d:date, n:nb de mots neufs entrés }
if(!S.letSeen||typeof S.letSeen!=='object')S.letSeen={}; // lettres déjà revues (halo « nouveau »)
if(typeof S.bigNext==='undefined')S.bigNext=0;          // prochaine révision = +3 (déblocage) ?
if(typeof S.tutLetters==='undefined')S.tutLetters=0;    // tuto grille des lettres déjà vu ?
if(typeof S.tutHome==='undefined')S.tutHome=0;          // tuto page d’accueil déjà vu ?
if(typeof S.tutVocab==='undefined')S.tutVocab=0;        // tuto de la liste de vocabulaire déjà vu ?
if(typeof S.tutCours==='undefined')S.tutCours=0;        // tuto de l’onglet Cours déjà vu ?
if(typeof S.vfBest==='undefined')S.vfBest=0;            // record au « vrai ou faux » (§3.2)
if(typeof S.consScore!=='number')S.consScore=0;        // score de constance (rang)
if(typeof S.ghufLeft!=='number')S.ghufLeft=2;          // Ghufrān restants ce mois (max 2, jamais à vendre)
if(!S.badges||typeof S.badges!=='object')S.badges={};// badges gagnés
if(!Array.isArray(S.badgesAVoir))S.badgesAVoir=[];      // badges gagnés pas encore montrés (constance.js · badgeSuivant)
if(!S.uerr||typeof S.uerr!=='object')S.uerr={};  // unités où au moins une erreur a été faite
if(typeof S.nrev!=='number')S.nrev=0;            // nombre de révisions terminées
if(typeof S.onboarded==='undefined')S.onboarded=((S.done&&Object.keys(S.done).length>0)||S.xp>0||S.streak>0)?1:0; // élèves DÉJÀ existantes (progression présente) → pas d'onboarding
if(!S.onb||typeof S.onb!=='object')S.onb={};         // données d'onboarding {source,intention[],niveau,objectif,ts}
if(typeof S.prenom!=='string')S.prenom='';           // prénom (personnalisation + colonne Supabase profiles.prenom)
(function(){var ch=false;for(var k in S.done){var m=k.match(/^D(\d+)$/);if(m){S.done['U1-D'+m[1]]=S.done[k];delete S.done[k];ch=true;}}if(ch)saveLocal();})();  /* migration D<n> → U1-D<n> : un renommage de clés, pas une progression, d'où saveLocal */
fixOrdreFormes(); // échange formes ↔ repérage (02/08) : rattrape les progressions écrites sous l'ancien ordre
if(typeof fixNomsDUnite==='function')fixNomsDUnite();  // 3.27 : le palier des cinq mots suit leur nouvelle écriture — gardé : une page mixte (vieux progression.js, course du service worker) ne doit pas mourir ici

function currentLesson(){ // 1re leçon non terminée d'une unité débloquée = le disque « courant » de l'accueil
  for(let u=0;u<UNITS.length;u++){ if(!unitUnlocked(u))continue;
    const ds=discsFor(u);
    for(let k=0;k<ds.length;k++){
      /* ⚠️ un disque « À venir » n'est pas une leçon : on le saute, comme renderHome, sinon il s'ouvrait
         et rapportait des qatarāt sans rien faire. (journal : index.html · disque à venir ouvert) */
      if(ds[k]&&ds[k].aVenir)continue;
      if((k===0||!!S.done[dkey(u,k-1)])&&!S.done[dkey(u,k)])return {u:u,i:k};
    }
  }
  return null;
}
/* La leçon qu'on vient de quitter : posée par goNoHearts(), lue par showNoHearts() et noHeartsRedo().
   ⚠️ déclarée au-dessus de ses lecteurs : un let reste en zone morte temporelle jusqu'à sa ligne. */
let _repriseL=null;
function showNoHearts(){
  /* RECOMMENCER suit la leçon quittée (_repriseL) ; currentLesson() n'est qu'un repli pour les chemins
     qui n'arrivent pas d'une leçon (le cœur du bandeau, un départ refusé faute de qatarāt).
     (journal : index.html · RECOMMENCER avait disparu) */
  const hasRev=allReviewWords().length>0, L=_repriseL||currentLesson();
  let h='';
  var co=icoImg('tb-coeur','','height:18px;vertical-align:-3px'); // le même cœur que la barre du haut : registre ICONES, jamais d'emoji
  if(hasRev)h+='<button class="cta" style="max-width:300px" onclick="noHeartsReview()">RÉVISER +3 '+co+'</button>';
  if(L)h+='<button class="cta" style="max-width:300px'+(hasRev?';background:none;color:var(--gold2);border:2px solid var(--gold-d);margin-top:10px':'')+'" onclick="noHeartsRedo()">RECOMMENCER +3 '+co+'</button>';
  h+='<button class="cta" style="max-width:300px;background:none;color:var(--cream);border:2px solid var(--line);margin-top:10px" onclick="closeNoHearts()">PLUS TARD</button>';
  document.getElementById('nh-actions').innerHTML=h;
  document.getElementById('noHearts').classList.add('on'); S.bigNext=1; save(); window.__alaqPuits?.soif(L); // la 1re recharge (révision OU reprise) donnera +3
}
function closeNoHearts(){ window.__alaqPuits?.fermer(); document.getElementById('noHearts').classList.remove('on'); }
/* Le cœur de la barre du haut : à 0, l'écran « Plus de cœurs » ; sinon la rangée des Qatarāt, dessinée
   avec l'icône du registre, les dépensées visibles mais éteintes (hors du décompte de contraste, comme
   tout élément désactivé). (journal : index.html · le cœur de la barre du haut répond) */
function showHearts(){
  if(S.hearts<=0){ showNoHearts(); return; }
  var m=document.getElementById('heartsModal');
  if(!m){ m=document.createElement('div'); m.className='finish'; m.id='heartsModal'; document.body.appendChild(m); }
  var rangee='';
  for(var i=1;i<=HEARTS_MAX;i++)
    rangee+=icoImg('tb-coeur','','height:26px;margin:0 2px'+(i<=S.hearts?'':';filter:grayscale(1);opacity:.28'));
  var titre=S.hearts+(S.hearts>1?' gouttes d’eau':' goutte d’eau');
  var frac=S.hearts+' '+(S.hearts>1?'Qatarāt':'Qatra')+' / '+HEARTS_MAX+' Qatarāt';
  var bas='<p class="succ-desc" style="margin:10px 4px 0;font-size:15.5px;line-height:1.55">Recharge tes Qatarāt au puits Zamzam du savoir ou attends demain, elles reviendront au complet sans le moindre effort.</p>';
  m.innerHTML='<button class="sm-close" style="top:calc(14px + env(safe-area-inset-top,0px));right:14px" onclick="closeHearts()" aria-label="Fermer">✕</button>'+
    '<div style="max-width:340px;width:100%;margin:0 auto;text-align:center">'+
    '<div style="margin-bottom:10px">'+rangee+'</div>'+
    '<h2 style="margin:8px 0 2px">'+titre+'</h2>'+
    '<p class="succ-desc" style="margin:0;font-size:15px;font-weight:800;color:var(--gold2)">'+frac+'</p>'+
    bas+'</div>';
  m.classList.add('on');
}
function closeHearts(){ var m=document.getElementById('heartsModal'); if(m)m.classList.remove('on'); }
function heartsReview(){ closeHearts(); S.bigNext=1; save(); startReview(); } // même barème que « Plus de cœurs » : la 1re recharge rend +3
function noHeartsReview(){ closeNoHearts(); startReview(_repriseL); }
/* rouvre la leçon quittée, pas la première non terminée du parcours
   (journal : index.html · RECOMMENCER ne recommençait pas) */
function noHeartsRedo(){
  var L=_repriseL||currentLesson();
  closeNoHearts();
  if(L&&lecteurPret())startDisque(L.u,L.i,true);
}
function goNoHearts(){
  stopAudio({ecran:true});   // CONTINUER à 0 qatra quitte l'écran : sa voix ne le suit pas
  /* la leçon qu'on quitte : c'est ELLE qu'on reprendra. L'évaluation n'a pas de rang : sans ça RECOMMENCER levait, et la leçon suivante finissait en évaluation */
  if(!EXAM&&!REVIEW)window.__alaqReprise?.quitter(1,curU+1,curD+1);
  _repriseL=EXAM?null:{u:curU,i:curD};
  EXAM=false;
  document.getElementById('player').classList.remove('on'); showNoHearts();
}

/* L'état de l'onboarding (ses fonctions : comptes.js) et de la fête des 7 épis (constance.js).
   ⚠️ une seule instruction, relue telle quelle par des bancs ; pendingStreak est réassigné par
   src/player et revision.js. */
let ONB={step:0,data:{}}, obAccountPending=false, pendingStreak=false;
/* escHTML, l'échappeur de toute l'app (& < > " ') : ui/parametres.js et src/ecrans l'appellent aussi.
   Le banc outils/verifier-comptes.mjs exécute le vrai. */
function escHTML(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){
  return c==='&'?'&amp;':c==='<'?'&lt;':c==='>'?'&gt;':c==='"'?'&quot;':'&#39;'; }); }

/* ⚠️ BUILD, BUILD_DATE, VERSION et BUILD_NUM restent dans ce fichier : outils/verifier-version.mjs les y lit. */
const BUILD='chrono-30s-web-458';
window.BUILD=BUILD; // lisible par la page de diagnostic (le mouchard affiche quelle version tourne VRAIMENT)
/* Date et heure de la livraison, affichées dans Paramètres › « Version de l’app » (journal : index.html · la date et l'heure de livraison) : ISO AAAA-MM-JJTHH:MM,
   heure de Paris (dateHeureFr la met en français). ⚠️ posée au moment de livrer, et sa date est celle
   du cache de sw.js (alaq-vNNN-AAAA-MM-JJ) : le portillon l'exige. */
const BUILD_DATE='2026-12-31T23:26';
window.BUILD_DATE=BUILD_DATE; // même raison que window.BUILD : lisible par les harnais et le diagnostic
/* VERSION est pour l'élève, décidée par Myriam au GO (mineur : du nouveau ou une étape de structure ;
   correctif : une réparation ; majeur : une autre app). BUILD_NUM est pour nous : le compteur du cache
   de sw.js ; verifier-version.mjs exige les mêmes nombres dans package.json, iOS et Android.
   3.23 : la grammaire de l’annexion entre dans Réviser et dans le Cours, la première vidéo
   arrive, et la main qui montre le geste passe à 5 s partout (GO de Myriam, 26/09). */
const VERSION='3.34';
const BUILD_NUM=458;
window.VERSION=VERSION; window.BUILD_NUM=BUILD_NUM; // lisibles par les harnais et le diagnostic

/* ================= JOUEUR ================= */
let QUEUE=[],qi=0,curU=0,curD=0,answered=false,picked=null,wrongCount=0,total=0,MISSED=[],inRetry=false,EXAM=false;
let _grainesSession=0;   // les graines de la leçon en cours, réassignées par finishDisque (src/player) et finishReview (revision.js)
/* ⚠️ l'état du joueur reste ici, en let classiques : src/player (un module) les lit et les réassigne par
   leur nom, et ecranRate, objectifAtteint, sigEcran, le hub Réviser et l'hôte U8 lisent ces mêmes
   liaisons ; les redéclarer dans un module les rendrait privées. sigEcran les lit sous try/catch. */
/* ⚠️ un module est différé et fetché à part : un doigt peut arriver avant lui, et hors ligne à la
   première visite il n'arrive jamais. Chaque départ classique vers le lecteur passe par ici : un toast,
   et rien ne s'ouvre (sinon un voile #player vide, à croix morte). Gardé par outils/verifier-lecteur.mjs
   et previews/_verif_lecteur.html. */
function lecteurPret(){
  if(typeof startDisque==='function'&&typeof renderStep==='function')return true;
  try{toast('Le lecteur n’est pas encore chargé — recharge la page');}catch(e){}
  return false;
}

/* ═══ LES LEÇONS : icônes du tracé, filet, bulles, hamza, tutoriels, tachkīl ═══ */

/* Les icônes du tracé, dessinées (choix de Myriam : triangle dans un cercle · flèche
   circulaire). Sans texte : le libellé ne survit que pour les lecteurs d'écran. */
const ICO_DEMO='<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12.5"/><path class="plein" d="M12.5 9.5v13l10.5-6.5z"/></svg>';
const ICO_RECO='<svg viewBox="0 0 32 32"><path d="M26 16a10 10 0 11-3.4-7.5"/><path d="M26 4.5V11h-6.5"/></svg>';

/* La carte d'une lettre nouvelle : le bouton s'allume quand le NOM est fini de sonner. */
function lettreTap(el,L){
  popIt(el);
  sayLetterName(L,objectifAtteint);
  objectifFilet();
}
/* Ceinture : le bouton ne doit jamais rester gris si un son se perd (un rappel de fin de son se perd
   dès qu'un autre son démarre). ⚠️ elle ne s'arme qu'une fois l'écran fini : jamais un minuteur qui
   valide ce que l'élève n'a pas fait. (journal : index.html · le filet allumait CONTINUER trop tôt) */
function objectifFilet(){
  var e=qi, montage=_ecranGen;
  setTimeout(function(){ if(qi===e&&montage===_ecranGen)objectifAtteint(); },2800);
}

function openSurahMenu(){
  var m=document.getElementById('surahMenu');
  if(!m){m=document.createElement('div');m.className='finish';m.id='surahMenu';document.body.appendChild(m);}
  var cur=(typeof curSourate!=='undefined')?curSourate:0;
  var items=SOURATE_PLAN.map(function(P){
    var built=(typeof P.idx!=='undefined'), active=built&&P.idx===cur;
    return '<button class="sm-item'+(active?' active':'')+'" '+(built?'onclick="pickSurah('+P.idx+')"':'disabled')+'>'+
      '<span class="sm-no">'+P.no+'</span>'+
      '<span class="sm-ar">'+P.ar+'</span>'+
      '<span class="sm-tx"><b>'+P.nom+'</b></span>'+
      (active?'<span class="sm-badge">✓</span>':(built?'':'<span class="sm-soon">à venir</span>'))+
      '</button>';}).join('');
  m.innerHTML='<div class="sm-box"><button class="sm-close" onclick="closeSurahMenu()" aria-label="Fermer">✕</button><div class="sm-list">'+items+'</div></div>';
  m.classList.add('on');
}
function closeSurahMenu(){var m=document.getElementById('surahMenu');if(m)m.classList.remove('on');}
function pickSurah(i){if(typeof curSourate!=='undefined')curSourate=i;closeSurahMenu();renderHome();}

function lvpFlip(card,consWord,proWord){ // carte recto/verso robuste (sans 3D) : écrase, bascule, joue le son visible
  try{
    const showProAfter=!card.classList.contains('flipped');
    card.classList.add('flipping');
    setTimeout(()=>{card.classList.toggle('flipped');card.classList.remove('flipping');},230);
    const w=showProAfter?proWord:consWord;
    if(w)speak(w);
    const n=(parseInt(card.dataset.taps||'0',10))+1; card.dataset.taps=n;
    if(n>=2)card.classList.add('seen');
    const wrap=card.closest&&card.closest('.lvp-cards');
    if(wrap&&wrap.dataset.gate==='1'){
      const all=[...wrap.querySelectorAll('.lvp-flip')];
      if(all.every(c=>parseInt(c.dataset.taps||'0',10)>=2)){
        const cta=document.getElementById('cta'); if(cta)cta.disabled=false;
      }
    }
  }catch(e){ try{card.classList.toggle('flipped');}catch(_){ } }
}
/* Une ligne touchée : elle s'allume, elle sonne, et quand toutes ont sonné le bouton
   s'allume — le contrat de tous les écrans, jamais une récompense sous l'exercice. */
function taprowTap(el,word){
  lvpHit(el,word);
  if(!window._tr)return;
  if(el.dataset.vu)return;
  el.dataset.vu=1; window._tr.n++;
  /* ⚠️ on attend la fin du son avant de récompenser : objectifAtteint() → playSfx → stopAudio couperait
     le son qu'on vient de lancer ; le filet de 2,8 s sert de soupape.
     (journal : index.html · le son de la dernière box) */
  if(window._tr.n>=window._tr.tot){ quandSonFini(objectifAtteint); objectifFilet(); }
}
function lvpHit(el,word){ // slides Lettres vs prolongations : rejoue l'anim + audio au tap
  try{ el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit'); }catch(e){}
  if(word) speak(word);
}
// Translittération arabe → latin : servait de repli à la voix de synthèse, retirée le 15/09.
const AR2LAT={
 'ا':'a','أ':'a','إ':'i','آ':'aa','ٱ':'a','ى':'a','ة':'a','ء':'',
 'ب':'b','ت':'t','ث':'s','ج':'dj','ح':'h','خ':'r','د':'d','ذ':'z','ر':'r','ز':'z',
 'س':'s','ش':'ch','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'r','ف':'f','ق':'k',
 'ك':'k','ل':'l','م':'m','ن':'n','ه':'h','و':'w','ي':'y','ﺀ':'',
 '\u064E':'a','\u0650':'i','\u064F':'ou','\u064B':'a','\u064D':'','\u064C':'',   // tanwin en pause : ً->a, ٍ/ٌ->rien (fini « samakoune »)
 '\u0652':'','\u0651':'','\u0670':'a','\u0640':''
};
function translit(t){ let o=''; for(const ch of (t||'')) o += (ch in AR2LAT)?AR2LAT[ch]:ch; return o.trim(); }
/* La tachkīl en rouge : le signe qui commande la prolongation doit se voir. Token --tach, le rouge des
   manuscrits, pas le corail de l'erreur (une couleur par idée). (journal : index.html · la tachkīl en rouge) */
// U+064B→U+0652 : les deux tanwīn, fatḥa, ḍamma, kasra, chedda, soukoun · U+0670 : alif poignard.
// Volontairement PAS U+0654/0655 (la hamza combinante) : elle fait partie de la lettre.
const RE_TACHKIL=/[\u064B-\u0652\u0670]/g;
/* ⚠️ ne jamais séparer un signe de sa lettre : le cluster entier part dans une seule couleur. Un span par
   signe, un calque posé par Range ou un tspan SVG échouent tous.
   (journal : index.html · trois fausses pistes pour la tachkīl) */
function tachRouge(s){
  s=String(s==null?'':s);
  if(!s)return '';
  var esc=s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  RE_TACHKIL.lastIndex=0;
  return RE_TACHKIL.test(s) ? ('<span class="tach">'+esc+'</span>') : esc;
}
/* La harakat colorée, la lettre intacte : pour un signe posé sur sa lettre, deux couches (le cluster
   coloré dessous, la lettre nue opaque dessus). tachRouge suffit pour un signe seul, porté par un tatweel.
   ⚠️ aucun blanc entre les deux spans : en white-space:pre, il décalerait la couche du dessus.
   (journal : index.html · la harakat colorée) */
function tachCalque(s){
  s=String(s==null?'':s);
  if(!s)return '';
  var ech=function(x){ return x.replace(/&/g,'&amp;').replace(/</g,'&lt;'); };
  RE_TACHKIL.lastIndex=0;
  if(!RE_TACHKIL.test(s))return ech(s);          // aucun signe : rien à superposer
  var nue=s.replace(RE_TACHKIL,'');              // la lettre (ou les lettres) sans un seul signe
  /* ⚠️ aria-hidden sur la couche du dessus : sans lui, un lecteur d'écran lirait la lettre deux fois */
  return '<span class="hkw"><span class="hkm">'+ech(s)+'</span>'+
         '<span class="hkb" aria-hidden="true">'+ech(nue)+'</span></span>';
}

function toast(m){const t=document.getElementById('toast');t.innerHTML=m;t.classList.add('on'); // innerHTML : le cœur du registre ICONES peut s'y afficher (tous les appels sont nos littéraux)
  setTimeout(()=>t.classList.remove('on'),2600);}

/* Les lettres qu'on peut OFFRIR comme leurres au clavier d'écriture (Myriam, 25/11, préview du testeur de leçons : « limiter les
   leurres aux lettres déjà enseignées : م ل ن et ا و ي ») : celles des unités 1 à curU — l'unité en cours COMPRISE, on y écrit ce qu'on
   y apprend —, celles que l'élève a déjà mémorisées, et les trois lettres de prolongation ا و ي, enseignées dès l'unité 1. Des lettres
   NUES (letterKey), rendues en tableau. (journal : coque.js · lettresEnseignees) */
function lettresEnseignees(){
  const s=new Set(['ا','و','ي']);
  for(let i=0;i<=Math.min(typeof curU==='number'?curU:0,6);i++)((UNITS[i]&&UNITS[i].letters)||[]).forEach(L=>s.add(letterKey(L)));
  try{ knownLetterSet().forEach(L=>s.add(L)); }catch(e){}
  return [...s];
}
/* ===== Carte de la Fātiḥa : les mots lisibles s'illuminent ===== */
function knownLetterSet(){ // lettres des unités dont le disque « Mémoriser » est terminé
  const set=new Set();
  UNITS.forEach((U,i)=>{
    if(!U.alpha)return;
    if(S.done[dkey(i,1)]||unitValidated(i))U.letters.forEach(L=>set.add(letterKey(L)));
  });
  if(set.has('ا'))set.add('ء'); // la hamza s'apprend avec le alif
  return set;
}
// Révélation progressive : le mot passe en ARABE une fois toutes ses lettres apprises, sinon reste en français/translittération
function arReveal(latin, ar){
  try{ var set=knownLetterSet();
    for(var i=0;i<ar.length;i++){ var c=ar[i]; if(c==='ة')c='ت'; else if(c==='ى')c='ي';
      if(!/[\u0621-\u064A]/.test(c))continue; if(!set.has(letterKey(c)))return latin; }
    return '<span class="arw">'+ar+'</span>';
  }catch(e){ return latin; }
}
function wordReadable(w,set){
  for(const ch of strip(w)){ if(!set.has(letterKey(ch)))return false; }
  return true;
}
function fatihaPct(){
  const set=knownLetterSet();let tot=0,ok=0;
  FATIHA.forEach(v=>v.split(' ').forEach(w=>{tot++;if(wordReadable(w,set))ok++;}));
  return tot?Math.round(ok/tot*100):0;
}

/* ================= ÉTAT DE LA RÉVISION ================= */
let REVIEW=false, backTo=null, REVSES=null, RECHARGE=false, REVFREE=false; // REVFREE = §3.5 : session d'entraînement libre (rien n'était dû) — cœurs oui, paliers NON
// REVSES = résultats de la session de révision en cours { mot: true|false } ; RECHARGE = reprise « recharge cœurs » d'une leçon

/* Les sons du résumé de l'unité 9 (resumeGramU9, ui/reviser.js), inscrits au chargement sans écraser une
   prise déjà en place. */
if(!SONS['بِالْقَلَمِ'])inscrireLeSon('بِالْقَلَمِ','mot-bilqalam');
if(!SONS['لِلْبِنْتِ'])inscrireLeSon('لِلْبِنْتِ','mot-lilbint');
if(!SONS['عَلَى الْبَيْتِ'])inscrireLeSon('عَلَى الْبَيْتِ','mot-alalbayt');
if(!SONS['بِسْمِ اللَّهِ'])inscrireLeSon('بِسْمِ اللَّهِ','mot-bismillah');
if(!SONS['الْحَمْدُ لِلَّهِ'])inscrireLeSon('الْحَمْدُ لِلَّهِ','mot-alhamdulillah');


/* ⚠️ Le bandeau (épi, rang, Qatarāt) n'est repeint que par refreshStats : sans lui, l'épi gagné à la leçon restait
   figé jusqu'au toucher d'un onglet. (journal : coque.js · l'épi figé au retour de leçon) */
function returnFromPlayer(){
  if(badgesAvantRetour())return;
  /* Les rappels (rappels.js) : après une FIN (leçon, révision, lecture), la carte « Ta leçon t'attend chaque jour » passe
     avant le retour, APRÈS les 7 épis et le compte, jamais empilée avec eux ; elle rappelle returnFromPlayer en se fermant.
     Sans rappels.js, ou en le quittant à moitié, rien ne change. */
  try{ if(typeof rappelAuRetour==='function'&&rappelAuRetour())return; }catch(e){}
  if(window.__alaqPuits?.reprendre())return;
  if(window.jadeMots?.retour())return;
  if(window.jadeFinExercices?.())return;
  if(backTo==='coran'){ backTo=null;window.jadeRetourCoran();return; }
  if(backTo==='reviser'&&window.jadeRetourPuits){backTo=null;window.jadeRetourPuits();return;}
  if(backTo==='reviser'){ backTo=null; showTab('reviser'); }
  else if(backTo==='cours'){ backTo=null; showTab('cours'); }
  else if(backTo==='islam'){ backTo=null; refreshStats(); showTab('islam'); }   // la fin d'une lecture du Coran (coran.js)
  else { _homeFocusPending=true; refreshStats(); renderHome(); } // au retour de leçon : recentrer sur le disque courant
}

/* An-Nās · première unité, chapitre 2. La Fātiḥa garde ses douze unités.
   Seule la page d'exercice ouverte peut annoncer sa fin au profil qui l'a lancée. */
(function(){
  'use strict';
  const base='an-nas/u1/', couverture=base+'puzzle.webp';
  const titres=['Révision','Lettres ف ش ج خ ق','Les formes','Dans la sourate','Les voyelles brèves','Les prolongations','Lire des mots','Écrire des mots','Bilan'];
  const images=['reviser','memoriser','memoriser','qoran','memoriser','memoriser','lire','ecrire','bilan'];
  const cle=n=>'U13-D'+(n-1);
  const acquis=n=>!!(S.done&&S.done[cle(n)]);
  const nb=()=>titres.filter((_,i)=>acquis(i+1)).length;
  const premier=()=>{let n=1;while(n<=9&&acquis(n))n++;return n;};
  // La Halte et son livre reposent sur sourateFinie() dans la collection.
  // Une écoute complète reste distincte, sans conditionner le chapitre.
  const disponible=()=>typeof sourateFinie==='function'&&sourateFinie();
  let attenteInvitation,invitation;
  function proposerSuite(){
    clearTimeout(attenteInvitation);
    if(invitation||_autreCompte||!S||S.nasInvitationVue||S.chapitreNas!==undefined||!disponible()||nb())return;
    const profil=S;
    let essais=0;
    function comptePret(){
      return S===profil&&!_autreCompte&&!S._fresh&&!SYNC.ailleurs()&&!_disqueEfface()&&!_appareilRendu()
        &&(!CLOUD.user?(!SB||_sessionLue||!SYNC.sessionPresente()):(_syncPret&&S._uid===CLOUD.user.id));
    }
    function proposer(){
      if(invitation||S!==profil||_autreCompte||!disponible()||nb()||S.nasInvitationVue||
        S.chapitreNas!==undefined||window.__alaqVitrine)return;
      if(!_pageLue||document.hidden||document.documentElement.classList.contains('voile-entree')||
        !comptePret()||!window.LM||!_tutPret()||revPopGene()||document.querySelector('dialog[open],#sommCiel.on')){
        if(++essais<240)attenteInvitation=setTimeout(proposer,500);
        return;
      }
      const boite=document.createElement('dialog');
      if(typeof boite.showModal!=='function')return;
      const f=invitation={boite,etat:S,uid:_proprio()};
      boite.className='finish on nas-invitation';
      boite.setAttribute('aria-labelledby','nas-suite-titre');
      boite.setAttribute('aria-describedby','nas-suite-texte');
      boite.innerHTML='<div class="nas-passage">'+
        '<div class="nas-page" aria-hidden="true"><span class="ar" lang="ar" dir="rtl">النَّاس</span></div>'+
        '<h2 id="nas-suite-titre">An-Nās est débloquée !</h2>'+
        '<p id="nas-suite-texte">Tu as terminé Al-Fātiḥa. Veux-tu commencer la sourate suivante ?</p>'+
        '<button type="button" class="nas-decouvrir" autofocus>Découvrir An-Nās</button>'+
        '<button type="button" class="nas-plus-tard">Plus tard</button></div>';
      function fermerInvitation(){
        clearInterval(f.suivi);
        if(invitation===f)invitation=null;
        if(boite.open)boite.close();
        boite.remove();
      }
      function bonnePage(){
        const accueil=document.getElementById('home');
        return comptePret()&&memeCompte(f)&&!S.nasInvitationVue&&S.chapitreNas===undefined&&
          accueil&&accueil.style.display!=='none'&&!document.querySelector('#player.on,#film.on,#onb.on');
      }
      function choisir(ouvrir){
        if(f!==invitation)return;
        const ok=bonnePage();
        fermerInvitation();
        if(!ok)return;
        S.nasInvitationVue=true;
        save();
        if(ouvrir&&memeCompte(f))aller(true);
      }
      boite.querySelector('.nas-decouvrir').onclick=()=>choisir(true);
      boite.querySelector('.nas-plus-tard').onclick=()=>choisir(false);
      boite.oncancel=e=>{e.preventDefault();choisir(false);};
      boite.onclose=fermerInvitation;
      document.body.appendChild(boite);
      boite.showModal();
      f.suivi=setInterval(()=>{if(!bonnePage()){fermerInvitation();if(S!==profil)proposerSuite();}},500);
    }
    attenteInvitation=setTimeout(proposer,1100);
  }
  const histoireDisponible=()=>disponible()&&premier()===10;
  const actif=()=>S.chapitreNas===true&&disponible();
  let fenetre=null;
  function finHalte(){
    if(!disponible()||S.nasHalte||_autreCompte)return;
    S.nasHalte=true;
    save();
  }
  function fermer(){
    if(!fenetre)return;
    const f=fenetre;
    fenetre=null;
    if(f.n&&memeCompte(f))window.__alaqReprise?.quitter(114,1,f.n);
    clearInterval(f.suivi);
    f.retirerOutils?.();
    f.boite.close();
    f.boite.remove();
    document.documentElement.style.overflow=f.defilement;
    if(f.ret&&f.ret.isConnected)f.ret.focus({preventScroll:true});
  }
  function aller(nas){
    window.__alaqReprise?.annuler();
    if(nas&&!disponible())return;
    fermer();
    S.chapitreNas=nas;
    saveLocal();
    showTab('home');
  }
  function cadre(titre){
    fermer();
    stopAudio();
    const boite=document.createElement('dialog');
    boite.className='nas-dialog';
    boite.setAttribute('aria-label',titre);
    // Le dialogue reçoit le focus initial. Le premier Tab rejoint la croix.
    boite.setAttribute('autofocus','');
    boite.innerHTML='<button class="nas-fermer" aria-label="Fermer">×</button><div class="nas-contenu"></div>';
    const f=fenetre={boite,uid:_proprio(),etat:S,ret:document.activeElement,defilement:document.documentElement.style.overflow,zone:boite.lastElementChild};
    boite.firstElementChild.onclick=fermer;
    boite.oncancel=e=>{e.preventDefault();fermer();};
    document.body.appendChild(boite);
    document.documentElement.style.overflow='hidden';
    boite.showModal();
    if(document.activeElement===boite.firstElementChild)boite.focus({preventScroll:true});
    f.suivi=setInterval(()=>{if(f===fenetre&&!memeCompte(f))fermer();},500);
    return f;
  }
  function memeCompte(f){return !_autreCompte&&S===f.etat&&f.uid===_proprio()&&disponible();}

  // Comme le film et le lecteur, chaque disque utilise la loupe commune et le
  // formulaire de signalement existant. Un seul branchement par chargement.
  /* VOYAGE AUTONOMES DEBUT */
/* Appelé par le montage commun des exercices, jamais par les récits.
   Les disques conservent leurs sons de lecture, leur micro et leurs verdicts. */
function monterVoyageAutonome(doc,disque){
  const vide=()=>{};
  const html=doc.documentElement,vue=doc.defaultView,outils=doc.querySelector('.nas-outils');
  if(!vue||!html.hasAttribute('data-alaq-disque')||!outils)return vide;
  if(doc.__retirerVoyageAutonome)doc.__retirerVoyageAutonome();
  html.dataset.voyageDisque='';
  const ancre=doc.createElement('span');
  ancre.className='vg-autonome-diya';
  ancre.setAttribute('aria-hidden','true');
  const retirerAmie=window.voyageConsigne?.(doc,ancre);
  const cta=doc.querySelector('#next,#cta'),message=doc.querySelector('#msg,#fb');
  const pied=doc.querySelector('#pied,#p-foot'),etape=doc.querySelector('#step');
  const compteur=doc.querySelector('#drops,#p-hearts'),zone=doc.querySelector('#work,#p-body');
  let quitte=false,passage=false,validation=false,ancienneReponse='',derniereValidation=-Infinity;
  /* VOYAGE SERIES NAS 1 */
  const serie=window.voyageSerie?.();
  let suspendue=false;
  const relaisSerie={
    reponse(ok){
      if(!quitte&&!suspendue)serie?.reponse(ok);
    },
    avant(suite){
      if(quitte||suspendue)return;
      suspendue=true;
      let execute=false;
      const reprendre=()=>{
        if(execute||quitte||vue.__serieNas!==relaisSerie)return;
        execute=true;suspendue=false;
        suite();
      };
      if(!serie?.avant?.(reprendre))reprendre();
    }
  };
  if(serie)vue.__serieNas=relaisSerie;
  let eau=Number(compteur?.textContent);
  const voix=new Set(),observees=new WeakSet();
  /* AN-NAS ENTREE V13 */
  const progression=doc.querySelector('#pbar-i,#fill');
  const reduit=vue.matchMedia?.('(prefers-reduced-motion: reduce)');
  // Les versions embarquées ont deux architectures. Dans l'une la consigne est
  // dans le corps, dans l'autre elle est sa sœur et doit accompagner le corps.
  const signature=()=>etape?(etape.dataset.rang||'')+' '+etape.textContent:
    zone?.querySelector('.q-title,.asm2-q,.asm2-tete')||zone?.firstElementChild;
  let cle=signature(),numero=0,mouvements=[],rebond=null,rebondAttendu=false;
  function annulerMouvement(){
    mouvements.forEach(a=>a.cancel());mouvements=[];
    rebond?.cancel();rebond=null;rebondAttendu=false;
  }
  function entreeExercice(){
    annulerMouvement();
    if(quitte||!zone?.animate||reduit?.matches)return;
    const elements=[zone.hidden?doc.querySelector('main > #meet:not([hidden]),main > #game:not([hidden])')||zone:zone],tete=doc.querySelector('main > h1');
    if(tete&&!zone.contains(tete))elements.push(tete);
    for(const el of elements)mouvements.push(el.animate(
      [{opacity:.42,translate:'20px 0'},{opacity:1,translate:'0px 0'}],
      {duration:220,easing:'ease-out'}));
  }
  function observerEcran(changements){
    const suivant=signature();
    const changement=etape?changements.some(c=>c.target===etape):suivant&&cle!==suivant;
    cle=suivant;
    if(!changement)return false;
    numero++;annulerEffet();entreeExercice();
    return true;
  }
  function animerBouton(){
    if(!rebondAttendu||!cta?.animate||cta.disabled||!/^(?:CONTINUER|J[’']AI COMPRIS)$/i.test(cta.textContent.trim()))return;
    rebondAttendu=false;rebond?.cancel();
    if(!reduit?.matches)rebond=cta.animate(
      [{transform:'scale(.98)'},{transform:'scale(1.02)'},{transform:'none'}],{duration:280});
  }
  // Une seule réponse peut patienter derrière la voix en cours. Un nouveau
  // geste, une autre voix, une nouvelle étape ou un départ l'invalident.
  let reserve=null,prochainEffet=0;
  function annulerEffet(){
    reserve=null;
    if(prochainEffet)vue.cancelAnimationFrame(prochainEffet);
    prochainEffet=0;
  }
  function finEffet(piste){
    const attente=reserve;
    if(!attente||attente.piste!==piste||prochainEffet||quitte)return;
    prochainEffet=vue.requestAnimationFrame(()=>{
      prochainEffet=0;
      if(attente!==reserve)return;
      reserve=null;
      if(quitte||passage||attente.numero!==numero||attente.cle!==signature()||
          !zone?.isConnected||doc.hidden||document.hidden||occupe()||
          performance.now()-attente.t>3000)return;
      window.playSfx?.(attente.type==='juste'?'bonne-reponse':'erreur');
    });
  }
  function visibilite(){if(doc.hidden||document.hidden)annulerEffet()}
  for(const nom of ['pointerdown','keydown','click'])doc.addEventListener(nom,annulerEffet,true);
  for(const cible of [doc,document])cible.addEventListener('visibilitychange',visibilite);
  function quitterMouvement(){
    annulerMouvement();annulerEffet();
    for(const nom of ['pointerdown','keydown','click'])doc.removeEventListener(nom,annulerEffet,true);
    for(const cible of [doc,document])cible.removeEventListener('visibilitychange',visibilite);
  }
  function occupe(){
    for(const piste of voix)if(piste.paused||piste.ended||piste.error)voix.delete(piste);
    return voix.size>0||!!doc.querySelector('.commun .prise.live,#work .recording,.commun .playing,#work .listen.playing');
  }
  function evenement(type,silence=true){
    if(quitte)return;
    document.dispatchEvent(new CustomEvent('alaq:voyage',{detail:{type,doc,ancre,disque,silence}}));
  }
  function effacer(){
    ancienneReponse='';
    delete html.dataset.vgReponse;
  }
  function reponse(type){
    if(!type||quitte||passage)return;
    const t=performance.now();
    if(ancienneReponse===type&&t-derniereValidation<200)return;
    ancienneReponse=type;derniereValidation=t;
    html.dataset.vgReponse=type;
    annulerEffet();
    const silence=occupe();
    if(silence&&voix.size===1&&!doc.hidden&&!document.hidden)
      reserve={numero,cle:signature(),type,t,piste:voix.values().next().value};
    rebondAttendu=true;animerBouton();
    evenement(type,silence);
  }

  // Les disques 1, 4 et 7 embarquent la même signature sfx-bonne-reponse.
  // Le lecteur commun la joue une fois. Ses événements ended/error et son délai
  // continuent d'appartenir au disque. Les voix, même détachées du DOM,
  // donnent priorité à la consigne dès l'appel à play(), avant le premier son.
  const media=vue.HTMLMediaElement.prototype,lire=media.play;
  const ancienSon='data:audio/mpeg;base64,//uQxAAAF7XS7BT2AAsuwuR3MyACQxDEMUCseVU5O';
  function lireDisque(...args){
    if(quitte)return lire.apply(this,args);
    const src=this.src;
    if(src.length===6155&&src.startsWith(ancienSon)){
      this.muted=true;
      if(!passage)reponse('juste');
      return lire.apply(this,args);
    }
    if(!src||src.startsWith('data:audio/wav;base64,')&&src.length<1000)return lire.apply(this,args);
    if(!observees.has(this)){
      observees.add(this);
      const fin=()=>{
        if(this.paused||this.ended||this.error)voix.delete(this);
        if(this.ended||this.error)finEffet(this);
      };
      for(const nom of ['pause','ended','error','emptied'])this.addEventListener(nom,fin);
    }
    annulerEffet();
    voix.add(this);
    evenement('voix');
    let appel;
    try{appel=lire.apply(this,args)}catch(e){voix.delete(this);throw e}
    appel?.catch(()=>{if(this.paused){voix.delete(this);finEffet(this)}});
    return appel;
  }
  media.play=lireDisque;
  function action(e){
    const cible=e.target.closest?.('button');
    if(!cible||cible.disabled)return;
    if(cible===cta||cible.id==='reset'){
      const nom=cible.textContent.trim().toUpperCase();
      validation=nom==='VALIDER';
      if(!validation){
        annulerEffet();passage=true;effacer();evenement('suite');
        if(cible===cta&&nom==='CONTINUER'){
          for(const piste of voix)piste.pause();
          voix.clear();
          stopAudio({ecran:true});
        }
        // Une ancienne récompense lancée sur Continuer ne doit pas rejouer.
        vue.queueMicrotask(()=>{passage=false});
      }
    }else if(cible.matches('.prise,.ecoute,.moi,.listen,.sans,.record,.mic,[data-lecture]')){
      evenement('voix');
    }
  }
  doc.addEventListener('click',action,true);
  const etat=()=>{
    if(pied?.matches('.bad')||message?.matches('.bad'))return 'erreur';
    if(pied?.matches('.ok')||message?.matches('.good,.ok'))return 'juste';
    return '';
  };
  const compteAssocies=()=>zone?.querySelectorAll('.matches .tile.right, .apf-cols.duo .apf-carte.faite[data-cote=seul], #apfFaites .apf-paire').length||0;
  let ancienEtat=etat(),associes=compteAssocies();
  const obs=new vue.MutationObserver(changements=>{
    if(quitte)return;
    const nouvelleEau=Number(compteur?.textContent);
    const perte=nouvelleEau<eau;
    eau=nouvelleEau;
    const etatActuel=etat();
    const association=compteAssocies();
    const nouvellePaire=association>associes;
    associes=association;
    const precedent=ancienEtat;
    ancienEtat=etatActuel;
    const nouvelEcran=observerEcran(changements);
    if(!nouvelEcran&&!passage)animerBouton();
    if(nouvelEcran||passage){validation=false;effacer();return}
    const valide=validation;
    validation=false;
    const mot=message?.textContent.trim();
    const marqueErreur=zone?.querySelector('.choices .bad,.matches .bad,.options .no,.entry.no,.box.bad,.box.no');
    const refuse=perte||etatActuel==='erreur'&&precedent!==etatActuel||
      valide&&(marqueErreur||mot&&zone?.querySelector('#field,#entry,.entry,.box'));
    // Un message du micro n'est pas un verdict. Les couleurs, les cartes
    // corrigées et les paires proviennent toujours du lecteur lui-même.
    if(refuse){reponse('erreur');return}
    if(etatActuel==='juste'&&precedent!==etatActuel||nouvellePaire||
       valide&&!marqueErreur&&zone?.querySelector('.choices .right,.options .yes,#field.ok,#entry.gold,.entry.yes')){
      reponse('juste');return
    }
    if(!etatActuel&&!mot&&!marqueErreur&&ancienneReponse==='erreur')effacer();
  });
  const texte={childList:true,subtree:true,characterData:true};
  for(const noeud of [etape,compteur])if(noeud)obs.observe(noeud,texte);
  for(const noeud of [message,pied,cta])if(noeud)obs.observe(noeud,{...texte,attributes:true,attributeFilter:['class','disabled']});
  if(zone)obs.observe(zone,{childList:true,subtree:true});
  if(etape)obs.observe(etape,{...texte,attributes:true,attributeFilter:['data-rang']});
  if(!etape&&progression)obs.observe(progression,{attributes:true,attributeFilter:['style']});
  entreeExercice();
  function retirer(){
    if(quitte)return;
    evenement('fermeture');quitte=true;
    if(vue.__serieNas===relaisSerie)delete vue.__serieNas;
    serie?.fermer();
    obs.disconnect();quitterMouvement();voix.clear();
    if(media.play===lireDisque)media.play=lire;
    doc.removeEventListener('click',action,true);
    vue.removeEventListener('pagehide',retirer);
    retirerAmie?.();ancre.remove();effacer();delete html.dataset.voyageDisque;
    delete doc.__retirerVoyageAutonome;
  }
  doc.__retirerVoyageAutonome=retirer;
  vue.addEventListener('pagehide',retirer,{once:true});
  return retirer;
}
  /* VOYAGE AUTONOMES FIN */
  function outilsDisque(f,doc){
    window.voyageMotsCadre?.(doc);
    const {boite,page,zone,n}=f, vue=page.contentWindow;
    const joueur=doc.querySelector('#player,main'), corps=doc.getElementById('p-body')||joueur;
    const pied=doc.querySelector('#p-foot,#pied,main > #msg');
    if(!pied||!joueur)return;
    const style=doc.createElement('style');
    style.textContent=`
      body{height:100%;height:100dvh}
      html{height:100%}
      body main{background:transparent;max-height:none;padding:calc(5px + var(--nas-haut)) calc(16px + var(--nas-droite)) calc(15px + var(--nas-bas)) calc(16px + var(--nas-gauche))}
      main > #pied{margin:0 calc(-16px - var(--nas-droite)) calc(-15px - var(--nas-bas)) calc(-16px - var(--nas-gauche));padding:16px calc(22px + var(--nas-droite)) calc(20px + var(--nas-bas)) calc(22px + var(--nas-gauche))}
      /* Une lettre déjà géante est un dessin ajusté à sa carte. Agrandir tout
         le dessin, jamais son texte seul qui déborderait de la fenêtre SVG. */
      main.loupe-on .glyph text{font-size:300px!important}
      main.loupe-on .glyph{width:93%;height:93%;max-width:93%;max-height:93%}
      #player{padding-inline:var(--nas-gauche) var(--nas-droite)}
      #player .p-top{max-width:480px;width:100%;margin-inline:auto;padding-top:calc(13px + var(--nas-haut))}
      #player .p-foot{padding-bottom:calc(16px + var(--nas-bas))}
      .nas-outils{flex:none;display:flex;align-items:center;width:auto;height:44px;margin-inline:-4px -12px}
      #player .nas-outils{width:100%;max-width:560px;margin:0 auto;padding-left:12px;padding-right:3px}
      .nas-outils button{display:grid;place-items:center;position:static;width:44px;height:44px;min-width:44px;min-height:44px;background:none;border:0;box-shadow:none;padding:0;cursor:pointer;line-height:1}
      .nas-outils .p-flag{color:#e36a52;font-size:29px;font-weight:700;margin-left:auto}
      html.clair .nas-outils .p-flag{color:#b3411f}
      /* Comme dans Al-Fātiḥa, le drapeau descend dans le bandeau de verdict. */
      .nas-outils:has(+ :is(#pied,#p-foot):is(.ok,.bad)) .p-flag{position:relative;top:44px;z-index:3}
      #player #p-foot:is(.ok,.bad) #fb{padding-right:24px}
      .nas-outils .p-loupe[hidden],.nas-outils .lp-clair,html.clair .nas-outils .lp-sombre{display:none!important}
      .nas-outils img{display:block;width:28px;height:28px;transition:transform .2s}
      html.clair .nas-outils .lp-clair{display:block!important}
      .nas-outils .on img{transform:scale(1.45)}
      main > #msg:empty{min-height:0;padding:0}
      main:has(.nas-outils.a-loupe) .glass{display:none}
      main.loupe-on > section:not(#game){overflow:auto;justify-content:safe center!important}
      /* Réserver le message, la démo et la reprise avant de dimensionner
         la feuille. Son repère carré reste identique pour la main et le doigt. */
      #work:has(#trace){gap:4px;padding-block:4px 8px;overflow:auto;justify-content:safe center}
      #work #trace{width:auto;height:min(96cqw,48cqh,325px,calc(80% - 70px))}
      #work #traceMsg{font-size:min(16px,5cqw)}
      main.loupe-on #work #trace{height:min(99cqw,60cqh,406px,calc(100% - 88px))}
      main.loupe-on .amGroup:not(.amSolo) .amPiece bdi{font-size:min(10.5vh,17vw,72px)!important}
      main.loupe-on .amGroup:not(.amSolo) .amRight bdi{top:.14em}
      main.loupe-on > section > *{flex-shrink:0}
    `;
    doc.head.appendChild(style);
    // Dans WKWebView, env(safe-area-*) peut valoir zéro dans la sous-page.
    function marges(){
      const cs=getComputedStyle(zone), racine=doc.documentElement.style;
      racine.setProperty('--nas-haut',cs.scrollPaddingTop);
      racine.setProperty('--nas-droite',cs.scrollPaddingRight);
      racine.setProperty('--nas-bas',cs.scrollPaddingBottom);
      racine.setProperty('--nas-gauche',cs.scrollPaddingLeft);
    }
    marges();
    window.addEventListener('resize',marges);
    // La barre Android peut s'afficher sans redimensionner la fenêtre.
    // L'iframe hérite alors de la hauteur réellement réservée par le parent.
    const bas=document.createElement('div');
    bas.style.cssText='position:absolute;visibility:hidden;pointer-events:none;width:1px;height:var(--zone-basse)';
    zone.append(bas);
    const observerBas=new ResizeObserver(marges);
    observerBas.observe(bas);
    const rang=doc.createElement('div');
    rang.className='nas-outils';
    rang.innerHTML='<button type="button" class="p-flag" aria-label="Signaler un problème">⚑</button>';
    pied.before(rang);
    const drapeau=rang.firstChild;
    // Un oral peut déjà être monté au chargement du disque.
    const pauseOrale=doc.querySelector('.commun .pause-orale');
    if(pauseOrale)drapeau.before(pauseOrale);
    const etape=doc.getElementById('step');
    function ecran(){
      if(boite.querySelector('.nas-correction'))return 'On corrige tes erreurs';
      if(n===1)return 'Écran '+(Number(vue.qi||0)+1);
      return [etape?.dataset.rang,etape?.textContent.trim(),doc.querySelector('h1')?.textContent.trim()].filter(Boolean).join(' · ');
    }
    let contexte='',retour;
    boite.ecranNas=()=>contexte||('An-Nās U1-D'+n+' · '+ecran()).slice(0,120);
    const loupe=window.__alaqLoupeNas({corps,pied:rang,joueur,ecranCourant:()=>[ecran(),0]});

    // Un dialog ouvert par showModal rend le reste de la page inerte.
    // On y déplace les contrôles réels, puis on les remet à leur place.
    const feuille=document.getElementById('sigSheet'), voile=document.getElementById('sigVoile'), toast=document.getElementById('toast');
    const ancre=document.createComment('signalement'), placeToast=document.createComment('toast');
    const fermer=boite.querySelector('.nas-fermer');
    toast.before(placeToast);boite.append(toast);
    boite.retourSignalement=()=>{
      if(!contexte)return;
      contexte='';
      ancre.replaceWith(voile,feuille);
      zone.inert=!!f.pause;
      fermer.inert=false;
      if(f.pause)f.pause.inert=false;
      (f.pause?.querySelector('.p-flag')||retour)?.focus({preventScroll:true});
    };
    drapeau.onclick=vue.__alaqSignaler=()=>{
      if(f!==fenetre||contexte)return;
      contexte=boite.ecranNas();
      retour=boite.querySelector('.nas-correction .p-flag')||drapeau;
      voile.before(ancre);
      boite.append(voile,feuille);
      zone.inert=fermer.inert=true;
      if(f.pause)f.pause.inert=true;
      sigOuvrir();
      feuille.querySelector('.sig-opt').focus({preventScroll:true});
    };
    const quitter=boite.oncancel;
    boite.oncancel=e=>{if(contexte){e.preventDefault();sigFermer();}else quitter(e);};
    const retirerVoyage=monterVoyageAutonome(doc,n); /* VOYAGE AUTONOMES */
    f.retirerOutils=()=>{
      retirerVoyage(); /* VOYAGE AUTONOMES */
      window.removeEventListener('resize',marges);
      observerBas.disconnect();bas.remove();
      if(contexte)sigFermer();
      placeToast.replaceWith(toast);
      loupe.detruire();
    };
  }
  function afficher(n){
    if(!disponible()||(n===0?!histoireDisponible():!actif()||n<1||n>9||n>premier()))return;
    if(n===0){
      const compte={uid:_proprio(),etat:S};
      if(!memeCompte(compte))return;
      fermer();
      stopAudio();
      if(window.LM?.lireNas?.(()=>memeCompte(compte)))return;
      const attente=cadre('L’âne du père d’Omar');
      attente.zone.innerHTML='<div class="nas-resultat"><h2>Lecteur indisponible</h2><button>Réessayer</button></div>';
      attente.zone.querySelector('button').onclick=()=>afficher(0);
      return;
    }
    const titre=titres[n-1];
    const f=cadre(titre);
    f.n=n;
    f.boite.classList.add('nas-disque');
    const page=f.page=document.createElement('iframe');
    page.title=titre;
    if([1,4,7,9].includes(n))page.allow='microphone \'self\'';
    page.src=base+'d'+n+'.html?theme='+(themeClair()?'clair':'sombre');
    f.zone.textContent='Chargement…';
    page.onload=()=>{
      if(f!==fenetre)return;
      const doc=page.contentDocument;
      if(!doc||!doc.querySelector('[data-alaq-disque="'+n+'"]')){
        f.zone.innerHTML='<div class="nas-resultat"><h2>Chargement interrompu</h2><button>Réessayer</button></div>';
        f.zone.querySelector('button').onclick=()=>afficher(n);
        return;
      }
      f.zone.firstChild.remove();
      if(n)outilsDisque(f,doc);
      if(n&&memeCompte(f))window.__alaqReprise?.ouverte(114,1,n);
      doc.addEventListener('keydown',e=>{if(e.key==='Escape')fermer();});
    };
    f.zone.appendChild(page);
  }
  function bilan(){
    const plein=histoireDisponible();
    const f=cadre('Mes pièces');
    f.zone.innerHTML='<div class="nas-resultat"><h2>Mes pièces</h2>'+pieces()+
      '<p>'+(plein?'L’âne du père d’Omar':nb()+' / 9 pièces')+'</p><button>'+(plein?'Écouter l’histoire':'Retour au parcours')+'</button></div>';
    f.zone.querySelector('button').onclick=()=>plein?afficher(0):fermer();
  }
  function corriger(source,reprendre){
    const f=fenetre;
    if(!f||!f.n||source!==f.page?.contentWindow||!memeCompte(f)||f.pause)return;
    const doc=f.page.contentDocument;
    const etape=f.pause=document.createElement('section');
    etape.className='player on nas-correction';
    etape.setAttribute('aria-label','On corrige tes erreurs');
    // La barre et le pied reprennent les classes du lecteur, sans dupliquer ses identifiants.
    const barre=document.querySelector('#player .p-top').cloneNode(true);
    barre.querySelector('.p-close').removeAttribute('onclick');
    barre.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
    barre.querySelector('.p-close').onclick=fermer;
    barre.querySelector('.pbar i').style.width='100%';
    barre.querySelector('.hearts span').textContent=doc.querySelector('#drops,#p-hearts').textContent;
    etape.appendChild(barre);
    etape.insertAdjacentHTML('beforeend','<div class="p-body p-center">'+window.__alaqLecteur.illustrationCorrection()+'</div>'+
      '<div class="p-foot"><button type="button" class="p-flag" aria-label="Signaler un problème">⚑</button>'+
      '<button class="cta" type="button">CORRIGER</button></div>');
    etape.querySelector('.p-flag').onclick=()=>source.__alaqSignaler();
    const bouton=etape.querySelector('.cta');
    bouton.onclick=()=>{
      if(f!==fenetre||f.pause!==etape||!memeCompte(f))return;
      bouton.disabled=true;
      etape.remove();
      f.pause=null;
      f.zone.inert=false;
      f.boite.querySelector('.nas-fermer').hidden=false;
      reprendre();
      source.focus();
    };
    f.zone.inert=true;
    f.boite.querySelector('.nas-fermer').hidden=true;
    f.boite.appendChild(etape);
    etape.tabIndex=-1;
    etape.focus({preventScroll:true});
  }
  window.addEventListener('message',e=>{
    const f=fenetre,m=e.data;
    if(!f||!f.page||e.origin!==location.origin||e.source!==f.page.contentWindow||!m||m.type!=='alaq-nas'||m.disque!==f.n)return;
    if(m.action==='fermer'||!memeCompte(f)){fermer();return;}
    const n=f.n;
    if(!n||m.action!=='fini'||f.pause||!actif()||n>premier())return;
    const {total,erreurs}=m.resultat||{};
    if(!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(erreurs)||erreurs<0||erreurs>total)return;
    const taux=Math.round(100*(total-erreurs)/total);
    fermer();
    const gain=(n===9?20:10)*(acquis(n)?0.5:1);
    if(!acquis(n))window.voyageDebloque?.();
    S.done[cle(n)]=true;
    S.xp=(S.xp||0)+gain;
    if(typeof compterEtape==='function')compterEtape('lecon');
    validerJour();
    pendingStreak=feteJourPending; feteJourPending=false;
    bumpConstance('learn');
    save();
    const graines=gagnerGraines(GRAINES.lecon);
    try{SYNC.graines(cle(n),false,false);}catch(_){}
    checkBadges({noMistake:erreurs===0});
    window.__alaqLecteur.afficherFinLecon(n===9?'Unité '+toAr(1)+' validée !':'Leçon terminée !',gain,taux,graines);
  });
  function pieces(){return window.LM&&window.LM.piecesNas?window.LM.piecesNas(titres.map((_,i)=>acquis(i+1))):'<span>'+nb()+' / 9</span>';}
  function accueil(h){
    if(window._homeScroll)window.removeEventListener('scroll',window._homeScroll);
    window._homeBanners=[];
    const libre=premier(),complet=libre===10;
    h.innerHTML='<div class="unit-head" id="unitBanner" style="--accent:'+unitAccent(0)+'" data-u="0">'+
      '<div class="uh-main"><button class="uh-top" id="uhTop" type="button" aria-haspopup="dialog" aria-controls="sommCiel" onclick="openSurahMenu()">CHAPITRE 2 : SOURATE <span class="uh-nobr">AN-NĀS</span></button>'+
      '<h2><button id="uhTitle" type="button" aria-haspopup="dialog" aria-controls="sommCiel" onclick="openSurahMenu()"><span class="uh-l1">Unité 1 : Lettres <span class="uh-let" lang="ar" dir="rtl">ف ش ج خ ق</span></span></button></h2></div>'+
      '<button class="uh-burger" type="button" aria-haspopup="dialog" aria-controls="sommCiel" aria-label="Choisir une sourate"><img src="'+ico('tab-parchemin')+'" alt=""></button>'+
      '</div>'+
      '<div class="unit-sec" data-u="0" style="--accent:'+unitAccent(0)+'"><div class="path" id="nas-parcours"></div></div>';
    h.querySelector('.uh-burger').onclick=()=>window.openSurahMenu();
    if(window.LM&&window.LM.bandeauNas)window.LM.bandeauNas(h.querySelector('#unitBanner'),titres.map((_,i)=>acquis(i+1)),()=>bilan());
    const path=h.querySelector('.path');
    titres.forEach((nom,i)=>{
      const n=i+1,done=acquis(n),possible=n<=libre;
      const node=document.createElement('div');
      node.style.transform='translateX('+OFFS[i]+'px)';
      node.className='node '+(possible?(done?'done':'current'):'locked');
      node.innerHTML='<div class="bwrap"><div class="ring"></div><button class="bubble" '+(possible?'':'disabled')+' aria-label="'+nom+'"><span class="bi"'+(possible?'':' style="opacity:.62"')+'><img class="bimg" alt="" src="'+discImg({img:images[i]},possible)+'"></span></button></div>';
      if(possible)node.querySelector('button').onclick=e=>{
        e.stopPropagation();
        discTip(node,12,i,nom,done);
        const b=node.querySelector('.dt-go');
        if(b){
          requestAnimationFrame(()=>{
            if(!b.isConnected)return;
            const bottom=b.getBoundingClientRect().bottom+94;
            if(bottom>innerHeight)window.scrollBy(0,bottom-innerHeight);
          });
        }
        if(b)b.onclick=ev=>{ev.stopPropagation();discTipClose();afficher(n);};
      };
      path.appendChild(node);
    });
    requestAnimationFrame(()=>{
      if(!path.isConnected||!actif()||h.style.display==='none')return;
      if(libre<=2)window.scrollTo(0,0);
      else (complet?path.lastElementChild:path.querySelector('.current'))?.scrollIntoView({block:'center'});
    });
  }
  window.__alaqNas=Object.freeze({actif,corriger,
    pistePiece(cle){
      const fichier=urlDe(cle);
      return fichier?new URL(fichier,document.baseURI).href:null;
    },
    finHalte,proposerSuite,disponible,histoireDisponible,couverture,ouvrir:()=>aller(true),fatiha:()=>aller(false),reprendre:n=>{if(Number.isInteger(n)&&n>=1&&n<=9)afficher(n);},histoire:()=>afficher(0),accueil});
})();

/* DEBUT REPRISE LEÇON */
/* Dernière leçon. Chargé une seule fois dans la coque, après les deux parcours.
   Seuls les numéros affichés et l'état d'ouverture suivent le profil. Le lecteur
   reste seul responsable des réponses, du micro et des récompenses. */
(function(){
  'use strict';
  if(window.__alaqReprise)return;
  const initial=S, proprietaire=initial._uid||initial._uidVu||null;
  const depart=initial.derniereLecon;
  let attente=0, abandon=false;
  function annuler(){
    abandon=true;
    clearTimeout(attente);
    document.removeEventListener('pointerdown',choix,true);
  }
  function choix(e){
    if(e.target.closest?.('#home, #botnav, #sommCiel, #plusFeuille'))annuler();
  }
  function memePage(){
    return !!S && !_autreCompte && !S._fresh && !window.__alaqVitrine &&
      !SYNC.ailleurs() && !_disqueEfface() && !_appareilRendu() &&
      (!(S._uid||S._uidVu)||_proprio()===(S._uid||S._uidVu));
  }
  function ouverte(sourate,unite,disque,recharge){
    annuler();
    try {
      if(!memePage()||!S.onboarded)return;
      const id=sourate===114?'U13-D'+(disque-1):dkey(unite-1,disque-1);
      S.derniereLecon={sourate,unite,disque,enCours:!recharge,dejaValidee:!!S.done[id]};
      saveLocal();
    }catch(_){}
  }
  function quitter(sourate,unite,disque){
    try {
      const d=S.derniereLecon;
      if(!d||!d.enCours||d.sourate!==sourate||d.unite!==unite||d.disque!==disque||!memePage())return;
      d.enCours=false;
      saveLocal();
    }catch(_){}
  }
  function autorisee(d){
    if(!d||!Number.isInteger(d.unite)||d.unite<1||!Number.isInteger(d.disque)||d.disque<1)return false;
    if(d.sourate===114){
      if(d.unite!==1||d.disque>9||!window.__alaqNas.disponible())return false;
      for(let j=0;j<d.disque-1;j++) if(!S.done['U13-D'+j])return false;
      return true;
    }
    if(d.sourate!==1)return false;
    const u=d.unite-1, i=d.disque-1, unite=UNITS[u];
    if(!unite||unite.no!==d.unite||!unite.ready||!unitUnlocked(u))return false;
    const entree=discsFor(u)[i];
    return !!entree&&!entree.aVenir&&(i===0||!!S.done[dkey(u,i-1)]);
  }
  function comptePret(){
    if(CLOUD.user)return _syncPret&&proprietaire===CLOUD.user.id&&S._uid===proprietaire;
    return !proprietaire&&!SYNC.sessionPresente()&&(!SB||_sessionLue);
  }
  function libre(){
    return !document.hidden&&!document.documentElement.classList.contains('voile-entree')&&
      !document.querySelector('dialog[open],#essaiOral,#lmPopup.on,#revPopVoile,.disc-tip')&&
      !!window.LM&&_tutPret()&&!revPopGene()&&!pendingStreak&&!obAccountPending;
  }
  function reporter(){if(!abandon)attente=setTimeout(essayer,350);}
  function essayer(){
    try{
      if(abandon||!memePage()||!S.onboarded||S!==initial||S.derniereLecon!==depart||
        localStorage.getItem('alaq_cnx')==='1'||(CLOUD.user&&CLOUD.user.id!==proprietaire))return annuler();
      const home=document.getElementById('home');
      if(home&&home.style.display==='none')return annuler();
      if(!_pageLue||!comptePret()||!libre()||!home||!window.__alaqNas||
        typeof window.startDisque!=='function'||typeof window.renderStep!=='function')return reporter();
      if(!autorisee(depart))return annuler();
      // Consommer la tentative AVANT de repeindre. Aucun changement d'onglet,
      // retour d'arrière-plan ou choix de chapitre ne rejoue ce démarrage.
      annuler();
      const nas=depart.sourate===114, u=depart.unite-1, i=depart.disque-1;
      if(nas!==window.__alaqNas.actif()){
        if(nas)window.__alaqNas.ouvrir(); else window.__alaqNas.fatiha();
      }
      const cible=nas?'#nas-parcours':'#home .unit-sec[data-u="'+u+'"] .path';
      const bouton=document.querySelectorAll(cible+' > .node .bubble')[i];
      if(!bouton||bouton.disabled||bouton.closest('.locked,.jump'))return;
      if(!nas&&typeof setBanner==='function')setBanner(u);
      bouton.scrollIntoView({block:'center',behavior:'instant'});
      const id=nas?'U13-D'+i:dkey(u,i);
      // Reprendre une relecture interrompue, mais pas un disque qui vient
      // d'être validé. La reprise n'attribue jamais de récompense.
      if(depart.enCours!==true||!!S.done[id]!==!!depart.dejaValidee||
        !(S.hearts>0)||!libre()||!memePage())return;
      if(nas)window.__alaqNas.reprendre(depart.disque);
      else window.startDisque(u,i);
    }catch(_){annuler();}
  }
  window.__alaqReprise=Object.freeze({ouverte,quitter,annuler});
  if(depart&&!initial._fresh&&!location.hash&&!window.__alaqVitrine){
    document.addEventListener('pointerdown',choix,true);
    attente=setTimeout(essayer,1250);
  }
})();
/* FIN REPRISE LEÇON */

document.getElementById('blogo').src=LOGO;
/* fermer le menu des sourates au clic ailleurs */
document.addEventListener('click',function(e){
  const m=document.getElementById('smenu');
  if(m&&!e.target.closest('.spick'))m.classList.remove('open');
});
/* Service worker (hors ligne, audios en cache). ⛔ jamais en local : son cache ressert les octets vus la
   première fois sous un nom, et « vider le cache » du navigateur n'y touche pas. ⚠️ en local on désinscrit
   aussi ce qui traîne et on vide ses caches, sinon un sw déjà posé contrôle la page pour toujours.
   (journal : index.html · le service worker en local) */
if('serviceWorker'in navigator&&location.protocol!=='file:'){
  const enLocal=location.hostname==='localhost'||location.hostname==='127.0.0.1'||location.hostname==='[::1]';
  if(window.__alaqVitrine){ /* mode vitrine (vitrine.js) : ni service worker, ni cache touché */ }
  else if(enLocal){
    navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});
    /* sauf les sourates téléchargées par coran.js : ce n'est pas un cache du sw, la production les garde aussi */
    if(window.caches)caches.keys().then(ks=>ks.forEach(k=>{ if(k!=='alaq-coran-hors')caches.delete(k); })).catch(()=>{});
  }else{
    /* une installation qui échoue n'est jamais silencieuse : un ticket part */
    try{navigator.serviceWorker.register('sw.js')
      .then(function(reg){ try{suivreLesMisesAJour(reg);}catch(e){} verifierPuisPrecharger(reg); })
      .catch(function(err){try{tikEnvoyer('sw',String(err&&err.message||err).slice(0,300))}catch(e){}});}catch(e){}
  }
}
/* LES MISES À JOUR NE SONT PLUS SILENCIEUSES (Myriam, 17/11 : deux élèves restées des semaines sur une version
   d'octobre, sans aucun signal). ① au retour dans l'app, le navigateur revérifie sw.js (au plus toutes les 30 min) ;
   ② une mise à jour qui n'a pas pu s'installer envoie un ticket (le sw neuf finit « redundant » sans être passé par
   « installed ») : le build, le stockage, les fichiers que sw.js n'a pas pu ranger ; ③ quand la nouvelle version prend
   la main, la page se recharge — SEULEMENT au repos : l'accueil, aucun écran ouvert (jamais en pleine leçon).
   « Ouvert » = un enfant direct de <body> qui porte .on : leçon, Coran, fin, 7 épis, badge, onboarding, feuilles.
   Garde : outils/verifier-mises-a-jour.mjs. (journal : coque.js · les mises à jour silencieuses) */
let _majPrete=false, _majVerifiee=0, _majManque='';
function _auRepos(){
  const h=document.getElementById('home');
  return !!(h&&h.style.display!=='none'&&!document.querySelector('body > .on'));
}
function _rechargerSiPret(){
  if(!_majPrete||!_auRepos())return;
  try{ if(Date.now()-(+sessionStorage.getItem('alaq_maj_recharge')||0)<60000)return;   // jamais en boucle
       sessionStorage.setItem('alaq_maj_recharge',String(Date.now())); }catch(e){}
  location.reload();
}
function _ticketMajRatee(){
  const envoyer=function(sto){ try{ tikEnvoyer('sw-maj','mise à jour non installée · build '+BUILD_NUM+(sto?' · stockage '+sto:'')+(_majManque?' · manquent : '+_majManque:'')); }catch(e){} };
  setTimeout(function(){   // le message « sw-echec » de sw.js arrive juste avant ou juste après « redundant »
    try{ navigator.storage.estimate().then(function(x){ envoyer(Math.round(x.usage/1048576)+' Mo sur '+Math.round(x.quota/1048576)+' Mo'); },function(){ envoyer(''); }); }
    catch(e){ envoyer(''); }
  },1500);
}
/* À CHAQUE OUVERTURE : on demande d'abord s'il existe une version neuve, et on ne pré-charge les médias que s'il n'y en
   a pas — un pré-chargement en cours retient la nouvelle (voir sw.js). Hors ligne, la demande échoue et on continue. */
function verifierPuisPrecharger(reg){
  const precharger=function(){
    if(reg.active&&(reg.installing||reg.waiting))return;   // une mise à jour arrive : rien pour l'ancienne (à la 1re installation, rien à retenir)
    try{navigator.serviceWorker.ready.then(function(r){r.active&&r.active.postMessage('precache');});}catch(e){}
  };
  _majVerifiee=Date.now();
  try{reg.update().catch(function(){}).then(precharger);}catch(e){precharger();}
}
function suivreLesMisesAJour(reg){
  const sw=navigator.serviceWorker; let controlee=!!sw.controller;
  sw.addEventListener('controllerchange',function(){
    if(!controlee){ controlee=true; return; }   // la toute première installation : la page est déjà neuve
    _majPrete=true; _rechargerSiPret();
  });
  sw.addEventListener('message',function(e){ if(e.data&&e.data.type==='sw-echec')_majManque=String(e.data.manque||'').slice(0,200); });
  reg.addEventListener('updatefound',function(){
    const w=reg.installing; if(!w)return; let installee=false;
    w.addEventListener('statechange',function(){
      if(w.state==='installed'||w.state==='activating'||w.state==='activated')installee=true;
      else if(w.state==='redundant'&&!installee&&navigator.onLine!==false)_ticketMajRatee();   // hors ligne, l'échec est attendu
    });
  });
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='visible'&&Date.now()-_majVerifiee>18e5){ _majVerifiee=Date.now(); try{reg.update().catch(function(){});}catch(e){} }
    _rechargerSiPret();
  });
  setInterval(_rechargerSiPret,5000);
}
(function(){const b=document.getElementById('sndtog');if(b)b.textContent=SND?'🔊':'🔇';})();
/* Les minutes de l'objectif : 15 s de leçon visible = 15 s comptées. Le lecteur fermé
   ou l'onglet caché ne comptent pas. */
setInterval(function(){ try{
  var pl=document.getElementById('player');
  if(pl&&pl.classList.contains('on')&&document.visibilityState==='visible')objAddSec(15);
}catch(e){} },15000);
/* Supabase est en defer, et un script defer s'exécute avant DOMContentLoaded : window.supabase est là.
   ⚠️ SB est un let de progression.js : le réassigner ici écrit la même liaison, pas une copie. */
var _pageLue=false;       // DOMContentLoaded passé : le client existe (le lien #connexion l'attend)
var _voileAttendu=false;  // un écran va s'ouvrir tout seul et lèvera lui-même le voile d'entrée (index.html)
document.addEventListener('DOMContentLoaded',function(){
  /* ⛔ LA MÊME GARDE QU'EN HAUT DE progression.js : le client se crée à DEUX endroits
     (ici, en rattrapage si le bundle differé n'était pas prêt) — n'en garder qu'un
     laissait la porte ouverte, mesuré le 26/09. */
  try{ if(window.supabase&&!SB&&!(typeof _posteDeDeveloppement==='function'&&_posteDeDeveloppement()&&!window.__alaqNuageLocal))
    SB=window.supabase.createClient(SUPA_URL,SUPA_ANON,
    {auth:{persistSession:true,autoRefreshToken:true}}); }catch(e){}
  _pageLue=true;
  /* mode vitrine (vitrine.js) : le client ne sert qu'à la session — ni nuage lu, ni contenu, ni pré-chargement */
  if(window.__alaqVitrine)return;
  /* la session lue, verrouConnexion (comptes.js) a ouvert la connexion s'il le fallait (elle lève le voile) : sinon le voile tombe là */
  var apresLaSession=function(){ if(!_voileAttendu)try{ document.documentElement.classList.remove('voile-entree'); }catch(e){} };
  try{ Promise.resolve(cloudInit()).then(apresLaSession,apresLaSession); }catch(e){ apresLaSession(); }
  try{contentPull();}catch(e){} // le contenu des tables, une fois SB prêt
  try{rappelDemarrer();}catch(e){} // les rappels (rappels.js) : le plan de la visite, sitôt le nuage lu — jamais avant le premier rendu
});
try{if(!window.__alaqVitrine&&navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){} // demande au navigateur de NE PAS purger le stockage (connexion + progression)

/* ⚠️ le premier rendu est synchrone : refreshStats (qui appelle updRankBadge sans garde) et showTab('home').
   Tout ce qu'ils touchent doit venir d'un script classique chargé plus haut. */
refreshStats();
showTab('home');
/* le compteur anonyme (signalements.js), AVANT que les arrivées ci-dessous ne nettoient l'adresse ou n'écrivent l'état */
if(typeof compterOuverture==='function')compterOuverture();
/* alaq.fr ▸ « J'ai déjà un compte » arrive sur app.alaq.fr#connexion : l'écran de
   connexion s'ouvre directement, sans traverser l'accueil ni l'onboarding.
   ⛔ Il attend le client et la session (8 s au plus) : à 200 ms ils n'étaient pas toujours là, et la carte restait
   « Connexion indisponible ». (journal : coque.js · le lien #connexion ouvrait la carte sans client) */
if(location.hash==='#connexion'){
  try{history.replaceState(null,'',location.pathname);}catch(e){}
  _voileAttendu=true;
  var _essaisCnx=0;
  setTimeout(function attendre(){ try{
    if(CLOUD.user){ document.documentElement.classList.remove('voile-entree'); showTab('home'); toast('Bon retour'); return; }
    var pret=_pageLue&&(window.__alaqVitrine||!SB||_sessionLue||!SYNC.sessionPresente());
    if(!pret&&++_essaisCnx<160){ setTimeout(attendre,50); return; }
    if(!document.getElementById('obLogin').classList.contains('on'))obLoginOpen();   // déjà ouverte par le verrou : ne pas la refaire
  }catch(e){} },200);
} else if(location.hash==='#supprimer-compte'){
  /* le lien de la politique de confidentialité (app et www.alaq.fr) vers le bouton du Profil */
  try{history.replaceState(null,'',location.pathname);}catch(e){}
  _voileAttendu=true;
  arriveeSuppression();
} else if(location.hash==='#essai-oral'){
  /* l'essai du micro (essai-oral/), sur un vrai téléphone : aucune connexion demandée, rien n'est noté dans la progression */
  try{history.replaceState(null,'',location.pathname);}catch(e){}
  document.documentElement.classList.remove('voile-entree');
  essaiOralOuvrir();
} else if(location.hash==='#u9'){
  /* Raccourci de test pour Myriam : ouvre U9-D1 sans passer par l'accueil, sans toucher S.done.
     ⚠️ on attend que les modules soient publiés (__alaqU9 et le lecteur), jamais un délai fixe : trop
     tôt, la file est vide et l'élève tombe sur « Leçon terminée ! 100 % ».
     (journal : index.html · le raccourci #u9 partait trop tôt) */
  try{history.replaceState(null,'',location.pathname);}catch(e){}
  (function attendreModuleU9(essai){
    if(window.__alaqU9&&typeof window.__alaqU9.disque1==='function'&&typeof window.startDisque==='function'){
      try{startDisque(8,0);}catch(e){}
    } else if(essai<100){ setTimeout(function(){attendreModuleU9(essai+1);},50); }
    else{ try{toast('Module unité 9 introuvable');}catch(e){} }
  })(0);
} else if(typeof vitrineArrivee==='function'&&vitrineArrivee()){
  /* vitrine.js a pris l'arrivée en charge : le cadre du site (mode vitrine), #bienvenue=<charge> ou #retour */
  _voileAttendu=true;
} else if(!S.onboarded&&localStorage.getItem('alaq_cnx')!=='1'){ _voileAttendu=true; setTimeout(function(){try{onbStart();}catch(e){}},120); } // 1er lancement : parcours de bienvenue (déconnectée sur un appareil déjà servi : la page de connexion s'ouvre à la place, comptes.js · verrouConnexion)

/* LES CONSIGNES QUI COULENT (Myriam, LOT 6, 13/12) : une consigne découpée aux virgules (.prop, des blocs insécables) garde ses coupures
   tant que chaque bloc tient sur UNE ligne ; dès qu'un bloc se casse, il en coûte une ligne de plus (« Écoute l'expression, / puis
   touche l'image / qui lui correspond. ») : toute la consigne coule alors d'un seul tenant (.coule, app.css), en lignes équilibrées.
   Une seule règle pour tous les écrans du lecteur : un observateur sur #player, remesuré au redimensionnement et à l'arrivée des polices. */
(function consignesCoulent(){
  var p=document.getElementById('player'); if(!p||typeof MutationObserver!=='function')return;
  var att=0;
  function mesure(){ att=0;
    [].forEach.call(p.querySelectorAll('.q-title'),function(q){
      var props=q.querySelectorAll(':scope > .prop'); if(props.length<2){ q.classList.remove('coule'); return; }
      q.classList.remove('coule');
      var casse=[].some.call(props,function(t){ var lh=parseFloat(getComputedStyle(t).lineHeight)||parseFloat(getComputedStyle(q).fontSize)*1.4; return t.offsetHeight>lh*1.5; });
      if(casse) q.classList.add('coule');
    }); }
  function bientot(){ if(!att) att=requestAnimationFrame(mesure); }
  new MutationObserver(function(ms){ for(var i=0;i<ms.length;i++){ var n=ms[i].target; if(n&&n.nodeType===1&&(n.id==='p-body'||n.closest&&n.closest('#p-body'))){ bientot(); return; } } })
    .observe(p,{childList:true,subtree:true});
  window.addEventListener('resize',bientot);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(bientot);
})();
/* VOYAGE SUCCES DEBUT */
;(()=>{
 'use strict';
 // Portraits des six réussites. Les bras restent au second plan. Chaque pupille est limitée au blanc de son œil.
let identiteEcu=0;
function medaillon(id,ami=0,valeur,teinteBadge,nomArabe=false){
 const i=['sansfaute','revision','lecons10','serie3','serie7','revision3'].indexOf(id);
 const k='em'+(++identiteEcu),ref=nom=>'url(#'+k+nom+')';
 const [haut,bas,reflet,bord,initial]=teinteBadge||[
 ['#45e2d3','#1166af','#befffd','#168599','100 %'],
 ['#ae8bff','#5735ac','#e0d1ff','#7748ba','1'],
 ['#ffb958','#c04b32','#ffec95','#c15b1b','10'],
 ['#b2ea58','#178464','#edffae','#228047','3'],
 ['#ff99b8','#a03173','#ffd7e8','#ab3e76','7'],
 ['#7abbff','#314abc','#c2ecff','#3156ac','3']
 ][i];
 const nb=valeur||initial;
 const etoile=(x,y,n=1)=>`<path fill="#fff9cd" transform="translate(${x} ${y}) scale(${n})" d="M0-15Q2-2 12 0Q2 2 0 15Q-2 2-12 0Q-2-2 0-15"/>`;
 const livre=`<g transform="translate(100 134) rotate(5) scale(.92 .86)">
  <path d="M-59-26Q-28-30 0-13Q30-30 59-26V25Q21 20 0 35Q-18 20-59 25Z" fill="#192d58" stroke="#382959" stroke-width="5"/>
  <path d="M-58-27Q-30-31 0-15Q30-31 58-27V20Q25 16 0 30Q-23 16-58 20Z" fill="#50dad4"/>
  <path d="M-50-36Q-25-38 0-23Q25-38 50-36V14Q26 10 0 23Q-26 10-50 14Z" fill="#fff5d5"/>
  <path d="M0-23Q22-36 50-36V14Q26 10 0 23Z" fill="#ffe2a4"/>
  <path d="M0 22V-22" stroke="#e0a067" stroke-width="4"/><path d="M-38-22l22 6m-22 6-7-2m7 2 21 6m-21 6 14 4M13-7l19-5M13 5l25-6" fill="none" stroke="#76556c" stroke-width="4" stroke-linecap="round"/>
  <path d="M23-34l13-2v28l-6-4-7 6Z" fill="#ee6255"/></g>`;
 const epi=(x,y,r,s=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0Q21-54 1-87" stroke="#86451b" stroke-width="9" stroke-linecap="round" fill="none"/>
 <path d="M0 0Q21-54 1-87" stroke="#ffda57" stroke-width="5" stroke-linecap="round" fill="none"/>
 ${[0,1,2].map(j=>`<path transform="translate(${[7,10,9][j]} ${-20-20*j})" fill="${ref('or')}" stroke="#c6781b" stroke-width="2" d="M0 0Q-25-1-20-26Q0-21 0 0Q5-21 24-23Q23-2 0 0Z"/>`).join('')}
 <path fill="#fff1a3" d="M4-79Q-12-90-4-111Q15-102 4-79Z"/></g>`;
 const objet=[
 `<g transform="translate(106 132) rotate(-5) scale(1 .77)">
  <path d="M-54-9L-32-30H32L54-9L1 30Z" fill="#6ff6ff" stroke="#154f87" stroke-width="5.6" stroke-linejoin="round"/>
  <path fill="#11b1eb" d="M-54-9H54L1 30Z"/><path fill="#1e6ed0" d="M1 30L54-9H21Z"/><path fill="#caffff" d="M-22-9L0-30L22-9Z"/>
  <path fill="white" d="M-54-9L-32-30L-22-9Z"/><path fill="#6aeefc" d="M-22-9H22L1 29Z"/>
  <path fill="#15bbf6" d="M0-30H32L22-9Z"/><path d="M-52-9H52M-22-9L1 29L22-9" stroke="#eaffff" stroke-width="2.4" fill="none" opacity=".8"/>
  <g transform="translate(34 -23)"><g class="pr-eclat">${etoile(0,0,1.4)}</g></g></g>`,
 livre,
 `<g transform="translate(0 11) rotate(-5 99 128)">
 <path d="M47 98Q72 89 126 100L138 149H64Z" fill="#fff1bc" stroke="#b56634" stroke-width="4"/><path d="M57 96Q43 95 43 107H65V96M54 145Q51 156 62 156H145Q160 152 150 141H62Z" fill="#ffbd59" stroke="#c87b35" stroke-width="4"/><path d="M75 110l27 2m-23 10 14 1" stroke="#b96b35" stroke-width="5" stroke-linecap="round"/>
 <path d="M104 137Q108 63 178 56Q175 86 154 99L144 101L152 104Q133 118 104 137" fill="#5737af" stroke="#fff4ff" stroke-width="3"/><path d="M107 129Q116 64 177 57Q141 83 107 129" fill="#bc8bff"/><path d="M97 142L160 74" stroke="#fff4e2" stroke-width="4" stroke-linecap="round"/></g>`,
 `<path fill="#2c9746" stroke="#155c3d" stroke-width="3" d="M115 154Q76 140 74 113Q105 109 115 154M117 154Q129 110 175 105Q166 139 117 154"/>${epi(101,155,17,1.02)}${epi(114,159,43,.81)}`,
 `<path fill="${ref('or')}" stroke="#bb601e" stroke-width="4" d="M49 103Q110 159 158 85C171 141 131 166 100 161Q57 157 49 103Z"/>
 <path fill="#ffdc50" stroke="#ae5024" stroke-width="3.6" stroke-linejoin="round" d="M139 66l10 21 23 5-16 17 2 21-19-10-21 11 4-22-15-17 22-4Z"/>${etoile(139,99,.9)}`,
 `<g transform="translate(111 129) rotate(-5)">
 <path d="M-45-8L-37 27Q0 41 37 27L45-8Z" fill="${ref('or')}" stroke="#873917" stroke-width="4"/>
 <path d="M-22 3V24M0 5V29M22 4V26" stroke="#d17623" stroke-width="4"/>
 <ellipse rx="48" ry="15" cy="-8" fill="#ffdf72" stroke="#a5541a" stroke-width="4"/><ellipse rx="39" ry="9" cy="-7" fill="#16cff7"/>
 <path d="M-20-4Q-4-1 7-5" fill="none" stroke="#ccffff" stroke-width="4" stroke-linecap="round"/>
 <path fill="#3ecaff" stroke="#efffff" stroke-width="3.5" d="M37-69Q69-31 50-17Q36-7 24-19Q12-32 37-69Z"/>
 <path d="M28-31Q27-36 33-44" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/></g>`
 ][i];

 const [angle,cx]=[[-10,89],[5,100],[-9,85],[-12,82],[-10,87],[-8,86]][i];
 const [clair,teinte,fonce,trait]=[
  ['#ffd177','#f7a42e','#e47b1a','#a75019'],
  ['#e1caff','#b08aef','#8556c8','#5b3597'],
  ['#9de2ff','#54aff0','#357bcc','#245794'],
  ['#8eeabf','#49ba8b','#248262','#165740']
 ][ami];
 const manche=ref('manche');
 // Les poignets s'arrêtent derrière le premier plan.
 const bras=()=>{
  const dep=ami===1?73:ami===3?68:58;
  const d=`M52 ${dep}Q24 ${dep+11} 39 113 M118 ${dep}Q146 ${dep+10} 132 108`;
  return `<g stroke-linecap="round" fill="none"><path d="${d}" stroke="${trait}" stroke-width="16"/><path d="${d}" stroke="${teinte}" stroke-width="12.5"/></g>`
 };
 const autre=[
  '',
  `<path d="M85 35V61" stroke="#7558be" stroke-width="8"/>
  <circle cx="85" cy="82" r="44" stroke="${trait}" stroke-width="2.5" fill="${manche}"/>
  <path d="M51 69Q55 56 68 50" fill="none" stroke="${clair}" stroke-width="4" stroke-linecap="round"/>
  <circle cx="85" cy="82" r="34" fill="#fff5df"/>
  <path d="M85 7L94 26L85 47L76 26Z" fill="#42396d" stroke="#fff3c9" stroke-width="2"/>
  <path d="M85 7L94 26H76Z" fill="#fb6553"/><circle cx="85" cy="26" r="4.3" fill="white"/>`,
  `<path d="M46 45H124Q125 97 91 116V120Q112 129 125 142H45Q57 129 79 120V116Q44 95 46 45Z" fill="#edf9ff" stroke="${trait}" stroke-width="3"/><path d="M64 103Q85 100 106 103L88 117V132H82V117Z" fill="#ffb636"/>
  <path d="M55 56L58 72" stroke="white" stroke-width="5" stroke-linecap="round"/>
  <rect x="36" y="33" width="98" height="17" rx="8" fill="${manche}" stroke="${trait}" stroke-width="2"/>
  <path d="M48 38H80" stroke="${clair}" stroke-width="4" stroke-linecap="round"/>`,
  `<path d="M51 18V32 M61 18V32 M71 18V32 M81 18V32 M91 18V32 M101 18V32 M111 18V32 M121 18V32" stroke="#ffcd5f" stroke-linecap="round" stroke-width="4"/>
  <rect x="43" y="26" width="84" height="110" rx="9" stroke="${trait}" stroke-width="2.5" fill="${manche}"/>
  <rect x="48" y="31" width="74" height="101" rx="5" stroke="#fcdc70" stroke-width="3" fill="none"/>
  <path fill="#fff7db" stroke="#e9b755" stroke-width="2" d="M53 120V78Q53 62 70 56Q81 51 85 42Q89 51 100 56Q117 62 117 78V120Z"/>`
 ][ami];
 const oeil=(x,j)=>{
   if(i===4||i===0&&j===0)return `<path d="M${x-7.5} 85q7.5-10.5 15 0" fill="none" stroke="#342343" stroke-width="4.7" stroke-linecap="round"/>`;
   const cle=k+'oeil'+j;
   return `<g transform="translate(${x} 82)">
    <clipPath id="${cle}"><ellipse rx="10.6" ry="12.4"/></clipPath>
    <ellipse class="pr-blanc" rx="10.6" ry="12.4" fill="white"/>
    <g clip-path="url(#${cle})"><g transform="translate(${i===1?0:1.2} 1.65)"><g class="pr-regard">
     <ellipse rx="6.9" ry="8.6" fill="#22213d"/><circle cx="-2.3" cy="-3.6" r="2.55" fill="white"/>
    </g></g></g></g>`;
 };
 const disque=i%3===0?'M100 14C148 14 180 47 180 96S149 174 100 180Q21 167 20 96C20 47 53 14 100 14Z':i%3===1?'M100 12L163 34Q182 39 180 60L175 124Q169 155 100 181Q31 155 25 124L20 60Q18 39 37 34Z':'M87 13Q100 5 113 13L168 42Q181 48 181 64V124Q181 140 166 147L113 178Q100 184 87 178L34 147Q19 140 19 124V64Q19 48 32 42Z';
 return `<svg class="pr-image pr-art" data-ami="${ami}" viewBox="0 0 200 200" aria-hidden="true">
 <defs>
 <linearGradient id="${k}manche" x2="0" y2="1"><stop stop-color="${clair}"/><stop offset=".37" stop-color="${teinte}"/><stop offset="1" stop-color="${fonce}"/></linearGradient>
 <linearGradient id="${k}fond" x2=".28" y2="1"><stop stop-color="${haut}"/><stop offset="1" stop-color="${bas}"/></linearGradient>
 <linearGradient id="${k}or" x2=".25" y2="1"><stop stop-color="#ffe38a"/><stop offset=".5" stop-color="#ffbf3e"/><stop offset="1" stop-color="#ea771d"/></linearGradient>
 <clipPath id="${k}coupe"><path d="${disque}"/></clipPath></defs>
 <path d="${disque}" stroke="${bas}" stroke-width="9" transform="translate(0 6)"/>
 <path d="${disque}" stroke="${reflet}" stroke-width="7" fill="${ref('fond')}"/>
 <g clip-path="url(#${k}coupe)"><path d="M-5 156L210-9L220 44L5 197Z" fill="white" opacity=".12"/><path d="M-5 91L187-60L170-25L-5 117Z" fill="white" opacity=".13"/>
 <circle r="68" cx="100" cy="98" stroke="#fff" stroke-width="2" stroke-dasharray="2 8" opacity=".46" fill="none"/></g>
 <g class="pr-corps">
 <g transform="translate(${cx} 77) rotate(${angle}) translate(-85 -77)">
 ${bras()}${ami?autre:` <path d="M50 54Q46 89 59 122H112Q125 86 119 54Z" fill="#fff1b7" stroke="#efa631" stroke-width="3"/>
 <path d="M58 110H111L118 138H50Z" fill="${ref('or')}"/>
 <circle cx="85" cy="21" r="13" fill="none" stroke="#96582a" stroke-width="8"/><circle cx="85" cy="20" r="13" fill="none" stroke="#ffda6d" stroke-width="6"/>
 <path d="M44 56Q47 27 85 27T126 56Z" fill="${ref('or')}"/>
 <path d="M43 57H127" stroke="#d87c23" stroke-width="12" stroke-linecap="round"/><path d="M43 54H127" stroke="#ffbc41" stroke-width="9" stroke-linecap="round"/>
 <ellipse cx="65" cy="40" rx="6" ry="8" fill="#fff1b6" transform="rotate(-26 65 40)"/>
`}
  <g transform="translate(0 -3.1)"><g opacity=".8" fill="#ffafa0"><ellipse cx="65" cy="97.5" rx="5.6" ry="2.7"/><ellipse cx="106" cy="97.5" rx="5.6" ry="2.7"/></g>
 ${oeil(71,0)}${oeil(99,1)}
 ${i===1||i===5?'<path d="M78 96Q85 103 92 96" stroke="#da5420" stroke-width="4.3" stroke-linecap="round" fill="none"/>':'<path d="M76 96Q85 98 94 96Q93 104 85 104Q77 104 76 96Z" fill="#ad421b"/><path d="M79 101Q85 97 91 101Q86 106 79 101" fill="#ff8352"/>'}
 </g>
 </g><g class="pr-objet">${objet}</g></g>
 ${etoile(159,47,.88)}${etoile(20,82,.71)}${etoile(40,151,.47)}
 <g><rect x="${nb.length>2?46:65}" y="154" width="${nb.length>2?108:70}" height="44" rx="21" fill="${bas}"/>
 <rect x="${nb.length>2?46:65}" y="154" width="${nb.length>2?108:70}" height="40" rx="19" fill="${bord}" stroke="${reflet}" stroke-width="4"/>
 <text x="100" y="${nomArabe?180:184}" text-anchor="middle" fill="#fff" font-size="${nomArabe?Math.min(32,165/nb.length):nb.length>2?29:33}" font-weight="900" font-family="${nomArabe?'Noto Naskh Arabic':'Nunito'},sans-serif">${nb}</text></g></svg>`
}

 /* Le coffret de la récolte. Dans le repère de la façade, x suit les lattes,
   z va vers le fond. Le couvercle pivote autour de la charnière à z = 100. */
function dessinCoffre(){
 const uid='cf'+(dessinCoffre.numero=(dessinCoffre.numero||0)+1)+'-';
 const grad=(nom,tons,h=false)=>'<linearGradient id="CF_'+nom+'" '+(h?'':'x2="0" y2="1"')+'>'+tons.split(' ').map((s,i,l)=>'<stop offset="'+i/(l.length-1)+'" stop-color="#'+s+'"/>').join('')+'</linearGradient>';
 const reflet=(x,y,n=1)=>'<use href="#CF_eclat" transform="translate('+x+' '+y+') scale('+n+')"/>';
 const tete=(x,y)=>'<use href="#CF_clou" x="'+x+'" y="'+y+'"/>';
 const miroir=motif=>motif+'<g transform="translate(220 0) scale(-1 1)">'+motif+'</g>';
 const semis=[[51,-24,-46,.85],[81,-34,11,1],[110,-42,52,.85],[135,-44,8,1],[159,-32,64,1],[187,-29,26,.8],[204,-18,-47,.82],[71,-15,64,.85],[95,-21,-8,1.08],[123,-19,-53,.96],[151,-17,33,.98],[180,-12,4,.9],[45,-6,-2,.76],[80,-4,45,.8],[110,-3,14,.86],[139,-4,-27,.87],[162,-3,45,.7]];
 const n=v=>Math.round(v*1000)/1000;
 // La calotte est une demi-ellipse. La limite visible de ses cercles de
 // laiton suit la tangente à la voûte, y compris au-delà de la verticale.
 function pose(degres){
  const angle=degres*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
  const a=.42*cos,b=sin-.3*cos,c=-.42*sin,d=cos+.3*sin,e=42-100*a,f=-30-100*b;
  const mat=(...u)=>'matrix('+u.map(n).join(' ')+')';
  const horizon=Math.atan2(76*d,50*b);
  const courbe=r=>{
    const z=50*(1-Math.cos(r)),y=-7-76*Math.sin(r);
    return [n(e+a*z+c*y),n(f+b*z+d*y)];
  };
  const arc=[[n(e),n(f)],...Array.from({length:25},(_,j)=>courbe(horizon*j/24))];
  const ruban=largeur=>'M'+arc.join('L')+'L'+arc.map(([x,y])=>[n(x+largeur),y]).reverse().join('L')+'Z';
  const decor=[.08,.41,.8,1.09,1.41].map(t=>{
    const [x,y]=courbe(t),[x1,y1]=courbe(t+.001);
    const v=Math.max(.01,Math.min(1,(y-y1)*15));
    return {visible:t+.03<horizon,mat:mat(1,0,Math.min(1.7,(x1-x)*15),v,x,y)}
  });
  return {bois:ruban(220),bande:ruban(26),filet:ruban(3),decor,
   cote:mat(a,b,c,d,220+e,f),dos:mat(1,0,a,b,e,f),avant:mat(1,0,c,d,e,f),ouvert:b>0};
 }
 const depart=pose(0);
 queueMicrotask(()=>{
   const svg=document.getElementById(uid+'art'),page=svg?.closest('.pr-recolte');
   if(!page)return;
   const q=s=>svg.querySelector(s),parties=['bois','bande','filet','cote','dos','avant'].map(k=>[k,q('#'+uid+k)]);
   const lattes=[...svg.querySelectorAll('.cf-detail')],dos=q('.cf-dos');
   function dessine(angle){
    const p=pose(angle);
    for(const [k,noeud] of parties)noeud.setAttribute(['bois','bande','filet'].includes(k)?'d':'transform',p[k]);
    dos.setAttribute('visibility',p.ouvert?'visible':'hidden');
    for(const [i,l] of lattes.entries()){
     l.setAttribute('visibility',p.decor[i].visible?'visible':'hidden');
     l.setAttribute('transform',p.decor[i].mat)
    }
   }
   function demarre(){
    if(!svg.isConnected||!page.contains(svg)){veille.disconnect();return}
    if(!page.classList.contains('pr-ouvert'))return;
    veille.disconnect();
    const debut=performance.now(),reduit=matchMedia('(prefers-reduced-motion: reduce)');
    function lever(t){
     if(!svg.isConnected)return;
     const r=reduit.matches?1:Math.min(1,Math.max(0,(t-debut)/530));
     const u=Math.min(1,r/.69),fin=Math.max(0,(r-.69)/.31);
     dessine(102*(1-(1-u)*(1-u)*(1+.3*u))-8*(.5-.5*Math.cos(Math.PI*fin)));
     if(r<1)requestAnimationFrame(lever)
    }
    lever(debut)
   }
   const veille=new MutationObserver(demarre);
   veille.observe(page,{attributes:true,attributeFilter:['class'],childList:true});
   demarre()
 });
 const motifs=[
  '<path d="M56 0Q72-4 86 0T126 0M141 0Q163-4 176 0" fill="none" stroke="#fff0a9" stroke-width="2.6" opacity=".58"/>',
  '<path d="M2 0H218" stroke="#803215" stroke-width="3.6"/><path d="M3 3H217" stroke="#ffbf64" stroke-width="2.4"/>',
  '<path d="M56 0C71-4 82 0 89-4S110-9 123-4S152 1 173-4" stroke="#ac4822" stroke-width="2.9" opacity=".62" fill="none"/><ellipse cx="106" cy="1" rx="12" ry="3.6" fill="#b44e14" opacity=".64"/><path d="M93 3Q106 10 126 2M52 5Q63 7 77 5" stroke="#ffd277" stroke-width="2" fill="none"/>',
  '<path d="M2 0H218" stroke="#a74917" stroke-width="3.2"/><path d="M3 2H217" stroke="#ffe292" stroke-width="2"/>',
  '<path d="M56 2Q70-2 89 0T132 0M153 0H166" stroke="#fff1bc" stroke-width="4" opacity=".8" fill="none"/>'
 ];
 return `<svg id="CF_art" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 320 320" aria-hidden="true" focusable="false" style="overflow:visible;display:block;pointer-events:none" stroke-linecap="round" stroke-linejoin="round">
 <style>
 #coffret :is(.cf-lueur,.cf-ouverture,.cf-pluie){opacity:0}
 .pr-recolte[data-feux="1"] #coffret .cf-p1,.pr-recolte[data-feux="2"] #coffret :is(.cf-p1,.cf-p2),.pr-recolte[data-feux="3"] #coffret .cf-lueur,.pr-recolte.pr-ouvert #coffret :is(.cf-lueur,.cf-ouverture,.cf-pluie){opacity:1}
 .pr-recolte.pr-ouvert #coffret .cf-fermoir{transform:translateY(17px)}
 @media(prefers-reduced-motion:no-preference){
 .pr-recolte[data-feux="1"] .cf-p1,.pr-recolte[data-feux="2"] .cf-p2,.pr-recolte[data-feux="3"] .cf-p3{animation:cfTresse .32s ease-out both}
 .pr-recolte:not(.pr-ouvert) .cf-dore{animation:cfNacre 3.8s ease-in-out infinite}
 .pr-recolte.pr-ouvert .cf-fermoir{transition:transform .32s cubic-bezier(.15,.83,.31,1.36)}
 .pr-recolte.pr-ouvert .cf-ouverture{animation:cfAube .32s .09s both}
 .pr-recolte.pr-ouvert .cf-grains{animation:cfOr .43s .09s cubic-bezier(.14,.79,.38,1.13) both}
 .pr-recolte.pr-ouvert .cf-pluie{animation:cfLumiere .78s .15s ease-out both}
 .pr-recolte.pr-ouvert .cf-pluie>g{animation:cfNacre 2.4s 1s ease-in-out infinite}
 }
 @keyframes cfTresse{0%{opacity:0;transform:scale(.3)}57%{opacity:1;transform:scale(1.27)}100%{opacity:1;transform:none}}
 @keyframes cfNacre{0%,56%,100%{opacity:.42}72%{opacity:1}86%{opacity:.67}}
 @keyframes cfAube{0%{opacity:0}100%{opacity:1}}
 @keyframes cfOr{0%{transform:translateY(59px)}74%{transform:translateY(-5px)}100%{transform:none}}
 @keyframes cfLumiere{0%{transform:translateY(42px);opacity:0}50%{opacity:1}100%{transform:none;opacity:1}}
 </style>
 <defs>
 ${grad('miel','ffe99a ffb746 e8862e d66c21 ac4319 823214')}
 ${grad('noyer','823317 b44a1b c46322 ab451e 803018')}
 ${grad('or','fff1a7 ffcd48 f89e1a dc6213')}
 ${grad('flanc','a94a15 ffad26 ffd960 ff9b21 943612',true)}
 ${grad('cuivre','f9971e ffdd60 fff9b2 ffc43b e37912 b14a13')}
 ${grad('cercle','b0540e fdc335 fff5a6 ffd756 e48216',true)}
 ${grad('mer','44f5df 00bdaf 007888 064863')}
 ${grad('velours','0e4654 147477 09334a')}
 ${grad('pepins','fff8b6 ffe462 ffad19 e9770d')}
 <radialGradient id="CF_ambre" cx=".28" cy=".2" r=".87"><stop stop-color="#fffad0"/><stop offset=".34" stop-color="#ffdc49"/><stop offset=".76" stop-color="#ffb521"/><stop offset="1" stop-color="#dc6317"/></radialGradient>
 <radialGradient id="CF_flamme"><stop stop-color="#fffce0"/><stop offset=".3" stop-color="#fff0a1" stop-opacity=".85"/><stop offset=".62" stop-color="#ffc034" stop-opacity=".53"/><stop offset="1" stop-color="#ff971a" stop-opacity="0"/></radialGradient>
 <radialGradient id="CF_ombre"><stop stop-color="#0e1020" stop-opacity=".8"/><stop offset=".66" stop-color="#0d1730" stop-opacity=".56"/><stop offset="1" stop-color="#0d1730" stop-opacity="0"/></radialGradient>
 <g id="CF_clou"><circle cy="1" r="5.8" fill="#9d4713"/><circle cy="-.7" r="4.8" fill="url(#CF_or)"/><circle cx="-1" cy="-2.5" r="1.8" fill="#fffee5"/></g>
 <path id="CF_eclat" d="M0-14Q1-2 11 0Q1 2 0 14Q-2 2-11 0Q-2-2 0-14" fill="#fffde1"/>
 <g id="CF_graine">
  <path d="M-13 13C-23-1-2-20 13-16C24 0 1 22-13 13Z" fill="url(#CF_pepins)" stroke="#d4760f" stroke-width="2.5"/>
  <path d="M-13 10Q-9 7-5 1Q0-6 10-12Q0-3-1 4Q-4 12-11 13" fill="#dd7912"/>
  <path d="M-11-3Q-6-10 2-11" fill="none" stroke="#fffbd0" stroke-width="3.5"/>
 </g>
 </defs>
 <ellipse cx="154" cy="275" rx="151" ry="25" fill="url(#CF_ombre)"/>
 <g transform="matrix(1 .06 0 1 18 153)">
  <!-- Patins, petit côté et anse en retrait -->
  ${miroir('<rect x="14" y="92" width="39" height="24" rx="9" fill="#793213" stroke="#482419" stroke-width="4"/><rect x="17" y="98" width="32" height="11" rx="5" fill="url(#CF_cuivre)"/>')}
  <path d="M214-1L253-30Q262-33 262-22V62Q262 72 251 78L212 104Z" fill="#692a1a" stroke="#462016" stroke-width="5"/>
  <path d="M222 11L258-16V8L222 34ZM222 39L258 13V36L222 61ZM222 67L258 42V65L222 87Z" fill="#98411d"/>
  <path d="M226 39L250 22M226 67L250 50" fill="none" stroke="#cb6527" stroke-width="2.4"/>
  <path d="M249-18L262-25V66Q262 71 254 76L213 104V85L249 61Z" fill="url(#CF_flanc)" stroke="#763111" stroke-width="3"/>
  <path d="M231 22C231 74 251 54 251 11" fill="none" stroke="#40211b" stroke-width="10"/>
  <path d="M231 21C231 69 251 49 251 9" fill="none" stroke="url(#CF_cuivre)" stroke-width="6.5"/>
  ${tete(231,22)}${tete(249,11)}
  <path d="M-2 2L38-27Q42-31 50-31H254Q264-31 264-23V-14L222 15H-2Z" fill="url(#CF_flanc)" stroke="#663419" stroke-width="4"/>
  <g transform="matrix(1 0 .42 -.3 0 0)">
   <rect width="220" height="100" rx="8" fill="#ffd46a"/>
   <rect x="9" y="9" width="202" height="82" rx="6" fill="#5a2712"/>
  </g>
  <!-- Intérieur, fixé à la traverse arrière -->
  <g class="cf-dos" id="CF_dos" visibility="hidden" transform="${depart.dos}">
   <rect width="220" height="100" rx="10" fill="url(#CF_or)" stroke="#64280f" stroke-width="5"/>
   <rect x="9" y="8" width="202" height="84" rx="8" stroke="#ffed87" stroke-width="3" fill="#853113"/>
   <rect x="14" y="13" width="192" height="76" rx="9" fill="url(#CF_velours)" stroke="#592317" stroke-width="3"/>
   <path d="M24 37Q37 36 38 24H182Q183 36 196 37V68Q183 68 182 79H38Q37 68 24 68Z" fill="none" stroke="#43beb0" stroke-width="2.4"/>
   ${miroir('<path d="M38 52Q50 42 65 53Q77 60 88 51Q81 66 64 58Q50 51 38 55" fill="#2fc5af"/><path d="M38 52Q50 40 65 46Q78 52 87 39Q73 43 65 41Q52 36 38 52" fill="#ffe17f"/>')}
   <path d="M110 27Q112 46 128 48Q112 50 110 67Q108 50 92 48Q108 46 110 27Z" fill="#ffdb58"/>
   <path d="M110 40L116 48L110 56L104 48Z" fill="#fffed8"/>
   ${miroir('<rect x="16" y="86" width="35" height="14" rx="5" fill="url(#CF_cercle)" stroke="#914416" stroke-width="2.5"/>')}
  </g>
  <g class="cf-face">
   <path id="CF_bois" d="${depart.bois}" fill="url(#CF_miel)" stroke="#522510" stroke-width="5"/>
   ${motifs.map((p,j)=>'<g class="cf-detail" transform="'+depart.decor[j].mat+'">'+p+'</g>').join('')}
   <defs>
    <path id="CF_bande" d="${depart.bande}" fill="url(#CF_cuivre)" stroke="#8b3c10" stroke-width="3.5"/>
    <path id="CF_filet" d="${depart.filet}" fill="#fffdda" opacity=".72"/>
   </defs>
   ${[13,181].map(x=>'<use href="#CF_bande" x="'+x+'"/><use href="#CF_filet" x="'+(x+4)+'"/>').join('')}
   <g id="CF_avant" transform="${depart.avant}">
    <rect x="-2" y="-13" width="225" height="14" rx="5" fill="url(#CF_or)" stroke="#8a3d12" stroke-width="3"/>
    <path d="M7-10H68M152-10H214" stroke="#fff6a4" stroke-width="2.7"/>
    ${miroir('<rect x="12" y="-18" width="28" height="19" rx="6" fill="url(#CF_cercle)" stroke="#8e4111" stroke-width="3"/><circle cx="26" cy="-9" r="5.8" fill="url(#CF_mer)" stroke="#853a15" stroke-width="2"/><circle cx="24" cy="-11" r="1.9" fill="#d2fff0"/>')}
    <rect x="91" y="-21" width="38" height="22" rx="6" fill="url(#CF_cercle)" stroke="#8e4111" stroke-width="3"/>
   </g>
   <g id="CF_cote" transform="${depart.cote}">
    <path d="M0 0V-7C0-49 22-83 50-83S100-49 100-7V0Z" fill="url(#CF_cuivre)" stroke="#612810" stroke-width="6"/>
    <path d="M15-13C16-45 30-67 50-67S84-45 85-13Z" fill="#7e3018" stroke="#ffde60" stroke-width="3"/>
    <path d="M21-18C24-48 38-60 50-60S76-48 79-18Z" fill="#ab451d"/>
    <path d="M27-34H72M36-50H64" stroke="#6b2816" stroke-width="3.5"/>
    <circle cx="50" cy="-34" r="12" fill="url(#CF_mer)" stroke="#ffcf51" stroke-width="5"/>
    <path d="M11-42Q19-75 45-77" stroke="#fffeb1" stroke-width="4" fill="none"/>
   </g>
  </g>
  <g class="cf-ouverture">
   <ellipse cx="125" cy="-47" rx="137" ry="94" fill="url(#CF_flamme)"/>
   <g class="cf-grains">
    <path d="M30 7Q63-52 120-49Q180-53 218 7Z" fill="#fea715"/>
    ${semis.map(([x,y,r,s])=>'<use href="#CF_graine" transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')"/>').join('')}
   </g>
  </g>
  <!-- Façade en bois ciré, attaches et fermoir en émail -->
  <rect x="0" y="1" width="220" height="104" rx="11" fill="url(#CF_noyer)" stroke="#462017" stroke-width="5"/>
  <path d="M7 16Q110 25 212 16V35Q98 31 7 35Z" fill="#d66e28"/>
  <path d="M12 40Q108 36 212 40V63Q126 69 12 62Z" fill="#d46523"/>
  <path d="M9 34Q118 31 214 35M14 64Q130 69 210 64" stroke="#763018" stroke-width="3.8" fill="none"/>
  <path d="M11 38H213M25 67Q78 71 105 70M161 67L211 66" fill="none" stroke="#ffad46" stroke-width="2.4"/>
  <path d="M33 53Q47 47 61 53T94 55M135 54Q165 45 183 49M133 27L187 24M34 83Q46 77 64 78M156 76Q171 77 183 81" stroke="#963417" stroke-width="2.9" fill="none" opacity=".68"/>
  <path d="M46 56Q76 63 88 57M138 57Q147 52 163 53" stroke="#ff9e38" stroke-width="2.3" fill="none"/>
  <rect x="-3" y="1" width="226" height="14" rx="6" fill="url(#CF_or)" stroke="#803813" stroke-width="3"/>
  <path d="M6 4H68M151 4H214" stroke="#fffdc3" stroke-width="2.4"/>
  <rect x="3" y="88" width="215" height="16" rx="6" fill="url(#CF_or)" stroke="#6b2e14" stroke-width="4"/>
  <path d="M14 91H72M139 91H204" stroke="#fff5a8" stroke-width="2.6"/>
  ${miroir(`<path d="M5 8H39V17Q38 25 34 27V72Q43 73 43 84V102H12Q1 102 1 90V18Q1 11 5 8Z" fill="url(#CF_cercle)" stroke="#773611" stroke-width="3.7"/>
   <path d="M6 68V19Q6 13 12 13H31M7 80V91Q8 98 18 98" fill="none" stroke="#fffbaf" stroke-width="3.5"/>
   ${tete(21,21)}${tete(20,88)}
   <path d="M18 37L24 45L18 55L12 45Z" fill="url(#CF_mer)" stroke="#a5541a" stroke-width="2"/>`)}
  <g class="cf-fermoir" transform-origin="110px 12px">
   <g transform="translate(110 10)">
    <circle cy="5" r="41.5" fill="#552015" opacity=".66"/>
    <circle r="41" fill="url(#CF_cuivre)" stroke="#793313" stroke-width="4.5"/>
    <circle cy="-1" r="32" stroke="#ac490f" stroke-width="3" fill="#064754"/>
    <circle cy="1" r="29" fill="url(#CF_mer)" stroke="#5fe7c8" stroke-width="1.8"/>
    <path d="M-36 0A36 36 0 0 1-3-36M33-13L36-4" stroke="#fff6ae" stroke-width="3.3" fill="none"/>
    <path d="M-17 19Q-20-10 19-16C23 4 3 26-17 19Z" fill="#064659" opacity=".76"/>
    <path d="M-16 15C-24 0-4-18 17-19C22-2 2 22-16 15Z" fill="url(#CF_ambre)" stroke="#bc651b" stroke-width="2.5"/>
    <path d="M-15 14Q-6-1 11-13Q0-3-3 6Q-6 14-15 14" fill="#bb5e13"/>
    <path d="M-14-2Q-8-12 4-13" stroke="#fffebe" stroke-width="4.7" fill="none"/>
   </g>
  </g>
  ${[79,110,141].map((x,i)=>`<g transform="translate(${x} 78)">
   <circle r="12" fill="url(#CF_or)" stroke="#622a13" stroke-width="3.2"/>
   <circle r="8" fill="#12363f" stroke="#7d4515" stroke-width="1.9"/>
   <path d="M-5-3Q0-8 4-3" stroke="#30908c" stroke-width="2.6" fill="none"/>
   <g class="cf-lueur cf-p${i+1}">
    <circle r="23" fill="url(#CF_flamme)"/>
    <circle r="8.5" fill="url(#CF_mer)" stroke="#fff59b" stroke-width="2"/>
    <circle r="5" fill="#5ffff1"/><ellipse cx="-2" cy="-3" rx="3" ry="2" fill="#fff"/>
   </g>
  </g>`).join('')}
  <g class="cf-dore">${reflet(57,-91,1.05)}${reflet(142,-10,.68)}${reflet(26,86,.61)}</g>
  <g class="cf-pluie">
   <g>${reflet(74,-85,.85)}${reflet(119,-61,.62)}${reflet(194,-73,1.13)}${reflet(218,-32,.75)}</g>
   ${reflet(43,-48,.91)}${reflet(156,-28,.66)}${reflet(239,-109,.52)}
  </g>
 </g>
 </svg>`.replaceAll('CF_',uid)
}

 const style=document.createElement('style');
 style.textContent="/* Vitrine et fiches des succès. */\n#view-prog .vg-succes.sgrid{position:relative;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(6px,1.8vw,10px);margin-top:14px}\n#view-prog .vg-succes h4{grid-column:1/-1;font:900 14px/1.3 Nunito,var(--ui);margin:10px 0 2px;color:inherit;text-align:start}\n#view-prog .ctt .vg-compte{margin-left:auto;font:900 14px/1.3 Nunito,var(--ui)}\n#view-prog .vg-succes .scell{position:relative;aspect-ratio:1;border-radius:20%;border:0;padding:0;min-width:0;width:100%;background:radial-gradient(ellipse at 50% 20%,#855d42,#573d2c);box-shadow:inset 0 2px #946e4d,0 2px #392516}\n#view-prog .vg-succes .scell svg{position:absolute;inset:1% 2.5%;width:95%;height:95%;pointer-events:none}\n#view-prog .vg-succes .scell.locked{background:#e8d8c3;box-shadow:inset 0 1px 2px #8153242b}\n#view-prog .vg-succes .scell.locked svg{filter:grayscale(1) sepia(.23);opacity:.69}\n#view-prog .vg-succes .scell.locked:before,#view-prog .vg-succes .scell.locked:after{content:'';position:absolute;right:6%;top:6%;border-radius:8px 8px 0 0;border:2px solid #6c5948;width:11%;aspect-ratio:1;z-index:1}\n#view-prog .vg-succes .scell.locked:after{top:15%;right:4%;border:0;border-radius:3px;background:#6c5948;width:21%;aspect-ratio:1.15}\n#view-prog .vg-succes button:focus-visible,#badgeNeuf.vg-coffre button:focus-visible,#succesModal.vg-victoire button:focus-visible{outline:3px solid #00cbbe;outline-offset:3px}\n#succesModal.vg-victoire,#badgeNeuf.vg-coffre{font-family:Nunito,var(--ui);color:#fff7e7;background:radial-gradient(ellipse at 50% 43%,#365482,#202944 48%,#151426 86%)}\n#succesModal.vg-victoire .vg-medaille{width:min(70vw,39vh,252px);height:auto;aspect-ratio:1}\n#succesModal.vg-victoire .vg-medaille.locked{opacity:.74}\n#succesModal .vg-medaille svg{display:block;width:100%;height:auto}\n#succesModal.vg-victoire h2{color:inherit;margin:18px 0 10px}\n#succesModal .vg-etat{color:#ffdc91;font-weight:900}\n#badgeNeuf.vg-coffre{padding:0;background:radial-gradient(ellipse at 50% 42%,#33678c,#1c3155 50%,#111929 86%)}\n#badgeNeuf .pr-recolte{width:100%;box-sizing:border-box;min-height:100%;isolation:isolate;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;flex:none;gap:8px;overflow:hidden;padding:calc(16px + env(safe-area-inset-top,0px)) 15px calc(22px + env(safe-area-inset-bottom,0px))}\n#badgeNeuf .pr-recolte:before{content:'';pointer-events:none;position:absolute;inset:0;background:radial-gradient(ellipse at 50% 41%,#ffe8a6,#39b6aa 29%,#145564 59%,#103346);opacity:0;z-index:-1}\n#badgeNeuf .pr-recolte[data-feux=\"1\"]:before{opacity:.23}\n#badgeNeuf .pr-recolte[data-feux=\"2\"]:before{opacity:.51}\n#badgeNeuf .pr-recolte[data-feux=\"3\"]:before{opacity:.72}\n#badgeNeuf .pr-recolte header{width:min(100%,454px);display:flex;justify-content:space-between;align-items:center;font-size:clamp(14px,4vw,18px);font-weight:900;gap:8px}\n#badgeNeuf .vg-reserve{padding:4px 11px 4px 6px;border-radius:30px;background:#0e2449;color:#ffdd7c;font-weight:900;display:flex;align-items:center;gap:4px}\n#badgeNeuf .vg-reserve svg{width:23px;height:23px;fill:#f1ab35;stroke:currentColor}\n#badgeNeuf .pr-recolte h2{margin:0;color:#ffdc81;line-height:1.1;font-size:clamp(22px,6.6vw,32px);text-shadow:0 2px 6px #003852}\n#badgeNeuf .vg-gagnes{display:flex;align-items:flex-start;justify-content:center;flex-wrap:wrap;width:min(100%,490px);gap:10px 5px}\n#badgeNeuf .vg-gagne{width:31%;max-width:146px;display:grid;justify-items:center;gap:3px;font-size:clamp(12px,3.8vw,16px);line-height:1.15;text-shadow:0 2px 6px #0e394f}\n#badgeNeuf .vg-gagne:only-child{width:100%;max-width:340px}\n#badgeNeuf .vg-gagne svg{display:block;width:min(100%,12.5vh,100px)}\n#badgeNeuf .vg-gagne:only-child svg{width:min(15vh,120px)}\n#badgeNeuf .pr-recolte button{touch-action:manipulation;cursor:pointer;border:none;font-family:inherit}\n#badgeNeuf #coffret{flex:none;position:relative;isolation:isolate;overflow:visible;aspect-ratio:1;width:min(70vw,35vh,300px);padding:0;background:none;margin:0;line-height:0;border-radius:20%;box-shadow:none}\n#badgeNeuf #coffret:disabled{opacity:1;cursor:default}\n#badgeNeuf .vg-paillette{position:absolute;left:50%;top:48%;height:9px;width:6px;border-radius:2px;pointer-events:none}\n#badgeNeuf .vg-traces{display:flex;justify-content:center;gap:12px}\n#badgeNeuf .vg-traces i{border-radius:100%;width:15px;height:15px;background:#14273991;border:1.5px solid #b6e0e080}\n#badgeNeuf .vg-traces i.rempli{background:#ffdb70;border-color:#fff1b1;box-shadow:0 0 12px #fff9979c}\n#badgeNeuf #vg-indication{margin:0;color:inherit;font-weight:800;font-size:clamp(14px,4.2vw,17px);line-height:1.2}\n#badgeNeuf .vg-toucher{width:min(100%,420px);min-height:52px;border-radius:17px;padding:7px 10px;background:linear-gradient(#ffca54,#f5ab26);color:#47290d;box-shadow:0 5px #ad640a;font-weight:900;font-size:17px;text-transform:uppercase}\n#badgeNeuf .vg-toucher:active{translate:0 2px;box-shadow:0 3px #ad640a}\n@media(max-height:600px){\n #badgeNeuf .pr-recolte{gap:5px}\n #badgeNeuf #coffret{width:min(64vw,31vh)}\n #badgeNeuf .vg-toucher{min-height:44px}\n}\n@media(prefers-reduced-motion:no-preference){\n #badgeNeuf .pr-recolte:before{transition:opacity .42s}\n #badgeNeuf #coffret>svg,#succesModal .vg-medaille:not(.locked) svg{animation:vg-surgit .52s both}\n :is(#badgeNeuf .vg-gagne,#succesModal .vg-medaille:not(.locked)) .pr-corps{transform-origin:105px 138px;animation:vg-joie 3.2s ease-in-out infinite}\n :is(#badgeNeuf .vg-gagne,#succesModal .vg-medaille:not(.locked)) .pr-regard{animation:vg-observe 3.2s ease-in-out infinite}\n :is(#badgeNeuf .vg-gagne,#succesModal .vg-medaille:not(.locked)) .pr-objet{transform-origin:100px 107px;animation:vg-serre 3.2s ease-in-out infinite}\n}\n@keyframes vg-surgit{0%{opacity:0;transform:scale(.36) rotate(-13deg)}55%{opacity:1;transform:scale(1.09) rotate(6deg)}78%{transform:scale(.97) rotate(-2deg)}100%{opacity:1;transform:none}}\n@keyframes vg-joie{50%{transform:translateY(-2px) rotate(3deg)}}\n@keyframes vg-observe{0%,40%,100%{translate:0 0}52%,89%{translate:-1.2px -2.95px}}\n@keyframes vg-serre{0%,55%,100%{transform:none}22%,32%{transform:translateY(-1.6px) rotate(-1deg)}}\n";
 style.textContent+=`

 #view-prog .vg-sourate{display:grid;align-content:start;gap:6px;min-width:0;text-align:center;font:900 clamp(10px,2.7vw,13px)/1.2 Nunito,var(--ui)}
 /* Découverte des badges, puis ouverture unique du coffre. */
 #badgeNeuf.vg-coffre .pr-recolte{height:100%;min-height:0;gap:8px}
 #badgeNeuf .pr-recolte [hidden]{display:none!important}
 #badgeNeuf .pr-recolte>*{flex:none}
 #badgeNeuf .pr-recolte .vg-vedette{overflow:clip;flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;width:100%;gap:clamp(10px,2.4dvh,26px)}
 #badgeNeuf .pr-recolte .vg-illustration{width:min(69vw,35dvh,310px);max-height:100%;aspect-ratio:1;position:relative;display:grid;place-items:center;isolation:isolate}
 #badgeNeuf .vg-illustration:before{content:'';position:absolute;inset:-36%;border-radius:50%;background:radial-gradient(circle,#fff6cfa8 1%,#80dbe553 33%,transparent 67%);z-index:-1}
 #badgeNeuf .vg-illustration:after{content:'';position:absolute;inset:-28%;border-radius:50%;background:repeating-conic-gradient(from 6deg,#fff1ad27 0deg 9deg,transparent 9deg 30deg);mask-image:radial-gradient(closest-side,#000 22%,transparent 99%);z-index:-1}
 #badgeNeuf .vg-illustration>svg{width:100%;height:auto;max-height:100%;filter:drop-shadow(0 9px 5px #0f24483d)}
 #badgeNeuf .vg-vedette b{display:block;max-width:min(90vw,390px);font-size:clamp(20px,min(6vw,4dvh),28px);font-weight:900;line-height:1.2;text-wrap:balance;color:#fff4d8}
 #badgeNeuf .vg-vedette small{display:block;color:#ffdd7c;font-size:.88em;font-weight:900;margin-top:8px}
 #badgeNeuf .vg-compte{color:#c7e9f9;margin:0;font:800 clamp(14px,4vw,18px)/1.2 Nunito,sans-serif}
 #badgeNeuf .vg-compte button{background:transparent;min-height:44px;border:0;color:#ffedc8;text-decoration:underline;text-underline-offset:4px;padding-inline:12px;font:inherit;box-shadow:none}
 #badgeNeuf.vg-coffre .pr-recolte:not(.vg-decouverte) #coffret{width:min(79vw,42dvh,350px)}
 #badgeNeuf .pr-recolte #vg-titre-coffre{margin-top:clamp(4px,4dvh,52px);text-wrap:balance}
 #badgeNeuf .vg-decouverte .vg-compte{margin-bottom:1.5dvh}
 #badgeNeuf .pr-recolte #vg-titre-coffre:focus{outline:none}
 @media(prefers-reduced-motion:no-preference){
   #badgeNeuf .vg-illustration>svg{animation:vg-surgit .57s both}
   #badgeNeuf .vg-illustration:after{animation:vg-rayonne 25s linear infinite}
   #badgeNeuf .vg-illustration .pr-regard{transform-origin:105px 138px;animation:vg-observe 3.2s ease-in-out infinite}
   @keyframes vg-rayonne{to{transform:rotate(1turn)}}
 }
 #badgeNeuf .vg-envol{position:absolute;top:0;left:0;z-index:10;pointer-events:none;width:44px;height:44px;filter:drop-shadow(0 1px 5px #ffae26ad);will-change:transform}
 #badgeNeuf .vg-reserve{white-space:nowrap;transform-origin:80% 50%}
 #badgeNeuf .vg-reserve.vg-recu{background:#ffcb54;color:#492508}
 @media(max-height:650px){
   #badgeNeuf.vg-coffre .pr-recolte{gap:5px;padding-block:calc(10px + env(safe-area-inset-top,0px)) calc(14px + env(safe-area-inset-bottom,0px))}

   #badgeNeuf .pr-recolte #vg-titre-coffre{margin-top:4px}
   #badgeNeuf.vg-coffre .pr-recolte:not(.vg-decouverte) #coffret{width:min(66vw,34dvh)}
 }
 @media(max-height:480px) and (orientation:landscape){
   #badgeNeuf.vg-coffre .pr-recolte{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto auto auto;justify-items:center;gap:4px;padding-inline:max(15px,env(safe-area-inset-left,0px)) max(15px,env(safe-area-inset-right,0px))}
   #badgeNeuf .pr-recolte header,#badgeNeuf .pr-recolte .vg-toucher{grid-column:1/-1}
   #badgeNeuf .pr-recolte .vg-vedette,#badgeNeuf.vg-coffre .pr-recolte:not(.vg-decouverte) #coffret{grid-column:1;grid-row:2/5;height:100%;min-height:0;width:auto}
   #badgeNeuf .pr-recolte .vg-illustration{width:min(33vw,35dvh)}
   #badgeNeuf .pr-recolte #vg-titre-coffre,#badgeNeuf .pr-recolte .vg-compte,#badgeNeuf .pr-recolte .vg-traces,#badgeNeuf #vg-indication{grid-column:2;margin:0}
   #badgeNeuf .pr-recolte .vg-vedette b{font-size:17px;max-width:38vw}
   #badgeNeuf .pr-recolte:not(.vg-decouverte) .vg-compte{grid-column:1/-1;grid-row:5}
   #badgeNeuf .pr-recolte:not(.vg-decouverte) .vg-toucher{grid-row:6}
 }
 `;
 document.head.append(style);
 const nuances=[
   ['#ffa257','#b5432c','#ffe28c','#bc4b20'],['#8dbdf2','#4542a9','#d5edff','#5059a1'],
   ['#ffe96c','#c56407','#fff6af','#bd5c04'],['#3be5b0','#096b75','#a6ffdd','#0d7b71']
 ];
 // Un seul badge par sourate du parcours. Sa validation est calculée,
 // indépendante du palier « première sourate lisible » et des gains en graines.
 function sourates(){
   const liste=SOURATES.slice();
   if(window.__alaqNas&&!liste.some(s=>s.no===114)){
     // Seule la première unité est disponible dans ce chapitre.
     liste.push({no:114,nom:'An-Nās',ar:'الناس'});
   }
   return liste.map(s=>({id:'sourate-fin-'+s.no,nom:s.nom,ar:s.ar,
     finie:s.no===1?sourateFinie():!!s.terminee?.()}));
 }
 const familles=['Premiers succès','Leçons','Jours d’affilée','Révisions'];
 const famille=id=>/^lecons\d+$/.test(id)?1:/^serie\d+$/.test(id)?2:/^revision\d*$/.test(id)?3:0;
 const titre=b=>escHTML(b[2]);
 const obtenu=id=>!!(S.badges&&S.badges[id]);
 const calme=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const audible=()=>!document.hidden&&(typeof SND==='undefined'||SND);
 function son(n){
   window.voyageStop?.();
   if(audible())window.voyageSon?.(n);
 }
 function ill(id){
   if(id.startsWith('sourate-fin-')){
     const s=sourates().find(s=>s.id===id);
     if(s)return medaillon('revision',0,escHTML(s.ar),['#ffe786','#cb7516','#fff9bd','#885014'],true);
   }
   const f=famille(id),n=Number(id.match(/\d+$/)?.[0]||1);
   if(f===1)return medaillon('lecons10',1,String(n),nuances[n<10?0:n<100?1:n<500?2:3]);
   if(f===2)return medaillon(n===3?'serie3':'serie7',2,String(n));
   if(f===3)return medaillon(n===1?'revision3':'revision',3,String(n),n===1?null:nuances[n<30?1:n<120?2:3]);
   if(id==='unite1')return medaillon('serie3',1,'1');
   if(id==='sourate1')return medaillon('revision',3,'1');
   if(id==='sansfaute')return medaillon('sansfaute',0,'100 %');
   if(id==='unite-sansfaute')return medaillon('serie7',0,'100 %');
   return '<img src="badges/'+encodeURIComponent(id)+'.png" alt="">';
 }
 function carteSucces(id,nom,pris){
   return '<button type="button" class="scell'+(pris?'':' locked')+'" data-badge="'+escHTML(id)+'" '+
     'aria-label="'+nom+', '+(pris?'obtenu':'verrouillé')+'" onclick="showSucces(this.dataset.badge)">'+ill(id)+'</button>';
 }
 function compteur(){
   const catalogue=sourates();
   const nb=BADGES.filter(b=>obtenu(b[0])).length+catalogue.filter(s=>s.finie).length;
   return '<span class="vg-compte">'+nb+' / '+(BADGES.length+catalogue.length)+'</span>';
 }
 function galerie(){
   const catalogue=sourates();
   return '<div class="sgrid vg-succes">'+
     '<h4>Sourates terminées</h4>'+catalogue.map(s=>'<div class="vg-sourate">'+
       carteSucces(s.id,escHTML(s.nom),s.finie)+'<span>'+escHTML(s.nom)+'</span></div>').join('')+
     familles.map((nom,i)=>{
       const groupe=BADGES.filter(b=>famille(b[0])===i);
       if(!groupe.length)return '';
       return '<h4>'+nom+'</h4>'+groupe.map(b=>carteSucces(b[0],titre(b),obtenu(b[0]))).join('');
     }).join('')+'</div>';
 }
 function cadrer(touche,zone,fermer){
   if(touche.key==='Escape'&&fermer){touche.preventDefault();fermer();return}
   if(touche.key!=='Tab')return;
   const choix=[...zone.querySelectorAll('button:not(:disabled)')].filter(el=>el.getClientRects().length);
   touche.preventDefault();
   const i=choix.indexOf(document.activeElement);
   choix[(i+(touche.shiftKey?-1:1)+choix.length)%choix.length]?.focus();
 }
 let retourFiche;
 function fiche(m,b,got,croix){
   retourFiche=document.activeElement;
   m.innerHTML=croix+'<div class="succ-big vg-medaille'+(got?'':' locked')+'">'+ill(b[0])+'</div>'+
     '<h2 id="vg-titre-fiche">'+titre(b)+'</h2><span class="vg-etat">'+(got?'Obtenu':'Verrouillé')+'</span></div>';
   m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','vg-titre-fiche');
   m.classList.add('on','vg-victoire');
   m.onkeydown=e=>cadrer(e,m,closeSucces);
   m.querySelector('.sm-close').focus({preventScroll:true});
   if(got)son('prime');
 }
 function quitterFiche(m){
   if(!m?.classList.contains('on'))return;
   window.voyageStop?.();
   m.onkeydown=null;
   retourFiche?.focus({preventScroll:true});retourFiche=null;
 }
 function confettis(cible,n){
   if(calme()||!cible.animate)return;
   for(let j=0;j<n;j++){
     const el=document.createElement('i'),a=2*Math.PI*(j+.22)/n,c=Math.cos(a),s=Math.sin(a);
     el.className='vg-paillette';el.style.background=['#fff2bb','#ffbc43','#a4f6e5','#fff5d5'][j%4];
     cible.append(el);
     const distance=cible.clientWidth*(.49+.3*((j*17)%19)/19);
     const chemin=r=>'translate('+c*r*distance+'px,'+s*r*distance+'px) rotate('+(r*135+j*9)+'deg) scale('+(0.5+(j%4)*.26)+')';
     el.animate([{opacity:0,transform:chemin(.38)},{opacity:1,transform:chemin(.67),offset:.36},{opacity:0,transform:chemin(1.05)}],{delay:28*(j%5),duration:630+70*(j%6),fill:'both',easing:'ease-out'}).onfinish=()=>el.remove();
   }
 }
 // Même silhouette de graine que dans le bilan. Pas d'identifiants SVG partagés entre les copies.
 const graineCoffre=`<svg viewBox="0 0 64 62" aria-hidden="true"><g transform="rotate(32 32 30)" stroke="none">
   <path d="M32 3C27 3 12 27 13 40C13 63 50 63 51 39C51 26 37 3 32 3" fill="#ae4e18"/>
   <path d="M32 4C26 8 13 27 14 38C15 58 47 57 49 37C50 26 36 4 32 4" fill="#ffb629"/>
   <path d="M33 8Q18 38 33 51Q27 35 33 8" fill="#ca6416"/>
   <path d="M34 10Q30 38 35 47Q54 41 34 10" fill="#ffdb6c"/>
   <path d="M26 17Q18 28 19 34" stroke="#fff9cd" stroke-width="4" fill="none" stroke-linecap="round"/>
   <circle cx="20" cy="40" r="2" fill="#ffe59e"/></g></svg>`;
 // Le serveur a déjà calculé les primes. Ne jamais les ajouter au solde du compte ici.
 async function primesVersees(uid,cles){
   const actif=()=>uid===S._uid&&CLOUD.user?.id===uid&&_syncPret&&!_autreCompte&&!SYNC.ailleurs()&&!_purgeDue();
   try{
     if(!actif())return;
     const operations=cles.map(id=>'"badge:'+id+'"').join(',');
     const r=await _lireDe(uid,()=>SB.from('user_wallet_mutations')
       .select('id,operation_id,reason,amount').eq('user_id',uid)
       .or('reason.eq.reset,operation_id.in.('+operations+')')
       .order('id',{ascending:false}).limit(cles.length+1),3500,'lecture des primes');
     if(!actif()||r.error||!Array.isArray(r.data))return;
     const montants={};
     for(const ligne of r.data){
       if(ligne.reason==='reset')break;
       const id=ligne.operation_id?.slice(6);
       if(ligne.operation_id==='badge:'+id&&cles.includes(id)&&ligne.reason==='adjust'&&Number.isSafeInteger(ligne.amount)&&ligne.amount>0)montants[id]=ligne.amount;
     }
     return montants;
   }catch{return}
 }
 // Un seul trajet par salve, calculé sur le coffret et la pastille réellement affichés.
 function envol(page,btn,reserve,arrivee,termine){
   const cadre=page.getBoundingClientRect(),depart=btn.getBoundingClientRect();
   const cible=reserve.querySelector('svg').getBoundingClientRect();
   const sx=page.offsetWidth/cadre.width,sy=page.offsetHeight/cadre.height;
   const x=(depart.left+depart.width*.5-cadre.left)*sx,y=(depart.top+depart.height*.45-cadre.top)*sy;
   const dx=(cible.left+cible.width/2-cadre.left)*sx-x,dy=(cible.top+cible.height/2-cadre.top)*sy-y;
   const ecarts=[-1,.46,-.37,1,-.72,.1],debut=performance.now()+165;
   const grains=ecarts.map(()=>{
     const el=document.createElement('span');
     el.className='vg-envol';el.setAttribute('aria-hidden','true');el.innerHTML=graineCoffre;
     el.hidden=true;page.append(el);return el;
   });
   let recu=false;
   function avancer(t){
     if(!page.isConnected)return;
     const reduit=calme();
     for(const [j,g] of grains.entries()){
       if(!g.isConnected)continue;
       const u=reduit?1:Math.min(1,(t-debut-68*j)/690);
       if(u<0)continue;
       if(u===1){
         g.remove();
         if(!recu){recu=true;arrivee()}
         if(j===grains.length-1)return termine();
         continue;
       }
       const a=ecarts[j],arc=4*u*(1-u),p=u*u;
       const gx=x+dx*p+a*(17*(1-u)+arc*Math.min(79,cadre.width*.18));
       const gy=y+dy*u-arc*Math.min(48,-dy*.15);
       g.hidden=false;
       g.style.transform='translate3d('+(gx-22)+'px,'+(gy-22)+'px,0) rotate('+(a*(u-.8)*205)+'deg) scale('+(.5+.65*arc)+')';
     }
     requestAnimationFrame(avancer);
   }
   requestAnimationFrame(avancer);
 }
 // Le coffre ne lit que les badges effectivement obtenus en tête de file.
 // La danse et la halte interrompent le lot et gardent leurs propres écrans.
 function coffre(m,file){
   const avant=document.activeElement,profil=S,uid=S._uid;
   const ids=[],badges=new Map();
   for(const id of file){
     const b=BADGES.find(x=>x[0]===id);
     if(!b||!obtenu(id))break;
     ids.push(id);badges.set(id,b);
   }
   if(!ids.length)return false;
   const lot=[...badges.values()],plus=lot.length>1;
   let coups=0,fini=false,sorti=false,animation=null,minuteur=null;
   const pret=()=>S===profil&&uid===S._uid&&ids.every((id,i)=>S.badgesAVoir?.[i]===id&&obtenu(id));
   m.innerHTML='<section class="pr-recolte" data-feux="0" role="dialog" aria-modal="true" aria-labelledby="vg-titre-coffre">'+
     '<header><span>'+(plus?'Mes récompenses':'Ma récompense')+'</span><span class="vg-reserve" aria-label="Solde de graines">'+graineCoffre+'<span>'+Number(S.graines||0).toLocaleString('fr-FR')+'</span></span></header>'+
     '<h2 id="vg-titre-coffre" tabindex="-1"></h2>'+
     '<div class="vg-vedette" aria-live="polite" aria-atomic="true"></div>'+
     '<div class="vg-compte"></div>'+
     '<button type="button" id="coffret" aria-label="Toucher le coffret" aria-describedby="vg-indication">'+dessinCoffre()+'</button>'+
     '<div class="vg-traces" aria-hidden="true"><i></i><i></i><i></i></div>'+
     '<p id="vg-indication" aria-live="polite">Touche trois fois le coffret.</p>'+
     '<button type="button" class="vg-toucher">Toucher le coffret</button></section>';
   const page=m.firstElementChild,btn=page.querySelector('#coffret'),cta=page.querySelector('.vg-toucher');
   const message=page.querySelector('#vg-indication');
   const dispose=()=>!sorti&&m.classList.contains('on')&&page.parentNode===m;
   function quitter(){
     if(!dispose())return;
     sorti=true;
     clearTimeout(minuteur);animation?.cancel();window.voyageStop?.();
     if(coups&&!calme())try{navigator.vibrate?.(0)}catch{}
     m.classList.remove('vg-coffre','on');page.remove();
     avant?.focus({preventScroll:true});
     if(!pret())return;
     // Action de lecture uniquement. Une sauvegarde via badgeVu, aucun versement.
     if(ids.length>1)S.badgesAVoir.splice(0,ids.length-1);
     badgeVu();
   }
   let montants,recu=false;
   const reserve=page.querySelector('.vg-reserve');
   const cles=[...badges.keys()];
   const vedette=page.querySelector('.vg-vedette'),compte=page.querySelector('.vg-compte');
   const titreScene=page.querySelector('h2'),traces=page.querySelector('.vg-traces');
   const repere=page.querySelector('header>span');
   let rang=0,prochain=0,decouverte=true;
   function afficherBadge(i){
     if(!dispose()||!pret())return quitter();
     rang=i;decouverte=true;
     page.classList.add('vg-decouverte');
     btn.hidden=traces.hidden=message.hidden=true;vedette.hidden=false;
     const b=lot[i],dernier=i===lot.length-1,prime=montants?.[b[0]];
     repere.textContent=plus?'Badge '+(i+1)+' sur '+lot.length:'Mon succès';
     titreScene.textContent=fini?'Ma récompense':'Badge débloqué !';
     vedette.innerHTML='<div class="vg-illustration" aria-hidden="true">'+ill(b[0])+'</div><b>'+titre(b)+
       (fini&&Number.isSafeInteger(prime)&&prime>0?'<small>+'+prime+' graines</small>':'')+'</b>';
     compte.textContent=familles[famille(b[0])];
     cta.textContent=dernier?(fini?'Retour au bilan':'Voir le coffre'):'Badge suivant';
     prochain=performance.now()+300;
     if(document.activeElement!==cta)titreScene.focus({preventScroll:true});
     if(!fini){son('prime');confettis(vedette.firstElementChild,15)}
   }
   function afficherCoffre(){
     decouverte=false;page.classList.remove('vg-decouverte');
     vedette.hidden=true;btn.hidden=traces.hidden=message.hidden=false;
     repere.textContent=plus?'Mes récompenses':'Ma récompense';
     titreScene.textContent=plus?lot.length+' badges débloqués':'Un badge débloqué';
     compte.textContent='';
     if(fini)afficherPrimes();
     cta.textContent=fini?'Continuer':'Toucher le coffret';
     prochain=performance.now()+300;
     cta.focus({preventScroll:true});
   }
   function afficherPrimes(){
     if(!dispose()||!pret()||!recu)return;
     // Afficher le solde de l'app. Le mécanisme de synchronisation reste seul responsable du solde réel.
     const solde=Number(S.graines||0).toLocaleString('fr-FR');
     reserve.querySelector('span').textContent=solde;
     reserve.setAttribute('aria-label','Solde de graines, '+solde);
     let total=0;
     for(const id of cles){
       const n=montants?.[id];
       if(Number.isSafeInteger(n)&&n>0)total+=n;
     }
     if(!decouverte&&plus&&total&&!compte.firstChild){
       const detail=document.createElement('button');detail.type='button';
       detail.textContent='Détail des graines';
       detail.onclick=()=>{if(fini)afficherBadge(0)};
       compte.append(detail);
     }
     message.textContent=total?'+'+total+' graines'+(!uid?' · Essai':''):
       (plus?'Retrouve tes badges dans ton profil.':'Retrouve ton badge dans ton profil.');

   }
   function arrivee(){
     if(!dispose()||recu)return;
     if(!pret())return quitter();
     recu=true;
     if(!uid&&!S._uidVu&&typeof CLOUD!=='undefined'&&!CLOUD.user){
       const detail={badges:cles.slice()};
       document.dispatchEvent(new CustomEvent('voyage:recolte',{detail}));
       montants=detail.montants;
     }
     afficherPrimes();
     son('collecte');
     reserve.classList.add('vg-recu');
     if(!calme())reserve.animate?.([{transform:'scale(1)'},{transform:'scale(1.13)',offset:.33},{transform:'scale(1)'}],{duration:420,easing:'ease-out'});
   }
   function termine(){
     if(!dispose())return;
     minuteur=setTimeout(()=>{
       if(!dispose())return;
       if(!pret())return quitter();
       reserve.classList.remove('vg-recu');
       fini=true;
       cta.textContent='Continuer';cta.disabled=false;
       cta.focus({preventScroll:true});
     },calme()?420:215);
   }
   function reveler(){
     if(!dispose())return;
     if(!pret())return quitter();
     page.classList.add('pr-ouvert');
     confettis(btn,24);
     if(calme())minuteur=setTimeout(()=>{arrivee();termine()},230);
     else envol(page,btn,reserve,arrivee,termine);
   }
   function appui(){
     if(!dispose()||decouverte||coups===3)return;
     if(!pret())return quitter();
     page.dataset.feux=String(++coups);
     page.querySelectorAll('.vg-traces i')[coups-1].classList.add('rempli');
     son('choc'+coups);
     if(!calme()&&audible())try{navigator.vibrate?.([[19],[22,80,22],[26,54,30,110,14]][coups-1])}catch{}
     if(!calme()&&btn.animate){
       animation?.cancel();
       const amplitude=1+.22*coups,sens=coups%2?1:-1;
       const secousses=coups===1?[0,1,-.77,.5,-.31,.16,0]:[0,1,-.86,.34,-1.22,.91,-.76,.46,-.29,.19,0];
       animation=btn.animate(secousses.map(k=>({transform:'translate3d('+(k*sens*amplitude*4)+'px,'+(-Math.abs(k)*amplitude*5)+'px,0) rotate('+(k*sens*amplitude*3.5)+'deg) scale('+(1-Math.abs(k)*.025)+','+(1+Math.abs(k)*.03)+')'})),{duration:[258,345,305][coups-1],easing:'linear'});
       confettis(btn,8+coups*2);
     }
     message.textContent=['','Quelqu’un est là ?','Encore un petit coup…','Le coffret s’ouvre…'][coups];
     if(coups===3){
       if(uid)primesVersees(uid,cles).then(primes=>{montants=primes;afficherPrimes()});
       btn.disabled=cta.disabled=true;cta.textContent='Ouverture…';
       minuteur=setTimeout(reveler,calme()?80:263);
     }else if(coups===2)cta.textContent='Ouvrir';
   }
   page.onkeydown=e=>cadrer(e,page,fini?(decouverte?afficherCoffre:quitter):null);
   btn.onclick=appui;
   cta.onclick=()=>{
     if(performance.now()<prochain||!dispose())return;
     if(!pret())return quitter();
     if(decouverte){
       if(rang+1<lot.length)afficherBadge(rang+1);
       else afficherCoffre();
     }else if(fini)quitter();
     else appui();
   };
   m.classList.add('on','vg-coffre');m.scrollTop=0;
   afficherBadge(0);
   return true;
 }
 window.voyageSucces={compteur,galerie,fiche,quitterFiche,coffre,sourates};
})();
/* VOYAGE SUCCES FIN */

;
/* Le puits du savoir. Les mots viennent du moteur de révision. La file
   et les réponses restent locales à cette fenêtre jusqu'au dernier geste.
   Aucun versement ici : seul finishReview tient le compte de l'élève. */
(function(){
'use strict';
/* Le squelette est celui de la lanterne du bilan. Ici les deux appuis restent
   au sol, même quand la traverse descend et que les pieds s'écartent. */
function animeSoif(ctx,hote,mode){
 const eau=mode==='eau',duree=eau?3350:2700,reduit=ctx.reduit||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const dessin=document.createElement('template');
 dessin.innerHTML=window.diyaHTML();
 const scene=dessin.content.querySelector('svg');
 scene.querySelector('.dy-grain').remove();
 scene.setAttribute('class',eau?'sf-scene':'sf-scene sf-epuisee');
 scene.setAttribute('aria-hidden','true');
 scene.setAttribute('viewBox','0 0 460 300');
 scene.style.setProperty('--sf-lueur',eau?'.65':'.18');
 const id=scene.querySelector('radialGradient').id+'Soif';
 const p=(n)=>scene.querySelector('.'+n),m=n=>p('dy-'+n);
 const eclair='<path fill="currentColor" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z"/>';
 const puits=ctx.media.pPuits;
 scene.insertAdjacentHTML('afterbegin',`
 <defs>
   <radialGradient id="${id}s"><stop stop-color="#241129" stop-opacity=".55"/><stop offset="1" stop-color="#281922" stop-opacity="0"/></radialGradient>
   <radialGradient id="${id}c"><stop stop-color="#77f6ff" stop-opacity=".88"/><stop offset=".35" stop-color="#68d9ff" stop-opacity=".44"/><stop offset="1" stop-color="#77dfeb" stop-opacity="0"/></radialGradient>
   <linearGradient id="${id}b"><stop stop-color="#a44d13"/><stop offset=".25" stop-color="#df8825"/><stop offset=".57" stop-color="#ffc95e"/><stop offset=".99" stop-color="#b35b14"/></linearGradient>
   <linearGradient id="${id}e" x2="0" y2="1"><stop stop-color="#1975b5"/><stop offset="1" stop-color="#6ce9ff"/></linearGradient>
   <linearGradient id="${id}f" x2="1" y2="0"><stop stop-color="#fff5c3"/><stop offset=".5" stop-color="#deedf5"/><stop offset="1" stop-color="#9f8685"/></linearGradient>
   <clipPath id="${id}bord"><path d="M0 0H460V158H375C375 178 292 178 292 158H0Z"/></clipPath>
 </defs>
 <ellipse cx="339" cy="266" rx="117" ry="19" fill="url(#${id}s)"/>
 <ellipse class="sf-sol" cx="117" cy="264" rx="95" ry="17" fill="url(#${id}s)"/>
 <g class="sf-puits">
  <image href="${puits}" x="240" y="58" width="220" height="220"/>
  <g class="sf-source">
    <ellipse cx="333.5" cy="169.5" rx="41" ry="11.6" fill="url(#${id}c)"/>
    <ellipse cx="333.5" cy="169.5" rx="39" ry="9.9" fill="url(#${id}e)"/>
    <ellipse class="sf-cercle" cx="333.5" cy="169.5" rx="33" ry="7" stroke="#dcffff" stroke-width="1.8" fill="none"/>
    <path d="M300 170q9 7 28 6m25-10 8 1" stroke="#ddffff" stroke-width="2.7" fill="none" stroke-linecap="round"/>
    <ellipse cx="333" cy="153" rx="61" ry="47" fill="url(#${id}c)" opacity=".64"/>
    <g transform="translate(308 150)" color="#f0ffff"><g class="sf-eclat">${eclair}</g></g>
    <g transform="translate(360 137) scale(.7)" color="#fff4b8"><g class="sf-eclat">${eclair}</g></g>
  </g>
 </g>`);
 scene.insertAdjacentHTML('beforeend',`
 <g class="sf-levage">
  <g class="sf-seau">
    <path class="sf-anse" d="M-25 4C-25-38 25-38 25 4" stroke="#fdd888" stroke-width="4" fill="none"/>
    <path d="M-28 0L-23 32C-19 42 19 42 23 32L28 0Z" fill="url(#${id}b)" stroke="#874313" stroke-width="2.5"/>
    <path d="M-12 5l2 31M7 6l-1 32M19 4l-3 31" fill="none" stroke="#ac5a1a" stroke-width="2.2"/>
    <path d="M-27 9Q0 21 27 9L26 15Q0 26-26 15ZM-24 26Q0 36 24 26L23 31Q0 42-23 31Z" fill="url(#${id}f)" stroke="#894c24" stroke-width="1.1"/>
    <ellipse rx="29" ry="9" fill="#84421c" stroke="#ffda8b" stroke-width="3"/>
    <path class="sf-eau" d="M-26 0Q0-8 26 0Q0 13-26 0" fill="#57d6ff" stroke="#bafcff" stroke-width="2.5"/>
    <path d="M-28 3C-18 12 18 12 28 3" fill="none" stroke="#ffdc8c" stroke-width="3" stroke-linecap="round"/>
  </g>
 </g>
 <g class="sf-gorgee" stroke-linecap="round" fill="none">
   <path stroke="#39bfff" stroke-width="8"/><path stroke="#b3f8ff" stroke-width="3.3"/>
 </g>
 <g class="sf-gouttes" fill="#8cecff" stroke="#e1fcff" stroke-width="1.5">
  ${Array.from({length:6},()=>'<path d="M0-7C-2-2-5 0-5 3a5 5 0 0 0 10 0Q5 0 0-7Z"/>').join('')}
 </g>
 <g class="sf-joie">${Array.from({length:11},(_,i)=>'<g color="'+['#fff0a5','#ffbc47','#fffbe1','#98ecff'][i%4]+'">'+eclair+'</g>').join('')}</g>`);
 const pied=[m('piedG'),m('piedD')],bras=[m('brasG'),m('brasD')],lueur=m('light'),face=m('face'),verre=m('verre');
 // Les croix et la langue suivent le verre quand la lanterne se penche.
 face.insertAdjacentHTML('beforeend',`
  <g class="sf-croix" stroke="#262436" stroke-width="6.8" stroke-linecap="round" fill="none">
    <path d="M72 110L92 130M91 110L73 130"/>
    <path d="M109 110L127 129M128 110L108 130"/>
  </g>
  <g class="sf-haletante">
    <path d="M82 141Q100 135 118 140C116 158 85 159 82 141Z" fill="#6F2F27"/>
    <g class="sf-langue">
      <path d="M91 147Q99 142 109 146Q112 152 114 155C119 167 102 173 97 162Q93 153 91 147Z" fill="#FF797C" stroke="#BA4652" stroke-width="2.3"/>
      <path d="M94 147Q100 144 108 146L110 151Q103 149 96 152Z" fill="#EC5C68"/>
      <path d="M100 146L103 154" stroke="#B73E4C" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M109 155Q112 160 109 162" fill="none" stroke="#FFBEAE" stroke-width="2.6" stroke-linecap="round"/>
    </g>
  </g>`);
 const croix=p('sf-croix'),haletante=p('sf-haletante'),langue=p('sf-langue');
 const coque=verre.previousElementSibling,metal=[...scene.querySelectorAll('[fill="#EFA63C"]')];
 const yeux=['G','D'].map(c=>[m('oeil'+c),m('paupiere'+c),m('sourcil'+c),m('oeil'+c).querySelector('.dy-pupille')]);
 const seau=p('sf-seau'),levage=p('sf-levage'),source=p('sf-source'),jet=p('sf-gorgee');
 const gOut=[...p('sf-gouttes').children],joie=[...p('sf-joie').children];
 const cl=x=>Math.max(0,Math.min(x,1)),a=(e,n,x)=>e.setAttribute(n,x),tr=(e,x)=>a(e,'transform',x),op=(e,v)=>a(e,'opacity',cl(v));
 const couleur=(fonce,clair,f)=>'rgb('+fonce.map((x,k)=>Math.round(x+(clair[k]-x)*cl(f))).join(',')+')';
 const entre=(x,y,k)=>x+(y-x)*k,rad=Math.PI/180;
 const actifs=Object.fromEntries(['corps','base','bassin','anneau','rire','oh','joues','bouche','ligne','reflet'].map(n=>[n,m(n)]));
 const {corps,base,bassin,anneau,rire,oh,joues,bouche,ligne,reflet}=actifs;
 const ombre=p('sf-sol'),surface=p('sf-eau'),rond=p('sf-cercle'),anse=p('sf-anse');
 const son=eau?'eau':'sec',instant=eau?1400:780;
 let raf=0,termine=false,deja=false;
 function image(t){
  const u=(debut,fin)=>cl((t-debut)/(fin-debut));
  const l=(debut,fin)=>.5-.5*Math.cos(Math.PI*u(debut,fin));
  const coup=(a,b,c,d)=>l(a,b)-l(c,d);
  const arc=(a,b)=>{const f=u(a,b);return 4*f*(1-f)};
  const puise=eau?l(60,750):0,porte=eau?coup(645,1310,2050,2450):0;
  const boire=eau?coup(1190,1440,1980,2150):0;
  const leve=eau?l(1910,2480):0,appel=eau?1:l(1320,2040);
  const essor=eau?arc(2470,2960):0,rebond=eau?coup(2930,3010,3015,3210):0;
  const brasHaut=eau?coup(2340,2630,2820,3180):0;
  const fatigue=eau?.71-.14*l(140,920)-.57*leve+.37*coup(2280,2440,2450,2560)+.29*rebond:
    .14*l(60,450)+.86*l(470,instant)-.14*coup(810,965,980,1160)-.29*appel;
  const chute=eau?0:coup(430,instant,1020,1530),surprise=eau?0:coup(1380,1570,1610,2000);
  const regard=eau?1-l(1800,2320):.79+.21*l(70,390);
  const vif=eau?.25+.75*l(1740,2200):.94-.36*l(120,390)+.25*coup(300,400,410,550)-.58*l(490,instant)+.25*appel;
  const ravie=eau?l(2000,2350):0;
  const sourire=eau?coup(2120,2380,2970,3250):0;
  const panse=eau?coup(1350,1470,2035,2180):0;
  const fermeture=eau?1-l(550,830)+coup(1360,1480,1950,2140)+coup(2490,2590,2730,2860):l(485,720);
  // Contact du sol à 780 ms. Au retour, les yeux se rouvrent à la remontée du seau.
  const ko=eau?1-l(375,555):l(746,813),boucheOuverte=eau?1-l(1100,1260):l(763,851);
  const sortie=eau?1-l(930,1220):l(780,922);
  const secousse=eau?0:arc(782,991),roulis=eau?0:arc(917,1140)-.44*arc(1140,1410);
  const tailleX=.67+.33*ko+.17*secousse;
  tr(croix,`translate(100 120) scale(${tailleX}) translate(-100 -120)`);op(croix,ko);
  op(haletante,boucheOuverte);
  op(langue,sortie*2);
  const soupir=eau?0:coup(180,420,460,620)+.42*coup(930,1020,1090,1160);
  const gorgée=eau?arc(1470,1690)+arc(1710,1980):0;
  const porteBras=eau?coup(155,675,2420,2690):0;
  // Point d'ancrage des hanches. Les angles des pieds compensent le roulis.
  const X=118-7*fatigue+5*chute+18*porteBras-3*boire-5*essor;
  const Y=232+14*fatigue-21*essor-2*gorgée;
  // Diya regarde le puits à droite. L'inclinaison suit ce regard jusqu'au sol,
  // puis se stabilise à 12°, exactement dans la pose qui ouvre le retour de l'eau.
  const angle=eau?12+8*porteBras-15*boire-12*leve-7*essor-3*rebond:
    3+2*l(110,430)+7*l(430,instant)+5*chute;
  // Au rebond, le visage descend dans le verre. Garder la pointe au-dessus du socle.
  tr(langue,`translate(100 146) rotate(${-angle*.7+11*roulis}) scale(${.65+.35*sortie} ${sortie*(1-.26*chute)+.08*secousse}) translate(-100 -146)`);
  const P=200-11*fatigue,rot=angle*rad,c=Math.cos(rot),s=Math.sin(rot);
  const ici=(x,y)=>[100+(x-X)*c+(y-Y)*s,P-(x-X)*s+(y-Y)*c];
  const monde=(x,y)=>[X+(x-100)*c-(y-P)*s,Y+(x-100)*s+(y-P)*c];
  tr(corps,`translate(${X} ${Y}) rotate(${angle}) translate(-100 ${-P})`);
  const contre=-angle*.84;
  tr(bassin,`translate(100 ${P}) rotate(${contre}) translate(-100 -200)`);
  a(base,'d',`M64 171H136L142 ${P+42*Math.sin(contre*rad)}L58 ${P-42*Math.sin(contre*rad)}Z`);
  tr(anneau,`rotate(${-angle*.7-7*chute-4*rebond} 100 37)`);
  tr(ombre,`translate(117 264) scale(${1+.16*fatigue-.23*essor} ${1-.38*essor}) translate(-117 -264)`);
  op(ombre,1-.42*essor);
  const or=couleur([180,114,52],[244,172,60],vif);
  for(const el of metal)a(el,'fill',or);
  a(base,'fill',or);a(bras[0].parentNode,'stroke',or);
  a(bassin.firstElementChild,'fill',couleur([186,131,72],[244,179,73],vif));
  a(coque,'fill',couleur([168,142,113],[255,242,196],vif));
  op(ligne,.22+.55*vif);op(reflet,.17+.62*vif);op(verre,.89*ravie);
  op(lueur,vif*(.8+.28*ravie));tr(lueur,`translate(100 126) scale(${.65+.46*vif+.32*essor+.17*surprise}) translate(-100 -126)`);
  // Le visage reste du côté du puits, même pendant le rebond.
  const tourne=regard*(.85-.24*boire),xFace=8*tourne,yFace=4*chute+1.6*gorgée;
  tr(face,`translate(${100+xFace} ${yFace}) scale(${1-.13*tourne} 1) translate(-100 0)`);
  const boucheMonde=monde(100+xFace,147+yFace);
  const clin=eau?coup(3030,3100,3140,3250):0;
  for(let i=0;i<2;i++){
   const k=i===0?-1:1;
   const [oeil,paupiere,sourcil,pupille]=yeux[i];
   const ferme=cl(fermeture+(i?0:clin));
   const plisse=(1-ferme)*(1-.19*fatigue-.49*soupir+.16*surprise);
   tr(oeil,`translate(0 ${2*fatigue}) scale(1 ${plisse})`);
   op(oeil,1-cl((ferme-.55)*4));op(paupiere,cl((ferme-.45)*4)*(1-ko));
   a(paupiere,'d',eau?'M-9 4Q0 -6 9 4':'M-9 2Q0 10 9 2');
   tr(pupille,`translate(${3.2*regard-1} ${eau?-2.6*regard:.35+.9*l(115,500)})`);
   tr(sourcil,`translate(0 ${4*fatigue-5*surprise+3*ferme-3*i*regard}) scale(${-k} 1) rotate(${-13*fatigue+5*ravie})`);
   op(sourcil,(.22+.63*fatigue+.5*surprise+.5*essor)*(1-ko));
   const incl=(angle+contre)*rad,ax=X+21*k*Math.cos(incl)-6*Math.sin(incl),ay=Y+21*k*Math.sin(incl)+6*Math.cos(incl);
   const tx=118+k*(28+14*fatigue+9*essor)+10*porteBras,ty=257-essor*(k===1?29:19);
   const dx=tx-ax,dy=ty-ay;
   a(pied[i],'x',-9);a(pied[i],'y',-8);a(pied[i],'height',Math.hypot(dx,dy)+17);
   tr(pied[i],`translate(${100+21*k} 206) rotate(${Math.atan2(-dx,dy)/rad-angle-contre})`);
  }
  const inquiet=eau?1-l(1510,2140):l(140,540);
  const petitO=eau?panse+.75*coup(1100,1260,1350,1470):0;
  op(oh,petitO);op(rire,sourire);op(bouche,1-Math.max(sourire,petitO*1.3,boucheOuverte));op(joues,.8*ravie+.46*ko);
  a(bouche,'d',`M89 ${142+6*inquiet} Q100 ${155-13*inquiet} 111 ${142+4*inquiet}`);
  tr(oh,`translate(100 147) scale(${1+.32*boire-.24*gorgée} ${1+.24*boire-.39*gorgée}) translate(-100 -147)`);
  // L'ellipse sur la margelle masque la remontée. La main prend le relais au sommet.
  const pose=eau?l(2060,2450):0;
  const bx=333.5-103*porte-44*pose-10*arc(630,1130)-14*boire;
  const by=198-62*puise-12*porte+5*pose-16*arc(600,1200)-10*arc(2030,2430)+32*boire+1.4*gorgée;
  const inclinaison=-43*boire+5*arc(600,1200)+4*arc(2060,2460);
  const cb=Math.cos(inclinaison*rad),sb=Math.sin(inclinaison*rad);
  const pointSeau=(x,y)=>[bx+cb*x-sb*y,by+sb*x+cb*y];
  tr(seau,`translate(${bx} ${by}) rotate(${inclinaison})`);
  op(levage,+eau);
  if(eau&&t<675)a(levage,'clip-path','url(#'+id+'bord)');else levage.removeAttribute('clip-path');
  tr(anse,`scale(1 ${1-1.6*l(725,1160)})`);
  const plein=1-l(1610,2000),bord=26-42*(1-plein);
  a(surface,'d',`M-26 0Q${(bord-26)/2} ${-4-4*plein} ${bord} 0Q${(bord-26)/2} ${6+7*plein}-26 0Z`);
  op(surface,1-l(1900,2010));
  op(source,eau?1-.12*puise:l(1130,1620));
  tr(rond,`translate(333.5 169.5) scale(${.48+.46*(eau?arc(140,990):arc(1200,2050))}) translate(-333.5 -169.5)`);
  const [mainX,mainY]=pointSeau(-19+23*porte,33);
  for(let i=0;i<2;i++){
    const k=i===0?-1:1;
    const port=i?porteBras:0;
    const salut=i?brasHaut*(1-porteBras):brasHaut;
    const epaule=monde(100+40*k,80),ancre=monde(100+76*k,181);
    const main=ici(entre(entre(ancre[0],epaule[0]+k*18,fatigue)+k*13*salut,mainX,port),
      entre(entre(ancre[1],252,fatigue)-(i?142:136)*salut,mainY,port));
    const coude=ici(entre(epaule[0]+k*(42+18*salut),mainX-18+8*boire,port),entre(epaule[1]+54-6*salut,mainY+40+33*boire,port));
    const debut=100+40*k;
    a(bras[i],'d',`M${debut} 80 C${debut+36*k} 90 ${coude[0]} ${coude[1]} ${main[0]} ${main[1]}`);
  }
  // Le filet est accroché au bord réel du seau et suit la bouche à chaque image.
  const [x0,y0]=pointSeau(-27,0),[x1,y1]=boucheMonde;
  const trajet=`M${x0} ${y0}Q${x0-26} ${y0+1} ${x1+4} ${y1-1}`;
  for(const trait of jet.children){
    a(trait,'d',trajet);a(trait,'pathLength','1');
    a(trait,'stroke-dasharray',`${u(1360,1480)} 2`);a(trait,'stroke-dashoffset',-u(1930,2060))
  }
  op(jet,eau?coup(1350,1400,2030,2060):0);
  gOut.forEach((g,i)=>{
    const demi=i<3,depart=(demi?450:1480)+(i%3)*115;
    const r=u(depart,depart+360),gauche=i%2===0?-1:1;
    const x=demi?333+gauche*(19+24*r):x1+8+26*r;
    const y=demi?166-29*Math.sin(r*Math.PI):y1-6+31*r*r;
    tr(g,`translate(${x} ${y}) rotate(${gauche*(34-69*r)}) scale(${.66*Math.sin(Math.PI*r)})`);
    op(g,eau?1:0)
  });
  joie.forEach((g,i)=>{
   const a=i/11*Math.PI*2,k=u(2400+(i%3)*45,3100+(i%3)*70),r=74+39*k;
   const x=119+r*Math.cos(a),y=141+1.04*r*Math.sin(a)-5*k;
   tr(g,`translate(${x} ${y}) rotate(${30*k}) scale(${Math.sin(Math.PI*k)*(i%2?.58:1)})`);
   op(g,eau?.95:0)
  });
 }
 const debut=performance.now();
 function fin(){
   if(termine)return;
   termine=true;cancelAnimationFrame(raf);
   if(deja&&ctx.time?.(son)!=null)ctx.stop?.();
   document.removeEventListener('alaqpause',pause);
   document.removeEventListener('visibilitychange',quitte);
   scene.removeEventListener('sf-stop',fin)
 }
 function pause(){if(!termine){fin();image(duree);scene.classList.add('sf-repos')}}
 function quitte(){if(document.hidden)pause()}
 function joue(temps){
   if(termine||!scene.isConnected)return fin();
   const t=Math.max(0,temps-debut);
   if(t>=duree)return pause();
   image(t);
   if(!deja&&t>=instant){
     deja=true;
     if(t-instant<140&&ctx.geste!==false&&!ctx.mute?.())ctx.play(son)
   }
   raf=requestAnimationFrame(joue)
 }
 hote.querySelector('.sf-scene')?.dispatchEvent(new Event('sf-stop'));
 hote.replaceChildren(scene);
 ctx.onExit(fin);
 if(reduit){image(duree);return}
 scene.addEventListener('sf-stop',fin);
 document.addEventListener('alaqpause',pause);
 document.addEventListener('visibilitychange',quitte);
 image(0);raf=requestAnimationFrame(joue)
}

const boite=()=>document.getElementById('noHearts');
const contenu=()=>document.getElementById('nh-actions');
const q=k=>contenu().querySelector(k);
const mot=n=>n+(n===1?' mot':' mots');
const couper=()=>{window.voyageStop?.();stopAudio({ecran:true})};
let arret=null, partie=null, bilan=null, reprise=null;
function fermer(){
  if(arret){arret();arret=null}
  if(boite()?.classList.contains('vp-actif')){
    couper();contenu().replaceChildren();boite().classList.remove('vp-actif','vp-fraiche','vp-revision');
  }
  partie=null;
}
function tremplin(pleine){
  const zone=q('.vp-dessin');
  function animer(){
    if(arret)arret();
    window.voyageStop?.();
    const puits=ico('menu-reviser');
    try{
      animeSoif({media:{pPuits:puits},mute:()=>!SND,play:nom=>window.voyageSon?.(nom),
        onExit:fn=>{arret=fn}},zone,pleine?'eau':'soif');
    }catch(_){zone.innerHTML=icoImg('menu-reviser')}
  }
  animer();
  q('.vp-rejouer').onclick=zone.onclick=animer;
}
function halte(resultat,lecon){
  const pleine=!!resultat,el=boite(),d=contenu();
  const appris=pleine?[]:allReviewWords();
  const nb=pleine?resultat.liste.length:Math.min(appris.length,REVIEW_CAP);
  const gain=pleine?resultat.gain:Math.min(3,HEARTS_MAX-S.hearts);
  const titre=pleine?'Diya reprend des forces !':'Diya a soif !';
  const invitation=pleine?(gain?'Tu as gagné <strong>'+gain+(gain===1?' goutte':' gouttes')+'</strong> en révisant.':'Ta réserve est pleine !'):
    (nb?'Au puits du savoir, révise <strong>'+mot(nb)+'</strong>':'Recommence ta leçon')+' pour récupérer <strong>'+gain+' gouttes</strong>.';
  const lignes=Array.from({length:HEARTS_MAX},(_,i)=>icoImg('tb-coeur',i>=S.hearts?'vp-vide':pleine&&i>=S.hearts-gain?'vp-rendue':'','--j:'+(i-S.hearts+gain))).join('');
  const aide=pleine?(resultat.avant===resultat.restant?'Entraînement libre':'À réviser : '+resultat.avant+' → '+resultat.restant):'';
  const revoir=pleine?'<button class="vp-revoir" aria-expanded="false">'+aide+'  ›</button><div class="vp-detail" hidden></div>':'';
  const actions=pleine?'<button class="cta vp-suite">'+(resultat.lecon?'REPRENDRE LA LEÇON':'CONTINUER')+'</button>':
    (nb?'<button class="cta vp-suite" onclick="noHeartsReview()">RÉVISER</button>':'')+
    (lecon?'<button class="'+(nb?'vp-recommencer':'cta vp-suite')+'" onclick="noHeartsRedo()">RECOMMENCER +3 '+icoImg('tb-coeur')+'</button>':'')+
    '<button class="vp-plus" onclick="closeNoHearts()">Plus tard</button>';
  d.innerHTML='<div class="vp-halte"><div class="vp-animation"><div class="vp-dessin" aria-hidden="true"></div>'+
    '<button class="vp-rejouer" aria-label="Rejouer l’animation de Diya">↺  Rejouer</button></div>'+
    '<div class="vp-info"><h2>'+titre+'</h2><p>'+invitation+'</p><div class="vp-gouttes" aria-label="'+S.hearts+' gouttes sur '+HEARTS_MAX+'">'+lignes+'</div>'+revoir+'</div></div>'+
    '<div class="vp-actions">'+actions+'</div>';
  el.classList.add('on','vp-actif');el.classList.toggle('vp-fraiche',pleine);
  tremplin(pleine);
  if(!pleine)return;
  q('.vp-revoir').onclick=function(){
    const pile=q('.vp-detail');
    pile.hidden=!pile.hidden;this.setAttribute('aria-expanded',String(!pile.hidden));
    if(pile.hidden){couper();return}
    pile.replaceChildren();
    for(const w of resultat.liste){
      const b=document.createElement('button'),lib=document.createElement('span'),delai=document.createElement('small');
      b.innerHTML=spkSVG()+'<span class="vp-ar" dir="rtl" lang="ar"></span>';
      b.lastChild.textContent=w.w;lib.textContent=w.fr;
      const date=resultat.dates.get(w.w);
      if(!date)delai.textContent='Libre';
      else if(date===_addDays(today(),1))delai.textContent=resultat.erreurs.has(w.w)?'À revoir demain':'Demain';
      else delai.textContent=date.split('-').reverse().join('/');
      b.append(lib,delai);pile.append(b);
      b.onclick=()=>{couper();spkAudio(w.w,b)};
    }
    pile.scrollIntoView({block:'nearest'});
  };
  q('.vp-suite').onclick=function(){
    if(this.disabled||!el.classList.contains('on'))return;
    this.disabled=true;closeNoHearts();
    if(resultat.lecon)reprise=resultat;
    closeFinish();
  };
}
function soif(lecon){
  fermer();halte(null,lecon);
}
function compteActif(p){return S===p.etat&&p.uid===(CLOUD.user?.id||'')&&p.date===today()}
function commencer(pool,dus,lecon){
  if(partie||bilan)return false;
  const cibles=new Set(dus.map(w=>w.w)),libres=shuffle(pool.filter(w=>!cibles.has(w.w)));
  const liste=shuffle(dus.concat(libres.slice(0,REVIEW_CAP-dus.length)));
  if(!liste.length)return false;
  const file=liste.map(w=>{
    const noms=[];
    for(const v of shuffle(pool.slice())){
      if(memeSens(v.fr,w.fr)||noms.some(m=>memeSens(m.fr,v.fr)))continue;
      noms.push(v);if(noms.length===2)break;
    }
    return mcq({revWord:w.w,glyph:w.w,audio:w.w,graded:true,answer:w.fr,options:shuffle([w,...noms].map(v=>({txt:v.fr,key:v.fr,picto:v.e||'',mot:v.w})))});
  });
  // Un mot seul, sans aucun distracteur admissible, garde le vrai/faux standard.
  if(file.some(st=>st.options.length<2))return false;
  fermer();couper();
  partie={liste,cibles,file,lecon,etat:S,date:today(),uid:CLOUD.user?.id||'',avant:dueReviewWords().length,index:0,erreurs:new Set()};
  boite().classList.add('vp-actif','vp-revision','on');
  question(partie);return true;
}
function question(p){
  const n=p.index,fin=n===p.file.length-1,st=p.file[n],d=contenu();
  if(p!==partie||!compteActif(p))return closeNoHearts();
  d.innerHTML='<div class="vp-barre"><strong>Le puits du savoir</strong><span>'+icoImg('tb-coeur')+S.hearts+'</span>'+
    '<button type="button" class="vp-abandon" aria-label="Quitter la révision">✕</button></div>'+
    '<div class="vp-exercice"><div class="vp-entete"><span class="vp-amie" aria-hidden="true">'+icoImg('menu-reviser')+window.diyaHTML()+'</span><div><h2>Retrouve le mot</h2><p><strong>'+
    (p.avant?mot(p.avant)+' à réviser':'Entraînement libre')+'</strong><br>Tu gardes tes gouttes.</p></div></div>'+
    '<div class="vp-seuil" aria-label="Mot '+(n+1)+' sur '+p.liste.length+'">'+p.liste.map((w,j)=>'<span class="'+(j===n?'vp-courant':j<n?'vp-trouve':'')+'">'+(j<n?'✓':j+1)+'</span>').join('')+'</div>'+
    '<div class="vp-modele"></div>'+
    '<div class="vp-choix"></div><p class="vp-feedback" role="status">Choisis le sens de ce mot.</p></div>'+
    '<div class="vp-actions"><button class="cta vp-suite" disabled>'+(fin?'TERMINER LA RÉVISION':'MOT SUIVANT')+'</button></div>';
  const reponses=q('.vp-choix'),suite=q('.vp-suite'),info=q('.vp-feedback');
  q('.vp-abandon').onclick=closeNoHearts;
  const amie=q('.vp-amie .diya');
  // L’illustration du puits laisse place à la réaction, sans décaler la consigne.
  function reaction(pose){
    amie.parentElement.classList.add('vp-reaction');
    window.animerDiya(amie,pose,true);
  }
  // Un même traitement pour tous les choix, sans changer l'ordre ou les mots.
  // Seul le couple exact graphie arabe + sens français autorise un dessin.
  const dessins=st.options.map(o=>illustrationDuMot(o.mot,o.txt));
  const illustres=dessins.every(Boolean),pictos=st.options.every(o=>o.picto);
  const repli=()=>{
    for(const [i,b] of Array.from(reponses.children).entries()){
      b.querySelector('i').textContent=pictos?st.options[i].picto:'';
    }
  };
  const {boutons,modele:son}=AlaqCartes.monter('qcm',reponses,{
    support:q('.vp-modele'),modele:{type:'ar',classe:'vp-ecoute',texte:st.revWord,
      lire:b=>{couper();spkAudio(st.audio,b)}},
    direct:true,options:st.options,carte:(opt,i)=>({
      classe:'',type:'fr',visuel:'<i aria-hidden="true"></i><b></b><span></span>',
      preparer:b=>{
        b.querySelector('b').textContent=opt.txt;
        if(illustres){dessins[i].onerror=repli;b.querySelector('i').append(dessins[i]);}
        else if(pictos)b.querySelector('i').textContent=opt.picto;
      }
    })
  });
  const bonne=boutons[st.options.findIndex(o=>o.key===st.answer)];
  AlaqChoix.monter({boutons,bons:[bonne],next:suite,actif:()=>partie===p&&n===p.index,
    verdict({ok,selection}){
      if(!ok){
        p.erreurs.add(st.revWord);
        selection[0].lastChild.textContent='✕';
      }
      playSfx(ok?'bonne-reponse':'erreur');
      bonne.lastChild.textContent='✓';
      const rond=q('.vp-courant');rond.textContent=ok?'✓':'✕';rond.className=ok?'vp-trouve':'vp-essaye';
      reaction(ok?'bravo':'attention');
      info.className='vp-feedback '+(ok?'vp-valide':'vp-revoir');
      info.textContent=ok?'✓  Bien vu !':'Observe la réponse en vert.';
      suite.disabled=false;suite.onclick=continuer;
    }
  });
  function continuer(){
    if(suite.disabled||partie!==p||p.index!==n)return;
    suite.disabled=true;couper();
    if(!compteActif(p))return closeNoHearts();
    if(!fin){p.index++;question(p);return}
    terminer(p);
  }
  son.focus({preventScroll:true});son.click();
}
function terminer(p){
  if(partie!==p||p.index!==p.file.length-1)return;
  const encore=new Set(dueReviewWords().map(w=>w.w));
  // Une séance terminée ailleurs ne paie pas deux fois les mêmes échéances.
  if([...p.cibles].some(k=>!encore.has(k))||S.hearts>0){closeNoHearts();refreshStats();return}
  closeNoHearts();
  REVFREE=p.cibles.size===0;REVSES={};
  for(const k of p.cibles)REVSES[k]=!p.erreurs.has(k);
  try{SYNC.poseKind('vocab')}catch(_){}
  QCTX=null;GRAMSES=null;EXAM=false;RECHARGE=false;REVIEW=true;backTo=p.lecon?null:'reviser';
  curU=lastUnlockedIndex();curD=-1;queuePourBilan();
  function queuePourBilan(){
    window.voyageMots?.(p.file);
    QUEUE=p.file;qi=QUEUE.length-1;total=QUEUE.length;wrongCount=p.erreurs.size;MISSED=[];inRetry=false;
    window._vfPct=null;window._vfGraines=0;
  }
  const depart=S.hearts;
  S.bigNext=1;
  finishReview();
  p.gain=S.hearts-depart;p.restant=dueReviewWords().length;
  p.dates=new Map([...p.cibles].map(k=>[k,S.rev[k]?.next]));
  bilan=p;
}
function reprendre(){
  const p=reprise;reprise=null;
  if(!p||!compteActif(p)||!S.hearts||!lecteurPret())return false;
  _repriseL=null;
  startDisque(p.lecon.u,p.lecon.i);
  return true;
}
document.addEventListener('voyage:finFermee',ev=>{
  const p=bilan;bilan=null;
  if(!p||!compteActif(p)||!ev.cancelable)return;
  ev.preventDefault();halte(p);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&boite()?.classList.contains('vp-actif'))couper()});
window.__alaqPuits={soif,fermer,commencer,reprendre,bilanJade:p=>{bilan=p}};
})();

/* Seuls les touchers sur une affiche chargent le lecteur. Le passage au format paysage
   garde le même cadre et sa position de lecture. En natif, une page HTTPS ALAQ sert
   de parent à YouTube : le schéma interne n'émet pas le référent HTTPS demandé. */
(function(){
  'use strict';
  let film=null;
  function fin(retour=false){
    if(!film)return;
    const {affiche,cadre,veille}=film;film=null;
    veille?.disconnect();
    cadre.querySelector('iframe')?.remove();
    cadre.close?.();cadre.remove();
    if(affiche.parentNode)affiche.parentNode.style.minHeight='';
    affiche.hidden=false;
    if(retour&&affiche.isConnected)affiche.focus({preventScroll:true});
  }
  function format(grand){
    if(!film)return;
    const {cadre}=film, bouton=cadre.querySelector('.vc-format');
    cadre.parentNode.style.minHeight=grand?cadre.offsetHeight+'px':'';
    cadre.close?.();cadre.classList.toggle('vc-grand',grand);
    bouton.textContent=grand?'↙ Réduire':'↗ Agrandir';
    bouton.setAttribute('aria-pressed',String(grand));
    if(grand&&cadre.showModal)cadre.showModal();
    else{
      if(cadre.show)cadre.show();else cadre.setAttribute('open','');
      cadre.scrollIntoView({block:'nearest'});
    }
    bouton.focus({preventScroll:true});
  }
  function ouvrir(affiche){
    fin();
    const id=affiche.dataset.video,no=Number(affiche.dataset.unite);
    if(!/^[A-Za-z0-9_-]{11}$/.test(id)||!videosDe(no).some(v=>v[0].endsWith('/'+id)))return;
    if(navigator.onLine===false)return toast('Connecte-toi à Internet pour regarder ce cours.');
    stopAudio({ecran:true});window.voyageStop?.();
    const cadre=document.createElement('dialog'),titre=affiche.getAttribute('aria-label');
    cadre.className='vc-lecteur';cadre.setAttribute('aria-label',titre);
    cadre.innerHTML='<div class="vc-commandes"><button class="vc-format" aria-pressed="false">↗ Agrandir</button><button class="vc-autre" aria-label="Utiliser un autre lecteur YouTube">Autre lecteur</button><button class="vc-fermer">✕ Fermer</button></div>';
    const ios=window.webkit?.messageHandlers?.alaqCourseVideo;
    const appli=ios||window.Capacitor?.isNativePlatform?.()||location.protocol==='capacitor:';
    const video=document.createElement('iframe');
    video.title=titre;
    video.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
    video.allowFullscreen=true;
    video.referrerPolicy='strict-origin-when-cross-origin';
    video.src=appli?'https://app.alaq.fr/cours-alaq.html#'+id:
      'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0&autoplay=1';
    cadre.prepend(video);affiche.hidden=true;affiche.after(cadre);
    const vue=document.getElementById('view-cours');
    const veille=new MutationObserver(()=>{
      if(film?.cadre===cadre&&(!cadre.isConnected||vue.hidden||getComputedStyle(vue).display==='none'))fin();
    });
    veille.observe(vue,{childList:true,attributes:true,attributeFilter:['class','style','hidden']});
    film={affiche,cadre,veille};
    cadre.oncancel=ev=>{ev.preventDefault();format(false)};
    cadre.querySelector('.vc-format').onclick=()=>format(!cadre.classList.contains('vc-grand'));
    cadre.querySelector('.vc-fermer').onclick=()=>fin(true);
    cadre.querySelector('.vc-autre').onclick=()=>{
      fin(true);
      if(ios)try{ios.postMessage(id);return}catch(_){}
      window.open('https://www.youtube.com/watch?v='+id,'_blank','noopener,noreferrer');
    };
    if(cadre.show)cadre.show();else cadre.setAttribute('open','');
    cadre.scrollIntoView({block:'nearest'});
  }
  document.addEventListener('click',ev=>{
    const affiche=ev.target?.closest?.('#view-cours .vc-affiche');
    if(affiche&&!affiche.hidden)ouvrir(affiche);
  });
  document.addEventListener('keydown',ev=>{
    if(ev.key==='Escape'&&film&&!film.cadre.classList.contains('vc-grand'))fin(true);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)fin()});
  window.addEventListener?.('pagehide',()=>fin());
})();
