/* ALAQ — un montage par type de carte. Ce fichier est exécuté dans le document
   qui porte l'exercice, y compris dans les lecteurs intégrés. Aucun état de
   leçon ne sort de ce document. Les libellés ordinaires passent par textContent. */
(function installer(ici) {
  'use strict';
  function nouveau(parent, tag, classe) {
    const node = parent.ownerDocument.createElement(tag);
    node.className = classe;
    if (tag === 'button') node.type = 'button';
    parent.append(node);
    return node;
  }
  // Un même rendu de question, du modèle aux réponses. Les classes de
  // raccordement (opts, grid, etc.) restent disponibles pour l'aide et la loupe.
  // Les formes et les dimensions communes se ciblent par data-question,
  // data-qcm-modele et data-qcm-carte, jamais par le numéro de disque.
  const onde = () => globalThis.AlaqEcoute.dessin();
  /* Sur WebKit, actualBoundingBoxAscent de ن comprend parfois la hauteur
     d’un alif en plus du point. Mesurer le dessin sur fond transparent, une
     seule fois par mot et police. Conserver les métriques du navigateur si la
     lecture des pixels est indisponible ou si le texte dépasse le cadre. */
  function encre(el, canevas) {
    const cs = getComputedStyle(el);
    const police = cs.fontStyle + ' ' + cs.fontWeight + ' 64px ' + cs.fontFamily;
    const texte = el.textContent.trim(), cle = police + '|' + texte;
    const cache = encre.cache || (encre.cache = new Map());
    let mesure = cache.get(cle);
    if (!mesure) {
      const g = canevas.getContext('2d', { willReadFrequently: true });
      if (!g) return {};
      g.font = police;
      g.direction = 'rtl';
      g.textAlign = 'center';
      const m = g.measureText(texte);
      mesure = [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight];
      const w = Math.ceil(m.width / 2 + 20) * 2;
      if (w <= canevas.width && !encre.indisponible) {
        g.clearRect(0, 0, w, 150);
        g.fillText(texte, w / 2, 100);
        try {
          const pixels = g.getImageData(0, 0, w, 150).data;
          let haut = 150, bas = 0, gauche = w, droite = 0;
          for (let k = 3, y = 0; y < 150; y++) {
            for (let x = 0; x < w; x++, k += 4) {
              if (pixels[k] < 24) continue;
              if (x < gauche) gauche = x;
              if (x > droite) droite = x;
              if (y < haut) haut = y;
              bas = y;
            }
          }
          if (haut > 0 && bas > haut && bas < 149 && gauche > 0 && droite < w - 1) {
            mesure = [100 - haut, bas + 1 - 100, Math.max(w - 2 * gauche, 2 * (droite + 1) - w)];
          }
        } catch { encre.indisponible = true; }
      }
      if (cache.size >= 300) cache.clear();
      cache.set(cle, mesure);
    }
    const k = parseFloat(cs.fontSize) / 64;
    return { monte: mesure[0]*k, descend: mesure[1]*k, largeur: mesure[2]*k };
  }

  /* où est la ligne de base dans la page : une sonde de largeur et de hauteur nulles, posée sur la ligne de base du texte */
  function sondeDeBase(el) {
    const sonde = document.createElement('i');
    sonde.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    el.appendChild(sonde);
    return sonde;
  }

  function centrer(textes) {
    if (!textes.length) return;
    const canevas = centrer.canevas || (centrer.canevas = document.createElement('canvas'));
    const echelles = new Map(), mesures = [];
    // Grouper les écritures avant les lectures pour mesurer l’alphabet en une passe.
    for (const el of textes) {
      el.style.transform = '';
      if (el.textContent.trim()) mesures.push({ el, sonde: sondeDeBase(el) });
    }
    for (const m of mesures) {
      const { el, sonde } = m;
      const carte = el.parentElement, cs = getComputedStyle(el);
      const taille = parseFloat(cs.fontSize), ligne = parseFloat(cs.lineHeight);
      const r = carte.getBoundingClientRect(), zone = el.getBoundingClientRect();
      if (!(taille > 0) || !r.height || !r.width || !carte.offsetHeight) continue;
      const k = r.height / carte.offsetHeight;
      if (zone.height > ligne * k * 1.5) continue;
      const { monte, descend, largeur } = encre(el, canevas);
      if (!(monte + descend > 0)) continue;
      // Un seul facteur pour la rangée de réponses ou les 28 lettres, en
      // incluant les voyelles et les points. Ne jamais agrandir au-delà du style.
      // Un mot classé reste à la même échelle que ceux encore à classer.
      const groupe = carte.closest?.('.tri-commun[data-tri=mots]') || carte.parentElement;
      const vertical = (carte.clientHeight - 2 * Math.max(4, carte.clientHeight * .11)) / (monte + descend);
      const horizontal = (carte.clientWidth - 10) / (largeur || 1);
      if (vertical <= 0 || horizontal <= 0) continue;
      echelles.set(groupe, Math.min(echelles.get(groupe) ?? 1, vertical, horizontal));
      const centre = zone.top + zone.height / 2;
      const milieu = sonde.getBoundingClientRect().bottom - (monte - descend) / 2 * k;
      Object.assign(m, { groupe, taille, k, centre, milieu, cible: r.top + r.height / 2 });
    }
    for (const m of mesures) {
      m.sonde.remove();
      if (!m.groupe) continue;
      const facteur = echelles.get(m.groupe);
      // Recentrer l’encre autour de la nouvelle origine après mise à l’échelle.
      const dy = (m.cible - m.centre - (m.milieu - m.centre) * facteur) / m.k + (m.el.parentElement.hasAttribute('data-qcm-carte') ? .8 : .25);
      if (Math.abs(dy) < .25 && facteur === 1) continue;
      m.el.style.transform = 'translateY(' + (dy / m.taille).toFixed(4) + 'em)' +
        (facteur < 1 ? ' scale(' + facteur.toFixed(4) + ')' : '');
    }
  }

  // Le même centrage optique sert aux réponses et au modèle dans les deux lecteurs.
  // Les indices de couleur ou les mots reliés conservent leurs balises internes.
  function texteArabe(zone, o) {
    const texte = nouveau(zone,'span','ar');
    texte.dataset.encre = '';
    if (o.visuel !== undefined) texte.innerHTML = o.visuel;
    else texte.textContent = o.texte;
  }
  function centrerChoix() {
    encre.cache?.clear();
    centrer(document.querySelectorAll('[data-encre]'));
  }
  if (typeof document !== 'undefined') {
    document.fonts?.addEventListener?.('loadingdone',centrerChoix);
    ici.addEventListener?.('resize',centrerChoix);
  }

  function modeleQcm(zone, o) {
    const support = o.cadre ? nouveau(zone,'div',o.cadre.classe || '') : zone;
    if (o.cadre?.id) support.id = o.cadre.id;
    const audio = o.type === 'audio';
    const m = nouveau(support,audio||o.lire?'button':'div',o.classe ?? (audio?'listen':''));
    m.dataset.qcmModele = o.type;
    if (o.id) m.id = o.id;
    if (o.lire) m.onclick = () => o.lire(m);
    if (audio) {
      m.innerHTML = onde();
      m.setAttribute('aria-label',o.libelle || 'Réécouter');
      if (o.texte) nouveau(m,'span','').textContent = o.texte;
    } else {
      m.lang = o.type;
      if (o.type === 'ar') {
        m.dir = 'rtl';
        texteArabe(m, o);
        if (m.textContent.replace(/[\sـ\u064b-\u065f]/gu,'').length===1) m.dataset.glyphe='';
      } else if (o.visuel !== undefined) m.innerHTML = o.visuel;
      else m.textContent = o.texte;
    }
    return m;
  }
  function qcm(zone, specification, adapter) {
    // L'API par tableau reste celle des grilles déjà montées et des tests unitaires.
    const simple = Array.isArray(specification);
    const q = simple ? {options:specification,carte:adapter} : specification;
    const variante = q.variante || 'choix';
    const support = q.classeModeles ? nouveau(zone,'div',q.classeModeles) : q.support || zone;
    const modeles = (q.modeles || (q.modele ? [q.modele] : [])).map(o=>modeleQcm(support,o));
    const direct = q.direct === true || simple && ['opts','choices','options','grid'].some(n=>zone.classList.contains(n));
    const groupe = direct ? zone : nouveau(zone,'div',q.classe ?? 'choices col');
    if (q.id) groupe.id = q.id;
    if (q.dir) groupe.dir = q.dir;
    if (q.lang) groupe.lang = q.lang;
    groupe.dataset.question = variante;
    // Le nombre et le contenu des propositions déterminent la disposition.
    const quiz = variante === 'choix';
    if (quiz) {
      groupe.dataset.qcm = String(q.options.length);
      for (const modele of modeles) modele.dataset.question = variante;
    }
    if (variante === 'choix' || variante === 'mots') groupe.dataset.exercice = 'qcm';
    groupe.replaceChildren();
    const boutons = q.options.map((option,i) => {
      const o = q.carte ? q.carte(option,i) : {texte:option};
      const type = o.type || (o.audio?'audio':o.lang || (/[ء-ي]/.test(o.texte)?'ar':'fr'));
      // Un bouton entre deux lettres casserait les ligatures du mot.
      const lettre = variante === 'lettres';
      const b = nouveau(groupe,lettre?'span':'button',o.classe ?? (lettre?'':type==='audio'?'listen':'card'));
      if (lettre) {
        b.tabIndex=0;
        b.setAttribute('role','button');
        b.onkeydown=e=>{
          if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();b.click();}
        };
      }
      if (o.id) b.id = o.id;
      if (o.donnees) Object.assign(b.dataset, o.donnees);
      b.dataset.qcmCarte = type;
      b.dataset.reponse = '';
      if (o.lang || type==='ar') b.lang = o.lang || type;
      if (o.dir) b.dir = o.dir;
      if (type==='audio') {
        b.setAttribute('aria-label','Écouter la réponse ' + (i+1));
        b.innerHTML = onde();
      } else if (quiz && type==='ar') texteArabe(b,o);
      else if (o.visuel !== undefined) b.innerHTML = o.visuel; // fragment fourni par le moteur
      else b.textContent = o.texte;
      if (o.toucher) b.onclick = () => o.toucher(b,i);
      if (o.preparer) o.preparer(b,i);
      return b;
    });
    if (quiz && typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(()=>{
        if (!groupe.isConnected) return;
        const textes = [...modeles,...boutons].map(e=>e.querySelector('[data-encre]')).filter(Boolean);
        if (textes.length) centrer(textes);
      });
    }
    return simple ? boutons : {groupe,boutons,modele:modeles[0],modeles};
  }

  // Même prise par clic/clavier et même glissement pour les lignes et les
  // colonnes. La réponse est évaluée par le plateau, jamais par le geste.
  function gestesTri(cartes,cibles,{prendre,poser,signal,marge=0,fantome}){
    let actif=null;
    const ev=signal?{signal}:undefined;
    const doc=cartes[0].ownerDocument;
    function viser(e){
      const sous=doc.elementFromPoint(e.clientX,e.clientY);
      const direct=cibles.find(l=>l.contains(sous));
      if(direct||!marge)return direct;
      return cibles.find(l=>{
        const r=l.getBoundingClientRect();
        return e.clientX>=r.left-marge&&e.clientX<=r.right+marge&&e.clientY>=r.top-marge&&e.clientY<=r.bottom+marge;
      });
    }
    function liberer(e,depot=false){
      if(!actif||(e&&actif.id!==e.pointerId))return;
      const {carte,copie,controle}=actif;
      actif=null;controle.abort();
      copie?.remove();
      if(copie)fantome?.(null);
      for(const cible of cibles)cible.classList.remove('vise');
      carte.style.opacity='';
      if(!depot||!copie||!carte.isConnected)return;
      const cible=viser(e);
      if(cible)poser(cible);
    }
    signal?.addEventListener('abort',()=>liberer(),{once:true});
    for(const cible of cibles)cible.addEventListener('click',()=>poser(cible),ev);
    for(const carte of cartes){
      const libre=()=>!carte.disabled&&!carte.classList.contains('gone');
      // Un clic issu d'un geste déjà traité ne doit ni remettre la carte
      // en main ni couper le son en le lançant une deuxième fois.
      carte.addEventListener('click',e=>{if(!e.detail&&libre()&&!actif)prendre(carte)},ev);
      carte.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0||!libre()||actif)return;
        const controle=new AbortController(),vie={signal:controle.signal};
        actif={carte,id:e.pointerId,controle};
        prendre(carte);
        carte.setPointerCapture(e.pointerId);
        carte.addEventListener('pointermove',v=>{
          if(v.pointerId!==e.pointerId)return;
          if(!actif.copie){
            if(Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<7)return;
            const copie=actif.copie=nouveau(doc.body,'span','tri-glisse');
            copie.lang='ar';copie.setAttribute('aria-hidden','true');
            copie.textContent=carte.textContent;
            carte.style.opacity='.45';fantome?.(copie);
          }
          actif.copie.style.left=v.clientX+'px';actif.copie.style.top=v.clientY+'px';
          const cible=viser(v);
          for(const ligne of cibles)ligne.classList.toggle('vise',ligne===cible);
        },vie);
        carte.addEventListener('pointercancel',liberer,vie);
        carte.addEventListener('lostpointercapture',liberer,vie);
        carte.addEventListener('pointerup',v=>liberer(v,true),vie);
        doc.addEventListener('visibilitychange',()=>{if(doc.hidden)liberer()},vie);
        doc.addEventListener('lostpointercapture',v=>liberer(v),vie);
      },ev);
    }
  }

  function titreTri(reste,nom='mot'){
    return reste?reste+' '+nom+(reste===1?'':'s')+' à ranger':'Tout est rangé !';
  }

  // Ordre de lecture du plateau, de droite à gauche. Une lettre qui
  // ne se lie pas à gauche se montre aussi en contexte médian et initial.
  function formesLettre(l){
    if(l==='ء')return [l,l,l,l];
    const suite=!'اأإآٱدذرزوؤةى'.includes(l);
    return [suite?l+'ـ':l,suite?'ـ'+l+'ـ':'ـ'+l,'ـ'+l,l];
  }
  function positions(zone,{lettre,toucher,ecouter,fin}){
    const plateau=nouveau(zone,'div','positions-lettre');
    plateau.dataset.exercice='positions';
    const source=nouveau(plateau,'button','position-source');
    source.id='dragSrc';source.lang='ar';source.setAttribute('aria-pressed','false');
    texteArabe(source,{texte:lettre});
    const rangee=nouveau(plateau,'div','fourcells');
    rangee.dir='rtl';
    const formes=formesLettre(lettre);
    const cases=['Début','Milieu','Fin','Isolée'].map((nom,index)=>{
      const cible=nouveau(rangee,'button','fourc');
      const pos=(index+1)%4;
      cible.dataset.pos=pos;cible.id='cell'+pos;
      const place=nouveau(cible,'span','position-forme');
      place.id='fc'+pos;place.lang='ar';
      const legende=nouveau(cible,'span','position-nom');
      legende.dir='ltr';legende.textContent=nom;
      return cible;
    });
    let reste=cases.length;
    const recaler=()=>requestAnimationFrame(()=>{
      if(plateau.isConnected)centrer(plateau.querySelectorAll('[data-encre]'));
    });
    recaler();
    gestesTri([source],cases,{
      prendre(){
        toucher?.();
        source.setAttribute('aria-pressed','true');
      },
      fantome(copie){copie?.classList.add('position-fantome')},
      poser(cible){
        if(!reste||cible.classList.contains('lit'))return;
        toucher?.();
        source.setAttribute('aria-pressed','false');
        texteArabe(cible.firstElementChild,{texte:formes[cases.indexOf(cible)]});
        cible.classList.add('lit');
        cible.disabled=true;
        recaler();
        const derniere=--reste===0;
        if(derniere)source.disabled=true;
        ecouter(lettre,derniere?()=>{if(plateau.isConnected)fin()}:null);
      }
    });
    return {source,cases};
  }

  // Un seul plateau pour les mots et les formes, en leçon et en révision.
  // Une forme garde sa position en lecture arabe quel que soit l'ordre de dépôt.
  function tri(zone,{paniers,mots,lettres},options) {
    if(lettres){
      paniers=lettres.map(sig=>({cle:sig,sig}));
      mots=lettres.flatMap(cle=>{
        const formes=[...new Set(formesLettre(cle).slice(0,3))];
        return formes.map((w,rang)=>({cle,w,rang}));
      });
    }
    const plateau=nouveau(zone,'div','tri-commun');
    plateau.dataset.tri=lettres?'formes':'mots';
    const banque=nouveau(plateau,'div','trirow');
    banque.id='trirow';
    banque.dir='rtl';
    const decompte=nouveau(plateau,'div','tri-reste');
    decompte.setAttribute('role','status');
    const grille=nouveau(plateau,'div','paniers');
    grille.dataset.exercice='tri';
    const colonnes=mots.length===4?2:3;
    banque.style.setProperty('--colonnes',colonnes);
    plateau.style.setProperty('--rangees',Math.ceil(mots.length/colonnes));
    plateau.style.setProperty('--familles',paniers.length);
    let prise=null,reste=mots.length;
    const lignes=paniers.map(({cle,sig,fr})=>{
      const ligne=nouveau(grille,'div','panier');
      ligne.dataset.cle=cle;
      if(sig==='نْ'||sig==='نّ')ligne.dataset.signe=sig==='نْ'?'soukoun':'chedda';
      const titre=nouveau(ligne,'button','psig');
      titre.lang=fr?'fr':'ar';titre.textContent=sig;
      const cases=nouveau(ligne,'span','pmots');
      cases.dir='rtl';
      const nombre=mots.filter(m=>m.cle===cle).length;
      cases.style.setProperty('--places',nombre);
      for(let i=0;i<nombre;i++)nouveau(cases,'span','case-tri');
      return ligne;
    });
    const cartes=mots.map(m=>({...m,ligne:lignes[paniers.findIndex(p=>p.cle===m.cle)]}));
    // Un brassage peut par hasard donner deux lignes déjà classées.
    // Dans ce cas, croiser deux cartes pour garder un vrai travail de tri.
    const ordre=options.melanger(cartes);
    const autre=ordre.findIndex(c=>c.cle!==ordre[0].cle);
    if(autre>=colonnes)[ordre[1],ordre[autre]]=[ordre[autre],ordre[1]];
    function guide(){
      const carte=prise||ordre.find(c=>!c.b.disabled);
      return [carte?.b,carte?.ligne];
    }
    function choisir(carte){
      if(prise){
        prise.b.classList.remove('choisi','tri-faux');
        prise.b.setAttribute('aria-pressed','false');
      }
      prise=carte;
      if(prise){
        prise.b.classList.add('choisi');
        prise.b.setAttribute('aria-pressed','true');
      }
      const nom=lettres?'forme':'mot';
      decompte.textContent=titreTri(reste,nom);
      options.choix?.(prise?.b,prise?.ligne||guide()[0]);
    }
    function ranger(ligne){
      if(!prise||!reste||!plateau.isConnected)return;
      options.toucher?.();
      const carte=prise,{b,w,rang}=carte;
      clearTimeout(carte.retard);
      b.classList.remove('tri-faux');
      if(carte.ligne!==ligne){
        void b.offsetWidth;
        b.classList.add('tri-faux');
        carte.retard=setTimeout(()=>b.classList.remove('tri-faux'),520);
        options.erreur?.(carte);
        return;
      }
      const place=rang==null?ligne.querySelector('.case-tri:empty'):ligne.querySelectorAll('.case-tri')[rang];
      if(!place||place.firstChild)return;
      const mot=nouveau(place,'button','mot-trie');
      mot.lang='ar';texteArabe(mot,{texte:w});
      mot.setAttribute('aria-label','Retirer '+w);
      mot.onclick=e=>{
        e.stopPropagation();
        if(!reste)return;
        if(prise){ranger(ligne);return}
        options.toucher?.();mot.remove();b.disabled=false;b.classList.remove('gone');reste++;choisir(null);
      };
      b.disabled=true;b.classList.add('gone');
      reste--;choisir(null);
      centrer(plateau.querySelectorAll('[data-encre]'));
      if(!reste){
        for(const ligne of lignes){ligne.querySelector('.psig').disabled=true;ligne.setAttribute('aria-disabled','true')}
        for(const mot of grille.querySelectorAll('.mot-trie')){mot.disabled=true;mot.removeAttribute('aria-label')}
      }
      options.juste?.(carte,reste,!carte.acquis);
      carte.acquis=true;
      if(!reste)options.fin?.();
    }
    for(const carte of ordre){
      const b=carte.b=nouveau(banque,'button','chipmot');
      b.lang='ar';b.dir='rtl';texteArabe(b,{texte:carte.w});
      b.dataset.cle=carte.cle;b.dataset.w=carte.w;
      b.setAttribute('aria-pressed','false');
    }
    gestesTri(ordre.map(c=>c.b),lignes,{
      prendre(b){options.toucher?.();choisir(ordre.find(c=>c.b===b))},
      poser:ranger
    });
    choisir(null);
    requestAnimationFrame(()=>{
      if(plateau.isConnected)centrer(banque.querySelectorAll('[data-encre]'));
    });
    return {banque,grille,guide};
  }

  function clip(){
    const hote=ici.voyageSon?ici:ici.parent
    try{hote?.voyageSon?.('clip')}catch{}
  }
  function lecture(zone,items,{path,son,fin,texte,colonnes}){
    const board=nouveau(zone,'div','board lecture-syllabes')
    board.dir='rtl'
    board.style.setProperty('--colonnes',colonnes)
    const cases=items.map(s=>{
      const b=nouveau(board,'button','cell')
      b.lang='ar';b.dataset.syllabe=s
      if(texte)b.innerHTML=texte(s)
      else b.textContent=s
      return b
    })
    let index=0,actif=false
    const cible=()=>cases.find(b=>b.dataset.syllabe===path[index])
    function indiquerCible(){
      const b=cible()
      if(!b)return
      b.classList.add('lit')
      b.setAttribute('aria-current','step')
    }
    indiquerCible()
    for(const b of cases)b.onclick=async()=>{
      if(actif)return
      actif=true;b.classList.add('playing')
      // An-Nās résout après sa propre relance. Un échec explicite
      // laisse la même syllabe à écouter, même à la dernière case.
      let lu=false
      try{lu=(await son(b.dataset.syllabe,b))!==false}
      catch{lu=false}
      finally{b.classList.remove('playing');actif=false}
      if(!board.isConnected)return
      if(!lu||b!==cible()){
        if(!ici.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
          cible()?.animate?.([{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}],{duration:420})
        return
      }
      b.removeAttribute('aria-current')
      b.classList.replace('lit','soft')
      if(++index===path.length)fin()
      else indiquerCible()
    }
    return {cible,board}
  }
  // Les touches disponibles et la politique de correction viennent de la leçon.
  const commandes = {
    left: ['Vers la gauche', '<svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="3"><path d="M15.5 5 8.5 12l7 7"/></svg>'],
    right: ['Vers la droite', '<svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="3"><path d="M8.5 5l7 7-7 7"/></svg>'],
    del: ['Effacer', '<svg aria-hidden="true" viewBox="0 0 26 22" stroke-width="2.3"><path d="M8.5 2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-14L1.6 11z M13 7.5l7 7M20 7.5l-7 7"/></svg>'],
    empty: ['Tout effacer', '<svg aria-hidden="true" viewBox="0 0 24 24" stroke-width="2.5"><path d="M3 5v6h6 M3.5 11a8.5 8.5 0 1 1 1.6 6.2"/></svg>'],
  };
  function clavier(zone, lettres, opts = {}) {
    const ligne = opts.ligne || nouveau(zone, 'div', opts.outils || 'row');
    const actions = {};
    for (const nom of opts.ordre || ['left','right','del','empty']) {
      const [label, svg] = commandes[nom];
      const b = nouveau(ligne, 'button', 'aux');
      b.id = nom;
      b.setAttribute('aria-label', label);
      b.innerHTML = svg;
      if (opts.action) b.onclick = () => opts.action(nom);
      actions[nom] = b;
    }
    const pad = nouveau(zone, 'div', opts.grille || 'pad');
    pad.dataset.exercice = 'clavier';
    const touches = Array.from(lettres, (lettre, i) => {
      const b = nouveau(pad, 'button', 'key');
      b.lang = 'ar';
      b.textContent = opts.signe?.(lettre, i) ? 'ـ' + lettre : lettre;
      if (opts.touche) b.onclick = () => opts.touche(lettre);
      return b;
    });
    return { ligne, pad, touches, ...actions };
  }
  function modifier(texte, curseur, action, faute = -1) {
    const borne = i => Math.max(0, Math.min(texte.length, i));
    if (action === 'empty') return ['', 0];
    if (action === 'left') return [texte, borne(curseur + 1)];
    if (action === 'right') return [texte, borne(curseur - 1)];
    if (action === 'del') {
      const i = faute >= 0 ? faute : curseur - 1;
      return i < 0 ? [texte, 0] : [texte.slice(0, i) + texte.slice(i + 1), i];
    }
    return [texte.slice(0, curseur) + action + texte.slice(curseur + Number(faute === curseur)), curseur + action.length];
  }

  // À l’ouverture aucune traduction ne doit déjà être en face de son mot.
  // Une rotation garantit la terminaison, même si le tirage est constant.
  function sansVisAVis(ordre,melanger) {
    if (ordre.length < 2) return ordre.slice();
    for (let i=0;i<32;i++) {
      const tirage=melanger(ordre.slice());
      if (tirage.every((id,rang)=>id!==ordre[rang])) return tirage;
    }
    return ordre.slice(1).concat(ordre[0]);
  }

  // L’ordre du tirage et les écouteurs restent attachés aux boutons. Seul
  // le rang visuel de la colonne mobile change, jamais une paire déjà faite.
  // Source accessible dans la question, repères dans le pied commun.
  function progressionPaires(zone,total,signal){
    const source=nouveau(zone,'div','suivi-paires');
    source.setAttribute('role','status');
    source.setAttribute('aria-atomic','true');
    signal?.addEventListener('abort',()=>source.remove(),{once:true});
    return n=>{
      const texte=n+' paire'+(n>1?'s':'')+' sur '+total;
      if(ici.__alaqPlaces)ici.__alaqPlaces.peindre(source,texte,n,total);
      else source.textContent=texte;
    };
  }

  function alignerPaire(repere,fr){
    const rang=Array.prototype.indexOf.call(repere.parentNode.children,repere);
    const voisine=fr.parentNode.children[rang];
    if(!voisine||fr===voisine||voisine.matches('.faite,.trouve,.right'))return;
    const debut=fr.style.getPropertyValue('--ligne'),fin=voisine.style.getPropertyValue('--ligne');
    const col=fr.parentNode;
    // Conserver l’ordre de tabulation et les gestionnaires du premier toucher.
    const [haut,bas]=Array.prototype.indexOf.call(col.children,fr)<rang?[fr,voisine]:[voisine,fr];
    const apres=bas.nextSibling;
    const ecart=fr.offsetTop-voisine.offsetTop;
    if(debut && fin){
      fr.style.setProperty('--ligne',fin);
      voisine.style.setProperty('--ligne',debut);
    }
    col.insertBefore(bas,haut);
    col.insertBefore(haut,apres);
    if(!ecart||!fr.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    // Le décalage est exprimé en pixels CSS avant le zoom du lecteur. La
    // propriété translate reste indépendante du rebond vert de validation.
    const deplacer=(b,y,duree,plan)=>{
      const vol=b.animate([
        {translate:'0 '+y+'px',zIndex:plan},
        {translate:'0 0',zIndex:plan}
      ],{duration:duree,easing:'cubic-bezier(.22,.74,.22,1)'});
      vol.id='voyage-paire';
    };
    deplacer(fr,ecart,270,3);
    deplacer(voisine,-ecart,165,2);
  }

  // L'identité de chaque paire reste en mémoire. Un mouvement change les
  // positions dans le DOM, jamais les références utilisées par le jeu.
  function paires(zone,o) {
    const grille=nouveau(zone,'div',o.grille||'apf-cols duo');
    grille.dataset.exercice='paires';
    const total=o.colonnes[0].ordre.length;
    grille.style.setProperty('--rangs',String(total));
    const {sel='sel',ok='faite',ko='faux'}=o.classes||{};
    const cartes=[], faites=new Set();
    const compter=progressionPaires(zone,total,o.signal);
    compter(0);
    let prise=null;
    const annuler=()=>{
      if(prise){
        prise.b.classList.remove(sel);
        prise.b.setAttribute('aria-pressed','false');
      }
      prise=null;
    };
    function aide(){
      const libres=cartes.filter(c=>!faites.has(c.pi));
      const cible=prise||libres[0];
      return {choix:libres.map(c=>c.b),bons:libres.filter(c=>c.pi===cible.pi).map(c=>c.b)};
    }
    function prendre(c){
      if(c.b.disabled||o.actif&&!o.actif())return;
      if(faites.has(c.pi)){o.relire?.(c);return}
      const avant=prise, oppose=avant!==null&&avant.cote!==c.cote;
      annuler();
      clearTimeout(c.retour);
      c.b.classList.remove(ko);
      if(avant===c&&!o.garder?.(c)){o.selection?.(null);return}
      o.toucher?.(c,oppose);
      if(!oppose){
        prise=c;
        c.b.classList.add(sel);
        c.b.setAttribute('aria-pressed','true');
        o.selection?.(c);
        return;
      }
      const juste=avant.pi===c.pi;
      const paire={[avant.cote]:avant.b,[c.cote]:c.b};
      if(juste){
        faites.add(c.pi);
        compter(faites.size);
        avant.b.classList.add(ok);
        c.b.classList.add(ok);
        alignerPaire(paire[o.fixe],o.fixe===c.cote?avant.b:c.b);
      }else for(const item of [avant,c]){
        item.b.classList.add(ko);
        item.retour=setTimeout(()=>item.b.classList.remove(ko),o.delai??380);
      }
      o.verdict({juste,pi:c.pi,cartes:paire,nombre:faites.size,fini:faites.size===total});
    }
    const options=o.signal?{signal:o.signal}:undefined;
    for(const {cote,ordre,classe} of o.colonnes){
      const col=nouveau(grille,'div',o.colonne||'apf-col');
      ordre.forEach((pi,rang)=>{
        const b=nouveau(col,'button',classe);
        const item={b,pi,cote,rang};
        cartes.push(item);
        b.setAttribute('aria-pressed','false');
        o.contenu(item);
        // Une seule activation pour le doigt, la souris et le clavier.
        if(o.immediat)b.addEventListener('pointerdown',e=>{
          if(e.isPrimary&&e.button===0)prendre(item);
        },options);
        b.addEventListener('click',e=>{
          if(!o.immediat||e.detail===0||!window.PointerEvent)prendre(item);
        },options);
      });
    }
    return {grille,cartes,aide,annuler};
  }

  // Dans les lecteurs autonomes, une seule cible de la zone porte le
  // guide commun de lecteur-integre.css, même si les objets se déplacent.
  function indiquer(zone,cible) {
    const ancienne = zone.querySelector('[data-indice]');
    if (ancienne === cible) return;
    if (ancienne) ancienne.removeAttribute('data-indice');
    if (cible && zone.contains(cible)) cible.setAttribute('data-indice','');
  }
  const types = Object.freeze({qcm,positions,tri,clavier,lecture,paires});
  function monter(type,...args) {
    if(!Object.hasOwn(types,type)) throw Error('Type de cartes non enregistré '+type);
    return types[type](...args);
  }
  ici.AlaqCartes=Object.freeze({monter,indiquer,formesLettre,gestesTri,titreTri,clip,centrer,modifier,alignerPaire,sansVisAVis});
})(globalThis);
