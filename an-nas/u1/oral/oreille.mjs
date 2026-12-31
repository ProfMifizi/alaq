// An-Nās U1. Le décodeur fournit [phonème arabe, position en ms, probabilité].
// Les voyelles brèves sont distinctes des marqueurs de durée A, I et U.
const arabe='ءبتثجحخدذرزسشصضطظعغفقكلمنهويَُِاۦۥ';
const latin='HbtvjCxderzsSXDTP3gfqklmnhwyaiuAIU';
const alphabet=new Map([...arabe].map((c,i)=>[c,latin[i]]));
alphabet.set('ں','N');
// La terminaison de خَنَّاس n'est pas le mot النَّاس.
const exclus={'114-1/3':['xa'],'114-5/4':['xa']};
const profils=new Map(Object.entries({"114-1": ["qul", "Ha3uU+eu", "birabbi", "n{2,}aA+s[i]"], "114-4": ["mi(?:N+|n)", "Sar{2,}i", "(?:Ha)?lwaswaA+si", "(?:Ha)?lxan{2,}aA+s[i]"], "113-1": ["qul", "Ha3uU+eu", "birabbi", "(?:Ha)?lfalaq[i]"], "110-1": ["HieaA+", "jaA+Ha", "naXru", "(?:Ha)?llaA+hi", "walfatC[u]"], "waswas": ["^HalwaswaA+s[u]"], "yuwaswisu": ["^yuwaswis[u]"], "khalaqa": ["^xalaq[a]"], "khayrun": ["^xayr(?:un|$)"], "shahrun": ["^Sahr(?:un|$)"], "alfalaqu": ["^Halfalaq[u]"], "alfathu": ["^HalfatC[u]"], "jaa": ["^jaA+H[a]"], "114-5": ["(?:Ha)?llaeiI+", "yuwaswisu", "fiI+", "XuduU+ri", "(?:Ha)?n{2,}aA+s[i]"], "114-6": ["mina", "(?:Ha)?ljin{2,}ati", "wan{2,}aA+s[i]"]}).map(([nom,liste])=>{
  return [nom,liste.map((r,i)=>{
    const liaison=r.endsWith(']');
    const v=r[liaison?r.length-2:r.length-1];
    const base=r.slice(0,liaison?-3:-1);
    const autre='aiu'.includes(v) ? new RegExp(base+'['+'aiu'.replace(v,'')+']','g') : null;
    return {continu:new RegExp(r,'g'),pause:new RegExp(liaison?base+'(?:'+v+'|$)':r,'g'),
            autre,avant:exclus[nom+'/'+i]};
  })];
}));
function interdit(s,a,avant){
  return avant?.some(p=>a>=p.length&&s.slice(a-p.length,a)===p);
}
// Ces repères bornent la relecture. Aucun ne donne une réponse à lui seul.
function energie(x,a,b){
  const debut=Math.max(0,a*16),fin=Math.min(x.length,b*16);
  let e=0;
  for(let j=debut;j<fin;j++)e+=x[j]*x[j];
  return fin>debut?e/(fin-debut):0;
}
function timbre(x,t){
  const y=x.subarray((t+18)*16,(t+90)*16);
  if(y.length<1152)return;
  const moyenne=y.reduce((a,b)=>a+b,0)/y.length;
  const e=y.reduce((a,b)=>a+(b-moyenne)**2,0);
  if(e<1152*.002**2)return;
  const v=new Float64Array(16);
  for(let j=1;j<=16;j++){
    let s=0;
    for(let k=j;k<y.length;k++)s+=(y[k]-moyenne)*(y[k-j]-moyenne);
    v[j-1]=s/e;
  }
  return v;
}
function voyelleDu(x,p,voix){
  const a=p[1][1],u=p.at(-2)[1],d=p.at(-1)[1];
  if(u+85>d||d+120>Math.floor(x.length/16)||voix(d+20,d+150)<90)return false;
  if(energie(x,d+38,d+110)<.06*energie(x,u+18,u+90))return false;
  const va=timbre(x,a),vu=timbre(x,u),vd=timbre(x,d+20);
  if(!va||!vu||!vd)return false;
  const distance=v=>Math.sqrt(v.reduce((s,val,j)=>s+(val-vd[j])**2,0));
  return distance(vu)<Math.min(.35,.60*distance(va));
}
function arrondir(x){
  const bas=Math.floor(x);
  return x-bas===.5 && bas%2===0 ? bas : Math.round(x);
}
function cadence(s){
  const durees=[];
  for(let i=1;i<s.length;i++){
    const [a,t]=s[i-1],[b,u]=s[i],dt=u-t;
    if('َُِ'.includes(a)&&!'اۥۦں'.includes(b)&&dt>=60&&dt<=360)durees.push(dt);
  }
  if(durees.length<2)return 145;
  durees.sort((a,b)=>a-b);
  return (durees[(durees.length-1)>>1]+durees[durees.length>>1])/2;
}

// Même autocorrélation que sur Mac. Le premier retard au-dessus du seuil suffit.
function periodique(x,a,moyenne,energie){
  const seuil=.28*energie;
  for(let retard=32;retard<210;retard++){
    let r=0;
    for(let i=a;i<a+480-retard;i++)r+=(x[i]-moyenne)*(x[i+retard]-moyenne);
    if(r>seuil)return true;
  }
  return false;
}
function dureeVoisee(x,debut,fin){
  const a=Math.max(0,debut*16),b=Math.min(x.length,fin*16);
  if(b-a<480)return 0;
  const n=1+Math.floor((b-a-480)/160),e=new Float64Array(n),m=new Float64Array(n);
  let pic=0;
  for(let k=0;k<n;k++){
    const d=a+k*160;
    let somme=0,carres=0;
    for(let i=d;i<d+480;i++){somme+=x[i];carres+=x[i]*x[i];}
    m[k]=somme/480;e[k]=carres-somme*m[k];pic=Math.max(pic,e[k]);
  }
  const seuil=Math.max(480e-6,pic*.008);
  let bon=0,vide=0,maximum=0;
  for(let k=0;k<n;k++){
    if(e[k]>seuil&&periodique(x,a+k*160,m[k],e[k])){
      vide=0;maximum=Math.max(maximum,++bon);
    }else if(++vide>=4)bon=0;
  }
  return maximum?(maximum+2)*10:0;
}
function repere(x){
  let pic=0;
  for(let i=1;i<x.length;i++)if(Math.abs(x[i])>Math.abs(x[pic]))pic=i;
  return pic;
}
function caler(x){
  const z=new Float32Array(x.length+160);
  z.set(x,80);
  let somme=0,pic=0;
  const e=new Float64Array(z.length-79);
  for(let i=0;i<e.length;i++){
    const v=z[i+79];
    somme+=v*v;
    e[i]=somme;pic=Math.max(pic,somme);
    somme-=z[i]*z[i];
  }
  const seuil=Math.max(80*.0007**2,pic*.017**2);
  let debut=-1,fin=0,n=0;
  for(let i=0;i<e.length;i++)if(e[i]>seuil){
    if(debut<0)debut=i;
    fin=i;n++;
  }
  return n>=1700 ? z.subarray(debut,fin+80) : z.subarray(0,0);
}
function verifier(s,texte,unite,longue,fin,ms,voix,x){
  // Pour une voyelle longue en liaison, la consonne suivante ne donne
  // qu'une borne de temps. Sa confiance concerne le mot suivant.
  if(!texte.length||s[texte.length-1][1]>ms-(fin?45:95))return false;
  for(let i=0;i<texte.length;i++){
    const c=texte[i];
    if('AIU'.includes(c))continue;
    if(s[i][2]<('aiu'.includes(c)?.74:.4))return false;
    if(i+1<s.length&&s[i+1][1]-s[i][1]>530&&!'AIU'.includes(texte[i+1])){
      // Le décodeur place parfois les deux nūn au début de la ghunna.
      // Vérifier la continuité jusqu'à la voyelle, puis le madd séparément.
      const tenue='nml'.includes(c)&&texte[i-1]===c&&'aiu'.includes(texte[i+1]);
      // Une trame de marge à débit lent pour une brève sans marqueur
      // de prolongation. La même vérification de continuité s'applique.
      const t=s[i][1],f=s[i+1][1];
      if(c==='a'&&texte[i-1]==='l'&&texte[i+1]==='e'&&unite>=230&&f-t<=550&&voix(t,f)>=.95*(f-t))continue;
      // Un sīn suivi du wāw très tardif doit contenir à la fois
      // un sifflement soutenu et une transition vers la partie voisée.
      if(c==='s'&&texte[i+1]==='w'&&f-t<=580&&frication(x,t)&&frication(x,t+120)&&frication(x,t+240)&&voix(f-250,f)>=200)continue;
      if(!tenue&&c!==texte[i+1]&&!'yw'.includes(c))return false;
      if(voix(s[i][1],s[i+1][1])<.75*(s[i+1][1]-s[i][1]))return false;
    }
  }
  for(const tenue of texte.matchAll(/aA+|iI+|uU+/g)){
    const i=tenue.index,j=i+tenue[0].length;
    if(!s.slice(i+1,j).some(p=>p[2]>=.45))return false;
    const t=s[i][1],f=j<s.length?s[j][1]:Math.floor(ms);
    const mini=longue&&texte[i]==='a'?Math.max(380,Math.min(920,unite*3.4)):Math.max(125,Math.min(360,unite*1.30));
    if(f-t<mini||voix(t,f)<mini)return false;
  }
  return true;
}
// Un س tenu peut être moins fort que le seuil de parole. Chercher au
// moins 60 ms consécutives riches en hautes fréquences (différence entre
// échantillons), sans confondre un silence ou un pic isolé avec la liaison.
function frication(x,t,discrete=false){
  // Un sīn final doux doit être plus long et plus nettement sifflé.
  const seuil=320*(discrete?.0004:.0007)**2;
  const limite=(t+(discrete?140:80))*16;
  let suite=0;
  for(let a=Math.max(1,(t-20)*16);a+320<=x.length&&a<limite;a+=320){
    let e=0,d=0;
    for(let i=a;i<a+320;i++){
      e+=x[i]**2;
      d+=(x[i]-x[i-1])**2;
    }
    if(e>seuil&&d>(discrete?2.65:2.2)*e){
      if(++suite===(discrete?5:3))return true;
    }else suite=0;
  }
  return false;
}
async function passage(x,profil,fin,decoder){
  const motifs=profils.get(profil),n=motifs.length;
  const suites=[],candidats=[],trouves=new Set(),durees=new Map();
  function voix(a,b){
    const cle=a+','+b;
    if(!durees.has(cle))durees.set(cle,dureeVoisee(x,a,b));
    return durees.get(cle);
  }
  async function lire(y,av,ap,{offset=0,seul=-1,vitesse=1,accepter,coupe}={}){
    const s=(await decoder(y,av,ap)).map(([c,t,p])=>{
      // Revenir aux temps du micro avant toute vérification de durée.
      let position=arrondir(t*vitesse);
      if(coupe&&t>coupe.debut){
        const fraction=coupe.tenue?Math.min(1,(t-coupe.debut)/coupe.tenue):1;
        position+=arrondir(coupe.duree*fraction);
      }
      return [c,position+offset,p];
    });
    if(fin&&s.at(-2)?.[0]==='ق'&&s.at(-1)?.[0]==='ڇ')s.pop();
    // Une nasale finale soutenue peut être décodée sur deux trames séparées.
    // Ne jamais supprimer une voyelle ni réunir deux syllabes.
    if(fin&&['khayrun','shahrun'].includes(profil)&&s.at(-2)?.[0]==='ن'&&s.at(-1)?.[0]==='ن'&&s.at(-1)[1]-s.at(-2)[1]<=180)s.pop();
    const chaine=s.map(([c])=>alphabet.get(c)||'?').join('');
    suites.push({s,chaine});
    const unite=cadence(s);
    for(let i=0;i<n;i++){
      if((seul!==-1&&seul!==i)||(profil==='1-7'&&i===6))continue;
      const motif=motifs[i];
      for(const m of chaine.matchAll(fin?motif.pause:motif.continu)){
        if((n===1&&m.index+m[0].length!==s.length)||interdit(chaine,m.index,motif.avant))continue;
        const segment=s.slice(m.index,m.index+m[0].length);
        // Une consonne nasale placée dans le blanc ajouté après la coupure
        // ne constitue pas une fin. Examiner les échantillons de la prise.
        if(i===n-1 && /[mn]$/.test(m[0])){
          const t=segment.at(-1)[1]*16;
          let energie=0;
          for(let k=t;k<t+320&&k<x.length;k++)energie+=x[k]*x[k];
          if(energie<320*.0007**2)continue;
        }
        if(/[IU]$/.test(m[0])&&m.index+m[0].length<s.length)segment.push(s[m.index+m[0].length]);
        if(verifier(segment,m[0],unite,profil==='1-7'&&i===8,fin,x.length/16,voix,x)){
          const t=segment[0][1],u=segment.at(-1)[1];
          if(accepter&&!accepter(t,segment[m[0].length-1][1]))continue;
          candidats.push([i,t,u,m[0].endsWith('s')]);trouves.add(i);
        }
      }
    }
  }
  await lire(x,.16,.20);
  await lire(x,.10,.80);
  function recalerVitesse(extrait,r){
    const y=new Float32Array(Math.ceil((extrait.length-1)/r));
    for(let j=0;j<y.length;j++){
      const u=j*r,k=Math.floor(u);
      y[j]=extrait[k]+(u-k)*(extrait[k+1]-extrait[k]);
    }
    return y;
  }
  // Une prononciation liée peut changer la segmentation du modèle. Les
  // indices ci-dessous ne donnent aucun mot. Il faut redécoder le mot
  // entier, puis vérifier les voyelles et leur durée sur la prise initiale.
  if(profil==='114-5'&&trouves.size<n){
    const lectures=suites.slice(0,2);
    for(const {s,chaine} of lectures){
      if(trouves.has(0))break;
      const attaque=/([lnm]{2,})aA*eiI+/.exec(chaine);
      if(!attaque)continue;
      const t=s[attaque.index][1],u=s[attaque.index+attaque[1].length][1];
      const finMot=s[attaque.index+attaque[0].length-1][1];
      // Pour الَّذِي, le modèle confond parfois un lām très tenu avec une
      // nasale. Raccourcir la partie stable dans une copie, en conservant
      // l'attaque et la transition vers la voyelle. Il faut toujours deux ل.
      if(t>=0&&u-t>=560&&voix(t,u)>=.75*(u-t)&&(fin||x.length/16>=finMot+1000)){
        const extrait=x.subarray(0,(finMot+1900)*16);
        for(const [a,b,tenue] of [[t+40,u-200],[t,u-240,240],[t,u-230,230],[t+20,u-230]]){
          const y=new Float32Array(extrait.length-(b-a)*16);
          y.set(extrait.subarray(0,a*16));
          y.set(extrait.subarray(b*16),a*16);
          // Fondu de 10 ms pour ne pas fabriquer d'attaque à la jointure.
          for(let j=0;j<160;j++)y[a*16+j]=y[a*16+j]*j/160+extrait[a*16+j]*(1-j/160);
          if(tenue){
            // Renforcer les transitions de l'attaque sur la copie seule.
            // Estomper le filtre sur 80 ms, avant la voyelle longue.
            const finFiltre=(a+tenue+40)*16;
            for(let k=Math.min(y.length-1,finFiltre);k>0;k--){
              const poids=.82*Math.min(1,(finFiltre-k)/1280);
              y[k]=(y[k]-poids*y[k-1])/(1-.7*poids);
            }
          }
          await lire(y,.16,.20,{seul:0,coupe:{debut:a,duree:b-a,tenue},
            accepter:(_,f)=>Math.abs(f-finMot)<550});
          if(trouves.has(0)||!fin)break;
        }
        break;
      }
    }
    // Changer le contexte autour de يُوَسْوِسُ et de صُدُورِ seulement si
    // le modèle hésite. En particulier, un س ne remplace jamais le ص.
    for(const [i,indice,fenetres] of [
      [1,/yuwaswiI+su/,[[520,600,1],[3000,520,1],[430,660,1.18],[560,700,1.17]]],
      [3,/suduU+ri/,[[400,330,.98],[380,340,.88],[400,330,.80]]]
    ]){
      if(trouves.has(i))continue;
      const lecture=lectures.find(q=>indice.test(q.chaine));
      if(!lecture)continue;
      const {s,chaine}=lecture;
      const m=indice.exec(chaine);
      const t=s[m.index][1],u=s[m.index+m[0].length-1][1];
      for(const [avant,apres,r] of fenetres){
        const a=Math.max(0,t-avant);
        if(!fin&&x.length/16<u+apres)break;
        const y=x.subarray(a*16,(u+apres)*16);
        await lire(r===1?y:recalerVitesse(y,r),.16,.20,{offset:a,seul:i,vitesse:r,
          accepter:(d,f)=>Math.abs(t-d)<120&&Math.abs(u-f)<120});
        if(trouves.has(i)||!fin)break;
      }
    }
  }
  if(fin&&profil==='110-1'&&!trouves.has(4)){
    // À la pause sur وَالْفَتْح, la fin soufflée peut être nettement
    // plus faible que la voyelle. Repartir du tāʾ réellement entendu.
    const brut=suites.find(q=>q.chaine.endsWith('walfat'));
    if(brut){
      const [,t,p]=brut.s.at(-1),finSon=Math.min(t+480,x.length/16);
      const souffle=energie(x,t+120,finSon);
      if(p>=.7&&finSon-t>=320&&souffle>.0007**2&&souffle<.1*energie(x,t-400,t)){
        // Tester un décalage d'une demi-trame puis les deux trames voisines.
        // Le repère du tāʾ varie selon la position du micro dans la trame.
        for(const [ancre,contexte] of [[t,2910],[t,2920],[t-20,2910],[t+20,2910]]){
          const offset=Math.max(0,ancre-contexte),y=x.slice(offset*16,(ancre+1000)*16);
          // Préaccentuation progressive, seulement sur une copie de la fin.
          // Le décodeur doit encore entendre le mot complet avec son ḥāʾ.
          for(let i=y.length-1;i>0;i--){
            const dt=i/16+offset-ancre;
            if(dt<=0)break;
            const poids=Math.max(0,Math.min(1,dt/105,(750-dt)/200));
            y[i]+=poids*(12*(y[i]-.68*y[i-1])-y[i]);
          }
          await lire(y,.16,.20,{offset,seul:4,accepter:(_,f)=>
            f>=t+80&&f<=t+480&&energie(x,f-40,f+60)>.0007**2});
          if(trouves.has(4))break;
        }
      }
    }
  }
  if(fin&&trouves.size<n){
    await lire(x,.285,.55);
    if(trouves.size<n)await lire(recalerVitesse(x,.86),.16,.20,{vitesse:.86});
    if(n===1&&trouves.size<n){
      for(const r of [.845,1.2,.82,1.25]){
        await lire(recalerVitesse(x,r),.10,.20,{vitesse:r});
        if(trouves.size===n)break;
      }
    }
    if(profil==='110-1'&&!trouves.has(4)&&x.length>64000){
      const offset=Math.max(0,x.length-64000);
      for(const r of [1,.94,1.08]){
        await lire(recalerVitesse(x.subarray(offset),r),.16,.2,{offset:Math.round(offset/16),seul:4,vitesse:r});
        if(trouves.has(4))break;
      }
    }
  }
  // Une voyelle distincte bien entendue annule une fin ambiguë au même instant.
  return candidats.filter(([i,debut])=>{
    const {autre,avant}=motifs[i];
    if(autre)for(const {s,chaine} of suites)for(const m of chaine.matchAll(autre)){
      if(!interdit(chaine,m.index,avant)&&Math.abs(s[m.index][1]-debut)<180&&s[m.index+m[0].length-1][2]>=.76)return false;
    }
    return true;
  }).sort((a,b)=>a[1]-b[1]);
}

// Le cache facultatif est réservé à une prise. Le vider à sa fermeture.
// Seuls les segments clos rigoureusement identiques peuvent être réutilisés.
function identique(a,b){
  if(a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
async function analyse(x,profil,fin,decoder,cache){
  if(!profils.has(profil))throw new Error('Exercice inconnu');
  const resultat={analyse:'nas-d4-v3',profil,indices:[]};
  const repetitions=[];
  if(profil==='1-7')resultat.occurrences=repetitions;
  if(x.length<4000||x.length>384000)return resultat;
  let pic=0,somme=0;
  const e=new Float32Array(Math.floor(x.length/320));
  for(let i=0,j=0;i<x.length;i++){
    if(!Number.isFinite(x[i]))return resultat;
    somme+=x[i]*x[i];
    if(i%320===319){
      e[j]=Math.sqrt(somme/320);pic=Math.max(pic,e[j++]);somme=0;
    }
  }
  if(pic<.0015)return resultat;
  const faible=pic<.070;
  if(faible){
    const gain=Math.fround(Math.min(18,.070/pic));
    x=x.map(v=>v*gain);pic=0;
    for(let i=0;i<e.length;i++){e[i]*=gain;pic=Math.max(pic,e[i]);}
  }
  const seuil=Math.max(faible?.0012:.0025,pic*.022);
  // Repérer une pause dans le fond ambiant sans effacer une fin faible.
  let fond=0;
  if(e.length>=16){
    const queue=e.slice(-9).sort()[4];
    if(queue>seuil*.8&&queue<pic*.075)fond=Math.min(2.15*queue,pic*.105);
  }
  const parties=[];
  let partie=null;
  for(let i=0;i<e.length;i++)if(e[i]>Math.max(seuil,fond)){
    // Garder les deux côtés d'une consonne soufflée dans le même extrait.
    // Au-delà d'une brève liaison, reprendre sur un nouveau groupe.
    const ecart=partie?i-partie.fin:Infinity;
    const pause=ecart>(fond>seuil?20:15);
    if(pause&&(ecart>21||!frication(x,(partie.fin+i)*10))){
      partie={debut:i,n:0};parties.push(partie);
    }
    partie.fin=i;partie.n++;
  }
  const lus=new Set(),cles=new Set(),dernier=profils.get(profil).length-1;
  function ajouter(liste,origine,finGroupe){
    // passage() renvoie les observations dans l’ordre des instants de début.
    // Chaque groupe repris garde son propre repère, sans doubler une case.
    let ancre=null;
    for(const [index,debut,f,sifflement] of liste){
      let i=index;
      if(i===dernier&&(sifflement||fond>seuil)&&origine+f>finGroupe){
        const t=origine+f;
        if(!sifflement||t>finGroupe+100||!(frication(x,t)||frication(x,t,true)))continue;
      }
      if(profil==='1-7'&&[0,1,2,4,5].includes(i))ancre=i<3?3:6;
      if(profil==='1-7'&&i===3){
        const t=origine+debut;
        if(repetitions.some(u=>Math.abs(t-u)<350))continue;
        i=ancre??(lus.has(3)||lus.has(4)||lus.has(5)?6:3);
        if(lus.has(i))continue;
        repetitions.push(t);
      }
      lus.add(i);
      // Fin acoustique du dernier mot accepté, en millisecondes dans cet extrait.
      resultat.finMot=Math.max(resultat.finMot||0,origine+f);
    }
  }
  // Sur وَالْفَتْح, attendre la fin soufflée avant de relire la pause.
  // Chaque trame fait 20 ms, la première contient la dernière voix forte.
  const marge=profil==='110-1'?51:9;
  for(const p of parties){
    if(p.n<6)continue;
    const stop=fin||x.length>=(p.fin+marge)*320;
    const a=Math.max(0,(p.debut-6)*320);
    const b=Math.min(x.length,(p.fin+marge)*320);
    const y=x.subarray(a,b);
    if(y.length<2880)continue;
    const cle=profil+'/'+a+'/'+b;
    const ancien=cache&&stop&&cache.get(cle);
    let indices;
    if(ancien&&identique(ancien.x,y))indices=ancien.indices;
    else{
      indices=await passage(y,profil,stop,decoder);
      if(cache&&stop)cache.set(cle,{x:y.slice(),indices});
    }
    if(stop)cles.add(cle);
    // Même dans le silence, le décodeur peut prédire un sīn dans la
    // marge ajoutée. Un sīn faible n'est accepté que sur une frication.
    ajouter(indices,Math.floor(a/16),(p.fin+1)*20+10);
  }
  // La découpe selon le bruit peut séparer une liaison douce. Relire le
  // contexte initial, sans compléter la fin dans le silence ou doubler un mot.
  const borne=parties.at(-1)?.fin;
  if(fond>seuil&&borne!==undefined&&!lus.has(dernier)&&(fin||x.length>=(borne+marge)*320)){
    let debut=-1,finBrute=-1,continu=true,difference=false;
    for(let i=0;i<e.length;i++)if(e[i]>seuil){
      if(debut<0)debut=i;
      if(finBrute>=0&&i-finBrute>15){continu=false;break;}
      if(e[i]<=fond)difference=true;
      finBrute=i;
    }
    if(continu&&difference&&parties.reduce((n,p)=>n+p.n,0)>=6){
      const a=Math.max(0,(debut-6)*320),b=Math.min(x.length,(finBrute+9)*320);
      ajouter(await passage(x.subarray(a,b),profil,true,decoder),Math.floor(a/16),(borne+1)*20+10);
    }
  }
  if(cache)for(const cle of cache.keys())if(!cles.has(cle))cache.delete(cle);
  resultat.indices=[...lus].sort((a,b)=>a-b);
  return resultat;
}

let complements;
export async function ecouter(x,profil,fin,decoder,cache){
  // Conserver les profils des leçons. Charger les autres à la première
  // récitation ciblée, sans coût pour les exercices de mots isolés.
  if(!profils.has(profil)&&/^(?:6[7-9]|[7-9][0-9]|10[0-9]|11[0-4])-[0-9]+$/.test(profil)){
    await (complements??=import('./versets.mjs').then(m=>m.ajouter(profils)).catch(e=>{complements=null;throw e;}));
  }
  const res=await analyse(x,profil,fin,decoder,cache);
  if(profil==='110-1'&&fin&&x.length>16000&&!res.indices.includes(4)&&x.some(a=>Math.abs(a)>.015)){
    const y=new Float32Array(x.length);let v=0;
    for(let i=0;i<160;i++)v+=x[i]*x[i];
    for(let i=0;i<x.length;i++){
      y[i]=x[i]*Math.min(9,Math.max(.75,.05/(Math.sqrt(Math.max(0,v)/320)+.0008)));
      if(i>=160)v-=x[i-160]*x[i-160];
      if(i+160<x.length)v+=x[i+160]*x[i+160];
    }
    const reprise=await analyse(y,profil,true,decoder,new Map());
    if(reprise.indices.includes(4))res.indices.push(4);
  }
  return res;
}
