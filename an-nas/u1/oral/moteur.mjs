import * as ort from './ort/ort.wasm.min.mjs';
import {mel} from './mel.mjs';
import {ecouter} from './oreille.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.proxy=false;
ort.env.wasm.wasmPaths=new URL('./ort/',import.meta.url).href;
let session,symboles,prise=0;
const cache=new Map();
async function lire(x,avant=.16,apres=.20){
  if(x.length<2880||!x.every(Number.isFinite))return [];
  const {data,frames}=mel(x,avant,apres);
  const a=new ort.Tensor('float32',data,[1,80,frames]);
  const b=new ort.Tensor('int64',BigInt64Array.of(0n),[1]);
  const nom=session.outputNames[0];
  const sortie=await session.run({mel:a,riwaya:b},[nom]);
  const p=sortie[nom],resultat=[],n=symboles.length;
  try {
    if(p.dims.at(-1)!==n)throw Error('Alphabet');
    let avantK=0;
    for(let i=0;i<p.data.length;i+=n){
      let k=0;
      for(let j=1;j<n;j++)if(p.data[i+j]>p.data[i+k])k=j;
      if(k){
        const proba=Math.round(Math.exp(p.data[i+k])*1000)/1000;
        const t=[symboles[k],i/n*20-Math.round(avant*1000),proba];
        if(k!==avantK)resultat.push(t);
        else if(proba>resultat.at(-1)[2])resultat[resultat.length-1]=t;
      }
      avantK=k;
    }
  } finally { p.dispose();a.dispose();b.dispose(); }
  return resultat;
}
async function preparer(){
  const cfg=await (await fetch('./config.json')).json();
  symboles=['_',...cfg.phonemes];
  session=await ort.InferenceSession.create('./modele.onnx',{executionProviders:['wasm'],enableCpuMemArena:false,graphOptimizationLevel:'all'});
  await lire(new Float32Array(4000));
  postMessage({pret:true});
}
let file=preparer().catch(e=>{console.error('Initialisation locale',String(e).slice(0,320));postMessage({echec:true});});
self.onmessage=({data:d})=>{
  if(d.liberer){
    if(prise===d.prise){prise=-1;cache.clear();}
    return;
  }
  if(prise!==d.prise)cache.clear();
  prise=d.prise;
  file=file.then(async()=>{
    if(prise!==d.prise)return;
    const x=Float32Array.from(d.pcm,v=>v/32768);
    try{
      // Recherche libre. Restituer les phonèmes locaux, sans noter les mots.
      if(d.profil==='__sons'){
        if(x.length>384000)throw Error('Extrait trop long');
        const sons=x.length<4000||!x.some(v=>Math.abs(v)>.0015)?[]:await lire(x);
        if(prise===d.prise)postMessage({id:d.id,resultat:sons.map(([s])=>s)});
        return;
      }
      const resultat=await ecouter(x,d.profil,d.fin,async(...args)=>{
        if(prise!==d.prise)throw Error('Interruption');
        return lire(...args);
      },cache);
      if(prise===d.prise)postMessage({id:d.id,resultat});
    } catch { if(prise===d.prise)postMessage({id:d.id,echec:true}); }
    finally { x.fill(0);d.pcm.fill(0);if(prise!==d.prise)cache.clear(); }
  });
};
