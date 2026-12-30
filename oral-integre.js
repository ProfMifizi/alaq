window.barres=globalThis.AlaqEcoute.dessin();
(function(){
// Une page HTTP sur le réseau local de l’élève n’a pas accès au micro.
// Un fichier choisi à la main ne sert qu’à se réécouter, jamais à noter.
window.priseOraleLocale=function(box,{debut,pret,erreur}){
 let hote=window
 try{if(parent.location.origin===location.origin)hote=parent}catch{}
 const policy=document.permissionsPolicy||document.featurePolicy
 const bloque=policy?.allowsFeature?.('microphone')===false
 const motif=!isSecureContext?'Micro indisponible sur ce lien HTTP.':
   bloque?'Le micro est désactivé sur cette page.':
   !hote.navigator.mediaDevices?.getUserMedia||!hote.MediaRecorder?'Micro indisponible ici.':''
 const input=document.createElement('input')
 input.type='file'
 input.accept='audio/*,.m4a,.mp3,.wav,.aac,.ogg,.opus,.webm'
 input.hidden=true
 box.append(input)
 let annuler=null
 input.onchange=()=>{
   const fichier=input.files?.[0]
   input.value=''
   if(!fichier||!box.isConnected)return
   annuler?.()
   if(!fichier.size||fichier.size>12*1024*1024||(!fichier.type.startsWith('audio/')&&!/\.(m4a|mp3|wav|aac|ogg|opus|webm)$/i.test(fichier.name))){
     erreur('Choisis un fichier audio de 12 Mo maximum.')
     return
   }
   debut()
   const lecteur=new Audio(),url=URL.createObjectURL(fichier)
   const delai=setTimeout(()=>terminer(false),10000)
   function terminer(ok,message){
     clearTimeout(delai)
     lecteur.oncanplay=lecteur.onerror=null
     lecteur.removeAttribute('src')
     lecteur.load()
     annuler=null
     if(!ok||!box.isConnected)URL.revokeObjectURL(url)
     if(!box.isConnected||message===null)return
     if(ok)pret(url)
     else erreur(message||'Audio illisible. Essaie une prise M4A, MP3 ou WAV.')
   }
   annuler=()=>terminer(false,null)
   lecteur.onerror=()=>terminer(false)
   lecteur.oncanplay=()=>lecteur.duration>60&&Number.isFinite(lecteur.duration)
     ?terminer(false,'Choisis une prise de moins d’une minute.')
     :terminer(true)
   lecteur.preload='auto'
   lecteur.src=url
   lecteur.load()
 }
 return {
   hote,motif,
   aide:motif+' Choisis ta prise dans Fichiers pour la réécouter.',
   choisir(){input.click()},
   fermer(){annuler?.();input.onchange=null;input.remove()}
 }
}
let moteur;
function precharger(){
 return moteur??=import('./an-nas/u1/oral/local.mjs').then(async m=>{await m.preparer();return m}).catch(()=>{moteur=null;return null})
}
function peutSuivre(){return self.isSecureContext&&!!window.Worker&&!!window.WebAssembly}
function suivreParole(audio,source,retour,panne,profil,activite,collecte=false) {
  if(!peutSuivre())throw Error('Suivi indisponible');
  let session;const attente=precharger();
  let arret=false, ferme=false, travail=null, actif=null, lus=0, total=0, dernierSon=0;


  const anneau=new Int16Array(24*16000);
  let base=0, finLue=0, pic=0;
  function extrait(fin=total){
    const debut=base%anneau.length;
    const pcm=new Int16Array(fin-base);
    const n=Math.min(pcm.length,anneau.length-debut);
    pcm.set(anneau.subarray(debut,debut+n));
    if(n<pcm.length)pcm.set(anneau.subarray(0,pcm.length-n),n);
    return pcm;
  }
  const dejaEntendus=[], fins=[];
  let avantSeconde=Infinity;


  const pauseFranche=420*16, avantAttaque=240*16, finDouce=260*16;
  function reprendre(debutBloc){
    if(dernierSon>finLue){


      const fin=Math.min(debutBloc,Math.max(base+4000,dernierSon+finDouce));
      if(fin>base)fins.push({pcm:extrait(fin),position:fin});
      finLue=dernierSon;
    }


    const debut=Math.floor((debutBloc-avantAttaque)/320)*320;
    base=Math.max(base,debut);
    lus=Math.max(lus,debutBloc);
  }
  let tampon;
  if(collecte){
    try{
      tampon=new AudioWorkletNode(audio,'collecte-alaq',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]});
      tampon.port.onmessage=e=>recevoir(e.data,audio.sampleRate);
      tampon.onprocessorerror=()=>{if(!arret&&!ferme)panne();};
    }catch{tampon=null;}
  }
  if(!tampon){
    tampon=audio.createScriptProcessor(1024,1,1);
    tampon.onaudioprocess=e=>recevoir(e.inputBuffer.getChannelData(0),e.inputBuffer.sampleRate);
  }

  source.connect(tampon);tampon.connect(audio.destination);
  async function envoyer(fin=false,reserve=null) {
    if(ferme||travail)return;
    const {pcm,position}=reserve||{pcm:extrait(),position:total};
    if(!reserve){
      if(pcm.length<4000||!dernierSon||(fin?finLue>=dernierSon:lus>=total))return;
      if(fin)finLue=dernierSon;
      lus=position;
    }
    const annulation=actif=new AbortController();
    const delai=setTimeout(()=>annulation.abort(),pcm.length>96000 ? 60000 : 60000);
    const origine=(position-pcm.length)/16;
    travail=(async()=>{
      try {
        const mod=await attente;
        if(ferme)return;
        if(!mod)throw Error();
        session??=mod.ouvrir();
        const resultat=await session.analyser(pcm,profil,fin,annulation.signal);
        if(resultat?.analyse!=='nas-d4-v3'||resultat.profil!==profil||!Array.isArray(resultat.indices))throw Error();
        if(ferme)return;


        const last=({'114-6':2,'114-5':4,'114-4':3,'114-1':3,'113-1':3,'110-1':4})[profil]??0
        if(reserve?.finSeule)resultat.indices=resultat.indices.filter(i=>i===last)
        if(fin&&!reserve&&!resultat.indices.includes(last)&&pcm.length>5*16000){
          const end=Math.min(pcm.length,dernierSon-base+4800)
          for(const d of [4.4,5.4,3.9]){
            const a=Math.max(0,end-Math.round(d*16000))
            if(a>0)fins.push({pcm:pcm.slice(a,end),position:base+end,finSeule:true})
          }
        }


        retour(resultat,fin&&!reserve&&position>=dernierSon);
      } catch {
        if(!ferme)panne();
      } finally {
        clearTimeout(delai);actif=null;travail=null;
        if(!arret && !ferme)pret();
      }
    })();
    return travail;
  }
  function pret(){
    if(ferme||arret||travail)return;
    if(fins.length){envoyer(true,fins.shift());return;}
    const pause=total-dernierSon;


    if(dernierSon>finLue && pause>=finDouce) envoyer(true);
    else if(dernierSon>lus && total-lus>=4160) envoyer();
  }




  let phase=0,integrale=0, fond=0,repere=0;
  const niveaux=[];
  const horizon=Math.ceil(audio.sampleRate*6/1024);



  function vibration(y){
    const n=y.length;
    let somme=0,energie=0;
    for(const v of y)somme+=v;
    const moyenne=somme/n;
    for(const v of y)energie+=(v-moyenne)**2;
    if(energie<n*(.0015*32767)**2)return false;
    for(let pas=32;pas<=Math.min(205,n-90);pas+=2){
      let accord=0;
      for(let j=pas;j<n;j++)accord+=(y[j]-moyenne)*(y[j-pas]-moyenne);
      if(accord>.59*energie*(n-pas)/n)return true;
    }
    return false;
  }
  function recevoir(x,frequence){
    if(arret || ferme)return;
    const y=new Int16Array(Math.floor((phase+x.length*16000)/frequence));
    let energie=0, rang=0;
    for(const signal of x){
      let duree=16000;
      while(duree>0){
        const dt=Math.min(duree,frequence-phase);
        integrale+=signal*dt;phase+=dt;duree-=dt;
        if(phase===frequence){
          const v=Math.max(-1,Math.min(1,integrale/frequence));
          y[rang++]=Math.round(32767*v);energie+=v*v;
          phase=0;integrale=0;
        }
      }
    }
    const k=total%anneau.length;
    const n=Math.min(y.length,anneau.length-k);
    anneau.set(y.subarray(0,n),k);
    if(n<y.length)anneau.set(y.subarray(n));
    total+=y.length;
    base=Math.max(base,total-anneau.length);
    const rms=Math.sqrt(energie/y.length);
    pic=Math.max(rms,pic*Math.exp(-y.length/16000));
    repere=Math.max(rms,repere*Math.exp(-y.length/96000));
    niveaux.push(rms);
    if(niveaux.length>horizon)niveaux.shift();
    const bas=niveaux.slice().sort((a,b)=>a-b)[Math.floor(niveaux.length*.10)];


    if(niveaux.length>=7){
      const recent=niveaux.slice(-7).sort((a,b)=>a-b)[3];
      if(recent<repere*.075)fond=recent*2.15;
    }
    const plancher=Math.min(Math.max(bas*2.35,fond),repere*.105);
    if(rms>Math.max(.0015,pic*.025,plancher)){
      const debutBloc=total-y.length;
      if(dernierSon&&debutBloc-dernierSon>=pauseFranche)reprendre(debutBloc);
      dernierSon=total;
      if(rms>bas*1.65||total<4000||(profil==='1-7'&&rms>repere*.08&&vibration(y)))activite?.();
    }
    pret();
  };
  function debrancher(){
    if(arret)return;
    arret=true;
    if(tampon.port){
      tampon.port.onmessage=null;tampon.onprocessorerror=null;
      tampon.port.close();
    }else tampon.onaudioprocess=null;
    try{source.disconnect(tampon);tampon.disconnect();}catch{}
  }
  function annuler(){
    debrancher();ferme=true;session?.liberer();fins.length=0;actif?.abort();anneau.fill(0);
  }
  return {annuler,async finir(){
    debrancher();
    if(travail)await travail;
    while(!ferme&&fins.length)await envoyer(true,fins.shift());
    if(!ferme && dernierSon>finLue)await envoyer(true);
    while(!ferme&&fins.length)await envoyer(true,fins.shift());
    annuler();
  }};
}
// Les révisions libres et les prises avec suivi utilisent le même plateau
// et le même enregistreur. Aucun profil n'est déduit pour une prise libre.
window.oralLocal=function({box,words,model,stopModel,skip,finish,available=true,split=0,
                           suiviVocal=true,libelleFin}){
 const frame=document.createElement('div')
 frame.className='commun'
 frame.innerHTML='<div class="phrase" dir="rtl" lang="ar"></div><div class="duo"><button class="ecoute">'+window.barres+'Écouter</button><button class="prise">Enregistrer</button></div><div class="duo bis"><button class="voir">Revoir le texte</button><button class="moi">'+window.barres+'Ma voix</button></div><div class="info" role="status"></div><button class="sans">Je ne peux pas parler · Pause pour ce disque</button>'
 box.append(frame)
 const el=s=>frame.querySelector('.'+s),phrase=el('phrase'),listen=el('ecoute'),record=el('prise'),show=el('voir'),hear=el('moi'),note=el('info')
 record.id='recBtn';hear.id='recPlay';note.id='recMsg'
 if(libelleFin)el('sans').textContent=libelleFin
 if(words.length===1)phrase.classList.add('seul')
 for(const w of words){if(split&&phrase.children.length===split)phrase.insertAdjacentHTML('beforeend','<i style="flex-basis:100%"></i>');const span=document.createElement('span');span.textContent=w;phrase.append(span)}
 let ctx,suivi,timeout,broken,recus=new Set(),stream,rec,clip,player,turn=0,busy=false
 const prise=window.priseOraleLocale(frame,{
   debut(){turn++;stop();cancel();broken=true;recus.clear();mask(false);display('saving','Ouverture de ta prise…')},
   pret(url){clear();clip=url;display('','Ta voix reste sur ton appareil. Réécoute sans suivi vocal.')},
   erreur(message){display('',message)}
 })
 // En cas de refus, garder le bouton de nouvelle tentative et proposer
 // l’écoute d’un fichier à l’emplacement libre de « Revoir le texte ».
 let importPossible=false
 note.style.height='auto'
 note.style.minHeight='42px'

 const profil=!suiviVocal?null:words.length===1?({
 'الوسواس':'waswas','يوسوس':'yuwaswisu','خير':'khayrun','شهر':'shahrun','خلق':'khalaqa','الفلق':'alfalaqu','الفتح':'alfathu','جاء':'jaa'
 })[words[0].normalize('NFC').replace(/[ً-ْ]/g,'')]:
 words[0].includes('ق')?(words[3]?.includes('ف')?'113-1':'114-1'):
 words.length===3?'114-6':words.length===4?'114-4':words[0].includes('ذ')&&words[0].includes('إ')?'110-1':'114-5'
 if(profil&&peutSuivre())precharger()
 const cases=[...phrase.querySelectorAll('span')]
 function cancel(){clearTimeout(timeout);suivi?.annuler();suivi=null;ctx?.close().catch(()=>{});ctx=null}
 function reveal(res){
 for(const i of res.indices)if(cases[i]){
 recus.add(i);cases[i].classList.add('known');cases[i].removeAttribute('aria-hidden')
 }
 if(recus.size===words.length)note.textContent=''
 }
 function close(){stream?.getTracks().forEach(t=>t.stop());stream=null}
 function stop(){
 stopModel();player?.pause();player=null
 for(const b of [hear,listen])b.classList.remove('playing')
 }
 function clear(){if(clip)URL.revokeObjectURL(clip);clip=null}
 function dispose(){turn++;prise.fermer();cancel();stop();if(rec?.state==='recording')rec.stop();close();clear();document.removeEventListener('visibilitychange',pause);window.removeEventListener('pagehide',dispose)}
 function pause(){if(document.hidden){stop();if(busy&&!record.disabled)record.click()}};document.addEventListener('visibilitychange',pause);window.addEventListener('pagehide',dispose)
 function mask(v){phrase.classList.toggle('masque',v);cases.forEach(a=>{a.classList.remove('known');a.setAttribute('aria-hidden',String(v))});show.style.visibility=v?'visible':'hidden'}
 function display(mode,notice=''){
 busy=mode==='live'||mode==='pending'||mode==='saving'
 record.textContent=prise.motif?'Importer':mode==='live'?'Arrêter':mode==='pending'?'Annuler':clip?'Réenregistrer':'Enregistrer'
 if(prise.motif)record.classList.remove('prise')
 if(importPossible){show.textContent='Importer';show.style.visibility='visible';show.disabled=busy}
 record.disabled=mode==='saving';record.classList.toggle('live',mode==='live')
 listen.disabled=false;hear.disabled=!clip||busy;hear.style.visibility=hear.disabled?'hidden':'visible'
 if(libelleFin)el('sans').disabled=busy
 note.textContent=notice||(clip?'Ta voix reste sur ton appareil.':prise.motif?prise.aide:!available?'Prise modèle indisponible.':!suiviVocal?'Suivi mot à mot indisponible. Réécoute ta voix pour comparer.':'')
 finish?.(!!clip&&!busy&&suiviVocal&&!broken&&recus.size===words.length)
 }
 function fail(text){turn++;cancel();close();mask(false);importPossible=true;display('',text)}
 async function start(){
 if(prise.motif){stop();prise.choisir();return}
 importPossible=false;show.textContent='Revoir le texte';show.disabled=false
 stop();cancel();clear();broken=false;recus.clear();mask(true);display('pending','Autorise le micro dans ton navigateur.')
 const t=++turn
 // Demander la capture au document principal dans le geste utilisateur.
 const hote=prise.hote
 const media=hote.navigator.mediaDevices
 try{


 const input=await media.getUserMedia({audio:true})
 if(turn!==t){input.getTracks().forEach(x=>x.stop());return}
 stream=input
 if(peutSuivre()&&profil&&window.AudioContext){try{ctx=new AudioContext();ctx.resume().catch(()=>{})}catch{broken=true}}else broken=suiviVocal
 if(ctx)try{
 const local=ctx
 let worklet=false
 try{await local.audioWorklet.addModule('./oral/collecte.js');worklet=true}catch{}
 if(turn!==t)return
 suivi=suivreParole(local,local.createMediaStreamSource(stream),r=>{if(turn===t)reveal(r)},()=>{if(turn===t){broken=true;note.textContent='Suivi indisponible. Réessaie ou choisis l’exercice sans voix.'}},profil,null,worklet)
 }catch{broken=true}
 if(turn!==t)return
 const parts=[],r=rec=new hote.MediaRecorder(input)
 r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 r.onerror=()=>{if(turn===t)fail('Enregistrement interrompu. Réessaie.')}
 r.onstop=async()=>{
 if(turn!==t)return
 close();clearTimeout(timeout)
 display('saving','Fin de l’écoute…')
 try{await suivi?.finir()}catch{broken=true}
 if(turn!==t)return
 cancel()
 if(!parts.length)return fail('Prise vide. Réessaie.')
 clear();clip=URL.createObjectURL(new Blob(parts,{type:r.mimeType||parts[0].type}))
 if(!suiviVocal){display('','Suivi mot à mot indisponible. Réécoute et compare au modèle.');return}
 display('',broken?'Suivi indisponible. Réessaie ou choisis l’exercice sans voix.':recus.size===words.length?' ':recus.size+' / '+words.length+' · Réessaie ou choisis l’exercice sans voix.')
 }
 r.start();timeout=setTimeout(()=>{if(turn===t&&r.state==='recording')record.click()},60000);display('live',broken?'Enregistrement sans suivi vocal.':'Enregistrement en cours…')
 }catch(e){if(turn===t)fail(({
 NotAllowedError:'Autorise le micro dans les réglages de l’application ou du site, puis réessaie.',
 SecurityError:'Vérifie l’accès au micro dans les réglages de confidentialité.',
 NotFoundError:'Aucun micro détecté. Vérifie le micro et réessaie.',
 NotReadableError:'Ferme les autres applications qui utilisent le micro, puis réessaie.',
 AbortError:'Prise interrompue. Touche Enregistrer pour réessayer.'
 })[e.name]||'Impossible de démarrer la prise. Réessaie ou mets l’oral en pause pour ce disque.')}
 }
 record.onclick=()=>{
 if(!busy)return start()
 if(rec?.state==='recording'){display('saving');rec.stop();close()}
 else fail('Enregistrement annulé.')
 }
 function revoir(){if(busy&&!record.disabled)record.click();mask(false)}
 show.onclick=()=>{if(importPossible){stop();prise.choisir()}else revoir()}
 listen.onclick=()=>{
 stop();revoir();if(importPossible)show.style.visibility='visible'
 if(!available){note.textContent='Prise modèle indisponible.';return}
 const id=turn
 model(listen,ok=>{
   if(id!==turn)return
   listen.classList.remove('playing')
   // Un refus de lecture automatique ne doit pas masquer l’aide du micro.
   if(prise.motif&&!clip){note.textContent=prise.aide;return}
   if(!ok)note.textContent='Touche Écouter pour réessayer.'
   else if(note.textContent==='Touche Écouter pour réessayer.')note.textContent=''
 })
 }
 hear.onclick=()=>{
 const was=player;stop();mask(false);if(importPossible)show.style.visibility='visible';if(was)return
 const a=player=new Audio(clip)
 globalThis.AlaqEcoute.lier(a,hear);
 a.onplaying=()=>{if(player===a)hear.classList.add('playing')}
 a.onended=()=>{if(player===a)stop()}
 a.onerror=()=>{if(player===a){stop();note.textContent='Réécoute indisponible.'}}
 a.play().catch(a.onerror)
 }
 el('sans').onclick=()=>{if(suiviVocal)suspendreNas();skip(el('sans'))}
 mask(false);display('')
 if(available)listen.click()
 return dispose
}

})();
