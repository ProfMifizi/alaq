// Onglet Coran. Les exercices sont les pas ordinaires d’Apprendre.
// La recherche ne modifie ni le corpus partagé du lecteur, ni la progression.
;(()=>{
'use strict';
let app, CH, state, retour, actif=null, generation=0, attente=0;
const C=[], enCours=new Map();
const $=s=>app.querySelector(s),atelierIcons=k=>window.jadeIllustration(k);
const paths={
right:'M9 5l7 7-7 7',back:'M19 12H5m7-7-7 7 7 7',close:'M5 5l14 14M5 19 19 5',ok:'m4 12 5 5L20 6',
mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4m-3 0h6',
loupe:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0zm-2 6 6 6',
ruban:'M5 3q7-2 14 0v18l-7-5-7 5z',list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
question:'M21 11a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM9 8c0-4 7-4 6 0-.2 2-3 2-3 5m0 3v.1',
num:'M9 3 6 21M18 3l-3 18M4 8h17M3 16h17',
zoom:'M3 9V3h6m12 6V3h-6M3 15v6h6m12-6v6h-6',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0zM12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
moon:'M21 14a9.6 9.6 0 0 1-11-11 9.5 9.5 0 1 0 11 11z',
play:'M7 4v16l13-8z',stop:'M5 5h14v14H5z',sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',eye:'M2 12q10-16 20 0-10 16-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',compare:'M5 8h15l-4-4M19 16H4l4 4',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V7q-5-2-10 1v14',grip:'M5 8H19M5 12H19M5 16H19',undo:'M9 4 3 10l6 6M4 10h10q7 0 7 9'};
const ic=k=>'<svg class="i" aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','stop'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const ar=(x,cl='')=>'<span class="ar '+cl+'" lang="ar" dir="rtl">'+esc(x)+'</span>';
const nom=n=>CH[n-1][1], vers=(n,v)=>C[n][v-1][0], ref=(n,v)=>nom(n)+' · verset '+v, key=(n,v)=>n+'-'+v;
const btn=(a,t,c='',extra='')=>'<button type="button" data-coran="'+esc(a)+'" class="'+c+'" '+extra+'>'+t+'</button>';
const iconBtn=(a,k,title)=>btn(a,ic(k),'ico','aria-label="'+title+'" title="'+title+'"');
const head=(t,action='',left='back')=>'<div class="head">'+iconBtn(left,'back','Retour')+'<h2>'+t+'</h2>'+(action||'<span class="ico"></span>')+'</div>';
const rowlink=(a,t,d='',symbol='')=>btn(a,symbol+'<span><b>'+t+'</b>'+(d?'<small>'+d+'</small>':'')+'</span>'+ic('right'),'rowlink');
const sub=(t,d='')=>'<div class="subhead between"><h3>'+t+'</h3>'+d+'</div>';
const range=(n,start=1)=>Array.from({length:n},(_,i)=>i+start);
const exercises=[['oral','tab-micro-or','Réciter'],['write','tab2-ecrire-or','Écrire'],['order','tab-puzzle-or','Ordonner']];
const quizNames={verse:'Quelle sourate ?',num:'Nom et numéro'};
const iconFor={oral:'mic',write:'pencil',order:'puzzle'};
function drawMain(){
 const decor=window.jadeDecor;
 const [n,v]=window.jadeDerniere()||[1,1],title=esc(nom(n)),length=CH[n-1][4],
   heading='<div class="between qtitle"><h2>Le Coran</h2><div class="row">'+btn('quickmarks',ic('ruban')+'Marque-pages','indexLink','aria-label="Mes marque-pages"')+'</div></div>',
   banner=btn('read:'+n+':'+v,
    '<div class="lightwell">'+decor.alcove()+decor.seal()+decor.book()+'</div>'+
    '<div class="bookText"><div class="eyebrow"><span class="tinyRibbon"></span>Dernière lecture</div><h3>'+title+'</h3>'+
    '<div class="position"><span>Verset '+v+' sur '+length+'</span></div>'+
    '<div class="go">'+ic('book')+'Reprendre</div></div>','hero'),
   readLink=btn('list',ic('book')+'<span><b>Lire le Coran</b><small>Choisir parmi les 114 sourates</small></span><i>'+ic('right')+'</i>','readLink'),
   find='<div class="access">'+readLink+'<div class="finder">'+btn('search',ic('loupe')+'<span><b>Retrouver un verset</b><small>Écris ou récite quelques mots</small></span>')+iconBtn('voiceSearch','mic','Rechercher avec ma voix')+'</div></div>',
   practise='<section class="practise">'+sub('M’entraîner','<small>Juz 30 et 29</small>')+'<div class="jc-tuiles">'+exercises.map(([k,img,label])=>btn('setup:'+k,atelierIcons(iconFor[k])+'<span>'+label+'</span>','jc-tuile act '+k)).join('')+'</div></section>',
   quizLine=(k,g,t,d)=>btn('quiz:'+k,atelierIcons(g)+'<span><b>'+t+'</b><small>'+d+'</small></span>'+ic('right'),'quizhome'),
   quizzes='<section class="quizzes">'+sub('Mes quiz')+'<div class="duo">'+quizLine('verse','card','Quelle sourate ?','À partir d’un verset')+quizLine('num','nums','Nom et numéro','Dans les deux sens')+'</div></section>';
 app.innerHTML='<div class="jc root">'+heading+banner+find+practise+quizzes+'</div>';
 sizeBookTitle();
}
function sizeBookTitle(){
 const title=$('.hero h3'),box=$('.bookText');if(!title||!box)return;
 let fs=app.clientWidth<371?24:26;title.style.fontSize=fs+'px';
 while(title.scrollWidth>box.clientWidth&&fs>17)title.style.fontSize=--fs+'px';
}

function charger(n){
 if(C[n])return Promise.resolve(C[n]);
 if(!enCours.has(n)){
   const lecture=window.jadeTexte(n).then(({v})=>{
     if(v.length!==CH[n-1][4]||v.some(x=>!x[0]?.length))throw Error('Sourate incomplète');
     return C[n]=v;
   }).finally(()=>enCours.delete(n));
   enCours.set(n,lecture);
 }
 return enCours.get(n);
}
async function repertoire(){
 // La recherche et les exclusions du quiz portent sur les 114 sourates.
 // Limiter la concurrence, et garder les chapitres déjà chargés si le réseau coupe.
 if(idx)return;
 const liste=CH.map(([n])=>n).filter(n=>!C[n]);
 async function lot(){while(liste.length)await charger(liste.pop())}
 await Promise.all(Array.from({length:Math.min(4,liste.length)},lot));
 indexer();
}
const icone=kind=>atelierIcons(iconFor[kind]||(kind==='num'?'nums':'card'));
function page(t,h,action='',foot=''){
 const art=['setup','quizsetup'].includes(state.id)?icone(state.kind):'';
 app.innerHTML='<div class="jc">'+head(art+'<span>'+esc(t)+'</span>',action)+'<div class="corpsJC">'+h+'</div>'+foot+'</div>';
}
function indisponible(){
 page('Le Coran','<p class="note space" role="status">Une connexion est nécessaire pour charger ce passage la première fois.</p>'+btn('recharger','Réessayer','secondary'));
}
function defiler(y=0){window.scrollTo(0,y)}
function nouveau(id,props={}){
 if(state)state.y=window.scrollY;
 state={id,avant:state,...props};afficher();
}
function revenir(){
 if(!state?.avant)return window.jadeRetourCoran();
 if(state.avant.id==='lecteur'){const {n,v}=state.avant;liberer();return window.jadeOuvrir(n,v)}
 state=state.avant;afficher(state.y);
}
function liberer(){
 generation++;attente++;
 arreterRecherche();arreterSon();
}
async function afficher(y=0){
 liberer();const tour=generation;
 const {id,n}=state;
 defiler(y);
 if(id==='accueil'){drawMain();document.fonts?.ready.then(()=>{if(tour===generation)sizeBookTitle()});return}
 if(id==='setup'||id==='choix'){
   if(!C[n]){
     page('Le Coran','<p role="status" class="note space">Chargement…</p>');
     try{await charger(n)}catch{if(generation===tour)indisponible();return}
     if(tour!==generation)return;
   }
   if(id==='setup')setup();
   else page('M’entraîner','<p class="note space">'+esc(ref(n,state.v))+'</p>'+exercises.map(([k,,t])=>rowlink('setup:'+k+':'+n+':'+state.v,t,'',icone(k))).join(''));
 }else if(id==='choisir')chooseSura();
 else if(id==='search')search();
 else if(id==='quizsetup')quizsetup();
 else if(id==='results')results();
 else if(id==='fin')finPassage();
 defiler(y);
}
window.jadeQuitterCoran=()=>{
 liberer();retour=null;state=null;
 if(app){app.removeEventListener('click',action);app=null}
};
window.jadeAccueilCoran=el=>{
 liberer();app=el;CH=window.jadeListe;
 app.addEventListener('click',action);
 state=retour||{id:'accueil'};retour=null;
 afficher(state.y);
};
window.jadeCoranExercice=(kind,n,v)=>{
 if(!['choix','oral','write','order'].includes(kind)||n<67||n>114||!Number.isInteger(n)||
    !Number.isInteger(v)||v<1||v>window.jadeListe[n-1][4])return;
 if(!app)window.jadeRetourCoran();
 retour=null;
 state={id:kind==='choix'?'choix':'setup',kind,n,v,avant:{id:'lecteur',n,v}};
 if(kind==='oral')state.direct=true;
 afficher().then(()=>{if(state?.direct&&C[n]&&state.n===n&&state.v===v){state.direct=false;demarrer()}});
};
function ouvrir(n,v){
 state.y=window.scrollY;
 if(state.id!=='accueil')retour=state;
 liberer();window.jadeOuvrir(n,v);
}
let audio,source;
function arreterSon(){
 if(audio){audio.pause();audio.onended=audio.onerror=null;audio=null}
 if(source?.local)URL.revokeObjectURL(source.src);source=null;
 app?.querySelector('.jc .joue')?.classList.remove('joue');
}
async function ecouter(n,v,el){
 const deja=el.classList.contains('joue');
 const tour=++attente;arreterSon();stopAudio();
 if(deja)return;
 el.classList.add('joue');
 try{
  const res=await window.jadeSon(n,v);
  if(tour!==attente||!el.isConnected){if(res?.local)URL.revokeObjectURL(res.src);return}
  source=res;
  if(!source?.src)throw Error('Audio absent');
  const a=audio=new Audio(source.src);
  a.onended=arreterSon;a.onerror=()=>{if(a===audio){arreterSon();toast('Récitation indisponible sans connexion.')}};
  await a.play();
 }catch{if(tour===attente){arreterSon();toast('Récitation indisponible. Réessaie avec une connexion.')}}
}
const selection=range(48,67).reverse();
const seg=(arr,current,action)=>'<div class="seg">'+arr.map(([k,label])=>btn(action+':'+k,label,current===k?'on':'','aria-pressed="'+(current===k)+'"')).join('')+'</div>';
const juz=n=>n>=78?30:29;
const footer=html=>'<div class="foot">'+html+'</div>';

function chooseSura(){
 const n=state.n;
 page('Choisis une sourate','<div class="field">'+ic('loupe')+'<input autocomplete="off" type="search" dir="auto" placeholder="Nom ou numéro" aria-label="Filtrer"></div><div class="chips">'+btn('jump:30','Juz 30','pill')+btn('jump:29','Juz 29','pill')+'</div><div id="jc-pick"></div>');
 const f=$('.field input');
(f.oninput=()=>$('#jc-pick').innerHTML=selection.filter(i=>nameMatch(i,normName(f.value))).map(i=>([114,77].includes(i)?'<h3 id="j'+juz(i)+'" class="anchor">Juz '+juz(i)+'</h3>':'')+btn('choose:'+i,'<span class="circ">'+i+'</span><span><b>'+nom(i)+'</b><small>'+CH[i-1][4]+' versets</small></span>'+ar(CH[i-1][2]),'sourate '+(i===n?'on':''))).join('')||'<p class="note space">Aucune sourate dans ces deux juz.</p>')();
}
function sections(n){
 const length=C[n].length;if(length<=6)return [[1,length]];
 const count=Math.ceil(length/5),l=Math.floor(length/count),r=length%count;
 let cursor=1,out=[];
 for(let i=0;i<count;i++){const start=cursor;cursor+=l+(i<r?1:0);out.push([start,cursor-1])}
 return out
}
function parts(n,bridges){return partiesOrdre(n,bridges)}
function setup(){
 const {n,kind,v,bridge}=state,ord=kind==='order',t=exercises.find(x=>x[0]===kind)[2],list=parts(n,bridge);
 if(ord&&state.part==null)state.part=Math.max(0,list.findIndex(([a,b])=>v>=a&&v<=b));

 let h=sub('Ma sourate','<small>Juz '+juz(n)+'</small>')+btn('suras','<span class="circ">'+n+'</span><span><b>'+nom(n)+'</b><small>'+C[n].length+' versets</small></span>'+ar(CH[n-1][2])+ic('down'),'sourate on');
 if(ord){
 h+=sub('Mon passage');
 if(list.length>1||bridge)h+=seg([['parts','Par parties'],['bridge','Entre deux parties']],bridge?'bridge':'parts','bridge')+'<p class="note space">'+(bridge?'Relie la fin d’une partie au début de la suivante.':'Commence par une partie de 2 à 5 versets. Travaille ensuite les transitions.')+'</p>';
 h+='<div class="partGrid">'+list.map(([a,b],i)=>btn('part:'+i,'<small>'+(bridge?'Transition '+(i+1):list.length>1?'Partie '+(i+1):'Sourate entière')+'</small><b>Versets '+a+' à '+b+'</b>','piece '+(i===state.part?'on':''),'aria-pressed="'+(i===state.part)+'"')).join('')+'</div>';
 if(n===114)h+=btn('choose:78','Voir le découpage d’An-Nabaʾ '+ic('right'),'link space');
 }else{
 h+=sub('Mon verset')+'<div class="numberGrid">'+range(C[n].length).map(i=>btn('verse:'+i,i+((kind==='oral'&&vers(n,i).length>1)?'<i></i>':''),'numb '+(v===i?'on':''),'aria-label="Verset '+i+'"')).join('')+'</div>';
 const ok=kind==='oral'&&vers(n,v).length>1;
 h+='<div class="panel space"><div class="between"><b>Verset '+v+'</b>'+iconBtn('listen:'+n+':'+v,'sound','Écouter le verset')+'</div><div class="arabText" dir="rtl" lang="ar">'+esc(vers(n,v).join(' '))+'</div></div>';
 if(kind==='oral')h+='<p class="note">'+(ok?'Point doré · Suivi mot par mot':'Enregistre et réécoute ce verset. Le suivi des mots est disponible sur les numéros marqués d’un point.')+'</p>';
 else h+='<p class="note">Lis le verset, puis écris-le de mémoire.</p>';

 }
 if(kind==='oral')h+=rowlink('fatiha','Enregistrer Al-Fātiḥa','7 versets · Réécoute à la fin',ic('mic'));
 page(t,h,'',footer(btn('begin','Commencer','primary')));
}
// Séance libre distincte du sélecteur des deux juz. Pas de prise automatique.
function enregistrerFatiha(){
 if(actif||state.kind!=='oral')return;
 const avant=curSourate,origine=state,y=window.scrollY;
 const file=SOURATES[0].verses.map((_,vi)=>({type:'recite',vi}));
 const retour=()=>{
   curSourate=avant;
   if(app&&state===origine)afficher(y);
 };
 liberer();curSourate=0;
 let lance=false;
 try{lance=window.jadeLancerExercices(file,{sortie:retour,termine:retour})}
 finally{if(!lance)curSourate=avant}
}
function quizsetup(){
 const {kind,picks,mode,filter}=state;
 page(quizNames[kind],(kind==='num'?sub('Sens du quiz')+seg([['both','Les deux'],['name','Trouver le nom'],['number','Trouver le n°']],mode,'mode'):'')+
 sub('Mes sourates','<small id="jc-count"></small>')+'<p class="note">Choisis au moins deux sourates des juz 30 et 29. '+(kind==='verse'?'Les versets communs à plusieurs sourates sont écartés.':'Les questions utilisent uniquement ta sélection.')+'</p>'+
 '<div class="between space">'+seg([['all','Tout'],['30','Juz 30'],['29','Juz 29']],filter,'qfilter')+btn('resetPicks','Effacer','link')+'</div>'+
 '<div class="field">'+ic('loupe')+'<input id="jc-qfilter" type="search" dir="auto" aria-label="Filtrer" placeholder="Nom ou numéro"></div><div id="jc-qrows"></div>','',footer(btn('runQuiz','Commencer le quiz','primary')));
 const f=$('#jc-qfilter');f.value=state.q||'';
 state.refresh=()=>{state.q=f.value;$('#jc-count').textContent=picks.length+' / 48';$('.foot button').disabled=picks.length<2;
 const visible=selection.filter(i=>(state.filter==='all'||juz(i)==+state.filter)&&nameMatch(i,normName(f.value)));
 $('#jc-qrows').innerHTML=visible.map(i=>btn('pick:'+i,'<span class="jc-check">'+(picks.includes(i)?ic('ok'):'')+'</span><b>'+nom(i)+'</b>'+ar(CH[i-1][2]),'sourate '+(picks.includes(i)?'on':''),'aria-pressed="'+picks.includes(i)+'"')).join('')||'<p class="note">Aucune correspondance</p>'};
 f.oninput=state.refresh;state.refresh()
}
let unique;
function bank(){
 if(!unique){
 const refs=new Map();for(let x of indexer()){if(!refs.has(x.s))refs.set(x.s,new Set());refs.get(x.s).add(x.n)}
 unique=selection.reduce((o,n)=>{o[n]=indexer().filter(x=>x.n===n&&refs.get(x.s).size===1);return o},{})
 }
 return unique
}
async function startQuiz(){
 const courant=state,tour=generation;const bouton=$('[data-coran=runQuiz]');
 bouton.disabled=true;
 if(state.kind==='verse'&&!idx){
   bouton.textContent='Chargement…';
   try{await repertoire()}catch{
     if(tour===generation){bouton.disabled=false;bouton.textContent='Réessayer';toast('Une connexion est nécessaire pour charger le quiz.')}
     return;
   }
   if(courant!==state||tour!==generation)return;
 }
 bouton.textContent='Commencer le quiz';bouton.disabled=false;
 if(state.picks.length<2)return;
 const {kind,picks,mode}=state;
 const candidates=kind==='verse'?picks.filter(n=>bank()[n].length):picks;
 let all=[],pool=shuffle(candidates);
 if(!pool.length){toast('Ajoute une sourate pour varier les questions.');return}
 for(let round=0;round<2;round++){
 let order=round?shuffle(candidates):pool;
 if(round&&order[0]===pool.at(-1))order.reverse();
 for(let n of order){
 const v=kind==='verse'?shuffle(bank()[n].filter(x=>!all.some(y=>y.n===n&&y.v===x.v)))[0]?.v:0;
 if(kind==='verse'&&!v)continue;
 const dir=kind==='verse'?'verse':mode==='both'?(round?'number':'name'):mode;
 const options=shuffle([n,...shuffle(picks.filter(k=>k!==n)).slice(0,3)]);
 all.push({n,v,dir,options})
 }
 if(kind==='num'&&mode!=='both')break;
 }
 if(mode==='both'&&kind==='num')all=shuffle(pool.slice(0,3).flatMap(n=>all.filter(x=>x.n===n)));
 if(kind==='verse'&&state.focus){
   const used=new Set();
   for(const q of all){
     const x=state.focus.find(([n,v])=>q.n===n&&!used.has(key(n,v))&&bank()[n].some(r=>r.v===v));
     if(x)q.v=x[1];
     if(used.has(key(q.n,q.v)))q.v=bank()[q.n].find(r=>!used.has(key(q.n,r.v)))?.v||q.v;
     used.add(key(q.n,q.v));
   }
 }
 const qs=all.slice(0,kind==='num'?6:5);
 lancerQuiz(qs);
}
function results(){
 const {kind,qs,correct,errors}=state;
 page('Mon bilan','<div class="center end">'+icone(kind)+'<h2>'+correct+' / '+qs.length+'</h2><p class="note">'+(errors.length?'Tu peux reprendre les questions à revoir.':'Toutes tes réponses sont justes !')+'</p></div>'+
 errors.map(({n,v})=>v?rowlink('read:'+n+':'+v,ref(n,v),'Relire le verset'):'<p class="panel space">N° '+n+' · '+nom(n)+'</p>').join(''),'',
 footer((errors.length?btn('retry','Reprendre mes erreurs','primary'):'')+btn('back','Choisir mes sourates','secondary')+btn('root','Retour au Coran','link wide')))
}

function partiesOrdre(n,bridges=false){
  // Le corrigé d'U12 D1 repère les cartes par leur texte. Deux occurrences
  // identiques restent dans la sourate, mais ne figurent pas dans un même jeu.
  const lignes=C[n].map(([mots])=>mots.join(' ').normalize('NFC'));
  const cout=(a,b)=>{
    const bloc=lignes.slice(a-1,b);
    if(new Set(bloc).size!==bloc.length)return Infinity;
    return bloc.reduce((s,t)=>s+t.split(' ').length,0);
  };
  // Garder les parties de la grille, sauf les séries trop longues pour
  // glisser les cartes en une fois. Le verset 73:20 reste entier.
  const blocs=sections(n).flatMap(([a,b])=>{
    if(b-a<3||cout(a,b)<=44)return [[a,b]];
    let milieu=null,minimum=Infinity;
    for(let i=a+1;i<=b-2;i++){
      const poids=Math.max(cout(a,i),cout(i+1,b));
      if(poids<minimum){milieu=i;minimum=poids;}
    }
    if(milieu===null)throw Error('Passage à redécouper pour la sourate '+n);
    return [[a,milieu],[milieu+1,b]];
  });
  if(!bridges)return blocs;
  return blocs.slice(1).map(([v])=>{
    // Deux versets de chaque côté, ou un passage plus court qui franchit
    // toujours la jonction et permet de distinguer toutes les cartes.
    const choix=[[v-2,v+1],[v-2,v],[v-1,v+1],[v-1,v]];
    return choix.find(([a,b])=>cout(a,b)<=44)||choix[3];
  });
}

function pasOrdre(n,a,b){
  if(!Number.isInteger(a)||!Number.isInteger(b)||a>=b||!C[n]?.[a-1]||!C[n][b-1])
    throw RangeError('Passage invalide pour la mise en ordre.');
  const cartes=C[n].slice(a-1,b).map(([mots],i)=>{
    const t=mots.join(' '),src=qariUrl(qariCur(),premier(n)+a+i-1);
    return src?{t,son:{src}}:{t};
  });
  const mots=cartes.map(c=>c.t);
  if(new Set(mots.map(t=>t.normalize('NFC'))).size!==mots.length)
    throw Error('Choisir une partie où les versets se distinguent.');
  const remelanger=()=>{
    const tas=shuffle(cartes);
    if(tas[0]===cartes[0])tas.push(tas.shift());
    return tas;
  };
  return {type:'ordonner-verset',mode:'versets',consigne:'Remets les versets dans l’ordre.',
    mots,tuiles:remelanger(),remelanger};
}

function pasQuiz(q,kind){
  const {n,v,options}=q,dir=q.dir||kind;
  if(!['verse','name','number'].includes(dir)||options.length<2||!options.includes(n))
    throw RangeError('Question de sourate incomplète.');
  if(dir==='verse'){
    // U9 D2 : la scène accepte le passage intégral. Le modèle d'un QCM
    // de mots est limité à une ligne et rendrait 73:20 illisible.
    const scene='<bdi class="asm2-texte" lang="ar" dir="rtl">'+esc(vers(n,v).join(' '))+'</bdi>';
    return {type:'association-mots',question:'À quelle sourate appartient ce verset ?',
      choixPx:'auto',rounds:[{scene,muet:true,fr:ref(n,v),bonne:options.indexOf(n),
        choix:options.map(k=>({visuel:esc(nom(k))}))}]};
  }
  const prompt=dir==='name'?'Quelle sourate porte le numéro '+n+' ?':'Quel est le numéro de la sourate '+nom(n)+' ?';
  // Le champ glyph de mcq est exclusivement arabe. Le nom français et
  // le numéro restent dans la question, dans leur sens normal de lecture.
  return {type:'mcq',graded:true,prompt:esc(prompt),
    options:options.map(k=>({key:k,txt:esc(dir==='number'?String(k):nom(k))})),
    answer:n,fr:esc('N° '+n+' · '+nom(n))};
}


// La sourate de travail n’existe que pendant la séance du lecteur.
// L’exercice reçoit exactement ses pas de révision, sans autre moteur.
const premier=n=>CH.slice(0,n-1).reduce((s,c)=>s+c[4],1);
window.jadePriseCoran=()=>actif?.oral&&QUEUE[qi]===actif.file[0]?actif.oral:null;
function demarrer(){
 if(actif)return;
 const {n,kind,v,part,bridge}=state;
 if(kind==='order'){
   const [a,b]=parts(n,bridge)[part];
   return lancer([pasOrdre(n,a,b)]);
 }
 const sr={no:n,nom:nom(n),ar:CH[n-1][2],first:premier(n),units:UNITS,
   verses:C[n].map(([mots])=>mots.join(' ')),tr:C[n].map(([,sens])=>sens.slice())};
 lancer([kind==='oral'?{type:'recite',vi:v-1}:{type:'vwrite',vi:v-1,graded:true}],sr);
}
function lancerQuiz(qs){lancer(qs.map(q=>pasQuiz(q,state.kind)),null,qs)}
function lancer(file,sr,qs){
 if(actif)return;
 liberer();stopAudio();
 const origine=state,precedent=curSourate,ancienQ=QCTX;
 let dictee=false;
 const session=actif={file};
 if(sr){
   curSourate=SOURATES.push(sr)-1;
   if(origine.kind==='oral')session.oral={
     profil:vers(origine.n,origine.v).length>1?key(origine.n,origine.v):null,
     sans(){if(actif===session&&!dictee){dictee=true;quitDisque()}}
   };
 }
 QCTX=null;
 function retablir(){
   if(actif!==session)return false;
   actif=null;
   if(sr){const i=SOURATES.indexOf(sr);if(i>=0)SOURATES.splice(i,1);curSourate=precedent}
   QCTX=ancienQ;
   return app&&state===origine;
 }
 const sortie=()=>{
   if(!retablir())return;
   if(dictee){state={...origine,kind:'write'};demarrer();return}
   if(origine.avant?.id==='lecteur')return revenir();
   afficher(origine.y);
 };
 const termine=({manques})=>{
   if(!retablir())return;
   if(qs){
     const errors=qs.filter((_,i)=>manques.has(file[i]));
     const configuration=origine.id==='results'?origine.avant:origine;
     state={id:'results',avant:configuration,kind:origine.kind,qs,correct:qs.length-errors.length,errors};afficher();return;
   }
   const {kind,n,part=0,v,bridge}=origine;
   if(kind==='order'&&part+1<parts(n,bridge).length){state={...origine,part:part+1};demarrer();return}
   if(kind!=='order'&&v<C[n].length){state={...origine,v:v+1};demarrer();return}
   nouveau('fin',{n,kind,bridge});
 };
 try{
   if(window.jadeLancerExercices(file,{sortie,termine}))return;
 }catch(e){retablir();throw e}
 retablir();
}
function finPassage(){
 const {n,kind,bridge}=state;
 page('Passage terminé','<div class="center end">'+icone(kind)+'<h2>'+esc(nom(n))+'</h2></div>','',
  footer((kind==='order'&&!bridge&&parts(n,false).length>1?btn('connect','Travailler les transitions','primary'):'')+btn('back','Retour','secondary')+btn('root','Retour au Coran','link wide')));
}
// Conserver la graphie du corpus. Seules les clés d'index sont simplifiées.
function norm(s){return String(s).replace(/[ٱأإآ]/g,'ا').replace(/[ى]/g,'ي').replace(/[ً-ٰٟـۖ-ۭ]/g,'').replace(/[^ء-ي\s]/g,' ').replace(/\s+/g,' ').trim()}
function normName(s){return String(s).replace(/[ٱأإآ]/g,'ا').normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9ء-ي]/g,'')}
function nameMatch(n,q){const c=CH[n-1];return !q||String(n)===q||[1,2,3,5].some(i=>normName(c[i]).includes(q))}
let idx,oralIndex;
function indexer(){return idx??=CH.flatMap(([n])=>C[n].map(([w],i)=>({n,v:i+1,w,s:norm(w.join(' '))})))}
const ex=(n,v,count)=>vers(n,v).slice(0,count).join(' ');
const exemple=i=>i===2?vers(1,2).slice(1,3).join(' '):i?ex(82,1,2):ex(114,1,3);
function search(){
 const tour=generation;
 page('Retrouver un verset','<div class="stack"><div id="jc-recordSearch" hidden></div><div class="field arfield">'+ic('loupe')+'<input autocomplete="off" type="search" dir="rtl" id="jc-query" lang="ar" aria-label="Mots du verset en arabe" placeholder="Écris quelques mots en arabe">'+iconBtn('dictate','mic','Réciter un passage')+'</div><p id="jc-voiceInfo" class="note"></p><div id="jc-alternatives"></div><div id="jc-matches"></div></div>');
 const q=$('#jc-query'),v=$('#jc-voiceInfo'); q.value=state.q||'';v.textContent=state.info||'';
 q.oninput=()=>{state.q=q.value;state.alts=[];state.limit=12;state.info='';v.textContent='';$('#jc-alternatives').innerHTML='';resultsSearch()};
 if(state.alts?.length)alternatives(state.alts);resultsSearch();
 if(state.auto){state.auto=false;dictate()}
 if(!idx)repertoire().then(()=>{if(generation===tour)resultsSearch()}).catch(()=>{
   if(generation===tour)$('#jc-matches').innerHTML='<p class="note space">Une connexion est nécessaire pour charger les 114 sourates la première fois.</p>'+btn('recharger','Réessayer','secondary')
 });
}
function alternatives(alts){$('#jc-alternatives').innerHTML=alts.length?'<p class="note">Autres propositions</p><div class="chips">'+alts.map((s,i)=>btn('alternative:'+i,ar(s),'pill')).join('')+'</div>':''}
function fillQuery(t,info='',alts=[]){state.q=t;state.alts=alts;state.limit=12;state.info=info;$('#jc-query').value=t;$('#jc-voiceInfo').textContent=info;alternatives(alts);resultsSearch()}
function resultsSearch(){
 const q=norm(state.q||''),out=$('#jc-matches');
 $('.arfield .ico').hidden=!q;
 if(!idx){out.innerHTML='<p class="note space" role="status">Chargement des 114 sourates…</p>';return}
 if(!q){out.innerHTML='<div class="center prompt"><button data-coran="dictate" aria-label="Commencer la recherche vocale" class="bigmic">'+atelierIcons('mic')+'</button><h3>Récite quelques mots</h3><p class="note">Touche le micro ou écris en arabe,<br>avec ou sans voyelles.</p></div>'+sub('Explorer les ressemblances')+[0,1,2].map(i=>rowlink('example:'+i,['Deux débuts très proches','Deux suites différentes','Au milieu d’un verset'][i],ar(exemple(i)))).join('');return}
 const found=indexer().filter(x=>(' '+x.s+' ').includes(' '+q+' ')&&(!state.start||x.s===q||x.s.startsWith(q+' ')));
 const count=found.length,l=state.limit||12,words=q.split(' ');
 let title='<div class="between"><b>'+count+' résultat'+(count!==1?'s':'')+'</b>'+btn('start', (state.start?ic('ok'):'')+'Au début seulement','pill'+(state.start?' on':''),'aria-pressed="'+!!state.start+'"')+'</div>';
 if(!count){out.innerHTML=title+'<p class="note space">Aucun passage exact. '+(state.start?'Essaie sans le filtre de début.':'Essaie un groupe de mots plus court.')+'</p>'+btn('example:0','Voir un exemple','secondary');return}
 if(words.length>2&&count===1&&found[0].s.startsWith(q)){
 for(let size=words.length-1;size>=2;size--){
 const prefix=words.slice(0,size).join(' ');
 if(indexer().some(x=>x!==found[0]&&x.s.startsWith(prefix+' '))){
 state.shared=found[0].w.slice(0,size).join(' ');
 title+=btn('shared',ic('compare')+'Comparer les mêmes débuts','link');
 break
 }
 }}
 if(count>1)title+=btn('diff',ic('compare')+(state.diff?'Masquer les différences':'Comparer les suites'),'link');
 state.focus=found.filter(x=>x.n>=67&&x.n<=114).slice(0,8).map(x=>[x.n,x.v]);
 state.pair=[...new Set(found.filter(x=>x.n>=67).map(x=>x.n))];
 const follow=state.diff&&state.pair.length===2&&new Set(found.map(x=>x.n)).size===2?btn('pair','M’entraîner sur ces deux sourates','secondary space'):'';
 out.innerHTML=title+found.slice(0,l).map(({n,v,w,s})=>{
 let start=s.split(' ').findIndex((a,k,arr)=>words.every((b,i)=>arr[k+i]===b)),end=start+words.length;
 const audio=iconBtn('listen:'+n+':'+v,'sound','Écouter le verset');
 return '<article class="result"><div class="resultTop"><b>'+ref(n,v)+'</b>'+audio+'</div><div class="arabText" lang="ar" dir="rtl">'+w.map((word,i)=>'<span class="'+(i>=start&&i<end?'same':state.diff&&i===end?'diff':'')+'">'+esc(word)+'</span>').join(' ')+'</div><div class="between">'+(state.diff?'<small>'+(w.length>end?'Mot suivant souligné':'Fin du verset')+'</small>':'<small>'+(start===0?'Début du verset':'Dans le verset')+'</small>')+btn('read:'+n+':'+v,'Ouvrir '+ic('right'),'link')+'</div></article>'
 }).join('')+(count>l?btn('more','Afficher la suite','secondary'):'')+follow;
}
function skeleton(t){
 return t.replace(/[ۥ]/g,'و').replace(/[ۦ]/g,'ي').replace(/ں/g,'ن').replace(/ٰ/g,'ا').replace(/[أإآؤئ]/g,'ء').replace(/ٱ/g,'ا').replace(/ى/g,'ا').replace(/ة/g,'ت').replace(/[^ء-ي]/g,'').replace(/^ال([تثدذرزسشصضطظلن])/,'$1').replace(/^ال/,'ل').replace(/(.)\1+/g,'$1')
}
function distance(a,b,max){
 let m=a.length,n=b.length;if(Math.abs(m-n)>max)return 99;
 let d=Array.from({length:n+1},(_,i)=>i);
 for(let i=1;i<=m;i++){let p=d[0],min=i;d[0]=i;for(let j=1;j<=n;j++){let old=d[j];d[j]=Math.min(p+(a[i-1]===b[j-1]?0:1),d[j-1]+1,old+1);p=old;min=Math.min(min,d[j])}if(min>max)return 99}
 return d[n]
}
// Une hypothèse de recherche ne devient jamais un verdict de récitation.
function suggest(symbols){
 const t=skeleton(symbols.join('')).slice(0,55);if(t.length<3)return [];
 oralIndex??=indexer().map(x=>({...x,p:x.w.map(skeleton)}));
 const max=Math.min(9,Math.max(1,Math.floor(t.length*.26))),alts=new Map();
 for(const {p,w} of oralIndex){
 for(let i=0;i<p.length;i++){
 let s='';for(let j=i;j<Math.min(p.length,i+15);j++){
 s=(s+p[j]).replace(/(.)\1+/g,'$1');
 if(s.length>t.length+max)break;
 if(s.length<t.length-max)continue;
 if(s[0]!==t[0]&&max<=1)continue;
 let d=distance(t,s,max);
 if(d<=max){const query=norm(w.slice(i,j+1).join(' ')),score=d+.12*Math.abs(s.length-t.length)+(t[0]!==s[0]?.22:0);
 if(!alts.has(query)||alts.get(query).score>score)alts.set(query,{score,words:w.slice(i,j+1).join(' ')})}
 }
 }}
 return [...alts.values()].sort((a,b)=>a.score-b.score).slice(0,3).map(x=>x.words)
}

// Le moteur des disques analyse la prise sur cet appareil. Ni envoi
// ni persistance. Une réponse vocale reste une proposition modifiable.
let recording,analyse;
function arreterRecherche(){recording?.cancel();analyse?.abort();analyse=null}
function pcm16(x,hz){
 const pas=hz/16000,r=new Int16Array(Math.floor(x.length/pas));
 for(let i=0;i<r.length;i++){const a=Math.floor(i*pas),b=Math.max(a+1,Math.floor((i+1)*pas));let y=0;for(let j=a;j<b;j++)y+=x[j];r[i]=Math.max(-32768,Math.min(32767,Math.round(y*32768/(b-a))))}
 return r
}
async function capture(h){
 let ctx,stream,node,src,started=false,ended=false,buffer,length=0,limit;
 const session=navigator.audioSession;let avant;
 function close(){
 if(!ended&&avant){try{session.type=avant}catch{}}
 ended=true;clearTimeout(limit);stream?.getTracks().forEach(t=>t.stop());node?.disconnect();src?.disconnect();if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});if(recording===handle)recording=null}
 function finish(){if(ended)return;close();if(started&&length>0)h.end(pcm16(buffer.subarray(0,length),ctx.sampleRate));else h.error()}
 const handle=recording={finish,cancel:close};
 try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error();
 try{if(session){avant=session.type;session.type='play-and-record'}}catch{}
 ctx=new AudioContext();const resume=ctx.resume().catch(()=>{});
 stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false});
 if(ended){close();return}await resume;if(ended)return;
 const hz=ctx.sampleRate;buffer=new Float32Array(hz*(h.limit||20));
 src=ctx.createMediaStreamSource(stream);
 const collect=chunk=>{
 if(ended)return;const x=chunk.subarray(0,buffer.length-length);buffer.set(x,length);length+=x.length;
 let peak=0;for(let i=0;i<x.length;i++)peak=Math.max(peak,Math.abs(x[i]));h.meter?.(Math.min(100,peak*350));
 if(length>=buffer.length)finish()
 };
 try{
 await ctx.audioWorklet.addModule('an-nas/u1/oral/collecte.js')
 if(ended)return;node=new AudioWorkletNode(ctx,'collecte-alaq');node.port.onmessage=e=>collect(e.data)
 }catch{if(ended)return;node=ctx.createScriptProcessor(2048,1,1);node.onaudioprocess=e=>collect(e.inputBuffer.getChannelData(0))}
 src.connect(node);node.connect(ctx.destination);started=true;h.start();limit=setTimeout(finish,1000*(h.limit||20)+500)
 }catch{if(!ended){close();h.error()}}
}
function dictate(){
 if(recording){recording.finish();return}
 if(!$('#jc-recordSearch').hidden)return;
 const blocage=!window.isSecureContext||!navigator.mediaDevices?.getUserMedia?'Le micro n’est pas disponible ici. Tu peux écrire en arabe.':'';
 if(blocage){$('#jc-voiceInfo').textContent=blocage;return}
 ++attente;arreterSon();stopAudio();
 const annulation=analyse=new AbortController(),live=()=>!annulation.signal.aborted;const box=$('#jc-recordSearch');
 box.hidden=false;box.innerHTML='<div class="panel center"><p id="jc-voiceStatus">Autorise le micro</p><div class="level"><i></i></div>'+btn('dictate',ic('stop')+'Terminer','compact wide')+'</div>';
 $('#jc-query').disabled=true;$('#jc-matches').hidden=true;$('#jc-alternatives').hidden=true;$('#jc-voiceInfo').hidden=true;$('.arfield').hidden=true;
 const status=t=>{if(live())$('#jc-voiceStatus').textContent=t};
 const close=()=>{box.hidden=true;$('#jc-alternatives').hidden=false;$('#jc-voiceInfo').hidden=false;$('.arfield').hidden=false;$('#jc-query').disabled=false;$('#jc-matches').hidden=false};

 const fail=()=>{if(live()){close();$('#jc-voiceInfo').textContent='Micro ou analyse indisponible. Écris les mots ou touche un exemple.'}};
 capture({start(){status('Je t’écoute…')},meter:v=>{if(live())box.querySelector('i').style.width=v+'%'},error:fail,
 async end(data){
 status('Recherche dans les 114 sourates…');box.querySelector('button').disabled=true;
 try{
 const [raw]=await Promise.all([window.jadeTranscrire(data,annulation.signal),repertoire()]);if(!live())return;const alts=suggest(raw);
 close();state.start=false;
 if(alts.length){fillQuery(alts[0],'Transcription proposée · Tu peux corriger les mots.',alts.slice(1))}
 else fillQuery('','Je n’ai pas identifié ce passage. Essaie trois ou quatre mots bien distincts.')
 }catch{fail()}finally{data.fill(0)}
 }});
}


function action(e){
 const el=e.target.closest('button[data-coran]');
 if(!el||el.disabled||!app?.contains(el)||actif)return;
 const [a,b,c,d]=el.dataset.coran.split(':');
 switch(a){
 case 'root':return window.jadeRetourCoran();
 case 'back':return revenir();
 case 'recharger':return afficher();
 case 'read':return ouvrir(+b,+c);
 case 'list':case 'quickmarks':liberer();return window.jadeSommaire(a==='quickmarks');
 case 'search':case 'voiceSearch':return nouveau('search',{auto:a==='voiceSearch'});
 case 'example':return fillQuery(exemple(+b));
 case 'dictate':return dictate();
 case 'alternative':return fillQuery(state.alts[+b]);
 case 'start':state.start=!state.start;return resultsSearch();
 case 'shared':state.start=true;state.diff=true;return fillQuery(state.shared);
 case 'pair':return nouveau('quizsetup',{kind:'verse',picks:state.pair.slice(),focus:state.focus,mode:'both',filter:'all'});
 case 'diff':state.diff=!state.diff;return resultsSearch();
 case 'more':state.limit=(state.limit||12)+20;return resultsSearch();
 case 'listen':return ecouter(+b,+c,el);
 case 'setup':return nouveau('setup',{kind:b,n:+c||114,v:+d||1});
 case 'suras':return nouveau('choisir',{n:state.n});
 case 'jump':{const f=$('.field input');f.value='';f.oninput();return $('#j'+b)?.scrollIntoView({block:'center'})}
 case 'choose':{
   const base=state.id==='choisir'?state.avant:state;
   state={id:'setup',kind:base.kind,n:+b,v:1,avant:base.avant};return afficher();
 }
 case 'verse':state.v=+b;return afficher(window.scrollY);
 case 'part':state.part=+b;return afficher(window.scrollY);
 case 'bridge':state.bridge=b==='bridge';state.part=0;return afficher();
 case 'begin':return demarrer();
 case 'fatiha':return enregistrerFatiha();
 case 'connect':state={...state.avant,part:0,bridge:true};return demarrer();
 case 'quiz':return nouveau('quizsetup',{kind:b,picks:[114,113,112,111],mode:'both',filter:'all'});
 case 'pick':{const i=state.picks.indexOf(+b);if(i<0)state.picks.push(+b);else state.picks.splice(i,1);return state.refresh()}
 case 'resetPicks':state.picks=[];return quizsetup();
 case 'mode':state.mode=b;return quizsetup();
 case 'qfilter':state.filter=b;state.q='';return quizsetup();
 case 'runQuiz':return startQuiz();
 case 'retry':return lancerQuiz(shuffle(state.errors).map(q=>({...q,options:shuffle(q.options)})));
 }
}
window.addEventListener('pagehide',liberer);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&app){if(recording)recording.finish();++attente;arreterSon()}
});
window.addEventListener('resize',()=>{if(app&&state?.id==='accueil')sizeBookTitle()});
})();
