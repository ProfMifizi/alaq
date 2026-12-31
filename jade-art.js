/* Illustrations originales du Puits et du lecteur. Une seule scène à la fois. */
(function(){
'use strict';
const range=(n,start=1)=>Array.from({length:n},(_,i)=>i+start);
let release=()=>{};
/* Dessins vectoriels spécifiques à l’essai. Les pages sont décoratives, sans texte. */
const decor=(()=>{
 const grad=(id,colors,dir='v')=>'<linearGradient id="'+id+'" '+(dir==='v'?'x2="0" y2="1"':dir==='d'?'x2=".6" y2="1"':'x2="1" y2="0"')+'>'+colors.split(' ').map((color,j,a)=>'<stop offset="'+j/(a.length-1)+'" stop-color="#'+color+'"/>').join('')+'</linearGradient>';
 const star=(x,y,r,cl='')=>'<g transform="translate('+x+' '+y+') scale('+r/10+')"><path class="twinkle '+cl+'" d="M0-12Q1-1 9 0 1 1 0 12-1 1-9 0-1-1 0-12" fill="currentColor"/></g>';
 const wrap=(v,s,cl='')=>'<svg aria-hidden="true" focusable="false" class="art '+cl+'" viewBox="0 0 '+v+'" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">'+s+'</svg>';
 function book(){
 const rosette=Array.from({length:8},(_,i)=>'<g transform="rotate('+(45*i)+')"><path d="M0 -31 Q3 -22 11 -23 L7 -10 L0 -5 L-7 -10 L-11 -23Q-3 -22 0 -31" fill="#ffcc5e" stroke="#ffe29a" stroke-width="1"/><path d="M0 -25L5 -18L0 -12L-5 -18Z" fill="#127564"/><path d="M0 -21L2 -18L0 -16L-2 -18Z" fill="#fff3ba"/></g>').join('');
 const coin='<g id="coinOr"><path d="M0 0 H26Q23 6 16 6Q15 15 6 16Q6 23 0 26Z" fill="url(#bijou)"/><path d="M4 4L12 4Q11 11 4 12Z" fill="#015953"/></g>';
 const bookArt='<defs>'+grad('relief','082e35 0d574f 128570 053d45','h')+grad('couvJ','148775 046457 053b42','d')+grad('pages','fff4c0 fffbe1 ffdfa0 ffbc49','h')+grad('bijou','ffdc70 fff4ad ffc54b e28a20','d')+grad('dorure','ffbc42 fff2ac ffcc50 e28323')+
 '<radialGradient id="auraJ"><stop stop-color="#ffe17f" stop-opacity=".85"/><stop offset="1" stop-color="#ffe17f" stop-opacity="0"/></radialGradient></defs>'+
 '<circle cx="109" cy="94" r="95" fill="url(#auraJ)"/><ellipse cx="106" cy="181" rx="76" ry="11" fill="#002f36" opacity=".32"/>'+
 '<g transform="translate(71 21) rotate(13) skewX(-4)" class="cover">'+
 '<rect x="2" y="12" width="115" height="140" rx="9" stroke="#002b32" stroke-width="3" fill="#05343b"/>'+
 '<path d="M8 135H108L116 147L113 150H8Z" fill="url(#dorure)"/>'+
 '<path d="M12 128L106 123L111 132V146H14Q4 146 5 139Z" fill="url(#pages)" stroke="#d08a31" stroke-width="1.6"/>'+
 '<path d="M23 140H100M46 143H107" stroke="#edb758" stroke-width="1.1"/>'+
 '<path d="M109 5L114 13V145L110 140L108 131Z" fill="#f3b551"/>'+
 '<rect x="0" y="0" width="113" height="135" rx="7" stroke="#043439" stroke-width="4" fill="url(#couvJ)"/>'+
 '<path d="M1 7Q1 1 11 1H97L14 95H1Z" fill="#50edb0" opacity=".12"/>'+
 '<rect x="2" y="2" width="109" height="131" rx="6" stroke="url(#dorure)" stroke-width="3"/>'+
 '<path d="M3 9Q3 3 12 3H17V133Q4 133 5 141Q5 145 14 148L13 152Q-1 150 0 139Z" fill="url(#relief)"/>'+
 '<path d="M1 21H16M1 29H16M1 105H16M1 113H16" stroke="url(#bijou)" stroke-width="4"/>'+
 '<path d="M17 3V132" stroke="#e6a039" stroke-width="2"/>'+
 '<rect x="23" y="10" width="81" height="115" rx="3" stroke="#ffe39a" stroke-width="2"/>'+
 '<rect x="27" y="14" width="73" height="107" rx="2" stroke="#ffb632" stroke-width="1"/>'+
 '<g transform="translate(23 10)">'+coin+'<use href="#coinOr" transform="translate(81 0) scale(-1 1)"/><use href="#coinOr" transform="translate(0 115) scale(1 -1)"/><use href="#coinOr" transform="translate(81 115) scale(-1 -1)"/></g>'+
 '<g transform="translate(63.5 67.5)"><path d="M0 -49L4 -41L0 -35L-4 -41ZM0 49L4 41L0 35L-4 41Z" fill="#ffcd5d"/>'+rosette+'<circle r="11" fill="#005952" stroke="#fff1a7" stroke-width="2"/><path d="M0 -8Q1 -2 8 0Q1 2 0 8Q-1 2 -8 0Q-1 -2 0 -8" fill="#ffe88a"/></g>'+
 '<path d="M28 1H94M11 132H44" stroke="#fffbc9" stroke-width="2.6"/></g>'+
 '<g class="lights">'+star(49,44,12)+star(167,27,6,'c')+star(186,134,11,'b')+star(33,124,7,'b')+star(122,22,6,'b')+star(156,49,9)+
 '<circle cx="65" cy="16" r="2.6" fill="currentColor"/><circle cx="37" cy="69" r="2.5" fill="currentColor"/><circle cx="195" cy="111" r="2.7" fill="currentColor"/><circle cx="174" cy="154" r="2.2" fill="currentColor"/></g>';
 return wrap('218 208',bookArt,'qbook');
 }
 function alcove(){
 const gate='M15 157V92Q-10 44 57 19Q86 8 100-6Q114 8 143 19Q210 44 185 92V157';
 const glints='<path d="M116 0L42 146H77L143 0Z M158 0L88 146H98L174 0Z" fill="#fffbce" opacity=".12"/>';
 const pattern='<pattern id="jaali" patternUnits="userSpaceOnUse" width="32" height="32"><path d="M9 0H23L32 9V23L23 32H9L0 23V9Z M16 0L32 16 16 32 0 16Z" stroke="#fffde3" stroke-width="1" fill="none"/></pattern>';
 return wrap('200 164','<defs>'+pattern+grad('vault','10605e 21877c 4dbaa0')+'<clipPath id="window"><path d="'+gate+'"/></clipPath></defs>'+
 '<path d="'+gate+'" stroke="#8fdcbc" stroke-opacity=".33" stroke-width="17"/><path d="'+gate+'" stroke="#104944" stroke-width="13"/><path d="'+gate+'" stroke="#eed38f" stroke-opacity=".8" stroke-width="1.6" transform="translate(0 -3)"/>'+
 '<path d="'+gate+'" fill="url(#vault)" stroke="#0a534e" stroke-width="4"/><g clip-path="url(#window)"><rect width="200" height="157" fill="url(#jaali)" opacity=".11"/>'+glints+
 '<path d="M24 144V79Q14 52 55 37Q83 28 100 13Q117 28 145 37Q186 52 176 79V144" stroke="#beffdf" opacity=".23" stroke-width="2"/>'+
 '</g><path d="M0 139L20 128H185L200 139V164H0Z" fill="#0b534e" opacity=".48"/><path d="M12 133H185M22 127H185" stroke="#d2ffe3" opacity=".17" stroke-width="1.7"/>','alcove');
 }
 function seal(){
 const petals=range(16,0).map(i=>'<path transform="rotate('+(22.5*i)+' 100 100)" d="M100 8L119 51 100 75 81 51Z M100 8L100 50" />').join('');
 return wrap('200 200','<g stroke="#c9954d" stroke-width="1.85" opacity=".32">'+petals+'<circle cx="100" cy="100" r="78"/><circle cx="100" cy="100" r="88"/></g>','seal')
 }
 return {book,alcove,seal,star,wrap,grad}
})();
/* Une petite série d’objets que l’on retrouve au choix du passage. */
const atelierIcons=(()=>{
 const {wrap,grad,star}=decor;
 const shadow='<ellipse cx="48" cy="84" rx="31" ry="5" fill="#28141b" opacity=".16"/>';
 function mic(){return shadow+'<defs>'+grad('mint','2aa8a6 89f8d7 45dcc2 14a29e','h')+grad('copper','ffdfa3 ffc04e f08b22')+'</defs>'+
 '<rect x="41" y="62" width="14" height="19" rx="6" fill="#e78325"/><rect x="43" y="65" width="7" height="15" rx="3" fill="#ffe490"/>'+
 '<rect x="26" y="77" width="44" height="10" rx="5" fill="#c8651f"/><rect x="26" y="74" width="44" height="10" rx="5" fill="url(#copper)"/><path d="M31 77H61" stroke="#fff4b1" stroke-width="2.6"/>'+
 '<g transform="rotate(13 48 44)"><path d="M20 40A28 28 0 0 0 76 40" stroke="#a7541d" stroke-width="7"/><path d="M20 37A28 28 0 0 0 76 37" stroke="url(#copper)" stroke-width="7"/>'+
 '<rect x="28" y="7" width="40" height="52" rx="20" fill="#116a6e"/><rect x="28" y="4" width="40" height="51" rx="20" fill="url(#mint)"/>'+
 '<path d="M33 16Q38 6 50 7" stroke="#d7fff1" stroke-width="4"/><path d="M30 23h10m-11 9h11m-9 9h9m16-18h10M56 32h11M56 41h9" stroke="#117477" stroke-width="5"/>'+
 '<path d="M43 49q8 4 15-1" stroke="#44dcc7" stroke-width="2.5"/><circle cx="20" cy="37" r="5" fill="#ffe09b"/><circle cx="76" cy="37" r="5" fill="#ffce6b"/></g>'+
 '<path d="M11 20l5 4M83 11l-5 7m10 11-6 2" stroke="#77e6db" stroke-width="4.3"/>'}
 function pencil(){return shadow+'<defs>'+grad('paper','fffef6 ffeabc')+grad('pencil','fff295 ffb731 f28116','h')+grad('eraser','ffb398 ff6958 e84046','h')+'</defs>'+
 '<g transform="rotate(-8 44 49)"><rect x="14" y="17" width="55" height="65" rx="10" fill="#d78a3e"/><rect x="14" y="12" width="55" height="65" rx="10" fill="url(#paper)"/>'+
 '<path d="M24 28h26M24 39h19M24 50h10" stroke="#e8b764" stroke-width="5"/><path d="M25 67q3-8 7-5 3 2 6 0" stroke="#906335" stroke-width="3"/>'+
 '</g><path d="M43 61L67 28 71 60 41 72Z" fill="#8c5115" opacity=".21"/>'+
 '<g transform="rotate(37 65 34)"><path d="M54 10V63L65 84 76 63V10Z" fill="url(#pencil)"/><path d="M54 62l11 22 11-22-6-4-5 4-5-4Z" fill="#ffd6a2"/>'+
 '<path d="M60 74L65 84 70 74Z" fill="#442835"/><path d="M54 12Q54 3 63 3H67Q76 3 76 12V19H54Z" fill="url(#eraser)"/><path d="M58 12q0-5 5-5" stroke="#ffd9c6" stroke-width="3.3"/>'+
 '<rect x="53" y="18" width="24" height="9" rx="2.4" fill="#78a8c0"/><path d="M55 20H73" stroke="#d5faff" stroke-width="3"/><path d="M58 31v21" stroke="#fff8b6" stroke-width="3"/></g>'}
 function puzzle(){const piece='M9 35Q9 29 15 29H28C22 14 29 8 38 8S54 14 48 29H61Q67 29 67 35V49C50 42 48 54 48 57S50 73 67 66V76Q67 82 61 82H15Q9 82 9 76V63C22 69 28 63 28 55S22 41 9 47Z';
 return shadow+'<defs>'+grad('puzzle','e3b4ff ba8bfb 8b57df','d')+grad('ball','fff0a1 ffbc4c f78a3c','d')+'</defs>'+
 '<g transform="translate(6 -3) rotate(-13 39 48)"><path d="'+piece+'" fill="#5c38a2" transform="translate(-1 6)"/><path d="'+piece+'" fill="url(#puzzle)"/>'+
 '<path d="M13 40V36Q13 33 16 33H29M31 18Q34 10 43 13M52 33H59" stroke="#f8e1ff" stroke-width="4"/><path d="M14 70V73Q14 78 19 78H55" stroke="#b186f6" stroke-width="3"/></g>'+
 '<g transform="translate(7 5) rotate(-13 39 48)"><path d="M88 51H79C63 33 51 49 55 60Q59 69 72 66L88 67V53Z" fill="#b35930"/><path d="M83 19Q90 19 90 26V67Q90 72 84 72H71V60C52 68 51 42 74 47V19Z" fill="url(#ball)"/><path d="M78 24V45M69 51Q62 50 61 55" stroke="#fff5c3" stroke-width="3.5"/></g>'}
 function card(){return shadow+'<g transform="rotate(-13 39 48)"><rect x="10" y="17" width="55" height="66" rx="11" fill="#2577a2"/><rect x="10" y="11" width="55" height="67" rx="11" fill="#66cbff"/><path d="M15 45V23Q15 16 24 16H55" stroke="#c1f3ff" stroke-width="4"/></g>'+
 '<g transform="rotate(10 56 48)"><rect x="29" y="17" width="55" height="68" rx="11" fill="#b56332"/><rect x="29" y="12" width="55" height="68" rx="11" fill="#ffbe58"/><rect x="33" y="15" width="47" height="60" rx="9" fill="#fff3cd"/>'+
 '<path d="M46 35Q46 27 57 27Q68 27 68 36Q68 42 61 45Q56 47 56 52" stroke="#df7931" stroke-width="8"/><circle cx="56" cy="64" r="4.8" fill="#df7931"/></g>'}
 function nums(){return shadow+'<g transform="rotate(-14 34 44)"><rect x="8" y="16" width="44" height="59" rx="10" fill="#056e78"/><rect x="8" y="11" width="44" height="59" rx="10" fill="#36c8b7"/><path d="M13 29V21Q13 16 19 16H39" stroke="#9affea" stroke-width="4"/><path d="M22 37l10-8v27" stroke="#fffcf0" stroke-width="8"/></g>'+
 '<g transform="rotate(12 63 55)"><rect x="40" y="30" width="46" height="58" rx="10" fill="#97485b"/><rect x="40" y="24" width="46" height="58" rx="10" fill="#ff806d"/><path d="M45 42V35Q45 29 52 29H71" stroke="#ffc3a0" stroke-width="4"/><path d="M54 48q0-9 9-9 9 0 9 8 0 5-6 9L55 67h18" stroke="#fff7de" stroke-width="7.5"/></g>'}
 const functions={mic,pencil,puzzle,card,nums};
 return k=>wrap('96 96',functions[k](),'object '+k)
})();

;
/* Illustrations originales de la maquette. La mascotte et les signes religieux
   restent ceux d’ALAQ, chargés par le registre de l’application. */
const oasis=(()=>{
 const {wrap,grad,star}=decor;let dessin=0;
 const stars=()=>'<g color="#ffe98b">'+star(37,103,7)+star(54,38,5,'b')+star(170,38,10,'c')+star(184,103,5,'b')+star(151,21,4)+'</g>';
 function well(){
 const leaves='<g id="palmes"><path d="M56 178Q18 181 14 146Q38 146 56 178" fill="#17ae91"/><path d="M55 170Q22 150 35 127Q54 139 55 170" fill="#59d3a4"/><path d="M61 176Q50 141 66 138Q73 151 61 176" fill="#8fe598"/><path d="M23 154L51 175 39 139" stroke="#027d6a" stroke-width="2.5"/></g>';
 const pillar='<g id="amt"><path d="M49 116V36Q49 24 57 24Q65 24 65 36V116Z" fill="url(#woodSt)"/><path d="M51 112V46M54 31L57 28" stroke="#ffc660" stroke-width="3"/><rect x="47" y="58" width="20" height="10" rx="3" fill="#8a3c19"/><rect x="47" y="55" width="20" height="9" rx="3" fill="#ffb632"/><path d="M50 58H56" stroke="#fff1a8" stroke-width="3"/></g>';
 const bricks=[0,1,2].map((j)=>{
  const yy=117+13*j;
  return '<path d="M43 '+yy+' C45 '+(yy+37)+' 173 '+(yy+37)+' 175 '+yy+'" stroke="#ab501c" stroke-width="3"/>'+
  '<path d="M45 '+(yy+4)+' C51 '+(yy+38)+' 167 '+(yy+38)+' 173 '+(yy+4)+'" stroke="#ffdc72" stroke-opacity=".68" stroke-width="2"/>'+
  (j%2?[[-54,16],[-20,26],[20,26],[54,16]]:[[-62,10],[-38,23],[0,28],[38,23],[62,10]]).map(([x,y])=>'<path d="M'+(109+x)+' '+(yy+y)+'v12" stroke="#a65221" stroke-width="3"/>').join('');
 }).join('');
 // Les deux plans d'eau masquent le corps du seau, puis sa bouche.
 const clips='<clipPath id="s10Puits"><path d="M25 0H193V118H159C159 139 59 139 59 118H25Z"/></clipPath>'+
   '<clipPath id="s10Rouleau"><rect x="90" y="15" width="38" height="24" rx="4"/></clipPath>';
 const spirales=range(6,0).map(k=>'<rect x="'+(90+k*6)+'" y="15" width="8" height="24" rx="4" fill="url(#corde)" stroke="#a35a19" stroke-width="1"/>').join('');
 const treuil='<rect x="38" y="18" width="144" height="17" rx="5" fill="url(#barre)"/><path d="M42 21H81M138 21H175" stroke="#fff29d" stroke-width="3"/>'+spirales+
   '<g clip-path="url(#s10Rouleau)"><path class="s10-spires" d="M94 -45v140M100 -45v140M106 -45v140M112 -45v140M118 -45v140M124 -45v140" stroke="#fff8b6" stroke-dasharray="6 16" stroke-width="3"/></g>'+
   '<g transform="translate(185 27) scale(.7 1)"><g class="s10-manivelle"><path d="M0 0V17" stroke="#984015" stroke-width="11"/><path d="M2 0V17" stroke="#ffb534" stroke-width="7"/>'+
   '<g transform="translate(0 17)"><g class="s10-poignee"><path d="M0 1H14" stroke="#ac561a" stroke-width="11"/><path d="M0 -1H14" stroke="#ffdc6b" stroke-width="9"/><path d="M3 -3H12" stroke="#fff7c0" stroke-width="3"/></g></g></g></g>'+
   '<circle cx="185" cy="27" r="6.3" fill="#ffce53" stroke="#ac4a1d" stroke-width="1.5"/><circle cx="185" cy="27" r="3" fill="#fff3a6"/>';
 const seau='<g class="s10-pendule"><g class="s10-corde"><rect x="105.9" y="27" width="6.2" height="20" fill="url(#s10Chanvre)"/></g>'+
   '<g class="s10-levee"><g class="seau"><g class="s10-bascule"><path d="M86 69Q109 26 132 69" stroke="#97411a" stroke-width="6"/><path d="M86 68Q109 25 132 68" stroke="#ffde78" stroke-width="4"/>'+
   '<rect x="104.5" y="42" width="9" height="8" rx="3" fill="#df7521"/><path d="M106 44h6" stroke="#fff3a1" stroke-width="3"/>'+
   '<path d="M85 68L90 94Q109 103 128 94L133 68Z" fill="url(#woodSt)" stroke="#8c3d18" stroke-width="2.5"/>'+
   '<path d="M96 75l2 20M111 76v21M124 75l-2 20" stroke="#b65a1e" stroke-width="1.8"/><path d="M89 89Q109 96 129 89" stroke="#ffdd70" stroke-width="5"/><path d="M101 80l.6 6" stroke="#fff4b8" stroke-width="3"/>'+
   '<ellipse cx="109" cy="68" rx="24" ry="7.5" fill="#702b18" stroke="#ffda70" stroke-width="4"/><path d="M91 68Q99 63 114 64" stroke="#ac561f" stroke-width="2.4"/>'+
   '<g class="s10-pleine"><ellipse cx="109" cy="68.5" rx="22.4" ry="6.9" fill="url(#s10Turquoise)"/><path d="M91 68Q98 62 114 65" stroke="#d7fffc" stroke-width="3"/><path d="M115 73Q123 70 122 78v2" stroke="#19d7dc" stroke-width="5"/><path d="M117 73Q122 71 122 77" stroke="#ccffff" stroke-width="2"/></g>'+
   '<path d="M85 68Q85 61 102 60.5" stroke="#fff2a1" stroke-width="2.5"/><circle cx="87" cy="71" r="3" fill="#fff0a0"/><circle cx="131" cy="71" r="3" fill="#ffcb56"/>'+
   '<g color="#fffef3"><path class="s10-reflet" d="M123 52Q124 63 134 64Q124 65 123 76Q122 65 112 64Q122 63 123 52" fill="currentColor"/></g>'+
   '</g></g></g></g>';
 // Les gouttes quittent le seau. La petite vague reste attachée au puits.
 const splash='<g fill="#4befff" stroke="#c6fff4" stroke-width="1.4"><path class="s10-jetG" d="M78 120Q60 90 74 96Q79 99 78 120"/><path class="s10-jetD" d="M136 120Q140 92 148 96Q154 103 136 120"/>'+
   '<circle class="s10-perleG" cx="83" cy="93" r="3.5"/><circle class="s10-perleD" cx="141" cy="86" r="3"/></g>';
 const gouttes='<g fill="#53f9ee" stroke="#c8ffff" stroke-width="1.4"><path class="s10-goutteG" d="M95 88q-9 12 0 12t0-12"/><path class="s10-goutteD" d="M118 86q-9 12 0 12t0-12"/></g>';
 const flot='<g class="s10-flot"><path d="M116 78Q133 78 135 118" stroke="#19c9d4" stroke-width="7"/><path d="M116 78Q133 78 135 118" stroke="#a6fffa" stroke-width="3"/></g>';
 return wrap('218 208','<defs>'+grad('woodSt','853515 f6992f fdc04e ac4e17','h')+grad('barre','ffdb79 d98024 874021')+grad('corde','f99a26 fff0a4 ffbd30 ce651c')+grad('gres','aa451f f59d29 ffc248 de7222 a94721','h')+grad('eauJ','0187a1 3fecc9 a6ffda')+
   grad('s10Turquoise','017e9f 06ced9 49faff')+grad('s10Chanvre','d3791a fffc98 efaa38','h')+clips+'</defs>'+
 '<ellipse cx="109" cy="182" rx="88" ry="14" fill="#022d2e" opacity=".39"/>'+leaves+'<use href="#palmes" transform="translate(218 0)scale(-1 1)"/>'+
 '<g transform="translate(0 36)scale(1 .8)"><path d="M43 120V157C43 195 175 195 175 157V120Z" fill="#8f3a18"/><path d="M43 114V153C43 190 175 190 175 153V114Z" fill="url(#gres)"/>'+bricks+'</g>'+
 '<g transform="translate(0 11)"><ellipse cx="109" cy="116" rx="72" ry="28" fill="#8d431e"/><path d="M37 106V117C37 151 181 151 181 117V106Z" fill="url(#gres)"/><ellipse cx="109" cy="106" rx="72" ry="27" fill="#ffce5b" stroke="#ffe597" stroke-width="3"/><ellipse cx="109" cy="106" rx="53" ry="17" fill="#81341a"/>'+
 '<ellipse cx="109" cy="110" rx="50" ry="13" fill="url(#eauJ)"/><path d="M75 100L58 88M54 111L39 113M72 119L62 127M110 124V133M144 119L156 127M163 110L179 113M146 98L158 88" stroke="#c6681b" stroke-width="2.5"/></g>'+
 '<ellipse cx="109" cy="121" rx="28" ry="7" stroke="#a5fffc" stroke-width="2.2" opacity=".75"/>'+
 '<g clip-path="url(#s10Puits)">'+flot+seau+gouttes+
 '<path d="M66 123Q89 118 109 121T152 121V136H66Z" fill="#62efd1"/><path d="M79 122Q92 119 108 121T142 122" stroke="#d8fffb" stroke-width="2" opacity=".8"/>'+
 '<ellipse class="s10-onde" cx="109" cy="121" rx="42" ry="10" stroke="#e0fffa" stroke-width="3"/>'+splash+'</g>'+
 '<g transform="translate(0 -20)scale(1 1.27)">'+pillar+'<use href="#amt" transform="translate(218 0)scale(-1 1)"/></g>'+treuil+
 '<g color="#ffe98b">'+star(33,98,6)+star(27,52,4)+star(151,11,7)+star(186,86,5)+'</g>'+
 '<path d="M69 157q8 6 19 6" stroke="#fff4af" stroke-width="3"/>','qbook sourceJ');
 }
 function diya(){
 return '<span class="starDiya">'+wrap('218 208',stars()+'<g color="#feffbf">'+star(31,71,4,'c')+star(174,151,7)+star(56,162,5,'b')+'</g><ellipse cx="109" cy="181" rx="48" ry="9" fill="#022d2e" opacity=".3"/>','haloJ')+'<span class="mascot">'+diyaHTML()+'</span></span>';
 }
 function coin(k){
  const film='<g transform="rotate(-7 48 48)"><rect x="12" y="29" width="71" height="52" rx="11" fill="#ad4533"/><rect x="12" y="24" width="71" height="52" rx="10" fill="url(#clapJ)"/><path d="M39 41Q39 38 43 40L61 50Q64 52 61 54L43 65Q39 67 39 64Z" fill="#fff5ce"/><rect x="12" y="25" width="71" height="12" rx="5" fill="#582c39" /><g transform="rotate(-11 13 27)"><rect x="12" y="14" width="72" height="14" rx="5" fill="#4a3e57"/><path d="M22 16l7 10M41 16l7 10M61 16l7 10" stroke="#fff5cc" stroke-width="7"/></g><path d="M17 42v14" stroke="#ffc89e" stroke-width="4"/></g>';
  const notes='<g transform="rotate(8 48 48)"><rect x="23" y="10" width="55" height="78" rx="10" fill="#62469e"/><rect x="18" y="6" width="57" height="78" rx="10" fill="#ac87ed"/><rect x="23" y="11" width="46" height="65" rx="6" fill="#fff0d3"/><path d="M33 31h22M33 42h25M33 53h18M33 64h21" stroke="#e1ae67" stroke-width="4"/><path d="M53 8V30L60 24 67 30V8Z" fill="#ff815b"/><path d="M14 24h11m-11 13h11m-11 13h11m-11 13h11" stroke="#59367e" stroke-width="6"/><path d="M14 23h10m-10 13h10m-10 13h10m-10 13h10" stroke="#eedfff" stroke-width="3"/></g>';
  const cards='<g transform="rotate(-16 34 47)"><rect x="8" y="17" width="47" height="65" rx="10" fill="#b15729"/><rect x="8" y="12" width="47" height="65" rx="10" fill="#ffab47"/><path d="M14 37V24Q14 18 21 18h16" stroke="#ffe89c" stroke-width="4"/></g><g transform="rotate(12 57 50)"><rect x="32" y="17" width="50" height="69" rx="10" fill="#126663"/><rect x="32" y="12" width="50" height="69" rx="10" fill="url(#mintJ)"/><path d="M38 31V23Q38 17 45 17H62" stroke="#cefbea" stroke-width="4"/><path d="M46 35H70M46 46H62M46 57H68" stroke="#efffe7" stroke-width="5"/></g>';
  const roll='<g transform="rotate(-9 48 48)"><path d="M18 19Q18 11 28 11H74Q82 12 82 22V31H36V75Q35 86 21 84Z" fill="#b35c16"/><path d="M17 23Q17 11 27 11H73Q65 12 65 24V74Q65 84 54 84H16Z" fill="#ffebba"/><path d="M9 65H57Q52 80 63 81Q62 87 18 86Q7 84 9 65" fill="#ec993b"/><path d="M28 27H55M27 38H47M27 49H55" stroke="#b86926" stroke-width="5"/><path d="M14 70H49M71 16H76" stroke="#ffdf77" stroke-width="4"/></g>';
  const shape={film,notes,cards,roll}[k];
  k+=++dessin;return wrap('96 96','<defs>'+grad('clapJ'+k,'ffad66 ff6750')+grad('mintJ'+k,'65ebc5 16aca8')+'</defs><ellipse cx="48" cy="88" rx="30" ry="5" fill="#1e1309" opacity=".16"/>'+shape.replaceAll('J)','J'+k+')'),'object');
 }
 return {well,diya,coin,stars}
})();

;
// Grammaire · le sablier « temps3 », variante A de couche.js (repère 200 × 236).
// Le tableau est symbolique. Aucune lettre ou citation miniature.
const zamaan11=(()=>{
 const duree=4800;
 let serie=0;
 const arc='M92 68C92 75 79 70 72 78C65 70 47 75 47 68';
 const coche='M59 106L68 115L88 94';
 const astre=(x,y,r,c)=>`<g transform="translate(${x} ${y}) scale(${r/10})"><path data-z="etoile" d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12" fill="${c}"/></g>`;
 function dessin(){
  const p='zam11-'+(++serie)+'-';
  const ton=(id,nuances,sens)=>decor.grad(p+id,nuances,sens);
  const defs=`<defs>
   ${ton('bois','ffed98 ffc553 e78328 b7511b')}
   ${ton('cadre','ffde72 ffb949 f39230','d')}
   ${ton('ardoise','164855 123f4a 092e3d','d')}
   ${ton('jade','a0ffe0 30dfba 11aa9c','d')}
   ${ton('peche','ffe1a0 ff995b f37543','d')}
   ${ton('bleu','a2e3ff 659ed3 4F8FC4 366997')}
   ${ton('verre','ffffff EDF7FA d3eeff b6daef','h')}
   ${ton('sable','fff58e ffce47 F0B93F e89324','d')}
   ${ton('bras','75b4e8 4F8FC4 397cb3','h')}
   <radialGradient id="${p}halo"><stop stop-color="#ffe799" stop-opacity=".67"/><stop offset="1" stop-color="#fed77c" stop-opacity="0"/></radialGradient>
   <radialGradient id="${p}or"><stop stop-color="#fffbcf"/><stop offset=".3" stop-color="#ffe780"/><stop offset="1" stop-color="#ffce34" stop-opacity="0"/></radialGradient>
   <radialGradient id="${p}ombre"><stop stop-color="#002627" stop-opacity=".78"/><stop offset="1" stop-color="#021b28" stop-opacity="0"/></radialGradient>
  </defs>`;
  const tableau=`<ellipse cx="110" cy="93" rx="109" ry="92" fill="url(#${p}halo)" opacity=".38"/>
   <ellipse cx="110" cy="178" rx="107" ry="14" fill="url(#${p}ombre)"/>
   <path d="M41 122L25 174M105 122L121 174" stroke="#8c421b" stroke-width="14"/>
   <path d="M40 124L24 173M104 124L120 173" stroke="url(#${p}bois)" stroke-width="10"/>
   <path d="M32 154H111" stroke="#aa561b" stroke-width="9"/><path d="M32 152H111" stroke="#eda43c" stroke-width="5"/>
   <rect x="7" y="24" width="132" height="117" rx="14" fill="#864121"/>
   <rect x="7" y="20" width="132" height="117" rx="14" fill="url(#${p}cadre)" stroke="#d67b26" stroke-width="2"/>
   <rect x="17" y="30" width="112" height="96" rx="6" fill="url(#${p}ardoise)" stroke="#a75220" stroke-width="3"/>
   <path d="M12 69V34Q12 24 22 24H95M105 24H112" stroke="#fff4af" stroke-width="3.6"/>
   <path d="M19 54V38Q19 32 25 32H115" stroke="#ffffff" stroke-width="3" opacity=".14"/>
   <rect x="4" y="128" width="138" height="14" rx="6" fill="#92461a"/><rect x="4" y="126" width="138" height="12" rx="5" fill="url(#${p}bois)"/>
   <path d="M11 128H128" stroke="#ffe985" stroke-width="3"/>
   <rect x="22" y="116" width="24" height="10" rx="3" fill="#9668a8"/><rect x="22" y="114" width="24" height="7" rx="3" fill="#d2a4f6"/>
   <path d="M26 116H38" stroke="#f8daff" stroke-width="2.5"/><path d="M50 123h10" stroke="#fff7d9" stroke-width="4"/>
   <g data-z="gauche"><rect x="29" y="46" width="36" height="17" rx="8" fill="#a84327"/><rect x="29" y="43" width="36" height="17" rx="8" fill="url(#${p}peche)"/>
    <path d="M36 48h14" stroke="#fff0b1" stroke-width="3.5"/></g>
   <g data-z="droite"><rect x="71" y="46" width="42" height="17" rx="8" fill="#007d78"/><rect x="71" y="43" width="42" height="17" rx="8" fill="url(#${p}jade)"/>
    <path d="M80 48h18" stroke="#d8ffeb" stroke-width="3.5"/></g>
   <path data-z="lien" d="${arc}" stroke="#fff9dd" stroke-width="4" pathLength="1" stroke-dasharray="1 1"/>
   <g data-z="valide">
    <circle cx="73" cy="104" r="20" fill="#057d73"/><circle cx="73" cy="102" r="20" fill="url(#${p}jade)" stroke="#bdffe9" stroke-width="2.5"/>
    <path d="M57 99Q59 91 65 90" stroke="#effff6" stroke-width="2.5"/>
   </g>
   <path data-z="coche" d="${coche}" stroke="#fff9e2" stroke-width="7.5" pathLength="1" stroke-dasharray="1 1"/>
   <g data-z="bravo" stroke="#ffe277" stroke-width="4"><path d="M43 101l-8-3M48 91l-6-6M99 90l5-6M102 102l8-2"/></g>`;
  const bras=nom=>`<g data-z="${nom}"><path stroke="#26567d" stroke-width="12.5"/><path stroke="#4F8FC4" stroke-width="10"/><path stroke="#96d8ff" stroke-width="2.2" opacity=".67" transform="translate(-1.6 -2.5)"/></g>`;
  const corps=`<g data-z="corps">
    <rect data-z="piedG" x="70" y="204" width="18" height="30" rx="9" fill="#4585BA"/>
    <rect data-z="piedD" x="112" y="204" width="18" height="30" rx="9" fill="#4585BA"/>
    <path d="M58 52H142C148 100 132 134 106 150V154C132 168 142 182 142 196H58C58 182 68 168 94 154V150C68 134 52 100 58 52Z" fill="url(#${p}verre)" stroke="#3D74A6" stroke-width="3.4"/>
    <path d="M77 132.6Q100 128.6 123 132.6C118 139 111.7 144.8 104.6 148.8V155H95.4V148.8C88.3 144.8 82 139 77 132.6Z" fill="url(#${p}sable)"/>
    <path d="M100 153V178" stroke="#F0B93F" stroke-width="3.6"/>
    <path data-z="grains" d="M100 154V177" stroke="#fffec8" stroke-dasharray="2 7" stroke-width="3"/>
    <path d="M67 193Q82 177 100 175Q118 177 133 193Z" fill="url(#${p}sable)"/>
    <path d="M82 134Q102 131 114 134M83 183L95 178" stroke="#fff794" stroke-width="3.5"/>
    <path d="M66 64Q63 92 74 114M65 187Q68 177 81 169" stroke="#fff" stroke-width="5.5" opacity=".85"/>
    <rect x="45" y="37" width="110" height="17" rx="8.5" fill="url(#${p}bleu)" stroke="#25547d" stroke-width="2.5"/>
    <path d="M56 42.5H92" stroke="#BFDCF2" stroke-width="3"/>
    <rect x="45" y="193" width="110" height="16" rx="8" fill="url(#${p}bleu)" stroke="#25547d" stroke-width="2.5"/>
    <path d="M57 198H82" stroke="#cbeeff" stroke-width="3"/>
    <g transform="translate(0 -30)">
      <g data-z="yeux">
        <ellipse cx="82" cy="120" rx="13" ry="16" fill="#fff"/><ellipse cx="118" cy="120" rx="13" ry="16" fill="#fff"/>
        <g data-z="regard"><ellipse cx="84" cy="122" rx="7.5" ry="10" fill="#1B2A3A"/><ellipse cx="120" cy="122" rx="7.5" ry="10" fill="#1B2A3A"/>
          <circle cx="81" cy="117" r="2.8" fill="#fff"/><circle cx="117" cy="117" r="2.8" fill="#fff"/></g>
      </g>
      <path data-z="sourire" d="M88 142 Q100 152 112 142" stroke="#E2622A" stroke-width="5.5"/>
      <g data-z="rire"><path d="M88 141 Q100 139 112 141 Q111 158 100 158 Q89 158 88 141Z" fill="#1B2A3A"/><ellipse cx="100" cy="154.6" rx="6" ry="3.2" fill="#E07A5F"/></g>
    </g>
    <g data-z="scintille"><circle cx="108" cy="181" r="17" fill="url(#${p}or)"/>${astre(108,181,8,'#fffef3')}</g>
  </g>`;
  const main=`<g data-z="main"><path d="M0 0L17 14" stroke="#174057" stroke-width="8"/><path d="M0 0L17 14" stroke="#fff8d8" stroke-width="6"/>
    <path d="M1 0L15 11" stroke="white" stroke-width="2.6"/>
    <ellipse cx="12" cy="11" rx="7.5" ry="7" fill="url(#${p}bleu)" stroke="#234e78" stroke-width="1.6"/>
    <path d="M7 10L11 7" stroke="#bce9ff" stroke-width="2.7"/></g>`;
  return decor.wrap('220 196',defs+tableau+bras('libre')+bras('ecrit')+corps+main+
    astre(159,19,9,'#fff6b8')+astre(190,36,5,'#fff9c1')+astre(22,161,7,'#fff2a1')+astre(200,158,5,'#fff4ad'),'scene10 zamaan11');
 }
 function image(svg){
  const z=Object.fromEntries([...svg.querySelectorAll('[data-z]')].map(e=>[e.dataset.z,e]));
  const etoiles=[...svg.querySelectorAll('[data-z=etoile]')];
  const pose=(e,v)=>e.setAttribute('transform',v);
  const voir=(e,k)=>e.setAttribute('opacity',k);
  const taille=(e,x,y,v,h=v)=>pose(e,`translate(${x} ${y}) scale(${v} ${h}) translate(${-x} ${-y})`);
  const tau=Math.PI*2;
  const trace=(e,d)=>{e.setAttribute('stroke-dashoffset',1-d);voir(e,Math.min(1,d*14))};
  const long=z.lien.getTotalLength(),trait=z.coche.getTotalLength();
  function bras(g,x,y,h,k,libre){
   // Le coude se replie quand la main s'approche de l'épaule.
   const dx=h-x,dy=k-y,l=Math.hypot(dx,dy)||1;
   const fleche=Math.sqrt(Math.max(0,39*39-l*l*.25));
   const u=libre?Math.min(214,(x+h)*.5+fleche*.63):(x+h)*.5+dy/l*fleche*.6;
   const v=libre?Math.max(y,k)+fleche*.76:(y+k)*.5-dx/l*fleche;
   const d=`M${x} ${y}Q${u} ${v} ${h} ${k}`;
   for(const p of g.children)p.setAttribute('d',d);
  }
  return phase=>{
   const t=phase%1,pi=Math.PI;
   const pas=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
   const fen=(a,b,c,d)=>pas(a,b)-pas(c,d);
   const sourire=fen(.627,.65,.885,.907),joie=fen(.62,.72,.83,.97);
   const depart=pas(.04,.14),lien=pas(.14,.37),approche=pas(.37,.47),coche=pas(.47,.63);
   const retour=pas(.63,.76),fin=pas(.91,1);
   const ecrire=fen(.04,.19,.57,.72),saut=fen(.63,.704,.718,.804);
   const angle=-1.3-3.6*ecrire+4*saut+1.6*Math.sin(tau*t);
   const y=180-234*.72-10*saut+3*fen(.592,.63,.635,.675)+2.4*fen(.76,.804,.81,.85)+1.4*Math.cos(2*tau*t);
   const x=161-100*.72-1.6*ecrire;
   pose(z.corps,`translate(${x} ${y}) scale(.72) rotate(${angle} 100 204)`);
   pose(z.piedG,`rotate(${15-angle+saut*18} 79 204)`);
   pose(z.piedD,`rotate(${-15-angle-saut*13} 121 204)`);
   // Les points d'attache suivent la rotation réelle du sablier.
   const a=angle*pi/180,cs=Math.cos(a),sn=Math.sin(a);
   const epaule=i=>[x+.72*(100+i*cs+124*sn),y+.72*(204+i*sn-124*cs)];
   const G=epaule(-40),D=epaule(40);
   const but=() => {
    if(t<.14)return {x:108-16*depart,y:99-31*depart-5*Math.sin(pi*depart)};
    if(t<.37)return z.lien.getPointAtLength(lien*long);
    if(t<.47)return {x:47+12*approche-9*Math.sin(pi*approche),y:68+38*approche};
    if(t<.63)return z.coche.getPointAtLength(coche*trait);
    return {x:88+17*retour+3*fin+3*Math.sin(pi*retour),y:94-24*retour+29*fin-11*Math.sin(pi*retour)};
   };
   const tip=but();
   pose(z.main,`translate(${tip.x} ${tip.y})`);
   bras(z.ecrit,...G,tip.x+12,tip.y+11,false);
   bras(z.libre,...D,202-5*joie+joie*7*Math.sin(tau*(t-.66)*8),146+4*Math.sin(tau*t)-90*joie,true);
   const cligne=1-.96*(fen(.043,.061,.064,.083)+fen(.605,.622,.627,.645)+fen(.91,.927,.93,.95));
   taille(z.yeux,100,120,1,cligne);
   pose(z.regard,`translate(${-6.1+4*joie} ${-1.2+(tip.y-84)*.09})`);
   voir(z.sourire,1-sourire);voir(z.rire,sourire);
   z.grains.setAttribute('stroke-dashoffset',-90*t);
   const finTrace=1-pas(.907,.997);
   trace(z.lien,lien*finTrace);trace(z.coche,coche*finTrace);
   taille(z.droite,92,52,1+.105*fen(.08,.14,.15,.22));
   taille(z.gauche,47,52,1+.105*fen(.30,.36,.38,.45));
   const valide=fen(.597,.68,.886,.955);
   taille(z.valide,73,102,.05+.95*valide+.16*fen(.64,.678,.68,.727));
   voir(z.valide,valide);
   voir(z.bravo,fen(.65,.695,.84,.9));
   taille(z.bravo,73,102,.8+.26*pas(.65,.735));
   etoiles.forEach((e,i)=>{const f=.3+.71*(.5+.5*Math.cos(tau*(t*3+i*.29-.48)));pose(e,'scale('+f+')');voir(e,.48+.5*f)});
  };
 }
 return {dessin,image,duree};
})();


;
/* Houda, silhouette ALAQ « guide3 B » du catalogue des compagnons.
   Les lettres isolées ب, ن et ج reprennent les glyphes de la grille du Puits.
   Le parent donne le temps, aussi pour le film et la pose sans mouvement. */
const houda11=(()=>{
  let index=0;
  const duree=5400, tour=2*Math.PI;
  const bulles=[
    // Lettre, centre au contact, phase de contact, taille et ligne de base Naskh.
    ['ب',37,50,.072,43,5,'dffffa 90ffe6 26d6bc 0b968f','#ddfff7','#064c54'],
    ['ن',183,52,.403,40,4,'ffffce ffe382 ffb63d ef7622','#fff8c0','#773016'],
    ['ج',30,141,.736,39,2,'fff2ee ffb6be ff8198 dc477b','#ffe6f4','#79203f']
  ];
  const etoiles=[[16,92,6],[73,22,5],[148,30,7],[181,124,5],[198,155,8],[56,179,4]];
  const eclat='<path d="M0-10C1-3 2-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"/>';
  function dessin(){
    const id='hdb11-'+(++index)+'-',u=k=>'url(#'+id+k+')';
    const grad=(k,cl)=>decor.grad(id+k,cl);
    const rond=(k,cl)=>'<radialGradient id="'+id+k+'" cx=".4" cy=".28" r=".75">'+cl.split(' ').map((c,i)=>'<stop offset="'+[0,.43,.85,1][i]+'" stop-color="#'+c+'"/>').join('')+'</radialGradient>';
    const paire=fn=>[-1,1].map(fn).join('');
    return decor.wrap('220 196',`<defs>
      ${grad('anneau','dac6ff b99bf1 a88cd9 8762d1')}
      ${grad('bord','a078e8 673ea2')}
      ${grad('socle','eadbfe b8a2e2 9574d1')}
      ${grad('ivoire','ffefcf fffdfa faf4e6 ffe4c8')}
      ${grad('talon','7053a8 9277d0 9a7ce0')}
      ${rond('main','e0cdff bb97f1 9a70e4 8054ba')}
      ${bulles.map((b,i)=>rond(i,b[6])).join('')}
      <radialGradient id="${id}soleil"><stop stop-color="#ffec70" stop-opacity=".45"/><stop offset="1" stop-color="#fff5a2" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}ombre"><stop stop-color="#002e2e" stop-opacity=".8"/><stop offset="1" stop-color="#002e2e" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="110" cy="93" rx="110" ry="101" fill="${u('soleil')}"/>
      <ellipse class="hd-sol" cx="110" cy="183" rx="77" ry="13" fill="${u('ombre')}"/>
      <g fill="#fff8b4">${etoiles.map(()=>'<g class="hd-sc">'+eclat+'</g>').join('')}</g>
      ${paire(()=>`<g class="hd-bras"><path stroke="#7452aa" stroke-width="13"/><path stroke="#ac8be6" stroke-width="10.8"/><path transform="translate(-1 -2)" stroke="#d4bdf7" stroke-width="2.5"/></g>`)}
      <g class="hd-corps">
        ${paire(s=>`<g transform="translate(${(21*s)} 70)"><rect class="hd-pied" x="-9" width="18" height="30" rx="9" fill="${u('talon')}"/></g>`)}
        <rect x="-4" y="-75" width="8" height="31" rx="3" fill="#7053a8"/>
        <path d="M-26 39H26L32 59H-32Z" fill="${u('bord')}"/>
        <circle cy="2" r="50" fill="#6f51af"/>
        <circle r="50" fill="${u('anneau')}"/>
        <path d="M-42.8-15.6A45.6 45.6 0 0 1-19.3-41.3" stroke="#f6eaff" stroke-width="4.4"/>
        <circle cx="-11.6" cy="-44" r="2" fill="#fff"/>
        <circle cy="-1" r="40.6" fill="#9977cb"/>
        <circle cy=".6" r="40" fill="${u('ivoire')}"/>
        <g transform="translate(0 -75)"><g class="hd-fleche" stroke="#fff9df" stroke-width="2.2">
          <path d="M0-24.7L9.3 0H-9.3Z" fill="#fb4e40"/><path d="M0 24.8L9.3 0H-9.3Z" fill="#3b4a73"/>
          <path d="M0-20.4V-3H-6.5Z" fill="#ff9978" stroke="none"/>
          <circle r="4.8" fill="#6f55a8"/><circle r="2" fill="#fff6e2" stroke="none"/>
        </g></g>
        <g class="hd-yeux">
        ${paire(s=>`<g transform="translate(${(s*18)} 0)">
          <ellipse rx="13.5" ry="16.8" cy=".4" fill="#eedbbb"/><ellipse rx="13" ry="16" fill="white"/>
          <g class="hd-iris"><ellipse rx="7.5" ry="10" fill="#1b2a3a"/><circle cx="-2.6" cy="-4.3" r="2.8" fill="#fff"/><circle cx="3" cy="4" r="1.3" fill="#9be5ed"/></g>
        </g>`)}</g>
        ${paire(s=>`<g transform="scale(${s} 1)"><path class="hd-sourcil" d="M10-20Q17-25 23-19" stroke="#795288" stroke-width="3.3"/>
          <ellipse cx="26" cy="15" rx="6.6" ry="3.75" fill="#ff9683"/></g>`)}
        <path class="hd-sourire" d="M-12 22Q0 32 12 22" stroke="#e2622a" stroke-width="5.5"/>
        <g class="hd-rire"><path d="M-12 21Q0 19 12 21Q11 38 0 38Q-11 38-12 21Z" fill="#1b2a3a"/><ellipse cy="34.4" rx="6" ry="3.2" fill="#eb7a64"/></g>
        <rect x="-46" y="58" width="92" height="14" rx="7" fill="${u('socle')}"/>
        <path d="M-39 61H9" stroke="#f3e5ff" stroke-width="2.5"/>
      </g>
      ${bulles.map(([lettre,x,y,t,f,base,c,bord,encre],i)=>`<g class="hd-bulle">
        <circle r="25" fill="${u(i)}" stroke="${bord}" stroke-width="2.5"/>
        <path d="M-18-11Q-14-19-6-20" stroke="#fff" stroke-width="4" opacity=".91"/>
        <circle cx="1" cy="-21" r="1.9" fill="white"/>
        <path d="M20 6Q18 14 12 17" stroke="${bord}" stroke-width="2" opacity=".72"/>
        <text lang="ar" direction="rtl" text-anchor="middle" x="0" y="${base}" fill="${encre}" style="font:500 ${(f)}px Naskh,'Noto Naskh Arabic',serif;letter-spacing:0">${lettre}</text>
      </g>`).join('')}
      ${paire(()=>`<g class="hd-main"><circle r="8.6" fill="${u('main')}" stroke="#794fb4" stroke-width="1.2"/><path d="M-5-3Q-4-5-2-5.3" stroke="#eddbff" stroke-width="2"/></g>`)}
      ${bulles.map((b,i)=>`<g class="hd-pop">
        <circle r="24" stroke="${b[7]}" stroke-width="2"/>
        ${Array.from({length:10},(_,j)=>`<g fill="${(j%3===0?'#fffbd0':b[7])}">${(j%3===0?eclat:j%2?'<circle r="3.4"/>':'<rect x="-2.2" y="-5" width="4.4" height="10" rx="2.2"/>')}</g>`).join('')}
      </g>`).join('')}`,'scene10 houda11');
  }
  const ver=(a,b,x)=>a+(b-a)*x;
  const doux=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const dec=(t,a)=>(t-a+1.5)%1-.5;
  const impulsion=(d,a,b,c,e)=>doux((d-a)/(b-a))*doux((e-d)/(e-c));
  const arr=x=>Math.round(x*100)/100;
  const xy=(x,y)=>'translate('+arr(x)+' '+arr(y)+')';
  const rot=a=>' rotate('+arr(a)+')';
  const attr=(el,cle,val)=>el.setAttribute(cle,val);
  const pose=(el,tr)=>attr(el,'transform',tr);
  const op=(el,v)=>attr(el,'opacity',arr(v));
  function image(svg){
    const un=cl=>svg.querySelector('.hd-'+cl),liste=cl=>Array.from(svg.querySelectorAll('.hd-'+cl));
    const sol=un('sol'),corps=un('corps'),fleche=un('fleche'),yeux=un('yeux'),rire=un('rire'),sourire=un('sourire');
    const mains=liste('main'),bras=liste('bras'),pieds=liste('pied'),iris=liste('iris'),sourcils=liste('sourcil');
    const cercles=liste('bulle'),particules=liste('pop'),sc=liste('sc');
    return function phase(t){
      // L'œil part avant le bras. Même centre pour l'aiguille, l'iris et la main.
      const k=.837;
      let px=0,py=0,bond=0,plie=0,joie=0,cligne=0,elan=0,attitude=0;
      const geste=[0,0],bout=[],cibles=[];
      bulles.forEach(([,x,y,q],i)=>{
        const d=dec(t,q),s=x<110?-1:1,main=Number(s>0);
        const X=x+2.7*Math.sin(tour*d),Y=y-4*Math.sin(2*tour*d);
        const lancer=impulsion(d,-.136,-.003,.009,.138);
        const cible=impulsion(d,-.252,-.095,.079,.236);
        const saute=impulsion(d,-.058,.01,.016,.115);
        const avant=impulsion(d,-.13,-.08,-.075,-.036);
        const apres=impulsion(d,.063,.112,.12,.171);
        bond+=saute;plie+=avant+apres*.58;
        elan+=s*lancer;attitude+=s*cible;
        joie+=impulsion(d,-.004,.022,.087,.134);
        if(i!==1)cligne+=impulsion(d,.029,.041,.043,.058);
        // Une seule cible à la fois. Le point de contact reste sur le bord
        // inférieur des deux bulles hautes et sur le haut de la bulle basse.
        const longueur=Math.hypot(X-110,Y-104);
        px+=(X-110)*cible/longueur;py+=(Y-104)*cible/longueur;
        cibles.push([X,Y,cible]);
        if(lancer>0){
          geste[main]=lancer;
          bout[main]=[X-13*s,Y+(i===2?-18:18)];
        }
        const taille=d<0?1+.045*avant:d<.034?1-doux(d/.034):doux((d-.128)/.084)+.115*impulsion(d,.17,.205,.211,.25);
        pose(cercles[i],xy(X,Y)+' scale('+arr(taille)+')');
        op(cercles[i],d<0?1:d<.04?doux(1-d/.022):doux((d-.128)/.07));
        const pop=particules[i],p=d/.122;
        if(p<0||p>1){op(pop,0);return}
        op(pop,1-doux((p-.25)/.75));pose(pop,xy(x,y));
        attr(pop.children[0],'r',arr(23+10*doux(p*2)));
        op(pop.children[0],1-doux(p*2.7));
        for(let j=0;j<10;j++){
          const a=tour*(j/10+.018+i*.009),dist=19+(12+j%4*3.4)*(1-(1-p)**3);
          const z=(.55+.45*Math.sin(Math.PI*p))*(j%3===0?.85:1);
          pose(pop.children[j+1],xy(dist*Math.cos(a),dist*Math.sin(a)+14*p*p)+rot(90+a*57.296+86*p)+' scale('+arr(z)+')');
        }
      });
      const cx=110+5*elan+1.5*attitude,cy=103-9*bond+4*plie+1.2*Math.sin(tour*t*3);
      const deg=6.2*elan+1.6*attitude,ang=deg*tour/360;
      pose(corps,xy(cx,cy)+rot(deg)+' scale('+k+')');
      attr(sol,'rx',arr(78-17*bond));op(sol,1-.28*bond);
      // Aiguille suspendue au pivot du dessin d'origine.
      const vise=cibles.reduce((a,[x,y,c])=>a+c*Math.atan2(x-cx-75*k*Math.sin(ang),cy-75*k*Math.cos(ang)-y)*360/tour,0);
      pose(fleche,rot(vise-deg));
      const d=Math.max(1,Math.hypot(px,py));
      pose(yeux,'scale(1 '+arr(1-.94*cligne)+')');
      op(rire,joie);op(sourire,1-joie);
      for(let j=0;j<2;j++){
        const s=j===0?-1:1,u=geste[j],but=bout[j]||[0,0];
        pose(pieds[j],rot(-s*(15+bond*14)+elan*13-4*plie));
        pose(iris[j],xy(4.5*px/d,4.7*py/d));
        pose(sourcils[j],xy(0,-2.2*joie-1.6*s*attitude));
        const epX=cx+k*(s*38*Math.cos(ang)+29*Math.sin(ang)),epY=cy+k*(s*38*Math.sin(ang)-29*Math.cos(ang));
        const x=ver(cx+s*(56+3*Math.sin(tour*t*3)),but[0],u);
        const y=ver(cy+(j===0?3:39)+3*Math.cos(tour*t*3),but[1],u);
        const haut=but[1]>114?0:u;
        const ex=ver(cx+s*84,cx+s*93,u);
        const ey=ver(cy+(j===0?12:16),cy+(but[1]>114?-9:18),u);
        const ligne='M'+arr(epX)+' '+arr(epY)+'C'+arr(ver(ex,epX+s*30,haut))+' '+arr(epY+4+36*haut)+' '+arr(ex)+' '+arr(ey)+' '+arr(x)+' '+arr(y);
        for(const trait of bras[j].children)attr(trait,'d',ligne);
        pose(mains[j],xy(x,y)+rot(15*s*u));
      }
      etoiles.forEach(([x,y,r],j)=>pose(sc[j],xy(x,y)+' scale('+arr((.73+.33*Math.sin(tour*(t*2+j*.32)))*r/10)+')'));
    };
  }
  return {dessin,image,duree};
})();


;
// Les scènes restent décoratives. Le bouton et la séance sont ceux de Jade.
const scenes11=(()=>{
  const {wrap,grad,star}=decor;
  const fond=()=>`<defs>
    ${grad('papier10','fffef5 fff1bd ffd98b')}
    ${grad('reflet10','fffff8 fff7d9 ffedc0','d')}
    ${grad('laiton10','fff2a1 ffbd40 df771d a74614')}
    ${grad('miel10','ffe68e ffa733 ce5818','d')}
    ${grad('turquoise10','77ffdc 1dd2b6 048d89')}
    ${grad('corail10','ffb995 ff786b dc454e','d')}
    ${grad('argent10','e1fffc 75dafa 4286ab')}
    <radialGradient id="lueur10"><stop stop-color="#fff5a2" stop-opacity=".7"/><stop offset="1" stop-color="#ffce4d" stop-opacity="0"/></radialGradient>
    <radialGradient id="ombre10"><stop stop-color="#002f33" stop-opacity=".84"/><stop offset="1" stop-color="#002c32" stop-opacity="0"/></radialGradient>
  </defs><ellipse cx="110" cy="181" rx="104" ry="15" fill="url(#ombre10)"/>
  <ellipse cx="113" cy="90" rx="107" ry="91" fill="url(#lueur10)" opacity=".37"/>`;
  function lueurs(coords){
    return '<g color="#fff4b1">'+coords.map(([x,y,r],j)=>'<g class="etincelle10">'+star(x,y,r,['','b','c'][j%3])+'</g>').join('')+'</g>';
  }
  function cours(){
    // Diya est le personnage articulé de l’application, avec ses propres identifiants de dégradés.
    const d=window.diyaHTML(),corps=d.slice(d.indexOf('<defs>'),d.indexOf('</svg>'));
    const demi=`<path d="M110 128 Q83 112 32 111 L20 157 Q18 165 26 167 L93 181 Q110 193 110 181Z" fill="#00393f" stroke="#002e35" stroke-width="4"/>
      <path d="M110 127 Q79 110 32 109 L21 155 Q20 162 25 163 L93 178 L110 181Z" fill="url(#turquoise10)" stroke="#ffbb3c" stroke-width="4"/>
      <path d="M110 124 Q86 108 38 107 L27 149 L28 156 L105 174 L110 177" fill="#de8430"/>
      <path d="M110 121 Q85 108 37 108 L27 150 Q75 154 110 172" fill="#fff1ba"/>
      <path d="M110 118 C93 100 59 99 39 98 L28 147 Q79 149 110 169Z" fill="url(#reflet10)" stroke="#ffc65d" stroke-width="2.4"/>
      <path d="M110 119 Q103 112 95 109 L98 163 L110 169" fill="#d8842f" opacity=".15"/>
      <path d="M51 112 Q76 113 96 122M48 123 Q74 124 96 133M45 134 Q73 135 94 144" stroke="#e9aa4c" stroke-width="3.3"/>`;
    return wrap('220 196',fond()+`
      <g class="lectrice10"><g transform="translate(39 3) scale(.71)">
      ${corps}
      </g></g>
      <g class="livre10">
        <path d="M96 167H124V180Q110 195 96 180" fill="#004849"/>
        ${demi}<g transform="translate(220 0) scale(-1 1)">${demi}</g>
        <path d="M110 119V170" stroke="#e7a038" stroke-width="2.4"/>
        <path d="M159 149 L169 147L173 171L167 167L162 174Z" fill="#03ac9f" stroke="#046d6c" stroke-width="1.2"/>
        <g class="feuillet10"><path fill="url(#papier10)" stroke="#eab353" stroke-width="2.1"/><path stroke="#e7ab51" stroke-width="2.8"/></g>
        <g fill="url(#laiton10)"><rect x="22" y="115" width="18" height="23" rx="9" transform="rotate(13 31 126)"/><rect x="180" y="115" width="18" height="23" rx="9" transform="rotate(-13 189 126)"/></g>
      </g>`+lueurs([[29,77,8],[54,41,4],[178,51,10],[198,82,4],[17,109,3]]),'scene10 cours10')
  }
  const grammaire=zamaan11.dessin,lettres=houda11.dessin;
  const unit=t=>Math.max(0,Math.min(t,1));
  const lisse=t=>unit(t)**2*(3-2*unit(t));
  const phase=(t,a,b)=>lisse((t-a)/(b-a));
  function tourne(svg){
    const groupe=svg.querySelector('.feuillet10'),[papier,lignes]=groupe.children;
    const lectrice=svg.querySelector('.lectrice10'),pupilles=svg.querySelectorAll('.dy-pupille');
    return t=>{
      const debut=t<.49 ? .17 : .61, x=phase(t,debut,debut+.25);
      const volume=Math.sin(Math.PI*x),ouverture=Math.cos(Math.PI*x);
      const courbe=y=>{
        const X=110+(71+y*10)*ouverture, Y=98+49*y-24*volume;
        return [X,Y,110+ouverture*26-14*volume,96+51*y-22*volume];
      };
      const [a,b,c,d]=courbe(0),[e,f,g,h]=courbe(1);
      papier.setAttribute('d',`M110 119Q${c} ${d} ${a} ${b}L${e} ${f}Q${g} ${h} 110 169Z`);
      lignes.setAttribute('d',[.25,.48,.71].map(y=>{
        const [u,v,w,j]=courbe(y);
        return `M${110+(w-110)*.53} ${118+51*y+(j-118-51*y)*.4}Q${w} ${j} ${w*.28+u*.72} ${v}`
      }).join(' '));
      groupe.style.opacity=Math.min(1,volume*12);
      const regarde=phase(t,debut-.135,debut+.025)-phase(t,debut+.055,debut+.25);
      lectrice.setAttribute('transform',`translate(0 ${2*Math.cos(t*4*Math.PI)-4*volume})rotate(${6*regarde-3} 110 115)`);
      for(const oeil of pupilles)oeil.setAttribute('transform',`translate(${5-10*regarde} ${3-volume*4})`);
    };
  }
  function animer(svg){
    if(!svg)return;
    const scene=svg.classList.contains('cours10')?{image:tourne,duree:6800}:svg.classList.contains('zamaan11')?zamaan11:houda11;
    const image=scene.image(svg),repos=scene===zamaan11 ? .86 : 0,duree=scene.duree;
    const reduire=matchMedia('(prefers-reduced-motion: reduce)');
    let visible=true,debut=0,raf=0,dernier=-100;
    function jouer(t){
      if(!svg.isConnected)return;
      if(!debut)debut=t;
      if(t-dernier>=1000/60-1){image(((t-debut)%duree)/duree);dernier=t}
      raf=requestAnimationFrame(jouer)
    }
    function regler(){
      cancelAnimationFrame(raf);
      if(reduire.matches){image(repos);return}
      if(visible&&!document.hidden)raf=requestAnimationFrame(jouer);
    }
    const observer=new IntersectionObserver(([entree])=>{visible=entree.isIntersecting;regler()});
    observer.observe(svg);reduire.addEventListener('change',regler);document.addEventListener('visibilitychange',regler);
    image(repos);regler();
    const precedent=release;
    release=()=>{observer.disconnect();cancelAnimationFrame(raf);reduire.removeEventListener('change',regler);document.removeEventListener('visibilitychange',regler);precedent()};
  }
  return {cours,lettres,grammaire,animer};
})();


function cloche(){
 return decor.wrap('48 48','<defs><linearGradient id="timbre" x1="0" x2="1" y1=".1" y2=".6"><stop stop-color="#fff5aa"/><stop offset=".48" stop-color="#ffbf3c"/><stop offset="1" stop-color="#ee7e15"/></linearGradient></defs><g transform="rotate(13 24 24)"><circle cx="24" cy="8" r="4.3" stroke="#f59e29" stroke-width="3"/><circle cx="24" cy="37" r="6" fill="#e38724"/><circle cx="24" cy="35" r="5.6" fill="#ffda72"/><path d="M7 34C7 31 12 30 12 23C12 3 36 3 36 23C36 30 41 31 41 34Q41 38 36 38H12Q7 38 7 34" fill="#ab5117"/><path d="M7 32Q12 28 12 22C12 3 36 3 36 22Q36 28 41 32Q41 35 38 35H10Q7 35 7 32" fill="url(#timbre)"/><path d="M17 22Q17 15 23 14M10 32H37" stroke="#fff1a1" stroke-width="3"/><path d="M6 17Q6 11 11 8M38 8Q42 11 42 17" stroke="#ffd679" stroke-width="2.7"/></g>','cloche')
}

window.jadeDecor=decor;
window.jadeIllustration=atelierIcons;
window.jadeDessin={cloche,oasis,scenes:scenes11};
window.jadeRepos=()=>{release();release=()=>{};};
})();