/* ══════════════════════════════════════════════════════════════════════════════
   son.js — le son d'Alaq : une table, une porte.
   Porte : SND/toggleSound, la translittération (LTRANS, sylBase), la table SONS (semée
   par règles, écrite, composée) avec inscrireLeSon/aLeSon/aUnSon, l'état (_curAudio,
   _sndGen, _ecranGen, stopAudio — voix, pool et tampon ; {ecran:true} coupe aussi les tons —,
   quandSonFini), le pool iOS (audioBeni), la porte jouer/jouerFichier
   et ses raccourcis (speak, sayLetterName…), le haut-parleur (spkSVG/spkOn/spkOff), la
   marque sonore (playSfx, comboBonneReponse, okBeep, errorBeep, toc, chime, reveilAudio).
   ⛔ Aucun nom de fichier ne s'assemble au moment de jouer : la table est bâtie au
   chargement, puis seulement lue. Un son introuvable est un silence, jamais une voix de
   machine (journal : son.js · ce qui a disparu le 15/09).

   Script classique, pas un module :
   ① la table est écrite au chargement par plusieurs scripts (son.js lui-même en fin de
      fichier, revision.js, le grand script) : un module différé arriverait après eux ;
   ② _sndGen est un nombre réassigné, lu par revision.js, constance.js et l'hôte de
      l'unité 8 ; SND est lu par les effets sonores. Un module publie ses valeurs par copie :
      elles seraient figées chez les lecteurs (journal : son.js · pourquoi un script classique).
   ⚠️ Chargé sous generateurs.js et avant le grand script ; ni defer, ni type="module",
   ni import/export.
   Hors de ce fichier : les récitations du Qorān (revision.js) et la table de l'unité 8
   (src/units/unit-8/donnees/sons.js), qui suit la même règle.
   Gardes : outils/verifier-son.mjs (table contre disque et pré-cache, écrans des leçons
   joués), previews/_verif_son.html, garderLeSon() dans vite.config.mjs.
   ══════════════════════════════════════════════════════════════════════════════ */

/* ═══ 1. LE RÉGLAGE — « Effets sonores » coupe l'ambiance (signature, erreur, carillons),
   jamais une voix enregistrée ni une récitation. */
let SND=(function(){try{return localStorage.getItem('alaq_snd')!=='off'}catch(e){return true}})();
function toggleSound(){
  if(SND)fermerAmbianceDisque('silence');
  SND=!SND;if(!SND&&typeof window!=='undefined')window.voyageStop?.();try{localStorage.setItem('alaq_snd',SND?'on':'off')}catch(e){}
}

/* ═══ 2. LA TRANSLITTÉRATION — du son (elle nomme des fichiers), lisible au chargement
   pour semer la table. */
const LTRANS={'ا':'alif','ب':'ba','ت':'ta','ث':'tha','ج':'jim','ح':'hha','خ':'kha','د':'dal','ذ':'dhal','ر':'ra','ز':'zay','س':'sin','ش':'shin','ص':'sad','ض':'dad','ط':'tta','ظ':'dha','ع':'ayn','غ':'ghayn','ف':'fa','ق':'qaf','ك':'kaf','ل':'lam','م':'mim','ن':'nun','ه':'ha','و':'waw','ي':'ya'};
const HKF={'َ':'fatha','ِ':'kasra','ُ':'damma'};
const MDF={'ا':'alif','ي':'ya','و':'waw'};
/* ⚠️ Les fichiers de syllabes disent noun-/ain- là où LTRANS dit nun/ayn
   (journal : son.js · syllabes noun/ain). */
const SYLTR={'nun':'noun','ayn':'ain'};
function sylBase(s){
  if(typeof s!=='string')return null;
  if(s==='آ')return 'alif-alif-son-prolonge';   // alif madda = la prolongation du hamza
  if(s.length<2||s.length>3)return null;
  var tr=LTRANS[letterKey(s[0])]; if(!tr)return null;
  tr=SYLTR[tr]||tr;
  if(s.length===2&&HKF[s[1]])return tr+'-'+HKF[s[1]]+'-son-court';
  if(s.length===3&&MDF[s[2]]&&s[1]===MDH[s[2]])return tr+'-'+MDF[s[2]]+'-son-prolonge';
  return null;
}

/* ═══ 3. LA TABLE — clé = ce que l'app demande ; valeur = nom nu du fichier (la porte
   ajoute le dossier et .mp3). « م » demande le NOM de la lettre, « son:م » son SON. */
const SONS={};

/* ⚠️ Un silence voulu n'est pas un trou : le alif nu n'a pas de son, il porte la voyelle
   (son nom reste). Une clé citée ici n'entre jamais dans la table, et le banc la lit
   (journal : son.js · le alif nu se tait). */
const SANS_SON={'son:ا':'Myriam 17/08 — un alif nu n\'a pas de son, il porte la voyelle'};

/* ── ① ce qui se déduit : trois règles, déroulées une fois au chargement (une règle n'a
   pas de trou, une liste en a toujours un). */
function semerLesSons(){
  /* ⚠️ Les syllabes sont bornées aux lettres enseignées, lues dans UNITS : les autres
     lettres n'ont pas leurs prises de syllabes (journal : son.js · syllabes bornées). */
  const enseignees=new Set();
  try{ UNITS.forEach(function(u){ (u.letters||[]).forEach(function(L){ enseignees.add(letterKey(L)); }); }); }catch(e){}
  for(const L in LTRANS){
    const tr=LTRANS[L], trSyl=SYLTR[tr]||tr;
    SONS[L]=tr==='ta'?'lettre-ta-nom-v2':'lettre-'+tr+'-nom';                                   // le NOM de la lettre
    if(!SANS_SON['son:'+L])SONS['son:'+L]=tr==='fa'?'lettre-fa-son-v2':'lettre-'+tr+'-son';     // son SON, sauf silence voulu
    if(!enseignees.has(L))continue;
    for(const h in HKF)SONS[L+h]=trSyl+'-'+HKF[h]+'-son-court';
    for(const m in MDF)SONS[L+MDH[m]+m]=trSyl+'-'+MDF[m]+'-son-prolonge';
  }
  /* ⚠️ ا أ إ آ ٱ sont cinq caractères distincts : chaque clé semée pour ا est recopiée
     pour chaque variante. ALIF_FAM est une chaîne, pas un tableau (pas de .forEach), et
     pas de try/catch ici : une dérivation qui échoue doit lever, pas se taire. */
  const deAlif=Object.keys(SONS).filter(function(k){ return k.indexOf('ا')===0; });
  for(const v of ALIF_FAM){
    if(v==='ا')continue;
    deAlif.forEach(function(k){ SONS[v+k.slice(1)]=SONS[k]; });
  }
  /* ⚠️ آ (alif madda) dit la prolongation du hamza, pas « alif » : ce cas se pose APRÈS
     la dérivation, qui l'écrasait. Le banc exige qu'aucune clé ne contredise sylBase
     (journal : son.js · آ écrasé par la dérivation). */
  SONS['آ']='alif-alif-son-prolonge';
  /* ة n'est pas une des 28 lettres : son nom et son son sont ceux de ت, aucune prise à part
     (Myriam, 29/10 : « ce doit être le même »). */
  SONS['ة']=SONS['ت'];
  SONS['son:ة']=SONS['son:ت'];
}

/* ── ② ce qui ne se devine pas : une ligne par son (مَكْتَبٌ → mot-maktab ne s'invente pas).
   ⚠️ Beaucoup sont aussi dans src/content/units/unit-0N.json, et c'est le JSON qui tranche :
   la fin de ce fichier les reverse par inscrireLeSon et écrase ce qui diverge. Ils restent
   ici pour que la table soit complète dès le chargement (studio, bancs, pré-cache). */
const SONS_ECRITS={
  'أَمْ':'am-soukoun',
  'أَنْ':'an-soukoun',
  'أَلْ':'al-soukoun',
  'أَمَّ':'am-chedda',
  'أَنَّ':'an-chedda',
  'أَلَّ':'al-chedda',
  'أَمٌ':'am-tanwin',
  'أَنٌ':'an-tanwin',
  'أَلٌ':'al-tanwin',
  'نَمْلٌ':'mot-naml',
  'مَنٌّ':'mot-mann',
  'مَنَالٌ':'mot-manal',
  'مَالٌ':'mot-mal',
  'مَنَامٌ':'mot-manam',
  'نِيلٌ':'mot-nil',
  'نُونٌ':'mot-noun',
  'لِينٌ':'mot-lin',
  'لَمَّا':'mot-lamma',
  'يَوْمٌ':'mot-yawm',
  'لَيْلٌ':'mot-layl',
  'لَوْنٌ':'mot-lawn',
  'لَوْمٌ':'mot-lawm',
  'أَلِيمٌ':'mot-alim',
  'إِيمَانٌ':'mot-iman',
  'أُمٌّ':'mot-umm',
  'أَمِينٌ':'mot-amin',
  'يَمِينٌ':'mot-yamin',
  'أَمَانٌ':'mot-aman',
  'إِمَامٌ':'mot-imam',
  'إِلَيْنَا':'mot-ilayna',
  'مَمْنُونٌ':'mot-mamnoun',
  'ء':'lettre-hamza-nom',
  'رَبٌّ':'mot-rabb',
  'عَرَبِيٌّ':'mot-arabi',
  'عَيْنٌ':'mot-ayn',
  'لَبَنٌ':'mot-laban',
  'بَابٌ':'mot-bab',
  'نَبِيٌّ':'mot-nabi',
  'عَمَلٌ':'mot-amal',
  'عَالَمٌ':'mot-alam',
  'عَالَمُونَ':'mot-alamoun',
  'عَالِمٌ':'mot-aalim',
  'عُلَمَاءُ':'mot-oulama',
  'أَمْرٌ':'mot-amr',
  'رَبِيعٌ':'mot-rabi',
  'عُمُرٌ':'mot-umur',
  'a':'voyelle-a',
  'i':'voyelle-i',
  'ou':'voyelle-ou',
  'مَدْرَسَةٌ':'mot-madrasatoun',
  'دَرْسٌ':'mot-dars',
  'كَرِيمٌ':'mot-karim',
  'دِينٌ':'mot-din',
  'إِيَّاكَ':'mot-iyyaka',
  'نَعْبُدُ':'mot-naabudu',
  'النَّاسُ':'mot-annas',
  'مَالِكٌ':'mot-maalik',
  'مَلِكٌ':'mot-malik',
  'كَسَبَ':'mot-kasaba',
  'بِسْمِ':'mot-bismi',
  'الْحَمْدُ':'mot-alhamdu',
  'الرَّحْمَٰنُ':'mot-arrahman',
  'الرَّحِيمُ':'mot-arrahim',
  'قُلْ':'mot-qul',
  'أَحَدٌ':'mot-ahad',
  'حَاسِدٌ':'mot-hasid',
  'عُقَدٌ':'mot-uqad',
  'وَقَبَ':'mot-waqaba',
  'طَرِيقٌ':'mot-tariq',
  'حَطَبٌ':'mot-hatab',
  'صِرَاطٌ':'mot-sirat',
  'مُسْتَقِيمٌ':'mot-mustaqim',
  'نَسْتَعِينُ':'mot-nastain',
  'أَنْعَمْتَ':'mot-anamta',
  'غَيْر':'mot-ghayr',
  'الصَّمَدُ':'mot-assamad',
  'صُدُورٌ':'mot-sudur',
  'غَاسِقٌ':'mot-ghasiq',
  'صَبْرٌ':'mot-sabr',
  'غَيْبٌ':'mot-ghayb',
  'تَبَّ':'mot-tabba',
  'اللَّهُ':'mot-allah',
  'اهْدِنَا':'mot-ihdina',
  'الَّذِينَ':'mot-alladhina',
  'عَلَيْهِمْ':'mot-alayhim',
  'الْمَغْضُوبُ':'mot-almaghdoubou',
  'الضَّالُّونَ':'mot-addalloun',
  'هُوَ':'mot-huwa',
  'أَعُوذُ':'mot-audhu',
  'إِلَٰهٌ':'mot-ilah',
  'إِذَا':'mot-idha',
  'ذَهَبَ':'mot-dhahaba',
  'عَلَى':'mot-ala',
  'مَكْتَبٌ':'mot-maktab',
  'بِنْتٌ':'mot-bint',
  'وَلَدٌ':'mot-walad',
  'نَبْتَةٌ':'mot-nabta',
  'الْمَاءُ':'mot-almaa',
  'التُّرَابُ':'mot-atturab',
};

/* ── ③ les graphies que les écrans composent à la volée : l'ordre des signes y diffère
   de la table (chedda puis fatha), ou la prise est celle d'une autre graphie (sièges de
   la hamza de hamzaTap). ⚠️ Confronter l'écran à la table, pas seulement la table au disque
   (journal : son.js · les sons de l'app et les cinq graphies composées). */
const SONS_COMPOSES={
  '\u0623\u064E\u0645\u0651\u064E':'am-chedda',   // أَمَّ, chedda avant fatha
  '\u0623\u064E\u0646\u0651\u064E':'an-chedda',   // أَنَّ
  '\u0623\u064E\u0644\u0651\u064E':'al-chedda',   // أَلَّ
  /* ⚠️ un siège de la hamza se tait : ؤُ se dit comme أُ, ئِ comme إِ — jamais « wu » ni « yi »
     (Myriam 28/10 ; journal : son.js · le siège de la hamza se tait). */
  '\u0624\u064F':'alif-damma-son-court',             // ؤُ — « ʾu »
  '\u0626\u0650':'alif-kasra-son-court',             // ئِ — « ʾi »
};

/* ── ④ les sons de l'app, ni mots ni lettres. Les félicitations gardent leur suffixe -f :
   c'est leur vrai nom de fichier. */
const SONS_APP={
  'sfx:bonne-reponse':'sfx-bonne-reponse',
  'sfx:erreur':'sfx-erreur',
  'sfx:fin-lecon':'sfx-fin-lecon',
  'felicit:moumtaz':'felicit-moumtaz-f',
  'felicit:sahih':'felicit-sahih-f',
  'felicit:rai':'felicit-rai-f',
  'felicit:allahumma-barik':'felicit-allahumma-barik-f',
};

/* ── ⑤ le film « La porte de la naissance » : ses 52 prises et ses 16 réponses (src/film/). Une clé « recit:<id> » = un fichier.
   ⛔ Ces prises se chargent À LA DEMANDE : precache-sons.mjs ne les met PAS au pré-cache (~4 Mo qui n'ont rien à faire sur le
   téléphone de qui n'ouvre pas la porte), et verifier-son.mjs exige qu'elles n'y soient pas.
   Bloc généré par outils/fabriquer-donnees-recit.mjs — ne pas l'éditer à la main. */
const SONS_RECIT={
/*⟦recit-début⟧*/
  'recit:0.1':'recit-0-1-v3',
  'recit:0.2':'recit-0-2-v3',
  'recit:0.3':'recit-0-3-v3',
  'recit:0.4':'recit-0-4-v3',
  'recit:1.1':'recit-1-1-v3',
  'recit:1.2':'recit-1-2-v3',
  'recit:1.3':'recit-1-3-v3',
  'recit:2.1':'recit-2-1-v3',
  'recit:2.2':'recit-2-2-v3',
  'recit:2.3':'recit-2-3-v3',
  'recit:2.4':'recit-2-4-v3',
  'recit:2.5':'recit-2-5-v3',
  'recit:2.6':'recit-2-6-v3',
  'recit:2.7':'recit-2-7-v3',
  'recit:2.8':'recit-2-8-v3',
  'recit:2.9':'recit-2-9-v3',
  'recit:Q1':'recit-q1-v3',
  'recit:3.1':'recit-3-1-v3',
  'recit:3.2':'recit-3-2-v3',
  'recit:3.3':'recit-3-3-v3',
  'recit:Q2':'recit-q2-v3',
  'recit:4.1':'recit-4-1-v3',
  'recit:4.2':'recit-4-2-v3',
  'recit:4.3':'recit-4-3-v3',
  'recit:Q3':'recit-q3-v3',
  'recit:5.1':'recit-5-1-v3',
  'recit:5.2':'recit-5-2-v3',
  'recit:5.3':'recit-5-3-v3',
  'recit:Q4':'recit-q4-v3',
  'recit:6.1':'recit-6-1-v3',
  'recit:6.2':'recit-6-2-v3',
  'recit:6.3':'recit-6-3-v3',
  'recit:6.4':'recit-6-4-v3',
  'recit:6.5':'recit-6-5-v3',
  'recit:6.6':'recit-6-6-v3',
  'recit:7.1':'recit-7-1-v3',
  'recit:7.2':'recit-7-2-v3',
  'recit:7.3':'recit-7-3-v3',
  'recit:7.4':'recit-7-4-v3',
  'recit:7.5':'recit-7-5-v3',
  'recit:Q5':'recit-q5-v3',
  'recit:8.1':'recit-8-1-v3',
  'recit:8.2':'recit-8-2-v3',
  'recit:8.3':'recit-8-3-v3',
  'recit:8.4':'recit-8-4-v3',
  'recit:8.5':'recit-8-5-v3',
  'recit:8.6':'recit-8-6-v3',
  'recit:Q6':'recit-q6-v3',
  'recit:9.1':'recit-9-1-v3',
  'recit:9.2':'recit-9-2-v3',
  'recit:9.4':'recit-9-4-v3',
  'recit:9.5':'recit-9-5-v3',
  'recit:M01':'recit-m01-v1',
  'recit:M02':'recit-m02-v1',
  'recit:M03':'recit-m03-v1',
  'recit:M04':'recit-m04-v1',
  'recit:M05':'recit-m05-v1',
  'recit:M06':'recit-m06-v1',
  'recit:M07':'recit-m07-v1',
  'recit:M08':'recit-m08-v1',
  'recit:M09':'recit-m09-v1',
  'recit:M10':'recit-m10-v1',
  'recit:M11':'recit-m11-v1',
  'recit:M12':'recit-m12-v1',
  'recit:M13':'recit-m13-v1',
  'recit:M14':'recit-m14-v1',
  'recit:M15':'recit-m15-v1',
  'recit:M16':'recit-m16-v1',
/*⟦recit-fin⟧*/
};

semerLesSons();
Object.assign(SONS,SONS_ECRITS,SONS_COMPOSES,SONS_APP,SONS_RECIT);

/* La seule porte d'entrée de ce qui vient des données (mots des unités, Noms d'Allah,
   unités 8+) : rien n'écrit dans SONS à la main. */
function inscrireLeSon(cle,nom){
  if(!cle||!nom)return;
  SONS[cle]=String(nom).replace(/^audios-app-alaq\//,'').replace(/\.mp3$/,'');
}

/* Les familles ne servent qu'au banc (chaque son tombe dans une famille connue) ;
   elles ne pilotent aucun repli. */
const FAMILLES=['lettre','mot','nom','voyelle','sfx','felicit','am','an','al','faux','recit'];
function familleDe(nom){
  const s=String(nom||'');
  if(/-son-(court|prolonge)$/.test(s))return 'syllabe';
  const p=s.split('-')[0];
  return FAMILLES.indexOf(p)>=0?p:null;
}
/* « Ce son existe-t-il ? » — à demander avant d'offrir un haut-parleur : un bouton qui
   ne joue rien se lit comme une panne. */
function aLeSon(cle){ return typeof cle==='string' && !!SONS[cle]; }
/* « Cette lettre a-t-elle un son ? » — pour la grille des 28 du Cours. */
function aUnSon(L){ const k='son:'+letterKey(L); return !!SONS[k] && !SANS_SON[k]; }

/* ═══ 4. L'ÉTAT — _sndGen est le jeton de génération : un nouveau son annule les replis
   et minuteries de l'ancien. Il reste dans ce script classique (voir l'en-tête). */
let _curAudio=null,_sndGen=0,_ecranGen=0;
/* _ecranGen est le jeton d'ÉCRAN : il avance quand le lecteur change d'écran (stopAudio({ecran:true})), jamais pour un simple son.
   L'hôte des exercices l'expose (coque.js) : jouerSonPuis ne rappelle pas le `fin` d'un écran mort (journal : son.js · le son qui survivait à CONTINUER). */
function stopAudio(o){ // un seul son à la fois : coupe le fichier ET le tampon WebAudio, et invalide les replis en attente
  _sndGen++;
  if(typeof window!=='undefined'){ window.voyageStop?.(); if(o&&o.ecran)window.voyageSilence?.(); }
  try{ if(typeof suivreArret==='function')suivreArret(); }catch(e){}   // et l'illumination du verset s'éteint avec lui
  try{ if(_curSrc){ _curSrc.stop(); _curSrc=null; } }catch(e){}
  try{ if(_sfxEnCours){ _sfxEnCours.pause(); _sfxEnCours=null; } }catch(e){}   // la marque sonore jouée par son lecteur à elle (section 8)
  try{ if(_curAudio){ _curAudio.pause(); _curAudio=null; } }catch(e){}
  /* ⚠️ Le pool béni ENTIER et le lecteur de secours, en pause (jamais détruits : la bénédiction d'iOS tient à l'élément). Un exercice du
     registre joue par audioBeni()+play() (jouerSon, jouerSonPuis) sans poserSonCourant() : son élément n'est ni _curAudio ni _curSrc. */
  try{ _POOL.forEach(function(p){ try{p.pause();}catch(e){} }); }catch(e){}
  try{ if(_secours)_secours.pause(); }catch(e){}
  /* Le passage à l'écran suivant coupe AUSSI les tons générés et date l'écran. Un son ordinaire n'y touche pas : la marque sonore
     se superpose au mot de SON écran, c'est voulu (okBeep, errorBeep, toc, chime ne se coupent qu'en quittant l'écran). */
  if(o&&o.ecran){ _ecranGen++; _coupeTons(); }
}
function quandSonFini(cb){ // rappelle cb à la fin du son EN COURS (filet 2,5 s : silence)
  const gen=_sndGen;let done=false;
  const go=()=>{if(done||gen!==_sndGen)return;done=true;cb();};
  setTimeout(()=>{
    const a=_curAudio;
    if(a&&!a.paused&&!a.ended)a.addEventListener('ended',go,{once:true});
    setTimeout(go,2500);
  },150);
}

/* ═══ 5. LE POOL BÉNI (iOS) */
const _POOL=[];let _poolI=0,_poolEnCours=false;
/* ⚠️ Un silence WAV valide (20 ms, 8 kHz) ; on ne se déclare béni qu'après un play()
   réussi, sinon on réessaie au geste suivant (journal : son.js · le silence base64 invalide). */
const _SIL='data:audio/wav;base64,UklGRmQBAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YUABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
function benirAudio(){
  // Un même toucher émet pointerup, touchend et parfois mousedown puis click.
  // Une seule série de silences doit partir avant la première voix.
  if(_POOL.length||_poolEnCours)return;
  const cand=[];for(let i=0;i<4;i++)cand.push(new Audio(_SIL));
  const fini=()=>{
    if(_POOL.length)return;
    cand.forEach(a=>{try{a.pause();}catch(e){}_POOL.push(a);});
    ['touchend','pointerup','mousedown','click'].forEach(ev=>document.removeEventListener(ev,benirAudio,true));
  };
  const p=cand[0].play();
  cand.slice(1).forEach(a=>{const q=a.play();if(q&&q.catch)q.catch(()=>{});});
  if(p&&p.then){
    _poolEnCours=true;
    p.then(fini).catch(()=>{}).finally(()=>{_poolEnCours=false;});
  }else fini();
}
try{
  ['touchend','pointerup','mousedown','click'].forEach(ev=>document.addEventListener(ev,benirAudio,true));
}catch(e){}
/* ⚠️ Un seul lecteur de secours, réutilisé : un new Audio() par appel fuyait et finissait
   par faire refuser les sons (journal : son.js · un seul lecteur de secours). */
let _secours=null;
function audioBeni(url,relecture){ // un lecteur du pool si béni, le même lecteur de secours sinon (bureau)
  if(!_POOL.length){
    if(!_secours)_secours=new Audio();
    try{_secours.pause();}catch(e){}
    _secours.onended=null;_secours.onerror=null;_secours.muted=false;_secours.src=url;
    return _secours;
  }
  /* ⚠️ Faire taire TOUT le pool (et le secours) avant de servir, sinon deux sons se
     superposent (journal : son.js · un deuxième son fait taire le premier). Le sfx
     WebAudio de playSfx ne passe pas ici : sa superposition au mot est voulue. */
  _POOL.forEach(function(p){try{p.pause();}catch(e){}});
  try{if(_secours)_secours.pause();}catch(e){}
  // Les trois options ont souvent déjà été lues. Garder la prise chargée
  // pour la réécoute, même si ce n’était pas la dernière de la série.
  if(relecture){
    const lu=_POOL.find(p=>p.ended&&!p.error&&p.readyState>=2&&p.getAttribute('src')===url);
    if(lu){lu.onended=null;lu.onerror=null;lu.muted=false;return lu;}
  }
  const a=_POOL[_poolI++%_POOL.length];
  a.onended=null;a.onerror=null;a.muted=false;a.src=url;
  return a;
}

/* ═══ 6. LA PORTE — une seule fonction fait sortir une voix enregistrée ; le reste
   n'est que du vocabulaire. */
const DOSSIER='audios-app-alaq/';
function urlDuSon(nom){ return DOSSIER+nom+'.mp3'; }
/* L'adresse d'une clé de la table, ou null : pour qui doit PILOTER son élément audio (pause, horloge) — le film. Un son qui ne demande
   que d'être entendu passe par jouer(). */
function urlDe(cle){ const nom=(typeof cle==='string'&&SONS[cle])||null; return nom?urlDuSon(nom):null; }

/* cle : ce que l'app demande · o.el : le haut-parleur animé · o.fin : rappelé à la fin
   de CE son, toujours, même sur un silence.
   ⚠️ Allumer un bouton après le son passe par o.fin, jamais par quandSonFini() armé avant
   l'appel : stopAudio() incrémente le jeton, et le rappel se croit périmé. */
function jouer(cle,o){
  o=o||{};
  const nom=(typeof cle==='string'&&SONS[cle])||null;
  return jouerFichier(nom,o);
}
/* Joue un fichier NOMMÉ, hors table (pour jouerF). Un nom absent se tait aussi. */
function jouerFichier(nom,o){
  o=o||{};
  const precedent=o.relecture?_curAudio:null;
  stopAudio();
  spkOff(); spkOn(o.el);
  const gen=_sndGen;
  let fini=false;
  const modele=o.el?.id==='spkBig'?o.el:null;
  const libelle=modele?.getAttribute?.('aria-label')||'Écouter';
  const termine=function(lu){
    if(fini||gen!==_sndGen)return;
    fini=true; spkOff();
    if(modele&&lu!==true){
      modele.dataset.relance='1';
      modele.setAttribute('aria-label','Son indisponible. Toucher pour réessayer');
    }
    // Les anciennes activités demandent seulement la fin de l'attente.
    // Le parcours des syllabes exige en plus une lecture terminée.
    if(o.fin){if(o.confirmer)o.fin(lu===true);else o.fin();}
  };
  /* ⛔ Aucune voix de machine : un son absent est un silence, et termine rend la main
     (CONTINUER s'allume). Le trou est signalé au portillon (outils/verifier-son.mjs). */
  if(!nom){ setTimeout(termine,120); return; }
  try{
    // Une fiche du bilan peut provenir d’un exercice autonome avec sa prise MP3 embarquée.
    const url=typeof nom==='string'&&nom.startsWith('data:audio/mpeg;base64,')?nom:urlDuSon(nom);
    // Fusion et grand haut-parleur du QCM : la même prise peut être rejouée.
    // Ne pas recharger le fichier dans WebKit si le lecteur l'a déjà lu en entier.
    let a=null;
    if(precedent&&precedent.ended&&!precedent.error&&precedent.readyState>=2&&precedent.getAttribute('src')===url){
      // Un lecteur terminé repart à zéro sur play(). Un second seek concurrent peut tronquer la reprise iOS.
      a=precedent;
    }
    if(!a)a=audioBeni(url,o.relecture&&!!o.el);
    _curAudio=a;
    // Au premier échec avant le départ, réessayer la même prise une seule fois.
    // Les requêtes audio Range peuvent échouer hors ligne malgré le MP3 en cache.
    // Le service worker reste inchangé. Ne jamais rejouer une syllabe déjà partie.
    const lancer=(lecteur,secours)=>{
      globalThis.AlaqEcoute?.lier(lecteur,o.el);
      let parti=false,clos=false;
      const actif=()=>!clos&&!fini&&gen===_sndGen&&_curAudio===lecteur;
      const demarre=()=>{
        if(!actif())return;
        parti=true;
        if(modele?.dataset.relance){
          delete modele.dataset.relance;
          modele.setAttribute('aria-label',modele.dataset.libelleEcoute||'Écouter');
        }
      };
      if(modele&&!modele.dataset.relance)modele.dataset.libelleEcoute=libelle;
      const cloturer=()=>{
        clos=true;
        lecteur.removeEventListener?.('playing',demarre);
        lecteur.onended=null;lecteur.onerror=null;
      };
      const echec=err=>{
        if(!actif())return;
        cloturer();
        if(secours||parti||lecteur.currentTime>0||err?.name==='NotAllowedError'){
          setTimeout(termine,80);return;
        }
        try{lecteur.pause();}catch(_){}
        const relancer=blob=>{
          if(fini||gen!==_sndGen||_curAudio!==lecteur)return;
          try{
            let chemin=url;
            if(blob?.size){
              chemin=URL.createObjectURL(blob);
              // Le lecteur peut être interrompu avant ended. Libérer aussi dans ce cas.
              setTimeout(()=>URL.revokeObjectURL(chemin),10000);
            }
            _curAudio=audioBeni(chemin);
            lancer(_curAudio,true);
          }catch(_){termine();}
        };
        // Laisser passer le rejet de play() et error du même essai. Ne pas
        // prolonger la lecture si une autre demande ou un changement d’écran survient.
        setTimeout(()=>{
          if(fini||gen!==_sndGen)return;
          if(typeof caches==='undefined'||typeof location==='undefined'||location.protocol!=='https:'){
            relancer();return;
          }
          let repris=false;
          const uneFois=b=>{if(!repris){repris=true;relancer(b);}};
          setTimeout(uneFois,250);
          try{
            caches.match(url).then(r=>r&&r.status===200?r.blob():null).then(uneFois,()=>uneFois());
          }catch(_){uneFois();}
        },80);
      };
      lecteur.addEventListener('playing',demarre,{once:true});
      lecteur.onended=()=>{if(actif()){cloturer();termine(true);}};
      lecteur.onerror=echec;
      try{const p=lecteur.play();if(p&&p.catch)p.catch(echec);}catch(err){echec(err);}
      // Une demande Range peut rester ouverte, sans playing ni error.
      // Garder le téléchargement tant qu'on n'a pas la copie locale complète.
      setTimeout(async()=>{
        if(!actif()||parti||lecteur.currentTime>0||lecteur.readyState!==0)return;
        if(lecteur.paused)return echec();
        if(!modele||secours||typeof caches==='undefined'||!url.startsWith(DOSSIER))return;
        try{
          const r=await caches.match(url);
          if(r?.status!==200)return;
          const copie=await r.blob();
          if(!copie.size||!actif()||parti||lecteur.currentTime>0||lecteur.readyState!==0)return;
          const chemin=URL.createObjectURL(copie);
          setTimeout(()=>URL.revokeObjectURL(chemin),10000);
          cloturer();lecteur.pause();
          _curAudio=audioBeni(chemin);
          lancer(_curAudio,true);
        }catch{/* La lecture directe garde son délai habituel. */}
      },1400);
    };
    lancer(a,false);
    /* ⚠️ 6 s, pas plus : ce filet borne l'attente de CONTINUER, et asmFini appelle la
       porte sans objectifFilet() (journal : son.js · le filet de 6 s). */
    setTimeout(termine,6000);  // filet : le rappel finit toujours par venir (CONTINUER ne reste jamais gris)
  }catch(e){ setTimeout(termine,120); }
}

/* ── le vocabulaire : raccourcis d'une ligne vers la porte, sans logique — l'appel dit
   ce qu'il veut entendre, et les appelants existants n'ont pas eu à changer. */
function speak(t){ jouer(t); }
function sayLetterName(L,fin,el,relecture,confirmer){ jouer(L,{fin,el,relecture,confirmer}); }
function sayLetterSound(L,fin){ jouer('son:'+letterKey(L),{fin:fin}); }
function jouerMot(ar,fin,el,relecture){ jouer(ar,{fin:fin,el:el,relecture}); }
function spkAudio(t,el){ jouer(t,{el:el||document.getElementById('spkBig'),relecture:true}); }
function spkRejouer(L){ jouer(L,{el:document.getElementById('spkBig'),relecture:true}); }
/* jouerF : un nom de fichier en dur, donc hors table. Son 2e argument n'est plus lu. */
function jouerF(f,_inutile,fin,relecture){ jouerFichier(String(f).replace(/\.mp3$/,''),{fin:fin,relecture}); }
/* Les 3 haut-parleurs sonnent l'un après l'autre. La grille est en `direction:rtl`,
   donc l'option 0 est celle de DROITE : la séquence suit le sens de l'arabe. */
function spkSequence(st,k){
  if(!st.options)return;
  globalThis.AlaqChoix.enchainer({
    nombre:st.options.length, rang:k,
    actif:()=>QUEUE[qi]===st&&!answered&&picked===null,
    version:()=>_sndGen,piste:()=>_curAudio,
    lire:(i,fin)=>jouer(st.options[i].snd,{el:document.getElementById('sopt'+i),fin})
  });
}

/* ═══ 7. LE HAUT-PARLEUR DESSINÉ ═══ */
function spkSVG(cls){ return globalThis.AlaqEcoute.dessin(cls); }
function spkOn(el){
  if(!el)return;
  el.classList.add('on');
  var s=el.querySelector('.spk'); if(s)s.classList.add('on');
}
function spkOff(){
  /* ⚠️ Toute nouvelle sorte de bouton sonore doit rejoindre ce sélecteur, sinon son
     haut-parleur reste allumé (journal : son.js · spkOff et .wspk). */
  var l=document.querySelectorAll('.spk.on,.spkbtn.on,.opt.on,.wspk.on');
  for(var i=0;i<l.length;i++)l[i].classList.remove('on');
}

/* ═══ 8. LA MARQUE SONORE — ① la signature à chaque bonne réponse (sfx-bonne-reponse) ;
   ② un mot de félicitation toutes les COMBO_TOUS bonnes réponses d'affilée ; ③ la clôture
   de leçon (sfx-fin-lecon) (journal : son.js · la marque sonore). */
const _SFXB={};let _sfxCtx=null,_curSrc=null;
/* Les octets des sons de la marque et des gouttes du bilan, gardés EN MÉMOIRE dès l'ouverture de l'app (sans attendre un geste), et la même voix en
   adresse blob: pour le repli <audio> : la clôture d'une leçon ne dépend plus du réseau à l'instant où elle sonne. Le sw les garde
   au téléphone dès son installation (SFX de sw.js). (journal : son.js · le son de fin qui manque parfois, 11/12) */
// Les gouttes tombent après le geste. Préparer leur lecteur média dès le
// premier contact, comme pour le MP3 de réussite (iOS en mode silencieux).
const SFX_VOYAGE=['a1','a2','a3','reprendre','disque','collecte','clip'];
const SFX_NOMS=['bonne-reponse','erreur','fin-lecon',...SFX_VOYAGE];
function adresseSfx(n){
  return SFX_VOYAGE.includes(n)?DOSSIER+'voyage/'+n+'.wav':urlDuSon(SONS['sfx:'+n]||('sfx-'+n));
}
const _SFXRAW={}, _SFXURL={}, _SFXDEC={};
function pecherSfx(){ // une seule demande par son à la fois ; un échec (hors ligne) est repris au geste ou au retour du réseau suivant
  if(typeof fetch!=='function')return;
  SFX_NOMS.forEach(function(n){
    if(_SFXRAW[n]||_SFXRAW['_'+n])return;
    _SFXRAW['_'+n]=1;
    fetch(adresseSfx(n)).then(function(r){ if(!r.ok)throw new Error(String(r.status)); return r.arrayBuffer(); })
      .then(function(ab){
        _SFXRAW[n]=ab;
        try{ _SFXURL[n]=URL.createObjectURL(new Blob([ab],{type:SFX_VOYAGE.includes(n)?'audio/wav':'audio/mpeg'})); }catch(e){}
        const el=_SFXEL[n];   // lecteur déjà béni sur l'adresse du fichier : il passe aux octets en mémoire (aucun réseau)
        if(el&&_SFXURL[n]&&el!==_sfxEnCours){ try{ el.src=_SFXURL[n]; el.load(); }catch(e){} }
        decoderSfx(n);
      })
      .catch(function(){ delete _SFXRAW['_'+n]; });
  });
}
function decoderSfx(n){ // ⚠️ decodeAudioData DÉTACHE le tampon qu'on lui donne : on lui passe une copie, l'original sert au blob
  if(_SFXB[n]||_SFXDEC[n]||!_sfxCtx||!(_SFXRAW[n] instanceof ArrayBuffer))return;
  _SFXDEC[n]=1;
  try{
    /* ⚠️ decodeAudioData rend AUSSI une promesse : on la rattrape, sinon une « EncodingError » non gérée à chaque échec */
    const p=_sfxCtx.decodeAudioData(_SFXRAW[n].slice(0),function(b){ _SFXB[n]=b; },function(){ delete _SFXDEC[n]; });
    if(p&&p.catch)p.catch(function(){ delete _SFXDEC[n]; });
  }catch(e){ delete _SFXDEC[n]; }
}
/* Les tons générés (okBeep, errorBeep, chime, le repli de toc) : leurs oscillateurs sont suivis pour pouvoir être coupés au passage à
   l'écran suivant — stopAudio({ecran:true}) seulement, jamais par un son ordinaire. */
const _TONS=new Set();
function _ton(o){ _TONS.add(o); o.onended=function(){ _TONS.delete(o); }; return o; }
function _coupeTons(){ _TONS.forEach(function(o){ try{ o.stop(); }catch(e){} }); _TONS.clear(); }
/* iOS : le moteur WebAudio se tait quand le téléphone est en mode silencieux, alors que les voix (<audio>) sonnent ; la marque
   sonore n'était donc entendue que si une voix venait de jouer. « playback » la range avec les voix (Safari 16.4+). */
function sessionAudio(){
  try{
    const session=navigator.audioSession;
    // Un geste pendant la récitation ne doit pas refermer l’entrée du micro.
    if(session&&session.type!=='playback'&&session.type!=='play-and-record')session.type='playback';
  }catch(e){}
}
/* ⛔ LA MARQUE SONORE PASSE PAR UN LECTEUR <audio>, comme les voix (Myriam, 14/12 : muette en silencieux, et la fin de leçon parfois
   muette sonnerie allumée). Sur iPhone, le moteur Web Audio obéit à l'interrupteur silencieux (la session « playback » ne l'en a pas
   sorti sur son téléphone), et après une longue leçon il peut se dire « running » sans plus rien faire sortir : le repli ne partait
   jamais, puisqu'il n'attendait qu'un moteur qui AVOUE dormir. Un lecteur <audio> béni au premier geste joue en lecture média : il
   ignore l'interrupteur et ne s'endort pas. Un lecteur PAR son, hors du pool des voix : la marque se superpose au mot sans le couper.
   Le tampon Web Audio n'est plus qu'un repli (lecteur pas encore béni, ou refusé). (journal : son.js · la marque sonore en silencieux, 14/12) */
const _SFXEL={}, _SFXBEN={}; let _sfxEnCours=null, _tourEffet=0;
// Interrompre les effets et invalider les replis sans arrêter la voix du mot.
function couperEffets(){
  ++_tourEffet;
  try{if(_sfxEnCours){_sfxEnCours.pause();_sfxEnCours=null;}}catch(e){}
  try{if(_curSrc){_curSrc.stop();_curSrc=null;}}catch(e){}
}
function benirSfx(noms=SFX_NOMS){ // dans un geste : chaque lecteur joue un silence (la bénédiction d'iOS tient à l'élément), puis prend son son
  noms.forEach(function(n){
    if(_SFXEL[n]||_SFXBEN[n])return;
    _SFXBEN[n]=1;
    try{
      const a=new Audio(_SIL);
      const pret=function(){
        try{a.pause();}catch(e){}
        a.src=_SFXURL[n]||adresseSfx(n); a.preload='auto'; try{a.load();}catch(e){}
        _SFXEL[n]=a; delete _SFXBEN[n];
      };
      const p=a.play();
      if(p&&p.then)p.then(pret).catch(function(){ delete _SFXBEN[n]; });   // refusé : réessayé au geste suivant
      else pret();
    }catch(e){ delete _SFXBEN[n]; }
  });
}
/* La traîne des tickets garde ce qui ne s'est PAS passé comme prévu (jamais chaque son : elle n'a que 30 places), et chaque clôture. */
function noteSon(n,quoi){
  try{
    if(typeof tikNote!=='function')return;
    tikNote('son '+n+' · '+quoi+' · moteur '+(_sfxCtx?_sfxCtx.state:'—')+' · session '+((navigator.audioSession&&navigator.audioSession.type)||'—'));
  }catch(e){}
}
function sfxParElement(n){ // true si le lecteur de ce son l'a pris ; un refus (jamais une coupure voulue) repasse par le moteur
  const a=_SFXEL[n]; if(!a)return false;
  try{
    if(_sfxEnCours&&_sfxEnCours!==a){ try{_sfxEnCours.pause();}catch(e){} }
    try{ a.pause(); a.currentTime=0; }catch(e){}
    _sfxEnCours=a;
    const gen=_sndGen, tour=_tourEffet, p=a.play();
    if(p&&p.catch)p.catch(function(err){
      if(err&&err.name==='AbortError')return;   // stopAudio l'a coupé : voulu
      noteSon(n,'lecteur refusé '+((err&&err.name)||'?'));
      if(_sfxEnCours===a)_sfxEnCours=null;
      if(gen===_sndGen&&tour===_tourEffet&&SND)sfxParMoteur(n);
    });
    if(n==='fin-lecon')noteSon(n,'lecteur');
    return true;
  }catch(e){ return false; }
}
function chargerSfx(e){ // réveille le moteur à chaque geste, décode les sons courts une seule fois
  try{
    // Un puzzle peut s’emboîter avant le relâchement du doigt. Amorcer
    // le lecteur média du clip dès la prise, puis réessayer au relâchement
    // si iOS a refusé. Ne pas lancer dix silences en concurrence avec la
    // première écoute d'une pièce ou d'un choix sonore dans un disque neuf.
    const puzzle=e?.target?.closest?.('[data-puzzle="deux"]');
    if(e?.type==='pointerdown'&&!puzzle)return;
    const choix=e?.target?.closest?.('[data-qcm-carte="audio"]');
    sessionAudio();
    benirSfx(puzzle?['clip','bonne-reponse']:choix?['bonne-reponse','erreur']:SFX_NOMS);
    _sfxCtx=_sfxCtx||new (window.AudioContext||window.webkitAudioContext)();
    if(_sfxCtx.state!=='running')_sfxCtx.resume()?.catch?.(()=>{}); // iOS : couvre aussi l'état « interrupted »
    /* ⚠️ Chaque sfx de playSfx doit être décodé ici : sinon il prend le repli <audio>,
       qui appelle stopAudio() et coupe le son en cours (journal : son.js · fin-lecon). */
    pecherSfx();
    SFX_NOMS.forEach(decoderSfx);
  }catch(e){}
}
try{
  ['pointerdown','touchend','pointerup','mousedown','click','keydown'].forEach(ev=>document.addEventListener(ev,chargerSfx,true));
  window.addEventListener('online',pecherSfx);
}catch(e){}
/* ⚠️ iOS : un AudioContext « interrupted » (appel, Siri, verrouillage) ne repart jamais
   seul. D'où state!=='running' partout, et le réveil de TOUS les contextes au retour au
   premier plan — ils doivent donc vivre dans ce fichier classique, _tocCtx compris
   (journal : son.js · le son du bouton CONTINUER disparaît). */
function reveilAudio(){
  [window._ac,_sfxCtx,_tocCtx,chime._ac].forEach(function(c){
    try{ if(c&&c.state!=='running')c.resume(); }catch(e){}
  });
}
try{ document.addEventListener('visibilitychange',function(){ if(!document.hidden){ reveilAudio(); pecherSfx(); } }); }catch(e){}
/* iOS suspend un contexte audio resté sans geste : chaque toucher le réveille, pour que la clôture d'une leçon ou d'une révision soit toujours sonore (journal : son.js · le son de fin qui manque parfois, 03/11) */
try{ document.addEventListener('pointerdown',reveilAudio,{capture:true,passive:true}); }catch(e){}
// Le niveau de la boucle est réglé dans le WAV, y compris pour le lecteur
// de secours des téléphones où HTMLMediaElement.volume est en lecture seule.
let ambianceDisque=null, finAmbiance=null, tamponAmbianceDisque=null;
function fermerAmbianceDisque(mode){
  const a=ambianceDisque || finAmbiance;
  ambianceDisque=null; // invalide aussi un décodage encore en attente
  if(!a)return;
  const duree=mode==='silence' ? 0 : mode==='autre' ? .035 : mode==='lecon' ? .16 : .40;
  if(a.audio){
    const audio=a.audio;
    if(finAmbiance===a && duree===.40)return;
    cancelAnimationFrame(a.raf);
    const fin=()=>{audio.pause(); if(finAmbiance===a)finAmbiance=null};
    if(duree<=.035 || audio.paused){fin();return}
    const debut=performance.now(),v=audio.volume;
    finAmbiance=a;
    function descendre(){
      const p=Math.min(1,(performance.now()-debut)/(duree*1000));
      try{audio.volume=v*(1-p)*(1-p)}catch(_){fin();return}
      if(p>=1)fin();else a.raf=requestAnimationFrame(descendre);
    }
    descendre();
  }else if(a.source){
    const t=a.source.context.currentTime, g=a.gain.gain;
    // Un scroll déclenche parfois plusieurs fermetures. Ne jamais rallonger la queue.
    if(a.fin!==undefined && a.fin<=t+duree)return a.fin;
    a.fin=t+duree;
    const v=g.value;
    g.cancelScheduledValues(t);
    g.setValueAtTime(duree ? v : 0,t);
    // Même courbe douce que sur le lecteur de secours. Partir du niveau
    // instantané évite toute remontée si la bulle est refermée pendant l'attaque.
    if(duree)for(let i=1;i<=8;i++){
      const p=i/8;
      g.linearRampToValueAtTime(v*(1-p)*(1-p),t+p*duree);
    }
    a.source.stop(a.fin);
    finAmbiance=a;
    return a.fin;
  }
}
async function ouvrirAmbianceDisque(bulle){
  const reprise=fermerAmbianceDisque('autre');
  if(!SND||document.hidden||!bulle?.isConnected)return;
  const a=ambianceDisque={};
  const url=DOSSIER+'voyage/labayka-archive-v2.wav';
  const actif=()=>a===ambianceDisque && SND && !document.hidden && bulle.isConnected;
  try{
    const c=_sfxCtx;
    if(!c||c.state==='closed')throw new Error('AudioContext');
    const pret=c.state==='running'?null:c.resume();
    if(!tamponAmbianceDisque)tamponAmbianceDisque=fetch(url).then(r=>{
      if(!r.ok)throw Error('Labayka Allah');
      return r.arrayBuffer();
    }).then(b=>c.decodeAudioData(b)).catch(err=>{tamponAmbianceDisque=null;throw err});
    const [son]=await Promise.all([tamponAmbianceDisque,pret]);
    if(!actif())return;
    const source=c.createBufferSource(), gain=c.createGain(), t=Math.max(c.currentTime,reprise||0);
    source.buffer=son;
    source.loop=true;
    source.connect(gain);gain.connect(c.destination);
    source.onended=()=>{
      source.disconnect();gain.disconnect();
      if(finAmbiance===a)finAmbiance=null;
    };
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(1,t+.09);
    source.start(t);
    a.source=source;a.gain=gain;
  }catch(e){
    if(!actif())return;
    try{
      const audio=a.audio=new Audio(url);
      audio.loop=true;
      await audio.play();
      if(!actif()&&finAmbiance!==a)audio.pause();
    }catch(_){if(a===ambianceDisque)fermerAmbianceDisque('silence')}
  }
}
try{
  window.addEventListener('pagehide',()=>fermerAmbianceDisque('silence'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)fermerAmbianceDisque('silence')});
}catch(_){}

function playSfx(name){ // récompense/erreur/clôture : son lecteur <audio> à lui, sinon le tampon WebAudio, sinon le pool, sinon SILENCE
  if(typeof window!=='undefined'&&window.voyageSon){
    if(name==='fin-lecon'){
      if(window.voyageBilan?.())return;
      // Le test d'unité ouvre son écran juste APRÈS cet appel.
      const ecran=_ecranGen;
      queueMicrotask(()=>{if(ecran===_ecranGen&&!window.voyageBilan?.())jouerEffetDirect('fin-lecon')});
      return;
    }
  }
  jouerEffetDirect(name);
}
// Le bilan peut rejouer la clôture sans se redéclencher lui-même.
function jouerEffetDirect(name){
  if(!SND)return; // « Effets sonores » coupe la récompense À L'INSTANT (Myriam 10/08)
  try{
    couperEffets();
    if(sfxParElement(name))return;
    sfxParMoteur(name);
  }catch(e){}
}
function sfxParMoteur(name){ // l'ancien chemin, devenu repli : tampon WebAudio si décodé, sinon <audio> béni du pool
  try{
    if(name==='fin-lecon')noteSon(name,'moteur');
    const b=_SFXB[name];
    if(b&&_sfxCtx){
      /* ⚠️ Pas de stopAudio() ici : le sfx se superpose et le mot finit de sonner
         (journal : son.js · le sfx se superpose au mot). */
      try{ if(_curSrc){ _curSrc.stop(); _curSrc=null; } }catch(_){}
      const tampon=function(){ const s=_sfxCtx.createBufferSource();s.buffer=b;s.connect(_sfxCtx.destination);_curSrc=s;s.start(); };
      if(_sfxCtx.state==='running'){ tampon(); return; }
      /* iOS : un moteur endormi (« suspended », « interrupted ») ne repart pas toujours sans geste, et la clôture d'une leçon arrive
         souvent sans geste. On le réveille ; s'il n'a pas repris en 300 ms, le même son passe par un lecteur <audio> béni. */
      let pris=false; const gen=_sndGen,tour=_tourEffet;
      const valable=()=>gen===_sndGen&&tour===_tourEffet&&SND;
      const p=_sfxCtx.resume();
      if(p&&p.then)p.then(function(){ if(!pris&&valable()&&_sfxCtx.state==='running'){ pris=true; tampon(); } }).catch(function(){});
      setTimeout(function(){ if(pris)return; pris=true; if(valable())sfxParLecteur(name); },300);
      return;
    }
    pecherSfx();   // pas encore en mémoire : redemandé pour la prochaine fois
    sfxParLecteur(name);
  }catch(e){}
}
/* Le repli <audio> : l'adresse blob: des octets gardés en mémoire (aucun réseau), sinon le fichier (cache du sw d'abord). */
function sfxParLecteur(name){
  stopAudio(); // repli <audio> seulement : il écrase _curAudio, l'ancien contrat reste
  const a=audioBeni(_SFXURL[name]||adresseSfx(name)); _curAudio=a;
  const p=a.play(); if(p&&p.catch)p.catch(function(){});
}
const COMBO_TOUS=3;
const COMBO_POOL=['moumtaz','sahih','rai','allahumma-barik'];
let comboSerie=0, comboDernier='';
function comboReset(){ comboSerie=0; }
function comboBonneReponse(){
  playSfx('bonne-reponse');                       // la signature, toujours
  if(typeof window!=='undefined'&&window.voyageSon)return; // Diya encourage par son expression.
  if(++comboSerie<COMBO_TOUS)return;
  comboSerie=0;
  // jamais deux fois le même d'affilée : c'est la variété qui empêche la lassitude
  const dispo=COMBO_POOL.filter(m=>m!==comboDernier);
  comboDernier=dispo[Math.floor(Math.random()*dispo.length)];
  const gen=_sndGen, nom=SONS['felicit:'+comboDernier];
  // 350 ms : la signature (les quartes de Myriam, 287 ms) finit, on enchaîne sans trou.
  // Le jeton _sndGen est revérifié : changer d'écran entre-temps annule la félicitation.
  setTimeout(function(){
    if(gen!==_sndGen||!nom)return;
    try{ const a=audioBeni(urlDuSon(nom)); _curAudio=a; const p=a.play(); if(p&&p.catch)p.catch(function(){}); }catch(e){}
  },350);
}
function okBeep(kind){ // sons de réussite (WebAudio, aucun fichier nécessaire)
  if(!SND)return;
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx)return;
    const ac=window._ac||(window._ac=new Ctx());
    if(ac.state!=='running')ac.resume(); // iOS : couvre aussi l'état « interrupted »
    const t=ac.currentTime;
    const notes=kind==='final'?[[523,0],[659,.09],[784,.18]]:kind==='dot'?[[880,0]]:[[587,0],[880,.08]];
    notes.forEach(n=>{
      const o=_ton(ac.createOscillator()),g=ac.createGain();
      o.type='sine';o.frequency.setValueAtTime(n[0],t+n[1]);
      g.gain.setValueAtTime(0.0001,t+n[1]);
      g.gain.exponentialRampToValueAtTime(0.13,t+n[1]+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t+n[1]+0.22);
      o.connect(g);g.connect(ac.destination);o.start(t+n[1]);o.stop(t+n[1]+0.24);
    });
  }catch(e){}
}
function errorBeep(){
  if(typeof window!=='undefined'&&window.voyageSon)return playSfx('erreur');

  if(!SND)return;
  try{
    const Ctx=window.AudioContext||window.webkitAudioContext; if(!Ctx)return;
    const ac=window._ac||(window._ac=new Ctx());
    if(ac.state!=='running')ac.resume(); // iOS : couvre aussi l'état « interrupted »
    const t=ac.currentTime, o=_ton(ac.createOscillator()), g=ac.createGain();
    o.type='square'; o.frequency.setValueAtTime(200,t);
    o.frequency.exponentialRampToValueAtTime(110,t+0.18);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(0.13,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,t+0.24);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t+0.26);
  }catch(e){}
}
let _tocCtx=null;
function toc(){
  if(typeof window!=='undefined'&&window.voyageSon)return playSfx('erreur');
   // l'erreur : deux frappes du timbre Bayātī, +1,5 puis −1,5 (choix Myriam 07/08) ; l'oscillateur reste en secours
  if(!SND)return; // même règle que playSfx : le repli oscillateur doit se taire aussi
  if(_SFXEL['erreur']||_SFXB['erreur']){ playSfx('erreur'); return; }
  try{
    _tocCtx=_tocCtx||new (window.AudioContext||window.webkitAudioContext)();
    if(_tocCtx.state!=='running')_tocCtx.resume(); // iOS : couvre aussi l'état « interrupted »
    const o=_ton(_tocCtx.createOscillator()),g=_tocCtx.createGain();
    o.frequency.setValueAtTime(170,_tocCtx.currentTime);
    o.frequency.exponentialRampToValueAtTime(110,_tocCtx.currentTime+.12);
    g.gain.setValueAtTime(.22,_tocCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(.001,_tocCtx.currentTime+.16);
    o.connect(g);g.connect(_tocCtx.destination);o.start();o.stop(_tocCtx.currentTime+.17);
  }catch(e){}
}
function chime(){ // petit carillon doux (arpège A5·D6·G6) — Web Audio, sans fichier
  if(!SND)return;   // comme tous les générateurs
  try{
    var AC=window.AudioContext||window.webkitAudioContext; if(!AC)return;
    var ac=chime._ac||(chime._ac=new AC()); if(ac.state!=='running')ac.resume(); // iOS : couvre aussi l'état « interrupted »
    var t=ac.currentTime;
    [[880,0],[1174.66,0.09],[1567.98,0.18]].forEach(function(p){
      var o=_ton(ac.createOscillator()), g=ac.createGain();
      o.type='sine'; o.frequency.value=p[0]; var s=t+p[1];
      g.gain.setValueAtTime(0.0001,s);
      g.gain.exponentialRampToValueAtTime(0.16,s+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,s+0.55);
      o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s+0.6);
    });
  }catch(e){}
}

/* ── le son de chaque mot des unités 1 à 7, depuis le package (champ snd).
   ⚠️ Versé ICI, pas dans le grand script : son.js se charge avant revision.js, dont le
   cache des Noms d'Allah doit écrire APRÈS et gagner (outils/verifier-revision.mjs ⑤).
   ⚠️ Et il gagne sur SONS_ECRITS : pour الرَّحْمَٰنُ et الرَّحِيمُ, le package pointe la prise
   des Noms d'Allah (journal : son.js · les mots des unités 1 à 7 versés ici). */
UNITS.forEach(function(U){ (U.words||[]).forEach(function(w){
  if (w && w.w && w.snd) inscrireLeSon(w.w, w.snd);
}); });
/* la marque sonore en mémoire dès l'ouverture de l'app, sans attendre un geste (la table est complète ici) ; la session « playback »
   posée avant tout son (elle couvre les tons générés : okBeep, chime, toc) */
try{ pecherSfx(); }catch(e){}
try{ sessionAudio(); }catch(e){}
