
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
  document.getElementById('noHearts').classList.add('on'); S.bigNext=1; save(); // la 1re recharge (révision OU reprise) donnera +3
}
function closeNoHearts(){ document.getElementById('noHearts').classList.remove('on'); }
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
function noHeartsReview(){ closeNoHearts(); startReview(); }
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
const BUILD='parite-an-nas-web-436';
window.BUILD=BUILD; // lisible par la page de diagnostic (le mouchard affiche quelle version tourne VRAIMENT)
/* Date et heure de la livraison, affichées dans Paramètres › « Version de l’app » (journal : index.html · la date et l'heure de livraison) : ISO AAAA-MM-JJTHH:MM,
   heure de Paris (dateHeureFr la met en français). ⚠️ posée au moment de livrer, et sa date est celle
   du cache de sw.js (alaq-vNNN-AAAA-MM-JJ) : le portillon l'exige. */
const BUILD_DATE='2026-12-28T08:19';
window.BUILD_DATE=BUILD_DATE; // même raison que window.BUILD : lisible par les harnais et le diagnostic
/* VERSION est pour l'élève, décidée par Myriam au GO (mineur : du nouveau ou une étape de structure ;
   correctif : une réparation ; majeur : une autre app). BUILD_NUM est pour nous : le compteur du cache
   de sw.js ; verifier-version.mjs exige les mêmes nombres dans package.json, iOS et Android.
   3.23 : la grammaire de l’annexion entre dans Réviser et dans le Cours, la première vidéo
   arrive, et la main qui montre le geste passe à 5 s partout (GO de Myriam, 26/09). */
const VERSION='3.34';
const BUILD_NUM=436;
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
  /* Les rappels (rappels.js) : après une FIN (leçon, révision, lecture), la carte « Ta leçon t'attend chaque jour » passe
     avant le retour, APRÈS les 7 épis et le compte, jamais empilée avec eux ; elle rappelle returnFromPlayer en se fermant.
     Sans rappels.js, ou en le quittant à moitié, rien ne change. */
  try{ if(typeof rappelAuRetour==='function'&&rappelAuRetour())return; }catch(e){}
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
    boite.innerHTML='<button autofocus class="nas-fermer" aria-label="Fermer">×</button><div class="nas-contenu"></div>';
    const f=fenetre={boite,uid:_proprio(),etat:S,ret:document.activeElement,defilement:document.documentElement.style.overflow,zone:boite.lastElementChild};
    boite.firstElementChild.onclick=fermer;
    boite.oncancel=e=>{e.preventDefault();fermer();};
    document.body.appendChild(boite);
    document.documentElement.style.overflow='hidden';
    boite.showModal();
    f.suivi=setInterval(()=>{if(f===fenetre&&!memeCompte(f))fermer();},500);
    return f;
  }
  function memeCompte(f){return !_autreCompte&&S===f.etat&&f.uid===_proprio()&&disponible();}

  // Comme le film et le lecteur, chaque disque utilise la loupe commune et le
  // formulaire de signalement existant. Un seul branchement par chargement.
  function outilsDisque(f,doc){
    const {boite,page,zone,n}=f, vue=page.contentWindow;
    const joueur=doc.querySelector('#player,main'), corps=doc.getElementById('p-body')||joueur;
    const pied=doc.querySelector('#p-foot,#pied,main > #msg');
    if(!pied||!joueur)return;
    const style=doc.createElement('style');
    style.textContent=`
      body{height:100%;height:100dvh}
      html{height:100%}
      html.dark body:has(main){background:radial-gradient(circle at 50% 0%,#3a302b,#2c2624 38%,var(--bg) 75%)}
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
    const rang=doc.createElement('div');
    rang.className='nas-outils';
    rang.innerHTML='<button type="button" class="p-flag" aria-label="Signaler un problème">⚑</button>';
    pied.before(rang);
    const drapeau=rang.firstChild;
    const etape=doc.getElementById('step');
    function ecran(){
      if(boite.querySelector('.nas-correction'))return 'On corrige tes erreurs';
      if(n===1)return 'Écran '+(Number(vue.qi||0)+1);
      return [etape?.dataset.rang,etape?.textContent.trim(),doc.querySelector('h1')?.textContent.trim()].filter(Boolean).join(' · ');
    }
    let contexte='',retour;
    boite.ecranNas=()=>contexte||('An-Nās U1-D'+n+' · '+ecran()).slice(0,120);
    const loupe=window.__alaqLoupeNas({corps,pied:rang,joueur,ecranCourant:()=>[ecran(),0]});
    for(const img of rang.querySelectorAll('img'))img.src=new URL(img.getAttribute('src'),document.baseURI).href;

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
    f.retirerOutils=()=>{
      window.removeEventListener('resize',marges);
      if(contexte)sigFermer();
      placeToast.replaceWith(toast);
      loupe.detruire();
    };
  }
  function afficher(n){
    if(!disponible()||(n===0?!histoireDisponible():!actif()||n<1||n>9||n>premier()))return;
    const titre=n?titres[n-1]:'L’âne du père d’Omar';
    const f=cadre(titre);
    f.n=n;
    f.boite.classList.add(n?'nas-disque':'nas-recit');
    const page=f.page=document.createElement('iframe');
    page.title=titre;
    if([1,4,7,9].includes(n))page.allow='microphone \'self\'';
    page.src=base+(n?'d'+n:'omar')+'.html?theme='+(themeClair()?'clair':'sombre');
    f.zone.textContent='Chargement…';
    page.onload=()=>{
      if(f!==fenetre)return;
      const doc=page.contentDocument;
      if(!doc||!doc.querySelector(n?'[data-alaq-disque="'+n+'"]':'#speak')){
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
    S.done[cle(n)]=true;
    S.xp=(S.xp||0)+gain;
    if(typeof compterEtape==='function')compterEtape('lecon');
    validerJour();
    pendingStreak=feteJourPending; feteJourPending=false;
    bumpConstance('learn');
    save();
    const graines=gagnerGraines(GRAINES.lecon);
    try{SYNC.graines(cle(n),false,false);}catch(_){}
    showTab('home');
    window.__alaqLecteur.afficherFinLecon(n===9?'Unité '+toAr(1)+' validée !':'Leçon terminée !',gain,taux,graines);
  });
  function pieces(){return window.LM&&window.LM.piecesNas?window.LM.piecesNas(titres.map((_,i)=>acquis(i+1))):'<span>'+nb()+' / 9</span>';}
  function accueil(h){
    if(window._homeScroll)window.removeEventListener('scroll',window._homeScroll);
    window._homeBanners=[];
    const libre=premier(),complet=libre===10;
    h.innerHTML='<div class="unit-head" id="unitBanner" style="--accent:'+unitAccent(0)+'" data-u="0">'+
      '<div class="uh-main"><button class="uh-top" id="uhTop" type="button" aria-haspopup="dialog" aria-controls="sommCiel" onclick="openSurahMenu(1)">CHAPITRE 2 : SOURATE <span class="uh-nobr">AN-NĀS</span></button>'+
      '<h2><button id="uhTitle" type="button" aria-haspopup="dialog" aria-controls="sommCiel" onclick="openSurahMenu()"><span class="uh-l1">Unité 1 : Lettres <span class="uh-let" lang="ar" dir="rtl">ف ش ج خ ق</span></span></button></h2></div>'+
      '<button class="uh-burger" type="button" aria-haspopup="dialog" aria-controls="sommCiel" aria-label="Choisir une unité ou une sourate"><img src="'+ico('tab-parchemin')+'" alt=""></button>'+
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
    if(complet){
      const b=document.createElement('button');
      b.className='nas-livre';
      b.innerHTML='<img src="'+couverture+'" alt=""><span>L’âne du père d’Omar</span>';
      b.onclick=()=>afficher(0);
      path.after(b);
    }
    requestAnimationFrame(()=>{
      if(!path.isConnected||!actif()||h.style.display==='none')return;
      if(libre<=2)window.scrollTo(0,0);
      else (complet?h.querySelector('.nas-livre'):path.querySelector('.current')).scrollIntoView({block:'center'});
    });
  }
  window.__alaqNas=Object.freeze({actif,corriger,finHalte,proposerSuite,disponible,histoireDisponible,couverture,ouvrir:()=>aller(true),fatiha:()=>aller(false),reprendre:n=>{if(Number.isInteger(n)&&n>=1&&n<=9)afficher(n);},histoire:()=>afficher(0),accueil});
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
