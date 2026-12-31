/* Pilote privé. Laisser fermé tant que la notice, les boutiques et le
   service n'ont pas été mis à jour. Aucun accès micro dans ce module. */
(function(){
  'use strict'
  const piloteOuvert=false
  if(!piloteOuvert)return

  const version='pilote-1', prefixe='alaq_partage_voix_'+version+'_'
  const enCours=new Map()
  const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v)
  function compte(){
    try{
      const uid=CLOUD.user?.id
      return _syncPret&&uid&&S._uid===uid&&SB&&!_autreCompte?uid:null
    }catch{return null}
  }
  // Hors ligne, le profil local autorise uniquement une désactivation.
  function profilLocal(){
    try{return compte()||(!enLigne()&&S._uid)||null}catch{return null}
  }
  function choix(uid){
    try{return localStorage.getItem(prefixe+uid)}catch{return 'non'}
  }
  const retraits=new Set()
  function definir(uid,valeur){
    try{localStorage.setItem(prefixe+uid,valeur);return choix(uid)===valeur}
    catch{return false}
  }
  function permis(uid,code){
    return uid===compte()&&!retraits.has(uid)&&uuid(code)&&choix(uid)===code
  }
  function annuler(uid){
    for(const [req,id] of enCours)if(id===uid)req.abort()
  }
  function enLigne(){return navigator.onLine!==false}
  async function rpc(uid,nom,args={},valide=()=>true){
    if(compte()!==uid||!enLigne()||!valide())return null
    const req=new AbortController()
    enCours.set(req,uid)
    const limite=setTimeout(()=>req.abort(),10000)
    try{
      const s=await _sessionDe(uid,5000,'partage vocal')
      if(req.signal.aborted||uid!==compte()||!valide()||!s.access_token||s.user?.id!==uid)return null
      const {data,error}=await SB.rpc(nom,args).setHeader('Authorization','Bearer '+s.access_token).abortSignal(req.signal)
      return req.signal.aborted||error||uid!==compte()?null:data
    }catch{return null}
    finally{clearTimeout(limite);enCours.delete(req)}
  }
  async function retirer(uid){
    retraits.add(uid)
    definir(uid,'retrait')
    annuler(uid)
    const ok=await rpc(uid,'voix_retirer')
    if(ok===true&&definir(uid,'non'))retraits.delete(uid)
    return ok===true
  }
  function reprendre(){
    const uid=compte()
    if(uid&&(choix(uid)==='retrait'||retraits.has(uid)))retirer(uid).then(actualiser)
  }
  window.addEventListener('online',reprendre)
  window.addEventListener('storage',e=>{
    const uid=compte()
    if(uid&&(!e.key||e.key===prefixe+uid)){annuler(uid);actualiser()}
  })

  let boite=null
  function proposer(uid,code){
    if(boite||!uuid(code)||compte()!==uid||choix(uid)==='retrait'||uuid(choix(uid)))return
    const d=document.createElement('dialog')
    if(!d.showModal)return
    d.className='accord-oral'
    d.setAttribute('aria-labelledby','titre-accord-oral')
    d.innerHTML=
      '<h2 id="titre-accord-oral" tabindex="-1" autofocus>Aider à mieux reconnaître les récitations ?</h2>'+
      '<p>Si tu acceptes, ALAQ recevra automatiquement tes <b>prochaines prises</b> sur cet appareil et la référence de l’exercice.</p>'+
      '<p>L’équipe autorisée les écoutera pour améliorer la reconnaissance. Elles sont liées à ton compte et supprimées sous 14 jours.</p>'+
      '<p>Tu peux refuser et continuer. Pour retirer ton accord et effacer tes prises, va dans <b>Paramètres → Partage de mes récitations</b>.</p>'+
      '<p>Réservé aux adultes. Enregistre uniquement ta voix.</p>'+
      '<p role="status"></p><div><button type="button">Non merci</button><button type="button">J’accepte l’envoi automatique</button></div>'
    const [non,oui]=d.querySelectorAll('button')
    const info=d.querySelector('[role=status]')
    let attente=false
    function fermer(){
      if(boite!==d)return
      boite=null;d.close();d.remove();actualiser()
    }
    function refuser(){
      if(attente)retirer(uid).then(actualiser)
      else if(!uuid(choix(uid))&&choix(uid)!=='retrait')definir(uid,'non')
      fermer()
    }
    d.oncancel=e=>{e.preventDefault();refuser()}
    non.onclick=refuser
    oui.onclick=async()=>{
      if(attente||compte()!==uid||choix(uid)==='retrait')return fermer()
      attente=true;oui.disabled=true
      info.textContent='Enregistrement de ton choix…'
      const ok=await rpc(uid,'voix_accepter',{p_code:code,p_accord:version})
      if(boite!==d)return
      if(ok===true&&compte()===uid&&!retraits.has(uid)&&choix(uid)!=='retrait'&&definir(uid,code)){
        fermer();return
      }
      attente=false
      if(ok===true)retirer(uid).then(actualiser)
      info.textContent='Partage désactivé. Tu pourras réessayer dans les paramètres.'
      non.textContent='Fermer';oui.hidden=true
    }
    document.body.append(d);boite=d;d.showModal();d.scrollTop=0
  }

  function actualiser(){
    const zone=document.getElementById('partage-oral')
    if(zone)reglages(zone)
  }
  async function reglages(zone){
    const uid=profilLocal()
    if(!uid||!zone)return
    const etat=choix(uid),actif=uuid(etat),retrait=etat==='retrait'||retraits.has(uid)
    let autre=false
    if(!actif&&!retrait){
      if(await rpc(uid,'voix_eligible')!==true)return
      autre=await rpc(uid,'voix_active',{p_autorisation:null})===true
    }
    if(uid!==profilLocal()||!zone.isConnected||etat!==choix(uid))return
    zone.hidden=false
    zone.innerHTML='<div class="ctt"><h3>Partage de mes récitations</h3></div><p role="status"></p><button class="prm-row" type="button"></button>'
    const action=zone.querySelector('button'),info=zone.querySelector('p')
    info.textContent=retrait?'Envois arrêtés. Suppression à confirmer en ligne.':
      actif?'Envoi automatique activé pour améliorer la reconnaissance. Conservation maximale de 14 jours.':
      autre?'Partage actif sur un autre appareil. Aucun envoi depuis celui-ci.':'Envoi automatique désactivé.'
    action.textContent=retrait?'Réessayer la suppression':actif||autre?'Retirer mon accord et supprimer mes prises':'Choisir de partager mes prises'
    action.onclick=async()=>{
      if(profilLocal()!==uid||choix(uid)!==etat)return actualiser()
      action.disabled=true
      if(actif||autre||retrait){
        info.textContent='Envois arrêtés. Suppression en cours…'
        await retirer(uid)
        actualiser()
      }else{
        const code=await rpc(uid,'voix_proposition')
        action.disabled=false
        if(uuid(code))proposer(uid,code)
        else info.textContent='Partage indisponible. Réessaie plus tard.'
      }
    }
  }

  // L'accord doit précéder le début de la prise et être encore valable
  // au moment de l'envoi. Pas de file hors ligne ni de rattrapage.
  function debut(profil){
    const uid=compte()
    if(!uid||!profil||!enLigne())return null
    const code=choix(uid)
    if(code==='retrait'||retraits.has(uid)){reprendre();return null}
    if(!permis(uid,code))return null
    let fait=false
    return async creerWav=>{
      if(fait||!permis(uid,code)||!enLigne())return
      fait=true
      const wav=creerWav()
      if(!wav||wav.type!=='audio/wav'||wav.size<8044||wav.size>1920044)return
      const valide=()=>permis(uid,code)
      const actif=await rpc(uid,'voix_active',{p_autorisation:code},valide)
      if(!valide()||actif!==true){
        if(actif===false&&valide()){definir(uid,'non');actualiser()}
        return
      }
      const bytes=new Uint8Array(await wav.arrayBuffer())
      if(!valide())return
      let brut=''
      for(let i=0;i<bytes.length;i+=8192)brut+=String.fromCharCode(...bytes.subarray(i,i+8192))
      await rpc(uid,'voix_envoyer',{p_code:crypto.randomUUID(),p_profil:profil,
        p_audio:btoa(brut),p_accord:version,p_autorisation:code},valide)
    }
  }

  // Proposer une seule fois après un premier essai local, micro fermé.
  // Une acceptation ne peut jamais partager cet essai a posteriori.
  async function inviter(encoreIci){
    const uid=compte()
    if(!uid||choix(uid)!==null||boite||!enLigne()||retraits.has(uid))return
    const code=await rpc(uid,'voix_proposition')
    if(uuid(code)&&encoreIci()&&choix(uid)===null&&!document.hidden)proposer(uid,code)
  }
  window.AlaqPartageOral={debut,inviter,reglages,reprendre}
})()
