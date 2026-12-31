/* Fiches de cours. Les unités dépendent du même accès que les disques. */
(function(){
'use strict';
const {ui,ar,ic,feuille,h:esc}=window.jadeOutils;
const ficheSection=(titre,html)=>'<div class="sgn-card"><div class="sgn-head">'+titre+'</div>'+html+'</div>';
const motsNas=[{"w": "قُلْ", "fr": "dis !", "son": "qul"}, {"w": "أَعُوذُ", "fr": "je cherche refuge", "son": "audhu"}, {"w": "رَبٌّ", "fr": "un maître, un seigneur", "son": "rabb"}, {"w": "النَّاسُ", "fr": "les gens, l’humanité", "son": "annas"}, {"w": "مَلِكٌ", "fr": "un roi", "son": "malik"}, {"w": "إِلَٰهٌ", "fr": "une divinité", "son": "ilah"}, {"w": "صُدُورٌ", "fr": "des poitrines", "son": "sudur"}, {"w": "الَّذِينَ", "fr": "ceux que, ceux qui", "son": "alladhina"}];
// U11. Les formes sont extraites avec leurs prises de son des disques 7 et 8.
function ficheOnze(){
 const x={"qalami": "قَلَمِي", "qalamuka": "قَلَمُكَ", "qalamuki": "قَلَمُكِ", "qalamuna": "قَلَمُنَا", "qalamuhum": "قَلَمُهُمْ", "iyyaka-u11": "إِيَّاكَ", "naabudu": "نَعْبُدُ", "nastain": "نَسْتَعِينُ", "ihdina": "اهْدِنَا", "waladun-saghirun": "وَلَدٌ صَغِيرٌ", "bintun-saghiratun": "بِنْتٌ صَغِيرَةٌ", "alqalamu-alkabiru": "الْقَلَمُ الْكَبِيرُ", "bilqalami-alkabiri": "بِالْقَلَمِ الْكَبِيرِ", "qalamu-alwaladi-alkabiru": "قَلَمُ الْوَلَدِ الْكَبِيرُ", "qalamu-alwaladi-alkabiri": "قَلَمُ الْوَلَدِ الْكَبِيرِ"};
 const exemples=(...items)=>'<div class="exOnze">'+items.map(([id,fr,cible])=>{
  const w=x[id];
  let encre=esc(w);
  if(typeof cible==='number'){
   encre=w.split(' ').map((mot,i)=>'<span class="'+(i===cible?'nomBleu':i===w.split(' ').length-1?'qualPrune':'')+'">'+esc(mot)+'</span>').join(' ')
  }else if(cible==='prefixe')encre='<span class="prefixe">'+w.slice(0,2)+'</span>'+w.slice(2);
  else if(cible==='seul')encre='<span class="indigo">'+encre+'</span>';
  else if(cible)encre=w.slice(0,-cible.length)+'<span class="attache">'+w.slice(-cible.length)+'</span>';
  return ui('son:'+id,AlaqEcoute.dessin('sonFiche')+'<span class="ar" dir="rtl" lang="ar">'+encre+'</span><small>'+esc(fr)+'</small>','exOnzeMot')
 }).join('')+'</div>';
 const carte=(titre,ex,desc)=>ficheSection(titre,ex+'<p>'+desc+'</p>');
 return carte('À qui est le stylo ?',exemples(['qalami','mon stylo','ي'],['qalamuka','ton stylo (à un garçon)','كَ'],['qalamuki','ton stylo (à une fille)','كِ'],['qalamuna','notre stylo','نَا'],['qalamuhum','leur stylo','هُمْ']),
 'Le <b class="attache">pronom attaché</b> à la fin du nom indique ici à qui appartient le stylo.')+
 carte('Un pronom écrit seul',exemples(['iyyaka-u11','Toi','seul'],['naabudu','nous adorons','prefixe']),
 'Dans le verset 5, « Toi » est un <b class="indigo">pronom indépendant</b>. Le <b class="prefixe">début du verbe</b> indique qui adore.')+
 carte('Deux façons de dire « nous »',exemples(['nastain','nous demandons de l’aide','prefixe'],['ihdina','guide-nous','نَا']),
 'Dans le premier verbe, <b class="prefixe">nous</b> demandons. Dans le second, le <b class="attache">pronom attaché</b> désigne ceux qui demandent à être guidés.')+
 carte('Le nom et le mot qui le décrit',exemples(['waladun-saghirun','un petit garçon',0],['bintun-saghiratun','une petite fille',0]),
 'Le <b class="qualPrune">mot qui décrit</b> s’accorde avec le <b class="nomBleu">nom décrit</b>. Ici, on passe du masculin au féminin.')+
 carte('Quand la fin change',exemples(['alqalamu-alkabiru','le grand stylo',0],['bilqalami-alkabiri','avec le grand stylo',0]),
 'Après '+ar('بِ')+', le <b class="nomBleu">nom</b> passe au génitif. Le <b class="qualPrune">mot qui le décrit</b> le suit. Écoute les deux terminaisons.')+
 carte('Qui est grand ?',exemples(['qalamu-alwaladi-alkabiru','le grand stylo du garçon',0],['qalamu-alwaladi-alkabiri','le stylo du grand garçon',1]),
 'La fin de <b class="qualPrune">« grand »</b> indique quel <b class="nomBleu">nom</b> il décrit. Dans le premier groupe, c’est le stylo. Dans le second, c’est le garçon.')
}

let etat,profil;const positions=new Map();
const modes={video:'Vidéos',resume:'Fiches de cours',vocab:'Vocabulaire'};
function page(){
 const zone=document.getElementById('view-cours');
 const {mode,n}=etat,nas=n===114,film=mode==='video';
 const liste=nas?[0]:UNITS.map((u,i)=>i).filter(i=>unitUnlocked(i)&&(
   film|| (mode==='resume'?UNITS[i].letters?.length||RESUME_GRAM[i]||i===10:UNITS[i].words?.length)));
 if(mode==='resume'&&!nas)liste.unshift(-1);
 const id=mode+n,u=liste.includes(etat.u)?etat.u:liste.includes(positions.get(id))?positions.get(id):liste.find(k=>k>=0)??liste[0];
 etat.u=u;positions.set(id,u);
 const libelle=i=>i===-1?'Les signes de lecture':nas?'Unité 1':'Unité '+UNITS[i].no;
 const collection=ui('sourates',(nas?'An-Nās':'Al-Fātiḥa')+' ▾','jc-select','aria-haspopup="dialog"');
 zone.innerHTML='<header class="jc-head">'+ui('retour',ic('back'),'jc-icon','aria-label="Retour au Puits"')+'<h1>'+modes[mode]+'</h1>'+collection+'</header><div class="jc-fiche"></div>';
 const cible=zone.querySelector('.jc-fiche');
 const sujet=i=>nas?'Le premier verset':i<0?'Tachkīl':(UNITS[i].letters?.length?ar(UNITS[i].letters.join(' ')):UNITS[i].court||'');
 const affiche=()=>{const j=liste.indexOf(u);
 return '<div class="jc-nav">'+ui('page:'+liste[j-1],ic('back'),'jc-icon','aria-label="Précédente" '+(j<=0?'disabled':''))+
 ui('unites',libelle(u)+' ▾<small>'+sujet(u)+'</small>','jc-unit','aria-haspopup="dialog"')+
 ui('page:'+liste[j+1],ic('back'),'jc-icon','aria-label="Suivante" '+(j===liste.length-1?'disabled':''))+'</div>'};
 function resume(){
 if(nas){
  const passage=document.createElement('div');cible.appendChild(passage);
  window.jadeTexte(114).then(({v})=>{
   if(!passage.isConnected)return;
   const [mots,sens]=v[0];passage.innerHTML=ficheSection('An-Nās · Verset 1','<div class="jc-verset">'+ar(mots.join(' '))+'</div>'+ui('lire',ic('book')+' Lire et écouter','jc-select'))+
   ficheSection('Les quatre mots',mots.map((m,i)=>'<div class="jc-ligne">'+ar(m)+'<span>'+esc(sens[i])+'</span></div>').join(''))+
   ficheSection('Qui parle ?','<p>Dans '+ar(mots[0])+', on donne un ordre. Avec '+ar(mots[1])+', la personne qui demande protection dit « je ».</p>')
  }).catch(()=>{passage.textContent='Connecte-toi pour charger le verset.'});return
 }
 if(u===-1)return coursSignsHTML(true);
 if(u===10||RESUME_GRAM[u])return (u===10?ficheOnze():RESUME_GRAM[u]())+ui('gram',ic('play')+' Réviser cette notion','jp-primaire');
 return (u===0?ui('page:-1',ic('book')+' Les signes de lecture '+ic('right'),'jc-lien'):'')+UNITS[u].letters.map((L,i)=>{
  const cle=letterKey(L),ex=fatihaWordFor(L),formes=[0,1,2,3].map(p=>formGlyph(cle,p));
  const contenu='<div class="jc-ex">'+(ex?ar(ex)+(aLeSon(ex)?ui('ex:'+i,spkSVG(),'jc-icon','aria-label="Écouter le mot"'):''):'')+'</div>'+
    '<div class="jc-formes" dir="rtl">'+formes.map(x=>ar(x)).join('')+'</div>'+
    '<div class="jc-outils">'+ui('nom:'+i,spkSVG()+' Nom')+(aUnSon(L)?ui('lettre:'+i,spkSVG()+' Son'):'')+'</div>'+
    (aUnSon(L)?'<div class="lanim">'+ui('animation:'+i,'Voir la prolongation','la-btn')+'<div class="la-stage" style="display:none"><div class="la-word"></div><div class="la-track"><div class="la-bar"></div></div><div class="la-ro"></div></div></div>':'');
  return ficheSection(ar(L),contenu)
 }).join('')
 }
 const mots=i=>nas?motsNas:UNITS[i].words||[];
 if(film){
  cible.innerHTML=nas?'<div class="jc-vide"><h3>Pas encore de vidéo</h3><p>Les cours d’An-Nās seront regroupés ici.</p>'+ui('fatiha','Voir Al-Fātiḥa','jc-select')+'</div>':
    liste.map(i=>{const no=UNITS[i].no,vids=videosDe(no);return '<section class="jc-film"><h2>'+libelle(i)+'<small>'+sujet(i)+'</small></h2>'+vids.map(([url,t])=>(t?'<h3>'+esc(t)+'</h3>':'')+lecteurCours(url,no)).join('')+'</section>'}).join('')
 }else if(!liste.length){cible.innerHTML='<p>Commence une unité pour retrouver ses mots ici.</p>'}
 else{
  cible.innerHTML=affiche();
  if(mode==='resume'){const html=resume();if(html)cible.insertAdjacentHTML('beforeend',html)}
  else{
   cible.insertAdjacentHTML('beforeend','<input dir="auto" type="search" class="jc-cherche" placeholder="Chercher en français ou en arabe" aria-label="Rechercher dans les unités ouvertes"><div class="jc-glossaire"></div>');
   const f=cible.querySelector('input'),l=cible.querySelector('.jc-glossaire');
   const cle=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036fً-ٰٟـ]/gu,'').trim();
   (f.oninput=()=>{
    const q=cle(f.value);
    l.innerHTML=(q?liste:[u]).map(i=>{
     const lines=mots(i).map(({w,fr,son},j)=>q&&!cle(w+' '+fr).includes(q)?'':'<div class="jc-ligne">'+(son||aLeSon(w)?ui('mot:'+i+':'+j,spkSVG(),'jc-icon','aria-label="Écouter le mot"'):'')+'<span>'+ar(w)+'<small>'+esc(fr)+'</small></span>'+ui('ecrire:'+i+':'+j,jadeIllustration('pencil'),'jc-icon','aria-label="Écrire le mot"')+'</div>').join('');
     return lines&&((q?ui('page:'+i,libelle(i)+ic('right'),'jc-lien'):'')+lines)
    }).join('')||'<p>Aucun mot trouvé dans ces unités.</p>'
   })()
  }
 }
 zone.onclick=e=>{
  const b=e.target.closest('button[data-jp]');if(!b||!zone.contains(b))return;
  const [a,k,j]=b.dataset.jp.split(':'),lettre=UNITS[u]?.letters?.[k];
  const ouvrir=(params)=>{stopAudio();Object.assign(etat,params);page();window.scrollTo(0,0)};
  switch(a){
   case 'retour':showTab('reviser',etat.retour);break;
   case 'lire':showTab('coran');window.jadeOuvrir(114,1);break;
   case 'gram':lancerGrammaire([u],5);if(REVIEW)backTo='cours';break;
   case 'ex':jouer(fatihaWordFor(lettre),{el:b});break;
   case 'nom':sayLetterName(lettre,null,b);break;
   case 'animation':playLetterAnim(b,lettre,UNITS[u].lat[lettre]);break;
   case 'lettre':sayLetterSound(lettre);break;
   case 'son':jouerFichier('mot-'+k,{el:b});break;
   case 'ecrire':openWrite(mots(+k)[+j].w);break;
   case 'mot':{const m=mots(+k)[+j];if(m.son)jouerFichier('mot-'+m.son,{el:b});else jouer(m.w,{el:b});break}
   case 'page':if(liste.includes(+k))ouvrir({u:+k});break;
   case 'fatiha':ouvrir({n:1,u:null});break;
   case 'sourates':feuille('Choisir une sourate',ui('1','Al-Fātiḥa','jc-option','aria-pressed="'+!nas+'"')+ui('114','An-Nās','jc-option','aria-pressed="'+nas+'" '+(window.__alaqNas?.disponible()?'':'disabled')),(id,b,d)=>{d.close();ouvrir({n:+id,u:null})});break;
   case 'unites':feuille('Choisir une fiche',liste.map(i=>ui(String(i),libelle(i)+'<small>'+sujet(i)+'</small>','jc-option','aria-pressed="'+(u===i)+'"')).join(''),(id,b,d)=>{d.close();ouvrir({u:+id})});break
  }
 }
}
window.jadeCours=sub=>{
 if(profil!==S){positions.clear();etat=null;profil=S}
 const mode=typeof sub==='string'?sub:sub?.mode;
 if(sub||!etat)etat={mode:Object.hasOwn(modes,mode)?mode:'video',u:sub?.u,n:sub?.u!=null?1:window.__alaqNas?.actif()?114:1,retour:sub?.u!=null?'grammaire':'course'};
 page()
};
})();
