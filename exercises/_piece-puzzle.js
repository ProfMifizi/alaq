/* ═══════════════════════════════════════════════════════════════════════════
   LA PIÈCE DE PUZZLE — dessin commun à tous les assemblages.

   🔴 LE BOUT ARRONDI EST DESSINÉ À L'INTÉRIEUR DU CADRE DE LA PIÈCE (Myriam, LOT 5 du
   12/12 : « une seule pièce de puzzle, bout dessiné à l'intérieur de son cadre »).
   Avant, la languette sortait du bord gauche de la pièce et ne se voyait que grâce à
   `overflow:visible` sur le SVG. Sur iPhone, l'ombre portée de la pièce (`filter:
   drop-shadow`, app.css) et son calque (`will-change:transform`) ne retiennent que le
   cadre : au bout d'une ou deux secondes, Safari recoupait la languette, et il restait
   une encoche blanche coupée à gauche de الـ. Ici, rien ne dépasse : la pièce à
   languette est plus large de TAB px, la languette occupe cette bande, et le trait
   (2,5 px) est rentré de P px sur chaque bord pour ne jamais être rogné.

   Géométrie : `tab` = corps de `w` px + languette à GAUCHE (la rangée est en rtl, la
   pièce-article est à droite du mot) ; `notch` = corps de `w` px, creux dans le bord
   DROIT. Le corps de la pièce à languette commence à x = TAB. Son bord rejoint celui du mot.
   ═══════════════════════════════════════════════════════════════════════════ */
export const TAB = 17;          // profondeur de la languette et du creux
const P = 1.5;                  // le trait (2,5 px) reste dans le cadre
const R = 10;                   // l'arrondi des coins

function chemin(w, h, type) {
  const cy = h / 2, haut = P, bas = h - P;
  if (type === 'tab') {
    const g = TAB, d = TAB + w - P, rt = TAB - P;   // le bord gauche du corps, le bord droit, le rayon de la languette
    return 'M ' + (g + R) + ' ' + haut + ' H ' + (d - R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + d + ' ' + (haut + R) +
      ' V ' + (bas - R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + (d - R) + ' ' + bas +
      ' H ' + (g + R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + g + ' ' + (bas - R) +
      ' V ' + (cy + rt) + ' A ' + rt + ' ' + rt + ' 0 0 1 ' + g + ' ' + (cy - rt) +
      ' V ' + (haut + R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + (g + R) + ' ' + haut + ' Z';
  }
  const g = P, d = w - P;
  return 'M ' + (g + R) + ' ' + haut + ' H ' + (d - R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + d + ' ' + (haut + R) +
    ' V ' + (cy - TAB) + ' A ' + TAB + ' ' + TAB + ' 0 0 0 ' + d + ' ' + (cy + TAB) +
    ' V ' + (bas - R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + (d - R) + ' ' + bas +
    ' H ' + (g + R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + g + ' ' + (bas - R) +
    ' V ' + (haut + R) + ' A ' + R + ' ' + R + ' 0 0 1 ' + (g + R) + ' ' + haut + ' Z';
}

/* La pièce entière. `classe` porte `tab` ou `notch` (le CSS de chaque écran décale l'étiquette
   de la pièce à languette de TAB px, pour que le mot reste centré sur le CORPS). */
export function piecePuzzle(classeBase, id, cls, w, h, type, contenu) {
  const L = type === 'tab' ? w + TAB : w;
  return '<div class="' + classeBase + ' ' + cls + '" id="' + id + '" style="width:' + L + 'px;height:' + h + 'px">' +
    '<svg width="' + L + '" height="' + h + '" viewBox="0 0 ' + L + ' ' + h + '" style="overflow:hidden">' +
    '<path d="' + chemin(w, h, type) + '" stroke-width="2.5"/></svg>' +
    '<span class="lab"' + (type === 'tab' ? ' style="left:' + (100*TAB/L) + '%"' : '') + '><span>' + contenu + '</span></span></div>';
}
