/* ═══════════════════════════════════════════════════════════════════════════
   LE COMPTEUR EN PLACES (Myriam, 27/11, choix « A ») : une petite barre vide
   par chose à trouver, qui se remplit d'or. Au-delà de 7, le chiffre d'avant
   revient (Myriam, 28/11) : tant de barres ne se comptent plus d'un coup d'œil.
   ⛔ Le texte d'avant (« 2 », « ✓ », « 0 / 4 ») reste DANS l'élément, caché à
   l'œil : les lecteurs d'écran et les bancs le lisent.
   Les modules d'exercice importent `peindrePlaces` ; le lecteur, les gabarits,
   les bulles (script classique) et l'unité 8 passent par window.__alaqPlaces.
   ═══════════════════════════════════════════════════════════════════════════ */
/* ⚠️ « display » reste FAIBLE : un écran qui cache son compteur (fin de partie, loupe) doit toujours y arriver.
   ⚠️ La hauteur est celle de la ligne remplacée (1,2 × son texte) : plus haute, les écrans pleins défilaient. */
const CSS = `
.places{display:flex;justify-content:center;align-items:center}
#player.on #p-body .places.places,.places.places{width:auto;max-width:100%;min-width:0;min-height:1.2em;
  margin-left:auto;margin-right:auto;box-sizing:border-box;background:none;border:0;box-shadow:none;padding:0;animation:none;color:var(--gold2,#e8a94f)}
/* Le texte reste dans son contexte pour les lecteurs d’écran. Le retirer du
   flux libère aussi les marges et les intervalles des grilles et des flex. */
.places[data-au-pied]{
  position:absolute!important;overflow:hidden!important;clip-path:inset(50%)!important;
  width:1px!important;height:1px!important;min-height:0!important;min-width:0!important;
  margin:0!important;padding:0!important;pointer-events:none!important
}
:is(#p-foot,.nas-outils)>.vg-compteur:not([hidden]){
  position:absolute;display:flex;align-items:center;justify-content:center;left:max(15%,48px);right:max(15%,48px);
  top:0;height:var(--hauteur-outils,44px);pointer-events:none;color:var(--gold2,#e8a94f)
}
.vg-compteur[hidden],#p-foot:has(#fb:not(:empty))>.vg-compteur,
.nas-outils:has(+ :is(#pied,#p-foot):is(.bad,.ok))>.vg-compteur,
.nas-outils:has(+ :is(#pied,#p-foot) :is(#msg,#fb):not(:empty))>.vg-compteur,
.nas-outils:has(+ #msg:not(:empty))>.vg-compteur{display:none!important}
.nas-outils{position:relative}
.scb-outils:has(>[data-au-pied]:only-child){display:none!important}
.cpt-txt{flex:0 0 1px;width:1px;height:1px;margin-right:-1px;overflow:hidden;opacity:0;white-space:nowrap}
.cpt-rang{display:flex;direction:rtl;justify-content:center;align-items:center;gap:var(--cpt-g,10px);width:100%}
/* width ET flex-shrink : avec flex-basis seul, Chrome mesure la rangée sur le contenu (vide) et donne des bâtonnets de 4 px */
.cpt-nombre{font:900 18px/1.1 Nunito,sans-serif;direction:ltr}
.cpt-rang i{display:block;width:30px;flex:0 1 auto;min-width:0;height:11px;box-sizing:border-box;border:2px solid currentColor;border-radius:7px;transition:background-color .2s}
.cpt-rang i.pris{background:currentColor;animation:cpt-gonfle .45s ease-out}
@keyframes cpt-gonfle{45%{transform:scale(1.35)}}
@media (prefers-reduced-motion:reduce){.cpt-rang i.pris{animation:none}}
`;

function poserCSS() {
  if (typeof document === 'undefined' || !document.head || document.getElementById('cpt-styles')) return;
  const s = document.createElement('style');
  s.id = 'cpt-styles'; s.textContent = CSS;
  document.head.appendChild(s);
}

/* au-delà, le chiffre */
export const SEUIL_PLACES = 7;
const ecart = n => (n <= 6 ? '10px' : '6px');

// Une seule rangée par document. Les moteurs retrouvent leur compteur par
// son identifiant dans la question. Seuls les tirets se déplacent au pied.
// Le lecteur intégré monte ses outils après la première question.
const courants = new WeakMap();
function retirer(doc) {
  const etat = courants.get(doc);
  if (!etat) return;
  etat.obs?.disconnect();
  etat.source.removeAttribute('data-au-pied');
  etat.barre.remove();
  courants.delete(doc);
}
function installer(source, rang) {
  const doc = source.ownerDocument;
  if (!doc?.body || typeof MutationObserver !== 'function') return;
  const barre = doc.createElement('div');
  barre.className = 'vg-compteur';
  barre.setAttribute('aria-hidden', 'true');
  const texte = source.querySelector('.cpt-txt');
  const placer = () => {
    if (!texte.isConnected || !source.contains(texte)) {
      retirer(doc);
      return;
    }
    const pied = doc.querySelector('.nas-outils') || doc.getElementById('p-foot');
    if (!pied || source.closest('#penModal')) return;
    if (barre.parentNode !== pied) {
      source.setAttribute('data-au-pied', '');
      barre.append(rang);
      pied.append(barre);
    }
    barre.hidden = !!source.closest('[hidden],.fin-cache');
  };
  const obs = new MutationObserver(placer);
  courants.set(doc, { source, rang, barre, obs });
  obs.observe(doc.body, { childList: true, subtree: true });
  for (let noeud = source; noeud && noeud !== doc.body; noeud = noeud.parentElement) {
    obs.observe(noeud, { childList: true, attributes: true, attributeFilter: ['hidden','class'] });
  }
  if (source.isConnected) placer();
}

/**
 * @param {Element} el     le compteur d'avant (la pastille, la ligne « x / y »)
 * @param {*}       texte  ce qu'il aurait écrit : gardé, caché
 * @param {number}  pris   combien de places remplies
 * @param {number} [total] combien de places ; absent = celui déjà peint
 */
export function peindrePlaces(el, texte, pris, total) {
  if (!el || typeof document === 'undefined') return;
  poserCSS();
  const doc = el.ownerDocument;
  const actif = courants.get(doc);
  const meme = actif?.source === el && el.querySelector('.cpt-txt');
  let rang = meme ? actif.rang : el.querySelector('.cpt-rang');
  /* toujours un entier : il est écrit dans du HTML */
  const t = Math.max(0, (total != null ? total : (rang ? rang.dataset.total : 0)) | 0);
  if (actif && (!meme || !rang || Number(rang.dataset.total) !== t)) retirer(doc);
  // Un long passage garde son décompte en chiffres, à la même place.
  const chiffreAuPied = t > SEUIL_PLACES && el.classList.contains('vs-c');
  if (t > SEUIL_PLACES && !chiffreAuPied) {
    const ecrit = String(texte), change = el.dataset.cpt !== undefined && el.dataset.cpt !== ecrit;
    el.dataset.cpt = ecrit;
    el.classList.remove('places', 'tick');
    el.textContent = ecrit;
    if (change) { void el.offsetWidth; el.classList.add('tick'); }   /* le sursaut d'avant, à chaque trouvaille */
    return;
  }
  el.classList.add('places');
  if (!rang || Number(rang.dataset.total) !== t) {
    el.innerHTML = '<span class="cpt-txt"></span><span class="cpt-rang" aria-hidden="true" data-total="' + t + '">' + '<i></i>'.repeat(chiffreAuPied ? 0 : t) + '</span>';
    rang = el.querySelector('.cpt-rang');
    rang.style.setProperty('--cpt-g', ecart(t));
  }
  if (!courants.has(doc)) installer(el, rang);
  if (chiffreAuPied) {
    rang.classList.add('cpt-nombre');
    rang.textContent = pris + ' / ' + t;
  }
  const txt = el.querySelector('.cpt-txt');
  if (txt) txt.textContent = String(texte);
  el.classList.remove('tick');
  [...rang.children].forEach((x, i) => x.classList.toggle('pris', i < pris));
}

if (typeof window !== 'undefined') window.__alaqPlaces = { peindre: peindrePlaces };
