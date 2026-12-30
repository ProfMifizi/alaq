/* trace-lettres.js — le moteur de tracé canvas.
   Porte : LT (102 tracés pointés par Myriam, 28 lettres et ة, calqués sur Noto Naskh Arabic 190 px)
   et setupTrace(L, u, posN), qui les dessine dans <canvas id="trace">, plus les crochets
   window._traceDemo · _traceClear · _traceFin · _traceState.
   ⚠️ Script classique : donnees.js lit LT de façon synchrone à son chargement (U.strokes /
   U.strokesPos) ; un module, différé, lèverait ReferenceError. ⛔ Ni import/export, ni defer.
   `const LT` : liaison lexicale globale partagée entre scripts classiques, pas window.LT.
   AU CHARGEMENT : ne lit aucun autre fichier.
   À L'APPEL seulement (setupTrace, lancé par renderStep) : UNITS, formGlyph (donnees.js) ·
   okBeep, sayLetterSound, sayLetterName (son.js) · objectifAtteint (src/ecrans, module) ·
   curU, objectifFilet (index.html). Liste gardée par le banc.
   Gardes : outils/verifier-trace-lettres.mjs · previews/_verif_trace_lettres.html. */

/* LT — clé « lettre-position » (0 isolée, 1 début, 2 milieu, 3 fin), repère y=300-y,
   base 215, découpée selon les levés de Myriam. s = traits (listes d'ancres), d = points
   diacritiques. Le ه isolé se trace et se masque avec la forme ronde ﻩ (voir setupTrace).
   (journal : trace-lettres.js · Style A et levés de Myriam) */
const LT={"م-0":{"s":[[[126,176],[139,161],[154,155],[165,167],[174,178],[181,191],[175,198],[157,198],[142,200],[126,202],[120,212],[127,267]]],"d":[]},"م-1":{"s":[[[152,197],[186,207],[196,204],[198,193],[195,178],[189,164],[179,157],[169,163],[159,175],[152,187],[140,204],[126,207],[89,208]]],"d":[]},"م-2":{"s":[[[224,207],[186,208],[176,203],[165,184],[159,163],[153,155],[143,161],[135,170],[129,177],[124,190],[131,198],[142,204],[164,208],[135,204],[125,204],[113,207],[69,207]]],"d":[]},"م-3":{"s":[[[216,208],[174,208],[164,200],[154,172],[146,158],[134,162],[118,177],[114,196],[129,203],[146,206],[158,208],[136,208],[121,199],[116,185],[121,172],[114,171],[102,181],[94,191],[95,207],[96,227],[102,266]]],"d":[]},"ل-0":{"s":[[[175,93],[191,211],[192,223],[186,233],[176,244],[159,253],[141,258],[124,255],[115,245],[111,229],[113,207]]],"d":[]},"ل-1":{"s":[[[167,95],[174,193],[170,203],[162,208],[109,208]]],"d":[]},"ل-2":{"s":[[[208,207],[164,207],[148,202],[144,97],[145,201],[138,207],[124,209],[87,208]]],"d":[]},"ل-3":{"s":[[[221,207],[180,208],[170,205],[164,195],[154,99],[168,214],[168,225],[160,240],[148,248],[131,255],[111,257],[96,248],[88,232],[88,217],[90,207]]],"d":[]},"ن-0":{"s":[[[182,180],[191,214],[192,222],[190,231],[182,241],[161,253],[142,258],[127,254],[115,243],[111,231],[114,208]]],"d":[[146,157]]},"ن-1":{"s":[[[174,152],[182,188],[178,198],[166,205],[151,208],[104,208]]],"d":[[169,118]]},"ن-2":{"s":[[[212,208],[162,207],[145,196],[156,174],[139,204],[125,207],[79,207]]],"d":[[148,140]]},"ن-3":{"s":[[[220,208],[166,206],[161,181],[168,215],[169,227],[159,241],[144,251],[122,257],[99,252],[89,239],[88,224],[91,208]]],"d":[[122,157]]},"ي-0":{"s":[[[199,166],[192,158],[182,157],[172,166],[160,179],[154,193],[155,206],[171,215],[194,217],[199,225],[189,239],[166,251],[148,257],[130,256],[115,245],[108,227],[110,209]]],"d":[[159,283],[131,285]]},"ي-1":{"s":[[[181,152],[189,186],[184,198],[171,205],[151,207],[101,207]]],"d":[[185,238],[155,239]]},"ي-2":{"s":[[[219,207],[177,207],[161,202],[151,197],[162,177],[143,205],[131,206],[111,207],[72,208]]],"d":[[164,239],[134,240]]},"ي-3":{"s":[[[229,207],[171,208],[152,206],[166,220],[178,226],[182,234],[174,242],[155,250],[133,256],[106,257],[88,250],[79,233],[78,219],[80,208]]],"d":[[132,283],[102,286]]},"أ-0":{"s":[[[151,91],[151,212]],[[158,50],[151,44],[144,48],[139,56],[144,64],[159,65],[137,74]]],"d":[]},"أ-3":{"s":[[[189,207],[142,208],[134,203],[127,194],[124,97]],[[131,50],[126,43],[116,48],[113,58],[122,65],[134,65],[111,74]]],"d":[]},"و-0":{"s":[[[179,198],[163,206],[148,207],[135,201],[132,187],[136,172],[146,160],[157,157],[168,165],[176,178],[181,191],[181,207],[177,221],[168,233],[152,244],[137,246],[116,240]]],"d":[]},"و-3":{"s":[[[209,206],[134,207],[114,201],[107,188],[114,168],[125,158],[136,157],[146,164],[155,184],[157,206],[152,222],[138,240],[120,248],[92,240]]],"d":[]},"ب-0":{"s":[[[200,145],[207,169],[209,181],[207,190],[194,199],[171,205],[149,208],[125,208],[105,200],[95,189],[94,172],[95,163]]],"d":[[148,240]]},"ب-1":{"s":[[[173,151],[178,171],[181,186],[180,196],[168,204],[152,208],[105,208]]],"d":[[170,242]]},"ب-2":{"s":[[[211,207],[169,207],[155,204],[145,196],[155,175],[138,202],[125,208],[80,207]]],"d":[[149,242]]},"ب-3":{"s":[[[242,207],[196,207],[182,201],[173,193],[185,176],[164,199],[143,206],[118,208],[93,208],[76,200],[66,187],[68,164]]],"d":[[126,241]]},"ر-0":{"s":[[[156,157],[165,180],[173,200],[173,211],[168,222],[160,235],[148,244],[133,246],[111,241]]],"d":[]},"ر-3":{"s":[[[202,208],[158,207],[148,201],[139,178]],[[132,157],[146,188],[149,205],[145,218],[138,231],[126,242],[111,247],[88,241]]],"d":[]},"ع-0":{"s":[[[161,142],[145,136],[131,134],[116,145],[112,158],[118,174],[133,184],[148,184],[178,167],[136,192],[125,202],[119,215],[119,239],[137,257],[157,262],[181,261],[209,251]]],"d":[]},"ع-1":{"s":[[[189,160],[172,152],[160,150],[148,157],[142,167],[142,183],[152,197],[168,205],[193,201],[210,193],[155,208],[132,208],[84,208]]],"d":[]},"ع-2":{"s":[[[224,208],[168,208],[154,201],[138,185],[125,168],[122,158],[135,154],[154,151],[170,161],[172,174],[164,187],[144,200],[128,206],[108,208],[68,208]]],"d":[]},"ع-3":{"s":[[[210,207],[158,207],[144,205],[131,197],[112,175],[104,164],[109,155],[124,152],[142,152],[152,163],[153,175],[146,186],[121,205],[111,214],[105,228],[109,247],[121,259],[139,263],[159,260],[181,251]]],"d":[]},"س-0":{"s":[[[222,158],[229,180],[232,198],[226,207],[209,208],[188,197],[196,171],[183,206],[166,208],[150,209],[142,180],[151,217],[151,228],[138,243],[120,254],[99,258],[79,249],[70,231],[71,218],[74,207]]],"d":[]},"س-1":{"s":[[[209,157],[218,189],[217,200],[211,208],[191,205],[174,197],[182,170],[168,206],[151,208],[136,206],[126,201],[138,183],[119,207],[105,209],[68,208]]],"d":[]},"س-2":{"s":[[[249,207],[205,207],[191,203],[182,196],[193,168],[175,205],[160,207],[147,202],[158,170],[142,209],[125,208],[108,205],[101,200],[115,183],[94,208],[45,207]]],"d":[]},"س-3":{"s":[[[262,207],[215,207],[196,196],[200,181],[206,168],[189,206],[172,207],[161,199],[172,170],[156,207],[139,209],[125,206],[118,181],[127,221],[125,232],[111,246],[92,256],[69,257],[52,246],[46,229],[49,208]]],"d":[]},"د-0":{"s":[[[156,145],[174,181],[176,195],[168,205],[149,208],[128,208],[119,199]]],"d":[]},"د-3":{"s":[[[211,209],[169,208],[153,200],[142,180]],[[132,147],[137,168],[147,192],[154,200],[135,204],[116,208],[98,207],[91,198]]],"d":[]},"ك-0":{"s":[[[179,93],[178,132],[184,161],[187,186],[188,199],[181,205],[151,209],[119,207],[103,203]],[[150,145],[141,143],[134,152],[137,160],[151,162],[143,172],[129,176]]],"d":[]},"ك-1":{"s":[[[204,97],[138,127],[134,139],[146,145],[166,155],[181,169],[191,186],[186,195],[174,202],[151,208],[94,209]]],"d":[]},"ك-2":{"s":[[[229,208],[179,208],[162,197]],[[183,96],[107,133],[114,144],[135,153],[155,168],[163,186],[156,196],[142,204],[124,208],[65,207]]],"d":[]},"ك-3":{"s":[[[235,207],[189,207],[175,200],[174,167],[171,95],[172,200],[160,203],[137,208],[99,207],[78,200],[74,186],[76,174]],[[134,145],[124,143],[118,149],[117,157],[127,160],[134,162],[131,168],[122,173],[115,175]]],"d":[]},"ح-0":{"s":[[[107,159],[125,150],[146,154],[169,162],[197,162],[169,162],[149,175],[131,187],[116,204],[112,224],[114,239],[123,252],[139,259],[161,263],[184,259],[204,252]]],"d":[]},"ح-1":{"s":[[[128,169],[143,158],[159,161],[171,169],[185,179],[199,184],[219,182],[201,185],[178,194],[161,200],[148,205],[125,207],[100,207],[73,208]]],"d":[]},"ح-2":{"s":[[[251,207],[200,207],[182,204],[168,190]],[[100,165],[114,158],[128,159],[142,168],[162,179],[189,184],[165,185],[148,193],[122,204],[106,207],[45,207]]],"d":[]},"ح-3":{"s":[[[229,207],[171,208],[158,201],[146,181]],[[78,162],[91,155],[105,154],[119,161],[136,167],[151,171],[169,171],[141,174],[129,180],[114,186],[102,194],[93,206],[86,220],[86,235],[92,247],[101,257],[116,261],[135,261],[152,257],[168,251]]],"d":[]},"ط-0":{"s":[[[121,198],[138,178],[158,161],[176,155],[194,158],[206,174],[209,185],[189,200],[159,208],[123,208],[89,196]],[[123,98],[124,125],[126,150],[131,179]]],"d":[]},"ط-1":{"s":[[[130,199],[149,176],[168,160],[186,152],[201,155],[215,170],[218,181],[207,192],[181,201],[151,207],[70,207]],[[133,98],[133,126],[136,151],[140,178]]],"d":[]},"ط-2":{"s":[[[244,207],[201,207],[185,200]],[[109,200],[126,178],[140,165],[156,156],[172,152],[184,159],[194,170],[197,181],[185,192],[167,199],[145,205],[118,207],[49,207]],[[115,97],[110,115],[114,144],[119,178]]],"d":[]},"ط-3":{"s":[[[239,207],[190,207],[178,199]],[[97,197],[108,183],[119,172],[135,162],[149,155],[163,156],[177,167],[184,179],[182,190],[165,199],[146,206],[115,207],[91,206],[66,197]],[[101,99],[99,122],[103,150],[107,177]]],"d":[]},"ق-0":{"s":[[[188,199],[171,207],[153,205],[145,194],[145,178],[154,163],[168,157],[182,168],[194,185],[197,207],[196,225],[186,238],[169,249],[149,256],[129,257],[114,249],[106,236],[105,219],[108,208]]],"d":[[179,128],[150,131]]},"ق-1":{"s":[[[188,171],[172,177],[157,178],[148,170],[146,156],[153,141],[166,135],[181,139],[188,153],[194,166],[195,182],[195,193],[181,201],[162,206],[144,208],[92,208]]],"d":[[179,103],[150,106]]},"ق-2":{"s":[[[221,207],[185,208],[162,207],[141,201],[126,191],[123,178],[128,165],[139,157],[151,150],[161,157],[167,171],[168,182],[161,194],[136,205],[111,207],[72,207]]],"d":[[161,121],[132,124]]},"ق-3":{"s":[[[226,207],[174,207],[150,207],[131,202],[122,194],[121,181],[125,170],[132,161],[144,155],[154,160],[163,174],[170,187],[174,200],[175,217],[171,228],[158,243],[138,252],[121,257],[102,257],[90,247],[83,231],[82,217],[85,207]]],"d":[[156,125],[128,128]]},"ت-0":{"s":[[[201,145],[209,178],[208,188],[198,197],[169,205],[147,208],[116,206],[100,196],[94,182],[95,163]]],"d":[[159,140],[131,143]]},"ت-1":{"s":[[[179,150],[187,180],[188,193],[180,202],[162,206],[138,207],[98,207]]],"d":[[188,119],[158,122]]},"ت-2":{"s":[[[219,207],[174,207],[160,202],[151,195],[162,175],[144,204],[120,207],[72,207]]],"d":[[162,142],[134,145]]},"ت-3":{"s":[[[242,208],[194,208],[174,194],[184,177],[158,201],[118,207],[87,206],[70,195],[66,177],[67,165]]],"d":[[133,140],[104,143]]},"ص-0":{"s":[[[153,197],[168,180],[186,162],[204,155],[217,154],[229,162],[238,175],[239,185],[228,196],[209,205],[185,208],[155,207],[144,204],[135,182],[137,199],[143,215],[144,228],[136,238],[122,249],[105,255],[88,258],[74,252],[64,238],[62,225],[65,208]]],"d":[]},"ص-1":{"s":[[[140,196],[155,179],[171,166],[184,157],[196,153],[208,158],[222,169],[228,180],[224,190],[207,200],[184,207],[159,208],[135,206],[122,198],[122,186],[128,179],[113,200],[105,207],[57,207]]],"d":[]},"ص-2":{"s":[[[259,207],[214,207],[197,199]],[[118,196],[131,180],[146,166],[161,157],[180,156],[195,164],[203,174],[203,185],[195,194],[181,202],[162,207],[142,207],[119,206],[95,196],[105,180],[86,205],[73,207],[34,207]]],"d":[]},"ص-3":{"s":[[[271,207],[222,207],[209,200]],[[131,196],[146,177],[161,165],[175,156],[188,153],[199,159],[211,170],[215,181],[211,190],[198,199],[184,206],[163,207],[139,207],[117,203],[112,182],[118,215],[119,229],[105,245],[80,256],[59,257],[43,246],[38,227],[41,208]]],"d":[]},"غ-0":{"s":[[[161,142],[145,136],[131,134],[116,145],[112,158],[118,174],[133,184],[148,184],[178,167],[136,192],[125,202],[119,215],[119,239],[137,257],[157,262],[181,261],[209,251]]],"d":[[136,99]]},"غ-1":{"s":[[[189,160],[172,152],[160,150],[148,157],[142,167],[142,183],[152,197],[168,205],[193,201],[210,193],[155,208],[132,208],[84,208]]],"d":[[162,118]]},"غ-2":{"s":[[[224,208],[168,208],[154,201],[138,185],[125,168],[122,158],[135,154],[154,151],[170,161],[172,174],[164,187],[144,200],[128,206],[108,208],[68,208]]],"d":[[147,120]]},"غ-3":{"s":[[[210,207],[158,207],[144,205],[131,197],[112,175],[104,164],[109,155],[124,152],[142,152],[152,163],[153,175],[146,186],[121,205],[111,214],[105,228],[109,247],[121,259],[139,263],[159,260],[181,251]]],"d":[[128,118]]},"ه-0":{"s":[[[142,143],[161,160],[172,176],[174,190],[167,200],[153,208],[135,206],[127,192],[129,177],[139,164],[148,155]]],"d":[]},"ه-1":{"s":[[[159,140],[174,149],[187,158],[196,170],[201,183],[204,197],[201,208],[189,210],[175,206],[158,199],[142,189],[135,178],[138,165],[144,155],[156,150],[169,159],[173,178],[165,193],[145,205],[122,208],[84,209]]],"d":[]},"ه-2":{"s":[[[221,205],[138,205],[163,215],[176,226],[175,241],[162,247],[149,247],[135,233],[126,212],[129,188],[138,167],[149,150],[159,143],[164,162],[166,180],[162,192],[148,201],[131,207],[71,207]]],"d":[]},"ه-3":{"s":[[[205,207],[162,207],[150,201],[146,185],[143,143],[142,154],[123,161],[109,172],[102,187],[115,195],[131,200],[142,194]]],"d":[]},"ة-0":{"s":[[[146,143],[169,165],[175,183],[166,204],[148,209],[131,202],[128,183],[144,157]]],"d":[[161,113],[132,116]]},"ة-3":{"s":[[[209,207],[159,207],[149,196],[146,141],[142,152],[119,162],[105,175],[102,189],[118,199],[137,199]]],"d":[[143,113],[113,116]]},"ض-0":{"s":[[[153,197],[168,180],[186,162],[204,155],[217,154],[229,162],[238,175],[239,185],[228,196],[209,205],[185,208],[155,207],[144,204],[135,182],[137,199],[143,215],[144,228],[136,238],[122,249],[105,255],[88,258],[74,252],[64,238],[62,225],[65,208]]],"d":[[184,117]]},"ض-1":{"s":[[[140,196],[155,179],[171,166],[184,157],[196,153],[208,158],[222,169],[228,180],[224,190],[207,200],[184,207],[159,208],[135,206],[122,198],[122,186],[128,179],[113,200],[105,207],[57,207]]],"d":[[169,116]]},"ض-2":{"s":[[[259,207],[214,207],[197,199]],[[118,196],[131,180],[146,166],[161,157],[180,156],[195,164],[203,174],[203,185],[195,194],[181,202],[162,207],[142,207],[119,206],[95,196],[105,180],[86,205],[73,207],[34,207]]],"d":[[147,117]]},"ض-3":{"s":[[[271,207],[222,207],[209,200]],[[131,196],[146,177],[161,165],[175,156],[188,153],[199,159],[211,170],[215,181],[211,190],[198,199],[184,206],[163,207],[139,207],[117,203],[112,182],[118,215],[119,229],[105,245],[80,256],[59,257],[43,246],[38,227],[41,208]]],"d":[[161,117]]},"ث-0":{"s":[[[201,145],[209,178],[208,188],[198,197],[169,205],[147,208],[116,206],[100,196],[94,182],[95,163]]],"d":[[160,142],[146,127],[132,145]]},"ث-1":{"s":[[[179,150],[187,180],[188,193],[180,202],[162,206],[138,207],[98,207]]],"d":[[189,121],[174,106],[161,123]]},"ث-2":{"s":[[[219,207],[174,207],[160,202],[151,195],[162,175],[144,204],[120,207],[72,207]]],"d":[[163,144],[149,129],[136,146]]},"ث-3":{"s":[[[242,208],[194,208],[174,194],[184,177],[158,201],[118,207],[87,206],[70,195],[66,177],[67,165]]],"d":[[134,141],[120,127],[106,145]]},"ج-0":{"s":[[[107,159],[125,150],[146,154],[169,162],[197,162],[169,162],[149,175],[131,187],[116,204],[112,224],[114,239],[123,252],[139,259],[161,263],[184,259],[204,252]]],"d":[[160,215]]},"ج-1":{"s":[[[128,169],[143,158],[159,161],[171,169],[185,179],[199,184],[219,182],[201,185],[178,194],[161,200],[148,205],[125,207],[100,207],[73,208]]],"d":[[176,237]]},"ج-2":{"s":[[[251,207],[200,207],[182,204],[168,190]],[[100,165],[114,158],[128,159],[142,168],[162,179],[189,184],[165,185],[148,193],[122,204],[106,207],[45,207]]],"d":[[149,237]]},"ج-3":{"s":[[[229,207],[171,208],[158,201],[146,181]],[[78,162],[91,155],[105,154],[119,161],[136,167],[151,171],[169,171],[141,174],[129,180],[114,186],[102,194],[93,206],[86,220],[86,235],[92,247],[101,257],[116,261],[135,261],[152,257],[168,251]]],"d":[[126,221]]},"خ-0":{"s":[[[107,159],[125,150],[146,154],[169,162],[197,162],[169,162],[149,175],[131,187],[116,204],[112,224],[114,239],[123,252],[139,259],[161,263],[184,259],[204,252]]],"d":[[153,116]]},"خ-1":{"s":[[[128,169],[143,158],[159,161],[171,169],[185,179],[199,184],[219,182],[201,185],[178,194],[161,200],[148,205],[125,207],[100,207],[73,208]]],"d":[[165,121]]},"خ-2":{"s":[[[251,207],[200,207],[182,204],[168,190]],[[100,165],[114,158],[128,159],[142,168],[162,179],[189,184],[165,185],[148,193],[122,204],[106,207],[45,207]]],"d":[[139,122]]},"خ-3":{"s":[[[229,207],[171,208],[158,201],[146,181]],[[78,162],[91,155],[105,154],[119,161],[136,167],[151,171],[169,171],[141,174],[129,180],[114,186],[102,194],[93,206],[86,220],[86,235],[92,247],[101,257],[116,261],[135,261],[152,257],[168,251]]],"d":[[128,123]]},"ش-0":{"s":[[[222,158],[229,180],[232,198],[226,207],[209,208],[188,197],[196,171],[183,206],[166,208],[150,209],[142,180],[151,217],[151,228],[138,243],[120,254],[99,258],[79,249],[70,231],[71,218],[74,207]]],"d":[[205,142],[191,128],[176,145]]},"ش-1":{"s":[[[209,157],[218,189],[217,200],[211,208],[191,205],[174,197],[182,170],[168,206],[151,208],[136,206],[126,201],[138,183],[119,207],[105,209],[68,208]]],"d":[[190,142],[175,127],[162,145]]},"ش-2":{"s":[[[249,207],[205,207],[191,203],[182,196],[193,168],[175,205],[160,207],[147,202],[158,170],[142,209],[125,208],[108,205],[101,200],[115,183],[94,208],[45,207]]],"d":[[165,143],[152,128],[138,144]]},"ش-3":{"s":[[[262,207],[215,207],[196,196],[200,181],[206,168],[189,206],[172,207],[161,199],[172,170],[156,207],[139,209],[125,206],[118,181],[127,221],[125,232],[111,246],[92,256],[69,257],[52,246],[46,229],[49,208]]],"d":[[181,142],[166,127],[153,145]]},"ظ-0":{"s":[[[121,198],[138,178],[158,161],[176,155],[194,158],[206,174],[209,185],[189,200],[159,208],[123,208],[89,196]],[[123,98],[124,125],[126,150],[131,179]]],"d":[[175,116]]},"ظ-1":{"s":[[[130,199],[149,176],[168,160],[186,152],[201,155],[215,170],[218,181],[207,192],[181,201],[151,207],[70,207]],[[133,98],[133,126],[136,151],[140,178]]],"d":[[185,115]]},"ظ-2":{"s":[[[244,207],[201,207],[185,200]],[[109,200],[126,178],[140,165],[156,156],[172,152],[184,159],[194,170],[197,181],[185,192],[167,199],[145,205],[118,207],[49,207]],[[115,97],[110,115],[114,144],[119,178]]],"d":[[166,115]]},"ظ-3":{"s":[[[239,207],[190,207],[178,199]],[[97,197],[108,183],[119,172],[135,162],[149,155],[163,156],[177,167],[184,179],[182,190],[165,199],[146,206],[115,207],[91,206],[66,197]],[[101,99],[99,122],[103,150],[107,177]]],"d":[[151,117]]},"ف-0":{"s":[[[207,168],[192,174],[178,174],[168,164],[168,150],[175,137],[188,131],[202,137],[209,148],[214,161],[216,177],[216,189],[204,197],[183,202],[153,207],[119,208],[97,201],[87,184],[87,164]]],"d":[[186,100]]},"ف-1":{"s":[[[187,171],[173,177],[160,178],[149,172],[146,161],[148,149],[156,138],[168,133],[181,141],[191,155],[195,172],[196,190],[188,199],[170,204],[151,207],[92,207]]],"d":[[165,102]]},"ف-2":{"s":[[[221,207],[170,207],[150,202],[131,195],[123,185],[124,173],[131,162],[143,153],[153,152],[163,159],[167,171],[168,183],[162,192],[143,202],[130,207],[117,207],[71,207]]],"d":[[147,120]]},"ف-3":{"s":[[[243,207],[189,207],[171,202],[154,194],[144,181],[146,168],[153,157],[164,150],[176,148],[185,158],[190,172],[189,183],[182,192],[161,202],[139,207],[98,207],[81,202],[68,191],[65,176],[68,164]]],"d":[[168,118]]},"ذ-0":{"s":[[[156,145],[174,181],[176,195],[168,205],[149,208],[128,208],[119,199]]],"d":[[152,114]]},"ذ-3":{"s":[[[211,209],[169,208],[153,200],[142,180]],[[132,147],[137,168],[147,192],[154,200],[135,204],[116,208],[98,207],[91,198]]],"d":[[123,114]]},"ز-0":{"s":[[[156,157],[165,180],[173,200],[173,211],[168,222],[160,235],[148,244],[133,246],[111,241]]],"d":[[151,125]]},"ز-3":{"s":[[[202,208],[158,207],[148,201],[139,178]],[[132,157],[146,188],[149,205],[145,218],[138,231],[126,242],[111,247],[88,241]]],"d":[[126,127]]}};


/* Même plateau, mêmes contrôles et mêmes traits dans tous les lecteurs.
   Les données déterminent la graphie, le son et l'avancement de la leçon. */
function monterTrace(zone, options) {
  const {titre='', toucher, stop, demo, recommencer} = options;
  zone.innerHTML=(titre ? '<div class="q-title">'+titre+'</div>' : '')+
    '<canvas id="trace" class="trace" aria-label="Suis la flèche avec le doigt"></canvas><div id="traceMsg"></div><div class="tico"><button id="demo" aria-label="Regarder la démo" title="Regarder la démo"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12.5"/><path class="plein" d="M12.5 9.5v13l10.5-6.5z"/></svg><svg class="stop" viewBox="0 0 32 32"><rect x="7" y="7" width="18" height="18" rx="2" fill="currentColor"/></svg></button><button id="traceReco" aria-label="Recommencer" title="Recommencer"><svg viewBox="0 0 32 32"><path d="M26 16a10 10 0 11-3.4-7.5"/><path d="M26 4.5V11h-6.5"/></svg></button></div>';
  const c=zone.querySelector('#trace');
  const bouton=zone.querySelector('#demo');
  const reset=zone.querySelector('#traceReco');
  c.classList.toggle('paper',!document.documentElement.classList.contains('clair'));
  if(toucher)for(const e of ['pointerdown','pointermove','touchstart','touchmove'])
    c.addEventListener(e,ev=>{if(ev.buttons||ev.touches)toucher()},{passive:true});
  window.stopDemo=null;
  bouton.onclick=()=>{
    toucher?.();stop?.();
    if(window.stopDemo)return window.stopDemo();
    if(demo)demo();else window._traceDemo();
  };
  reset.onclick=()=>{toucher?.();stop?.();if(recommencer)recommencer();else window._traceClear()};
}

function setupTrace(L,u,posN,options={}){
  if(options.zone)monterTrace(options.zone,options);
  const c=document.getElementById('trace');if(!c)return;
  // Les unités historiques exposent les formes via donnees.js. Les lecteurs
  // intégrés apportent directement la fonction de leur jeu de lettres.
  const glyphe=options.glyphe || (position=>formGlyph(L,position));
  const bip=options.bip || (type=>okBeep(type));
  const continuer=options.continuer || document.getElementById('cta');
  const etatDemo=enCours=>{
    const bouton=document.getElementById('demo');
    if(!bouton)return;
    bouton.classList.toggle('enCours',enCours);
    bouton.title=enCours?'Arrêter':'Regarder la démo';
    bouton.setAttribute('aria-label',bouton.title);
  };
  function endDemo(lettre,complete,interrupted=false){
    window.stopDemo=null;etatDemo(false);
    if(!c.isConnected)return;
    if(options.apresDemo)options.apresDemo(lettre,complete,interrupted);
    else if(!interrupted)sayLetterName(lettre);
  }
  function traceDone(lettre){
    if(options.fin)return options.fin(lettre);
    // Fermer l'écran invalide toute lecture encore en attente.
    const unite=UNITS[typeof u==='number'?u:curU];
    setTimeout(()=>{if(c.isConnected && unite===UNITS[typeof u==='number'?u:curU])sayLetterSound(lettre,objectifAtteint);},260);
    objectifFilet();
  }
  const x=c.getContext('2d');
  const dpr=window.devicePixelRatio||1, W=300;
  c.width=W*dpr;c.height=W*dpr;x.scale(dpr,dpr);
  const msg=document.getElementById('traceMsg');
  const AR_FONT='190px "Noto Naskh Arabic",serif';
  function letterStyle(g){g.font=AR_FONT;g.textAlign='center';g.textBaseline='alphabetic';}

  const GL=(!posN&&L==='ه')?'ﻩ':(posN?glyphe(posN):L);
  let centreX=W/2;
  const _rec=LT[L+'-'+(posN||0)];
  const baseY=!posN&&(L==='ج'||L==='خ')?224:215;
  const place=([x,y])=>[x,y+(baseY-215)];
  const STK=_rec?_rec.s.map(pts=>({pts:pts.map(place)})):[];
  if(_rec?.d?.length)STK.push({dots:_rec.d.map(place)});

  // Catmull-Rom centripète. Les ancres guidées ne sont jamais déplacées
  // vers le doigt. Seul l'avancement dans le trait varie.
  function mixPt(a,b,wa,wb){ return [a[0]*wa+b[0]*wb, a[1]*wa+b[1]*wb]; }
  function densify(anchors){
    const P=[anchors[0]].concat(anchors).concat([anchors[anchors.length-1]]);
    const out=[];
    const dst=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(let i=1;i<P.length-2;i++){
      const p0=P[i-1],p1=P[i],p2=P[i+1],p3=P[i+2];
      const t0=0,
            t1=t0+Math.max(1e-3,Math.pow(dst(p0,p1),0.5)),
            t2=t1+Math.max(1e-3,Math.pow(dst(p1,p2),0.5)),
            t3=t2+Math.max(1e-3,Math.pow(dst(p2,p3),0.5));
      const seg=Math.max(2,Math.round(dst(p1,p2)/2));
      for(let k=(i===1?0:1);k<=seg;k++){
        const t=t1+(t2-t1)*(k/seg);
        const A1=mixPt(p0,p1,(t1-t)/(t1-t0),(t-t0)/(t1-t0));
        const A2=mixPt(p1,p2,(t2-t)/(t2-t1),(t-t1)/(t2-t1));
        const A3=mixPt(p2,p3,(t3-t)/(t3-t2),(t-t2)/(t3-t2));
        const B1=mixPt(A1,A2,(t2-t)/(t2-t0),(t-t0)/(t2-t0));
        const B2=mixPt(A2,A3,(t3-t)/(t3-t1),(t-t1)/(t3-t1));
        out.push(mixPt(B1,B2,(t2-t)/(t2-t1),(t-t1)/(t2-t1)));
      }
    }
    return out;
  }
  const paths=STK.map(st=>{
    if(st.dot)return {dots:[st.dot],hit:[false]};
    if(st.dots)return {dots:st.dots.slice(),hit:st.dots.map(()=>false)};
    return {pts:densify(st.pts),prog:0};
  });
  const off=document.createElement('canvas');off.width=W;off.height=W;
  let cur=0,doneAll=false,tracking=false,demoOn=false;
  const TOL=26,START_R=34;
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function goldLayer(st8){
    const o=off.getContext('2d');
    o.clearRect(0,0,W,W);
    o.lineCap='round';o.lineJoin='round';o.strokeStyle=o.fillStyle=OR;
    if(st8.full){ o.fillRect(0,0,W,W); }
    else paths.forEach((p,i)=>{
      if(p.dots){p.dots.forEach((d,k)=>{if(p.hit[k]){o.beginPath();o.arc(d[0],d[1],16,0,7);o.fill();}});return;}
      const upTo=(i<st8.cur)?p.pts.length-1:(i===st8.cur?st8.prog:0);
      if(p.started && !demoOn){
        o.beginPath();o.arc(p.pts[0][0],p.pts[0][1],10,0,Math.PI*2);o.fill();
      }
      if(upTo>0){o.lineWidth=16;
        o.beginPath();o.moveTo(p.pts[0][0],p.pts[0][1]);
        for(let k=1;k<=upTo;k++)o.lineTo(p.pts[k][0],p.pts[k][1]);o.stroke();}
    });
    o.globalCompositeOperation='destination-in';
    letterStyle(o);o.fillStyle='#fff';o.fillText(GL,centreX,baseY);
    o.globalCompositeOperation='source-over';
  }
  const CL=(function(){try{return document.documentElement.classList.contains('clair');}catch(e){return false;}})();
  const styles=window.getComputedStyle?.(c);
  const couleur=(nom,repli)=>styles?.getPropertyValue(nom).trim()||repli;
  const OR=couleur('--trace-or',CL?'#ffc456':'#b5750b');
  const GUIDE=couleur('--trace-guide','#3F8F66');
  const MODELE=CL?'rgba(242,233,218,.65)':'rgba(58,36,16,.53)';
  const DOUX=CL?'#D8C9AE':'#6B5A48', FEUILLE=CL?'#4E3210':'#F2E9DA', POINTS=FEUILLE;
  function pointille(q,i0,i1){ if(i1-i0<1)return; x.save();x.strokeStyle=POINTS;x.lineWidth=2;x.lineCap='round';x.setLineDash([.1,6.5]);
    x.beginPath();x.moveTo(q[i0][0],q[i0][1]);for(let k=i0+1;k<=i1;k++)x.lineTo(q[k][0],q[k][1]);x.stroke();x.restore(); }
  function paint(st8,showGuides){
    x.clearRect(0,0,W,W);
    x.save();x.globalAlpha=.3;x.strokeStyle=DOUX;x.lineWidth=.8;
    [85,150,215,280].forEach(gy=>{x.beginPath();x.moveTo(24,gy);x.lineTo(W-24,gy);x.stroke();});x.restore();
    letterStyle(x);x.fillStyle=st8.full?OR:MODELE;x.fillText(GL,centreX,baseY);
    if(st8.full)return;
    goldLayer(st8); x.drawImage(off,0,0,W,W);
    if(!showGuides)return;
    paths.forEach((p,i)=>{ if(p.pts&&i>=st8.cur)pointille(p.pts,i===st8.cur?(st8.prog||0):0,p.pts.length-1); });
    const p=paths[st8.cur];
    if(p&&p.pts){
      const a=p.pts[st8.prog||0], b=p.pts[Math.min((st8.prog||0)+12,p.pts.length-1)];
      const g=Math.atan2(b[1]-a[1],b[0]-a[0]);
      x.save();x.strokeStyle=x.fillStyle=GUIDE;x.lineWidth=2.6;x.lineCap='round';x.lineJoin='round';
      const ex=a[0]+Math.cos(g)*22,ey=a[1]+Math.sin(g)*22;
      x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(ex,ey);x.moveTo(ex-7*Math.cos(g-.55),ey-7*Math.sin(g-.55));x.lineTo(ex,ey);x.lineTo(ex-7*Math.cos(g+.55),ey-7*Math.sin(g+.55));x.stroke();
      x.beginPath();x.arc(a[0],a[1],6.5,0,7);if(tracking)x.fillStyle=OR;x.fill();x.strokeStyle=FEUILLE;x.lineWidth=2;x.stroke();x.restore();
    }
    paths.forEach((q,i)=>{ if(!q.dots)return; q.dots.forEach((d,k)=>{ if(q.hit[k]){x.fillStyle=OR;x.beginPath();x.arc(d[0],d[1],8,0,7);x.fill();}
      else if(i===st8.cur){x.save();x.strokeStyle=GUIDE;x.lineWidth=2.2;x.beginPath();x.arc(d[0],d[1],9,0,7);x.stroke();x.restore();} }); });
  }
  function draw(){
    paint({cur,prog:(paths[cur]&&paths[cur].pts)?paths[cur].prog:0,full:doneAll},!doneAll);
    if(doneAll){ if(msg)msg.textContent=''; return; }
    const p=paths[cur];
    if(p&&p.dots&&msg)msg.textContent='Ajoute '+(p.dots.length>1?'les points':'le point');
  }

  function finishAll(){
    if(doneAll||!c.isConnected)return;
    doneAll=true;draw();bip('final');
    const reset=document.getElementById('traceReco');
    if(reset)reset.disabled=true;
    if(c.isConnected)traceDone(L);
  }
  function nextStroke(){
    cur++;
    if(cur>=paths.length)finishAll();
    else{bip();if(msg)msg.textContent='';draw();}
  }
  function pos(e){const r=c.getBoundingClientRect();const t=e.touches?e.touches[0]:e;
    return [(t.clientX-r.left)*W/r.width,(t.clientY-r.top)*W/r.height];}
  // Un aller-retour serré (dents de ش, tête de ج) peut tomber entre deux
  // événements. Chercher aussi sur le retour, sans sauter la dent entière.
  function advance(p,pt){
    const end=p.pts.length-1;
    let best=p.prog,bd=Math.min(TOL,dist(pt,p.pts[best]));
    for(let k=p.prog+1;k<=Math.min(end,p.prog+15);k++){
      const d=dist(pt,p.pts[k]);
      if(d<bd){bd=d;best=k;}
    }
    p.prog=best;
    if(end-best<=7 && dist(pt,p.pts[end])<=12)p.prog=end;
  }
  let previous=null;
  function suivreGeste(pt){
    const p=paths[cur];if(!p?.pts)return;
    const before=p.prog,delta=previous?dist(previous,pt):0;
    // Interpoler les mouvements rapides, jamais un saut après une interruption.
    if(delta>6&&delta<=60){
      const steps=Math.ceil(delta/6);
      for(let j=1;j<steps;j++)advance(p,mixPt(previous,pt,1-j/steps,j/steps));
    }
    previous=pt;
    advance(p,pt);
    if(p.prog===p.pts.length-1){tracking=false;nextStroke();}
    else if(before!==p.prog)draw();
  }
  function down(e){
    if(doneAll||demoOn||e.isPrimary===false||e.button>0)return;
    e.preventDefault();
    const pt=pos(e),p=paths[cur];if(!p)return;
    if(p.dots){
      let which=-1,nearest=24;
      p.dots.forEach((d,k)=>{const r=dist(pt,d);if(!p.hit[k]&&r<nearest){which=k;nearest=r;}});
      if(which>=0){p.hit[which]=true;bip('dot');draw();if(p.hit.every(h=>h))nextStroke();}
      return;
    }
    if(dist(pt,p.pts[p.prog])>=START_R){
      if(msg)msg.textContent='Pose ton doigt sur le point vert';
      return;
    }
    if(msg)msg.textContent='';
    if(e.pointerId!=null&&c.hasPointerCapture&&!c.hasPointerCapture(e.pointerId)){
      try{c.setPointerCapture(e.pointerId);}catch(_){}
    }
    tracking=true;p.started=true;previous=pt;draw();
  }
  function move(e){
    if(!tracking||doneAll||demoOn||e.isPrimary===false)return;
    e.preventDefault();suivreGeste(pos(e));
  }
  function up(e){
    if(!tracking||e?.isPrimary===false)return;
    if(e?.type==='pointerup'||e?.type==='mouseup')suivreGeste(pos(e));
    tracking=false;previous=null;draw();
  }
  if(window.PointerEvent){
    c.onpointerdown=down;c.onpointermove=move;
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=up;
  }else{
    c.onmousedown=down;c.onmousemove=move;c.onmouseup=up;c.onmouseleave=up;
    c.ontouchstart=down;c.ontouchmove=move;c.ontouchend=c.ontouchcancel=up;
  }


  window._traceFin=finishAll;
  window._traceState=()=>({cur,prog:paths[cur]?.pts?paths[cur].prog:-1,
    total:paths[cur]?.pts?.length||0,doneAll});
  window._traceTrajet=()=>{
    const p=paths[cur]; if(doneAll||demoOn||!p||!document.body.contains(c))return null;
    const r=c.getBoundingClientRect(), page=q=>({x:r.left+q[0]*r.width/W,y:r.top+q[1]*r.height/W});
    if(p.dots){ const d=p.dots.find((_,k)=>!p.hit[k]); return d?{points:[page(d)]}:null; }
    const pts=[]; for(let k=p.prog;k<p.pts.length-1;k+=6)pts.push(page(p.pts[k]));
    pts.push(page(p.pts[p.pts.length-1])); return {points:pts};
  };
  window._traceLueur=()=>{
    const p=paths[cur]; if(doneAll||demoOn||!p)return null;
    const clair=document.documentElement.classList.contains('clair');
    draw(); x.save();
    x.strokeStyle=x.fillStyle=clair?'#D0870D':'#FFCE78'; x.shadowColor=clair?'rgba(208,135,13,.95)':'rgba(255,206,120,.95)'; x.shadowBlur=6;
    if(p.dots)p.dots.forEach((d,k)=>{ if(!p.hit[k]){ x.beginPath();x.arc(d[0],d[1],6,0,7);x.fill(); } });
    else{
      x.lineWidth=2.8; x.lineCap='round'; x.setLineDash([.1,6.5]);
      x.beginPath(); x.moveTo(p.pts[p.prog][0],p.pts[p.prog][1]);
      for(let k=p.prog+1;k<p.pts.length;k++)x.lineTo(p.pts[k][0],p.pts[k][1]);
      x.stroke(); x.setLineDash([]);
      x.beginPath(); x.arc(p.pts[p.prog][0],p.pts[p.prog][1],6.5,0,7); x.fill();
    }
    x.restore();
    return draw;
  };
  window._traceClear=()=>{
    if(demoOn)window.stopDemo?.();
    if(demoOn||doneAll)return;
    paths.forEach(p=>{if(p.pts){p.prog=0;p.started=false;}if(p.hit)p.hit=p.hit.map(()=>false);});
    cur=0;doneAll=false;tracking=false;
    if(continuer)continuer.disabled=true;
    if(msg)msg.textContent='';
    draw();
  };

  window._traceDemo=()=>{
    if(demoOn)return;demoOn=true;tracking=false;etatDemo(true);
    const st8={cur:0,prog:0,full:false,waitDot:0,waitEnd:0,hold:0};
    const saveHits=paths.map(p=>p.hit?p.hit.slice():null);
    paths.forEach((p,i)=>{if(p.hit)p.hit=p.hit.map(()=>false);});
    let last=null;
    let cancelled=false;
    window.stopDemo=()=>{
      cancelled=true;
      paths.forEach((p,i)=>{if(p.hit)p.hit=saveHits[i];});
      demoOn=false;draw();endDemo(L,doneAll,true);
    };
    function frame(ts){if(cancelled)return;
      if(!c.isConnected)return;
      if(last===null)last=ts;
      const dt=ts-last;last=ts;
      const p=paths[st8.cur];
      if(st8.full){
        st8.waitEnd+=dt;
        if(st8.waitEnd>900){
          paths.forEach((p2,i)=>{if(p2.hit)p2.hit=saveHits[i];});
          demoOn=false;draw();endDemo(L,doneAll);return;
        }
      } else if(st8.hold>0){ st8.hold-=dt; }
      else if(!p){ st8.full=true; }
      else if(p.dots){
        st8.waitDot+=dt;
        if(st8.waitDot>360){p.hit=p.hit.map(()=>true);st8.cur++;st8.waitDot=0;st8.hold=520;}
      } else {
        st8.prog=Math.min(p.pts.length-1,st8.prog+Math.max(1,Math.round(dt*.12)));
        if(st8.prog>=p.pts.length-1){st8.cur++;st8.prog=0;st8.hold=520;}
      }
      paint(st8,false);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  // Un canvas ne se repeint pas quand la police arrive. Les points sont
  // calés sur Noto Naskh : charger la graisse et la plage de ce glyphe.
  const etat=window._traceState;
  function peindreModele(){
    if(!c.isConnected || etat!==window._traceState)return;
    if(GL.startsWith('ـ') && x.measureText){
      // La largeur du tatweel initial lié varie selon le moteur de rendu.
      // Aligner le modèle ET son masque sur le même tracé, sans déplacer
      // les points ni le geste de l'élève.
      letterStyle(x);
      // Deux tatweels valent 87,4 px dans la fonte de référence à 190 px.
      const decalage=(x.measureText('ــ').width-87.4)/2;
      if(Math.abs(decalage)<=4)centreX+=decalage;
    }
    if(!demoOn)draw();
  }
  if(document.fonts?.load && !document.fonts.check(AR_FONT,GL)){
    document.fonts.load(AR_FONT,GL).then(peindreModele,peindreModele);
  }else peindreModele();
}
