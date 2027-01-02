/* MODE ORDINATEUR — colonne droite : rang, série/cœurs, nom d'Allah, parole du jour, révisions.
   Lit l'état réel de l'app au runtime (rankFor et RANK_COLORS de constance.js, NOMS_ALLAH
   et dueReviewWords de revision.js, S de progression.js) — à l'appel, jamais au chargement. */
(function(){
  var PAROLES=[
    {ar:'أَحَبُّ الأَعْمَالِ إِلَى اللهِ أَدْوَمُهَا وَإِنْ قَلَّ', fr:'Les œuvres les plus aimées d’Allah sont les plus constantes, même petites.'},
    {ar:'مَنْ قَرَأَ حَرْفًا مِنْ كِتَابِ اللهِ فَلَهُ حَسَنَةٌ', fr:'Lire une seule lettre du Livre d’Allah vaut une bonne action, multipliée par dix.'},
    {ar:'اقْرَأْ', fr:'« Lis ! » — le premier mot révélé du Qor’an (sourate Al-ʿAlaq).'}
  ];
  function pick(arr){ try{ return arr[(new Date().getDate())%arr.length]; }catch(e){ return arr[0]; } }
  window.renderDeskRail=function(){
    var el=document.getElementById('deskrail');
    if(!el || typeof rankFor!=='function' || typeof S==='undefined') return;
    var r=rankFor(S.consScore||0), rank=r.rank||{ar:'',fr:''};
    var col=(typeof RANK_COLORS!=='undefined'&&RANK_COLORS[r.idx])?RANK_COLORS[r.idx]:'#D0870D';
    var lamp=lampeDivision(r.idx,34,cranDivision(today()));
    var due=0; try{ due=dueReviewWords().length; }catch(e){}
    var noms=[]; try{ noms=NOMS_ALLAH.filter(function(n){return wordReadable(n.ar,knownLetterSet());}); }catch(e){}
    var nom=noms.length?pick(noms):((typeof NOMS_ALLAH!=='undefined'&&NOMS_ALLAH.length)?NOMS_ALLAH[0]:null), par=pick(PAROLES);
    var hearts=(typeof HEARTS_MAX!=='undefined')?HEARTS_MAX:7;
    var h='';
    h+='<div class="dr-card dr-rank" onclick="try{showRank()}catch(e){}"><span class="lamp lant-wrap" style="--rangc:'+col+'">'+lamp+'</span><div style="flex:1"><div class="dr-rank-ar">'+rank.ar+'</div><div class="dr-rank-fr">'+rank.fr[0].toUpperCase()+rank.fr.slice(1)+'</div><div class="dr-prog"><i style="width:'+r.prog+'%"></i></div></div></div>';
    h+='<div class="dr-stats"><div><span class="dr-stx">'+icoImg('tb-epi','tbic')+' '+(S.streak||0)+'</span><small>série</small></div><div style="padding:0;display:grid"><button type="button" onclick="showHearts()" style="cursor:pointer;background:none;border:0;border-radius:inherit;color:inherit;font:inherit;padding:12px 8px"><span class="dr-stx">'+icoImg('tb-coeur','tbic')+' '+(S.hearts!=null?S.hearts:hearts)+'/'+hearts+'</span><small>Qatarāt</small></button></div></div>';
    if(nom) h+='<div class="dr-card"><div class="dr-h">Nom d’Allah</div><div class="dr-nom-ar">'+nom.ar+'</div><div class="dr-nom-fr">'+nom.fr+'</div></div>';
    h+='<div class="dr-card"><div class="dr-h">Parole du jour</div><div class="dr-parole-ar">'+par.ar+'</div><div class="dr-parole-fr">'+par.fr+'</div></div>';
    h+='<div class="dr-card"><div class="dr-h">À réviser</div><div class="dr-rev-n">'+due+' mot'+(due>1?'s':'')+'</div><button class="dr-rev-btn" onclick="showTab(\'reviser\')">Réviser</button></div>';
    el.innerHTML=h;
  };
  function hook(name){ var f=window[name]; if(typeof f==='function'){ window[name]=function(){ var x=f.apply(this,arguments); try{window.renderDeskRail();}catch(e){} return x; }; } }
  function boot(){ hook('showTab'); hook('refreshStats'); try{window.renderDeskRail();}catch(e){} }
  window.addEventListener('load', function(){ setTimeout(boot, 500); });
})();

/* ENTRÉE = « CONTINUER » (Myriam, 29/11 : « quand je tape sur entrée sur desktop »). Le bouton qui fait avancer, visible et
   au premier plan, est touché. ⛔ Liste fermée de libellés : jamais un achat, une suppression, ni un bouton caché derrière
   une fenêtre. Dans un champ de saisie, Entrée garde son sens (sauf le prénom de l'accueil, qui n'a pas d'action à lui) ;
   après une navigation par Tab, c'est le bouton qui a le focus. Capture : avant les exercices (un clic de souris laisse
   le focus sur leur élément, et Entrée le rejouerait). Banc : outils/verifier-entree.mjs */
(function(){
  var AVANCE=['CONTINUER','VÉRIFIER','VALIDER','SUIVANT','BADGE SUIVANT','TERMINER','J’AI COMPRIS','CORRIGER','COMMENCER','COMMENCER MA PREMIÈRE LEÇON','C’EST PARTI','C’EST PARTI !'];
  var parTab=false;
  function libelle(b){ return (b.textContent||'').replace(/[→›]/g,'').replace(/'/g,'’').replace(/\s+/g,' ').trim().toLocaleUpperCase('fr-FR'); }
  function devant(b){
    var r=b.getBoundingClientRect(); if(!r.width||!r.height)return false;
    var e=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    return !!e&&(e===b||b.contains(e));
  }
  document.addEventListener('pointerdown',function(){ parTab=false; },true);
  document.addEventListener('keydown',function(ev){
    if(ev.key==='Tab'){ parTab=true; return; }
    if(ev.key!=='Enter'||ev.defaultPrevented||ev.isComposing||ev.ctrlKey||ev.metaKey||ev.altKey||ev.shiftKey)return;
    var a=document.activeElement, saisie=!!a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    if(saisie&&a.id!=='obPrenomOnb')return;
    if(parTab&&!saisie&&a&&a!==document.body)return;
    var l=[].filter.call(document.querySelectorAll('button'),function(b){ return !b.disabled&&AVANCE.indexOf(libelle(b))>=0&&devant(b); });
    var b=l.filter(function(x){ return x.classList.contains('cta'); })[0]||l[0];
    if(!b)return;
    ev.preventDefault(); ev.stopPropagation();
    if(!ev.repeat)b.click();          // touche gardée enfoncée : un seul écran à la fois
  },true);
})();
