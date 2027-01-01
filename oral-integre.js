window.barres=globalThis.AlaqEcoute.dessin();
(function(){
// C’est la fenêtre qui demande le micro qui doit autoriser la capture.
// Sur WebKit, « playback » bloque getUserMedia avant la demande de permission.
function accesMicro(){
 let hote=window
 try{if(parent.location.origin===location.origin)hote=parent}catch{}
 const policy=document.permissionsPolicy||document.featurePolicy
 const bloque=policy?.allowsFeature?.('microphone')===false
 const aide=!isSecureContext?'Ouvre l’application ou la page HTTPS pour utiliser le micro.':
   bloque?'Le micro est désactivé sur cette page.':
   !hote.navigator.mediaDevices?.getUserMedia||(!hote.MediaRecorder&&!hote.AudioContext&&!window.AudioContext)?'Micro indisponible ici.':''
 return {hote,aide}
}
function sessionMicro(hote){
 const sauvegardes=[]
 for(const page of new Set([hote,window])){
   try{
     const session=page.navigator.audioSession
     if(!session)continue
     const avant=session.type
     if(avant==='play-and-record')continue
     sauvegardes.push({session,avant})
     try{session.type='play-and-record'}catch{session.type='auto'}
   }catch{}
 }
 return ()=>{
   for(const {session,avant} of sauvegardes.reverse()){
     try{session.type=avant}catch{}
   }
 }
}
const racineOrale=document.currentScript?.src||document.baseURI
let moteur;
function precharger(){
 return moteur??=import('./an-nas/u1/oral/local.mjs').then(async m=>{await m.preparer();return m}).catch(()=>{moteur=null;return null})
}
window.jadeTranscrire=async function(pcm,signal){
 if(signal.aborted||pcm.length>384000)throw Error('Interruption');
 const voix=await precharger();
 if(!voix||signal.aborted)throw Error('Analyse indisponible');
 const session=voix.ouvrir();
 try{return await session.analyser(pcm,'__sons',true,signal)}
 finally{session.liberer()}
}
function peutSuivre(){return self.isSecureContext&&!!window.Worker&&!!window.WebAssembly}
// Le PCM mono à 16 kHz existe déjà pour le suivi. En garder au plus une
// minute en mémoire pour la réécoute si le codec du téléphone échoue.
function priseWav(blocs){
 const taille=blocs.reduce((n,b)=>n+b.byteLength,0)
 if(!taille)return null
 const v=new DataView(new ArrayBuffer(44+taille))
 function texte(i,s){for(let j=0;j<s.length;j++)v.setUint8(i+j,s.charCodeAt(j))}
 texte(0,'RIFF');v.setUint32(4,36+taille,true);texte(8,'WAVEfmt ')
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
 v.setUint32(24,16000,true);v.setUint32(28,32000,true)
 v.setUint16(32,2,true);v.setUint16(34,16,true);texte(36,'data')
 v.setUint32(40,taille,true)
 let i=44
 for(const bloc of blocs)for(const x of bloc){v.setInt16(i,x,true);i+=2}
 return new Blob([v.buffer],{type:'audio/wav'})
}
// Indice d'effort quand le décodeur ne rend aucun mot. Une énergie modulée
// sur plusieurs trames suffit pour avancer, jamais pour révéler un mot.
function effortAudible(blocs){
  let n=0,e=0,changements=0,precedent=0
  const niveaux=[]
  for(const bloc of blocs)for(const v of bloc){
    if((v<0)!==(precedent<0))changements++
    precedent=v;e+=v*v
    if(++n===320){ // 20 ms à 16 kHz, quel que soit le découpage du micro.
      if(changements>=2&&changements<=85&&e>320*50**2)niveaux.push(e)
      n=e=changements=0
    }
  }
  if(niveaux.length<12)return false
  niveaux.sort((a,b)=>a-b)
  return niveaux[Math.floor(niveaux.length*.8)]>2*niveaux[Math.floor(niveaux.length*.2)]
}
function suivreParole(audio,source,retour,panne,profil,collecte,nombreMots) {
  let session;const attente=profil?precharger():null;
  const blocs=[];
  let reste=60*16000;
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
  const entendus=new Set(), fins=[], dernier=nombreMots-1;
  let reprise=0;

  const suiviLong=profil==='114-5';
  const pauseFranche=420*16, avantAttaque=240*16, finDouce=(profil==='110-1'?1000:suiviLong?400:260)*16;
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
  // Une seule source de PCM par prise. Un AudioWorklet peut avoir été
  // installé sans jamais recevoir le flux du micro dans la WebView.
  let tampon,controle,archive=false,positionArchive=0,lectureEnCours=false;
  function brancheSimple(){
    const noeud=audio.createScriptProcessor(1024,1,1);
    noeud.onaudioprocess=e=>{
      if(noeud===tampon)recevoir(e.inputBuffer.getChannelData(0),e.inputBuffer.sampleRate);
    };
    return noeud;
  }
  function detacher(noeud){
    if(noeud.port){
      noeud.port.onmessage=null;noeud.onprocessorerror=null;
      noeud.port.close();
    }else noeud.onaudioprocess=null;
    try{source.disconnect(noeud);}catch{}
    try{noeud.disconnect();}catch{}
  }
  function changerEntree(){
    if(ferme||arret||archive||!tampon?.port)return;
    try{
      const ancien=tampon, autre=brancheSimple();
      autre.connect(audio.destination);source.connect(autre);
      tampon=autre;detacher(ancien);
    }catch{if(!dernierSon)panne();}
  }
  if(collecte){
    try{
      tampon=new AudioWorkletNode(audio,'collecte-alaq',{channelCount:1,channelCountMode:'explicit',outputChannelCount:[1]});
      tampon.port.onmessage=e=>recevoir(e.data,audio.sampleRate);
      tampon.onprocessorerror=changerEntree;
    }catch{tampon=null;}
  }
  if(!tampon)tampon=brancheSimple();
  source.connect(tampon);tampon.connect(audio.destination);
  if(tampon.port&&profil)controle=setTimeout(()=>{
    // Un élève silencieux ne doit pas faire abandonner une collecte active.
    if(!total)changerEntree();
  },750);
  async function envoyer(fin=false,reserve=null) {
    if(ferme||travail||entendus.size===nombreMots)return;
    const {pcm,position}=reserve||{pcm:extrait(),position:total};
    if(!reserve){
      if(pcm.length<4000||!dernierSon||(fin?finLue>=dernierSon:lus>=total))return;
      if(fin)finLue=dernierSon;
      lus=position;
    }
    const annulation=actif=new AbortController();
    const delai=setTimeout(()=>annulation.abort(),60000);
    const origine=position-pcm.length;
    travail=(async()=>{
      try {
        const mod=await attente;
        if(ferme)return;
        if(!mod)throw Error();
        session??=mod.ouvrir();
        const depart=suiviLong&&!reserve?Math.max(0,reprise-origine):0
        async function analyser(debut){
          const resultat=await session.analyser(pcm.subarray(debut),profil,fin,annulation.signal)
          if(resultat?.analyse!=='nas-d4-v3'||resultat.profil!==profil||!Array.isArray(resultat.indices))throw Error()
          if(ferme)return
          if(reserve?.finSeule)resultat.indices=resultat.indices.filter(i=>i===dernier)
          for(const i of resultat.indices)entendus.add(i)
          if(!reserve&&resultat.finMot>0){
            const borne=origine+debut+Math.floor(resultat.finMot*16)
            // Les relectures de liaison ont besoin de 520 ms de contexte,
            // plus une trame de 20 ms. Garder la fenêtre courte pour la fin.
            const marge=suiviLong&&!entendus.has(3)?540:300
            reprise=Math.max(reprise,Math.min(position,borne)-marge*16)
          }
          retour(resultat)
        }
        await analyser(depart)
        // Reprendre tout le passage si des mots manquent à la fin.
        if(!ferme&&fin&&depart&&entendus.size<nombreMots&&
           (dernierSon<=position||base>origine))await analyser(0)
        if(!ferme&&fin&&!reserve&&!entendus.has(dernier)&&pcm.length>5*16000){
          const end=Math.min(pcm.length,dernierSon-origine+4800)
          for(const d of [4.4,5.4,3.9]){
            const a=Math.max(0,end-Math.round(d*16000))
            if(a>0)fins.push({pcm:pcm.slice(a,end),position:origine+end,finSeule:true})
          }
        }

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
    // Dans le verset long, une brève interruption au milieu du mot
    // ne doit pas déclencher les réanalyses de fin de récitation.
    else if(dernierSon>lus && total-lus>=4160 && (!suiviLong||pause<140*16)) envoyer();
  }

  let phase=0,integrale=0, fond=0,repere=0;
  const niveaux=[];
  const horizon=Math.ceil(audio.sampleRate*6/1024);

  function recevoir(x,frequence){
    if(arret || ferme || archive)return;
    ajouterBloc(x,frequence);
  }
  function ajouterBloc(x,frequence){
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
    if(reste>0){blocs.push(y.subarray(0,reste));reste-=y.length}
    if(!profil){if(energie>y.length*.0015**2)dernierSon=1;return;}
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
    }
    pret();
  };
  function debrancher(){
    if(arret)return;
    arret=true;
    clearTimeout(controle);
    if(!archive)detacher(tampon);
  }
  function annuler(){
    debrancher();ferme=true;blocs.length=0;session?.liberer();fins.length=0;actif?.abort();anneau.fill(0);
  }
  // WebKit peut alimenter MediaRecorder sans livrer le son à Web Audio.
  // Un fragment isolé n'a pas toujours son en-tête. Décoder la prise locale
  // depuis le début et analyser uniquement les nouveaux échantillons.
  async function recuperer(prise,finale){
    let limite;
    try{
      const piste=await Promise.race([
        prise.arrayBuffer().then(buffer=>audio.decodeAudioData(buffer)),
        new Promise(ok=>{limite=setTimeout(ok,finale?4000:1500)})
      ]);
      if(ferme||(!finale&&arret)||!piste?.numberOfChannels||(!archive&&dernierSon))return;
      const signal=piste.getChannelData(0);
      if(!archive){
        // Garder le direct si le fragment est silencieux. Le niveau ne sert
        // qu'au choix de la source, jamais à créditer un mot.
        if(!signal.some(x=>Math.abs(x)>.0015))return;
        archive=true;
        if(!arret)detacher(tampon);
        blocs.length=0;reste=60*16000;anneau.fill(0);niveaux.length=0;
        total=base=lus=phase=integrale=pic=repere=fond=0;
      }
      for(let i=positionArchive;i<signal.length;i+=1024)
        ajouterBloc(signal.subarray(i,i+1024),piste.sampleRate);
      positionArchive=Math.max(positionArchive,signal.length);
    }catch{
      // Certains codecs ne livrent un fichier décodable qu'à l'arrêt.
    }finally{clearTimeout(limite)}
  }
  async function fragment(parts,type){
    if(!profil||ferme||arret||lectureEnCours||(!archive&&dernierSon)||!audio.decodeAudioData)return;
    lectureEnCours=true;
    try{await recuperer(new Blob(parts,{type}),false);}
    finally{lectureEnCours=false;}
  }
  return {annuler,fragment,signalRecu:()=>dernierSon>0,wav:()=>priseWav(blocs),async finir(prise,apresCapture){
    debrancher();
    if(!ferme&&apresCapture&&(archive||!dernierSon)&&prise&&audio.decodeAudioData)await recuperer(prise,true);
    if(!ferme)apresCapture?.(entendus.size>0||effortAudible(blocs));
    if(!profil||ferme)return;
    if(travail)await travail;
    while(!ferme&&fins.length)await envoyer(true,fins.shift());
    if(!ferme && dernierSon>finLue)await envoyer(true);
    while(!ferme&&fins.length)await envoyer(true,fins.shift());
  }};
}
// Les révisions libres et les prises avec suivi utilisent le même plateau
// et le même enregistreur. Aucun profil n'est déduit pour une prise libre.
window.oralLocal=function({box,words,model,stopModel,skip,finish,priseLocale,available=true,split=0,
                           suiviVocal=true,libelleFin}){
 const coran=!suiviVocal&&box.id==='p-body'&&window.jadePriseCoran?.();
 if(coran?.profil){
   suiviVocal=true;
   libelleFin=null;
   skip=coran.sans;
   split=coran.profil==='114-5'?2:0;
   finish=ok=>{document.getElementById('cta').disabled=!ok};
 }else if(coran)libelleFin='Je valide sans suivi';
 const frame=document.createElement('div')
 frame.className='commun'
 frame.innerHTML='<div class="phrase" dir="rtl" lang="ar"></div><div class="duo"><button class="ecoute">'+window.barres+'Écouter</button><button class="prise">Enregistrer</button></div><div class="duo bis"><button class="voir">Revoir le texte</button><button class="moi">'+window.barres+'Ma voix</button></div><div class="info" role="status"></div><button class="sans">Je ne peux pas parler</button>'
 box.append(frame)
 const el=s=>frame.querySelector('.'+s),phrase=el('phrase'),listen=el('ecoute'),record=el('prise'),show=el('voir'),hear=el('moi'),note=el('info')
 record.id='recBtn';hear.id='recPlay';note.id='recMsg'
 const sans=el('sans')
 if(libelleFin)sans.textContent=libelleFin
 else{
   // Le bouton de validation des révisions libres reste dans le plateau.
   sans.classList.add('pause-orale')
   document.querySelector?.(coran?'#p-foot .p-flag':'.nas-outils .p-flag')?.before(sans)
 }
 if(words.length===1)phrase.classList.add('seul')
 for(const w of words){if(split&&phrase.children.length===split)phrase.insertAdjacentHTML('beforeend','<i style="flex-basis:100%"></i>');const span=document.createElement('span');span.textContent=w;phrase.append(span)}
 let ctx,suivi,timeout,broken,recus=new Set(),stream,rec,clip,player,turn=0,busy=false
 const prise=accesMicro()
 note.style.height='auto'
 note.style.minHeight='42px'

 const profil=coran?.profil?coran.profil:!suiviVocal?null:words.length===1?({
 'الوسواس':'waswas','يوسوس':'yuwaswisu','خير':'khayrun','شهر':'shahrun','خلق':'khalaqa','الفلق':'alfalaqu','الفتح':'alfathu','جاء':'jaa'
 })[words[0].normalize('NFC').replace(/[ً-ْ]/g,'')]:
 words[0].includes('ق')?(words[3]?.includes('ف')?'113-1':'114-1'):
 words.length===3?'114-6':words.length===4?'114-4':words[0].includes('ذ')&&words[0].includes('إ')?'110-1':'114-5'
 if(profil&&peutSuivre())precharger()
 const cases=[...phrase.querySelectorAll('span')]
 let relance
 function arreterRelance(){
   clearTimeout(relance)
   if(ctx)ctx.onstatechange=null
 }
 function cancel(){
   clearTimeout(timeout);arreterRelance()
   const local=ctx;ctx=null
   try{local?.close().catch(()=>{})}catch{}
   suivi?.annuler();suivi=null
 }
 // Une analyse peut rendre plusieurs mots à la fois. Seuls les indices
 // déjà reconnus entrent dans la file, sans déduire les mots manquants.
 const complet=()=>suiviVocal&&words.length>0&&recus.size===words.length
 const aMontrer=[]
 let prochain=null
 function viderAffichage(){
   clearTimeout(prochain);prochain=null;aMontrer.length=0
 }
 function montrerMot(){
   const mot=aMontrer.shift()
   mot.classList.remove('incertain');mot.classList.add('known');mot.removeAttribute('aria-hidden')
   prochain=aMontrer.length?setTimeout(montrerMot,160):null
   // Une analyse peut renvoyer plusieurs mots. Couper à la dernière
   // apparition, en empruntant la même sortie que le bouton Arrêter.
   if(prochain===null&&complet())arreter?.(true)
 }
 function reveal(res){
   for(const i of res.indices){
     if(!cases[i]||recus.has(i))continue
     recus.add(i)
     if(phrase.classList.contains('masque'))aMontrer.push(cases[i])
   }
   if(prochain===null&&aMontrer.length)montrerMot()
 }
 let rendreSon=null,restaurerSession=null
 function close(){
   arreterRelance()
   stream?.getTracks().forEach(t=>t.stop());stream=null
   restaurerSession?.();restaurerSession=null
   rendreSon?.();rendreSon=null
 }
 function quitterRec(){
   const r=rec;rec=null
   if(!r)return
   r.onstop=r.onerror=r.ondataavailable=null
   if(r.state==='recording')try{r.stop()}catch{}
 }
 function stop(){
 stopModel();player?.pause();player=null
 for(const b of [hear,listen])b.classList.remove('playing')
 }
 function clear(){if(clip)URL.revokeObjectURL(clip);clip=null}
 function dispose(){if(!libelleFin)sans.remove();turn++;arreter=null;viderAffichage();cancel();stop();quitterRec();close();clear();document.removeEventListener('visibilitychange',pause);window.removeEventListener('pagehide',dispose)}
 function pause(){if(document.hidden){stop();if(busy&&!record.disabled)record.click()}};document.addEventListener('visibilitychange',pause);window.addEventListener('pagehide',dispose)
 function mask(v){
   viderAffichage()
   phrase.classList.toggle('masque',v)
   cases.forEach(a=>{a.classList.remove('known');a.classList.remove('incertain');a.setAttribute('aria-hidden',String(v))})
   if(!v)afficherRelecture()
 }
 function montrerRestants(){
   if(!phrase.classList.contains('masque'))return
   cases.forEach((mot,i)=>{
     if(recus.has(i))return
     mot.classList.add('incertain')
     mot.removeAttribute('aria-hidden')
   })
 }
 function afficherRelecture(){
   // Éviter un second bouton de relecture quand tout le texte est visible.
   const partiel=!!clip&&!busy&&phrase.classList.contains('masque')&&
     cases.some((mot,i)=>!recus.has(i)&&!mot.classList.contains('incertain'))
   show.style.visibility=partiel?'visible':'hidden'
   hear.classList.toggle('seule',!partiel)
 }
 let progression
 function continuer(ok){
   if(progression===ok)return
   progression=ok
   finish?.(ok)
 }
 function display(mode,notice='',effort=false){
 busy=mode==='live'||mode==='pending'||mode==='saving'
 record.textContent=mode==='live'?'Arrêter':mode==='pending'?'Annuler':mode==='saving'?'Analyse…':clip?'Réenregistrer':'Enregistrer'
 record.disabled=!!prise.aide||mode==='saving';record.classList.toggle('live',mode==='live')
 const revoir=mode==='live'||mode==='pending'
 if(listen.classList.contains('voir-texte')!==revoir){
   listen.classList.toggle('voir-texte',revoir)
   if(revoir)listen.textContent='Revoir le texte'
   else listen.innerHTML=window.barres+'Écouter'
 }
 listen.disabled=mode==='saving'
 hear.disabled=!clip||busy;hear.style.visibility=hear.disabled?'hidden':'visible'
 afficherRelecture()
 if(libelleFin)sans.disabled=busy
 note.textContent=notice||prise.aide||(clip?'':!available?'Prise modèle indisponible.':!suiviVocal?'Suivi mot à mot indisponible. Réécoute ta voix pour comparer.':'')
 // La reconnaissance complète arrête le micro. La prise terminée permet
 // de continuer, même si des mots manquent. La révision libre reste manuelle.
 continuer(!!clip&&!busy&&suiviVocal&&effort)
 }
 function fail(text){turn++;arreter=null;quitterRec();cancel();close();mask(false);display('',text)}
 async function start(){
 const partage=!coran&&suiviVocal&&profil?prise.hote.AlaqPartageOral:null
 const envoyerPrise=partage?.debut(profil)
 let partagePossible=false
 priseLocale?.(null)
 stop();cancel();clear();broken=false;recus.clear();mask(true);display('pending','Ouverture du micro…')
 const t=++turn
 const hote=prise.hote
 // Préparer le suivi dans la fenêtre qui demande le micro, pendant le geste
 // de l’élève et avant la première attente du pont ou de l’autorisation.
 const Contexte=hote.AudioContext||window.AudioContext
 function reveiller(local){
   // resume() peut échouer ou rester en attente pendant l’autorisation.
   // Se fier à l’état et au signal reçu, sans bloquer MediaRecorder.
   try{local.resume().catch(()=>{})}catch{}
 }
 try{
 // Sur iOS, préparer la session d’entrée sans ouvrir le micro au lancement.
 // Le système reste seul responsable de la demande d’autorisation.
 restaurerSession=sessionMicro(hote)
 if(Contexte)try{
   ctx=new Contexte()
   if(ctx.state==='suspended'||ctx.state==='interrupted')reveiller(ctx)
 }catch{}
 const pont=hote.webkit?.messageHandlers?.alaqSessionOrale
 if(pont){
   const id=String(performance.timeOrigin)+'-'+String(performance.now())
   rendreSon=()=>{try{pont.postMessage({id,action:'fin'}).catch(()=>{})}catch{}}
   try{await pont.postMessage({id,action:'debut'})}catch{}
   if(turn!==t)return
 }
 let input
 try{input=await hote.navigator.mediaDevices.getUserMedia({audio:true})}
 catch(e){
   // Certains moteurs refusent l’appel entre deux fenêtres de même origine.
   // Ne jamais réessayer automatiquement un refus de permission.
   if(turn!==t||hote===window||!navigator.mediaDevices?.getUserMedia||
      !['TypeError','InvalidStateError','NotSupportedError','UnknownError'].includes(e?.name))throw e
   input=await navigator.mediaDevices.getUserMedia({audio:true})
 }
 if(turn!==t){input.getTracks().forEach(x=>x.stop());return}
 stream=input
 if(input.getAudioTracks?.().every(p=>p.readyState==='ended'))return fail('Le micro s’est arrêté. Touche Enregistrer pour réessayer.')
 const analyse=profil&&peutSuivre()?profil:null
 broken=suiviVocal&&!analyse
 if(Contexte)try{
   const local=ctx??(ctx=new Contexte())
   // Après l’autorisation puis à chaque interruption, une reprise immédiate
   // et un seul rappel si le contexte n’est toujours pas reparti.
   let essais=0
   function reprendre(){
     if(t!==turn||local!==ctx||!stream)return
     if(local.state!=='suspended'&&local.state!=='interrupted'){
       clearTimeout(relance);essais=0;return
     }
     if(essais>=2)return
     if(++essais===1)relance=setTimeout(reprendre,400)
     reveiller(local)
   }
   local.onstatechange=reprendre
   reprendre()
   let worklet=false
   let limiteModule
   try{
     const module=local.audioWorklet.addModule(new URL('./an-nas/u1/oral/collecte.js',racineOrale).href)
     worklet=await Promise.race([module.then(()=>true),new Promise(ok=>{limiteModule=setTimeout(()=>ok(false),800)})])
   }catch{}finally{clearTimeout(limiteModule)}
   if(turn!==t)return
   suivi=suivreParole(local,local.createMediaStreamSource(stream),r=>{if(turn===t)reveal(r)},()=>{if(turn===t){broken=true;note.textContent='Suivi indisponible. Tu peux finir ta récitation.'}},analyse,worklet,words.length)
 }catch{cancel()}
 if(turn!==t)return
 if(!suivi)broken=suiviVocal
 const parts=[]
 let fin=false,demandeArret=false
 async function terminer(){
   if(turn!==t||fin)return
   fin=true;arreter=null;clearTimeout(timeout)
   const type=rec?.mimeType||parts[0]?.type
   quitterRec();close()
   display('saving','Fin de l’écoute…')
   try{
     const son=parts.length?new Blob(parts,{type}):suivi?.wav()
     if(!son?.size)return fail('Le micro n’a capté aucun son. Touche Enregistrer pour réessayer.')
     // Le micro est fermé. Permettre le passage dès la prise disponible,
     // indépendamment de la dernière analyse et sans créditer de mot.
     let audible=false
     function apresCapture(detecte){
       if(turn!==t)return
       audible=detecte||recus.size>0
       if(audible){
         continuer(true)
         if(partagePossible&&envoyerPrise&&!document.hidden)envoyerPrise(()=>suivi.wav()).catch(()=>{})
       }
     }
     if(suivi){
       try{
         const fini=await Promise.race([
           suivi.finir(parts.length?son:null,suiviVocal?apresCapture:null).then(()=>true),
           new Promise(ok=>{timeout=setTimeout(()=>ok(false),12000)})
         ])
         if(turn!==t)return
         if(!fini)broken=true
       }catch{if(turn===t)broken=true}finally{if(turn===t)clearTimeout(timeout)}
     }
     if(turn!==t)return
     if(!audible&&suiviVocal&&recus.size)apresCapture(true)
     const effort=suiviVocal&&(audible||recus.size>0)
     const manqueSignal=suiviVocal&&!effort&&suivi&&!suivi.signalRecu()
     cancel()
     clip=URL.createObjectURL(son)
     priseLocale?.(son)
     if(manqueSignal){
       display('','Le suivi n’a reçu aucun son. Tu peux réécouter ta prise ou réessayer.')
       return
     }
     if(!suiviVocal){display('','Suivi mot à mot indisponible. Réécoute et compare au modèle.');return}
     const compte=recus.size+' / '+words.length
     if(effort&&broken&&!recus.size)mask(false)
     else if(effort&&!complet())montrerRestants()
     const bleu=cases.some(m=>m.classList.contains('incertain'))
     const indication=bleu?(words.length-recus.size===1?'Mot non reconnu en bleu.':'Mots non reconnus en bleu.'):
       effort?'Tu peux continuer ou réessayer.':'Réécoute ta prise ou réessaie.'
     display('',broken&&!recus.size?'Suivi indisponible. Tu peux réécouter ta voix.':
       complet()?' ':compte+' · '+indication,effort)
     if(effort&&partagePossible&&!envoyerPrise)partage?.inviter(()=>turn===t&&!busy&&!player).catch(()=>{})
   }catch{if(turn===t)fail('Réécoute indisponible. Touche Enregistrer pour réessayer.')}
 }
 function sansCodec(){
   if(turn!==t||fin)return
   quitterRec();parts.length=0
   if(!suivi)return fail('Enregistreur indisponible. Touche Enregistrer pour réessayer.')
   if(demandeArret)terminer()
 }
 // Le flux et le suivi fonctionnent indépendamment de MediaRecorder.
 // Une erreur de codec ne doit pas faire perdre le signal du micro.
 try{
   // Le MP4 fragmenté de WebKit se lit parfois dans le lecteur mais échoue
   // dans decodeAudioData. Préférer Opus si les deux côtés le supportent.
   const type='audio/webm;codecs=opus'
   let r
   if(analyse&&suivi&&hote.MediaRecorder.isTypeSupported?.(type)&&document.createElement('audio').canPlayType?.(type)){
     try{r=new hote.MediaRecorder(input,{mimeType:type})}catch{}
   }
   r??=new hote.MediaRecorder(input)
   rec=r
   r.ondataavailable=e=>{
     if(rec!==r||turn!==t||!e.data?.size)return
     parts.push(e.data)
     if(analyse&&!demandeArret)suivi?.fragment(parts,r.mimeType||parts[0].type)
   }
   r.onerror=sansCodec
   r.onstop=()=>{if(demandeArret)terminer();else sansCodec()}
   if(analyse&&suivi)r.start(640)
   else r.start()
 }catch{sansCodec()}
 if(turn!==t)return
 arreter=(normal=false)=>{
   if(turn!==t||demandeArret)return
   partagePossible=normal===true&&!document.hidden
   demandeArret=true;clearTimeout(timeout)
   display('saving')
   if(rec?.state==='recording'){
     timeout=setTimeout(sansCodec,2500)
     try{rec.stop()}catch{sansCodec()}
   }else terminer()
   close()
 }
 for(const piste of input.getAudioTracks?.()||[])piste.addEventListener?.('ended',arreter,{once:true})
 timeout=setTimeout(arreter,60000)
 display('live',broken?'Enregistrement sans suivi vocal.':'Enregistrement en cours…')
 }catch(e){if(turn===t)fail(({
 NotAllowedError:'Autorise le micro dans les réglages de l’application ou du site, puis réessaie.',
 SecurityError:'Vérifie l’accès au micro dans les réglages de confidentialité.',
 NotFoundError:'Aucun micro détecté. Vérifie le micro et réessaie.',
 NotReadableError:'Le micro est occupé. Ferme les autres applications qui l’utilisent, puis réessaie.',
 AbortError:'Prise interrompue. Touche Enregistrer pour réessayer.',
 InvalidStateError:'Le micro n’a pas pu démarrer. Touche Enregistrer pour réessayer.',
 OverconstrainedError:'Micro incompatible. Déconnecte ton casque et réessaie.'
 })[e?.name]||'Le micro n’a pas pu s’ouvrir. Ferme les autres applications audio et réessaie.')}
 }
 let arreter=null
 record.onclick=()=>{
 if(!busy){arreter=null;return start()}
 if(arreter)arreter(true)
 else fail('Enregistrement annulé.')
 }
 function revoir(){if(busy&&!record.disabled){if(arreter)arreter();else record.click()}mask(false)}
 show.onclick=revoir
 listen.onclick=()=>{
 if(listen.classList.contains('voir-texte'))return revoir()
 stop();revoir()
 if(!available){note.textContent='Prise modèle indisponible.';return}
 const id=turn
 model(listen,ok=>{
   if(id!==turn)return
   listen.classList.remove('playing')
   // Un refus de lecture automatique ne doit pas masquer l’aide du micro.
   if(prise.aide&&!clip){note.textContent=prise.aide;return}
   if(!ok)note.textContent='Touche Écouter pour réessayer.'
   else if(note.textContent==='Touche Écouter pour réessayer.')note.textContent=''
 })
 }
 hear.onclick=()=>{
 const was=player;stop()
 if(!cases.some(m=>m.classList.contains('incertain')))mask(false)
 if(was)return
 const a=player=new Audio(clip)
 globalThis.AlaqEcoute.lier(a,hear);
 a.onplaying=()=>{if(player===a)hear.classList.add('playing')}
 a.onended=()=>{if(player===a)stop()}
 a.onerror=()=>{if(player===a){stop();note.textContent='Réécoute indisponible.'}}
 a.play().catch(a.onerror)
 }
 sans.onclick=()=>{if(suiviVocal&&!coran)suspendreNas();skip(sans)}
 mask(false);display('')
 if(available)listen.click()
 return dispose
}

})();
