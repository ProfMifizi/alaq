/* comptes.js — les comptes et l'entrée dans l'app.
   · le compte (Supabase, code par e-mail) : cloudCardHTML, cloudMailInput / cloudCodeInput,
     cloudSendCode (la sonde « compte existant ? », mémorisée dans window._cloudProbe),
     cloudApplyVerdict, cloudVerify, cloudLogout ;
   · la suppression du compte : supprCompteOuvrir, supprCompteFermer, supprCompteMot, supprCompteSaisie, supprimerCompte,
     et l'arrivée par le lien de la politique de confidentialité (#supprimer-compte) : arriveeSuppression, versLaSuppression ;
   · le verrou de déconnexion : VERROU_CONNEXION, verrouConnexion, verrouLibere, obLoginOpen / obLoginClose / obInscrire, obPasMoi ;
     et la connexion laissée en plan (« J'ai déjà un compte » sans se connecter : le repère d'appareil alaq_cnx rouvre la page de connexion) ;
   · l'onboarding : onbStart, onbShow, onbNext, onbBack, onbExistingAccount, onbLaunchLesson, onbOuvrirLecon, la
     délégation des clics sur #onb .ob-opt, onbPrenomInput, et l'écran « Sauvegarde ta progression » :
     obAccTitle, showObAccount, obAccountClose, obLaterWarn, obLaterCancel, obLaterConfirm ;
   · le prénom / la kunya : nomChoisiHTML, openPrenom, closePrenom, savePrenom ;
   · l'effacement : resetProgress, cancelReset, doReset, et l'appui long de 2 s sur le logo (#brand).
   ⚠️ Le moteur de synchronisation (SB, CLOUD, cloudPull, cloudInit, SYNC…) vit dans progression.js.
   ⚠️ Une page ne parle qu'au nom d'un compte : quand un autre tient la session, cloudVerify se tait,
   cloudLogout et doReset rechargent sans rien toucher (voir « un compte par page », progression.js).
   ⚠️ L'état de l'onboarding (ONB, obAccountPending, pendingStreak) reste en let dans index.html :
   une seule instruction les déclare, et pendingStreak est l'état du joueur.
   ⚠️ escHTML, l'échappeur de toute l'app, reste lui aussi dans index.html.

   Script classique, jamais un module. Aucune ligne du premier rendu ne l'appelle : ses pannes
   seraient donc muettes.
   ① la fin du grand script lance onbStart et obLoginOpen (comptes.js) par setTimeout : un module
      différé entre en course avec ces minuteries (mesuré : l'onboarding ne s'ouvrait plus) ;
   ② seize gestes en ligne du HTML statique l'appellent ;
   ③ le Profil appelle nomChoisiHTML dès qu'on le touche ;
   ④ progression.js appelle verrouConnexion / verrouLibere sous try/catch : le verrou céderait en silence.
   ⚠️ Un script classique absent donne les mêmes pannes muettes : les gardes mesurent donc les
   effets positifs (onboarding ouvert, #connexion ouvert, verrou posé).
   ⛔ Ni defer, ni type="module", ni import, ni export.
   Sa place, sous constance.js et juste avant le grand script, est la seule mesurée identique à la
   page d'avant ; ailleurs, une garde refuse la balise.

   AU CHARGEMENT : deux instructions agissent, et ne lisent que le DOM — la délégation des clics
   posée sur document et l'appui long posé sur #brand. ⛔ Rien d'un autre script.
   À L'APPEL seulement — et cette liste EST le contrat, gardée par le banc :
   S, DEF, dkey, save, SB, CLOUD, SYNC, _syncT, _sessionLue, cloudPull, _avecGarde, _rpcDe, _sessionMienne (progression.js)
   · maybeGhufranPrompt (constance.js) · compterEtape, compterCode (signalements.js) · renderHome
   (ui/accueil.js) · showTab (ui/navigation.js) · renderProg (ui/parametres.js)
   · rappelAvantDeconnexion, rappelRendre (rappels.js) · startDisque (src/player, module) · toast, returnFromPlayer, lecteurPret,
   currentLesson, escHTML, ONB, obAccountPending, _pageLue (index.html, coque.js).
   ⚠️ Entre ce fichier et le grand script, le navigateur rend la main une fois : ces fonctions
   existent, les let d'index.html pas encore. Sans conséquence tant que les calques #onb, #obLogin,
   #obAccount et #confirmReset restent masqués jusque-là (le menu du bas, visible, peut lever
   pendant ce tour sans rien sauvegarder).
   ET DANS L'AUTRE SENS, qui appelle comptes.js : progression.js (verrouConnexion,
   verrouLibere), constance.js et src/player (showObAccount), ui/parametres.js
   (nomChoisiHTML, cloudCardHTML, et openPrenom / cloudLogout dans le HTML
   qu'il produit), la fin du grand script d'index.html (onbStart,
   obLoginOpen, arriveeSuppression), et les seize gestes du HTML statique.

   ⚠️ Le mode vitrine (vitrine.js, l'app dans le téléphone de www.alaq.fr) : onbLaunchLesson, onbExistingAccount
   et cloudVerify y rendent la main à window.__alaqVitrine — ni leçon, ni compte, ni nuage dans le cadre.

   Gardes : outils/verifier-comptes.mjs, previews/_verif_comptes.html (source, dist, et la copie
   sans ce fichier), garderLesComptes() (vite.config.mjs), CORE de sw.js ; doReset est aussi rejoué
   par outils/verifier-sync-nuage.mjs. (journal : comptes.js · en-tête d'origine) */

function compterDiagnosticInscription(etape){
  try {
    var vue=document.getElementById('obAccount');
    if(vue && vue.classList.contains('on') && typeof compterEtape==='function') compterEtape(etape);
  } catch(_) {}
}

async function cloudSendCode(btn){
  const em=((document.getElementById('cloudEmail')||{}).value||'').trim();
  if(!SB){toast('Connexion indisponible hors ligne');return;}
  if(!/^\S+@\S+\.\S+$/.test(em)){toast('E-mail invalide');return;}
  if(btn)btn.disabled=true;
  try{
    // Sonde : shouldCreateUser:false n'envoie un code que si le compte existe ; sinon on rappelle sans l'option.
    // Verdict mémorisé par adresse : « Renvoyer un code » ne refait qu'un appel (limite de débit Supabase, 60 s).
    let known;
    if(window._cloudProbe && window._cloudProbe.em===em){
      known=window._cloudProbe.known;
      const r=await SB.auth.signInWithOtp(known?{email:em,options:{shouldCreateUser:false}}:{email:em});
      if(r&&r.error)throw r.error;
    }else{
      const probe=await SB.auth.signInWithOtp({email:em,options:{shouldCreateUser:false}});
      const pe=probe&&probe.error; known=!pe;
      if(!known){
        /* la page de connexion (pas de case de consentement) ne crée JAMAIS un compte en silence : un e-mail inconnu mène au parcours d'inscription, l'adresse gardée
           pour l'écran d'inscription (Myriam, 25/11). */
        var lg=document.getElementById('obLogin');
        if(!document.getElementById('cloudRgpd')&&lg&&lg.classList.contains('on')){
          /* « Signups not allowed for otp » (422) = aucun compte pour cette adresse ; toute autre erreur (réseau, limite de débit) n'est PAS un compte inconnu : on la remonte */
          if(!(pe&&(pe.status===422||/signups? not allowed|otp_disabled/i.test(String(pe.message||'')+String(pe.code||'')))))throw pe;
          window._cnxEmail=em; if(btn)btn.disabled=false; obInscrire(); return; }
        const r=await SB.auth.signInWithOtp({email:em}); if(r&&r.error)throw r.error; }
      window._cloudProbe={em:em,known:known};
    }
    window._cloudEmail=em;
    const z=document.getElementById('cloudStep2'); if(z)z.style.display='block';
    cloudApplyVerdict(known,em);
    if(typeof compterCode==='function')compterCode(known);
    const ci=document.getElementById('cloudCode'); if(ci)setTimeout(function(){
      try{
        if(ci.closest('#obAccount.on'))ci.focus({preventScroll:true});
        else ci.focus();
      }catch(_){}
    },120);
    toast(known?'Tu as déjà un compte — connecte-toi':'Code envoyé — regarde tes e-mails');
  }catch(e){ compterDiagnosticInscription('diag_envoi_erreur'); toast('Envoi impossible — réessaie dans une minute'); }
  if(btn)btn.disabled=false;
}
/* Le verdict de la sonde s'affiche, pas dans un toast de 2 s : compte existant + écran d'inscription ouvert,
   l'écran devient « Tu as déjà un compte » et il ne reste que l'e-mail et le code.
   Fonction séparée : outils/verifier-comptes.mjs la rejoue. */
function cloudApplyVerdict(known,em){
  var lgx=document.getElementById('obLogin'); if(lgx)lgx.classList.add('cx-code');   // le code est demandé : le film de la mascotte rapetisse (le champ du code s'ajoute, le clavier s'ouvre)
  const k=document.getElementById('cloudKnown'); if(k)k.style.display=known?'block':'none';
  const nw=document.getElementById('cloudNew'); if(nw)nw.style.display=known?'none':'block';
  const ec=document.getElementById('cloudMailEcho'); if(ec)ec.textContent=em||'';
  const vb=document.getElementById('cloudVerifyBtn');
  if(vb)vb.textContent=known?'Me reconnecter':'Valider mon e-mail';
  const oa=document.getElementById('obAccount');
  if(oa&&oa.classList.contains('on')){ // le code est parti : plus de « Plus tard », une sortie discrète en cas de souci
    const lb=document.getElementById('obLaterBtn'); if(lb)lb.style.display='none';
    const sc=document.getElementById('obSecours'); if(sc)sc.style.display='';
  }
  if(known&&oa&&oa.classList.contains('on')){
    const t=document.getElementById('obAccountTitle'); if(t)t.textContent='Tu as déjà un compte';
    const qd=document.getElementById('obQuote'); if(qd)qd.style.display='none';
    oa.querySelectorAll('.rgpd-l').forEach(function(l){l.style.display='none';});
    if(k)k.style.display='none';   // le titre suffit, pas de panneau en plus
  }
}
async function cloudVerify(){
  const code=((document.getElementById('cloudCode')||{}).value||'').trim();
  if(!SB||!window._cloudEmail||code.length<6){toast('Saisis le code reçu par e-mail');return;}
  try{
    const r=await SB.auth.verifyOtp({email:window._cloudEmail, token:code, type:'email'});
    if(r&&r.error)throw r.error;
    /* mode vitrine (vitrine.js) : la session est ouverte, le compte se charge en plein écran — jamais dans le cadre */
    if(window.__alaqVitrine){ window.__alaqVitrine.connectee(); return; }
    if(typeof compterEtape==='function')compterEtape('compte');
    /* Un AUTRE compte que celui de la page : l'écouteur de cloudInit l'a condamnée, elle recharge.
       Ni accueil de l'ancien compte, ni save() sur son état. */
    try{ if(SYNC.redemarre())return; }catch(_){}
    CLOUD.user=r.data&&r.data.user;
    /* la session vient de CETTE page : seule cette origine autorise la revendication persistante (progression.js) */
    try{ if(typeof _sessionMienne==='function')_sessionMienne(); }catch(_){}
  }catch(e){ compterDiagnosticInscription('diag_validation_erreur'); toast('Code invalide ou expiré'); return; }
  /* « nouveautés » : cochée = oui ; laissée vide = non pour un compte NEUF seulement. Un compte connu se reconnecte avec la case
     masquée ou vide : la réponse déjà donnée reste (journal : comptes.js · la case des nouveautés à la reconnexion) */
  var _mk=null; try{var _me=document.getElementById('cloudMkt'), _connu=!!(window._cloudProbe&&window._cloudProbe.known); if(_me&&(_me.checked||!_connu))_mk=_me.checked?1:0;}catch(_){}
  toast('Connectée, ماشاء الله');
  try{ await cloudPull(); }catch(_){}          // une erreur ici ne doit PAS faire croire que le code est faux
  if(_mk!==null){ S.mktOk=_mk; S.mktTs=Date.now(); save(); }  // consentement newsletter, HORODATÉ (preuve RGPD)
  try{ renderProg(); }catch(_){}
  verrouLibere();                                 // 17/08 : la connexion lève le verrou
  const lg=document.getElementById('obLogin');    // « J'ai déjà un compte » : on rejoint l'accueil
  if(lg&&lg.classList.contains('on')){ lg.classList.remove('on'); var lc=document.getElementById('obLoginCard'); if(lc)lc.innerHTML='';
    try{showTab('home');}catch(_){} try{maybeGhufranPrompt();}catch(_){} return; }
  const ov=document.getElementById('obAccount');  // dans l'onboarding : fermer l'écran compte et rejoindre l'accueil
  if(ov&&ov.classList.contains('on')){
    const saisie=document.activeElement;
    if(saisie&&saisie.id==='cloudCode')saisie.blur();
    ov.classList.remove('on');
    var c=document.getElementById('obAccountCard'); if(c)c.innerHTML='';
    // Une fois le compte créé, montrer le disque 2. La pièce, le badge et le tuto restent dus.
    const accueil=document.getElementById('home'), joueur=document.getElementById('player');
    if(accueil&&joueur&&CLOUD.user&&S.tutNeuf&&S.done&&S.done[dkey(0,0)]&&!S.done[dkey(0,1)]
       && !(window._cloudProbe&&window._cloudProbe.known) && window.MutationObserver){
      accueil.setAttribute('data-retour-inscription','');
      // iOS peut rendre le décalage du clavier après le premier affichage.
      // Observer le défilement réel jusqu’au premier geste de l’élève.
      const gestes=['pointerdown','touchstart','wheel','keydown','focusin'];
      let trame=0;
      const recaler=()=>{
        trame=0;
        if(!accueil.hasAttribute('data-retour-inscription') || joueur.classList.contains('on'))return;
        if(window.scrollY>0)window.scrollTo({top:0,behavior:'instant'});
      };
      const verifier=()=>{
        if(!trame)trame=window.requestAnimationFrame(recaler);
      };
      const fin=()=>{
        if(trame)window.cancelAnimationFrame(trame);
        window.removeEventListener('scroll',verifier);
        window.removeEventListener('resize',verifier);
        gestes.forEach(g=>window.removeEventListener(g,fin,true));
      };
      gestes.forEach(g=>window.addEventListener(g,fin,{capture:true,passive:true}));
      window.addEventListener('scroll',verifier,{passive:true});
      window.addEventListener('resize',verifier);
      verifier();
      const reprise=new window.MutationObserver(function(){
        if(accueil.style.display!=='none'&&!joueur.classList.contains('on'))return;
        fin();
        reprise.disconnect();
        accueil.removeAttribute('data-retour-inscription');
      });
      reprise.observe(accueil,{attributes:true,attributeFilter:['style']});
      reprise.observe(joueur,{attributes:true,attributeFilter:['class']});
    }
    try{returnFromPlayer();}catch(_){ try{renderHome();}catch(_){}}
  }
}
async function cloudLogout(){
  /* ⛔ Pas la session d'un AUTRE compte déjà visible (onglet resté ouvert) : signOut ferme la session du STOCKAGE,
     celle de cet autre compte. On recharge au lieu de déconnecter. ⚠️ Revérifié juste avant
     signOut : un autre compte peut arriver PENDANT les attentes. (journal : comptes.js · la déconnexion revérifiée)
     ⚠️ « Déjà visible », pas « jamais » : signOut relit LUI-MÊME le stockage, sans verrou (l'option lock de
     supabase-js est dépréciée et nulle par défaut en 2.116.0). Une session écrite par un autre onglet entre
     notre relecture et la sienne est fermée à sa place, sur cet appareil — quelques microtâches, et fermer cette course
     demande un changement de code (journal : comptes.js · la course qui reste).
     ⛔ Portée « cet appareil » (Myriam, 30/09) : sans option, signOut vaut scope 'global' en 2.116.0 et verrouillait
     les autres appareils de l'élève. (journal : comptes.js · la déconnexion de cet appareil seulement)
     ⛔ getSession SANS délai de garde : signOut attend tout ce qu'il attend ; à l'échéance, « inconnu » passait
     pour « même compte » et signOut partait sous le jeton de B. (journal : comptes.js · la session lente) */
  try{ if(SB&&CLOUD.user){ var _gs=await SB.auth.getSession();
    var _su=_gs&&_gs.data&&_gs.data.session&&_gs.data.session.user;
    if(_su&&_su.id!==CLOUD.user.id){ location.reload(); return; } } }catch(e){}
  // ⛔ La progression de ce compte ne doit jamais passer au compte suivant sur cet appareil :
  // on vide la mémoire locale puis on recharge l'app (tout repart par le démarrage normal).
  /* Avant le signOut (après, plus de jeton : tout partirait en 401), la file court une dernière fois :
     bornée à 1,5 s, et hors ligne la main est rendue tout de suite. ⚠️ Dette : le signOut lui-même n'a aucun délai de garde
     (journal : comptes.js · signOut sans délai). */
  try{ if(typeof SYNC!=='undefined'&&SYNC&&SYNC.avantDeconnexion)await SYNC.avantDeconnexion(); }catch(e){}
  /* Se déconnecter désabonne l'appareil (Myriam, 25/11) : la ligne du serveur part d'abord, tant que le jeton vit — et AVANT
     les deux gardes qui suivent, parce que signOut relit la session « sans attente entre les deux ». (journal : rappels.js · se déconnecter désabonne) */
  try{ if(typeof rappelAvantDeconnexion==='function')await rappelAvantDeconnexion(); }catch(e){}
  try{ if(SYNC.redemarre()){ location.reload(); return; } }catch(e){}
  /* signOut relit lui-même la session dans le stockage : on la relit juste avant, sans attente entre les deux */
  try{ if(typeof SYNC.ailleurs==='function'&&SYNC.ailleurs()){ location.reload(); return; } }catch(e){}
  try{ if(SB)await SB.auth.signOut({scope:'local'}); }catch(e){}
  /* Hors ligne, jeton expiré : signOut échoue SANS retirer la session (2.116.0). Vider l'appareil la laisserait revenir
     au retour du réseau, et la personne suivante jouerait chez ce compte : on le dit, on ne touche à rien. */
  try{ if(typeof SYNC.sessionPresente==='function'&&SYNC.sessionPresente()&&!SYNC.redemarre()){ toast('Connexion indisponible hors ligne'); return; } }catch(e){}
  /* La déconnexion est actée : le navigateur se désabonne (le marqueur est posé tout de suite, le reste court pendant la suite). */
  var _rendu=null; try{ if(typeof rappelRendre==='function')_rendu=rappelRendre(); }catch(e){}
  CLOUD.user=null;
  try{ clearTimeout(_syncT); }catch(e){}
  // appareil marqué « vierge » : au prochain login, le nuage fait foi. ⚠️ Sauf page condamnée PENDANT signOut : le disque est déjà celui du compte suivant.
  // ⚠️ typeof : devant un progression.js de la 3.18 (course d'activation du service worker), le disque est vidé comme en 3.18.
  // ⛔ Rien ne s'efface en silence (Myriam, 30/09) : ce que la file n'a pas encore livré passe aussi par l'unique mise de côté.
  try{ if(!(typeof SYNC.redemarre==='function'&&SYNC.redemarre())&&typeof SYNC.mettreDeCote==='function')SYNC.mettreDeCote(); }catch(e){}
  try{ if(!(typeof SYNC.redemarre==='function'&&SYNC.redemarre())){ localStorage.setItem('alaq2','{"_fresh":1}'); localStorage.setItem('alaq_cnx','1'); } }catch(e){}   // déconnectée : au prochain démarrage, la page de connexion (alaq_cnx), pas l'onboarding
  try{ if(_rendu)await Promise.race([_rendu,new Promise(function(r){ setTimeout(r,2500); })]); }catch(e){}
  location.reload();
}
/* SUPPRIMER SON COMPTE (Myriam, 29/11). Deux temps contre le toucher par erreur : la fenêtre, puis le mot SUPPRIMER à
   taper. Le serveur (src/supabase/supprimer-compte.sql) efface le compte et tout ce qui lui appartient, et refuse si un
   contrat signé doit être conservé. ⛔ La demande part sous le jeton VÉRIFIÉ puis ÉPINGLÉ (_rpcDe) : jamais le compte
   d'un autre onglet. Rien n'est touché sur l'appareil tant que le serveur n'a pas répondu « supprime ». */
function supprCompteOuvrir(){
  var m=document.getElementById('supprCompte'); if(!m)return;
  var i=document.getElementById('supprMot'); if(i)i.value='';
  supprCompteSaisie(); m.classList.add('on');
}
function supprCompteFermer(){ var m=document.getElementById('supprCompte'); if(m)m.classList.remove('on'); }
function supprCompteMot(){ var i=document.getElementById('supprMot'); return !!i&&String(i.value||'').trim().toUpperCase()==='SUPPRIMER'; }
function supprCompteSaisie(){ var b=document.getElementById('supprBtn'); if(b)b.disabled=!supprCompteMot(); }
async function supprimerCompte(){
  var b=document.getElementById('supprBtn');
  if(!supprCompteMot()||(b&&b.disabled))return;
  if(!SB||!CLOUD.user){ toast('Connexion indisponible hors ligne'); return; }
  try{ if(SYNC.redemarre()||SYNC.ailleurs()){ location.reload(); return; } }catch(e){}
  var uid=CLOUD.user.id, r=null;
  if(b)b.disabled=true;
  try{ clearTimeout(_syncT); }catch(e){}
  try{ r=await _rpcDe(uid,'supprimer_mon_compte',{},20000,'suppression du compte'); }catch(e){ r={error:e}; }
  var statut=r&&!r.error&&r.data&&r.data.statut;
  if(statut==='contrat'){ supprCompteFermer(); toast('Écris à alaq.app@gmail.com'); return; }
  if(statut!=='supprime'){ toast('Suppression impossible pour le moment'); supprCompteSaisie(); return; }
  var delai=function(ms){ return new Promise(function(ok){ setTimeout(ok,ms); }); };
  var rendu=null; try{ if(typeof rappelRendre==='function')rendu=rappelRendre(); }catch(e){}
  try{ SYNC.compteSupprime(uid); }catch(e){}
  CLOUD.user=null;   // ce compte n'existe plus
  try{ if(rendu)await Promise.race([rendu,delai(2500)]); }catch(e){}
  try{ await Promise.race([SB.auth.signOut({scope:'local'}),delai(3000)]); }catch(e){}
  try{ SYNC.oublierSession(); localStorage.removeItem('alaq_rappel'); }catch(e){}
  try{ ['alaq_oral_essai','alaq_oral_essai_avant','alaq_voix_accord'].forEach(function(k){ localStorage.removeItem(k); }); }catch(e){}   // l'oral (essai-oral/)
  location.reload();
}
/* #supprimer-compte : le lien de la politique de confidentialité (app et www.alaq.fr), lu par la fin de coque.js. Le Profil
   devant « Supprimer mon compte » si un compte est connecté, sinon la page de connexion. L'onglet Profil d'abord : l'accueil
   caché, ni la popup de révision ni le tuto ne passent par-dessus. Partie ailleurs entre-temps, elle n'est pas ramenée. */
function arriveeSuppression(){
  showTab('prog');
  var la=false; try{ la=SYNC.sessionPresente(); }catch(e){}
  var charge=document.readyState==='complete'; document.addEventListener('DOMContentLoaded',function(){ charge=true; });
  (function attendre(n){
    try{
      if(CLOUD.user){ versLaSuppression(0); return; }
      /* plus rien à attendre : pas de session gardée, session lue et refusée, pas de client, ou 8 s passées */
      if((!la&&charge)||_sessionLue||(charge&&!SB)||n>=160){ obLoginOpen(); return; }
    }catch(e){ return; }
    setTimeout(function(){ attendre(n+1); },50);
  })(0);
}
/* la couche des Mystères repeint le Profil en arrivant : on l'attend (6 s au plus) avant de défiler jusqu'au bouton */
function versLaSuppression(n){
  var v=document.getElementById('view-prog'); if(!v||v.style.display==='none')return;
  if(!window.LM&&n<60){ setTimeout(function(){ versLaSuppression(n+1); },100); return; }
  showTab('prog');
  var b=v.querySelector('.compte-suppr'); if(b)b.scrollIntoView({block:'center'});
}
function cloudCardHTML(mode){
  const inp='width:100%;background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px;color:var(--cream);font-family:var(--ui);font-size:16px';
  if(!SB)return '<p style="color:var(--muted);font-family:var(--ui);font-size:13px;margin:0">Connexion indisponible hors ligne — ta progression reste enregistrée sur cet appareil.</p>';
  if(CLOUD.user)return '<div class="acct" style="border:none;padding:4px 0"><span class="acct-dot"></span><span class="acct-mail">'+(CLOUD.user.email||'')+'</span>'+
    '<button class="acct-out" onclick="cloudLogout()">se déconnecter</button></div>'; // sobre : point de présence + e-mail, rien d'autre
  /* mode 'login' = « J'ai déjà un compte » : pas de case RGPD, le consentement date de l'inscription. */
  cloudArmerVeille();
  return '<input id="cloudEmail" type="email" aria-label="Ton adresse e-mail" autocomplete="email" inputmode="email" placeholder="Ton e-mail" oninput="cloudMailInput()" style="'+inp+'">'+
    (mode==='login'?'':
      '<label class="rgpd-l"><input type="checkbox" id="cloudRgpd" onchange="cloudMailInput()">'+
      '<span>J\'accepte l’utilisation de mon e-mail pour créer mon compte et sauvegarder mes progrès. '+
      '<a href="confidentialite.html" target="_blank" rel="noopener">Politique de confidentialité</a></span></label>'+
      '<label class="rgpd-l"><input type="checkbox" id="cloudMkt">'+
      '<span>Je souhaite recevoir les conseils et nouveautés d’ALAQ <i style="font-style:normal;opacity:.75">(facultatif)</i></span></label>')+
    '<button class="cbtn" id="cloudSendBtn" disabled style="margin-top:8px" onclick="cloudSendCode(this)">Recevoir mon code</button>'+
    '<div id="cloudStep2" style="display:none;margin-top:10px">'+
      '<div id="cloudKnown" class="known-box" style="display:none"><b>Tu as déjà un compte</b> — entre le code reçu.</div>'+
      '<p id="cloudNew" style="display:none;color:var(--muted);font-family:var(--ui);font-size:13px;margin:0 0 9px;line-height:1.45">Code envoyé à <b id="cloudMailEcho" style="color:var(--cream)"></b></p>'+
      '<input id="cloudCode" aria-label="Code reçu par e-mail" autocomplete="one-time-code" inputmode="numeric" maxlength="8" placeholder="Code reçu par e-mail" oninput="cloudCodeInput()" style="'+inp+';letter-spacing:.2em;text-align:center">'+
      '<button class="cbtn" id="cloudVerifyBtn" disabled style="margin-top:8px" onclick="cloudVerify()">Valider mon e-mail</button>'+
      '<button onclick="cloudSendCode(this)" style="margin-top:8px;background:none;border:none;color:var(--muted);font-family:var(--ui);font-size:13px;text-decoration:underline;cursor:pointer;width:100%">Renvoyer un code</button>'+
    '</div>';
}
/* Le bouton d'envoi reste GRIS tant que l'adresse n'est pas plausible ET que le
   consentement n'est pas donné : le refus doit se voir AVANT le clic, pas après. */
function cloudMailInput(){
  var e=document.getElementById('cloudEmail'), b=document.getElementById('cloudSendBtn');
  if(!b)return;
  var ck=document.getElementById('cloudRgpd');
  if(e && e.value) compterDiagnosticInscription('diag_saisie');
  if(ck && ck.checked) compterDiagnosticInscription('diag_consentement');
  var ok=/^\S+@\S+\.\S+$/.test(((e||{}).value||'').trim()) && (!ck||ck.checked);
  b.disabled=!ok;
}
function cloudCodeInput(){
  var c=document.getElementById('cloudCode'), b=document.getElementById('cloudVerifyBtn');
  if(b)b.disabled=(((c||{}).value||'').replace(/\D/g,'').length<6);
}
/* Le remplissage automatique d'iOS (l'e-mail proposé au-dessus du clavier, le code reçu par mail) peut poser la valeur SANS événement `input` :
   le bouton restait crème (éteint) devant un e-mail et une case valides, et le doigt n'arrivait jamais au serveur (iPhone d'un testeur, 22/12 :
   aucune requête /auth/v1/otp). Les deux boutons sont donc relus à chaque geste dans le formulaire, et toutes les 350 ms pendant 90 s après
   le dernier. Rien ne tourne tant que personne n'a touché au formulaire (les bancs en bac nu ne voient aucune minuterie). */
var _cloudVeille=0, _cloudFin=0, _cloudArme=0;
function cloudRelire(){ try{ cloudMailInput(); cloudCodeInput(); }catch(e){} }
function cloudVeiller(e){
  var t=e&&e.target; if(!t||!t.id||!/^cloud(Email|Rgpd|Mkt|Code)$/.test(t.id))return;
  cloudRelire(); _cloudFin=Date.now()+90000;
  if(_cloudVeille)return;
  _cloudVeille=setInterval(function(){
    cloudRelire();
    if(Date.now()>_cloudFin||!document.getElementById('cloudSendBtn')){ clearInterval(_cloudVeille); _cloudVeille=0; }
  },350);
}
function cloudArmerVeille(){   // posée à l'AFFICHAGE du formulaire, jamais au chargement (le banc compte les instructions qui agissent au chargement)
  if(_cloudArme)return; _cloudArme=1;
  ['focusin','input','change','keyup','focusout','animationstart'].forEach(function(n){ document.addEventListener(n,cloudVeiller,true); });
}

function onbStart(){ ONB={step:0,data:{}}; document.getElementById('onb').classList.add('on'); onbShow(); var v=document.getElementById('obVideo'); if(v){try{v.play();}catch(e){}}
  try{ document.documentElement.classList.remove('voile-entree'); }catch(e){} }
function onbShow(){
  var all=document.querySelectorAll('#onb [data-obs]');
  for(var i=0;i<all.length;i++)all[i].classList.toggle('on', +all[i].getAttribute('data-obs')===ONB.step);
  if(ONB.step===1){ var pi=document.getElementById('obPrenomOnb'); if(pi&&pi.value!==(S.prenom||''))pi.value=S.prenom||''; }
  var q=(ONB.step>=1&&ONB.step<=6);
  document.getElementById('onbTop').style.visibility=q?'visible':'hidden';
  if(q)document.getElementById('onbFill').style.width=Math.round(ONB.step/6*100)+'%';
  var b=document.querySelector('#onb .obs.on .ob-contenu'); if(b)b.scrollTop=0;
  // L'application entre directement dans la leçon. La vitrine intégrée
  // au site conserve son parcours qui transmet les réponses en plein écran.
  var panneau=document.getElementById('onb'), direct=ONB.step===0&&!window.__alaqVitrine;
  panneau.classList.toggle('ob-direct',direct);
  if(onbShow.texte){clearInterval(onbShow.texte);onbShow.texte=0;}
  var message=document.getElementById('obMessage');
  if(direct&&message){
    var texte=message.parentElement.getAttribute('aria-label'), k=0;
    var mouvement=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    message.textContent=texte;
    message.classList.remove('obv-curseur');
    if(mouvement&&!mouvement.matches){
      message.textContent='';
      message.classList.add('obv-curseur');
      onbShow.texte=setInterval(function(){
        message.textContent=texte.slice(0,++k);
        if(k>=texte.length||mouvement.matches||!panneau.classList.contains('on')){
          clearInterval(onbShow.texte);onbShow.texte=0;
          message.textContent=texte;message.classList.remove('obv-curseur');
        }
      },28);
    }
    var titre=document.getElementById('obSalut');
    if(titre&&titre.focus)titre.focus({preventScroll:true});
  }
}
function onbNext(){
  var need={2:'source',3:'intention',4:'niveau',6:'objectif'}[ONB.step]; // écrans-questions : réponse obligatoire
  if(need){ var v=ONB.data[need]; if(!v||(Array.isArray(v)&&!v.length)){ toast('Choisis une réponse'); return; } }
  var ae=document.activeElement; if(ae&&ae.id==='obPrenomOnb')ae.blur();   // CONTINUER touché clavier ouvert : le champ le garde jusqu'ici, on ferme maintenant
  if(ONB.step<7){ONB.step++;onbShow();}
}
function onbBack(){ if(ONB.step>0){ONB.step--;onbShow();} }
function onbExistingAccount(){ // élève existante sur un appareil neuf : le nuage fait foi (_fresh)
  if(window.__alaqVitrine){ window.__alaqVitrine.compte(); return; }   // mode vitrine (vitrine.js) : rien n'est marqué dans le cadre
  S.onboarded=1; S.tutHome=1; S._fresh=1; save();
  document.getElementById('onb').classList.remove('on');
  if(CLOUD.user){ cloudPull(); showTab('home'); toast('Bon retour'); return; } // session encore vivante : AUCUNE reconnexion à saisir
  /* « J'ai déjà un compte » dit, connexion pas finie : le repère d'APPAREIL (jamais dans S) fait rouvrir la page de connexion
     au prochain démarrage, au lieu de l'accueil d'un appareil sans compte. (journal : comptes.js · la connexion laissée en plan) */
  try{ localStorage.setItem('alaq_cnx','1'); }catch(e){}
  obLoginOpen();
}
/* Se reconnecter : un écran à part, e-mail puis code, rien d'autre (sur l'onglet Progrès, l'élève
   croyait devoir se réinscrire). */
/* Le verrou de déconnexion (décision de Myriam, 17/08) : une élève qui avait un compte et n'est plus
   connectée voit la page de connexion, pas l'accueil (journal : comptes.js · le verrou de déconnexion).
   ⚠️ Trois gardes, chacune évite d'enfermer quelqu'un à tort :
   ① sans client Supabase (CDN non chargé), on ne peut pas savoir → on n'enferme pas ;
   ② un appareil qui n'a jamais connu de compte reste libre de s'inscrire ;
   ③ une déconnexion volontaire vide le localStorage : l'appareil repart en inscription.
   Hors ligne l'app reste utilisable : c'est la session gardée par Supabase (persistSession) qui compte.
   ⛔ Une sortie, « Ce n'est pas moi » (Myriam, 30/09) : sans elle, un appareil partagé n'avait qu'une issue,
   le même compte. Le prénom au titre dit à un tiers que l'appareil est à quelqu'un d'autre. */
var VERROU_CONNEXION=false;
function verrouConnexion(){
  try{
    if(!SB)return;              // ① on ne peut pas savoir → on n'enferme pas
    if(CLOUD.user)return;       // connectée : rien à faire
    if(!S._uid&&!S._uidVu){                // ② appareil qui n'a jamais eu de compte (ni lu, ni REVENDIQUÉ) : inscription libre
      /* … sauf « J'ai déjà un compte » dit puis laissé en plan (alaq_cnx) : la page de connexion se rouvre. Ce n'est PAS le verrou :
         « Retour » reste permis. Jamais si une session dort dans le stockage, ni si la page est déjà ouverte (obLoginOpen refait la
         carte : un e-mail en cours de frappe serait perdu). */
      try{ if(localStorage.getItem('alaq_cnx')==='1'&&!(typeof SYNC.sessionPresente==='function'&&SYNC.sessionPresente())){
        var lg=document.getElementById('obLogin'); if(lg&&!lg.classList.contains('on'))obLoginOpen(); } }catch(e){}
      return;
    }
    /* ①bis une session dort encore dans le stockage, illisible (hors ligne, jeton expiré : getSession rend null) : on ne
       sait pas → on n'enferme pas. Le verrou viendra si le serveur la refuse au retour du réseau. */
    try{ if(typeof SYNC.sessionPresente==='function'&&SYNC.sessionPresente())return; }catch(e){}
    VERROU_CONNEXION=true;
    try{ document.getElementById('player').classList.remove('on'); }catch(e){}
    try{ document.getElementById('finish').classList.remove('on'); }catch(e){}
    var t=document.querySelector('#obLogin h2');
    /* textContent : un prénom n'est jamais du HTML. Un titre trop long se raccourcit, jamais coupé par le CSS (Myriam) :
       la limite de lettres écarte l'absurde, la MESURE tranche (des capitales, des W débordent avant 15 lettres). */
    var pn=String(S.prenom||'').trim();
    if(t)t.textContent=(pn&&pn.length<=24&&!/\S{16,}/.test(pn))?'Reconnecte-toi, '+pn:'Reconnecte-toi pour continuer';
    var b=document.getElementById('obLoginBack'); if(b)b.style.display='none';
    var so=document.getElementById('obLoginSous'); if(so)so.style.display='none';   // « Reconnecte-toi, … » n'a pas de sous-titre
    var pm=document.getElementById('obLoginPasMoi'); if(pm)pm.style.display='';
    obLoginOpen();
    titreQuiTient(t); try{ document.fonts.ready.then(function(){ titreQuiTient(t); }); }catch(e){}   // re-mesuré quand les polices sont là
  }catch(e){}
}
/* Le titre affiché sort-il de l'écran ? Mesuré contre #obLogin, pas contre le h2 : centré, le h2 s'élargit avec un mot
   trop long au lieu de le laisser dépasser (et le Range, parce que scrollWidth ne voit pas un débordement centré). */
function titreQuiTient(t){
  try{ if(!t||!VERROU_CONNEXION||t.textContent==='Reconnecte-toi pour continuer')return;
    var r=document.createRange(); r.selectNodeContents(t); var rs=r.getClientRects(), b=document.getElementById('obLogin').getBoundingClientRect();
    for(var i=0;i<rs.length;i++) if(rs[i].left<b.left-0.5||rs[i].right>b.right+0.5){ t.textContent='Reconnecte-toi pour continuer'; return; }
  }catch(e){}
}
function verrouLibere(){
  VERROU_CONNEXION=false;
  try{ localStorage.removeItem('alaq_cnx'); }catch(e){}   // une session existe : la connexion annoncée est faite
  var t=document.querySelector('#obLogin h2'); if(t)t.textContent='Ah enfin te voilà\u202f!'; var so=document.getElementById('obLoginSous'); if(so)so.style.display='';
  var b=document.getElementById('obLoginBack'); if(b)b.style.display='';
  var pm=document.getElementById('obLoginPasMoi'); if(pm)pm.style.display='none';
}
/* « Ce n'est pas moi » : l'appareil est rendu ; ce que le serveur n'a pas reste dans la file de ce compte (et dans l'unique
   mise de côté si la place est libre) jusqu'à son retour sur cet appareil (SYNC.pasMoi, progression.js). Seulement sous le verrou. */
function obPasMoi(){
  if(!VERROU_CONNEXION)return;
  /* L'appareil rendu ne garde aucun rappel au nom du compte parti : le marqueur est posé tout de suite (la page recharge), le
     désabonnement se termine au démarrage suivant. Rien si la session est revenue (pasMoi rend false : rien n'a été rendu). */
  try{ if(typeof SYNC.pasMoi==='function'){ if(SYNC.pasMoi()){ try{ if(typeof rappelRendre==='function')rappelRendre(); }catch(e){} } return; } }catch(e){}
  try{ location.reload(); }catch(e){}
}
/* Une seule carte de compte vivante à la fois : le Profil (« Mon compte ») et les fenêtres d'inscription / de connexion fabriquent la MÊME carte, donc les
   mêmes id. getElementById rend alors le premier du DOM — celui du Profil, caché sous la fenêtre, vide et case décochée : le bouton « Recevoir mon code »
   ne s'allumait jamais, quoi que l'élève tape (iPhone d'un testeur et simulateur, 22-23/12 : Profil visité, puis fin de la 1re leçon). La carte qui s'ouvre
   vide toute autre copie ; le Profil se repeint à sa prochaine ouverture. */
function cloudUneSeuleCarte(mien){
  ['cloudEmail','cloudRgpd','cloudMkt','cloudCode','cloudStep2','cloudSendBtn','cloudVerifyBtn','cloudKnown','cloudNew','cloudMailEcho']
    .forEach(function(id){
      Array.prototype.slice.call(document.querySelectorAll('#'+id)).forEach(function(o){
        if(mien&&mien.contains(o))return;
        var c=o.closest('#obAccountCard,#obLoginCard,.ccard'); if(c)c.innerHTML='';
      });
    });
}
function obLoginOpen(){
  /* Une seule carte de connexion vivante : avec deux #cloudEmail (et deux #cloudRgpd) dans le DOM,
     getElementById rendrait le mauvais et la case RGPD réapparaîtrait à la connexion. */
  cloudUneSeuleCarte(document.getElementById('obLoginCard'));
  var c=document.getElementById('obLoginCard'); if(c)c.innerHTML=cloudCardHTML('login');
  document.getElementById('obLogin').classList.add('on'); document.getElementById('obLogin').classList.remove('cx-code');
  try{ document.documentElement.classList.remove('voile-entree'); }catch(e){}   // la page est là : le voile d'index.html tombe
  var i=document.getElementById('cloudEmail'); if(i)setTimeout(function(){try{i.focus();}catch(_){}} ,120);
}
function obLoginClose(){
  if(VERROU_CONNEXION)return;   // 17/08 : déconnectée, on ne sort pas de la page de connexion
  document.getElementById('obLogin').classList.remove('on');
  var c=document.getElementById('obLoginCard'); if(c)c.innerHTML=''; // pas de #cloudEmail en double avec Progrès
  /* « Retour » après « J'ai déjà un compte », sans compte : on revient à l'onboarding d'où l'on vient, jamais à l'accueil d'un
     appareil sans compte (onbExistingAccount avait marqué l'onboarding fait : on le défait, et le repère s'efface). */
  try{ var cnx=localStorage.getItem('alaq_cnx')==='1'; localStorage.removeItem('alaq_cnx');
    if(cnx&&!CLOUD.user){ S.onboarded=0; delete S.tutHome; save(); } }catch(e){}
  if(!S.onboarded){ try{onbStart();}catch(_){} } else { try{showTab('home');}catch(_){} }
}
/* « S'inscrire » (premier écran, déconnectée) : le parcours d'inscription — l'onboarding, repère alaq_cnx défait ; sur un appareil d'invité qui a déjà fait
   son onboarding, l'écran d'inscription. Jamais sous le verrou (« Reconnecte-toi » n'a pas ce bouton). */
function obInscrire(){
  if(VERROU_CONNEXION)return;
  var avait=S.onboarded; obLoginClose();
  if(avait&&S.onboarded){ try{ showObAccount(); }catch(e){} }
}
/* « Plus tard » : dire ce qu'on perd. Sans compte, la progression ne vit que dans
   le localStorage de CET appareil — et cloudLogout() le vide (voir sa note). */
function obLaterWarn(){
  var m=document.getElementById('laterModal');
  if(!m){ m=document.createElement('div'); m.className='finish'; m.id='laterModal'; document.body.appendChild(m); }
  m.innerHTML='<div style="max-width:340px;width:100%;margin:0 auto;text-align:center;position:relative">'+
    '<h2 style="margin:8px 0 18px;font-size:21px">Tu perdras ta progression</h2>'+
    '<button class="cbtn" onclick="obLaterCancel()">CRÉER MON COMPTE</button>'+
    '<button class="cbtn" style="background:none;color:var(--cream);border:2px solid var(--line);margin-top:8px" onclick="obLaterConfirm()">Continuer sans compte</button>'+
    '</div>';
  m.classList.add('on');
}
function obLaterCancel(){ var m=document.getElementById('laterModal'); if(m)m.classList.remove('on'); }
function obLaterConfirm(){ compterDiagnosticInscription('diag_plus_tard'); obLaterCancel(); obAccountClose(); }
function onbLaunchLesson(){
  if(window.__alaqVitrine){ window.__alaqVitrine.lecon(); return; }   // mode vitrine (vitrine.js) : la leçon se joue en plein écran
  if(ONB.step===7){
    var pi=document.getElementById('obPrenomOnb'); if(pi)S.prenom=(pi.value||'').trim();
    S.onb={source:ONB.data.source||'', intention:ONB.data.intention||[], niveau:ONB.data.niveau||'', objectif:ONB.data.objectif||'', ts:Date.now()};
  }
  S.onboarded=1; S.tutNeuf=1; S.tutHome=0; save();     // le tuto d'accueil au retour de cette 1re leçon (bulles-tutoriels.js)
  if(typeof compterEtape==='function')compterEtape('bienvenue');
  document.getElementById('onb').classList.remove('on');
  onbOuvrirLecon();
}
// L'inscription passe par le vrai disque U1 D1. Ne jamais substituer le parcours d'un autre compte.
function onbPremierDisque(){
  return !CLOUD.user && !S._uid && !S._uidVu && (!S.done || !S.done[dkey(0,0)]);
}
function onbOuvrirLecon(){
  /* L'entrée vient de l'app ou du site. Les modules différés sont évalués avant
     DOMContentLoaded. Aucun délai arbitraire ne doit abandonner la leçon. */
  const racine=document.documentElement;
  const joueur=document.getElementById('player');
  if(onbOuvrirLecon.enAttente || joueur.classList.contains('on'))return;
  function ouvrir(){
    racine.classList.remove('voile-entree');
    const L=onbPremierDisque()?{u:0,i:0}:((typeof currentLesson==='function'&&currentLesson())||{u:0,i:0});
    if(!lecteurPret())return;
    obAccountPending=!CLOUD.user;
    startDisque(L.u,L.i);
  }
  if((typeof window.startDisque==='function'&&typeof window.renderStep==='function')
      ||_pageLue)return ouvrir();

  const etat=S, compte=CLOUD.user;
  racine.classList.add('voile-entree');
  let panneau=null;
  onbOuvrirLecon.enAttente=true;
  const delai=setTimeout(function(){
    panneau=document.createElement('div');
    panneau.className='finish on';
    panneau.id='attente-premiere-lecon';
    const theme=racine.classList.contains('clair')?'jour':'nuit';
    const fixe=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const diya=fixe?'connexion-mascotte-fixe-'+theme+'.png':'diya-attente-'+theme+'.gif';
    panneau.innerHTML='<img class="diya-attente" src="images-app-alaq/'+diya+'" width="196" height="196" alt="">'+
      '<p class="ob-go" role="status">Ta leçon se prépare…</p>'+
      '<blockquote>« Vous qui croyez ! Armez-vous de patience et aidez-vous de la prière. Allah est avec ceux qui font preuve de constance. »'+
      '<cite>Al-Baqara · verset 153</cite></blockquote>'+
      '<button class="cta" type="button">Revenir à l’accueil</button>';
    const retour=panneau.querySelector('button');
    retour.onclick=annuler;
    document.body.appendChild(panneau);
    racine.classList.remove('voile-entree');
    // Laisser le bouton dans l’ordre de tabulation sans faire défiler l’attente.
    panneau.tabIndex=-1;
    panneau.focus({preventScroll:true});
  },600);
  function annuler(){
    clearTimeout(delai);
    document.removeEventListener('DOMContentLoaded',pret);
    window.removeEventListener('pagehide',annuler);
    window.removeEventListener('hashchange',annuler);
    if(panneau)panneau.remove();
    racine.classList.remove('voile-entree');
    onbOuvrirLecon.enAttente=false;
  }
  function pret(){
    annuler();
    if(S!==etat||CLOUD.user!==compte||!S.onboarded||joueur.classList.contains('on')
       ||document.getElementById('home').style.display==='none'
       ||document.querySelector('#obLogin.on,#onb.on,#obAccount.on'))return;
    ouvrir();
  }
  document.addEventListener('DOMContentLoaded',pret);
  window.addEventListener('pagehide',annuler);
  window.addEventListener('hashchange',annuler);
}

document.addEventListener('click',function(e){
  var b=e.target.closest('#onb .ob-opt'); if(!b)return;
  var k=b.getAttribute('data-obk'), v=b.getAttribute('data-obv');
  if(b.hasAttribute('data-obmulti')){
    b.classList.toggle('sel');
    ONB.data[k]=ONB.data[k]||[];
    var idx=ONB.data[k].indexOf(v);
    if(b.classList.contains('sel')){ if(idx<0)ONB.data[k].push(v); } else if(idx>=0)ONB.data[k].splice(idx,1);
  } else {
    ONB.data[k]=v;
    var sib=b.parentElement.querySelectorAll('.ob-opt');
    for(var i=0;i<sib.length;i++)sib[i].classList.remove('sel');
    b.classList.add('sel');
  }
});
function obAccTitle(){ return 'Inscris-toi\u202f!'; }   // l'écran d'inscription, après la 1re leçon (Myriam, 25/11)
function onbPrenomInput(v){ S.prenom=(v||'').trim(); save(); var t=document.getElementById('obAccountTitle'); if(t)t.textContent=obAccTitle(); }

/* Le nom choisi, affiché et modifiable dans la bande du compte : s'il manque, « Choisis ta kunya »
   prend sa place. Seul stockage : S.prenom (déjà synchronisé), rien de neuf à synchroniser. */
function nomChoisiHTML(){
  return S.prenom ? '<b>'+escHTML(S.prenom)+'</b>' : '<b class="acct-todo">Choisis ta kunya</b>';
}
function openPrenom(){
  var m=document.getElementById('prenomModal');
  if(!m){ m=document.createElement('div'); m.className='finish'; m.id='prenomModal'; document.body.appendChild(m); }
  m.innerHTML='<div class="sm-box" style="max-width:340px;text-align:center">'+
    '<button class="sm-close" onclick="closePrenom()" aria-label="Fermer">✕</button>'+
    '<h2 style="margin:8px 0 2px">Ton nom</h2>'+
    '<p class="succ-desc" style="margin:8px 0 14px">La <b style="color:var(--gold2)">kunya</b> <span class="arw" style="font-size:16px">كُنْيَة</span> est le nom d’affection en islam : <span class="arw" style="font-size:16px">أمّ</span> ou <span class="arw" style="font-size:16px">أبو</span> suivi d’un prénom comme Umm Salama, Abū Bakr. Tu peux aussi tout simplement écrire ton prénom.</p>'+
    '<input id="prenomIn" type="text" maxlength="16" autocomplete="given-name" placeholder="Ton prénom ou ta kunya" value="'+escHTML(S.prenom||'')+'" style="width:100%;box-sizing:border-box;background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px;color:var(--cream);font-family:var(--ui);font-size:16px;text-align:center">'+
    '<button class="cbtn" style="margin-top:12px" onclick="savePrenom()">Enregistrer</button>'+
    '</div>';
  m.classList.add('on');
  var i=document.getElementById('prenomIn');
  if(i){ i.addEventListener('keydown',function(e){ if(e.key==='Enter')savePrenom(); });
         setTimeout(function(){ try{i.focus();}catch(_){}} ,80); }
}
function closePrenom(){ var m=document.getElementById('prenomModal'); if(m)m.classList.remove('on'); }
function savePrenom(){
  var i=document.getElementById('prenomIn');
  S.prenom=(i?i.value:'').trim(); save();   // save() → cloudSaveSoon() → upsert profiles.prenom
  closePrenom(); try{renderProg();}catch(_){}
}
function showObAccount(){
  if(typeof compterEtape==='function')compterEtape('carte');
  var card=document.getElementById('obAccountCard'); if(card){ cloudUneSeuleCarte(null); card.innerHTML=cloudCardHTML(); }
  var ci=document.getElementById('cloudEmail'); if(ci&&window._cnxEmail){ ci.value=window._cnxEmail; try{ cloudMailInput(); }catch(e){} }   // l'e-mail tapé sur la page de connexion
  var q=document.getElementById('obQuote'); if(q)q.hidden=!SB; if(q)q.style.display='';
  var t=document.getElementById('obAccountTitle'); if(t)t.textContent=obAccTitle();
  var lb=document.getElementById('obLaterBtn'); if(lb)lb.style.display='';
  var sc=document.getElementById('obSecours'); if(sc)sc.style.display='none';
  document.getElementById('obAccount').classList.add('on');
}
function obAccountClose(){ var o=document.getElementById('obAccount'); o.classList.remove('on'); var c=document.getElementById('obAccountCard'); if(c)c.innerHTML='';
  /* ouverte depuis le Profil (le champ « Mail »), la fenêtre rend la main au Profil, repeint : sa carte « Mon compte » a été vidée à l'ouverture (cloudUneSeuleCarte) */
  var vp=document.getElementById('view-prog'); if(vp&&!/display\s*:\s*none/.test(vp.getAttribute('style')||'')&&typeof renderProg==='function'){ renderProg(); return; }
  returnFromPlayer(); } // vider la carte : pas de #cloudEmail en double avec Progrès
function resetProgress(){ document.getElementById('confirmReset').classList.add('on'); }
function cancelReset(){ document.getElementById('confirmReset').classList.remove('on'); }
async function doReset(){
  /* ⛔ Décision de Myriam (17/09) : page (CLOUD.user, S._uid ou _uidVu), session du stockage et disque à deux
     comptes → rien d'effacé, aucune purge, rechargement. ⚠️ L'onclick n'attend pas : sans compte tout reste
     synchrone, et une session muette n'empêche pas l'effacement (inconnu n'est pas divergent). (journal : comptes.js · l'effacement refusé)
     ⚠️ La confirmation se ferme AVANT l'attente : ouverte pendant, ANNULER promettait une annulation qui n'annulait rien. */
  try{ document.getElementById('confirmReset').classList.remove('on'); }catch(e){}
  try{
    var page=function(){ var c=CLOUD.user&&CLOUD.user.id, p=S&&(S._uid||S._uidVu);
      return ((c&&p&&c!==p)||(SYNC.redemarre&&SYNC.redemarre())||(typeof SYNC.ailleurs==='function'&&SYNC.ailleurs()))?false:(c||p||null); };
    if(page()===false){ location.reload(); return; }
    if(SB&&page()){
      var su=null;
      try{ var g=await _avecGarde(SB.auth.getSession(),1500,'session avant effacement');
           su=g&&g.data&&g.data.session&&g.data.session.user; }catch(e){}
      var id=page();
      if(id===false||(su&&su.id!==id)){ location.reload(); return; }
    }
  }catch(e){}
  /* En première ligne de l'effacement, l'ordre est tout le sujet : les entrées en attente décrivent la
     progression qu'on efface. SYNC.reset() vide la file, pose l'intention de purge distante et annonce
     la réaffectation de S qui suit, pour
     que le garde du diff ne la prenne pas pour une réaffectation inconnue. */
  try{ SYNC.reset(); }catch(e){}
  try{localStorage.removeItem('alaq2');}catch(e){}
  try{localStorage.removeItem('alaq_oral_essai');localStorage.removeItem('alaq_oral_essai_avant');localStorage.removeItem('alaq_voix_accord');}catch(e){}   // le journal de l'essai du micro et l'accord sur la voix (essai-oral/)
  try{localStorage.removeItem('alaq_exam_vus');}catch(e){}   // la mémoire des tirages des tests « Avancer ici » est une clé d'appareil (parcours.js · les reprises du test) : elle part avec la progression
  try{localStorage.removeItem('alaq_clavier_invite');}catch(e){}   // l'invite du clavier (« touche le texte ») est une clé d'appareil (exercices/_clavier-edition.js) : elle revient avec une progression neuve
  /* Le tampon _refonte survit à l'effacement : il décrit ce que cet appareil sait du serveur, pas la
     progression. Sans lui, un cloudPull joué avant la purge distante adopterait le blob du nuage et
     rendrait la progression effacée (journal : comptes.js · le tampon de refonte survit). */
  var _refonteAvant=+(S&&S._refonte)||0;
  var _uidAvant=S&&S._uid, _vuAvant=S&&S._uidVu;
  S=Object.assign({},DEF,{done:{},tests:{}});
  if(_refonteAvant)S._refonte=_refonteAvant;
  /* L'état neuf appartient à l'élève connectée, on le dit (_uid) : DEF ne le porte pas, et sans lui la
     purge distante ne partait jamais et le nuage rendait la progression effacée
     (journal : comptes.js · l'effacement rendait la progression). ⚠️ Jamais si l'état effacé était
     celui d'un AUTRE compte : il ne devient pas le sien. ⚠️ Sans session (hors ligne, SB nul), il garde
     son propriétaire : sans marque, la relance en ligne rendait les leçons effacées par la fenêtre de migration. */
  try{ if(typeof CLOUD!=='undefined'&&CLOUD&&CLOUD.user){ if(!_uidAvant||_uidAvant===CLOUD.user.id)S._uid=CLOUD.user.id; }
       else if(_uidAvant)S._uid=_uidAvant; else if(_vuAvant)S._uidVu=_vuAvant; }catch(e){}
  save();
  renderHome();
}

/* Reset réservé enseignant : appui long (2 s) sur le logo ALAQ en haut à gauche */
(function(){
  const b=document.getElementById('brand');if(!b)return;
  let t=null;
  const startp=()=>{ clearTimeout(t); t=setTimeout(()=>{t=null;resetProgress();},2000); };
  const stop=()=>{ if(t){clearTimeout(t);t=null;} };
  b.addEventListener('touchstart',startp,{passive:true});
  b.addEventListener('touchend',stop);b.addEventListener('touchmove',stop);
  b.addEventListener('mousedown',startp);
  b.addEventListener('mouseup',stop);b.addEventListener('mouseleave',stop);
})();
