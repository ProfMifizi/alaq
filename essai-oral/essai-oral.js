/* ═══ essai-oral/essai-oral.js — l'essai du micro sur un vrai téléphone (préview _essai-micro-v2, validée par Myriam le 23/12) ═══
   Règle de Myriam : l'app tranche seule. Le mot entendu apparaît, le micro réécoute pour ce qui manque, CONTINUER vient quand tout est
   révélé ou après PATIENCE sans mot nouveau. Rien n'est noté dans la progression.
   Script CLASSIQUE chargé par essaiOralOuvrir (ui/parametres.js) après donnees.js ; au chargement il ne pose que window.__alaqEssaiOral.
   À L'APPEL : icoImg (assets.js), stopAudio, audioBeni (son.js), BUILD_NUM (coque.js).
   ⛔ Le journal (localStorage.alaq_oral_essai) garde les textes reconnus, JAMAIS la voix. */
(function(){
'use strict';
var K='alaq_oral_essai', PATIENCE=8000, PLAFOND=10;
/* al-Ḥuṣarī : le fichier que l'API de Quran Foundation donne avec ses repères (récitation 6) ; « Husary » garde sa majuscule, sinon 404 */
var RECIT='https://mirrors.quranicaudio.com/everyayah/Husary_64kbps/11400';
var D, PAS, racine=null, J, P, E=null, oreille=null, patience=null, relance=null, jeton=0, SON=0;
var SPK='<svg viewBox="0 0 52 34" aria-hidden="true"><path d="M9 12.5v9M17.5 7v20M26 2.5v29M34.5 9v16M43 13.5v7"/></svg>';

/* ── le texte ── */
function cle(s){ return String(s).normalize('NFD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200C-\u200F]/g,'').replace(/[\u0671-\u0673\u0675]/g,'\u0627')
  .replace(/[\u0649\u06CC]/g,'\u064A').replace(/\u0629/g,'\u0647').replace(/\u06A9/g,'\u0643').replace(/[^\u0621-\u064A]/g,''); }
function clefs(t){ return String(t).split(/\s+/).map(cle).filter(Boolean); }
var OUVERTURES=['اعوذ بالله من الشيطان الرجيم','بسم الله الرحمن الرحيم'].map(function(x){ return x.split(' '); });
/* le refuge et la basmala dits avant la phrase ne comptent pas (deux mots au moins), sauf si la phrase commence ainsi */
function sansOuverture(w,m){ OUVERTURES.forEach(function(o){ var n=0; while(n<o.length&&w[n]===o[n])n++; if(n>=2&&m[0]!==o[0])w=w.slice(n); }); return w; }
/* les places de la phrase reconnues dans une écriture ; un mot redit repart du début ; deux mots recollés ou un mot découpé comptent */
function aligner(attendus,texte){
  var m=attendus.map(cle), w=sansOuverture(clefs(texte),m), pos=0, vus=[];
  function chercher(de,a,i){ for(var k=de;k<a;k++){
    if(m[k]===w[i])return [k,1,1];
    if(k+1<m.length&&m[k]+m[k+1]===w[i])return [k,2,1];
    if(i+1<w.length&&w[i]+w[i+1]===m[k])return [k,1,2]; } return null; }
  for(var i=0;i<w.length;){ var r=chercher(pos,m.length,i)||chercher(0,pos,i);
    if(!r){ i++; continue; }
    for(var q=0;q<r[1];q++)if(vus.indexOf(r[0]+q)<0)vus.push(r[0]+q);
    pos=r[0]+r[1]; i+=r[2]; }
  return vus;
}

/* ── les écrans : [série, titre, attendu, options] ── */
function construire(){
  var p=[], v=D.v, LIRE='Lis à voix haute', i, r;
  function un(s,m,o){ o=o||{}; o.s=s; o.m=m; o.titre=o.titre||LIRE; o.aya=v.indexOf(m)+1; p.push(o); }
  for(r=0;r<2;r++)for(i=0;i<6;i++)un(1,v[i]);
  D.mots.forEach(function(x){ un(2,[x]); });
  for(r=0;r<3;r++)D.faux.forEach(function(f){ un(3,f[0],{dire:f[1],titre:'Trompe-toi exprès'}); });
  [0,3,4].forEach(function(k){ un(4,v[k],{titre:'Récite, avec des voix autour'}); });
  un(5,v[0],{titre:'Touche le micro, puis ne dis rien',rien:1});
  ['playback','auto','play-and-record'].forEach(function(x){ un('8a',v[1],{titre:'Écoute, puis récite',session:x}); });
  ['stop','abort','laisser'].forEach(function(x){ un('8b',v[1],{titre:'Récite trois fois',tours:3,fermer:x}); });
  un('8c',v[1],{titre:'Récite dix fois',tours:10,fermer:'laisser'});
  un('8d',v[1],{titre:'Quitte l’app, reviens, puis récite'});
  un(7,v[0],{titre:'Récite, puis écoute',apres:1});
  un(7,v[0],{titre:'Ferme l’app, rouvre-la, puis récite'});
  un(6,v[0],{titre:'Active le mode avion, puis récite'});   // la dernière : tout le reste a besoin du réseau
  return p;
}

/* ── le téléphone et le journal ── */
function natif(){ try{ return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()); }catch(e){ return false; } }
function iphone(){ return /iPhone|iPad|iPod/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1); }
function contexte(){ var inst=false; try{ inst=!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches); }catch(e){}
  return {build:String(window.BUILD_NUM||''),ou:natif()?'paquet natif':inst?'app installée':'navigateur',ua:navigator.userAgent,langue:navigator.language}; }
/* le journal est à UN compte : tout autre lecteur (compte ou sans compte) l'efface à l'ouverture */
function compte(){ try{ return S._uid||S._uidVu||''; }catch(e){ return ''; } }
function neuf(){ return {v:1,i:0,uid:compte(),ctx:contexte(),pas:[]}; }
function lire(){ try{ var j=JSON.parse(localStorage.getItem(K)); if(j&&j.v===1&&Array.isArray(j.pas)&&j.i>=0&&j.i<=PAS.length&&(j.uid||'')===compte())return j;
    if(j){ localStorage.removeItem(K); localStorage.removeItem(K+'_avant'); } }catch(e){} return neuf(); }
function garder(){ try{ localStorage.setItem(K,JSON.stringify(J)); }catch(e){} }
function note(nom){ if(P)P.ev.push([Date.now()-P.t0,nom]); }

/* l'accord sur la voix (préview _essai-micro-avertissement-v2, validée par Myriam le 24/12) : à UN compte, comme le journal.
   ⛔ Le micro ne s'ouvre jamais sans lui (vue ET parler) : confidentialite.html le promet. */
var KV='alaq_voix_accord', repli=null;
function signe(){ return 'v1:'+compte(); }
function accord(){ if(repli===signe())return true; try{ return localStorage.getItem(KV)===signe(); }catch(e){ return false; } }
function accueil(){ E={vue:J.i||J.pas.length?'fin':'debut'}; P=null; peindre(); }

/* ── l'écran ── */
function bouton(a,t,cl){ return '<button type="button" class="'+cl+'" data-eo="'+a+'">'+t+'</button>'; }
function peindre(){
  var S=PAS[J.i], h='<div class="eo-page">', croix='<button type="button" data-eo="quitter" aria-label="Quitter">✕</button>';
  if(E.vue==='debut'||E.vue==='fin'){
    var fini=J.i>=PAS.length;
    h+='<div class="eo-haut">'+croix+'</div><div class="eo-corps">'+icoImg('tab-micro','eo-gros')+'<h1>'+(E.vue==='debut'?'Essai du micro':fini?'Essai terminé':'Essai en pause')+'</h1></div><div class="eo-pied">'
      +(E.vue==='debut'?bouton('reprendre','Commencer','eo-cta')
        :fini?bouton('copier','Copier le rapport','eo-cta')+bouton('refaire','Recommencer','eo-bouton')
        :bouton('reprendre','Reprendre','eo-cta')+bouton('copier','Copier le rapport','eo-bouton'))+'</div>';
  }else if(E.vue==='accord'){
    h+='<div class="eo-haut">'+croix+'</div><div class="eo-corps">'+icoImg('tab-micro','eo-gros')+'<h1>Ta voix</h1>'
      +'<p class="eo-dit">Pour reconnaître tes mots, ton téléphone peut envoyer ta voix à Google ou à Apple.</p><p class="eo-dit">Alaq ne la garde pas.</p>'
      +'<a class="eo-lien" href="confidentialite.html#voix" target="_blank" rel="noopener">En savoir plus</a></div>'
      +'<div class="eo-pied">'+bouton('accepter','D’accord','eo-cta')+bouton('refuser','Pas maintenant','eo-bouton eo-large')+'</div>';
  }else{
    var oral=E.phase==='ecoute', fin=E.phase==='fini', rien=fin&&!S.apres?' eo-off':'', cacher=oral&&!E.regarde, pc=J.i/PAS.length*100;
    h+='<div class="eo-haut">'+croix+'<div class="eo-jauge" role="progressbar" aria-label="Avancement" aria-valuemin="0" aria-valuemax="'+PAS.length+'" aria-valuenow="'+J.i+'"><i style="width:'+pc+'%"></i></div></div>'
      /* tout est révélé : les mots et CONTINUER, rien d'autre (Myriam, 24/12) ; eo-off garde les places */
      +'<h1 class="c'+rien+'">'+(S.titre==='Lis à voix haute'&&oral?'Redis de mémoire':S.titre)+'</h1><div class="eo-corps">'
      +(S.dire?'<div class="eo-dis">Dis<br><span class="ar" lang="ar">'+S.dire.join(' ')+'</span></div>':'')
      +'<div class="eo-cases">'+S.m.map(function(x,i){ var vu=E.vus[i], c=cacher&&!vu;
        return '<span class="eo-case ar'+(vu?' vu':c?' cache':'')+'" lang="ar"'+(c?' role="img" aria-label="mot caché"':'')+'><span>'+x+'</span></span>'; }).join('')+'</div>'
      +(oral?bouton('regarder',E.regarde?'Cacher':'Regarder','eo-bouton'):bouton('ecouter',SPK+'Écouter','eo-bouton'+(S.aya?rien:' eo-off')))
      +(E.panne?'':'<button type="button" class="eo-rond'+(oral&&E.ouvert?' ouvert':'')+(fin?' eo-off':'')+'" data-eo="parler" aria-label="'+(oral&&E.ouvert?'Micro ouvert':'Ouvrir le micro')+'">'+icoImg('tab-micro')+'</button>')
      +'<p class="eo-etat" role="status">'+(E.panne||E.etat)+'</p>'+(E.bloque?bouton('activer','Activer le micro','eo-bouton'):'')
      +'</div><div class="eo-pied">'+(E.suite||E.panne?bouton('suivant','Continuer','eo-cta'):'')+'</div>';
  }
  racine.innerHTML=h+'</div>';
}
function vue(){ jeton++; clearTimeout(patience); clearTimeout(relance); SON++; try{ stopAudio(); }catch(e){}
  E={vue:J.i>=PAS.length?'fin':'pas',phase:'lire',vus:{},regarde:false,suite:false,etat:'Touche le micro',panne:'',bloque:false,ouvert:false,ecoutes:0,tour:0};
  if(E.vue==='pas'&&!accord())E.vue='accord';
  P=null; peindre(); racine.scrollTop=0; }

/* ── le son : jamais pendant que le micro vit ── */
function ecouter(b){
  var S=PAS[J.i]; if(!S.aya)return;
  var s=++SON; commencerPas(); note('ecouter');
  function fini(){ if(s!==SON)return; var x=racine.querySelector('[data-eo=ecouter]'); if(x)x.classList.remove('joue'); }
  liberer(function(){ if(s!==SON||!E||E.phase==='ecoute')return;
    session('playback'); stopAudio(); var a=audioBeni(RECIT+S.aya+'.mp3');
    a.onplaying=function(){ if(s===SON)note('son'); };
    a.onended=function(){ note('son-fini'); fini(); };
    a.onerror=function(){ if(s!==SON)return; note('son-panne'); fini(); E.etat='Pas de réseau'; peindre(); };
    if(b.isConnected)b.classList.add('joue');
    var p=a.play(); if(p&&p.catch)p.catch(function(e){ note('son-refus '+(e&&e.name)); fini(); });
  });
}
function session(t){ try{ if(navigator.audioSession)navigator.audioSession.type=t; }catch(e){} }

/* ── le micro : UN seul objet vivant ; on rouvre après son « end », jamais avant ── */
function fermer(facon){ var o=oreille; if(!o)return; o.muet=true;
  /* par défaut on laisse finir : le résultat final arrive encore (le bilan le compte), et sur iPhone couper une écoute peut
     rendre la suivante sourde (la série 8 le mesure) */
  facon=facon||'laisser'; note('fermer '+facon);
  if(facon!=='laisser')try{ o.r[facon](); }catch(e){} }
function liberer(suite){ if(!oreille)return suite();
  var o=oreille; o.muet=true; o.apres=suite; try{ o.r.stop(); }catch(e){}
  couper(o,3000); }
/* passé ce délai on coupe ; la suite attend encore son « end », sauf s'il ne vient jamais */
function couper(o,ms){ setTimeout(function(){ if(oreille!==o)return; try{ o.r.abort(); }catch(e){}
  setTimeout(function(){ mort(o); },1000); },ms); }
function mort(o){ if(oreille!==o)return; oreille=null; session('playback'); var f=o.apres; o.apres=null; if(f)f(); }

function commencerPas(){ var S=PAS[J.i]; if(P)return;
  P={s:S.s,k:J.i,m:S.m.join(' '),t0:Date.now(),ev:[],e:[],rev:[]}; if(S.dire)P.dire=S.dire.join(' ');
  J.pas=J.pas.filter(function(x){ return x.k!==J.i; }); J.pas.push(P); }
function patienter(){ clearTimeout(patience); var j=jeton; patience=setTimeout(function(){ if(j!==jeton||E.phase!=='ecoute'||E.suite)return;
  E.suite=true; note('patience'); garder(); peindre(); },PATIENCE); }
function parler(){
  if(E.phase==='fini'||(E.phase==='ecoute'&&E.ouvert)||oreille&&E.phase==='ecoute')return;
  if(!accord())return vue();
  commencerPas(); SON++; stopAudio();
  E.phase='ecoute'; E.ouvert=true; E.panne=''; E.bloque=false; E.ecoutes=0; E.etat=''; peindre(); patienter(); ouvrir();
}
function repos(){ E.ouvert=false; E.etat='Touche le micro'; peindre(); }
function panne(t,bloque){ clearTimeout(patience); clearTimeout(relance); note('panne '+t); E.phase='lire'; E.ouvert=false; E.panne=t; E.bloque=!!bloque; garder(); peindre(); }
function ouvrir(){
  var j=jeton, S=PAS[J.i];
  if(oreille){ var o0=oreille; o0.apres=function(){ if(j===jeton)ouvrir(); };
    if(!iphone())try{ o0.r.stop(); }catch(e){}   // l'élève attend : on hâte la fin, sauf sur iPhone (voir fermer)
    couper(o0,6000); return; }
  if(E.ecoutes>=PLAFOND){ repos(); return; }
  var C=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(natif())return panne('Micro indisponible');   // sans les autorisations du paquet, iOS fermerait l'app
  if(!C)return panne('Ton téléphone ne reconnaît pas l’arabe');
  if(navigator.onLine===false)note('hors ligne');
  var r, o={S:S,muet:false,apres:null,entendu:false,erreur:'',e:{d:Date.now()-P.t0,n:0,fin:[],prov:'',finals:[],vusProv:[]}};
  try{ r=new C(); }catch(e){ note('exception '+(e&&e.name)); return panne('Micro indisponible'); }
  o.r=r; r.lang='ar-SA'; r.interimResults=true; r.continuous=false; r.maxAlternatives=3;
  E.ecoutes++; P.e.push(o.e); oreille=o; session(S.session||'auto'); if(S.session)note('session '+S.session);
  ['start','audiostart','soundstart','speechstart','speechend','soundend','audioend','nomatch'].forEach(function(n){ r.addEventListener(n,function(){ if(o.e)note(n); }); });
  function ici(){ return oreille===o&&!o.muet&&j===jeton&&E&&E.phase==='ecoute'; }
  r.addEventListener('audiostart',function(){ o.entendu=true; if(ici()){ E.etat=manque()&&E.ecoutes>1?E.etat||'J’écoute':'J’écoute'; peindre(); } });
  r.addEventListener('result',function(ev){ recevoir(o,ev,ici()); });
  r.addEventListener('error',function(ev){ o.erreur=ev.error||'inconnue'; note('erreur '+o.erreur); });
  r.addEventListener('end',function(){ note('end'); var a=ici(); mort(o); garder(); if(a)apresEcoute(o,j); });
  try{ r.start(); }catch(e){ note('exception '+(e&&e.name)); oreille=null; panne('Micro indisponible'); }
}
function manque(){ return PAS[J.i].m.some(function(x,i){ return !E.vus[i]; }); }
function apresEcoute(o,j){
  var c=o.erreur, S=PAS[J.i];
  if(c==='not-allowed')return autorise(j,o);
  if(c==='network'||(c&&c!=='aborted'&&navigator.onLine===false))return panne('Pas de réseau');
  if(c==='language-not-supported')return panne('Ton téléphone ne reconnaît pas l’arabe');
  if(c==='audio-capture'||c==='service-not-allowed')return panne('Micro indisponible');
  if(c==='aborted')return repos();
  if(!S.dire&&!S.rien)E.etat='Redis ce qui manque';
  peindre();
  relance=setTimeout(function(){ if(j===jeton&&E.phase==='ecoute')ouvrir(); },250);
}
/* « not-allowed » dit aussi « il faut un nouveau toucher » : on ne parle de blocage que si le micro est vraiment refusé */
function autorise(j,o){
  function dire(etat){ if(j!==jeton||E.phase!=='ecoute')return; note('autorisation '+etat);
    if(etat!=='denied'&&(o.entendu||E.ecoutes>1))return repos();
    panne('Le micro est bloqué',true); }
  try{ navigator.permissions.query({name:'microphone'}).then(function(p){ dire(p.state); },function(){ dire('inconnue'); }); }catch(e){ dire('inconnue'); }
}
function activer(){ var j=jeton;
  try{ navigator.mediaDevices.getUserMedia({audio:true}).then(function(f){ f.getTracks().forEach(function(t){ t.stop(); }); note('micro activé');
    if(j!==jeton)return; E.panne=''; E.bloque=false; E.etat='Touche le micro'; peindre(); },function(e){ note('micro refusé '+(e&&e.name)); }); }catch(e){ note('micro refusé'); } }
/* tout le texte de l'écoute est rejoué à chaque résultat ; des trois écritures, celle qui révèle le plus ; un mot révélé le reste */
function recevoir(o,ev,actif){
  var S=o.S, R=ev.results, texte=['','',''], tousFinaux=true, i, r, t=P?Date.now()-P.t0:0, rang=0, best=[];
  for(i=0;i<R.length;i++){ if(!R[i].isFinal)tousFinaux=false; for(r=0;r<3;r++)texte[r]+=' '+((R[i][r]||R[i][0]).transcript||''); }
  texte=texte.map(function(x){ return x.trim(); });
  o.e.n++; if(o.e.t1==null)o.e.t1=t;
  if(tousFinaux){ o.e.fin=texte.filter(function(x,k){ return texte.indexOf(x)===k; }); o.e.conf=R.length?Math.round((R[R.length-1][0].confidence||0)*100)/100:0; o.e.tf=t; }
  else o.e.prov=texte[0];
  for(r=0;r<3;r++){ var a=aligner(S.m,texte[r]); if(a.length>best.length){ best=a; rang=r; } }
  if(tousFinaux)o.e.finals=best.slice(); else best.forEach(function(k){ if(o.e.vusProv.indexOf(k)<0)o.e.vusProv.push(k); });
  if(!actif)return;
  var neufs=best.filter(function(k){ return !E.vus[k]; }); if(!neufs.length)return;
  neufs.forEach(function(k){ E.vus[k]=1; P.rev.push([t,k,tousFinaux?'f':'p',rang,E.tour]); });
  patienter(); if(!manque())E.etat=''; peindre();
  if(!manque())tout();
}
function tout(){
  var S=PAS[J.i], j=jeton; clearTimeout(patience); clearTimeout(relance); note('tout');
  if(S.tours&&E.tour+1<S.tours){ fermer(S.fermer);
    setTimeout(function(){ if(j!==jeton)return; E.tour++; E.vus={}; E.ecoutes=0; E.etat=''; peindre(); patienter(); ouvrir(); },400); return; }
  fermer(S.fermer);
  setTimeout(function(){ if(j!==jeton)return; E.phase='fini'; E.ouvert=false; E.suite=true; E.etat=''; garder(); peindre(); },400);
}

/* ── le rapport ── */
function bilan(){
  var un=J.pas.filter(function(p){ return p.s===1; }), R=0, Pr=0, N=0, sourdes=0;
  un.forEach(function(p){ var nb=p.m.split(' ').length, f={}, pr={};
    p.e.forEach(function(e){ e.finals.forEach(function(k){ f[k]=1; }); e.vusProv.forEach(function(k){ pr[k]=1; if(e.fin.length&&e.finals.indexOf(k)<0)N++; }); });
    if(Object.keys(f).length===nb)R++; if(Object.keys(pr).length>=Math.min(2,nb))Pr++; });
  J.pas.forEach(function(p){ if(/^8/.test(p.s))p.e.forEach(function(e){ if(!e.n)sourdes++; }); });
  var complet=un.length===12;
  return {faits:un.length,R:R,P:Pr,N:N,sourdes8:sourdes,regle:!complet?'incomplet':R<6?'aucune oreille':R>=9&&Pr>=9&&N<=1?'A':'B'};
}
function rapport(){
  var b=bilan(), c=J.ctx, l=['ESSAI DU MICRO — '+J.i+'/'+PAS.length,c.ou+' · build '+c.build+' · '+c.langue,c.ua,
    'Série 1 : '+b.faits+'/12, finals complets '+b.R+', provisoires '+b.P+', retirés à tort '+b.N+' → '+b.regle+' ; écoutes sourdes en série 8 : '+b.sourdes8];
  J.pas.slice().sort(function(x,y){ return x.k-y.k; }).forEach(function(p){
    l.push('','#'+(p.k+1)+' série '+p.s+' : '+p.m+(p.dire?' [dit : '+p.dire+']':'')+' — révélés '+p.rev.map(function(r){ return (r[1]+1)+r[2]+'@'+r[0]; }).join(' '));
    p.e.forEach(function(e,i){ l.push('  é'+(i+1)+' '+e.d+'→'+(e.t1==null?'rien':e.t1+(e.tf?'→'+e.tf:''))+' ('+e.n+') '+(e.fin.length?e.fin.join(' | ')+' ['+e.conf+']':e.prov?'~ '+e.prov:'')); });
    l.push('  '+p.ev.map(function(x){ return x[1]+'@'+x[0]; }).join(' ')); });
  return l.join('\n');
}
function copier(b){
  var t=rapport();
  function ok(){ if(b.isConnected)b.textContent='Copié'; }
  function secours(){ var z=document.createElement('textarea'), c=false; z.value=t; z.style.cssText='position:fixed;top:0;opacity:0'; racine.appendChild(z); z.select(); z.setSelectionRange(0,t.length);
    try{ c=document.execCommand('copy'); }catch(e){} z.remove(); if(c)ok(); else b.textContent='Copie refusée'; }
  try{ navigator.clipboard.writeText(t).then(ok,secours); }catch(e){ secours(); }
}

/* ── ouvrir, fermer ── */
var A={
  reprendre:function(){ vue(); },
  accepter:function(){ try{ localStorage.setItem(KV,signe()); }catch(e){ repli=signe(); } vue(); },
  refuser:accueil,
  refaire:function(){ try{ localStorage.setItem(K+'_avant',JSON.stringify(J)); }catch(e){} J=neuf(); garder(); vue(); },
  suivant:function(){ fermer(); J.i++; garder(); vue(); },
  quitter:function(){ if(E.vue==='accord')return accueil(); if(E.vue!=='pas'){ fermerTout();
      try{ if(!S.onboarded)location.reload(); }catch(e){}   // venue par #essai-oral sur un appareil neuf : la bienvenue reprend sa place
      return; } fermer('abort'); jeton++; clearTimeout(patience); clearTimeout(relance); SON++; stopAudio(); garder(); E={vue:'fin'}; P=null; peindre(); },
  regarder:function(){ E.regarde=!E.regarde; peindre(); },
  parler:parler, ecouter:ecouter, activer:activer, copier:copier };
function clic(e){ var b=e.target.closest('[data-eo]'); if(b)A[b.dataset.eo](b); }
function cachee(){ if(document.visibilityState!=='hidden'||!E||E.vue!=='pas')return; note('page cachée');
  clearTimeout(relance); clearTimeout(patience); SON++; try{ stopAudio(); }catch(e){}
  if(E.phase==='ecoute'){ fermer('abort'); jeton++; if(manque()){ E.suite=true; repos(); }else{ E.phase='fini'; E.ouvert=false; E.suite=true; E.etat=''; peindre(); } } garder(); }
function touche(e){ if(e.key==='Escape')A.quitter(); }
function fermerTout(){ jeton++; SON++; clearTimeout(patience); clearTimeout(relance); fermer('abort'); try{ stopAudio(); }catch(e){} session('playback');
  document.removeEventListener('visibilitychange',cachee); document.removeEventListener('keydown',touche);
  if(racine)racine.remove(); racine=E=P=null; }
function ouvrirEcran(){
  if(racine)return true;
  D=window.__alaqEssaiOralDonnees; if(!D)return false;
  PAS=construire(); J=lire(); J.ctx=contexte();
  racine=document.createElement('div'); racine.id='essaiOral'; racine.className='on'; racine.setAttribute('role','dialog'); racine.setAttribute('aria-label','Essai du micro');
  document.body.appendChild(racine); racine.addEventListener('click',clic);
  document.addEventListener('visibilitychange',cachee); document.addEventListener('keydown',touche);
  accueil(); return true;
}
window.__alaqEssaiOral={ouvrir:ouvrirEcran,fermer:fermerTout,aligner:aligner,rapport:rapport,bilan:bilan};
})();
