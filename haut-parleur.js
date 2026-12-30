/* spkSVG d’ALAQ (6b40be6f), cadre de 52 × 34. Les trois ondes
   s’éclairent à tour de rôle. Le cône reste fixe, même pendant la lecture.
   Point commun des scripts classiques, des modules ES et des disques intégrés. */
(function installer(ici) {
  'use strict';
  if (ici.AlaqEcoute) return;
  const doc = ici.document;
  function dessin(classe) {
    return '<svg class="spk' + (classe ? ' ' + classe : '') + '" viewBox="0 0 52 34" aria-hidden="true" focusable="false">' +
      '<path class="hp-cone" fill="currentColor" d="M5 12.5h7l9-7.5a1.6 1.6 0 012.6 1.2v21.6a1.6 1.6 0 01-2.6 1.2l-9-7.5H5a2 2 0 01-2-2v-5a2 2 0 012-2z"/>' +
      '<g fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round">' +
      '<path class="hp-onde" d="M30 12.5a7 7 0 010 9"/>' +
      '<path class="hp-onde" d="M35.5 8a13 13 0 010 18"/>' +
      '<path class="hp-onde" d="M41 3.5a19 19 0 010 27"/></g></svg>';
  }

  const style = [
    '.spk .hp-cone{fill:currentColor;stroke:none}',
    '.spk .hp-onde{fill:none;stroke:currentColor;stroke-width:2.8;stroke-linecap:round;opacity:.22}',
    '@media(prefers-reduced-motion:no-preference){',
    '.spk[data-lecture] .hp-onde{animation:alaq-onde .78s ease-out infinite}',
    '.spk[data-lecture] .hp-onde:nth-child(2){animation-delay:.13s}',
    '.spk[data-lecture] .hp-onde:nth-child(3){animation-delay:.26s}',
    '@keyframes alaq-onde{0%{opacity:.15}38%{opacity:1}100%{opacity:.15}}',
    '}'
  ].join('\n');
  if (doc?.head && doc.createElement && !doc.getElementById?.('alaq-ecoute')) {
    const feuille = doc.createElement('style');
    feuille.id = 'alaq-ecoute';
    feuille.textContent = style;
    doc.head.appendChild(feuille);
  }

  // Les anciennes cartes de vocabulaire appellent le son sans passer leur
  // élément. Ne retenir l’icône touchée que le temps de ce geste.
  const icone = el => el?.matches?.('svg.spk') ? el : el?.querySelector?.('svg.spk');
  let touche = null;
  function retenir(e) {
    const el = e.target?.closest?.('svg.spk,button,[role="button"],.spkbtn,.opt,.wspk');
    touche = icone(el);
    if (touche) setTimeout(() => { touche = null; }, 0);
  }
  doc?.addEventListener?.('click', retenir, true);
  doc?.addEventListener?.('pointerdown', retenir, true);

  // Un même lecteur audio du pool iOS peut servir plusieurs fois. Ne jamais
  // piloter l'animation avec un délai ou l'état sélectionné d'une réponse.
  const liens = new WeakMap();
  const actifs = new WeakMap();
  function lier(piste, bouton) {
    if (!piste?.addEventListener || !piste.removeEventListener) return;
    liens.get(piste)?.();
    const cible = icone(bouton) || touche || doc?.querySelector?.('svg.spk.on');
    if (!cible) return;
    actifs.get(cible)?.();
    const lire = () => {
      if (!piste.paused && !piste.ended && !piste.muted) cible.setAttribute('data-lecture','');
    };
    const silence = () => cible.removeAttribute('data-lecture');
    // La pause de la prise précédente peut arriver après la relance du pool.
    const pause = () => { if (piste.paused) silence(); };
    const evenements = {playing:lire, waiting:silence, pause, ended:retirer, error:retirer, abort:pause, emptied:pause};
    function retirer() {
      silence();
      for (const [type,action] of Object.entries(evenements)) piste.removeEventListener(type,action);
      liens.delete(piste);
      actifs.delete(cible);
    }
    actifs.set(cible,retirer);
    liens.set(piste,retirer);
    for (const [type,action] of Object.entries(evenements)) piste.addEventListener(type,action);
    if (piste.readyState >= 3 && !piste.paused) lire();
    return retirer;
  }
  ici.AlaqEcoute = {dessin, lier};
})(globalThis);
