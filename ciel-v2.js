/* ═══ CIEL-V2 : bandeau à deux lignes, sommaire du parchemin, lanterne, portail ═══
   Bloc additif : il enveloppe renderHome et refreshStats, et remplace openSurahMenu. Il lit directement
   les liaisons lexicales globales des scripts classiques (S, UNITS, SOURATES ; RANK_COLORS et rankFor
   de constance.js). */
(function(){
'use strict';

/* ---------- 1. la lanterne : icône fixe, halo à la couleur du rang ---------- */
function poserLanterne(){
  var l=document.getElementById('st-lamp'); if(!l) return;
  var c='#D0870D';
  try{ c=RANK_COLORS[rankFor(S.consScore).idx]||c; }catch(e){}
  l.classList.add('lant-wrap');
  l.style.filter='';
  l.style.setProperty('--rangc', c);
  l.innerHTML=lampeDivision(rankFor().idx,32,cranDivision(today()));
}

/* ---------- 2. le bandeau : deux lignes, et le parchemin ---------- */
function dansAnNas(){ return !!(window.__alaqNas && window.__alaqNas.actif()); }
function nomSourate(){
  if(dansAnNas()) return 'AN-NĀS';
  try{ var SR=SOURATES[(typeof curSourate!=='undefined'?curSourate:0)]||SOURATES[0];
       return (SR.nom||'Al-Fātiḥa').toUpperCase(); }catch(e){ return 'AL-FĀTIḤA'; }
}
function phaseDe(U){ return U.ph || 'LECTURE'; }
function refaireBandeaux(){
  if(dansAnNas()) return;
  var B=window._homeBanners; if(!B||!B.length) return;
  var titre='CHAPITRE 1 : SOURATE <span class="uh-nobr">'+nomSourate()+'</span>';      /* le nom ne se coupe jamais au trait d'union (Myriam, 25/11) */
  for(var u=0;u<B.length;u++){
    var U=UNITS[u]; if(!U) continue;
    var lettres=(U.letters||[]).join(' ');
    /* une unité dit son sujet : ses lettres, sinon son court ; la phase n'est qu'un dernier recours
       (unités sans sujet). (journal : index.html · le bandeau affichait la phase) */
    var sujet = lettres
      ? 'Lettres <span class="uh-let">'+lettres+'</span>'
      : (U.court ? arEnveloppe(insecables(U.court),'uh-let')
                 : phaseDe(U).charAt(0)+phaseDe(U).slice(1).toLowerCase());
    B[u]={ top:titre,
      /* ⚠️ espace insécable avant le deux-points, sinon la 2de ligne s'ouvre sur « : ». L'espace qui suit
         reste sécable : c'est là seulement que le titre peut se plier. */
      title:'<span class="uh-l1">Unité '+U.no+'\u00A0: '+sujet+'</span>' };
  }
  var bn=document.getElementById('unitBanner');
  if(bn){ bn._filled=0; if(typeof setBanner==='function') setBanner(+bn.dataset.u||0); }
  var bu=document.querySelector('.unit-head .uh-burger');
  if(bu && !bu.querySelector('img'))
    bu.innerHTML='<img src="'+ico('tab-parchemin')+'" alt="">';
}

/* ---------- 3. le sommaire, deux niveaux : les unités, puis les chapitres ---------- */
var feuille=null, niveau='unites', origine;
function rosace(n, etat){
  /* la marque de fin de verset du muṣḥaf : huit lobes, le numéro au centre */
  var fait=(etat==='fait'), ici=(etat==='ici');
  var trait=(fait||ici)?'#E8A94F':'rgba(208,135,13,.45)', fond=fait?'#D0870D':'none', l='',k,a;
  for(k=0;k<8;k++){ a=k*Math.PI/4;
    l+='<circle cx="'+(19+Math.cos(a)*13.5).toFixed(1)+'" cy="'+(19+Math.sin(a)*13.5).toFixed(1)+
       '" r="3.1" fill="'+(fait?'#D0870D':'none')+'" stroke="'+trait+'" stroke-width="1.2"/>'; }
  return '<span class="sc-m"><svg viewBox="0 0 38 38" fill="none">'+l+
    '<circle cx="19" cy="19" r="10.5" fill="'+fond+'" stroke="'+trait+'" stroke-width="1.5"/>'+
    '</svg><b>'+n+'</b></span>';
}
function listeUnites(){
  var surNas=dansAnNas(), ligneNas='', bandeau=document.getElementById('unitBanner');
  var actuelle=surNas||!bandeau?-1:Number(bandeau.dataset.u);
  if(window.__alaqNas&&window.__alaqNas.disponible()){
    var nombre=0;
    for(var i=0;i<9;i++) if(S.done['U13-D'+i]) nombre++;
    var statut=nombre===9?'fait':'ici';
    ligneNas='<div class="sc-sep">LECTURE</div><button class="srow '+statut+'" type="button" data-nas="1"'+(surNas?' aria-current="step"':'')+'>'+
      rosace(1,statut)+'<span class="sc-x1">Unité 1 · <span class="ar" lang="ar" dir="rtl">ف ش ج خ ق</span></span>'+
      '<span class="sc-e">'+nombre+' / 9</span></button>';
  }
  var h='', phasePrec='', u, U, etat, cls, n, faits, k;
  for(u=0;u<UNITS.length;u++){
    U=UNITS[u];
    var ph=phaseDe(U);
    if(ph!==phasePrec){ h+='<div class="sc-sep">'+ph+'</div>'; phasePrec=ph; }
    n=discsFor(u).length; faits=0;
    for(k=0;k<n;k++) if(S.done[dkey(u,k)]) faits++;
    if(!U.ready){ etat='À VENIR'; cls=' off'; }
    else if(faits>=n){ etat=n+' / '+n; cls=' fait'; }
    else if(unitUnlocked(u)){ etat=faits+' / '+n; cls=' ici'; }
    else { etat='0 / '+n; cls=' off'; }
    h+='<button class="srow'+cls+'" type="button" data-u="'+u+'"'+(actuelle===u?' aria-current="step"':'')+'>'+
       rosace(U.no, cls.trim())+
       '<span class="sc-x1">Unité '+U.no+
         /* une unité dit son sujet : ses lettres, sinon son `court` — comme le bandeau (Myriam, LOT 5 du 12/12 : les unités 8 à 12
            n'avaient pas de titre dans ce menu) */
         ((U.letters&&U.letters.length)?' · <span class="ar">'+U.letters.join(' ')+'</span>'
           :(U.court?' · <span class="sc-suj">'+arEnveloppe(insecables(U.court),'ar')+'</span>':''))+
       '</span><span class="sc-e">'+etat+'</span></button>';
  }
  // Le chapitre actuel vient en premier. Depuis An-Nās, ne pas limiter le
  // choix à l’unique unité publiée. L'autre sourate reste identifiée par son nom.
  if(!ligneNas)return h;
  return surNas
    ? ligneNas+'<h3 class="sc-chap">Sourate Al-Fātiḥa</h3>'+h
    : h+'<h3 class="sc-chap">Sourate An-Nās</h3>'+ligneNas;
}
function prochaineEtape(){
  for(var i=0;i<12;i++){
    var U=UNITS[i];
    if((i===11||(U&&U.ready&&U.letters&&U.letters.length))&&!unitValidated(i))return 'Termine le bilan de l’unité '+(i+1)+' d’Al-Fātiḥa.';
  }
  return 'Termine Al-Fātiḥa pour obtenir le livre de la Halte.';
}
function listeChapitres(){
  var h='', k, P, ici;
  for(k=0;k<SOURATE_PLAN.length && k<14;k++){
    P=SOURATE_PLAN[k];
    var actif=dansAnNas() ? P.no===114 : P.idx===0;
    ici=P.idx===0 || (P.no===114 && window.__alaqNas && window.__alaqNas.disponible());
    var verrou=!ici&&P.no===114;
    h+='<button class="srow'+(ici?' ici':' off')+'" type="button" data-c="'+k+'"'+(actif?' aria-current="true"':'')+(ici?'':' disabled aria-disabled="true"')+'>'+
       '<span class="cnum">'+P.no+'</span>'+
       '<span class="sc-x1">'+P.nom+' <span class="ar" lang="ar" dir="rtl">'+P.ar+'</span>'+
       (verrou?'<span class="sc-aide">'+prochaineEtape()+'</span>':'')+'</span>'+
       (ici?'<span class="sc-voir">'+(actif?'Voir les unités':'Ouvrir')+' <span aria-hidden="true">›</span></span>':
       verrou?'':'<span class="sc-e">À VENIR</span>')+'</button>';
  }
  return h;
}
function dessinerFeuille(garder){
  var t=document.getElementById('scT'), c=document.getElementById('scList');
  if(!t||!c) return;
  var chap=niveau==='chapitres';
  var titre=chap?'Les sourates':(dansAnNas()?'Sourate An-Nās':'Sourate Al-Fātiḥa');
  var action=chap?'Retour aux unités':'Changer de sourate';
  t.innerHTML='<span><strong>'+titre+'</strong><span class="sc-action">'+action+'</span></span><i aria-hidden="true"></i>';
  t.setAttribute('aria-label',titre+' · '+action);
  t.closest('.sc-in').setAttribute('aria-label',chap?'Choisir une sourate':'Choisir une unité');
  var html=chap?listeChapitres():listeUnites();
  if(!garder||c._contenu!==html){c.innerHTML=html;c._contenu=html;}
  if(!garder)t.closest('.sc-in').scrollTop=0;
}
function ouvrirFeuille(chapitres){
  window.__alaqReprise?.annuler();
  origine=document.activeElement;
  if(!feuille){
    feuille=document.createElement('div'); feuille.id='sommCiel';
    feuille.innerHTML='<div class="sc-bg" data-fermer="1"></div><div class="sc-in" role="dialog" aria-modal="true">'+
      '<div class="sc-h"><button class="sc-t" id="scT" type="button"></button>'+
      '<button class="sc-x" type="button" data-fermer="1" aria-label="Fermer">✕</button></div>'+
      '<div id="scList"></div></div>';
    document.body.appendChild(feuille);
    feuille.addEventListener('keydown',function(e){
      if(e.key==='Escape'){ e.preventDefault(); fermerFeuille(); return; }
      if(e.key!=='Tab')return;
      var touches=feuille.querySelectorAll('button:enabled'), premier=touches[0], dernier=touches[touches.length-1];
      if(e.shiftKey&&e.target===premier){ e.preventDefault(); dernier.focus(); }
      else if(!e.shiftKey&&e.target===dernier){ e.preventDefault(); premier.focus(); }
    });
    feuille.addEventListener('click', function(e){
      if(e.target.getAttribute && e.target.getAttribute('data-fermer')){ fermerFeuille(); return; }
      var r=e.target.closest('.srow'); if(!r) return;
      if(r.disabled) return;
      if(r.getAttribute('data-c')!==null){
        var chapitre=SOURATE_PLAN[+r.dataset.c], nas=window.__alaqNas;
        if(chapitre.no===114 && nas && nas.disponible()){
          if(dansAnNas()){ niveau='unites'; dessinerFeuille(); return; }
          fermerFeuille(); nas.ouvrir(); return;
        }
        if(chapitre.idx!==0) return;
        if(dansAnNas()){ fermerFeuille(); nas.fatiha(); return; }
        niveau='unites'; dessinerFeuille(); return;
      }
      fermerFeuille();
      if(r.dataset.nas){
        if(!dansAnNas())window.__alaqNas.ouvrir();
        else window.scrollTo({top:0,behavior:'instant'});
        return;
      }
      // Le choix explicite prime sur le recentrage automatique au retour à l'accueil.
      _homeFocusPending=false;
      clearTimeout(_homeFocusTimer);
      if(dansAnNas())window.__alaqNas.fatiha();
      allerAUnite(Number(r.dataset.u));
    });
    document.getElementById('scT').addEventListener('click', function(){
      niveau=(niveau==='unites')?'chapitres':'unites'; dessinerFeuille();
    });
  }
  niveau=chapitres?'chapitres':'unites';
  feuille.classList.add('on'); dessinerFeuille();
  document.getElementById('scT').focus({preventScroll:true});
}
function fermerFeuille(){
  if(feuille)feuille.classList.remove('on');
  if(origine&&origine.isConnected)origine.focus({preventScroll:true});
  origine=null;
}
function allerAUnite(u){
  var sec=document.querySelector('#home .unit-sec[data-u="'+u+'"]'); if(!sec) return;
  setBanner(u);
  if(u===0){window.scrollTo({top:0,behavior:'instant'});return;}
  var haut=document.getElementById('unitBanner');
  var bas=haut?(parseFloat(getComputedStyle(haut).top)||0)+haut.offsetHeight:96;
  var y=sec.getBoundingClientRect().top+window.pageYOffset-bas;
  window.scrollTo({top:Math.max(0,y),behavior:'instant'});
}

/* ---------- 4. le portail : la fin de la sourate ---------- */
function poserPortail(){
  if(dansAnNas()) return;
  var home=document.getElementById('home'); if(!home) return;
  if(document.getElementById('portail')) return;
  var d=document.createElement('div'); d.id='portail';
  d.innerHTML='<div class="pt-cadre"><div class="pt-jour">'+
      '<div class="pt-clarte"></div><div class="pt-v g"></div><div class="pt-v d"></div>'+
    '</div></div><div class="pt-seuil"></div>';
  home.appendChild(d);
  d.addEventListener('click', function(){
    if(d.classList.contains('verrouille') || d.classList.contains('ouvert')) return;
    d.classList.add('ouvert');
    setTimeout(ouvrirHalte, 820);
  });
  majPortail();
}
function ouvrirHalte(){
  if(dansAnNas() || !document.getElementById('portail')) return;
  /* le film de la naissance (src/film/, un module : atteint À L'APPEL, jamais capturé) ; la porte se rend quand il se ferme.
     (journal : src/film · le film remplace l'écran « La halte ») */
  var p=document.getElementById('portail'), R=window.__alaqRecit;
  if(R&&typeof R.ouvrir==='function'){ R.ouvrir({quandFerme:function(){ if(p) p.classList.remove('ouvert'); }}); return; }
  if(p) p.classList.remove('ouvert');
  try{ toast('Le récit n’est pas encore chargé — recharge la page'); }catch(e){}
}

/* Le portail reste éteint tant que le parcours de la sourate n'est pas achevé. */
function majPortail(){
  if(dansAnNas()) return;
  var d=document.getElementById('portail'); if(!d) return;
  /* chaque unité prête de la Fātiḥa qui a des lettres doit être validée : tout le parcours, pas la seule dernière unité.
     ⚠️ verrouille porte aussi pointer-events:none. (journal : index.html · le portail de la Fātiḥa) */
  var reste=[], u;
  for(u=0;u<UNITS.length;u++){
    var U=UNITS[u];
    if(!uniteDeLaFatiha(U)||!U.ready||!U.letters||!U.letters.length) continue;
    var ok=false; try{ ok=unitValidated(u); }catch(e){}
    if(!ok) reste.push(U.no);
  }
  /* ⛔ la porte ne s'ouvre qu'avec le DERNIER disque (le 9ᵉ) de l'unité 12, la mémorisation (Myriam, 21/11) : UNITS[11].
     Tant que l'unité 12 n'est pas livrée, ses disques ne se valident pas : la porte reste fermée. */
  var u12=false; try{ u12=unitValidated(11); }catch(e){}
  var fini=(reste.length===0&&u12);
  d.classList.toggle('verrouille', !fini);
  d.setAttribute('aria-disabled', fini?'false':'true');
  d.title = fini ? 'La halte' : ('Termine le parcours de la Fātiḥa — il reste l\u2019unité '+(reste.length?reste[0]:12));
}

/* ---------- greffes ---------- */
['renderHome','refreshStats'].forEach(function(nom){
  var avant=window[nom]; if(typeof avant!=='function') return;
  window[nom]=function(){
    var r=avant.apply(this,arguments);
    try{ if(nom==='renderHome'){ refaireBandeaux(); poserPortail(); majPortail(); if(feuille&&feuille.classList.contains('on'))dessinerFeuille(true); } else poserLanterne(); }catch(e){}
    return r;
  };
});
/* le parchemin ouvre le sommaire — c'est le bouton qui appelait le menu des sourates */
window.openSurahMenu=function(chapitres){ ouvrirFeuille(chapitres===1); };
window.__ciel2={lanterne:poserLanterne, feuille:ouvrirFeuille, portail:poserPortail, bandeaux:refaireBandeaux, majPortail:majPortail};
try{ poserLanterne(); refaireBandeaux(); poserPortail(); }catch(e){}
})();
