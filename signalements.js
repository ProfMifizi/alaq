/* ═══════════════════════════════════════════════════════════════════════════
   signalements.js — ce que l'app rapporte au pupitre de Myriam.
   · ⚑ le drapeau : _sigMotif, sigOuvrir/sigFermer/sigChoisir, sigEcran (où l'élève se
     trouve, capturé, jamais demandé), sigEnvoyer, sigPoster, et la file alaq_sigq.
   · 🤖 les tickets : _tikJournal (la traîne des ~30 derniers événements), tikNote,
     tikEnvoyer, tikPoster, la file alaq_tikq, et les deux capteurs (error en phase de
     capture, unhandledrejection).
   · le compteur ANONYME des nouveaux : compterOuverture, compterEtape, compterCode.

   Script classique, pas un module :
   ① le HTML statique (squelette.js, posé avant tout script qui le lit) l'appelle en ligne (le ⚑, le voile, les
      six motifs, ENVOYER) : un module différé laisserait un bouton mort ;
   ② progression.js, chargé plus haut, appelle tikEnvoyer sous garde typeof (une panne
      serait muette), et src/player appelle tikNote et sigEcran à chaque écran ;
   ③ _sigMotif est réassigné et _tikJournal muté : un module les publierait par copie.
   ⚠️ Posé juste sous progression.js : le plus tôt possible, pour que les capteurs voient
   les scripts suivants et tout le grand script ; pas plus haut, car les files de réessai
   lisent SUPA_URL et SUPA_ANON (journal : signalements.js · en-tête d'origine).
   ⚠️ sigEnvoyer et tikEnvoyer lisent window.BUILD, jamais BUILD nu : une erreur levée
   avant la déclaration de BUILD la trouverait en zone morte temporelle, et le ticket
   ne partirait pas.

   AU CHARGEMENT (les deux files de purge et « est-ce un nouveau ? ») : SUPA_URL,
   SUPA_ANON, _idSession (progression.js) et localStorage — rien du grand script.
   À L'APPEL seulement :
   CLOUD, SUPA_URL, SUPA_ANON (progression.js) · UNITS (donnees.js) · toast et l'état
   du joueur que sigEcran lit sous try/catch — REVIEW, QUEUE, qi, curU, curD
   (index.html) — plus window.BUILD, posée par index.html au milieu du grand script.
   ⛔ Ni defer, ni type="module", ni import, ni export.

   Gardes : outils/verifier-constance.mjs (les deux files, la signature par jour, le
   refus de localhost, le ticket sans BUILD), previews/_verif_constance.html,
   garderLaConstance() dans vite.config.mjs.
   ═══════════════════════════════════════════════════════════════════════════ */

/* ═══ ⚑ Signalements — l'élève coche un motif, l'app joint le contexte (écran, build,
   appareil, compte). La RLS n'autorise que l'insertion bornée
   (outils/installer-signalements.sql) ; hors ligne, la file alaq_sigq réessaie au
   lancement suivant. */
let _sigMotif=null;
function sigOuvrir(){
  _sigMotif=null;
  document.querySelectorAll('#sigSheet .sig-opt').forEach(o=>o.classList.remove('sel'));
  const t=document.getElementById('sigTxt');t.value='';t.classList.remove('on');
  document.getElementById('sigEnv').disabled=true;
  document.getElementById('sigVoile').classList.add('on');
  document.getElementById('sigSheet').classList.add('on');
}
function sigFermer(){
  document.getElementById('sigVoile').classList.remove('on');
  document.getElementById('sigSheet').classList.remove('on');
  document.getElementById('sigSheet').closest('.nas-disque')?.retourSignalement?.();
}
function sigChoisir(b){
  document.querySelectorAll('#sigSheet .sig-opt').forEach(o=>o.classList.remove('sel'));
  b.classList.add('sel');_sigMotif=b.dataset.motif;
  document.getElementById('sigTxt').classList.toggle('on',!!b.dataset.libre);
  document.getElementById('sigEnv').disabled=false;
}
function sigEcran(){ // où l'élève se trouve — capturé, jamais demandé
  try{
    const nas=document.querySelector('dialog.nas-disque[open]')?.ecranNas?.();
    if(nas)return nas;
    const film=window.__alaqRecit&&window.__alaqRecit.ecran&&window.__alaqRecit.ecran(); if(film)return film;   // le film de la naissance (src/film/)
    if(REVIEW)return 'révision · écran '+(qi+1)+(QUEUE[qi]&&QUEUE[qi].type?' · '+QUEUE[qi].type:'');
    const st=QUEUE[qi];
    return 'U'+((UNITS[curU]&&UNITS[curU].no)||curU+1)+'-D'+(curD+1)+'-E'+(qi+1)+(st&&st.type?' · '+st.type:' · quiz');
  }catch(e){return '?';}
}
function sigEnvoyer(){
  if(!_sigMotif)return;
  const s={motif:_sigMotif,
    detail:(document.getElementById('sigTxt').value||'').trim().slice(0,600)||null,
    ecran:sigEcran(),
    // 377, 379 et 380 avaient le même libellé TestFlight. Conserver également le numéro dans la file hors ligne.
    build:(window.BUILD||'?')+(Number.isSafeInteger(window.BUILD_NUM)?' · '+window.BUILD_NUM:''),
    appareil:(navigator.userAgent||'').slice(0,300),
    email:(CLOUD.user&&CLOUD.user.email)||null};
  sigFermer();toast('Merci ! Signalement envoyé');
  sigPoster(s).catch(()=>{
    try{const q=JSON.parse(localStorage.getItem('alaq_sigq')||'[]');q.push(s);
        localStorage.setItem('alaq_sigq',JSON.stringify(q.slice(-20)));}catch(e){}
  });
}
function sigPoster(s){
  return fetch(SUPA_URL+'/rest/v1/signalements',{method:'POST',
    headers:{apikey:SUPA_ANON,Authorization:'Bearer '+SUPA_ANON,'Content-Type':'application/json',Prefer:'return=minimal'},
    body:JSON.stringify(s)}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);});
}
(function sigPurgerQueue(){ // les signalements restés à quai repartent au lancement
  try{
    const q=JSON.parse(localStorage.getItem('alaq_sigq')||'[]');
    if(!q.length)return;
    localStorage.removeItem('alaq_sigq');
    q.forEach(s=>sigPoster(s).catch(()=>{
      try{const r=JSON.parse(localStorage.getItem('alaq_sigq')||'[]');r.push(s);
          localStorage.setItem('alaq_sigq',JSON.stringify(r.slice(-20)));}catch(e){}
    }));
  }catch(e){}
})();

/* ═══ 🤖 Tickets automatiques — l'app dépose ses propres pannes dans la table tickets
   (outils/installer-tickets.sql), avec la traîne des ~30 derniers événements
   (journal : signalements.js · les tickets automatiques).
   ⚠️ Pas de ticket « son absent » : les erreurs audio vont à la traîne seulement. Un son
   absent est un silence voulu, que le portillon détecte (outils/verifier-son.mjs) ; un
   capteur global noierait le pupitre.
   ⚠️ Anti-avalanche : une même signature (type + message normalisé + écran) ne part
   qu'une fois par jour et par appareil. Jamais d'UPDATE anonyme : la RLS n'accorde que
   l'INSERT borné. */
let _tikJournal=[];
function tikNote(ev){ // une ligne de la traîne — jamais bloquant, jamais d'exception
  try{
    _tikJournal.push({t:new Date().toISOString().slice(11,19),e:String(ev).slice(0,140)});
    if(_tikJournal.length>30)_tikJournal.shift();
  }catch(e){}
}
/* Les robots qui visitent l'app : indexeurs, lecteurs à voix haute, mesureurs de
   performance, navigateurs sans fenêtre. La liste nomme ce qu'on a VU passer ;
   `bot|crawler|spider` couvre le reste par convention (tous se déclarent ainsi). */
const _ROBOTS=/bot|crawler|spider|Read-Aloud|HeadlessChrome|Lighthouse|PageSpeed|Chrome-Lighthouse|GTmetrix|Pingdom/i;
function _robot(){ try{ return _ROBOTS.test(navigator.userAgent||''); }catch(e){ return false; } }
function tikEnvoyer(type,msg){
  try{
    /* ⚠️ Le poste de développement se tait à la source : ses faux tickets noyaient les
       vrais (journal : signalements.js · le pupitre noyé par le poste de développement). */
    const h=(location&&location.hostname)||'';
    if(!h||h==='localhost'||h==='127.0.0.1'||h==='[::1]'||h==='::1')return;
    /* ⛔ UN ROBOT NE SIGNALE RIEN. Mesuré le 27/09 : 72 des 130 tickets en attente —
       55 % du pupitre — venaient de Google-Read-Aloud, qui lit la page sans charger les
       images : les 22 icônes de l'app « échouent » à chacun de ses passages. Un robot
       n'est pas une élève ; ses tickets noyaient les vrais, exactement comme ceux du
       poste de développement en août.
       (journal : signalements.js · le pupitre noyé par les robots) */
    if(_robot())return;
    /* ⛔ L'ÉCRAN NE SIGNE PAS UNE PANNE DE RÉSEAU. La signature dédoublonne UN ticket par
       jour ; en y mettant l'écran, une seule condition réseau qui dure produisait un ticket
       par écran visité. Mesuré le 27/09 : 52 tickets en attente pour UN sujet — « la synchro
       dépasse 8 s » —, éparpillés sur 36 écrans. L'écran est utile quand le défaut EST sur
       l'écran (une image morte, une erreur JS) ; il ne l'est pas quand le défaut est la
       liaison. Le ticket porte toujours l'écran : il ne SIGNE plus par lui.
       (journal : signalements.js · un sujet, 52 tickets) */
    const parEcran = type!=='suspect';
    const sig=(type+'|'+String(msg||'').replace(/\d+/g,'N').slice(0,80)
      +(parEcran?'|'+sigEcran():'')).slice(0,160);
    const cle='alaq_tik_'+sig, jour=new Date().toISOString().slice(0,10);
    try{ if(localStorage.getItem(cle)===jour)return; localStorage.setItem(cle,jour); }catch(e){}
    const t={signature:sig,type:type,message:String(msg||'').slice(0,600),
      ecran:sigEcran(),build:(window.BUILD||'?'),
      appareil:(navigator.userAgent||'').slice(0,300),
      email:(CLOUD.user&&CLOUD.user.email)||null,
      journal:_tikJournal.slice(-30)};
    tikPoster(t).catch(()=>{
      try{const q=JSON.parse(localStorage.getItem('alaq_tikq')||'[]');q.push(t);
          localStorage.setItem('alaq_tikq',JSON.stringify(q.slice(-10)));}catch(e){}
    });
  }catch(e){}
}
function tikPoster(t){
  return fetch(SUPA_URL+'/rest/v1/tickets',{method:'POST',
    headers:{apikey:SUPA_ANON,Authorization:'Bearer '+SUPA_ANON,'Content-Type':'application/json',Prefer:'return=minimal'},
    body:JSON.stringify(t)}).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);});
}
(function tikPurgerQueue(){ // les tickets restés à quai repartent au lancement
  try{
    const q=JSON.parse(localStorage.getItem('alaq_tikq')||'[]');
    if(!q.length)return;
    localStorage.removeItem('alaq_tikq');
    q.forEach(t=>tikPoster(t).catch(()=>{
      try{const r=JSON.parse(localStorage.getItem('alaq_tikq')||'[]');r.push(t);
          localStorage.setItem('alaq_tikq',JSON.stringify(r.slice(-10)));}catch(e){}
    }));
  }catch(e){}
})();
/* Les capteurs — capture:true est indispensable : une erreur de RESSOURCE (img, audio)
   ne remonte pas en bulle. */
window.addEventListener('error',function(e){
  try{
    if(e&&e.target&&e.target!==window&&e.target.tagName){
      const tg=e.target.tagName,src=(e.target.currentSrc||e.target.src||'');
      const nom=src.split('/').slice(-2).join('/');
      if(tg==='IMG'){ tikNote('image ✕ '+nom); tikEnvoyer('image-morte',nom); }
      else if(tg==='AUDIO'||tg==='SOURCE'){ tikNote('son ✕ '+src.split('/').pop()); }
      return;
    }
    tikNote('js ✕ '+String(e.message||'').slice(0,80));
    tikEnvoyer('js-error',(e.message||'?')+' @'+(String(e.filename||'').split('/').pop()||'?')+':'+(e.lineno||0));
  }catch(x){}
},true);
window.addEventListener('unhandledrejection',function(e){
  try{
    const m=(e&&e.reason&&(e.reason.message||String(e.reason)))||'?';
    tikNote('promesse ✕ '+m.slice(0,80));
    tikEnvoyer('promesse',m);
  }catch(x){}
});

/* ═══ Le compteur ANONYME des nouveaux : des totaux par jour et par étape, rien sur la
   personne (src/supabase/compteur-nouveaux.sql). Sur l'appareil, alaq_cpt vaut « non » (jamais
   compté) ou {p: provenance, e: [étapes déjà comptées]} : aucun identifiant.
   ⛔ Seulement sur app.alaq.fr, jamais en vitrine, pour un robot ou sous « Do Not Track ».
   Muet en cas d'échec. coque.js, comptes.js et src/player l'appellent sous garde typeof. */
const _CPT_CLE='alaq_cpt';
/* lu AU CHARGEMENT : une arrivée #bienvenue a remplacé S par un état neuf, et la première
   sauvegarde effacerait du disque la trace de l'ancien */
const _cptNeuf=(function(){
  try{
    if(localStorage.getItem('alaq_cnx')==='1'||localStorage.getItem('alaq2_ecarte')||_idSession())return false;
    if(/^#(connexion|retour|supprimer-compte)/.test(location.hash||''))return false;   // elle dit avoir un compte
    const x=JSON.parse(localStorage.getItem('alaq2')||'{}');
    return !(x._uid||x._uidVu||x._fresh||x.onboarded||x.xp>0||Object.keys(x.done||{}).length);
  }catch(e){return false;}
})();
function _cptPermis(){
  return location.hostname==='app.alaq.fr'&&!window.__alaqVitrine&&!_robot()
    &&navigator.webdriver!==true&&navigator.doNotTrack!=='1';
}
function compterEtape(etape){
  try{
    if(!_cptPermis())return;
    const garde=localStorage.getItem(_CPT_CLE);
    if(garde==='non')return;
    let c;
    if(garde)c=JSON.parse(garde);
    else{
      if(etape!=='ouverte')return;   // pas vu à sa première ouverture : jamais compté
      if(!_cptNeuf){localStorage.setItem(_CPT_CLE,'non');return;}
      c={p:location.hash.indexOf('#bienvenue=')===0?'bienvenue-site'
          :/^https:\/\/(www\.)?alaq\.fr\//.test(document.referrer||'')?'lien-site':'direct',e:[]};
    }
    if(c.e.indexOf(etape)>=0)return;
    c.e.push(etape);
    localStorage.setItem(_CPT_CLE,JSON.stringify(c));   // AVANT l'envoi : jamais deux fois
    fetch(SUPA_URL+'/rest/v1/rpc/compter_etape',{method:'POST',keepalive:true,
      headers:{apikey:SUPA_ANON,Authorization:'Bearer '+SUPA_ANON,'Content-Type':'application/json'},
      body:JSON.stringify({p_etape:etape,p_provenance:c.p})}).catch(()=>{});
  }catch(e){}
}
function compterOuverture(){
  compterEtape('ouverte');
  if(window.__alaqBienvenue&&window.__alaqBienvenue.neuf)compterEtape('bienvenue');   // faite sur le site
}
/* Une adresse DÉJÀ connue, sur un appareil qui n'avait encore demandé aucun code : un ancien
   dont le stockage a été vidé, plus compté. */
function compterCode(connu){
  try{
    const garde=localStorage.getItem(_CPT_CLE);
    if(connu&&garde&&garde!=='non'&&JSON.parse(garde).e.indexOf('code')<0){ localStorage.setItem(_CPT_CLE,'non'); return; }
  }catch(e){}
  compterEtape('carte');   // qui demande un code a vu une carte
  compterEtape('code');
}
