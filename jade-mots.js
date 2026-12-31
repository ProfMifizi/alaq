/* Jade · révision de vocabulaire. Les décisions de palier et les crédits
   restent dans revision.js (finishReview) et le lecteur des disques. */
(function(){
'use strict';
let enCours=null, retourAttendu=null;
const jourEnCours=()=>today();
const uid=()=>typeof CLOUD==='undefined'?'':CLOUD.user?.id||'';
const estProfil=p=>p.etat===S&&p.uid===uid();
const nb=n=>n+(n===1?' mot':' mots');
const periodeDe=r=>REV_INT[Math.min(r.n-1,REV_INT.length-1)];
// On retrouve la journée du dernier passage à partir de la date déjà écrite
// par finishReview. Pas de second compteur de progression ni d'admission.
function faits(pool,t){
  return pool.filter(m=>{
    const r=S.rev[m.w];
    return r?.n>0&&r.next===_addDays(t,periodeDe(r));
  }).length;
}
function dus(){return dueReviewWordsAt(jourEnCours(),revIntakeLeft())}
const cleAr=w=>String(w).normalize('NFC').replace(/[ً-ٰٟ]/gu,'');
const equivalents=[['la nuit','une nuit noire'],['toi','c’est toi'],['un roi','souverain'],['main','une main droite']];
function acceptions(fr){
  return String(fr).toLocaleLowerCase('fr').replace(/\s*\([^)]*\)/g,'').split(/[,;/]/)
    .map(x=>x.trim().replace(/^de l[’']/,'').replace(/[ !?.]+$/,'')).filter(Boolean);
}
function proche(a,b){
  if(memeSens(a,b))return true;
  const autres=acceptions(b);
  return acceptions(a).some(x=>autres.some(y=>memeSens(x,y)||equivalents.some(g=>g.includes(x)&&g.includes(y))));
}
function distincts(candidats,deja=[],max=REVIEW_CAP){
  const retenus=deja.slice(),ajouts=[],formes=new Set(deja.map(m=>cleAr(m.w)));
  for(const m of candidats){
    if(ajouts.length>=max)break;
    const k=cleAr(m.w);
    if(formes.has(k)||retenus.some(w=>proche(m.fr,w.fr)))continue;
    formes.add(k);retenus.push(m);ajouts.push(m);
  }
  return ajouts;
}
function plan(){
  const pool=allReviewWords(),file=dus(),fait=faits(pool,jourEnCours());
  const objectif=Math.min(REVIEW_CAP,fait+file.length);
  const nombre=fait<objectif?objectif-fait:REVIEW_CAP;
  // Conserver toutes les échéances. Deux homographes ou synonymes proches
  // ne sont jamais proposés ensemble. L'autre reste disponible au tour suivant.
  const cibles=distincts(file,[],nombre);
  const n=S.hearts>0&&cibles.length?cibles.length:cibles.length+distincts(pool,cibles,REVIEW_CAP-cibles.length).length;
  return {pool,file,cibles,stat:{dus:file.length,faits:fait,objectif,eau:S.hearts,
    gain:Math.min(HEARTS_MAX-S.hearts,S.bigNext||S.hearts<=0?3:1),n,badge:objectif-fait,appris:pool.length}};
}
function etat(){return plan().stat}
function agenda(){
  const {pool,file,cibles}=plan(),aujourdhui=_dayNum(jourEnCours());
  const rang=new Map(file.map((m,i)=>[m.w,i+REVIEW_CAP]));
  cibles.forEach((m,i)=>rang.set(m.w,i));
  return pool.map(m=>{
    const r=S.rev[m.w],gap=r?_dayNum(r.next)-aujourdhui:null;
    return {w:m.w,fr:m.fr,jours:rang.has(m.w)?0:gap,retard:gap<0?-gap:0,palier:r?.n||0,
      choisi:rang.get(m.w)<REVIEW_CAP,rang:rang.get(m.w)??Infinity};
  }).sort((a,b)=>(a.jours??Infinity)-(b.jours??Infinity)||a.rang-b.rang);
}
function qcm(m,pool){
  return mcq({prompt:'Que veut dire ce mot ?',glyph:m.w,glyphLinear:true,audio:m.w,
    graded:true,answer:m.fr,revWord:m.w,options:frOptions(pool,m)});
}
function ecriture(w,audio){
  return {type:'assemble',w,graded:true,fromFr:!audio||!aLeSon(w.w),revWord:w.w};
}
function associer(mots,audio){
  const audioSens=!!audio&&mots.every(m=>aLeSon(m.w));
  return {type:'match',graded:false,audioSens,pairs:mots.map(({w,fr})=>
    audioSens?{ar:w,w,fr,prise:SONS[w]}:{ar:w,w,fr})};
}
function programme(p,pool,format){
  const mots=p.liste,impair=!!((S.nrev||0)%2);
  if(format==='texte'||format==='audio'){
    if(mots.length<2)return [];
    return [associer(mots,format==='audio')];
  }
  const choix=distincts(pool,mots,Infinity);
  const lexique=mots.concat(choix);
  if(format==='quiz')return mots.map(m=>qcm(m,lexique));
  if(format==='ecriture')return mots.map((m,i)=>ecriture(m,i%2===0));
  const file=[];
  if(mots.length>1&&format==='mix')file.push(associer(mots,impair));
  const chrono=chronoRevision(mots,lexique);
  chrono.secondes=20;file.push(chrono);
  if(format==='mix'){
    for(const m of mots)if(revPalier(m)===3)file.push(qcm(m,lexique));
    const solide=mots.find(m=>revPalier(m)>=REV_ECRIT_DES);
    if(solide)file.push(ecriture(solide,!impair));
  }
  if(p.recharge){
    // L'écran natif garde sa propre note et son rattrapage. En recharge
    // seulement, faire rencontrer chaque mot resté hors du temps imparti.
    const suivi=suiviChrono.get(chrono),fin=suivi.terminer;
    suivi.terminer=function(resultat){
      fin.call(this,resultat);
      if(enCours!==p)return;
      const prevus=new Set(file.map(m=>m.revWord));
      for(const m of mots)if(p.notes[m.w]===undefined&&!prevus.has(m.w))file.push(qcm(m,lexique));
    };
  }
  return file;
}
function reviser(format='mix',lecon=null){
  if(enCours||document.getElementById('player')?.classList.contains('on')||!lecteurPret())return false;
  const {pool,file,cibles}=plan();
  if(!pool.length){toast('Termine d’abord la leçon « Lire des mots » pour débloquer la révision.');return false}
  const recharge=S.hearts<=0;
  if(recharge||file.length||!['texte','audio','quiz','binaire','ecriture'].includes(format))format='mix';
  const libres=format==='ecriture'?pool.filter(m=>revPalier(m)>=REV_ECRIT_DES):pool;
  const complement=(recharge||!cibles.length)?distincts(shuffle(libres),cibles,REVIEW_CAP-cibles.length):[];
  const p={etat:S,uid:uid(),date:jourEnCours(),liste:shuffle(cibles.concat(complement)),
    cibles:new Set(cibles.map(m=>m.w)),recharge,lecon,avant:file.length,depart:S.hearts,notes:{}};
  if(!p.liste.length){toast('L’écriture se débloque au quatrième palier.');return false}
  const q=programme(p,pool,format);
  if(!q.length){toast('Il faut deux mots différents pour jouer.');return false}
  fermerFeuille();stopAudio({ecran:true});
  enCours=p;retourAttendu=null;
  QCTX=null;GRAMSES=null;RECHARGE=false;REVSES=p.notes;REVFREE=!p.cibles.size;
  window._vfPct=null;window._vfGraines=0;
  if(q.length===1&&q[0].type==='match'){
    // Le tableau seul est un jeu libre. Le tableau d'échauffement reste neutre.
    const noter=e=>{if(enCours===p&&!e.detail)p.fauteLibre=true};
    document.addEventListener('alaq:paire',noter);
    p.retirer=()=>document.removeEventListener('alaq:paire',noter);
    p.pairesSeules=true;
  }
  launchQuranReview(q);
  // launchQuranReview partage le rendu et déduit normalement le type d'une
  // séance du Coran. Les graines de cette file relèvent du vocabulaire.
  SYNC.poseKind('vocab');
  total=q.reduce((n,st)=>n+(st.graded?(st.weight||1):0),0);
  backTo='jade-mots';
  return true;
}
function avantFin(){
  if(backTo==='jade-stylo'&&stylo){quitDisque(false);return false}
  if(backTo!=='jade-mots')return;
  const p=enCours;
  if(!p)return;
  p.retirer?.();
  const touches=p.liste.filter(m=>p.pairesSeules||typeof p.notes[m.w]==='boolean');
  const encore=new Set(dus().map(m=>m.w));
  if(!estProfil(p)||p.date!==jourEnCours()||p.recharge!==(S.hearts<=0)||
     [...p.cibles].some(k=>!encore.has(k))||!touches.length||
     (p.recharge&&touches.length!==p.liste.length)){
    quitDisque(false);
    toast(touches.length?'La séance a changé. Relance la révision.':'Aucun mot noté. Tes rappels restent inchangés.');
    return false;
  }
  if(p.fauteLibre)wrongCount++;
  p.nonVus=p.liste.length-touches.length;p.liste=touches;
  p.erreurs=new Set(touches.filter(m=>p.notes[m.w]===false).map(m=>m.w));
  // Les compléments de recharge et les jeux libres ne consomment jamais
  // une place d'admission, et ne repoussent jamais un rappel à venir.
  REVSES=Object.fromEntries(touches.filter(m=>p.cibles.has(m.w)).map(m=>[m.w,p.notes[m.w]]));
  REVFREE=!Object.keys(REVSES).length;
  if(p.recharge)S.bigNext=1;
  p.terminee=true;
}
function apresFin(){
  const p=enCours;
  if(backTo!=='jade-mots'||!p?.terminee)return;
  enCours=null;
  if(!estProfil(p))return;
  p.gain=S.hearts-p.depart;p.restant=dus().length;
  p.dates=new Map(p.liste.filter(m=>p.cibles.has(m.w)).map(m=>[m.w,S.rev[m.w]?.next]));
  if(p.recharge&&window.__alaqPuits?.bilanJade){
    window.__alaqPuits.bilanJade(p);
    if(p.lecon){backTo=null;return}
  }
  retourAttendu=p;
}
function retour(){
  if(backTo==='jade-stylo'&&stylo){
    const bouton=stylo;stylo=null;backTo=null;
    if(bouton.isConnected)bouton.focus({preventScroll:true});
    else window.jadeRetourPuits?.();
    return true;
  }
  if(backTo!=='jade-mots')return false;
  enCours?.retirer?.();enCours=null;
  const p=retourAttendu;
  retourAttendu=null;backTo=null;
  if(window.jadeRetourPuits)window.jadeRetourPuits();
  else showTab('reviser','vocab');
  if(p&&!p.recharge&&estProfil(p))bilan(p);
  return true;
}

// Le stylo prépare la même étape que le disque d'écriture. La fermeture
// retrouve le filtre et le défilement d'origine sans créditer une mini-leçon.
let stylo=null;
function ecrire(m,bouton){
  if(!lecteurPret()||enCours||stylo||!m?.w)return;
  fermerFeuille();stopAudio({ecran:true});
  stylo=bouton;
  RECHARGE=false;REVSES=null;REVFREE=true;QCTX=null;GRAMSES=null;
  launchQuranReview([ecriture(m,false)]);
  backTo='jade-stylo';
}
const icones={
  calendrier:'M4 5H20V21H4ZM8 3V7M16 3V7M4 10H20M8 14H9M13 14H14M8 17H9',
  livre:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  loupe:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15L21 21',
  bas:'M6 9L12 15L18 9',fermer:'M6 6L18 18M18 6L6 18',
  prec:'M15 6L9 12L15 18',suiv:'M9 6L15 12L9 18',ok:'M4 12L10 18L20 6',
  aide:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0M9 9Q9 6 12 6Q15 6 15 9Q15 11 13 12Q12 12 12 14M12 17H12.1'
};
function ic(n){return '<svg class="jm-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icones[n]+'"/></svg>'}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const arabe=w=>'<bdi lang="ar" dir="rtl">'+esc(w)+'</bdi>';
const norm=s=>String(s).normalize('NFKD').toLocaleLowerCase('fr').replace(/[\p{M}ـ]/gu,'').replace(/[’']/g,"'").trim();
const ligneJour=j=>j===null?'En attente':j===0?'À revoir aujourd’hui':j===1?'À revoir demain':'Dans '+j+' jours';
const periodes=[
  ['Mes mots',()=>true,'Toutes les dates'],
  ['Aujourd’hui',j=>j===0,'À revoir aujourd’hui'],
  ['D’ici 7 jours',j=>j>0&&j<=7,'De demain au 7ᵉ jour'],
  ['Plus tard',j=>j>7,'Après le 7ᵉ jour'],
  ['En attente',j=>j===null,'Avant le premier rappel']
];
let feuille=null;
function fermerFeuille(){
  if(!feuille)return;
  const d=feuille;feuille=null;d.close();d.remove();stopAudio();
}
function dialogue(titre,html,action){
  fermerFeuille();stopAudio();
  const d=feuille=document.createElement('dialog');
  d.className='jm-dialog';d.setAttribute('aria-labelledby','jm-titre');
  d.innerHTML='<header><h2 id="jm-titre">'+esc(titre)+'</h2><button type="button" aria-label="Fermer" data-jm="fermer">'+ic('fermer')+'</button></header><div class="jm-corps">'+html+'</div>';
  d.onclick=e=>{
    const b=e.target.closest('button[data-jm]');
    if(b&&b.dataset.jm!=='fermer')action(b.dataset.jm,b);
    else if(b||e.target===d)fermerFeuille();
  };
  d.onclose=()=>{if(d===feuille){feuille=null;stopAudio()}d.remove()};
  document.body.append(d);d.showModal();return d;
}
function explication(){
  const a=agenda(),mots=a.filter(m=>m.choisi),attente=a.filter(m=>m.jours===null).length;
  dialogue('Le choix des mots','<h3>'+(mots.length?'Ta prochaine série':'Tes rappels sont à jour')+'</h3>'+
    '<p>La série suit ton calendrier de révision. À date égale, les mots les moins maîtrisés passent en premier. Les mots qui se ressemblent sont séparés pour éviter les confusions.</p>'+
    mots.map(m=>'<div class="jm-rang">'+arabe(m.w)+'<span>'+(!m.palier?'Première révision':m.retard?m.retard+' j de retard':'Aujourd’hui')+'</span><b>'+(m.palier?'Palier '+Math.min(REV_INT.length,m.palier):'')+'</b></div>').join('')+
    '<p>Au fil des réussites, un mot revient après 1, 3, 7, 14 puis 30 jours. Un mot manqué revient dès demain.</p>'+
    (attente?'<p>'+nb(attente)+' en attente de première révision. Jusqu’à sept nouveaux mots entrent chaque jour.</p>':'')+
    '<button type="button" data-jm="revision" class="jm-primaire">'+(mots.length?'Réviser maintenant':'M’entraîner')+'</button>',()=>reviser());
}
function bilan(p){
  const r=etat(),libre=!p.dates.size;
  const titre=libre?'Bien joué !':!r.dus?'Tu es à jour !':r.badge?'Tu progresses !':r.faits===r.objectif?'Objectif atteint !':'Série terminée !';
  const n=libre?p.liste.length:r.faits;
  dialogue('Ma révision','<div class="jm-bravo"><h3>'+titre+'</h3>'+nb(n)+(libre?' en entraînement libre.':' revu'+(n>1?'s':'')+' aujourd’hui.')+
    (p.nonVus?'<div>'+nb(p.nonVus)+(p.nonVus===1?' reste':' restent')+' à revoir.</div>':'')+'</div>'+
    '<h3>'+(libre?'Les mots du jeu':'Mes prochains rappels')+'</h3>'+
    (libre?'<p>Tes dates de révision restent les mêmes.</p>':p.erreurs.size?'<p>Les mots manqués sont à revoir dès demain.</p>':'')+
    p.liste.map(({w,fr},i)=>{
      const jours=p.dates.has(w)?_dayNum(p.dates.get(w))-_dayNum(p.date):null;
      return '<button type="button" data-jm="'+i+'" class="jm-revoir" '+(aLeSon(w)?'':'disabled')+'>'+
        (aLeSon(w)?spkSVG():'')+arabe(w)+'<span>'+esc(fr)+'</span><small>'+(jours===null?'Libre':jours===1?'Demain':'Dans '+jours+' j')+'</small></button>';
    }).join('')+
    '<div class="jm-suite"><button type="button" data-jm="fermer" class="jm-primaire">Retour au Puits</button>'+
    '<button type="button" data-jm="suite">'+(r.dus?'Encore '+nb(r.n):'Jouer librement')+'</button></div>',
    (k,b)=>{if(k==='suite')reviser();else spkAudio(p.liste[+k].w,b.querySelector('.spk'))});
}
function jeux(el){
  const r=etat();
  el.replaceChildren();
  if(!r.appris||r.dus||!r.eau)return;
  const lignes=[['texte','Associer',jadeDessin.oasis.coin('cards')],['audio','Écouter',spkSVG()],['quiz','Quiz',jadeIllustration('card')],['binaire','Oui / Non',ic('ok')],['ecriture','Écrire',jadeIllustration('pencil')]];
  el.innerHTML='<section class="jm-jeux"><h3>Choisir un jeu <small>Sans changer les rappels</small></h3><div>'+
    lignes.map(([k,t,i])=>'<button type="button" data-jm-jeu="'+k+'">'+i+'<span>'+t+'</span></button>').join('')+'</div></section>';
  el.querySelectorAll('[data-jm-jeu]').forEach(b=>b.onclick=()=>reviser(b.dataset.jmJeu));
}
function afficher(el){
  const liste=agenda();
  if(!liste.length){
    el.innerHTML='<p class="jm-vide">Tes mots apparaîtront ici après la leçon « Lire des mots ».</p>';return;
  }
  let periode=0,pages={},ouverts=new Set(),groupes=[];
  const point='<i class="jm-point" aria-label="Prochaine série"></i>';
  const titre='Chercher en français ou en arabe';
  el.innerHTML='<div class="jm-libres"></div><section class="jm-mots">'+
    '<div class="jm-outils"><div class="jm-nav"><button type="button" data-jm="filtre" aria-label="Filtrer par date"></button>'+
    '<button type="button" data-jm="plier">Tout déplier</button></div><div class="jm-champ">'+ic('loupe')+
    '<input type="search" dir="auto" autocomplete="off" placeholder="'+titre+'" aria-label="'+titre+'">'+
    '<button type="button" hidden aria-label="Effacer la recherche" data-jm="effacer">'+ic('fermer')+'</button></div></div>'+
    '<div class="jm-liste" role="region" aria-label="Mots par date de rappel"></div></section>';
  jeux(el.firstElementChild);
  const zone=el.querySelector('.jm-mots'),champ=zone.querySelector('input'),contenu=zone.querySelector('.jm-liste');
  const filtre=zone.querySelector('[data-jm=filtre]'),plier=zone.querySelector('[data-jm=plier]');
  const remonter=()=>zone.scrollIntoView({block:'start'});
  function rendre(){
    const mot=norm(champ.value);
    champ.nextElementSibling.hidden=!champ.value;
    filtre.innerHTML=periodes[periode][0]+ic('bas');
    const parJour=new Map();
    liste.forEach((m,i)=>{
      if(!periodes[periode][1](m.jours)||mot&&!norm(m.w+' '+m.fr).includes(mot))return;
      const jour=String(m.jours);
      if(!parJour.has(jour))parJour.set(jour,[]);
      parJour.get(jour).push(i);
    });
    groupes=Array.from(parJour.keys());
    plier.hidden=!groupes.length;
    plier.textContent=groupes.some(k=>ouverts.has(k))?'Tout replier':'Tout déplier';
    contenu.innerHTML=groupes.map(k=>{
      const ids=parJour.get(k),j=liste[ids[0]].jours,fin=Math.ceil(ids.length/7),p=Math.min(fin-1,pages[k]||0);
      const ouvert=ouverts.has(k);
      const tete='<button type="button" data-jm="jour" data-date="'+k+'" class="jm-jour'+(j===0?' jm-aujourdhui':'')+'" aria-expanded="'+ouvert+'" aria-controls="jm-date-'+k+'">'+
        ic(j===null?'livre':'calendrier')+'<span>'+ligneJour(j)+'</span><b>'+ids.length+'</b>'+ic('bas')+'</button>';
      let h='';
      if(ouvert){
        if(j===null)h+='<p>Jusqu’à sept nouveaux mots entrent en révision chaque jour.</p>';
        if(j===0&&!mot&&!p)h+='<button type="button" class="jm-aide" data-jm="ordre">'+point+' Ma prochaine série '+ic('aide')+'</button>';
        h+=ids.slice(p*7,p*7+7).map(i=>{
          const m=liste[i],son=aLeSon(m.w);
          return '<div class="jm-mot" data-i="'+i+'"><button type="button" data-jm="lire" '+(son?'aria-label="Écouter · '+esc(m.fr)+'"':'disabled')+'>'+
          (son?'<span class="jm-audio">'+spkSVG()+'</span>':'')+'<span class="jm-sens">'+arabe(m.w)+'<span>'+esc(m.fr)+'</span></span></button>'+
          (m.choisi?point:'')+'<button type="button" data-jm="ecrire" aria-label="Écrire · '+esc(m.fr)+'">'+jadeIllustration('pencil')+'</button></div>';
        }).join('');
        if(fin>1)h+='<nav class="jm-pages" data-date="'+k+'" data-fin="'+fin+'" aria-label="Pages des mots">'+
          '<button type="button" data-jm="avant" aria-label="Page précédente" '+(!p?'disabled':'')+'>'+ic('prec')+'</button>'+
          '<button type="button" data-jm="numero">Page '+(p+1)+' sur '+fin+ic('bas')+'</button>'+
          '<button type="button" data-jm="apres" aria-label="Page suivante" '+(p===fin-1?'disabled':'')+'>'+ic('suiv')+'</button></nav>';
      }
      return '<section class="jm-groupe">'+tete+'<div class="jm-detail" id="jm-date-'+k+'" '+(ouvert?'':'hidden')+'>'+h+'</div></section>';
    }).join('')||'<p class="jm-vide" role="status">Aucun mot trouvé.</p>';
  }
  function retrouver(k){
    const entete=contenu.querySelector('.jm-jour[data-date="'+k+'"]');
    entete?.focus({preventScroll:true});entete?.scrollIntoView({block:'start'});
  }
  champ.onfocus=remonter;
  champ.oninput=()=>{
    stopAudio();pages={};
    if(champ.value)periode=0;
    ouverts=champ.value?new Set(liste.map(m=>String(m.jours))):new Set();
    rendre();remonter();
  };
  zone.onclick=e=>{
    const b=e.target.closest('[data-jm]');if(!b)return;
    const action=b.dataset.jm;
    const index=b.closest('[data-i]')?.dataset.i;
    if(action==='lire'){
      if(b.querySelector('[data-lecture]'))stopAudio();
      else spkAudio(liste[index].w,b.querySelector('.spk'));
      return;
    }
    stopAudio();
    if(action==='ecrire')return ecrire(liste[index],b);
    if(action==='ordre')return explication();
    if(action==='effacer'){champ.value='';champ.oninput();champ.focus();return}
    if(action==='plier'){ouverts=groupes.some(k=>ouverts.has(k))?new Set():new Set(groupes);rendre();remonter();return}
    if(action==='filtre'){
      dialogue('Filtrer par date',periodes.map(([nom,test,description],i)=>{
        const n=liste.filter(m=>test(m.jours)).length;
        return n?'<button type="button" class="jm-choix" data-jm="'+i+'"><span>'+(i?nom:'Tous mes mots')+'<small>'+description+' · '+nb(n)+'</small></span>'+ic(i===periode?'ok':'calendrier')+'</button>':'';
      }).join(''),k=>{
        fermerFeuille();periode=+k;champ.value='';pages={};
        ouverts=new Set([String(liste.find(m=>periodes[periode][1](m.jours))?.jours)]);rendre();remonter();
      });return;
    }
    const nav=b.closest('[data-date]'),k=nav.dataset.date;
    if(action==='jour'){
      if(ouverts.has(k))ouverts.delete(k);else ouverts.add(k);
      rendre();retrouver(k);return;
    }
    const p=pages[k]||0,fin=Number(nav.dataset.fin);
    const changer=i=>{fermerFeuille();pages[k]=i;rendre();retrouver(k)};
    if(action==='numero'){
      const d=dialogue('Aller à la page','<div class="jm-numeros">'+Array.from({length:fin},(_,i)=>
        '<button type="button" data-jm="'+i+'" aria-current="'+(p===i?'page':'false')+'">'+(i+1)+'</button>').join('')+'</div>',i=>changer(+i));
      d.querySelector('[aria-current=page]')?.scrollIntoView({block:'nearest'});
    }else changer(p+(action==='avant'?-1:1));
  };
  rendre();
}
window.jadeMots=Object.freeze({etat,afficher,reviser,jeux,agenda,explication,avantFin,apresFin,retour});
})();
