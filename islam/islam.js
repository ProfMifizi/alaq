/* ═══ islam/islam.js — « Les 5 piliers » et « La prière » (onglet Islam) ═══
   Préviews _apercu-islam-piliers-v2 et _apercu-islam-priere-v2, validées par Myriam le 05/12 (registre : notes/islam-piliers-priere-2026-12-05.md) :
   la liste des piliers puis une fiche par pilier (l'essentiel, puis les versets) ; la prière = les 5 prières, les ablutions et « Prier pas à pas »,
   une étape par écran, la bascule Frère / Sœur en haut (réglage d'APPAREIL, localStorage alaq_islam_sexe, jamais dans S).
   Script CLASSIQUE chargé au premier toucher par islamOuvrir (ui/parametres.js), après donnees.js (GÉNÉRÉ : outils/fabriquer-donnees-islam.mjs).
   AU CHARGEMENT : rien n'est lu ni écrit ; il ne pose que window.__alaqIslam. À L'APPEL : stopAudio, jouer, aLeSon, inscrireLeSon, spkSVG (son.js),
   ico (assets.js), coranOuvrir (coran.js), douasOuvrir (ui/parametres.js) — le Coran et les douas s'ouvrent PAR-DESSUS (z 60 contre 59) :
   les refermer ramène ici, à la même étape. Sans prise de sa voix, aucun haut-parleur (aLeSon). */
(function(){
'use strict';
var K_SEXE='alaq_islam_sexe';
var D=null, R=null, SEXE='frere';
var E={ecran:'',i:0}, PILE=[], Y={};          // l'écran ouvert ; PILE : les sauts d'une section à l'autre ; Y : où l'on était dans une liste
var RACINE={liste:1,menu:1}, PARENT={fiche:'liste',prieres:'menu',ablutions:'menu',pas:'menu'};

/* ── outils ── */
function el(tag,cls,txt){ var e=document.createElement(tag); if(cls)e.className=cls; if(txt!=null)e.textContent=txt; return e; }
var NS='http://www.w3.org/2000/svg';
function svg(d){ var s=document.createElementNS(NS,'svg'); s.setAttribute('viewBox','0 0 24 24'); s.setAttribute('aria-hidden','true');
  var x=document.createElementNS(NS,'path'); x.setAttribute('fill','currentColor'); x.setAttribute('d',d); s.appendChild(x); return s; }
var P={ g:'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z', d:'M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z' };
/* un segment arabe dans une phrase française : enveloppé, jamais rendu seul (règle de l'app) ; ﷺ (U+FDFA) reste à la police SWS */
var AR=/[؀-ۿݐ-ݿﭐ-ﷹﹰ-﻿]+(?:[\s ]+[؀-ۿݐ-ݿﭐ-ﷹﹰ-﻿]+)*/g;
function mixte(cible,s){ s=String(s); var i=0; s.replace(AR,function(m,k){ if(k>i)cible.appendChild(document.createTextNode(s.slice(i,k)));
  var a=el('span','ar',m); a.lang='ar'; a.dir='rtl'; cible.appendChild(a); i=k+m.length; return m; });
  if(i<s.length)cible.appendChild(document.createTextNode(s.slice(i))); return cible; }
function txt(tag,cls,s){ return mixte(el(tag,cls),s); }
/* un petit mot reste avec le suivant : un titre ne laisse jamais son dernier mot seul derrière « la », « de »… */
var PETITS=/^(la|le|les|de|des|du|un|une|à|au|aux|en|se|et|ou|dans|pour|qui|que|ce|sa|son|ses)$/i;
function insec(s){ var w=String(s).split(' '), o=w[0]||''; for(var i=1;i<w.length;i++)o+=(PETITS.test(w[i-1])?' ':' ')+w[i]; return o; }
function arabe(tag,cls,s){ var e=el(tag,cls,s); e.lang='ar'; e.dir='rtl'; e.classList.add('ar'); return e; }
/* une formule ne se coupe qu'entre ses propositions (après ، ؛ ؟) : une proposition = un bloc en ligne
   (pas de lookbehind : un vieil iOS le refuse, et tout le script tomberait) */
function arabeProps(tag,cls,s){ var e=arabe(tag,cls,''), re=/([،؛؟])(\s+)/g, k=0, r;
  function pose(x){ if(x)e.appendChild(el('span','prop',x)); }
  while((r=re.exec(s))){ pose(s.slice(k,r.index+1)); e.appendChild(document.createTextNode(' ')); k=re.lastIndex; }
  pose(s.slice(k)); return e; }
function source(u){ return /^ico:/.test(u)?ico(u.slice(4)):u; }
function image(u,cls){ var i=el('img',cls); i.alt=''; i.decoding='async'; i.src=source(u); return i; }
function posture(nom){ var p=D.postures[SEXE]||D.postures.frere; return p[nom]||''; }
function lireSexe(){ try{ return localStorage.getItem(K_SEXE)==='soeur'?'soeur':'frere'; }catch(e){ return 'frere'; } }
function ecrireSexe(k){ try{ localStorage.setItem(K_SEXE,k); }catch(e){} }

/* la voix de Myriam : un haut-parleur SEULEMENT si la prise existe (un bouton qui ne joue rien se lit comme une panne) */
function hp(cle){ if(!cle||typeof aLeSon!=='function'||!aLeSon(cle))return null;
  var b=el('button','spkbtn p-hp'); b.innerHTML=spkSVG(); b.setAttribute('aria-label','Écouter');
  b.addEventListener('click',function(){ jouer(cle,{el:b}); }); return b; }

/* ── les pièces d'un écran ── */
function tete(e,titre){ var t=el('header','dz-tete'), x=el('button','dz-x'), haut=RACINE[E.ecran]&&!PILE.length;
  if(haut){ x.textContent='✕'; x.setAttribute('aria-label','Fermer'); } else { x.appendChild(svg(P.g)); x.setAttribute('aria-label','Retour'); }
  x.addEventListener('click',retour); t.append(x,el('h2',null,titre)); e.appendChild(t); }
function defile(e){ var s=el('div','dz-scroll'); e.appendChild(s); return s; }
function pied(e,n,N){ var p=el('footer','dz-pied'), g=el('button','dz-fl'), d=el('button','dz-fl');
  g.appendChild(svg(P.g)); d.appendChild(svg(P.d)); g.setAttribute('aria-label','Précédent'); d.setAttribute('aria-label','Suivant');
  g.disabled=n===0; d.disabled=n===N-1; g.addEventListener('click',function(){ page(-1); }); d.addEventListener('click',function(){ page(1); });
  p.append(g,el('span','dz-cpt',(n+1)+' / '+N),d); e.appendChild(p); }
function carteVerset(vs){ var c=el('div','p-verset'); c.append(arabe('p',null,vs.ar),txt('p','fr',vs.fr));
  var r=el('button','p-ref','Coran '+vs.ref); r.appendChild(svg(P.d)); r.setAttribute('aria-label','Lire dans le Coran, sourate '+vs.s+' verset '+vs.a);
  r.addEventListener('click',function(){ versLeCoran(vs.s,vs.a); }); c.appendChild(r); return c; }
function carteFormule(f){ var c=el('div','p-formule'+(f.ar.length>90?' longue':'')); c.append(arabeProps('p',null,f.ar),txt('p','fr',f.fr));
  var h=hp(f.son); if(h)c.appendChild(h); return c; }
function lien(img,titre,sous,f){ var b=el('button','p-lien'), s=el('span'); s.appendChild(txt('b',null,insec(titre))); if(sous)s.appendChild(txt('small',null,sous));
  b.append(image(img),s,svg(P.d)); b.lastChild.setAttribute('class','p-chev'); b.addEventListener('click',f); return b; }
function versLeCoran(s,a){ try{ stopAudio(); }catch(e){} if(typeof coranOuvrir==='function')coranOuvrir(s,a); }

/* ══ LES 5 PILIERS ══ */
function ecranListe(e){ tete(e,'Les 5 piliers'); var s=defile(e), h=D.hadith, c=el('div','p-hadith');
  c.append(arabe('p',null,h.ar),txt('p','fr',h.fr),el('p','p-src',h.src)); s.appendChild(c);
  D.piliers.forEach(function(p,i){ var b=el('button','p-ligne'), t=el('span','t'); t.appendChild(txt('b',null,p.fr));
    b.append(image(p.img),t,arabe('span','a',p.ar),svg(P.d)); b.lastChild.setAttribute('class','p-chev');
    b.addEventListener('click',function(){ aller('fiche',i); }); s.appendChild(b); }); }
function ecranFiche(e,i){ var p=D.piliers[i]; tete(e,'Les 5 piliers'); var s=defile(e);
  s.append(image(p.img,'p-fiche-img'),arabe('p','p-nom-ar',p.ar),txt('p','p-nom-fr',p.fr));
  var h=hp(p.son); if(h)s.appendChild(h);
  if(p.formule)s.appendChild(carteFormule(p.formule));
  s.appendChild(el('p','p-sous','L’essentiel')); var ul=el('ul','p-ess');
  p.essentiel.forEach(function(l){ ul.appendChild(txt('li',null,l)); }); s.appendChild(ul);
  if(p.lien)s.appendChild(lien(p.lien.img,p.lien.titre,p.lien.sous,function(){ sauter('menu',0); }));
  if(p.versets.length){ s.appendChild(el('p','p-sous','Dans le Coran')); p.versets.forEach(function(vs){ s.appendChild(carteVerset(vs)); }); }
  pied(e,i,D.piliers.length); }

/* ══ LA PRIÈRE ══ */
function ecranMenu(e){ tete(e,'La prière'); var s=defile(e);
  D.menu.forEach(function(m){ var b=el('button','p-ligne grande'), t=el('span','t'); t.append(txt('b',null,m.titre),txt('small',null,m.sous));
    b.append(image(m.posture?posture(m.posture):m.img),t,svg(P.d)); b.lastChild.setAttribute('class','p-chev');
    b.addEventListener('click',function(){ aller(m.ecran,0); }); s.appendChild(b); }); }
function ecranPrieres(e){ tete(e,'Les 5 prières'); var s=defile(e), lg=el('div','p-legende');
  [['h','à voix haute'],['','à voix basse']].forEach(function(x){ var sp=el('span'); sp.append(el('i',x[0]),document.createTextNode(x[1])); lg.appendChild(sp); });
  s.appendChild(lg);
  D.prieres.forEach(function(p){ var r=el('div','p-priere'), t=el('div','t'), l1=el('div','l1'), rk=el('div','p-rk');
    rk.setAttribute('aria-label',p.voix.length+' rakʿa');
    p.voix.split('').forEach(function(c){ rk.appendChild(el('i',c==='h'?'h':'')); });
    l1.append(txt('b',null,p.fr),arabe('span','a',p.ar)); t.append(l1,txt('small',null,p.quand),rk); r.append(image(p.img),t); s.appendChild(r); });
  s.appendChild(carteVerset(D.prieresVerset)); s.appendChild(el('p','p-src',D.prieresSources)); }
function blocEtape(st,avecPosture){ var b=el('div','p-etape'), sc=el('div','p-scene'), noms=st.img;
  if(noms.length>1)sc.classList.add('deux'); if(/^ico:|\/icone-/.test(noms[0]))sc.classList.add('icone');
  noms.forEach(function(nm){ sc.appendChild(image(avecPosture?posture(nm):nm)); });
  if(st.fois)sc.appendChild(el('span','p-fois','×'+st.fois)); b.appendChild(sc);
  b.appendChild(txt('h3','p-titre',insec(st.titre)));
  if(st.ligne)b.appendChild(txt('p','p-texte',st.ligne));
  if(st.formule)b.appendChild(carteFormule(st.formule));
  if(st.note)b.appendChild(txt('div','p-branche',st.note));
  if(st.verset)b.appendChild(carteVerset(st.verset));
  if(st.coran)b.appendChild(lien('ico:isl-coran',st.coran.titre,st.coran.sous,function(){ versLeCoran(st.coran.s,0); }));
  if(st.douas)b.appendChild(lien('ico:isl-douas','Une invocation à ce moment','Les douas · '+st.douas.titre,function(){
    try{ stopAudio(); }catch(e){} if(typeof douasOuvrir==='function')douasOuvrir(st.douas.id); }));
  if(st.src)b.appendChild(el('p','p-src',st.src)); return b; }
function ecranAblutions(e,i){ tete(e,'Les ablutions'); var s=defile(e); s.appendChild(blocEtape(D.ablutions[i],false)); pied(e,i,D.ablutions.length); }
function ecranPas(e,i){ tete(e,'Prier pas à pas'); var sb=el('div','p-sousbarre'), bs=el('div','p-bascule');
  bs.setAttribute('role','group'); bs.setAttribute('aria-label','Les images');
  [['frere','Frère'],['soeur','Sœur']].forEach(function(x){ var b=el('button',null,x[1]); b.setAttribute('aria-pressed',String(SEXE===x[0]));
    b.addEventListener('click',function(){ if(SEXE===x[0])return; SEXE=x[0]; ecrireSexe(SEXE); peindre(true); }); bs.appendChild(b); });
  sb.appendChild(bs); e.appendChild(sb);
  var s=defile(e); s.appendChild(blocEtape(D.etapes[i],true)); if(i===0)s.appendChild(txt('p','p-avis',D.avis));
  pied(e,i,D.etapes.length); }

var ECRANS={liste:ecranListe,fiche:ecranFiche,menu:ecranMenu,prieres:ecranPrieres,ablutions:ecranAblutions,pas:ecranPas};
var PAGES={fiche:function(){ return D.piliers.length; },ablutions:function(){ return D.ablutions.length; },pas:function(){ return D.etapes.length; }};

/* ══ la navigation ══ */
function peindre(garder){ if(!R)return; try{ stopAudio(); }catch(e){}
  var ancien=R.querySelector('.dz-scroll'), y=garder&&ancien?ancien.scrollTop:0;
  var e=el('div','dz-ecran ecran-'+E.ecran); ECRANS[E.ecran](e,E.i); R.replaceChildren(e);
  var s=e.querySelector('.dz-scroll'); if(s)s.scrollTop=garder?y:(Y[E.ecran]||0);
  glisser(s); }
function aller(ecran,i){ var s=R&&R.querySelector('.dz-scroll'); if(s&&RACINE[E.ecran])Y[E.ecran]=s.scrollTop;
  if(RACINE[ecran]&&!RACINE[E.ecran]&&PARENT[E.ecran]!==ecran)Y[ecran]=0;
  E.ecran=ecran; E.i=i||0; peindre(false); }
/* un lien d'une section vers l'autre (la salat → « Apprendre à prier ») : le retour y ramène */
function sauter(ecran,i){ PILE.push({ecran:E.ecran,i:E.i}); Y[ecran]=0; aller(ecran,i); }
function retour(){ if(RACINE[E.ecran]){ if(PILE.length){ var p=PILE.pop(); aller(p.ecran,p.i); } else fermer(); return; }
  aller(PARENT[E.ecran]||'liste',0); }
function page(d){ var n=PAGES[E.ecran]; if(!n)return; var k=E.i+d; if(k<0||k>=n())return; E.i=k; peindre(false); }
/* glisser du doigt : l'étape suivante ou précédente */
function glisser(s){ if(!s||!PAGES[E.ecran])return; var x0=null, y0=0;
  s.addEventListener('pointerdown',function(e){ x0=e.clientX; y0=e.clientY; });
  s.addEventListener('pointercancel',function(){ x0=null; });
  s.addEventListener('pointerup',function(e){ if(x0===null)return; var dx=e.clientX-x0, dy=e.clientY-y0; x0=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy))page(dx<0?1:-1); }); }
/* le clavier (ordinateur) : Échap revient en arrière, puis referme ; les flèches changent d'étape */
function clavier(e){ if(!R||!R.classList.contains('on'))return;
  // le Coran ou les douas ouverts par-dessus gardent leurs touches
  if(['coran','douas'].some(function(id){ var x=document.getElementById(id); return x&&x.classList.contains('on'); }))return;
  if(e.key==='Escape'){ e.preventDefault(); retour(); return; }
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&PAGES[E.ecran]){ e.preventDefault(); page(e.key==='ArrowRight'?1:-1); } }

function monte(){
  if(R)return true;
  D=window.__alaqIslamDonnees; if(!D||!D.piliers||!D.etapes)return false;
  // les prises de sa voix rangées dans medias/audios/app/islam/ : la table du son les apprend ici (sans elles, aucun haut-parleur)
  if(typeof inscrireLeSon==='function')Object.keys(D.sons||{}).forEach(function(k){ inscrireLeSon(k,D.sons[k]); });
  SEXE=lireSexe();
  R=el('div'); R.id='islam'; document.body.appendChild(R);
  return true;
}
function ouvrir(section){ if(!monte())return false;
  PILE=[]; Y={}; E.ecran=''; aller(section==='priere'?'menu':'liste',0);
  R.classList.add('on'); document.addEventListener('keydown',clavier); return true; }
function fermer(){ if(!R)return; try{ stopAudio(); }catch(e){} R.classList.remove('on'); document.removeEventListener('keydown',clavier); }

window.__alaqIslam={ouvrir:ouvrir,fermer:fermer,
  get ouvert(){ return !!(R&&R.classList.contains('on')); },
  get etat(){ return {ecran:E.ecran,i:E.i,sexe:SEXE,pile:PILE.length}; }};
})();
