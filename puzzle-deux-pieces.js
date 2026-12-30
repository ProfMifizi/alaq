/* Un puzzle à deux pièces. Les identifiants sont aussi les points d’ancrage des aides.
   La carte de droite porte la languette. Seules les données décident de l’écoute,
   de la disparition d'une lettre et du contenu montré lorsque les pièces se rejoignent. */
import { piecePuzzle, TAB } from '../exercises/_piece-puzzle.js';

// Une série ne fait que préparer les fragments et compter les résultats.
// Chaque ligne, même seule, est montée et pilotée par monterPuzzle.
function monterSerie(zone, opts) {
  const group = document.createElement('div');
  group.className = 'amGroup' + (opts.series.length === 1 ? ' amSolo' : '');
  zone.append(group);
  let occupee = null, total = 0;
  const vivant = () => group.isConnected && (!opts.alive || opts.alive());
  const texte = valeur => {
    const b = document.createElement('bdi');
    b.lang = 'ar'; b.dir = 'rtl'; b.textContent = valeur;
    return b.outerHTML;
  };
  const rows = opts.series.map((it, i) => {
    const r = document.createElement('div');
    r.className = 'amRow'; r.dataset.phase = 'libre';
    group.append(r);
    const id = 'assemblage-' + i;
    const {base, chip} = it;
    const lien = it.long && !/[اأإآدذرزوؤةىءٱ]/.test(base[0]) ? '\u200d' : '';
    // Le trait de liaison n'est pas prononcé. Une voyelle isolée se fait
    // entendre sur son support vocal, sans y ajouter la lettre de droite.
    const voyelle = ({'َ':'أَ','ِ':'إِ','ُ':'أُ'})[chip] || chip;
    const extrait = cle => opts.preview ? el => opts.preview(cle, el) : null;
    const item = {r, i, it, finished:false};
    const plateau = monterPuzzle(r, {
      // Comme pour l’article, la surface de chaque pièce .pz est son tracé SVG.
      cadre:{ligne:'amLigne', id, piece:'amPiece pz', fluide:true, hauteur:104,
        resultat:'amResult', idResultat:id+'-resultat', bouton:true},
      droite:{id:id+'-droite', classe:'amRight', largeur:104, html:texte(base+lien), son:extrait(base.length===1 && !/[اأإآءٱ]/.test(base) ? 'son:'+base : base)},
      gauche:{id:id+'-gauche', classe:'amLeft', largeur:104, html:texte((it.long ? lien : 'ـ')+chip), son:extrait(voyelle)},
      actif:() => vivant() && (occupee === null || occupee === i),
      effacer:opts.clear,
      occupe(v) { occupee = v ? i : null; opts.busy?.(v); },
      debut:opts.stop, phase:v => r.dataset.phase = v,
      segments:true, signe:!it.long, htmlFinal:it.markup ? '<bdi lang="ar" dir="rtl">'+it.markup+'</bdi>' : texte(it.result),
      async fin() {
        await opts.sound(it.result);
        if (!vivant()) return;
        item.finished = true;
        occupee = null; opts.busy?.(false); opts.clear?.();
        opts.finish?.(item, ++total === opts.series.length);
      }
    });
    item.pair = plateau.pieces;
    item.result = plateau.resultat;
    item.result.setAttribute('aria-label','Réécouter '+it.result);
    item.result.onclick = () => {
      if (!vivant() || occupee !== null || !item.finished) return;
      if (opts.replay) opts.replay(item); else opts.sound(it.result);
    };
    return item;
  });
  return {rows,group,guide:() => rows.find(o => !o.finished)?.pair || []};
}

export function monterPuzzle(zone, o) {
  if (o.series) return monterSerie(zone, o);
  const { cadre, droite, gauche, actif = () => true, signal } = o;
  // L’article est le même devant un nom et devant un groupe nominal.
  // Une éventuelle piste fournie par le pas reste prioritaire.
  if (!droite.son && droite.html==='الـ' && globalThis.sayLetterName) {
    droite.son=el=>globalThis.sayLetterName('أَلْ',null,el,true);
  }
  const contenu = (p, type) => piecePuzzle(cadre.piece, p.id, p.classe + ' ' + type,
    p.largeur, cadre.hauteur || 104, type, p.html);
  const ligne = '<div id="' + cadre.id + '" class="' + cadre.ligne + '" dir="rtl">' +
    contenu(droite, 'tab') + '<span style="width:9px"></span>' + contenu(gauche, 'notch') + '</div>';
  const indication = o.aide == null ? '' : '<div class="' + cadre.indice + '" id="' + cadre.idIndice + '">' + o.aide + '</div>';
  const balise = cadre.bouton ? 'button' : 'div';
  const resultat = '<' + balise + ' class="' + cadre.resultat + '" id="' + cadre.idResultat + '"></' + balise + '>';
  zone.innerHTML = (o.titre ? '<div class="q-title">' + o.titre + '</div>' : '') +
    (cadre.boite ? '<div class="' + cadre.boite + '">' : '') + ligne + indication + resultat +
    (cadre.boite ? '</div>' : '');
  const row = zone.querySelector('#' + cadre.id), res = zone.querySelector('#' + cadre.idResultat);
  const pieces = [droite, gauche].map(p => row.querySelector('#' + p.id));
  const [a, b] = pieces;
  let joint = false, prise = null;
  const ici = () => !signal?.aborted && row.isConnected && actif();
  const libre = () => ici() && !joint && !prise;
  const court = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const attente = ms => new Promise(resolve => setTimeout(resolve, ms));
  const zoom = el => el.getBoundingClientRect().width / parseFloat(getComputedStyle(el).width) || 1;
  const anim = (e, k, ms, fill = 'none') => e.animate?.(k, { duration:ms, fill })?.finished.catch(() => {});
  if (cadre.bouton) res.type = 'button';
  res.hidden = true;
  const phase = valeur => { row.dataset.phase = valeur; o.phase?.(valeur); };
  row.dataset.puzzle = 'deux';
  async function joindre() {
    if (!libre()) return;
    joint = true;
    o.occupe?.(true);
    o.debut?.();
    const aide = row.parentNode.querySelector('#' + cadre.idIndice);
    if (aide) aide.textContent = '';
    const origines = pieces.map(el => {
      const t = el.style.transform || 'translate(0px,0px)';
      el.style.transform = '';
      el.setAttribute('aria-disabled', 'true');
      el.tabIndex = -1;
      return t;
    });
    phase('attraction');
    const r = a.getBoundingClientRect(), l = b.getBoundingClientRect();
    const echelle = zoom(a), facteur = r.width / +a.querySelector('svg').getAttribute('width');
    // La languette est dans le SVG. À l’emboîtement, les deux bords du corps se rejoignent.
    const raccord = l.right - 1.5 * facteur - (r.left + TAB * facteur);
    // Sur les deux lecteurs les bords se rencontrent au centre du plateau.
    // L'attaque du clip culmine à 30–40 ms. Lancer le lecteur avec les derniers
    // pixels du mouvement, avant le léger rebond, et une seule fois.
    const delta = pieces.map((el, i) => [(i ? -raccord : raccord) / (2 * echelle),
      (i ? r.top-l.top : l.top-r.top) / (2 * echelle)]);
    const translation = ([x,y]) => 'translate('+x+'px,'+y+'px)';
    if (!court) await Promise.all(pieces.map((el,i) => {
      const [x,y]=delta[i], avant=translation([x+(i?-1:1)*2,y]);
      el.style.transform=avant;
      return anim(el,[{transform:origines[i],easing:'cubic-bezier(.36,.08,.56,1)'},{transform:avant}],210);
    }));
    if (!ici()) return;
    phase('emboite');
    globalThis.AlaqCartes?.clip?.();
    const pose=pieces.map((el,i)=>{
      const avant=el.style.transform, fin=translation(delta[i]);
      el.style.transform=fin;
      if(court)return;
      el.style.transformOrigin=(i?'right':'left')+' center';
      return anim(el,[{transform:avant},{transform:fin,offset:.25},
        {transform:fin+' scale(.976)',offset:.55},{transform:fin}],150);
    });
    if (o.alifTombe) b.querySelector('.mc')?.classList.add('tombe');
    await Promise.all([...pose,attente(o.alifTombe ? 485 : court ? 295 : 380)]);
    if (!ici()) return;
    // Le résultat est mesuré sans étirer l'arabe. On fait disparaître les bords
    // pendant que les fragments, encore lisibles, rejoignent leur place finale.
    phase('fusion');
    const ancien=pieces.map(el=>el.querySelector('.lab > span'));
    const tailles=ancien.map(el=>el.getBoundingClientRect());
    // Les mots ont des illustrations, une légende ou un lecteur supplémentaires.
    // Retirer la ligne du flux avant de mesurer le vrai centre du mot final.
    const avant=row.getBoundingClientRect();
    if(!o.segments) row.style.cssText+=';position:absolute;width:'+row.offsetWidth+'px;pointer-events:none';
    res.innerHTML = o.htmlFinal;
    res.hidden = false;
    res.classList.add('on');
    if(aide)aide.hidden=true;
    const mot=res.querySelector(o.segments?'bdi':'.m');
    mot.lang='ar';mot.dir='rtl';
    if(!o.segments){
      const apres=row.getBoundingClientRect();
      row.style.transform=translation([(avant.x-apres.x)/echelle,(avant.y-apres.y)/echelle]);
    }
    const cible=mot.getBoundingClientRect();
    const centre=cible.x+cible.width/2;
    const parties=mot.querySelectorAll(':scope > span:not(.mc,.motw)');
    const destinations=ancien.map((texte,i)=>{
      const debut=tailles[i], fin=parties.length===2 ? parties[i].getBoundingClientRect() : cible;
      const hauteur=fin.y+fin.height/2;
      const k=parseFloat(getComputedStyle(mot).fontSize)/parseFloat(getComputedStyle(texte).fontSize)||1;
      const demi=debut.width*k/2;
      // Une voyelle se pose sur le support. Les autres pièces vont de droite à gauche.
      const joindre=o.signe ? centre : centre+(i?-1:1)*(cible.width/2-Math.min(demi,cible.width/2));
      const x=parties.length===2?fin.x+fin.width/2:joindre;
      return translation([(x-debut.x-debut.width/2)/echelle,(hauteur-debut.y-debut.height/2)/echelle])+' scale('+k+')';
    });
    const ms=court?100:640;
    const montrer=[{opacity:0},{opacity:0,offset:.58},{opacity:1,offset:.92},{opacity:1}];
    const arrivee=anim(res,montrer,ms);
    await Promise.all([arrivee,...pieces.flatMap((el,i)=>[
      anim(el.querySelector('svg'),[{opacity:1},{opacity:0,offset:.52},{opacity:0}],ms,'forwards'),
      anim(ancien[i],[{transform:'none',opacity:1,easing:'cubic-bezier(.25,.05,.22,1)'},
        {transform:court?'none':destinations[i],opacity:1,offset:.59},
        {transform:court?'none':destinations[i],opacity:0,offset:.86},{opacity:0}],ms,'forwards')
    ])]);
    if (!ici()) return;
    row.style.display = 'none';
    if (o.segments) row.remove();
    phase('forme');
    await o.fin(res);
    if (res.isConnected) phase('fini');
  }

  function relacher(e, annule = false) {
    const p = prise;
    if (!p || p.id !== e.pointerId) return;
    prise = null;
    p.el.style.zIndex = '';
    o.occupe?.(false);
    if (annule || !ici()) { p.el.style.transform = ''; return; }
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    const avance = dx * p.sens;
    const ecart = p.sens === -1 ? p.rect.left-p.autre.right : p.autre.left-p.rect.right;
    const dedans = !p.sorti && avance < Math.max(9*p.z,ecart) && e.clientX>=p.rect.left && e.clientX<=p.rect.right && e.clientY>=p.rect.top && e.clientY<=p.rect.bottom;
    if (dedans && (p.donnee.son || Math.hypot(dx,dy)<10)) {
      p.el.style.transform='';
      if (p.donnee.son) p.donnee.son(p.el);
      else joindre();
      return;
    }
    const contact = avance >= 7*p.z && avance >= ecart - p.rect.width*.12 &&
      avance <= ecart + p.autre.width + p.rect.width*.7 && Math.abs(dy) < p.rect.height*.6;
    if (contact) joindre();
    else p.el.style.transform = '';
  }
  function deplacer(e) {
    const p = prise;
    if (!p || p.id !== e.pointerId) return;
    if (e.clientX<p.rect.left || e.clientX>p.rect.right || e.clientY<p.rect.top || e.clientY>p.rect.bottom) p.sorti=true;
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    p.el.style.transform='translate('+dx/p.z+'px,'+dy/p.z+'px)';
    if (dx*p.sens>=9*p.z && Math.abs(dy)<p.rect.height*.48 &&
        (p.sens<0 ? p.rect.left+dx <= p.autre.right : p.rect.right+dx >= p.autre.left)) relacher(e);
  }
  pieces.forEach((el,i) => {
    const p = [droite,gauche][i];
    if (cadre.fluide) {
      el.style.width = ''; el.style.height = '';
      el.style.aspectRatio = el.querySelector('svg').getAttribute('width')+'/'+cadre.hauteur;
    }
    el.setAttribute('role','button'); el.tabIndex=0;
    // La couche muette qui colore la voyelle finale contient une seconde copie de la lettre.
    const legende = el.cloneNode(true);
    legende.querySelectorAll('[aria-hidden=true]').forEach(x=>x.remove());
    const nom = legende.textContent.replaceAll('\u200d','').trim();
    el.setAttribute('aria-label',(p.son?'Écouter ':'Assembler avec ')+nom);
    el.setAttribute('aria-keyshortcuts','Enter Space');
    el.title = p.son ? 'Écouter au toucher ou avec Espace. Assembler avec Entrée.' : 'Assembler les deux pièces';
    const toucher = () => {
      if (!libre()) return;
      o.effacer?.();
      if (p.son) p.son(el); else joindre();
    };
    el.onkeydown = e => {
      if (e.key!=='Enter' && e.key!==' ') return;
      e.preventDefault();
      if (e.repeat || !libre()) return;
      if (e.key==='Enter') joindre(); else toucher();
    };
    el.onclick = e => { if (!e.detail) toucher(); };
    el.onpointerdown = e => {
      if (!libre() || (e.isPrimary===false && e.isTrusted) || e.button!==0) return;
      o.effacer?.();
      o.occupe?.(true);
      prise={el,id:e.pointerId,x:e.clientX,y:e.clientY,sens:i?1:-1,z:zoom(el),
        rect:el.getBoundingClientRect(),autre:pieces[1-i].getBoundingClientRect(),donnee:p,sorti:false};
      el.style.zIndex='8';
      try { el.setPointerCapture(e.pointerId); } catch {}
    };
    el.onpointermove=deplacer;
    el.onpointerup=e=>relacher(e);
    el.onpointercancel=el.onlostpointercapture=e=>relacher(e,true);
  });
  if (o.revoir) joindre();
  return { pieces, joindre, resultat:res };
}
