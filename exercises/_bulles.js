/* ═══════════════════════════════════════════════════════════════════════════
   LE JEU DE BULLES D'ALAQ — UNE SEULE PIÈCE (Myriam, 05/12 : « les mêmes bulles de savon partout »)
   Le moteur des unités 1 à 7 (la montée à 48 px/s, les chocs, la peau qui ondule, l'éclat, le plop) devenu commun.
   L'appellent : les unités 1 à 7 (bulles-tutoriels.js, classique : bulStart/bulStop), bulles-lettres.js (U10 D7, U11 D6,
   U12 D2 par bulles-sens.js) et l'unité 8 (noyau/ecrans.js). Chacun garde SA règle par deux crochets — surEclat (le son,
   la fin), surLeurre (le timbre, la goutte perdue, le verdict) — ; le dessin, la taille, la vitesse et l'éclat sont d'ici.
   ⛔ Ni import ni export : les bancs l'exécutent dans un node:vm ; les modules l'importent pour son effet.
   ⛔ Au chargement : la publication et la feuille de style, rien d'autre. Minuteries, rAF et SND sont résolus À L'APPEL.
   Garde : outils/verifier-bulles-un-seul-jeu.mjs (un second moteur, une autre classe de bulle : rouge).
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis;
  if (G.__alaqBulles) return;
  /* la page et la fenêtre se lisent À L'APPEL : un module (l'unité 8) peut charger ce fichier avant qu'elles n'existent */
  var doc = null;
  function page() { doc = typeof document !== 'undefined' ? document : null; return doc; }
  function fenetre() { return typeof window !== 'undefined' ? window : globalThis; }

  /* le rayon de chaque sorte de bulle : 64 px une lettre ou une forme, 88 une syllabe, 112 un mot */
  var RAYONS = { lettres: 32, formes: 32, syllabes: 44, mots: 56 };
  var CLASSE = { lettres: '', formes: ' frm', syllabes: ' syl', mots: ' mot' };
  /* la peau d'une bulle (ses ombres en em : elles suivent la taille) ; reprise par le liseré corail */
  var PEAU_OMBRES = 'inset 0 0 0 1px rgba(126,102,150,.36),' +
    'inset .09em 0 .15em -.055em rgba(236,56,150,.46),inset -.09em -.025em .16em -.055em rgba(0,158,222,.46),' +
    'inset 0 .095em .15em -.065em rgba(240,162,10,.52),inset 0 -.085em .15em -.065em rgba(22,178,128,.38)';
  var PEAU_PORTEE = '0 .08em .14em -.05em rgba(0,0,0,.45)';

  /* ⚠️ jamais d'accent grave ici : la feuille est une chaîne ordinaire */
  var CSS = [
    '.bulzone{position:relative;height:min(430px,52vh);margin-top:6px;overflow:hidden;border-radius:16px;touch-action:manipulation;-webkit-user-select:none;user-select:none}',
    /* pleine hauteur : la zone s'étire jusqu'au bandeau bas ; 46 px = le couloir du drapeau ⚑ et de la loupe (44 px de haut, posés 1,5 px plus haut) */
    '.p-body.p-bulles{display:flex;flex-direction:column;overflow:hidden;padding-bottom:0}',
    '.p-body.p-bulles .bulzone{flex:1;height:auto;margin-bottom:46px;border-radius:16px}',
    /* la partie finie : la boîte d'observation prend sa place sous la zone, qui garde de quoi montrer les leurres */
    '.p-body.p-bulles .bulzone.fini{min-height:120px}',
    '.bulzone.fini .bul{pointer-events:none}',
    /* le compteur : la pastille dorée qui décompte, le nombre à 24 px (Myriam, 01/09) */
    '#bul-c{width:max-content;margin:-6px auto 4px;background:rgba(208,135,13,.16);border:1.5px solid var(--gold-d,#B5751F);border-radius:999px;' +
      'padding:4px 16px;font-size:24px;font-weight:900;color:var(--gold2,#E8A94F);font-variant-numeric:tabular-nums;flex:none}',
    '#bul-c.tick{animation:bul-c-tick .3s cubic-bezier(.3,1.8,.5,1)}',
    '@keyframes bul-c-tick{45%{transform:scale(1.25)}}',
    '.bul{position:absolute;left:0;top:0;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;cursor:pointer;' +
      "font-family:var(--ar,'Noto Naskh Arabic',serif);font-size:32px;will-change:transform}",
    '.bul.frm{font-size:32px}',
    '.bul.syl{width:88px;height:88px;font-size:40px}',
    '.bul.mot{width:112px;height:112px;font-size:36px;font-weight:400}',
    /* LES BULLES DE SAVON (Myriam, 27/11) : le bouton se déplace, la PEAU seule s'écrase et ondule, la lettre reste droite */
    /* la peau en variables : la lueur (app.css) la reprend telle quelle, jamais retapée */
    '.bul.savon{--d:64px;--peau-ombres:' + PEAU_OMBRES + ';--peau-portee:' + PEAU_PORTEE + ';' +
      'width:var(--d);height:var(--d);padding:0;border:0;box-shadow:none;background:none;color:#3A2410;line-height:1;transform:none}',
    '.bul.savon.syl{--d:88px}',
    '.bul.savon.mot{--d:112px}',
    '.bul.savon .bpeau{position:absolute;inset:0;border-radius:50%;pointer-events:none;font-size:var(--d);will-change:transform;' +
      'background:radial-gradient(ellipse 23% 6.5% at 60% 89.5%,#fff,rgba(255,255,255,0) 100%),' +
      'radial-gradient(circle .034em at 20.5% 37%,#fff 0 35%,rgba(255,255,255,0) 100%),' +
      'radial-gradient(circle,rgba(255,255,255,.12) 0 22%,rgba(255,255,255,.06) 47%,rgba(236,172,200,.17) 59%,rgba(150,160,232,.30) 68%,rgba(120,126,205,.34) 70%,rgba(255,255,255,0) 71%),' +
      'radial-gradient(circle,#F3E9D6 0 48%,#EDE0C8 66%,#E0CDAB 100%);' +
      'box-shadow:var(--peau-ombres),var(--peau-portee)}',
    '.bul.savon .bpeau::before,.bul.savon .bpeau::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none}',
    '.bul.savon .bpeau::before{background:conic-gradient(rgba(240,60,150,0),rgba(240,60,150,.46) 42deg,rgba(240,165,0,.42) 88deg,' +
      'rgba(40,190,130,.22) 132deg,rgba(0,160,225,0) 170deg,rgba(0,160,225,.44) 220deg,rgba(120,80,225,.42) 264deg,rgba(240,60,150,.1) 312deg,rgba(240,60,150,0));' +
      '-webkit-mask:radial-gradient(circle closest-side,transparent 0 62%,rgba(0,0,0,.45) 80%,#000 93%,#000 98%,transparent 100%);' +
      'mask:radial-gradient(circle closest-side,transparent 0 62%,rgba(0,0,0,.45) 80%,#000 93%,#000 98%,transparent 100%);' +
      'animation:bulmoire 7s linear infinite;animation-delay:var(--dec,0s)}',
    '.bul.savon .bpeau::after{background:radial-gradient(ellipse 17% 8% at 50% 13%,#fff 0 40%,rgba(255,255,255,.6) 66%,rgba(255,255,255,0) 100%);' +
      'animation:bulreflet 2.8s ease-in-out infinite alternate;animation-delay:var(--dec,0s)}',
    /* l'encre et la police sur la LETTRE, pas sur le bouton : une unité remet ses boutons à zéro (#p-body.p-u8 button{color:inherit}) */
    '.bul.savon .blettre{position:relative;display:flex;align-items:center;justify-content:center;width:54%;height:54%;border-radius:50%;' +
      "background-color:#F4EBD9;color:#3A2410;font-family:var(--ar,'Noto Naskh Arabic',serif);white-space:nowrap;pointer-events:none;" +
      /* la loupe (loupe-encre.js) agrandit la BOÎTE d'un texte qui en sort : le cœur d'une bulle reste rond */
      'min-height:0!important;padding:0!important}',
    /* le mot ramené dans sa bulle (ajuster) : une variable, jamais une taille en ligne (outils/verifier-echelle-typo.mjs ⑤) ;
       !important passe devant la taille en ligne de la loupe, qu'ajuster a mesurée avant */
    '.bul.savon .blettre.bul-tient{font-size:var(--bul-tient)!important}',
    '.bul.savon.pop{animation:none;pointer-events:none}',
    '.bul.savon.pop .bpeau{animation:bulsaute .16s ease-out forwards}',
    '.bul.savon.pop .blettre{animation:bullettre .34s ease-out forwards}',
    '.bul.savon.shk{animation:none}',
    '.bul.savon.shk .blettre{animation:bulsecoue .35s ease}',
    /* « réduire les animations » : une bulle que l'aire ne tient pas attend son tour, hors de vue */
    '.bul.attend{visibility:hidden;pointer-events:none}',
    '@keyframes bulmoire{to{transform:rotate(360deg)}}',
    '@keyframes bulreflet{from{transform:rotate(-62deg)}to{transform:rotate(42deg)}}',
    '@keyframes bulsaute{0%{transform:scale(1);opacity:1}60%{transform:scale(1.2);opacity:.9;filter:brightness(1.7)}100%{transform:scale(1.34);opacity:0}}',
    '@keyframes bullettre{0%{transform:scale(1);opacity:1}35%{transform:scale(1.14);opacity:1}100%{transform:scale(1.2);opacity:0}}',
    '@keyframes bulsecoue{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}60%{transform:translateX(6px)}}',
    /* sans animation, une mauvaise bulle ne peut pas trembler : un liseré corail, le temps de la secousse (Myriam, 05/12) */
    `/* La bulle continue d’éclater. En mouvement réduit, elle marque le résultat
   sans bouger pendant le bref délai de retrait déjà prévu par le jeu. */
html[data-voyage-disque] .bul.savon:is(.pop,.shk) .bpeau {
  background:var(--cle-ok-fond);box-shadow:inset 0 0 0 3px var(--cle-ok-bord);
}
html[data-voyage-disque] .bul.savon.shk .bpeau {
  background:var(--cle-ko-fond);box-shadow:inset 0 0 0 3px var(--cle-ko-bord);
}
@media (prefers-reduced-motion:reduce) {
  html[data-voyage-disque] .bul.savon.pop {visibility:visible}
}

` +
    `/* Al-Fātiḥa. Une bulle évaluée change de couleur au toucher.
   Les bulles voisines et les exercices d'exploration gardent leur apparence. */
#player #p-body .bulzone .bul.savon.vg-note.pop {
  --vg-bulle-fond:var(--cle-ok-fond);
  --vg-bulle-encre:var(--cle-ok-encre);
  --vg-bulle-bord:var(--cle-ok-bord)
}
#player #p-body .bulzone .bul.savon.vg-note.shk {
  --vg-bulle-fond:var(--cle-ko-fond);
  --vg-bulle-encre:var(--cle-ko-encre);
  --vg-bulle-bord:var(--cle-ko-bord)
}
#player #p-body .bulzone .bul.savon.vg-note:is(.pop,.shk) .bpeau {
  background:var(--vg-bulle-fond);
  box-shadow:inset 0 0 0 3px var(--vg-bulle-bord),var(--peau-portee)
}
#player #p-body .bulzone .bul.savon.vg-note:is(.pop,.shk) .bpeau::before {opacity:0}
#player #p-body .bulzone .bul.savon.vg-note:is(.pop,.shk) .blettre {
  color:var(--vg-bulle-encre);background-color:var(--vg-bulle-fond)
}
@media (prefers-reduced-motion:reduce) {
  #player #p-body .bulzone .bul.savon.vg-note.pop {visibility:visible}
}
/* U8 remplace déjà le mot par un dessin dès l’éclat. Garder la peau verte
   sous le dessin sans superposer le texte arabe à celui-ci. */
#player.u8 #p-body .bulzone:has(.bulobj) .bul.savon.vg-note.pop .blettre{opacity:0!important}
` +
    '@media (prefers-reduced-motion:reduce){' +
      '.bul.savon .bpeau::before,.bul.savon .bpeau::after,.bul.savon.pop .bpeau,.bul.savon.pop .blettre,.bul.savon.shk .blettre{animation:none}' +
      '.bul.savon.pop{visibility:hidden}' +
      /* « grille immobile » : l'éclat ne s'envole pas non plus (ni l'onde ni les gouttes) */
      '.bulzone .onde,.bulzone .goutte{display:none}' +
      '.bul.savon.shk .bpeau{box-shadow:var(--peau-ombres),0 0 0 2.5px var(--cle-ko-bord,#CB624D),var(--peau-portee)}}',
    /* l'éclat : l'onde de la paroi, puis les gouttelettes (taille posée par le moteur, teinte par goutte) ; DANS la zone seulement :
       la scène de Diya a aussi une classe « onde » */
    '.bulzone .onde{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:2px solid rgba(235,240,255,.9);pointer-events:none;' +
      'animation:ondele .4s cubic-bezier(.15,.7,.3,1) forwards}',
    '@keyframes ondele{0%{transform:scale(.98);opacity:.9;border-width:2.5px}100%{transform:scale(1.85);opacity:0;border-width:.5px}}',
    /* en clair, l'onde blanche se perdait sur la page crème (Myriam, LOT 5 du 12/12 : « l'éclat presque blanc ») : l'or foncé */
    'html.clair .bulzone .onde{border-color:rgba(172,111,12,.9)}',
    '.bulzone .goutte{position:absolute;border-radius:50%;pointer-events:none;' +
      'animation:gouttele .5s cubic-bezier(.15,.75,.35,1) forwards}',
    '@keyframes gouttele{0%{transform:translate(0,0) scale(1);opacity:1}70%{opacity:.75}100%{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}'
  ].join('\n');

  function poserCSS() {
    if (!page() || !doc.head || doc.getElementById('bul-styles')) return;
    var s = doc.createElement('style');
    s.id = 'bul-styles'; s.textContent = CSS;
    doc.head.appendChild(s);
  }

  /* ── la physique : copiée du moteur des unités 1 à 7, mot pour mot ──
     TOUJOURS la même vitesse, un choc ne change que la DIRECTION ; l'écrasement et l'ondulation sont un habit qui ne touche
     ni la position ni la vitesse. Une bulle = {it, el, peau, lettre, id, x, y (coin haut gauche), cap, L, cible, pop, def, td, ang}. */
  function angle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

  /* vrai si le cap th ne rentre dans aucun des contacts (ns = directions unitaires vers ce qui touche) */
  function libre(th, ns) {
    var x = Math.cos(th), y = Math.sin(th);
    for (var i = 0; i < ns.length; i++) if (x * ns[i][0] + y * ns[i][1] > 0.001) return false;
    return true;
  }

  /* l'habit du choc : la peau s'écrase vers ce qui la touche puis ondule. force = 0 à 1 */
  function choc(m, b, ang, force) {
    if (m.calmeMouvement) return;
    if (b.def && b.td < 0.16) return;               // une ondulation qui commence ne repart pas : ce serait un tremblement
    b.def = (0.09 + 0.12 * Math.min(1, force)) * Math.sqrt(44 / m.R); b.ang = ang; b.td = 0;   // plus elle est grosse, moins elle plie
  }

  /* le rebond : un miroir sur le cap. La norme de la vitesse n'est même pas calculée : elle vaut toujours m.v */
  function rebond(m, b, ns) {
    var vx = Math.cos(b.cap), vy = Math.sin(b.cap), ax = 0, ay = 0, sx = 0, sy = 0, force = 0;
    for (var i = 0; i < ns.length; i++) {
      var e = vx * ns[i][0] + vy * ns[i][1];
      sx += ns[i][0]; sy += ns[i][1];
      if (e > 0.001) { ax += ns[i][0]; ay += ns[i][1]; if (e > force) force = e; }
    }
    if (!force) return;                              // elle s'éloigne déjà : rien à faire
    var n = Math.hypot(ax, ay);
    if (n < 0.001) { ax = vx; ay = vy; n = 1; }
    ax /= n; ay /= n;
    var p = vx * ax + vy * ay, th = Math.atan2(vy - 2 * p * ay, vx - 2 * p * ax);
    if (!libre(th, ns)) {                            // coincée entre plusieurs : le cap libre le plus proche du miroir
      var trouve = null;
      for (var k = 1; k <= 36 && trouve === null; k++) {
        var d = k * Math.PI / 36;
        if (libre(th + d, ns)) trouve = th + d; else if (libre(th - d, ns)) trouve = th - d;
      }
      if (trouve === null) trouve = (sx * sx + sy * sy > 0.04) ? Math.atan2(-sy, -sx) : (ax > 0 ? Math.atan2(-ax, ay) : Math.atan2(ax, -ay));
      th = trouve;
    }
    b.cap = angle(th);
    if (force > 0.12) {                              // un vrai choc (pas un frôlement)
      m.chocs++;
      b.calme = 0.35;                                // le rebond se voit : pas de rappel vers le haut tout de suite
      b.cote = ax > 0.1 ? -1 : (ax < -0.1 ? 1 : (vx > 0 ? 1 : -1));   // puis elle CONTOURNE ce qui l'a arrêtée
      b.detour = 1.7;
    }
  }

  /* retour par le bas, sur une place libre (jamais posée sur une autre) */
  function entre(m, b) {
    var D = 2 * m.R, xmax = m.W - D, alea = m.alea || Math.random, x = 0, y = m.H + 4, ok = false, bas = -1e9;
    m.items.forEach(function (o) { if (o !== b && !o.pop && o.y > bas) bas = o.y; });
    var depart = Math.max(m.H + 4, Math.min(m.H + 4 + 3 * D, bas + (m.ecart || 0)));   // elles reviennent une à une, pas en paquet
    for (var k = 0; k < 10 && !ok; k++) {
      y = depart + k * D * 0.5;
      for (var i = 0; i < 10 && !ok; i++) {
        x = alea() * xmax;
        ok = m.items.every(function (o) { return o === b || o.pop || Math.hypot(o.x - x, o.y - y) >= D * 1.45; });
      }
    }
    b.x = x; b.y = y; b.cap = -Math.PI / 2 + (alea() - 0.5) * 0.9; b.calme = 0; b.detour = 0; b.def = 0; b.tour = (b.tour || 0) + 1;
  }

  /* un pas de physique (1/120 s au plus) */
  function pas(m, h) {
    var D = 2 * m.R, xmax = m.W - D, v = m.v;
    var vivantes = m.items.filter(function (b) { return !b.pop && !b.attend; });
    vivantes.forEach(function (b) {
      if (b.def) { b.td += h; if (b.td > 1) b.def = 0; }
      b.t += h;
      if (b.detour > 0) b.detour -= h;
      if (b.calme > 0) b.calme -= h;
      else {                                         // le cap revient VERS LE HAUT en tournant, avec un balancement
        var cible = -Math.PI / 2 + (b.detour > 0 ? 0.9 * b.cote : 0.65 * Math.sin(b.t * b.rythme + b.phase));
        var descend = Math.sin(b.cap) > 0;           // si elle descend, elle se retourne plus vite
        var vers = angle(cible - b.cap) * (descend ? 3 : 1.2), maxi = descend ? 3 : 2;
        b.cap = angle(b.cap + Math.max(-maxi, Math.min(maxi, vers)) * h);
      }
      b.x += Math.cos(b.cap) * v * h; b.y += Math.sin(b.cap) * v * h;
      b.ns = [];
      var mur = 0;
      if (b.x <= 0) { b.x = Math.min(xmax, -b.x); b.ns.push([-1, 0]); mur = -1; }
      if (b.x >= xmax) { b.x = Math.max(0, 2 * xmax - b.x); b.ns.push([1, 0]); mur = 1; }
      if (mur && mur * Math.cos(b.cap) > 0.2) choc(m, b, mur > 0 ? 0 : Math.PI, Math.abs(Math.cos(b.cap)));
      if (b.y < -D) entre(m, b);                     // sortie par le haut
      else if (b.y > m.H && Math.sin(b.cap) > 0) b.cap = -b.cap;   // sous l'aire, invisible : elle repart aussitôt
    });
    var touche = {};
    for (var i = 0; i < vivantes.length; i++) for (var j = i + 1; j < vivantes.length; j++) {
      var a = vivantes[i], c = vivantes[j];
      var dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d >= D) continue;
      var nx = d ? dx / d : 1, ny = d ? dy / d : 0;
      a.ns.push([nx, ny]); c.ns.push([-nx, -ny]);
      var cle = a.id + '-' + c.id; touche[cle] = 1;
      if (!(m.touche && m.touche[cle])) {            // l'instant du contact : les DEUX s'écrasent
        var f = (Math.cos(a.cap) * nx + Math.sin(a.cap) * ny - Math.cos(c.cap) * nx - Math.sin(c.cap) * ny) / 2;
        if (f > 0.08) { var an = Math.atan2(ny, nx); choc(m, a, an, f); choc(m, c, an + Math.PI, f); }
      }
      if (D - d > 1.5) {                             // posées l'une sur l'autre (rare) : écartées à 0,12 px par pas au plus
        var pousse = Math.min((D - d - 1.5) / 2, 14 * h);
        a.x = Math.max(0, Math.min(xmax, a.x - nx * pousse)); a.y -= ny * pousse;
        c.x = Math.max(0, Math.min(xmax, c.x + nx * pousse)); c.y += ny * pousse;
      }
    }
    m.touche = touche;
    vivantes.forEach(function (b) { if (b.ns.length) rebond(m, b, b.ns); });
  }

  /* dessine : la bulle se DÉPLACE (le bouton), la peau SEULE se déforme, la lettre la suit sans se déformer */
  /* Le moteur fait monter chaque bulle depuis le bas et la recycle au-dessus de la zone.
     Dessiner un cercle dans la portion qui tient à l'écran évite de couper le mot.
     Le bouton et son texte suivent la même transformation. Aucun changement de trajectoire. */
  function bulleEntiere(m, b) {
    var d = 2 * m.R, style = b.el.style;
    if (m.calmeMouvement && (b.attend || m.H >= d)) {
      // La grille au repos tient déjà dans la zone, y compris les rangées de mots en attente.
      style.transform = 'translate3d(' + b.x.toFixed(2) + 'px,' + b.y.toFixed(2) + 'px,0)';
      return;
    }
    var marge = Math.min(7, Math.max(0, (m.H - d) / 2));
    var haut = Math.max(0, marge - b.y), bas = Math.max(0, b.y + d + marge - m.H);
    var taille = Math.max(0, 1 - (haut + bas) / d), y = b.y + (haut - bas) / 2;
    var visible = taille / Math.min(1, m.H / d);
    var part = m.calmeMouvement ? 1 : Math.min(1, Math.max(0, (visible - 0.46) / 0.4));
    var voile = part * part * (3 - 2 * part);
    // Garder une boîte mesurable pour l'ajustement des mots depuis les coulisses.
    if (!part) {
      if (style.visibility === 'hidden') return;
      taille = 1; y = -2 * d;
    }
    b.yVue = y;
    style.visibility = part ? '' : 'hidden';
    style.opacity = part === 1 ? '' : voile.toFixed(3);
    style.transform = 'translate3d(' + b.x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)' +
      (taille < 1 ? ' scale(' + taille.toFixed(5) + ')' : '');
  }

  function positionEclat(m, b) {
    if (b.yVue == null || m.calmeMouvement) return;
    // L'objet de 80 px de l'unité 8 flotte jusqu'à 6 px au-dessus de sa position.
    var bord = Math.min(47, m.R, m.H / 2);
    b.y = Math.max(bord - m.R, Math.min(m.H - bord - m.R, b.yVue));
  }

  function pose(m, b) {
    bulleEntiere(m, b);
    var s = b.def ? b.def * Math.exp(-4.5 * b.td) * Math.sin(14 * b.td) : 0;
    if (!s) { if (b.deforme) { b.peau.style.transform = ''; b.lettre.style.transform = ''; b.deforme = false; } return; }
    var a = b.ang.toFixed(3), g = m.R * s * 0.8, tx = (Math.cos(b.ang) * g).toFixed(2), ty = (Math.sin(b.ang) * g).toFixed(2);
    b.peau.style.transform = 'translate(' + tx + 'px,' + ty + 'px) rotate(' + a + 'rad) scale(' + (1 - s).toFixed(4) + ',' + (1 + s * 0.85).toFixed(4) + ') rotate(' + (-a) + 'rad)';
    b.lettre.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
    b.deforme = true;
  }

  /* la mise en place : en rangées, sans se chevaucher, chacune son cap, toutes la même vitesse */
  function place(m, sac) {
    var R = m.R, D = 2 * R, alea = m.alea || Math.random;
    /* trois colonnes seulement s'il reste du jeu pour se croiser (112 px × 3 = 336 sur 346 : elles tremblaient) */
    var cols = (D * 3 + 24 <= m.W) ? 3 : ((D * 2 <= m.W) ? 2 : 1), lignes = Math.ceil(sac.length / cols);
    /* de l'AIR : les bulles ne couvrent pas plus de 28 % de ce qu'elles traversent ; les autres attendent sous l'aire */
    var pasY = Math.max((m.H + 90) / lignes, D * (R <= 32 ? 1.9 : 1.35), 0.785 * D * D * cols / (0.30 * m.W)),
      jeuX = cols > 1 ? (m.W - D) / (cols - 1) - D : m.W - D;
    var bouge = Math.max(0, Math.min(10, jeuX / 2 - 1));
    m.ecart = pasY / cols;
    m.items = sac.map(function (it, i) {
      var col = i % cols, rang = Math.floor(i / cols);
      var x = (cols > 1 ? col * (m.W - D) / (cols - 1) : (m.W - D) / 2) + (alea() - 0.5) * 2 * bouge;
      return { it: it, id: i, x: Math.max(0, Math.min(m.W - D, x)), y: -R / 2 + rang * pasY + (cols === 2 && col ? pasY / 2 : 0) + (alea() - 0.5) * 8,
        cap: -Math.PI / 2 + (alea() - 0.5) * 1.4, t: 0, phase: alea() * 6.283, rythme: 0.55 + alea() * 0.6, calme: 0, detour: 0, cote: 1, def: 0, td: 0, ang: 0, pop: false };
    });
  }

  /* « réduire les animations » : une grille IMMOBILE, 8 px d'air au moins entre deux bulles, chaque rangée centrée (la dernière
     aussi). Une bulle de MOT garde sa taille (on ne rapetisse pas l'arabe) : l'aire pose ce qu'elle tient, cibles et leurres mêlés
     (une cible au moins), les autres ATTENDENT ; une lettre peut rapetisser pour que toutes tiennent. */
  function poseGrille(m) {
    var vivantes = m.items.filter(function (b) { return !b.pop; });
    vivantes.forEach(function (b) { b.attend = false; if (b.el && b.el.classList) b.el.classList.remove('attend'); });
    var n = vivantes.length, D = 2 * m.R0, AIR = 8, mots = m.mode === 'mots', best = null;
    if (!n) return { colonnes: 0, d: 0, poses: 0, attendent: 0 };
    for (var k = 1; k <= 6; k++) {
      var dl = Math.floor((m.W - AIR * (k + 1)) / k);
      if (mots) {
        if (D > dl) break;
        var cap = Math.min(n, k * Math.max(1, Math.floor((m.H + AIR) / (D + AIR))));
        if (!best || cap > best.cap) best = { k: k, d: D, cap: cap };
      } else {
        /* à diamètre égal, la grille dont la dernière rangée est pleine, puis la plus étroite : la même leçon a la même
           forme d'un téléphone à l'autre (15 lettres : 3 × 5 partout, jamais 2 × 7 + une seule) */
        var r = Math.ceil(n / k), d = Math.min(D, dl, Math.floor((m.H - AIR * (r - 1)) / r)), plein = n % k === 0;
        /* 🔴 JAMAIS UNE BULLE SEULE SUR SA RANGÉE (Myriam, LOT 5 du 12/12 : dix lettres à 320 px donnaient 3-3-3-1) : une grille qui
           laisse une bulle seule ne gagne que si elle est nettement plus grande (plus de 15 %) que la meilleure sans bulle seule */
        var seule = n > 1 && k > 1 && n % k === 1;
        if (d <= 0) continue;
        if (!best) { best = { k: k, d: d, cap: n, plein: plein, seule: seule }; continue; }
        var dEff = seule ? d * 0.85 : d, bEff = best.seule ? best.d * 0.85 : best.d;
        if (dEff > bEff || (dEff === bEff && plein && !best.plein)) best = { k: k, d: d, cap: n, plein: plein, seule: seule };
      }
    }
    if (!best) best = { k: 1, d: D, cap: 1 };
    var poses = vivantes;
    if (best.cap < n) {
      var cib = vivantes.filter(function (b) { return b.cible; }), leu = vivantes.filter(function (b) { return !b.cible; });
      var nc = cib.length && leu.length ? Math.max(1, Math.round(best.cap * cib.length / n)) : best.cap;
      nc = Math.min(nc, cib.length);
      var nl = Math.min(leu.length, best.cap - nc);
      nc = Math.min(cib.length, best.cap - nl);
      var pris = cib.slice(0, nc).concat(leu.slice(0, nl));
      poses = vivantes.filter(function (b) { return pris.indexOf(b) >= 0; });
      vivantes.forEach(function (b) {
        if (pris.indexOf(b) >= 0) return;
        b.attend = true; b.x = 0; b.y = m.H + 2 * D;
        if (b.el && b.el.classList) b.el.classList.add('attend');
      });
    }
    var kk = best.k, dd = best.d, np = poses.length, rangs = Math.ceil(np / kk), gx = (m.W - kk * dd) / (kk + 1);
    var pasY = Math.min(dd + 14, rangs > 1 ? (m.H - dd) / (rangs - 1) : dd);
    poses.forEach(function (b, i) {
      var rg = Math.floor(i / kk), dans = Math.min(kk, np - rg * kk), x0 = (m.W - dans * dd - (dans - 1) * gx) / 2;
      b.x = x0 + (i % kk) * (dd + gx); b.y = rg * pasY;
      if (b.el && b.el.style) { b.el.style.setProperty('--d', dd + 'px'); ajuster(b); }   // la bulle a changé de taille
    });
    m.R = dd / 2; m.dGrille = dd;
    return { colonnes: kk, d: dd, poses: np, attendent: n - np };
  }

  /* sans animation, une cible éclatée laisse sa place à une bulle qui attendait (une cible d'abord, s'il en reste) */
  function remplacer(m, b) {
    var att = m.items.filter(function (o) { return o.attend && !o.pop; });
    if (!att.length) return;
    var p = att.filter(function (o) { return o.cible; })[0] || att[0];
    p.attend = false;
    if (p.el && p.el.classList) p.el.classList.remove('attend');
    p.x = b.x; p.y = b.y;
    if (p.el && p.el.style && m.dGrille) { p.el.style.setProperty('--d', m.dGrille + 'px'); ajuster(p); }
    pose(m, p);
  }

  /* LA FONCTION appelée à chaque image (dt en secondes) */
  function tick(dt, m) {
    if (!m || !m.items) return;
    if (!m.calmeMouvement) {
      dt = Math.min(dt, 0.05);                       // un onglet revenu d'arrière-plan ne fait pas traverser les bulles
      var n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
      while (n--) pas(m, h);
    }
    m.items.forEach(function (b) { if (!b.pop && !b.attend) pose(m, b); });
  }

  /* Le « plop » : un claquement de bruit très court (la membrane cède) puis une petite montée résonante (l'air s'échappe).
     WebAudio : il se superpose au nom de la lettre au lieu de le couper. Se tait si l'élève a coupé le son (SND, son.js). */
  function plop() {
    if (typeof SND !== 'undefined' && !SND) return;
    try {
      var g = fenetre(), Ctx = g.AudioContext || g.webkitAudioContext; if (!Ctx) return;
      var ac = g._ac || (g._ac = new Ctx());
      if (ac.state !== 'running') ac.resume();     // iOS : couvre aussi l'état « interrupted »
      var t = ac.currentTime;
      var n = ac.createBufferSource(), buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.02), ac.sampleRate);
      var dd = buf.getChannelData(0);
      for (var i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * (1 - i / dd.length);
      n.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.2;
      var gn = ac.createGain(); gn.gain.setValueAtTime(0.16, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      n.connect(bp); bp.connect(gn); gn.connect(ac.destination); n.start(t);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(540, t);
      o.frequency.exponentialRampToValueAtTime(1450, t + 0.05);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.20, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.12);
    } catch (e) {}
  }

  function minuterie(m, fn, ms) { var id = setTimeout(fn, ms); if (m.minuteries) m.minuteries.push(id); return id; }
  function retirer(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }

  /* L'éclat : l'onde de la paroi qui se détend, puis dix gouttelettes qui retombent (à la taille de la bulle) */
  function eclat(m, x, y) {
    var z = m.zone; if (!z || !doc) return;
    var R = m.R, cx = x + R, cy = y + R, D = 2 * R;
    var o = doc.createElement('i'); o.className = 'onde';
    o.style.left = cx + 'px'; o.style.top = cy + 'px';
    o.style.width = o.style.height = D + 'px'; o.style.margin = (-D / 2) + 'px 0 0 ' + (-D / 2) + 'px';   // sa couleur : la feuille
    var teintes = ['#E0589A', '#1D9BD1', '#E8A21C', '#6E5AC8', '#B08BE0'];
    z.appendChild(o);
    minuterie(m, function () { retirer(o); }, 420);
    for (var i = 0; i < 10; i++) {
      var d = doc.createElement('i');
      d.className = 'goutte';
      d.style.background = teintes[i % teintes.length]; d.style.boxShadow = 'none';
      var a = (i / 10) * 6.283 + (Math.random() - 0.5) * 0.55, r = 30 + Math.random() * 30, t = 3 + Math.random() * 6;
      d.style.width = d.style.height = t.toFixed(1) + 'px';
      d.style.margin = (-t / 2).toFixed(1) + 'px 0 0 ' + (-t / 2).toFixed(1) + 'px';
      d.style.left = cx + 'px'; d.style.top = cy + 'px';
      d.style.setProperty('--dx', (Math.cos(a) * r).toFixed(1) + 'px');
      d.style.setProperty('--dy', (Math.sin(a) * r + 12).toFixed(1) + 'px');   // +12 : la gravité
      d.style.animationDuration = (0.42 + Math.random() * 0.22).toFixed(2) + 's';
      z.appendChild(d);
      (function (el) { minuterie(m, function () { retirer(el); }, 700); })(d);
    }
  }

  /* le compteur : les places dorées si elles sont là (src/exercises/_places.js), sinon le nombre qui sursaute */
  function peindre(m, texte, sursaut) {
    var c = m.compteur; if (!c) return;
    var P = fenetre().__alaqPlaces || G.__alaqPlaces;
    if (P && P.peindre) { P.peindre(c, texte, m.total - m.reste, m.total); return; }
    c.textContent = String(texte);
    if (sursaut && c.classList) { c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); }
  }

  /* toucher une bulle : un leurre secoue et reste (la règle de l'écran par surLeurre) ; une cible éclate */
  function toucher(m, b) {
    if (!m || !b || b.pop || b.attend || m.fini || (m.bloque && m.bloque())) return;
    if (m._voyageJuge!==false && m.items?.some(x=>!x.cible)) {
      b.el.classList.add('vg-note');
      globalThis.window?.voyagePoint?.(!!b.cible); /* série ALAQ */
    }
    if (!b.cible) {
      b.el.classList.remove('shk'); void b.el.offsetWidth; b.el.classList.add('shk');
      minuterie(m, function () { if (b.el && b.el.classList) b.el.classList.remove('shk'); }, 500);
      if (m.surLeurre) m.surLeurre(b);
      return;
    }
    b.pop = true;
    positionEclat(m, b);
    b.el.classList.add('pop');
    eclat(m, b.x, b.y);
    plop();
    m.reste--;
    var derniere = m.reste <= 0;
    peindre(m, derniere ? '✓' : m.reste, true);
    minuterie(m, function () { retirer(b.el); if (m.calmeMouvement) remplacer(m, b); }, 360);
    if (derniere) { m.fini = true; if (m.zone && m.zone.classList) m.zone.classList.add('fini'); }
    if (m.surEclat) m.surEclat(b, derniere);
  }

  /* UN MOT RESTE DANS SA BULLE (Myriam, 05/12 : il peut toucher l'anneau, jamais en sortir) : un texte plus large que 90 % du
     diamètre redescend à 90 %. Ça vaut loupe éteinte (الْمَغْضُوبُ fait 118 px à 36 px, pour une bulle de 112), sous la loupe
     (src/player/loupe-globale.js grandit l'écriture de ×1,45, jamais la bulle) et quand la grille calme rapetisse une bulle.
     Ne fait que rapetisser, et repart toujours de la taille d'avant la nôtre (la police arrivée, la bulle regrandie, la loupe).
     Un observateur et non la boucle : sans animation, la boucle ne tourne pas. Une mesure ne fait jamais tomber un écran. */
  var TIENT = 0.9;
  function ajuster(b) {
    var s = b.lettre;
    if (!s || !s.style || !s.classList || !b.el || s.isConnected === false || !(doc || page()) || typeof doc.createRange !== 'function') return;
    try {
      s.classList.remove('bul-tient');
      b.fsVu = s.style.fontSize;   // la taille en ligne de la loupe : l'observateur ne réagit qu'à elle
      var r = doc.createRange(); r.selectNodeContents(s);
      var w = r.getBoundingClientRect().width, d = b.el.getBoundingClientRect().width;
      if (!w || !d || w <= TIENT * d) return;
      s.style.setProperty('--bul-tient', (Math.floor(parseFloat(fenetre().getComputedStyle(s).fontSize) * TIENT * d / w * 10) / 10) + 'px');
      s.classList.add('bul-tient');
    } catch (e) { /* un mini-DOM de banc */ }
  }
  function ajusterTout(m) { (m.items || []).forEach(function (b) { if (!b.pop) ajuster(b); }); }
  function suivreLaLoupe(m) {
    ajusterTout(m);
    /* la police de l'app arrive parfois après les bulles : on remesure avec elle */
    var f = doc && doc.fonts, items = m.items;
    if (f && f.status !== 'loaded' && f.ready && typeof f.ready.then === 'function')
      f.ready.then(function () { if (m.items === items) ajusterTout(m); }, function () {});
    var MO = fenetre().MutationObserver || G.MutationObserver;
    if (typeof MO !== 'function') return;
    m.mo = new MO(function (recs) {
      recs.forEach(function (rc) {
        var b = m.items.filter(function (o) { return o.lettre === rc.target; })[0];
        if (b && !b.pop && rc.target.style.fontSize !== b.fsVu) ajuster(b);
      });
    });
    m.items.forEach(function (b) { if (b.lettre) m.mo.observe(b.lettre, { attributes: true, attributeFilter: ['style'] }); });
  }

  /* L'AIDE AU BLOCAGE (src/player/aide.js) : la bulle juste à éclairer, la même pour tous les jeux. Une bulle juste à moitié au moins
     DANS le champ (la plus entière), jamais une qui attend son tour ; l'éclairée le reste tant qu'un tiers se voit encore. `bulles`
     dit au moteur d'aide que ça bouge : la main appuie sous le champ et la lueur suit (relue à chaque pas). */
  var VUE = 0.5, GARDE = 0.33;
  var eclairees = typeof WeakMap === 'function' ? new WeakMap() : null;
  function aide(zone) {
    if (!zone || !zone.getBoundingClientRect || !zone.querySelectorAll) return null;
    var r = zone.getBoundingClientRect();
    var part = function (el) { if (el.style && el.style.opacity) return Number(el.style.opacity); var q = el.getBoundingClientRect(); return Math.max(0, Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top)) / (q.height || 1); };
    var justes = [].slice.call(zone.querySelectorAll('.bul[data-ok="1"]:not(.pop):not(.attend)'));
    var avant = eclairees && eclairees.get(zone), it = null;
    if (avant && justes.indexOf(avant) >= 0 && part(avant) >= GARDE) it = avant;
    else {
      var mieux = VUE;
      justes.forEach(function (e) { var p = part(e); if (p >= mieux) { mieux = p; it = e; } });
    }
    if (eclairees) { if (it) eclairees.set(zone, it); else eclairees.delete(zone); }
    return { bulles: true, point: { x: r.left + r.width / 2, y: r.bottom - 40 }, bons: it ? [it] : [] };
  }

  /* Les disques autonomes emploient le même ciblage que l’aide du lecteur.
     Un seul halo, sur une cible encore visible, y compris après un leurre. */
  function guider(zone, temps, erreur) {
    var montrer = erreur || temps >= 10000;
    zone.classList.toggle('hand', !montrer && temps >= 5000);
    var cible = montrer && aide(zone)?.bons[0];
    fenetre().AlaqCartes.indiquer(zone, cible);
  }

  function bouton(m, b, i, cls) {
    var el = doc.createElement('button');
    el.type = 'button';
    el.className = 'bul savon' + cls;
    el.setAttribute('aria-label', String(b.L).replace(/ـ/g, ''));
    if (b.cible) el.setAttribute('data-ok', '1');
    el.style.setProperty('--dec', (-(i * 2.37 % 11)).toFixed(2) + 's');   // chaque bulle a son moment : les reflets ne battent pas ensemble
    var peau = doc.createElement('i'); peau.className = 'bpeau';
    var lettre = doc.createElement('span'); lettre.className = 'blettre'; lettre.textContent = b.it.g;
    el.appendChild(peau); el.appendChild(lettre);
    b.el = el; b.peau = peau; b.lettre = lettre;
    /* ce qui bouge se touche à l'APPUI ; le clavier passe par click (detail 0) */
    el.onpointerdown = function (e) { if (e && e.preventDefault) e.preventDefault(); toucher(m, b); };
    el.onclick = function (e) { if (!e || !e.detail) toucher(m, b); };
  }

  /* la zone change de taille (rotation, clavier, boîte d'observation) : la physique suit, la grille calme se repose */
  function observer(m) {
    if (typeof ResizeObserver !== 'function' || !m.zone) return;
    var ro = new ResizeObserver(function () {
      if (!m.zone) return;
      var W = m.zone.clientWidth, H = m.zone.clientHeight;
      if (!W || !H || (W === m.W && H === m.H)) return;
      m.W = W; m.H = H;
      if (m.calmeMouvement) { poseGrille(m); m.items.forEach(function (b) { if (!b.pop) pose(m, b); }); }
    });
    ro.observe(m.zone); m.ro = ro;
  }

  function lancer(m) {
    var gen = m.gen = (m.gen || 0) + 1, dernier = null;
    function suivante() {
      if (typeof requestAnimationFrame === 'function') { m.rafT = 'raf'; m.raf = requestAnimationFrame(image); }
      else { m.rafT = 'to'; m.raf = setTimeout(function () { image(null); }, 16); }
    }
    function image(ts) {
      if (m.gen !== gen) return;
      if (!m.zone || m.zone.isConnected === false) { m.raf = 0; return; }
      if (doc && doc.hidden) { dernier = null; suivante(); return; }
      var dt = 0.016;
      if (typeof ts === 'number') { if (dernier === null) dernier = ts; dt = (ts - dernier) / 1000; dernier = ts; }
      m.images = (m.images || 0) + 1;                // les bancs prouvent que la boucle tourne
      tick(dt, m);
      suivante();
    }
    suivante();
  }

  function arreter(m) {
    if (!m) return;
    m.gen = (m.gen || 0) + 1;
    if (m.raf) {
      if (m.rafT === 'to') clearTimeout(m.raf);
      else if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(m.raf);
    }
    m.raf = 0;
    (m.minuteries || []).forEach(function (id) { clearTimeout(id); });
    m.minuteries = [];
    if (m.ro) { try { m.ro.disconnect(); } catch (e) {} m.ro = null; }
    if (m.mo) { try { m.mo.disconnect(); } catch (e) {} m.mo = null; }
    if (m.ajoutePBulles && m.parent && m.parent.classList) m.parent.classList.remove('p-bulles');
    m.ajoutePBulles = false; m.parent = null;
    m.items = []; m.zone = null;
  }

  /**
   * Lance un jeu de bulles dans zone.
   * o.m         l'état à remplir (les unités 1 à 7 passent BUL : son identité ne change jamais) ; absent = un neuf
   * o.mode      'lettres' | 'formes' | 'syllabes' | 'mots' (la taille et la classe de la bulle)
   * o.sac       [{g, L?, cible?, …}] : g est écrit dans la bulle, L dit ce qu'elle est (son nom), cible:false = un leurre
   * o.compteur  la pastille qui décompte (par défaut #bul-c)
   * o.surEclat(b, derniere) · o.surLeurre(b) · o.bloque() (vrai : aucun toucher) · o.alea (un tirage fixe, pour les bancs)
   */
  function demarrer(zone, o) {
    o = o || {};
    var m = o.m || {};
    if (m.zone || m.raf) arreter(m);
    if (!zone || !page()) return m;
    poserCSS();
    m.zone = zone; m.items = []; m.chocs = 0; m.touche = null; m.v = 48; m.fini = false; m.minuteries = []; m.dGrille = 0; m.images = 0;
    m.mode = RAYONS[o.mode] ? o.mode : 'lettres';
    m.R0 = m.R = RAYONS[m.mode];
    m.surEclat = o.surEclat || null; m.surLeurre = o.surLeurre || null; m.bloque = o.bloque || null;
    if (o.alea) m.alea = o.alea;
    var sac = (o.sac || []).slice();
    m.total = m.reste = sac.filter(function (it) { return it.cible !== false; }).length;
    m.compteur = o.compteur !== undefined ? o.compteur : doc.getElementById('bul-c');
    peindre(m, m.reste, false);
    /* la zone pleine hauteur : le lecteur la pose pour les unités 1 à 7 ; sinon le moteur la pose, et la rend à l'arrêt */
    var p = zone.parentElement || null;
    if (p && p.classList && !p.classList.contains('p-bulles')) { p.classList.add('p-bulles'); m.ajoutePBulles = true; m.parent = p; }
    m.W = zone.clientWidth || 346; m.H = zone.clientHeight || 430;   // mesurée APRÈS la pleine hauteur
    var g = fenetre(), mm = typeof g.matchMedia === 'function' ? g.matchMedia('(prefers-reduced-motion: reduce)') : null;
    m.calmeMouvement = !!(mm && mm.matches);
    place(m, sac);
    var cls = CLASSE[m.mode];
    m.items.forEach(function (b, i) {
      b.L = b.it.L != null ? b.it.L : b.it.g;
      b.cible = b.it.cible !== false;
      bouton(m, b, i, cls);
      zone.appendChild(b.el);
    });
    if (m.calmeMouvement) poseGrille(m);
    m.items.forEach(function (b) { pose(m, b); });
    observer(m); suivreLaLoupe(m);
    if (!m.calmeMouvement) lancer(m);
    return m;
  }

  G.__alaqBulles = {
    demarrer: demarrer, arreter: arreter, toucher: toucher, tick: tick, pose: pose, eclat: eclat, plop: plop,
    place: place, poseGrille: poseGrille, aide: aide, guider: guider, RAYONS: RAYONS
  };
  poserCSS();
})();
