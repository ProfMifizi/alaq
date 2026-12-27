let moteur,numero=0,id=0,enAttente;
export function disponible(){
  return self.isSecureContext && !!window.Worker && !!window.WebAssembly;
}
export function preparer(){
  if(!disponible()||!window.isSecureContext)return Promise.reject(Error('Origine'));
  return new Promise((ok,ko)=>{
    moteur=new Worker(new URL('./moteur.mjs',import.meta.url),{type:'module'});
    const limite=setTimeout(erreur,70000);
    function erreur(){clearTimeout(limite);moteur.terminate();moteur=null;enAttente?.ko(Error('Interruption'));ko(Error('Indisponible'));}
    moteur.onerror=erreur;
    moteur.onmessage=({data:r})=>{
      if(r.pret){clearTimeout(limite);ok();return;}
      if(!r.id){erreur();return;}
      if(r.id!==enAttente?.id)return;
      const attente=enAttente;enAttente=null;
      r.echec?attente.ko(Error('Analyse')):attente.ok(r.resultat);
    };
  });
}
export function ouvrir(){
  const prise=++numero;
  function liberer(){
    moteur?.postMessage({prise,liberer:true});
    if(enAttente?.prise===prise){enAttente.ko(Error('Fin'));enAttente=null;}
  }
  function analyser(pcm,profil,fin,signal){
    return new Promise((ok,ko)=>{
      if(!moteur||signal.aborted||enAttente)return ko(Error('Indisponible'));
      const numero=++id;
      enAttente={id:numero,prise,ok,ko};
      signal.addEventListener('abort',liberer,{once:true});
      const copie=pcm.slice();
      moteur.postMessage({id:numero,prise,pcm:copie,profil,fin},[copie.buffer]);
    });
  }
  return {analyser,liberer};
}
