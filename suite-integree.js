// Seuls les enchaînements automatiques attendent la fin de la voix.
// Une note par manche évaluée, figée au premier passage.
/* VOYAGE SERIES NAS 1 */
function reponseSerieNas(ok,intermediaire=false){window.__serieNas?.reponse(ok,intermediaire)}
function passerSerieNas(suite){
 if(window.__serieNas)window.__serieNas.avant(suite)
 else suite()
}
const ratesNas=new Set()
function correctionNas(suite){
 if(parent.__alaqNas?.corriger)parent.__alaqNas.corriger(window,suite)
 else suite()
}
let attenteNas=0
function annulerSuiteNas(){if(attenteNas)clearTimeout(attenteNas);attenteNas=0}
// Un appui sur Continuer interrompt aussi les reprises de la piste.
// Couper avant le palier de série et avant la consigne du nouvel écran.
function continuerNas(arreter,suite){
 annulerSuiteNas()
 arreter()
 passerSerieNas(suite)
}
function apresSonNas(lire,suite){
 if(attenteNas)return
 const limite=Date.now()+30000
 function verifier(){
   const piste=lire()
   if(piste&&!piste.paused&&!piste.ended&&!piste.error&&Date.now()<limite){
     attenteNas=setTimeout(verifier,40)
     return
   }
   attenteNas=0
   passerSerieNas(suite)
 }
 verifier()
}

// Chaque disque est ouvert dans un document neuf. Une reprise interne
// conserve la pause, la fermeture du lecteur la termine.
let oralSuspendu=false
function pauseNas(){return oralSuspendu}
function suspendreNas(){oralSuspendu=true}

function melangerNas(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function publierMotsNas(collecte,lexique){
 function cle(ar){return ar.normalize('NFC').replace(/[\u0640\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim().normalize('NFC')}
 let memo;
 Object.defineProperty(window,'__motsLeconNas',{configurable:true,get(){
  if(memo)return memo;
  const mots=new Map();
  function ajouter(mot,sens,son){
   const ar=cle(mot), [traduction,ecoute]=lexique[ar]||[];
   if(!/^[\p{Script=Arabic}\p{M}]+$/u.test(ar)||![...ar.replace(/\p{M}/gu,'')].slice(1).length)throw Error('Mot isolé attendu dans le modèle de la leçon');
   const fr=(sens||traduction||'').trim();
   const source=[son,ecoute].find(x=>typeof x==='string'&&x.startsWith('data:audio/'))||'';
   if(!mots.has(ar))mots.set(ar,{ar,fr,son:source});
   else{const precedent=mots.get(ar);precedent.fr ||= fr;precedent.son ||= source}
  }
  collecte(ajouter,cle);
  return memo=Array.from(mots.values());
 }});
}

// Le plan du disque fournit les cartes et leurs identifiants. Le premier
// passage et les reprises gardent le même suivi, même en cas de double erreur.
function parcoursDisqueNas({course,render,signal,arreter,erreur,next}){
 const visites=new Set(),pertes=new Set(),reprises=new Map()
 const gouttes=document.getElementById('drops')
 const partie={start,advance,mistake,action}
 function action(text,fn,enabled=true){
  next.textContent=text;next.disabled=!enabled;next.onclick=fn
 }
 function start(n,rang){
  visites.clear();pertes.clear();reprises.clear();gouttes.textContent='7'
  partie.base=partie.queue=course();partie.review=false
  partie.pos=Math.max(0,rang?rang(partie.base.map(q=>q.n),n):partie.base.findIndex(q=>q.n===n))
  render()
 }
 function mistake(){
  const q=partie.queue[partie.pos]
  erreur();ratesNas.add(q.id);pertes.add(q.n);reprises.set(q.id,q)
  gouttes.textContent=Math.max(0,7-pertes.size)
 }
 function advance(){continuerNas(arreter,avancer)}
 function avancer(){
  const {queue,base,pos}=partie
  if(!queue[pos])return
  visites.add(queue[pos].id)
  if(++partie.pos<queue.length)return render()
  if(reprises.size){
   partie.queue=[...reprises.values()];reprises.clear();partie.pos=0;partie.review=true
   return correctionNas(render)
  }
  if(base.every(x=>visites.has(x.id)))signal('fini')
 }
 return partie
}
