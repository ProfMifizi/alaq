/* ═══ douas/douas.js — l'écran « Les douas » (onglet Islam) : la grille ou la liste par moment, la fiche d'une doua, le mode avion ═══
   Préview _apercu-douas-v2, validée par Myriam le 05/12 : les DEUX listes, la bascule dans l'en-tête (elle montre l'AUTRE vue), la grille
   à la toute première ouverture puis la dernière vue choisie (réglage d'APPAREIL, localStorage alaq_douas_vue, jamais dans S) ; la fiche
   en diapos (glisser, ‹ ›, « n / N », Jouer tout / la suite / Arrêter, la répétition ⟲ N×, l'étiquette qui ouvre son sens).
   Script CLASSIQUE chargé au premier toucher par douasOuvrir (ui/parametres.js), après donnees.js (GÉNÉRÉ : outils/fabriquer-donnees-douas.mjs).
   AU CHARGEMENT : rien n'est lu ni écrit ; il ne pose que window.__alaqDouas. À L'APPEL : stopAudio (son.js).
   ⛔ MODE AVION : à la première ouverture, tous les sons se rangent dans le cache MEDIA du service worker (jamais purgé) ; ils se jouent
   par une adresse blob: — Safari demande un son par morceaux, et sw.js laisse ces requêtes-là au réseau (comme coran.js). */
(function(){
'use strict';
var MEDIA='alaq-medias';           // ⛔ le nom du cache MEDIA de sw.js (garderLesDouas le compare)
var K_VUE='alaq_douas_vue';
var DOSSIER='/audios-app-alaq/douas/';
var D=null, PAR={}, R=null, E={}, A=null;
var F={doua:null,i:0,tour:1,repeter:true,suite:false,charge:false};   // la fiche ouverte et le son qu'elle tient
var SRC={gen:0,src:'',blob:'',pret:false,attend:false};              // la source du texte affiché (blob du cache, sinon le réseau)
var HORS={total:0,faits:0,etat:'attente',msg:'',enCours:false,menage:false};

/* ── outils ── */
function el(tag,cls,txt){ var e=document.createElement(tag); if(cls)e.className=cls; if(txt!=null)e.textContent=txt; return e; }
var NS='http://www.w3.org/2000/svg';
function svg(d){ var s=document.createElementNS(NS,'svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true');
  d.split('|').forEach(function(p){ var x=document.createElementNS(NS,'path'); x.setAttribute('fill','currentColor'); x.setAttribute('d',p); s.appendChild(x); }); return s; }
var P={ play:'M8 5.5v13l11-6.5z', pause:'M7 5h4v14H7zM13 5h4v14h-4z', stop:'M7 7h10v10H7z',
  boucle:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  g:'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z', d:'M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z',
  avion:'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z',
  grille:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', moment:'M3 5h4v4H3zM9 6h12v2H9zM3 11h4v4H3zM9 12h12v2H9zM3 17h4v4H3zM9 18h12v2H9z' };
/* un segment arabe dans une phrase française : enveloppé, jamais rendu seul (règle de l'app) */
var AR=/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDF9\uFE70-\uFEFF]+(?:[\s\u00A0]+[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDF9\uFE70-\uFEFF]+)*/g;
function mixte(cible,s){ s=String(s); cible.replaceChildren(); var i=0; s.replace(AR,function(m,k){ if(k>i)cible.appendChild(document.createTextNode(s.slice(i,k)));
  var a=el('span','ar',m); a.lang='ar'; a.dir='rtl'; cible.appendChild(a); i=k+m.length; return m; }); if(i<s.length)cible.appendChild(document.createTextNode(s.slice(i))); }
function fmt(s){ if(!isFinite(s))return '—'; var n=Math.max(0,Math.round(s)); return Math.floor(n/60)+':'+String(n%60).padStart(2,'0'); }
function pluriel(n,m){ return n+' '+m+(n>1?'s':''); }
function fine(s){ return String(s).replace(/ ([:;?!\u00BB])/g,'\u202F$1').replace(/\u00AB /g,'\u00AB\u202F')
  .replace(/(^|[\s(\u00AB\u202F'\u2019])([Aa](?:l|[nrstdz]h?|[\u1E0D\u1E63\u1E6D\u1E93]))-(?=\S)/g,'$1$2-\u2060')   // « Al-Baqara » ne se coupe pas au trait d'union
  .replace(/([A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u017F\u1E00-\u1EFF])-(?=[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u017F\u1E00-\u1EFF])/g,'$1-\u2060').replace(/(\d) fois\b/g,'$1\u00A0fois'); }   // ni « Très-Haut », ni « 7 fois »
/* un petit mot reste avec le suivant : « Pendant les funérailles » ne laisse jamais « funérailles » seul (titres et légendes) */
var PETITS=/^(la|le|les|de|des|du|un|une|à|au|aux|en|se|et|ou|dans|pour|qui|que|ce|sa|son|ses|ta|ton|tes|ma|mon|mes)$/i;
function insec(s){ var w=String(s).split(' '), o=w[0]||''; for(var i=1;i<w.length;i++)o+=(PETITS.test(w[i-1])?'\u00A0':' ')+w[i]; return o; }
/* l'arabe d'un texte : une proposition par bloc (coupée après ، ؛ ؟ . : ! et au retour à la ligne de la source) — une ligne ne se coupe
   qu'entre deux propositions, un verset tient sur sa ligne ; le texte reste lettre pour lettre celui des données (pas de lookbehind : un vieil iOS le refuse) */
/* un petit mot (مِنْ، فِي، عَلَى، إِنَّ…, seul ou avec وَ / فَ) ne finit jamais une ligne : l'espace qui le suit devient insécable (Myriam, 06/12) */
var PARTIC=/^[\u0648\u0641]?(?:\u0645\u0646|\u0641\u064A|\u0639\u0644\u0649|\u0627\u0644\u0649|\u0625\u0644\u0649|\u0639\u0646|\u0645\u0627|\u0644\u0627|\u064A\u0627|\u0627\u0646|\u0625\u0646|\u0623\u0646|\u0642\u062F|\u0644\u0645|\u0644\u0646|\u0627\u0630\u0627|\u0625\u0630\u0627|\u062B\u0645|\u0627\u0648|\u0623\u0648|\u0628\u0644|\u0645\u0639|\u0625\u0644\u0627|\u0627\u0644\u0627)$/;
function coller(s){ var w=String(s).split(' '), o=w[0]||'';
  for(var i=1;i<w.length;i++){ var a=w[i-1].split('\n').pop().replace(/[\u064B-\u065F\u0670\u0640]/g,''); o+=(PARTIC.test(a)&&w[i].charAt(0)!=='\n'?'\u00A0':' ')+w[i]; }
  return o; }
function propositions(p,ar){ p.replaceChildren(); var s=coller(ar), re=/([\u060C\u061B\u061F.:!])(\s+)|\s*\n\s*/g, k=0, r;
  function pose(x){ if(x)p.appendChild(el('span','pr',x)); }
  while((r=re.exec(s))){ pose(s.slice(k,r.index+(r[1]?1:0))); p.appendChild(document.createTextNode(r[1]?r[2]:r[0])); k=re.lastIndex; }
  pose(s.slice(k)); }
function abs(u){ try{ return new URL(u,location.href).href; }catch(e){ return u; } }
function natif(){ try{ return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform()); }catch(e){ return false; } }
function lireVue(){ try{ return localStorage.getItem(K_VUE)==='moment'?'moment':'grille'; }catch(e){ return 'grille'; } }
function ecrireVue(k){ try{ localStorage.setItem(K_VUE,k); }catch(e){} }
function texte(){ return F.doua.textes[F.i]; }

/* ══ le mode avion : tous les sons rangés dans MEDIA, une fois ══ */
function lesSons(){ var vus={}, l=[]; D.douas.forEach(function(d){ d.textes.forEach(function(t){ if(t.son){ var u=abs(t.son); if(!vus[u]){ vus[u]=1; l.push(u); } } }); }); return l; }
function lancerHors(){
  if(HORS.enCours||HORS.etat==='pret')return;
  if(window.__alaqVitrine)return;          // ⛔ dans le téléphone dessiné de www.alaq.fr, rien ne s'écrit sur l'appareil
  var urls=lesSons(); HORS.total=urls.length;
  if(natif()){ HORS.faits=HORS.total; HORS.etat='pret'; peindreAvion(); return; }   // le paquet natif porte les sons en lui
  if(!window.caches){ HORS.etat='erreur'; HORS.msg='Ce navigateur ne garde pas les sons.'; peindreAvion(); return; }
  HORS.enCours=true; HORS.etat='cours'; HORS.msg=''; peindreAvion();
  var c=null, arret=false;
  caches.open(MEDIA).then(function(cache){ c=cache;
    if(!HORS.menage){ HORS.menage=true; var ens={}; urls.forEach(function(u){ ens[u]=1; });
      // un son des douas qui n'est plus dans la liste (changé de contenu : son empreinte ?h= a changé) quitte le téléphone
      c.keys().then(function(ks){ ks.forEach(function(rq){ if(rq.url.indexOf(DOSSIER)>=0&&!ens[rq.url])c.delete(rq); }); }).catch(function(){}); }
    // d'abord compter ce qui est déjà là : l'anneau se peint une fois, juste
    return Promise.all(urls.map(function(u){ return c.match(u).then(function(r){ return !!r; },function(){ return false; }); }));
  }).then(function(la){
    var manquent=urls.filter(function(u,i){ return !la[i]; }), k=0; HORS.faits=HORS.total-manquent.length; peindreAvion();
    function ouvrier(){ if(arret||k>=manquent.length)return Promise.resolve(); var u=manquent[k++];
      return fetch(u,{cache:'reload'}).then(function(r){ if(!r.ok)throw new Error('http '+r.status); return c.put(u,r); })
        .then(function(){ HORS.faits++; peindreAvion(); return ouvrier(); },function(e){ arret=true; throw e; }); }
    return Promise.all([ouvrier(),ouvrier(),ouvrier(),ouvrier()]);
  }).then(function(){ HORS.enCours=false; HORS.etat=HORS.faits>=HORS.total?'pret':'erreur'; if(HORS.etat==='erreur')HORS.msg='Interrompu : connexion.'; peindreAvion(); },
  function(e){ HORS.enCours=false; HORS.etat='erreur';
    HORS.msg=(e&&e.name==='QuotaExceededError')?'Plus assez de place sur ton téléphone.':'Interrompu : connexion.'; peindreAvion(); });
}
function peindreAvion(){ if(!R)return; var p=HORS.total?HORS.faits/HORS.total:0, pret=HORS.etat==='pret', panne=HORS.etat==='erreur';
  R.querySelectorAll('.dz-avion').forEach(function(b){ b.classList.toggle('pret',pret); b.classList.toggle('erreur',panne); b.querySelector('.ok').textContent=panne?'!':'✓';
    b.querySelector('.av').setAttribute('stroke-dashoffset',String(100.5*(1-(pret?1:p)))); });
  if(E.feuille&&!E.feuille.hidden&&E.feuille.dataset.k==='avion')feuilleAvion(); }

/* ══ le son : UN lecteur pour tout l'écran ══ */
function liberer(){ if(SRC.blob){ try{ URL.revokeObjectURL(SRC.blob); }catch(e){} SRC.blob=''; } }
/* la source du texte affiché, préparée dès qu'il s'affiche : au toucher, elle est prête et le son part dans le geste même (iOS) */
function preparer(){ var g=++SRC.gen, t=texte(), u=t.son?abs(t.son):''; liberer(); SRC.src=''; SRC.pret=false;
  if(!u){ SRC.pret=true; return; }
  if(natif()||!window.caches){ SRC.src=u; SRC.pret=true; return; }
  var fini=function(src){ if(g!==SRC.gen)return; SRC.src=src; SRC.pret=true; if(SRC.attend){ SRC.attend=false; jouer(); } };
  caches.match(u).then(function(r){ return r?r.blob():null; }).then(function(b){ if(g!==SRC.gen)return; if(b){ SRC.blob=URL.createObjectURL(b); fini(SRC.blob); } else fini(u); },
    function(){ fini(u); });
}
function decharger(){ if(!A)return; try{ A.pause(); }catch(e){} if(F.charge){ A.removeAttribute('src'); try{ A.load(); }catch(e){} } F.charge=false; }
function jouer(){ if(!F.doua)return; try{ stopAudio(); }catch(e){}
  E.err.hidden=true;
  if(!texte().son){ erreur(); return; }
  if(!F.charge){ if(!SRC.pret){ SRC.attend=true; peindreJeu(); return; } A.src=SRC.src; F.charge=true; }
  var p=A.play(); if(p&&p.catch)p.catch(function(e){ if(!e||e.name==='AbortError')return; if(e.name==='NotAllowedError'){ F.suite=false; peindreTout(); peindreJeu(); return; } erreur(); });
  peindreJeu(); }
function couper(){ SRC.attend=false; if(A)try{ A.pause(); }catch(e){} F.suite=false; F.tour=1; }
function finEcoute(){ var f=fois();
  if(F.repeter&&f!==1&&(f===0||F.tour<f)){ F.tour++; peindreRep(); A.currentTime=0; var p=A.play(); if(p&&p.catch)p.catch(function(){}); return; }
  F.tour=1; peindreRep();
  if(F.suite){ if(F.i<F.doua.textes.length-1){ diapo(F.i+1); jouer(); } else arreterSuite(); } }
function fois(){ var f=texte().fois; return (F.suite&&f===0)?1:f; }        // « sans fin » s'écoute une fois dans la suite
function derniere(){ return F.i>0&&F.i===F.doua.textes.length-1; }
function lancerSuite(){ if(derniere())diapo(0); F.suite=true; peindreTout(); jouer(); }   // sur la dernière diapo, « Jouer tout » repart du début
function arreterSuite(){ F.suite=false; SRC.attend=false; if(A)try{ A.pause(); }catch(e){} F.tour=1; peindreRep(); peindreTout(); peindreJeu(); }
function erreur(){ if(A)try{ A.pause(); }catch(e){} E.err.textContent=fine(HORS.etat==='pret'?'Le son ne se charge pas.':'Le son ne se charge pas : vérifie ta connexion.'); E.err.hidden=false;
  F.suite=false; SRC.attend=false; peindreTout(); peindreJeu(); }

/* ══ l'écran ══ */
function monte(){
  if(R)return true;
  D=window.__alaqDouasDonnees; if(!D||!D.douas)return false;
  D.douas.forEach(function(d){ PAR[d.id]=d; });
  A=new Audio(); A.preload='auto';
  A.addEventListener('timeupdate',peindreTemps); A.addEventListener('loadedmetadata',peindreTemps);
  A.addEventListener('play',peindreJeu); A.addEventListener('pause',peindreJeu);
  A.addEventListener('ended',function(){ if(F.charge&&F.doua)finEcoute(); });
  A.addEventListener('error',function(){ if(F.charge&&F.doua&&A.getAttribute('src'))erreur(); });
  R=el('div'); R.id='douas';
  // la liste
  var tl=tete('Les douas','x',fermer); tl.classList.add('deux');
  var bt=el('button','dz-bascule'); bt.addEventListener('click',function(){ vue(E.vueK==='grille'?'moment':'grille',true); });
  tl.insertBefore(bt,tl.querySelector('.dz-avion')); E.bascule=bt;
  var eL=el('div','dz-ecran dz-liste'), sc=el('div','dz-scroll'); eL.append(tl,sc); E.lScroll=sc;
  var vG=el('div','dz-vue dz-grille'); D.douas.forEach(function(d){ var b=el('button','dz-carte'); b.appendChild(image(d)); b.appendChild(el('b',null,insec(d.titre)));
    b.addEventListener('click',function(){ ouvrirDoua(d.id); }); vG.appendChild(b); });
  var vM=el('div','dz-vue'); D.familles.forEach(function(f){ vM.appendChild(el('p','dz-fam',f[0]));
    f[1].forEach(function(id){ var d=PAR[id]; if(!d)return; var b=el('button','dz-ligne'), s=el('span'); s.appendChild(el('b',null,insec(d.titre)));
      if(d.textes.length>1)s.appendChild(el('small',null,pluriel(d.textes.length,'invocation')));
      b.append(image(d),s,svg(P.d)); b.addEventListener('click',function(){ ouvrirDoua(id); }); vM.appendChild(b); }); });
  sc.append(vG,vM); E.vues={grille:vG,moment:vM};
  // la fiche
  var eF=el('div','dz-ecran dz-fiche'); E.fTete=tete('','retour',fermerFiche); eF.appendChild(E.fTete);
  var fs=el('div','dz-scroll'); E.fScroll=fs;
  E.fImg=el('img','dz-img'); E.fImg.alt=''; E.fTitre=el('h3','dz-titre'); E.fSous=el('p','dz-sous'); E.fAr=el('p','dz-ar'); E.fAr.lang='ar'; E.fAr.dir='rtl';
  E.fPuces=el('div','dz-puces'); E.fFr=el('p','dz-fr'); E.fSrc=el('p','dz-src');
  fs.append(E.fImg,E.fTitre,E.fSous,E.fAr,E.fPuces,E.fFr,E.fSrc); eF.appendChild(fs);
  var pied=el('div','dz-pied'), nav=el('div','dz-nav');
  E.bPrec=fl(P.g,'Invocation précédente',function(){ aller(F.i-1); });
  E.cpt=el('span','dz-cpt'); E.bSuiv=fl(P.d,'Invocation suivante',function(){ aller(F.i+1); });
  E.bTout=el('button','dz-tout'); E.bTout.addEventListener('click',function(){ F.suite?arreterSuite():lancerSuite(); });
  nav.append(E.bPrec,E.cpt,E.bSuiv,E.bTout); E.nav=nav;
  var lect=el('div','dz-lect'); E.bPlay=el('button','dz-play');
  E.bPlay.addEventListener('click',function(){ if(SRC.attend||(F.charge&&!A.paused)){ SRC.attend=false; A.pause(); peindreJeu(); } else jouer(); });
  var pz=el('div','dz-piste-z'); E.piste=el('input','dz-piste'); E.piste.type='range'; E.piste.min=0; E.piste.max=1000; E.piste.value=0;
  E.piste.setAttribute('aria-label','Position de lecture');
  E.piste.addEventListener('input',function(){ if(F.charge&&isFinite(A.duration))A.currentTime=E.piste.value/1000*A.duration; else peindreTemps(); });
  E.temps=el('span','dz-temps'); pz.append(E.piste,E.temps);
  E.bRep=el('button','dz-rep'); E.bRep.addEventListener('click',function(){ F.repeter=!F.repeter; F.tour=1; peindreRep(); });
  lect.append(E.bPlay,pz,E.bRep); E.err=el('p','dz-err'); E.err.hidden=true;
  pied.append(nav,lect,E.err); eF.appendChild(pied);
  // glisser du doigt sur la fiche : la diapo suivante ou précédente
  var x0=null,y0=0;
  fs.addEventListener('pointerdown',function(e){ x0=e.clientX; y0=e.clientY; });
  fs.addEventListener('pointercancel',function(){ x0=null; });
  fs.addEventListener('pointerup',function(e){ if(x0===null||!F.doua)return; var dx=e.clientX-x0, dy=e.clientY-y0; x0=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy))aller(F.i+(dx<0?1:-1)); });
  E.voile=el('div','dz-voile'); E.voile.hidden=true; E.feuille=el('div','dz-feuille'); E.feuille.hidden=true;
  E.feuille.setAttribute('role','dialog');
  E.voile.addEventListener('click',fermerFeuille);
  R.append(eL,eF,E.voile,E.feuille); E.e={liste:eL,fiche:eF};
  document.body.appendChild(R);
  vue(lireVue(),false);
  window.addEventListener('online',function(){ if(R.classList.contains('on')&&HORS.etat==='erreur')lancerHors(); });
  return true;
}
function image(d){ if(!d.img)return el('div','dz-sans'); var im=el('img'); im.src=d.img; im.alt=''; im.loading='lazy'; im.decoding='async'; return im; }
function tete(titre,genre,f){ var t=el('div','dz-tete'), x=el('button','dz-x');
  if(genre==='x'){ x.textContent='✕'; x.setAttribute('aria-label','Fermer les douas'); } else { x.appendChild(svg(P.g)); x.setAttribute('aria-label','Retour à la liste'); }
  x.addEventListener('click',f); var h=el('h2',null,titre);
  var av=el('button','dz-avion'); av.setAttribute('aria-label','Mode avion');
  av.innerHTML='<svg class="anneau" viewBox="0 0 36 36" aria-hidden="true"><circle class="fd" cx="18" cy="18" r="16"/><circle class="av" cx="18" cy="18" r="16" stroke-dasharray="100.5" stroke-dashoffset="100.5"/></svg>';
  var pic=svg(P.avion); pic.setAttribute('class','pic'); av.appendChild(pic); av.appendChild(el('span','ok','✓'));
  av.addEventListener('click',function(){ if(HORS.etat==='erreur')lancerHors(); feuilleAvion(); });
  t.append(x,h,av); t._h=h; return t; }
function fl(d,lab,f){ var b=el('button','dz-fl'); b.appendChild(svg(d)); b.setAttribute('aria-label',lab); b.addEventListener('click',f); return b; }
function vue(k,choisie){ E.vueK=k; Object.keys(E.vues).forEach(function(n){ E.vues[n].hidden=(n!==k); });
  var autre=k==='grille'?'moment':'grille'; E.bascule.replaceChildren(svg(P[autre]));
  E.bascule.setAttribute('aria-label',autre==='grille'?'Afficher en grille':'Afficher par moment');
  if(choisie){ ecrireVue(k); E.lScroll.scrollTop=0; } }
function montrer(k){ if(k!=='liste')E.lY=E.lScroll.scrollTop;
  Object.keys(E.e).forEach(function(n){ E.e[n].hidden=(n!==k); });
  if(k==='liste'&&E.lY!=null)E.lScroll.scrollTop=E.lY; }

/* la feuille (le sens d'une étiquette, le mode avion) */
function ouvrirFeuille(k,titre,corps){ var f=E.feuille; f.replaceChildren(); f.dataset.k=k;
  var h=el('h3',null,titre), x=el('button',null,'✕'); x.setAttribute('aria-label','Fermer'); x.addEventListener('click',fermerFeuille); h.appendChild(x);
  f.appendChild(h); corps.forEach(function(n){ f.appendChild(n); }); f.setAttribute('aria-label',titre); f.hidden=false; E.voile.hidden=false; }
function fermerFeuille(){ if(!E.feuille)return; E.feuille.hidden=true; E.voile.hidden=true; E.feuille.dataset.k=''; }
function feuilleAvion(){ var c=[], p=HORS.total?Math.round(HORS.faits/HORS.total*100):0;
  if(HORS.etat==='pret')c.push(el('p',null,fine('Prêt : tous les sons des douas sont dans ton téléphone.')));
  else { c.push(el('p',null,HORS.etat==='erreur'?fine(HORS.msg):'Les sons des douas se rangent dans ton téléphone…'));
    if(HORS.total){ var b=el('div','dz-barre'), i=el('i'); i.style.width=p+'%'; b.appendChild(i); c.push(b); c.push(el('p','doux',p+' %')); }
    if(HORS.etat==='erreur'&&window.caches){ var r=el('button','dz-tout dz-reessayer','Réessayer'); r.addEventListener('click',lancerHors); c.push(r); } }
  ouvrirFeuille('avion','Mode avion',c); }
function feuilleTag(t){ var k=D.tags[t.tag]; if(!k)return; var c=[el('p',null,fine(k.sens))];
  if(t.div){ var p=el('p','doux'); mixte(p,fine(t.div.charAt(0).toUpperCase()+t.div.slice(1)+'.')); c.push(p); }
  ouvrirFeuille('tag',k.nom,c); }
function feuilleNote(n){ var p=el('p'); mixte(p,fine(n.texte)); ouvrirFeuille('note',fine(n.titre),[p]); }

/* ── la fiche ── */
function ouvrirDoua(id){ var d=PAR[id]; if(!d)return; F.doua=d; F.suite=false; F.repeter=true; E.fTete._h.textContent=d.cat;
  E.fImg.hidden=!d.img; if(d.img)E.fImg.src=d.img; E.fTitre.textContent=insec(d.titre); montrer('fiche'); diapo(0); E.fScroll.scrollTop=0; }
function fermerFiche(){ couper(); decharger(); SRC.gen++; liberer(); F.doua=null; fermerFeuille(); montrer('liste'); }
function diapo(k){ var d=F.doua, n=d.textes.length; F.i=Math.max(0,Math.min(n-1,k)); var t=d.textes[F.i];
  SRC.attend=false; decharger(); preparer();
  E.fSous.hidden=!t.titre; E.fSous.textContent=insec(t.titre||''); propositions(E.fAr,t.ar); E.fAr.classList.toggle('court',t.ar.replace(/[^\u0621-\u064A]/g,'').length<=9); E.fFr.hidden=!t.fr; mixte(E.fFr,fine(t.fr));
  E.fSrc.hidden=!t.src; E.fSrc.textContent=t.src?fine('Source : '+t.src):'';
  E.fPuces.replaceChildren();
  if(t.rep&&t.rep!=='1 fois'){ var r=el('span','dz-puce'); if(t.fois!==1||/\d/.test(t.rep.replace(/\b1 fois\b/,'')))r.appendChild(svg(P.boucle)); var s=el('span'); mixte(s,fine(t.rep)); r.appendChild(s); E.fPuces.appendChild(r); }
  if(t.tag&&D.tags[t.tag]){ var b=el('button','dz-puce tag-'+t.tag); b.textContent=D.tags[t.tag].nom; b.addEventListener('click',function(){ feuilleTag(t); }); E.fPuces.appendChild(b); }
  if(t.note){ var nb=el('button','dz-puce dz-puce-note'); nb.textContent=fine(t.note.nom); nb.addEventListener('click',function(){ feuilleNote(t.note); }); E.fPuces.appendChild(nb); }
  E.fPuces.hidden=!E.fPuces.children.length;
  E.nav.hidden=n<2; E.bPrec.disabled=F.i===0; E.bSuiv.disabled=F.i===n-1;
  E.cpt.textContent=(F.i+1)+' / '+n;
  F.tour=1; E.err.hidden=true; peindreRep(); peindreTout(); peindreJeu(); peindreTemps();
  // en changeant de diapo plus bas que l'image, on revient au début du texte, pas tout en haut
  if(E.fScroll.scrollTop>E.fImg.offsetHeight)E.fScroll.scrollTop=E.fImg.offsetHeight+10; }
function aller(k){ if(!F.doua||k<0||k>=F.doua.textes.length||k===F.i)return; diapo(k); if(F.suite)jouer(); }

function peindreJeu(){ if(!E.bPlay)return; var on=SRC.attend||(F.charge&&!A.paused); E.bPlay.replaceChildren(svg(on?P.pause:P.play));
  E.bPlay.setAttribute('aria-label',on?'Pause':'Écouter'); E.bPlay.disabled=!!(F.doua&&!texte().son); }
function peindreTemps(){ if(!F.doua)return; var t=texte(), du=F.charge&&isFinite(A.duration)?A.duration:t.d, ici=F.charge?A.currentTime:0;
  E.temps.textContent=fmt(ici)+' / '+fmt(du); E.piste.value=du?Math.round(ici/du*1000):0; }
function peindreRep(){ if(!F.doua)return; var f=texte().fois; E.bRep.hidden=f===1; if(f===1)return;
  E.bRep.setAttribute('aria-pressed',String(F.repeter)); E.bRep.replaceChildren(svg(P.boucle));
  var lib=!F.repeter?'1×':(F.charge&&F.tour>1)?(F.tour+' / '+(f===0?'∞':f)):(f===0?'∞':f+'×');
  lib.split('∞').forEach(function(m,k){ if(k)E.bRep.appendChild(el('span','inf','∞')); if(m)E.bRep.appendChild(document.createTextNode(m)); });
  E.bRep.setAttribute('aria-label',F.repeter?'Répéter '+(f===0?'sans fin':f+' fois')+' (touche pour une seule fois)':'Une seule fois (touche pour répéter)'); }
function peindreTout(){ if(!F.doua)return; E.bTout.hidden=F.doua.textes.length<2; E.bTout.classList.toggle('actif',F.suite);
  E.bTout.replaceChildren(svg(F.suite?P.stop:P.play),document.createTextNode(F.suite?'Arrêter':(F.i===0||derniere()?'Jouer tout':'Jouer la suite'))); }

/* le clavier (ordinateur) : Échap referme la feuille, puis la fiche, puis les douas ; les flèches changent de diapo */
function clavier(e){ if(!R||!R.classList.contains('on'))return;
  if(e.key==='Escape'){ e.preventDefault(); if(!E.feuille.hidden)fermerFeuille(); else if(F.doua)fermerFiche(); else fermer(); return; }
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&F.doua&&E.feuille.hidden&&!(e.target&&e.target.type==='range')){ e.preventDefault(); aller(F.i+(e.key==='ArrowRight'?1:-1)); } }

function ouvrir(id){ if(!monte())return false;   // id : une doua précise (une étape de la prière y mène), sinon la liste
  try{ stopAudio(); }catch(e){}
  if(F.doua)fermerFiche(); fermerFeuille(); montrer('liste'); E.lScroll.scrollTop=0;
  R.classList.add('on'); document.addEventListener('keydown',clavier);
  lancerHors(); peindreAvion(); if(typeof id==='string'&&PAR[id])ouvrirDoua(id); return true; }
function fermer(){ if(!R)return; if(F.doua)fermerFiche(); else couper(); fermerFeuille();
  R.classList.remove('on'); document.removeEventListener('keydown',clavier); }

window.__alaqDouas={ouvrir:ouvrir,fermer:fermer,
  get ouvert(){ return !!(R&&R.classList.contains('on')); },
  get hors(){ return {total:HORS.total,faits:HORS.faits,etat:HORS.etat}; }};
})();
