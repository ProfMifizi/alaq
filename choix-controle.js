/* QCU et QCM. Le lecteur garde ses enregistrements, son barème et la
   navigation. Un changement de sélection n'est jamais une réponse. */
(function installer(ici) {
  'use strict';
  // Un seul enchaînement, quel que soit le lecteur de la prise. Une écoute
  // manuelle ou un autre écran invalident aussi le silence entre deux cartes.
  function enchainer({nombre, lire, actif, rang=0, version=()=>0, piste=()=>null,
                      delai=260, fin}) {
    function etape(i) {
      if (!actif()) return;
      if (i>=nombre) { fin?.(); return; }
      let achevee=false;
      lire(i,()=>{
        if (achevee || !actif()) return;
        achevee=true;
        const gen=version();
        function suivante(){
          if (!actif() || version()!==gen) return;
          if (i+1===nombre) { fin?.(); return; }
          setTimeout(()=>{if(version()===gen) etape(i+1);}, delai);
        }
        // Un lecteur peut appeler son filet de secours alors que le premier
        // son joue encore. Attendre la vraie fin pour ne pas le tronquer.
        const audio=piste();
        if (!audio || audio.paused || audio.ended || audio.error) return suivante();
        const fins=['ended','error','emptied'];
        function liberer(){
          for(const type of fins) audio.removeEventListener(type,liberer);
          suivante();
        }
        for(const type of fins) audio.addEventListener(type,liberer);
      });
    }
    etape(rang);
  }

  function monter({boutons, bons, next, cta, libre, modifier, toucher, ecouter, verdict,
                   defiler, motsEcoutes, quitter, classes = {}, actif = () => true}) {
    const cartes = Array.from(boutons), attendus = new Set(bons), choix = new Set();
    if (!attendus.size || [...attendus].some(b => !cartes.includes(b)))
      throw new Error('Choix sans réponse disponible');
    const noms = {choix:'chosen', juste:'right', faux:'bad', ...classes};
    let termine = false, ferme = false, bloque = false, lecture = false, tour = 0;
    const vivant = () => !ferme && actif();
    const groupe=cartes[0].parentElement;
    // Le registre des manches fournit une API de pied. Les autres lecteurs
    // donnent directement le bouton. Tous deux valident la même sélection.
    if (cta) next = groupe.ownerDocument.getElementById('cta');
    // Le geste est neutre. Seules les bonnes cases encore absentes reçoivent
    // un halo après dix secondes sans geste, hors consigne ou réécoute.
    let main, halo, modeleEnCours=false;
    function aide() {
      if (!motsEcoutes) return;
      clearTimeout(main); clearTimeout(halo);
      delete groupe.dataset.geste;
      for(const b of cartes) b.classList.remove('choix-indice');
      if(!vivant()||termine||bloque||modeleEnCours)return;
      main=setTimeout(()=>{
        if(vivant() && groupe.isConnected) groupe.dataset.geste='';
      },5000);
      halo=setTimeout(()=>{
        if(!vivant() || !groupe.isConnected)return;
        delete groupe.dataset.geste;
        for(const b of attendus) if(!choix.has(b)) b.classList.add('choix-indice');
      },10000);
    }
    const complet = () => !bloque && !lecture && choix.size === attendus.size;
    function afficher(b, etat) {
      for (const [cle, nom] of Object.entries(noms)) b.classList.toggle(nom, cle === etat);
      b.dataset.reponse = etat;
      b.setAttribute('aria-pressed',String(choix.has(b)));
    }
    function actualiser() {
      if (!vivant() || termine) return;
      if (next) {
        next.textContent = 'VALIDER';
        next.disabled = !complet();
        next.onclick = valider;
      }
      if (cta && complet()) cta.valider(valider);
      modifier?.([...choix], complet(), valider);
    }
    function valider() {
      if (!vivant() || termine || !complet()) return;
      termine = true;
      aide();
      const selection = [...choix];
      const faux = selection.filter(b => !attendus.has(b));
      const manques = [...attendus].filter(b => !choix.has(b));
      for (const b of cartes) {
        afficher(b, attendus.has(b) ? 'juste' : choix.has(b) ? 'faux' : '');
        if (!ecouter) b.setAttribute('aria-disabled','true');
      }
      if (next) {
        next.disabled = true;
        next.onclick = null;
        next.textContent = 'CONTINUER';
      }
      verdict({ok:!faux.length && !manques.length, selection, faux, manques});
      // Après le verdict, Continuer appartient à l'élève. Une réécoute ne
      // doit ni différer l'avancement, ni jouer au-dessus de l'écran suivant.
      if (quitter && next?.onclick) {
        const avancer=next.onclick;
        next.onclick=()=>{
          if(!vivant())return;
          ferme=true; ++tour;
          quitter();
          avancer();
        };
      }
    }
    function choisir(b,i) {
      if (!vivant() || bloque || b.disabled) return;
      if (termine) {
        if (ecouter) ecouter(b,i,()=>{});
        return;
      }
      aide();
      toucher?.(b,i);
      if (libre && !attendus.has(b)) { libre(b); return; }
      if (attendus.size === 1) {
        choix.clear();
        choix.add(b);
      } else if (choix.has(b)) choix.delete(b);
      else {
        if (choix.size === attendus.size) choix.delete(choix.values().next().value);
        choix.add(b);
      }
      for (const carte of cartes) afficher(carte,choix.has(carte) ? 'choix' : '');
      const identifiant = ++tour;
      lecture = !!ecouter;
      actualiser();
      if (libre) valider();
      ecouter?.(b,i,()=>{
        if (identifiant !== tour || !lecture) return;
        lecture = false;
        actualiser();
      });
    }
    cartes.forEach((b,i)=>{
      b.parentElement.dataset.choix = '';
      afficher(b,'');
      b.removeAttribute('aria-disabled');
      b.onclick = () => choisir(b,i);
    });
    actualiser();
    if (defiler && ecouter) enchainer({
      nombre:cartes.length, actif:()=>vivant() && !termine && !tour,
      lire:(i,fin)=>ecouter(cartes[i],i,fin),
      fin:typeof defiler==='function'?defiler:null
    });
    if(motsEcoutes){
      groupe.dataset.motsEcoutes='';
      aide();
    }
    return {
      modele(enCours){modeleEnCours=enCours;aide();},
      get fini(){return termine;},
      bloquer(v) {
        if (!vivant() || termine) return;
        bloque = !!v;
        aide();
        for (const b of cartes) b.disabled = bloque;
        actualiser();
      },
      annuler(){ferme=true; ++tour; aide();},
      valider
    };
  }
  // Le mot-modèle fait aussi office de bouton de réécoute. Dans une leçon
  // embarquée, utiliser le lecteur que le geste d'entrée a activé sur iOS.
  // Une iframe ouverte directement peut ne pas avoir reçu de geste. Dans ce
  // cas on retente au premier toucher, sans masquer le mot ni le verdict.
  let terminerMot, pisteLocale, lectureMot;
  function arreterMot() { terminerMot?.(); }
  function lireMot(source, bouton) {
    arreterMot();
    if (!source || !bouton) return;
    let piste;
    const url = new URL(source, document.baseURI).href;
    try {
      piste=ici.parent?.audioBeni?.(url);
    } catch { /* parent non accessible */ }
    if (!piste) {
      piste = pisteLocale ||= new Audio();
      piste.src=url;
    }
    const actif = () => terminerMot === finir;
    function jouer() {
      if (!actif()) return;
      if (!bouton.isConnected) return finir();
      piste.play().catch(e=>{
        if (!actif()) return;
        if (e.name!=='NotAllowedError') return finir();
        document.addEventListener('click', reprendre, true);
      });
    }
    function reprendre(e) {
      document.removeEventListener('click', reprendre, true);
      if (!bouton.contains(e.target)) jouer();
    }
    function signal() { bouton.classList.add('playing'); }
    function finir(e) {
      // Un lecteur réutilisé peut encore recevoir le « pause » de sa
      // prise précédente après le nouvel appel à play() sur Safari.
      if (!actif() || (e?.type==='pause' && !piste.paused)) return;
      terminerMot=lectureMot=null;
      document.removeEventListener('click', reprendre, true);
      piste.removeEventListener('playing',signal);
      for(const nom of ['ended','error','pause']) piste.removeEventListener(nom,finir);
      bouton.classList.remove('playing');
      if (piste.src===url) piste.pause();
    }
    lectureMot=piste;
    terminerMot=finir;
    ici.AlaqEcoute?.lier(piste,bouton);
    piste.addEventListener('playing',signal);
    for(const nom of ['ended','error','pause']) piste.addEventListener(nom,finir);
    jouer();
  }
  ici.addEventListener?.('pagehide',arreterMot);
  ici.AlaqChoix = {monter,enchainer,lireMot,arreterMot,pisteMot:()=>lectureMot};
})(globalThis);
