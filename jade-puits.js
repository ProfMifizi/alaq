/* Le Puits utilise l'état de la progression et le lecteur des leçons. */
(function(){
'use strict';
const h=val=>escHTML(String(val)),ar=x=>'<bdi lang="ar" dir="rtl">'+h(x)+'</bdi>';
const ui=(go,texte,cl='',attrs='')=>'<button type="button" class="'+cl+'" data-jp="'+go+'" '+attrs+'>'+texte+'</button>';
const pictos={back:'M20 12H4M11 5l-7 7 7 7',close:'M5 5l14 14M5 19 19 5',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',right:'M9 5l7 7-7 7',play:'M6 4v16l13-8z',moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42M6.35 17.65l-1.42 1.42'};
const ic=k=>'<svg class="jp-ic" aria-hidden="true" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+pictos[k]+'"/></svg>';
const art=window.jadeIllustration,D=window.jadeDessin;
const onglets={vocab:'Mots',course:'Cours',grammaire:'Grammaire',lettres:'Lettres'};
let rubrique='vocab',profil,entrainement;
window.jadeRetourCoran=()=>showTab('coran');
window.jadeRetourPuits=()=>showTab('reviser',rubrique);
// Une seule sortie, après les écrans de fin communs. Les exercices des disques n’utilisent pas ce contexte.
window.jadeLancerExercices=function(file,callbacks={}){
 if(!file?.length||entrainement||!lecteurPret())return false;
 entrainement={callbacks,manques:new Set(),etat:S,termine:false};
 GRAMSES=null;REVSES=null;REVFREE=false;RECHARGE=false;QCTX=null;
 try { launchQuranReview(file) } catch(e){entrainement=null;throw e}
 return true;
};
window.jadeManques=liste=>{if(entrainement)liste.forEach(p=>entrainement.manques.add(p))};
window.jadeBilanExercices=()=>{if(entrainement)entrainement.termine=true};
window.jadeFinExercices=()=>{
 if(!entrainement)return false;
 const {callbacks,termine,etat,manques}=entrainement;
 entrainement=null;backTo=null;refreshStats();
 if(etat!==S){showTab('home');return true}
 const fn=termine?callbacks.termine:callbacks.sortie;
 if(fn)fn({manques});else window.jadeRetourCoran();
 return true;
};
function feuille(titre,html,action){
 const d=document.createElement('dialog');
 d.className='jp-feuille';d.setAttribute('aria-label',titre);
 d.innerHTML='<header><b>'+h(titre)+'</b>'+ui('fin',ic('close'),'','aria-label="Fermer"')+'</header><div class="jp-contenu">'+html+'</div>';
 d.addEventListener('close',()=>{stopAudio();d.remove()},{once:true});
 d.onclick=e=>{const b=e.target.closest('[data-jp]');if(!b)return;const id=b.dataset.jp;if(id==='fin')d.close();else action?.(id,b,d)};
 document.body.appendChild(d);d.showModal();return d
}
function carte(r,g,lettres){
 const titres=(a,b,c,d,illu,action='reviser')=>ui(action,'<span class="jp-image">'+jadeDecor.alcove()+illu+'</span><span class="jp-texte"><span class="jp-sur">'+a+'</span><strong>'+b+'</strong>'+(c?'<span class="jp-desc">'+c+'</span>':'')+'<span class="jp-go">'+ic('play')+d+'</span></span>','jadeTop '+(rubrique==='vocab'?'jWell':''));
 if(rubrique==='grammaire')return titres('Révision aléatoire','Grammaire',g.length?'5 questions · '+g.length+' notion'+(g.length>1?'s':''):'Dès l’unité 8',g.length?'Réviser':'Découvrir',D.scenes.grammaire(),'gram');
 if(rubrique==='lettres')return titres('Révision du tracé','Écriture',lettres.size?'Choisis tes lettres':'Découvre les lettres',lettres.size?'Réviser':'Découvrir',D.scenes.lettres(),'choix');
 const illu=rubrique==='vocab'?D.oasis.well():D.scenes.cours(),n=r.n;
 if(!r.appris)return titres('Révision espacée','Tes premiers<br>mots','','Apprendre',illu,'home');
 if(!r.eau)return titres('Réserve vide','Diya a soif !',n+' mot'+(n>1?'s':'')+' pour '+r.gain+' goutte'+(r.gain>1?'s':''),'Réviser',illu);
 if(!r.dus)return titres('Rappels terminés','Tu es à jour !','Envie de jouer ?','Jeu libre',illu);
 if(!r.badge)return titres('Objectif atteint','Bravo !',r.faits+' mot'+(r.faits>1?'s revus':' revu')+' aujourd’hui','Encore '+n+' mot'+(n>1?'s':''),illu);
 return titres('Révision espacée',(n===1?'Ton mot':'Tes '+n+' mots')+'<br>du jour','','Réviser',illu);
}
const lettresAcquises=()=>new Map(learnedLettersList().map(x=>[letterKey(x.L),x]));
function grille(lettres,choix=false){
 return '<div class="jp-grille" dir="rtl">'+ALPHABET.map(([L,nom])=>{
   const connu=lettres.has(L),sol=estSolaire(L);
   return ui('lettre:'+L,ar(L==='ه'?'ﻩ':L)+(choix?'':ic(sol?'sun':'moon')),'jp-case '+(sol?'sol':'lun'),(choix?'aria-pressed="false"':'aria-haspopup="dialog"')+' aria-label="'+h(nom)+'" '+(connu?'':'disabled'))
 }).join('')+'</div>';
}
function alphabet(lettres){
 const sieges=['ء','أ','إ','ؤ','ئ'];
 return '<h3>L’alphabet</h3>'+(lettres.size?'':'<p>Tu pourras écouter et tracer tes lettres après la leçon de mémorisation.</p>')+grille(lettres)+
 '<div class="jp-legende">'+ic('sun')+' Solaire '+ic('moon')+' Lunaire</div><h3>La hamza et ses supports</h3><div class="jp-grille" dir="rtl">'+sieges.map(g=>'<span class="jp-case">'+ar(g)+'</span>').join('')+'</div>';
}
function tracer(lettres,choisi,mode){
 const pas=[];
 for(const L of choisi){const x=lettres.get(L);if(x)pas.push(...formsOf(x.L,x.u).filter(t=>mode==='toutes'||(mode==='liees'?!!t.pos:!t.pos)))}
 if(!pas.length){toast('Choisis une autre forme');return}
 if(!lecteurPret())return;
 S.letSeen=S.letSeen||{};choisi.forEach(L=>S.letSeen[L]=1);save();QCTX=null;GRAMSES=null;
 launchQuranReview(pas);
}
function choisir(lettres){
 if(!lettres.size){toast('Termine une leçon de mémorisation pour tracer tes lettres.');return}
 const selection=new Set();let mode='toutes';
 const d=feuille('Réviser l’écriture','<h3>Sélectionne les lettres que tu souhaites réviser.</h3><div class="jp-sel"><span role="status"></span>'+ui('toutes','Tout sélectionner')+'</div>'+grille(lettres,true)+
 '<h3>Formes à tracer</h3><div class="jp-modes">'+['Toutes','Isolées','Liées'].map((m,i)=>ui('mode:'+['toutes','isolees','liees'][i],m,'','aria-pressed="'+(i===0)+'"')).join('')+'</div>'+ui('tracer','Commencer','jp-primaire','disabled'),(cle,b)=>{
 const [action,k]=cle.split(':');
 if(action==='tracer'){d.close();tracer(lettres,selection,mode);return}
 if(action==='lettre'){if(selection.has(k))selection.delete(k);else{selection.add(k);sayLetterName(lettres.get(k).L)}}
 if(action==='toutes'){if(selection.size===lettres.size)selection.clear();else lettres.forEach((v,k)=>selection.add(k))}
 if(action==='mode')mode=k;
 actualiser()
 });
 function actualiser(){
 d.querySelectorAll('[data-jp^="lettre:"]').forEach(b=>b.setAttribute('aria-pressed',selection.has(b.dataset.jp.split(':')[1])));
 d.querySelectorAll('[data-jp^="mode:"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.jp==='mode:'+mode));
 d.querySelector('[data-jp="tracer"]').disabled=!selection.size;
 d.querySelector('[role=status]').textContent=selection.size+' lettre'+(selection.size>1?'s':'');
 d.querySelector('[data-jp="toutes"]').textContent=selection.size===lettres.size?'Effacer':'Tout sélectionner'
 }
 actualiser();
}
function fiche(L,lettres){
 const x=lettres.get(L);if(!x)return;
 const d=feuille('La lettre et ses formes','<div class="jp-formes" dir="rtl">'+['Isolée','Début','Milieu','Fin'].map((t,i)=>'<div>'+ar(formGlyph(L,i))+'<small>'+t+'</small></div>').join('')+'</div>'+
 (joinsL(L)?'':'<p>Cette lettre ne se lie pas à la suivante.</p>')+ui('nom',spkSVG()+' Écouter son nom','jp-nom')+ui('tracer','Tracer cette lettre','jp-primaire'),(cle,b)=>{
 if(cle==='nom')sayLetterName(x.L,null,b);
 if(cle==='tracer'){d.close();tracer(lettres,[L],'toutes')}
 });
 sayLetterName(x.L,null,d.querySelector('.jp-nom'))
}
function planning(r){
 const n=r.badge;
 feuille('Mes rappels','<h3>'+(n?'Tes mots du jour':r.appris?'Objectif atteint':'Tes premiers mots')+'</h3><p>'+(n?'Encore '+n+' mot'+(n>1?'s':'')+' pour atteindre ton objectif. Les autres rappels gardent leur place.':r.appris?'Tu peux continuer à ton rythme.':'Les mots apparaîtront après ta première leçon de mots.')+'</p>'+
 ui('explication','Comment sont choisis mes mots ?','jp-nom')+'<h3>Révision espacée</h3><p>Un mot réussi revient de moins en moins souvent. Un mot manqué revient dès demain.</p><details><summary>Voir le détail du jour</summary><p>'+r.faits+' mot'+(r.faits>1?'s revus':' revu')+' aujourd’hui · '+r.dus+' à revoir.</p></details>'+ui('mots','Mes mots','jp-primaire'),(id,b,d)=>{d.close();if(id==='explication')jadeMots.explication();else showTab('reviser','vocab')});
}
function notions(gs){
 return '<h3>Par notion</h3>'+(!gs.length?'<p>La grammaire s’ouvre avec l’unité 8.</p>':gs.map((x,i)=>{
 const m=gramMaitrise(x.u);
 return '<div class="jp-notion" data-teinte="'+i%4+'">'+ui('gram:'+x.u,'<span class="jp-num">'+UNITS[x.u].no+'</span><span><b>'+x.titre+'</b><small>'+(m<0?'Réviser cette notion':Math.round(m*100)+' % de réussite')+'</small></span>'+ic('play'),'jp-ligne')+ui('fiche:'+x.u,ic('book')+'Fiche','jp-fiche','aria-label="Fiche de l’unité '+UNITS[x.u].no+'"')+'</div>'
 }).join(''))
}
function cours(){
 return '<h3>Mes cours</h3>'+[['video','Vidéos',(S.chapitreNas?'An-Nās':'Al-Fātiḥa')+' · Par unité','tab-video'],['resume','Résumés','Revois une notion à ton rythme','tab2-lire'],['vocab','Vocabulaire','Tous les mots de chaque unité','tab-cartes']].map(([mode,t,s,i])=>ui('cours:'+mode,icoImg(i)+'<span><b>'+t+'</b><small>'+s+'</small></span>'+ic('right'),'jp-ligne jp-cours')).join('')
}
// Le guide suit la première visite. Les retours d’exercice gardent le défilement.
const guides={
 tutJadePuits:[
  ['.jWell','Tes mots du jour','Une petite série pour commencer. Après tes sept mots, tu peux t’arrêter ou continuer.'],
  ['.jp-tabs','Explore le puits','Retrouve tes mots, tes cours, la grammaire et le tracé des lettres.']
 ],
 tutJadeCoran:[
  ['.readLink','Lire le Coran','Ouvre les 114 sourates ici. La grande carte au-dessus te ramène à ta dernière lecture.'],
  ['.finder','Un verset en tête ?','Écris quelques mots en arabe ou touche le micro pour les réciter.'],
  ['.practise','À ton rythme','Entraîne-toi à réciter, à écrire ou à remettre les versets dans l’ordre.']
 ],
 tutLetters:[
  ['.jp-grille button:disabled','Les lettres grises','Elles se débloquent au fil de tes leçons.'],
  ['.jp-grille button:enabled','Les formes des lettres','Touche une lettre pour entendre son nom et voir ses formes.'],
  ['.jp-legende','Solaire ou lunaire ?','Le soleil et la lune indiquent la famille de chaque lettre.'],
  ['.jp-grille:last-child','La hamza ء','La hamza peut rester seule ou se poser sur un support. Les supports se présentent ici sans voyelles.'],
  ['[data-jp="choix"]','Révise ton écriture','Touche Réviser, puis sélectionne les lettres que tu veux tracer.']
 ]
};
window.jadeGuideLettres=()=>etapes(document.querySelector('#view-reviser'),guides.tutLetters);
function etapes(el,liste){
 return liste.map(([cible,ti,tx])=>({t:()=>el?.querySelector(cible),ti,tx}));
}
function guider(el,cle){
 if(S[cle]||!S.onboarded||!el?.offsetWidth||document.querySelector('dialog[open],#player.on,#coran.on'))return;
 const bulles=etapes(el,guides[cle]).filter(b=>b.t());
 if(!bulles.length)return;
 S[cle]=1;saveLocal();letterTut(bulles);
}
document.getElementById('bn-reviser')?.addEventListener('click',()=>guider(document.getElementById('view-reviser'),'tutJadePuits'));
document.getElementById('bn-coran')?.addEventListener('click',()=>guider(document.getElementById('view-coran'),'tutJadeCoran'));
window.jadePuits=function(sub){
 if(profil!==S){profil=S;rubrique='vocab'}
 if(sub==='quran'){showTab('coran');return}
 rubrique=Object.hasOwn(onglets,sub)?sub:'vocab';curReviserTab=rubrique;
 const el=document.getElementById('view-reviser');
 const r=jadeMots.etat(),g=notionsGram(),lettres=lettresAcquises();
 revOngletBadge({total:r.badge});
 const tabIcon={vocab:art('card'),course:icoImg('menu-cours'),grammaire:D.oasis.coin('roll'),lettres:art('pencil')};
 el.innerHTML='<div class="jp-haut"><h1>Le puits du savoir</h1>'+ui('rappels',D.cloche()+'Rappels','jp-cloche')+'</div>'+carte(r,g,lettres)+
 '<nav class="jp-tabs" aria-label="Le puits du savoir">'+Object.entries(onglets).map(([k,t])=>ui('onglet:'+k,tabIcon[k]+'<span>'+t+'</span>','','aria-pressed="'+(k===rubrique)+'"')).join('')+'</nav><div id="jp-jeux"></div><div id="jp-zone"></div>';
 const zone=el.querySelector('#jp-zone');
 if(rubrique==='vocab')jadeMots.afficher(zone);
 if(rubrique==='lettres')zone.innerHTML=alphabet(lettres);
 if(rubrique==='grammaire')zone.innerHTML=notions(g);
 if(rubrique==='course'){if(!r.dus&&r.appris)jadeMots.jeux?.(el.querySelector('#jp-jeux'));zone.innerHTML=cours()}
 D.scenes.animer(el.querySelector('.scene10'));
 el.onclick=e=>{
 const b=e.target.closest('button[data-jp]');if(!b||!el.contains(b))return;
 const [action,k]=b.dataset.jp.split(':');
 switch(action){
 case 'reviser':jadeMots.reviser();break;
 case 'onglet':showTab('reviser',k);if(k==='lettres'&&lettres.size)guider(el,'tutLetters');break;
 case 'home':showTab('home');break;
 case 'rappels':planning(r);break;
 case 'lettre':fiche(k,lettres);break;
 case 'choix':choisir(lettres);break;
 case 'gram':if(!g.length)toast('La grammaire s’ouvre avec l’unité 8.');else lancerGrammaire(k?[+k]:null,5);break;
 case 'cours':showTab('cours',k);break;
 case 'fiche':showTab('cours',{mode:'resume',u:+k});break;
 }
 };
};
window.jadeOutils={ui,ic,ar,h,feuille};
})();
