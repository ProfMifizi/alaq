/* Raccords des lecteurs intégrés. Le dessin, les gestes et les commandes
   sont fournis par trace-lettres.js, y compris les formes positionnelles. */
window.tracerDansLecon=function(work,{lettre,position,glyphe,toucher,stop,attendre,relancer,ecouter,fin,continuer}){
  setupTrace(lettre,null,position,{zone:work,
    glyphe, toucher, stop, demo:()=>{attendre();window._traceDemo()}, recommencer:relancer, continuer, bip(){},
    apresDemo(l,complete,interrompue){
      toucher();
      if(!interrompue)ecouter(l,()=>{});
    },
    fin:l=>ecouter(l,fin)
  });
};
window.aideTraceIntegre=function(work,t,effacer){
  const route=window._traceTrajet?.()?.points;
  if(!route?.length)return effacer;
  let doigt=document.getElementById('finger');
  if(t>=10000){
    doigt?.remove();
    return effacer || window._traceLueur();
  }
  if(!doigt){
    doigt=document.createElement('span');doigt.id='finger';doigt.textContent='👆';work.appendChild(doigt);
  }
  const p=route[Math.floor((t%2500)/2500*route.length)],r=work.getBoundingClientRect();
  doigt.style.left=(p.x-r.left)/r.width*100+'%';doigt.style.top=(p.y-r.top)/r.height*100+'%';
  return effacer;
};
