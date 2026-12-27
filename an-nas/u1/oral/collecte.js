// Le fil audio continue de recevoir les échantillons pendant un rendu de page.
// Sortie silencieuse. Les données restent dans cette session.
class CollecteLocale extends AudioWorkletProcessor {
  constructor(){
    super();
    this.bloc=new Float32Array(1024);
    this.rang=0;
  }
  process(entrees){
    const x=entrees[0]?.[0];
    if(!x)return true;
    for(let i=0;i<x.length;){
      const n=Math.min(x.length-i,this.bloc.length-this.rang);
      this.bloc.set(x.subarray(i,i+n),this.rang);
      i+=n;
      this.rang+=n;
      if(this.rang===this.bloc.length){
        this.port.postMessage(this.bloc,[this.bloc.buffer]);
        this.bloc=new Float32Array(1024);
        this.rang=0;
      }
    }
    return true;
  }
}
registerProcessor('collecte-alaq',CollecteLocale);
