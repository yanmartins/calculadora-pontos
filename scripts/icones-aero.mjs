// Ícones autorais dos temas Aero. Os desenhos são vetores neste arquivo e viram bitmaps em quatro grades (16, 24,
// 32 e 48 px), como os ícones de sistema dos anos 2000. Cada lugar mostra a grade do seu tamanho, um pixel para um pixel
// (19c-aero-icones.css): é daí que vem o pixel aparente. Encolher uma grade maior borra. `npm run icons-aero` desenha tudo
// (usa o Edge ou o Chrome instalado, sem janela e sem placa de vídeo) e grava src/styles/16-icones-aero.css.
// O build não depende disto. Cada .ms ganha data-ic="<nome>" (22-icones-aero.js); nome sem desenho segue o glifo da fonte.
//
// Princípios (os mesmos daqueles ícones, sem copiar desenho nenhum):
//  - objeto de verdade, em três quartos, com a espessura aparente (esp);
//  - volume de aerógrafo: luz macia em cima à esquerda, sombra macia embaixo à direita (vol). Nada de faixa branca recortada;
//  - linha fina na cor do próprio objeto, que só escurece no lado da sombra. Linha grossa em volta vira adesivo;
//  - lilás, dourado, madeira e papel, com muita luz; sombra projetada curta e escura.
import { writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

let n=0,defs='';const f=v=>+v.toFixed(2);
// tinta: luz, meio, sombra, linha
const T={lilas:['#f4f3ff','#a9aeea','#5f63bd','#3d3f8f'],azul:['#e6f2ff','#7fb0f2','#2e62c6','#1f4596'],ceu:['#ffffff','#cfe6fd','#86b4e8','#4a78b8'],verde:['#eefbc4','#8fce4a','#3f8f1d','#2c6a14'],ouro:['#fffbd6','#f9d467','#d1901c','#8f5c0c'],laranja:['#ffe9bd','#f4a544','#c7620f','#87400a'],vermelho:['#ffd9c8','#ec6a4c','#b3281a','#7d1a12'],prata:['#ffffff','#dde3ee','#98a4bd','#66728f'],aco:['#ffffff','#b9c3d8','#5f6c8c','#36415f'],papel:['#ffffff','#f4f8ff','#c3d4f1','#7d97c9'],rosa:['#fff1f0','#f7b3bb','#d0697f','#96405a'],pele:['#fff0d8','#f3c48e','#c98647','#8d5626'],castanho:['#d9a066','#8f5527','#4e2a10','#351b09'],couro:['#fbd7a0','#d68c3f','#8e4c17','#5e300c']};
const lin=(c,o={})=>{const id='g'+n++;defs+=`<linearGradient id='${id}' x1='${o.x1??.1}' y1='${o.y1??0}' x2='${o.x2??.85}' y2='${o.y2??1}'>${c.map((k,i)=>`<stop offset='${f(i/(c.length-1))}' stop-color='${k}'/>`).join('')}</linearGradient>`;return `url(#${id})`};
const rad=(c,o={})=>{const id='g'+n++;defs+=`<radialGradient id='${id}' cx='${o.cx??.34}' cy='${o.cy??.28}' r='${o.r??.8}'>${c.map((k,i)=>`<stop offset='${f(i/(c.length-1))}' stop-color='${k}'/>`).join('')}</radialGradient>`;return `url(#${id})`};
// volume de aerógrafo: tinta, luz macia na borda de cima/esquerda, sombra macia na de baixo/direita, linha fina que só escurece no lado da sombra
const vol=(d,t,o={})=>{const c=T[t],id='c'+n++,b=o.b??2.2,tr=o.tr?` transform='${o.tr}'`:'';defs+=`<clipPath id='${id}'><path d='${d}' clip-rule='evenodd'/></clipPath>`;
 return `<g${tr}><g clip-path='url(#${id})'><path d='${d}' fill-rule='evenodd' fill='${(o.rad?rad:lin)([c[0],c[1],c[2]],o.g)}'/><path d='${d}' transform='translate(${-b*.55} ${-b*.6})' fill='none' stroke='${c[3]}' stroke-width='${b}' opacity='${o.s??.5}' filter='url(#m${o.f??1})'/><path d='${d}' transform='translate(${b*.45} ${b*.5})' fill='none' stroke='#fff' stroke-width='${b*.9}' opacity='${o.l??.75}' filter='url(#m${o.f??1})'/></g><path d='${d}' fill='none' stroke='${lin([c[2],c[3]],{x1:0})}' stroke-width='${o.w??.9}' stroke-linejoin='round' opacity='.9'/></g>`};
// espessura: cópias empilhadas na direção (dx,dy)
const esp=(d,t,dx,dy,tr='')=>{const c=T[t],k=Math.ceil(Math.hypot(dx,dy)*2);let s='';for(let i=k;i>0;i--)s+=`<path d='${d}' fill-rule='evenodd' transform='translate(${f(dx*i/k)} ${f(dy*i/k)})${tr?' '+tr:''}' fill='${i>k-2?c[3]:c[2]}' ${i>k-2?`stroke='${c[3]}' stroke-width='.8'`:''}/>`;return s};
const brilho=(x,y,rx,ry,o=.8,rot=0)=>`<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}' fill='#fff' opacity='${o}' filter='url(#m2)' transform='rotate(${rot} ${x} ${y})'/>`;
const risco=(d,c,w,o=1)=>`<path d='${d}' fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' opacity='${o}'/>`;
const el=(x,y,a,b=a)=>`M${f(x-a)} ${y}a${a} ${b} 0 1 0 ${2*a} 0a${a} ${b} 0 1 0 ${-2*a} 0Z`;
const gear=(x,y,R,k,h)=>{let d='';for(let i=0;i<k;i++)[[-.48,.8],[-.27,1],[.27,1],[.48,.8]].forEach(([o,r],j)=>{const a=(i+o*.66)*2*Math.PI/k;d+=(i||j?'L':'M')+f(x+R*r*Math.sin(a))+' '+f(y-R*r*Math.cos(a))});return d+'Z'+el(x,y,h)};

// ---- peças repetidas ----
const grupo=(tr,s)=>`<g transform='${tr}'>${s}</g>`;
const bola=(t,s)=>vol(el(32,32,28),t,{rad:1,b:4.4,f:2,s:.7,l:.5,g:{cx:.36,cy:.24,r:.85}})+brilho(27,14,14,6,.6,-14)+s;
const branco=(d)=>`<path d='${d}' transform='translate(1.3 1.5)' fill='#123' opacity='.35' filter='url(#m1)'/>`+vol(d,'papel',{b:1.4,s:.3,w:.5});
const relogio=(x,y,r)=>{const a=el(x,y,f(r*.93),r);return esp(a,'azul',r*.17,r*.05)+vol(a,'azul',{b:r*.12})+vol(el(f(x-.3),y,f(r*.72),f(r*.79)),'papel',{b:1.8,s:.55,l:.2,g:{x1:.9,y1:1,x2:.1,y2:0}})+[0,1,2,3].map(i=>`<circle cx='${f(x+r*.56*Math.sin(i*Math.PI/2))}' cy='${f(y-r*.62*Math.cos(i*Math.PI/2))}' r='${f(r*.09)}' fill='#e07a2c'/>`).join('')+risco(`M${x} ${y}L${f(x+r*.38)} ${f(y-r*.24)}`,'#26345f',f(r*.14))+risco(`M${x} ${y}V${f(y-r*.5)}`,'#26345f',f(r*.13))+`<circle cx='${x}' cy='${y}' r='${f(r*.11)}' fill='#c33118'/>`};
const cruzD=(x,y,r)=>{const a=f(r*.36),b=f(r-r*.36);return `M${f(x-a)} ${f(y-r)}h${f(2*a)}v${b}h${b}v${f(2*a)}h${-b}v${b}h${f(-2*a)}v${-b}h${-b}v${f(-2*a)}h${b}Z`};
const mais=(x,y,r)=>esp(cruzD(x,y,r),'verde',r*.17,r*.1)+vol(cruzD(x,y,r),'verde',{b:Math.max(1.6,r*.14)});
// seta em arco (graus, sentido horário a partir do topo): faixa com ponta na chegada
const arco=(a0,a1,R=22,w=9)=>{const p=(a,r)=>{a=a*Math.PI/180;return f(32+r*Math.sin(a))+' '+f(32-r*Math.cos(a))},o=R+w/2,i=R-w/2;return `M${p(a0,o)}A${o} ${o} 0 ${a1-a0>180?1:0} 1 ${p(a1,o)}L${p(a1-3,o+6)}L${p(a1+36,R-1)}L${p(a1-3,i-6)}L${p(a1,i)}A${i} ${i} 0 ${a1-a0>180?1:0} 0 ${p(a0,i)}Z`};
const giro=(a,b)=>[[a,-86,46],[b,94,226]].map(([t,x,y])=>esp(arco(x,y),t,1.8,1.8)+vol(arco(x,y),t,{b:2.4,g:{x1:x<0?0:.9,y1:x<0?.2:.9,x2:x<0?1:.1,y2:x<0?.7:.2}})).join('');
// maleta em três quartos: frente, lado e tampa
const maleta=(t,alca,frente)=>risco('M22 19V12Q22 8 26 7.4L36 6Q40 5.6 40 10V16',T[alca][3],5.4)+risco('M22 18V12Q22 8.4 26 7.9L36 6.5Q39.6 6.2 39.6 10V15',T[alca][1],2.6)+`<path d='M53 14L60 19V50L53 55Z' fill='${lin([T[t][2],T[t][3]])}' stroke='${T[t][3]}' stroke-width='.8'/>`+vol('M5 22Q5 19.4 7.6 19L50.4 13Q53 12.8 53 15.4V52Q53 54.6 50.4 55L7.6 60Q5 60.2 5 57.6Z',t,{b:3})+frente;
const folhinha=(s)=>{const p='M8 13L50 7V52L8 59Z';return esp(p,'ceu',3,.6)+vol(p,'papel',{b:2.2,s:.3})+vol('M8 13L50 7V18.6L8 25Z','laranja',{b:2,g:{x1:0,y1:0,x2:.3,y2:1}})+`<path d='M8 13L50 7V18.6L8 25Z' fill='#d93a1c' opacity='.42'/>`+[16,28.6,41].map(x=>`<ellipse cx='${x+.6}' cy='${f(17.2-x*.142)}' rx='2.2' ry='1.8' fill='#7d1a12'/>`+risco(`M${x} ${f(17-x*.142)}V${f(8.4-x*.142)}Q${x+3.4} ${f(5-x*.142)} ${x+4} ${f(9.4-x*.142)}`,'#66728f',2.6)+risco(`M${x} ${f(16-x*.142)}V${f(8.6-x*.142)}`,'#f4f6fb',1.1)).join('')+s};
const prancheta=(s)=>esp('M9 12L45 7V55L9 61Z','couro',3.4,.6)+vol('M9 12L45 7V55L9 61Z','couro',{b:2.2})+vol('M13 17.4L41.4 13.4V51.6L13 56.2Z','papel',{b:1.8,s:.35})+vol('M18.4 15.4L20 10.8L23.6 10.2Q24 4.6 27 4.2T30.6 9.2L34 8.7L36 12.8V16L18.4 18.6Z','prata',{b:1.8,s:.7})+`<circle cx='27.2' cy='7.9' r='1.3' fill='#66728f'/>`+s;
const chave=()=>esp('M44 6A13 13 0 1 1 37 30L35 32.4L16 52L14 58H6V50L30 26A13 13 0 0 1 44 6Z'+el(47,16,3.6),'ouro',1.6,1)+vol('M44 6A13 13 0 1 1 37 30L35 32.4L16 52L14 58H6V50L30 26A13 13 0 0 1 44 6Z'+el(47,16,3.6),'ouro',{b:3});
const bandeja=()=>`<path d='M4 40L14 31H58L52 40Z' fill='${lin(['#f8faff','#cdd6e8','#98a4bd'])}' stroke='#7e8bab' stroke-width='.8'/><path d='M12 38L17 33.4H52L48.4 38Z' fill='#3b4460' opacity='.75'/><path d='M52 40L58 31V48L52 58Z' fill='${lin(['#98a4bd','#66728f'])}'/>`+vol('M4 40H52V58H4Z','prata',{b:2.4,s:.6})+`<circle cx='46' cy='53' r='1.9' fill='#62c02c' stroke='#2c6a14' stroke-width='.7'/>`+risco('M10 48.6H34','#8e9ab6',2.4);
const nuvem=()=>vol('M16 50C2 50 1 32 14 30.4C13 16 32 10 39 21.4C48 17 58 24 55 33.6C65 38 62 50 50 50Z','ceu',{rad:1,b:5,f:2,s:.55,g:{cx:.36,cy:.2,r:.95}})+brilho(27,22,9,4,.95,-20);
const janela=(s)=>esp('M5 13L55 7V51L5 58Z','azul',3,.4)+vol('M5 13L55 7V51L5 58Z','papel',{b:2,s:.35})+vol('M5 13L55 7V17L5 23.2Z','azul',{b:1.8,g:{x1:0,y1:0,x2:.2,y2:1}})+s;
const lupa=()=>grupo('rotate(-45 44 44)',vol('M41 53H47V67Q44 69 41 67Z','castanho',{b:1.8,g:{x1:0,y1:0,x2:1,y2:0}}))+`<circle cx='43' cy='42' r='10.5' fill='#dff0ff' opacity='.8'/>`+vol(el(43,42,12.4)+el(43,42,9),'prata',{b:1.6,s:.8})+brilho(39.6,38,4,2.4,.95,-40);
const porta=()=>{const p='M22 5L52 2V60L22 56Z';return esp(p,'couro',3,.4)+vol(p,'couro',{b:2})+`<path d='M26 9L48.6 6.8V55.6L26 52.6Z' fill='${lin(['#fffef0','#ffeaa6','#f7c04a'],{x1:0,y1:0,x2:1,y2:.6})}'/>`+esp('M34 10L48.6 6.8V56L34 61.4Z','castanho',-1.6,0)+vol('M34 10L48.6 6.8V56L34 61.4Z','couro',{b:2.2})+['M37 15L45.8 12.8V29.6L37 31.4Z','M37 36.4L45.8 34.4V52L37 55.4Z'].map(d=>`<path d='${d}' fill='${lin(['#a65d20','#e6a659'])}' stroke='#7c4212' stroke-width='.7'/>`).join('')+vol(el(36.4,35,1.7),'ouro',{b:.8,rad:1})};
const setaE='M42 26V18L20 32L42 46V38Q48 38 50 38V26Z';
const chk=(x,y,k=1)=>risco(`M${x} ${y}l${2.2*k} ${2.6*k}l${4.2*k} ${-6*k}`,'#3f8f1d',2.4*k);

const I0={

 settings(){const a=gear(0,0,23,11,9.4),b=gear(0,0,12.5,8,4.6),ta='matrix(.86 -.1 .06 1 26 28)',tb='matrix(.86 -.1 .06 1 47 46)';return esp(a,'lilas',4.2,1.2,ta)+vol(a,'lilas',{tr:ta,b:2.6})+esp(b,'ouro',3,1,tb)+vol(b,'ouro',{tr:tb,b:1.8})},
 text_compare(){const p='M8 9L38 4L52 15V55L8 60Z';return vol(p,'papel',{b:2.4,s:.35})+[0,1,2,3,4].map(i=>{const y=22+i*7.4;return `<path d='M13 ${y+1.6}L22 ${y+.5}V${y+4.4}L13 ${y+5.4}Z' fill='${i%2?'#9fb8ec':'#f0a35c'}'/>`+risco(`M26 ${y+2}L46 ${y-.4}`,'#a5bbe4',2.4)}).join('')+vol('M38 4L40 16.4L52 15Z','ceu',{b:1.4})+
  `<g transform='rotate(40 46 42)'>`+vol('M42.4 20H49.6V50H42.4Z','ouro',{b:1.8,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M42.4 15.4Q46 13 49.6 15.4V20H42.4Z','rosa',{b:1.4,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M42.4 19H49.6V22.6H42.4Z','prata',{b:1,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M42.4 50H49.6L46 59Z','pele',{b:1.2,g:{x1:0,y1:0,x2:1,y2:0}})+`<path d='M44.8 56L47.2 56L46 59.4Z' fill='#33344a'/></g>`},
 savings(){return vol('M41 46H49.6L48.6 58Q45 60 41.6 58Z','rosa',{b:2})+vol('M17.6 47H26.6L26 59.4Q22 61.4 18.6 59.4Z','rosa',{b:2})+risco('M56 31C61 31 62 25 58.4 25C56 25.4 57.4 29 60.6 27.4','#c4647b',1.8)+vol('M8 33C7 20 18 14 33 14C49 14 58 23 58 34C58 46 48 53 34 53C22 53 9 48 8 33Z','rosa',{rad:1,b:5,f:2,l:.5,s:.55,g:{cx:.36,cy:.22,r:.86}})+vol('M28 50H36.4L36 61Q32 63 28.6 61Z','rosa',{b:2})+
  vol('M24 22C22 14 25 9 28 8C33 10 36 15 35.6 21Q30 25 24 22Z','rosa',{b:2.4})+vol('M9 21C7 15 9 11 11 10C15 11.6 18 15 18 19.6Z','rosa',{b:2})+vol(el(9.4,37,6,7.4),'rosa',{b:2,rad:1})+`<ellipse cx='7.6' cy='36.6' rx='1.2' ry='2' fill='#8c3a50'/><ellipse cx='11.6' cy='37' rx='1.2' ry='2' fill='#8c3a50'/><ellipse cx='17.4' cy='29' rx='1.9' ry='2.5' fill='#3a1a28'/><circle cx='16.9' cy='28.2' r='.7' fill='#fff'/>`+brilho(37,20,10,3.4,.75,8)+risco('M39 17.4L50 20.8','#7d3047',2.6)+
  `<g transform='rotate(14 46 9)'>`+esp(el(45,9.4,6.6,8),'ouro',2,.6)+vol(el(45,9.4,6.6,8),'ouro',{b:1.8,rad:1})+risco(el(45,9.4,4.2,5.4),'#c98a1c',.9)+'</g>'},
 login:()=>porta()+vol('M3 38C9 40 15 39 18.6 35.4L14.6 30.6L33 27.4L29.4 46L25 41.6C19 47.4 10 48 3 44Z','verde',{b:2.4}),
 person(){return vol('M6 58C5 45 14 39 24 37.4H39C50 39 58 45 57.6 58Q46 62.4 32 62.4T6 58Z','azul',{rad:1,b:4,f:2,l:.5,g:{cx:.3,cy:.15,r:1}})+vol('M25 30H38V40Q32 46.4 25 40Z','pele',{b:2,s:.7})+vol('M20.6 39.4L25.4 36.4L31.8 44.8L38 36.4L43 39.2L36.6 50L31.8 45L26.6 50Z','ceu',{b:1.6})+vol('M31.8 45L35 49L33.6 62H29.6L28.6 49Z','vermelho',{b:1.4})+
  vol('M20 19C19.6 9 25 5 32 5C39 5 44 9.6 43.6 19C43.4 29 38 35.4 32 35.4S20.4 29 20 19Z','pele',{rad:1,b:4,f:2,l:.45,g:{cx:.36,cy:.36,r:.8}})+vol('M18.6 21C16 8 23 1.8 32.4 2C42 2.4 47 9 44.8 21.4C44 17 42 13.6 38 11.6C32 14 25 13.4 21.6 13.6C19.8 15.4 19 18 18.6 21Z','castanho',{b:3,f:1,l:.4})+brilho(29,6.4,6,1.8,.55,-8)},
 monitoring(){const col=(x,y,t)=>{const c=T[t],h=54-y;return `<path d='M${x+10} ${y}L${x+14.4} ${y-4.6}V${49.4}L${x+10} 54Z' fill='${lin([c[2],c[3]],{x1:0,x2:.3})}'/><path d='M${x} ${y}L${x+4.4} ${y-4.6}H${x+14.4}L${x+10} ${y}Z' fill='${lin(['#fff',c[0],c[1]],{x2:1,y2:.3})}'/>`+vol(`M${x} ${y}H${x+10}V54H${x}Z`,t,{b:1.8,w:.5,g:{x1:0,y1:0,x2:.9,y2:.8}})};
  return `<path d='M3 57L9 49H61L57 57Z' fill='${lin(['#fff','#dfe6f5','#aebcdc'])}' stroke='#8b9ac0' stroke-width='.8'/><path d='M3 57H57V60H3Z' fill='${lin(['#c9d3ea','#8b9ac0'])}'/>`+col(8,36,'lilas')+col(23.4,24,'laranja')+col(38.8,10,'verde')},
 restaurant(){return vol(el(31,36,27,19.4),'azul',{b:2.4,s:.7,g:{x1:.1,y1:0,x2:.8,y2:1}})+vol(el(31,34.8,26.4,18),'papel',{b:2,s:.25})+`<ellipse cx='31.4' cy='35' rx='16.6' ry='10.6' fill='${lin(['#c3d2ee','#f4f8ff','#ffffff'])}'/>`+risco(el(31,34.8,23.4,15.6),'#dd6f1c',1.9,1)+brilho(20,26,8,2.6,.9,-24)+
  `<g transform='rotate(38 46 30)'>`+vol('M43.6 4C49.4 9 50.4 22 48.8 33H48.4V58Q46 60.4 43.6 58Z','aco',{b:1.8,g:{x1:0,y1:0,x2:1,y2:0}})+'</g>'+`<g transform='rotate(30 30 30)'>`+vol('M20.6 3H22.6V14H24.4V3H26.4V14H28.2V3H30.2V17Q30.2 22 27.4 23.4L28 58Q25.4 60.6 22.8 58L23.4 23.4Q20.6 22 20.6 17Z','aco',{b:1.4,g:{x1:0,y1:0,x2:1,y2:0}})+'</g>'},
 schedule(){const a=el(30,31,24.6,27);return esp(a,'azul',5.4,1.6)+vol(a,'azul',{b:3,f:1})+vol(el(29.6,31,19.4,21.8),'papel',{b:2.6,s:.6,l:.2,g:{x1:.9,y1:1,x2:.1,y2:0}})+[...Array(12).keys()].map(i=>{const g=i*Math.PI/6,x=29.6+15.8*Math.sin(g),y=31-17.8*Math.cos(g);return `<circle cx='${f(x)}' cy='${f(y)}' r='${i%3?.9:1.9}' fill='${i%3?'#8aa0cc':'#e07a2c'}'/>`}).join('')+risco('M30.4 32L41 24.4','#9fb0d4',3,.6)+risco('M29.6 31L39.6 23.8','#26345f',2.8)+risco('M29.6 31V18.4','#26345f',2.4)+`<circle cx='29.6' cy='31' r='2.3' fill='${rad(['#ffb08c','#c33118'])}'/>`+brilho(21,18,8,3.6,.85,-42)},
};

// ---- desenhos ----
const I={
 ...I0,
 person:()=>I0.person(),
 arrow_back:()=>bola('verde',branco('M13 32L31 16V26.4H49V37.6H31V48Z')), chevron_left:()=>I.arrow_back(), chevron_right:()=>bola('verde',branco('M51 32L33 16V26.4H15V37.6H33V48Z')),
 keyboard_return(){const d='M5 38L25 19V30H36Q43 30 43 23V7L58 5V25Q58 45 38 45H25V57Z';return esp(d,'verde',2.4,1.6)+vol(d,'verde',{b:3.4})},
 add:()=>mais(30,31,26),
 check_circle(){const d='M5 35L16 25L26 36L47 6L59 14L28 57Z';return esp(d,'verde',2.4,1.6)+vol(d,'verde',{b:3.4})},
 warning(){const d='M25 8Q29 1.6 33 8L56 50Q59.4 57 52 57H6Q-1.4 57 2 50Z';return esp(d,'ouro',4,.8)+vol(d,'ouro',{b:3.6,s:.7})+`<path d='M25 20Q29 16.6 33 20L31.4 39Q29 41 26.6 39Z' fill='${lin(['#5a5a6a','#17171f'])}'/><circle cx='29' cy='47.4' r='3.6' fill='${rad(['#6a6a7a','#17171f'])}'/>`},
 info:()=>bola('azul',branco(el(32.6,17,4.4))+branco('M24 26H37V44H41.6V49.4H23.4V44H28V31.4H24Z')),
 sync:()=>giro('azul','verde'), refresh:()=>giro('verde','verde'),
 more_time:()=>relogio(27,29,24)+mais(46,46,13),
 hourglass_top(){const base=(y)=>`<path d='M9 ${y}v5q0 6 23 6t23 -6v-5Z' fill='${lin([T.couro[0],T.couro[1],T.couro[2],T.castanho[2]],{x1:0,y1:0,x2:1,y2:.1})}' stroke='#4e2a10' stroke-width='.8'/>`+vol(el(32,y,23,5.4),'couro',{b:1.8});
  return base(50)+vol('M15 9H49C49 24 37 26 36 31.4C37 37 49 39 49 51Q32 57 15 51C15 39 27 37 28 31.4C27 26 15 24 15 9Z','ceu',{b:3.6,f:2,s:.6,l:.9})+`<path d='M19 17Q32 21 45 17C43 25 35 26 33.4 31V42C39 43 45 46 46.4 51Q32 55.4 17.6 51C19 46 25 43 30.6 42V31C29 26 21 25 19 17Z' fill='${lin(['#ffe7a6','#f3b04a','#c9721a'])}'/><ellipse cx='32' cy='17' rx='13' ry='2.4' fill='#fff0bf'/>`+brilho(21.6,20,2.4,7,.9,-16)+brilho(22,45,2.2,5,.8,20)+base(7)},
 today:()=>folhinha(`<path d='M14 39L23 34L29.6 42.4L42 23L48.6 25L31 52Z' fill='#2c6a14' opacity='.3' filter='url(#m1)'/>`+vol('M13 38L19 32.8L26.8 41L39.6 22.6L46.4 25.4L28.4 51Z','verde',{b:2.4})),
 calendar_month:()=>folhinha([0,1,2].map(l=>[0,1,2,3,4].map(c=>{const x=12+c*7.4,y=30.4+l*8-c*1.05,q=l*5+c;return `<path d='M${f(x)} ${f(y)}l5.4 -.8v5.4l-5.4 .8Z' fill='${q===7?'#dd3a1c':c===4?'#f4b27a':'#a9b8ea'}' stroke='${q===7?'#7d1a12':'#7d8cc4'}' stroke-width='.5'/>`}).join('')).join('')),
 punch_clock(){const p='M8 9Q8 6 11 5.6L44 1.8Q47 1.6 47 4.4V53L8 58Z';return `<path d='M47 4L56 9V48L47 53Z' fill='${lin(['#98a4bd','#66728f'])}' stroke='#566180' stroke-width='.8'/>`+vol(p,'prata',{b:3})+relogio(26.6,22.6,15)+`<path d='M13 45L42 41.4V46L13 49.6Z' fill='#2b3350'/>`+vol('M17 46.8L38 44.2V58.4L17 61.4Z','ouro',{b:2,s:.4})+risco('M21 52.4L34 50.8M21 56.6L30 55.4','#a8701a',1.8)},
 fingerprint(){const p='M9 10Q9 6 13 5.4L43 1.8Q47 1.4 47 5.4V52Q47 55.4 43.6 56L13 60Q9 60.4 9 56.4Z';return esp(p,'prata',7,2.4)+vol(p,'prata',{b:3})+vol('M15 15Q15 12 18 11.6L38 9.2Q41 9 41 12V44Q41 47 38 47.4L18 50Q15 50.2 15 47.2Z','azul',{b:2.6,s:.8,l:.2,g:{x1:1,y1:1,x2:0,y2:0}})+risco('M20.6 41C22.4 37 21.4 33 21.4 29A6.8 7.4 0 0 1 35 27.4C35.2 33 35 37 33.6 42M28.2 28C28.4 35 28 40 26 44.6M18.6 32V27A9.8 10.4 0 0 1 35 18.4','#eaffff',2.3)},
 trip:()=>maleta('castanho','castanho',`<path d='M14 18.2L20 17.3V58.6L14 59.3ZM39 14.6L45 13.8V55.6L39 56.4Z' fill='${lin(['#f3c988','#b9722d'])}' stroke='#4e2a10' stroke-width='.7'/><path d='M15 33.4L19 32.8V38L15 38.6ZM40 30L44 29.4V34.6L40 35.2Z' fill='${lin(['#fffbd6','#d1901c'])}' stroke='#8f5c0c' stroke-width='.6'/>`+vol(el(29.6,37,7,7.6),'azul',{rad:1,b:1.8})+`<path d='M25 34Q29 30 31 33T27 38ZM31 39Q35 37 34.6 41T31 43Z' fill='#8fce4a'/>`),
 work_history:()=>maleta('laranja','castanho',`<path d='M5 24Q5 19.4 7.6 19L50.4 13Q53 12.8 53 17V31L5 38Z' fill='${lin(['#ffe2ac','#eb9c43','#cc6f1b'])}' stroke='#87400a' stroke-width='.8'/><path d='M22 32.8L30 31.6V38L22 39.2Z' fill='${lin(['#fffbd6','#d1901c'])}' stroke='#8f5c0c' stroke-width='.7'/>`)+relogio(45,45,14.6),
 medical_services:()=>maleta('vermelho','prata',vol(el(29,37,14.4,15.2),'papel',{b:2,s:.35})+vol(cruzD(29,37,10),'vermelho',{b:1.8})),
 coronavirus:()=>prancheta(grupo('matrix(1 -.14 0 1 0 4)',vol(cruzD(27,29,8.4),'vermelho',{b:1.8})+risco('M18.4 44H36M18.4 50H31','#a5bbe4',2.6))),
 overview:()=>prancheta(grupo('matrix(1 -.14 0 1 0 4)',[25,35,45].map(y=>chk(17,y)+risco(`M27 ${y}H37`,'#a5bbe4',2.6)).join(''))),
 account_circle(){const p='M4 17Q4 14.4 6.6 14L55 8Q57.6 7.8 57.6 10.4V46Q57.6 48.6 55 49L6.6 55.4Q4 55.6 4 53Z';return esp(p,'azul',2.6,2)+vol(p,'papel',{b:2,s:.35})+vol('M4 17Q4 14.4 6.6 14L55 8Q57.6 7.8 57.6 10.4V17.6L4 24.4Z','lilas',{b:1.8})+`<path d='M9 28L27.6 25.6V48.6L9 51Z' fill='${lin(['#f6fbff','#b9d3f4'])}' stroke='#7d97c9' stroke-width='.7'/>`+grupo('translate(9 27) scale(.3 .37)',I0.person())+risco('M33 28.4L51 26M33 35.4L51 33M33 42.4L44 41','#9db2e0',2.8)},
 'conta-login':()=>I0.person()+grupo('translate(27 29) scale(.56)',chave()),
 person_search:()=>I0.person()+lupa(),
 logout:()=>porta()+vol('M34 27.6L18.4 28V19L2 34.4L18.4 48V40L34 39Z','vermelho',{b:2.6}),
 lock(){const c='M9 30Q9 27.4 11.6 27L43 23.4Q45.6 23.2 45.6 26V53Q45.6 55.6 43 56L11.6 60.4Q9 60.6 9 58Z';return risco('M18 28V17A9.6 11 0 0 1 37 15.4V26','#566180',8,1)+risco('M18 28V17A9.6 11 0 0 1 37 15.4V26','#b4bed3',5.6)+risco('M16.8 27V17A10.4 11.4 0 0 1 33 7.6','#ffffff',1.8,.9)+`<path d='M45.4 24L54 28V52L45.4 56Z' fill='${lin(['#d1901c','#8f5c0c'])}' stroke='#8f5c0c' stroke-width='.8'/>`+vol(c,'ouro',{b:3.2})+`<path d='M27.4 34.6A4.2 4.4 0 0 1 30 42.4L31.6 50L23.6 51L25 43A4.2 4.4 0 0 1 27.4 34.6Z' fill='${lin(['#7a4d10','#2f1c04'])}'/>`},
 coffee:()=>risco('M20 14C15 10 24 7 20 2M31 13C26 9 35 6 31 1','#9fb0cf',4.4,.55)+risco('M20 14C15 10 24 7 20 2M31 13C26 9 35 6 31 1','#ffffff',2.6)+vol('M46 27Q61 25 60 36T44 48V42.6Q53.6 42 54 35.6T46 32.4Z','vermelho',{b:2})+vol('M5 23C5 42 9 58 27 58S49 42 49 23Z','vermelho',{b:5,f:2,g:{x1:0,y1:.1,x2:1,y2:.6}})+vol(el(27,23,22,7),'papel',{b:1.6})+vol(el(27,23.8,18.4,5),'castanho',{b:1.8,g:{x1:0,y1:0,x2:.8,y2:1}}),
 cake:()=>`<ellipse cx='32' cy='51' rx='30' ry='9.4' fill='${lin(['#fff','#cdd6e8','#8f9cba'])}' stroke='#7e8bab' stroke-width='.8'/>`+vol('M8 34V48Q8 57 32 57T56 48V34Z','couro',{b:4,f:2,g:{x1:0,y1:0,x2:1,y2:.3}})+`<path d='M8 43Q12 52.6 32 52.6T56 43V47Q52 56 32 56T8 47Z' fill='#fff6dc' opacity='.9'/>`+vol('M8 31Q8 22 32 22T56 31V37Q55 43 51 40.4Q48 38 46 43.4T39 43Q36 40 33 46T25 45Q22 40 18.6 43.6T12.4 40Q9 42 8 37Z','rosa',{b:3})+vol(el(32,30.4,23,7.4),'rosa',{b:2.4,rad:1})+[[19,30],[30,34.4],[45,31]].map(([x,y])=>vol(el(x,y,3,2.6),'vermelho',{rad:1,b:1.2})).join('')+vol('M29.4 12H34.6V29Q32 30.4 29.4 29Z','azul',{b:1.6,g:{x1:0,y1:0,x2:1,y2:0}})+`<path d='M32 1C37.6 7 36.4 11.6 32 11.6S26.4 7 32 1Z' fill='${rad(['#ffffff','#ffe25a','#f07a14'],{cx:.5,cy:.7,r:.7})}' stroke='#c7620f' stroke-width='.6'/>`,
 celebration:()=>risco('M31 24C27 15 37 13 32 3','#2e62c6',3.6)+risco('M31 23C27 15 36 13 31.6 4','#a9cbf7',1.3)+risco('M41 31C47 24 51 32 60 25','#3f8f1d',3.6)+risco('M41 30C47 23.4 51 31 59 24.6','#c8ec9a',1.3)+vol('M18 20L43 45L4 60Z','ouro',{b:3.4,g:{x1:.2,y1:.1,x2:.7,y2:.9}})+`<path d='M14 31.4L31 49.4L23 52.6L10.6 41ZM18 20L22 24L40 42L43 45L37.4 47.2L16 25Z' fill='#d8452a' opacity='.72'/>`+vol(`M18 20C23 15.6 33 22 38 28S47 41 43 45S31 42 25 35.4S14 24 18 20Z`,'castanho',{b:2,g:{x1:1,y1:1,x2:0,y2:0}})+[[45,9,'vermelho'],[22,8,'lilas'],[53,40,'ouro'],[55,14,'verde']].map(([x,y,t])=>vol(`M${x-3.4} ${y-1.6}L${x+1.6} ${y-3.6}L${x+3.6} ${y+1.6}L${x-1.4} ${y+3.6}Z`,t,{b:1.2})).join(''),
 beach_access:()=>vol('M2 55Q14 43 34 44.4T63 54Q56 62 32 62T2 55Z','ouro',{b:2.4,s:.4,l:.8})+vol('M31 12L34.4 11.4L42 51.6L38 52.4Z','papel',{b:1.2,s:.8})+grupo('rotate(-13 30 22)',vol('M2 31A28 26 0 0 1 58 31Q52.4 27 47.6 31Q43 27 39 31Q34.6 27 30 31Q25.4 27 21 31Q17 27 12.4 31Q7.6 27 2 31Z','vermelho',{b:4,f:2,s:.7})+`<path d='M30 5.4C22 11 20 20 21 31Q17 27 12.4 31C12 20 20 9 30 5.4ZM30 5.4C38 11 40 20 39 31Q43 27 47.6 31C48 20 40 9 30 5.4Z' fill='${lin(['#ffffff','#fbf3e6','#d9c5ba'])}' stroke='#c08a78' stroke-width='.5'/>`+brilho(18,16,7,3,.6,-42)+vol(el(30,5,2,2.2),'ouro',{b:.9,rad:1})),
 light_mode:()=>[...Array(12).keys()].map(i=>grupo(`rotate(${i*30} 32 32)`,vol(i%2?'M28.6 16L32 7L35.4 16Z':'M27.4 16L32 1L36.6 16Z','laranja',{b:1.6}))).join('')+vol(el(32,32,16.6),'ouro',{rad:1,b:4,f:2,l:.6})+brilho(27,24,7,4,.9,-30),
 dark_mode(){const d='M35 4A27 27 0 1 0 60 40A22 22 0 0 1 35 4Z';return esp(d,'ouro',1.8,1.4)+vol(d,'ouro',{b:4.4,f:2,s:.7})+[[46,16,7],[55,28,4]].map(([x,y,r])=>vol(`M${x} ${y-r}L${f(x+r*.28)} ${f(y-r*.28)}L${x+r} ${y}L${f(x+r*.28)} ${f(y+r*.28)}L${x} ${y+r}L${f(x-r*.28)} ${f(y+r*.28)}L${x-r} ${y}L${f(x-r*.28)} ${f(y-r*.28)}Z`,'azul',{b:1.4})).join('')},
 cloud:()=>nuvem(), cloud_sync:()=>nuvem()+grupo('translate(22 25) scale(.6)',giro('azul','verde')),
 contrast:()=>vol(el(32,32,28),'prata',{rad:1,b:4.4,f:2})+`<path d='M32 4A28 28 0 0 1 32 60Z' fill='${lin(['#5a617c','#20253a','#0e111d'])}'/>`+brilho(22,17,8,5,.8,-35)+brilho(44,16,6,3,.35,35),
 eco:()=>risco('M6 60C12 46 20 36 32 28','#2c6a14',4)+vol('M12 47C3 23 24 5 60 4C64 38 44 60 18 50C23 40 31 32 42 23C29 28 19 36 12 47Z','verde',{b:4,f:2,s:.65})+risco('M24 36L22 25M32 29L33 16M30 45L44 44M37 36L51 32','#4f9a26',1.2,.7),
 palette:()=>{const d='M33 7C51 5 62 16 61 29C60 41 50 41 44 41C37 41 36 46 39 50C42 56 37 59 30 58.6C13 57 2 46 3 32C4 18 17 8 33 7Z'+el(47,33,3.6,3);return esp(d,'couro',1.4,2.6)+vol(d,'couro',{b:3,s:.45})+[[17,24,'vermelho'],[30,17,'ouro'],[45,20,'verde'],[13,38,'azul'],[24,48,'lilas']].map(([x,y,t])=>vol(`M${x-6} ${y}Q${x-5} ${y-5} ${x} ${y-4.4}T${x+6} ${y-.6}Q${x+5.6} ${y+4.6} ${x+.6} ${y+4}T${x-6} ${y}Z`,t,{rad:1,b:1.6})+brilho(x-1.6,y-1.6,1.6,1,.9)).join('')},
 tune(){const p='M4 14Q4 11.4 6.6 11L52 5Q54.6 4.8 54.6 7.4V49Q54.6 51.6 52 52L6.6 58.6Q4 58.8 4 56.2Z';return esp(p,'prata',5,2)+vol(p,'prata',{b:3})+[[14.6,44,'vermelho'],[29,24,'verde'],[43.6,34,'azul']].map(([x,y,t])=>{const k=y-x*.13;return risco(`M${x} ${f(19-x*.13+2)}V${f(52-x*.13)}`,'#3d4662',3.4)+risco(`M${x+1.4} ${f(21.4-x*.13)}V${f(52-x*.13)}`,'#ffffff',.9,.8)+esp(`M${x-6} ${f(k)}L${x+6} ${f(k-1.6)}V${f(k+5.6)}L${x-6} ${f(k+7.2)}Z`,t,1.6,1)+vol(`M${x-6} ${f(k)}L${x+6} ${f(k-1.6)}V${f(k+5.6)}L${x-6} ${f(k+7.2)}Z`,t,{b:1.6})}).join('')},
 lapis:()=>grupo('rotate(45 32 32)',vol('M22 14H42V48H22Z','ouro',{b:3,s:.7,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M22 4Q32 -2 42 4V12H22Z','rosa',{b:2.4,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M22 11H42V17H22Z','aco',{b:1.4,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M22 48H42L32 66Z','pele',{b:2,g:{x1:0,y1:0,x2:1,y2:0}})+`<path d='M28 59H36L32 67Z' fill='#23243a'/>`),
 flag:()=>vol('M9 6H14.6V61Q11.8 62.6 9 61Z','prata',{b:1.8,s:.8,g:{x1:0,y1:0,x2:1,y2:0}})+vol('M14.6 9C24 1.6 35 16 60 6V36C38 46 26 30 14.6 39Z','vermelho',{b:3.4,f:2,s:.5,g:{x1:0,y1:0,x2:1,y2:.7}})+`<path d='M27 6.4C33 9 37 11 43 10.6V40.4C36 40 31 37 26 35.4Z' fill='#7d1a12' opacity='.22' filter='url(#m2)'/>`+vol(el(11.8,5.4,4.4),'ouro',{rad:1,b:1.6}),
 dashboard:()=>janela(grupo('matrix(1 -.13 0 1 0 1.2)',vol('M10 29H29V40H10Z','laranja',{b:1.6})+vol('M10 44H29V55H10Z','verde',{b:1.6})+vol('M33 29H50V55H33Z','lilas',{b:1.8}))),
 database:()=>[44,29.6,15].map((y,i)=>vol(`M6 ${y}V${y+8}Q6 ${y+17} 31 ${y+17}T56 ${y+8}V${y}Z`,'prata',{b:2.6,s:.7,g:{x1:0,y1:0,x2:1,y2:.1}})+vol(el(31,y,25,8.6),i===2?'ceu':'prata',{b:1.8,s:.4})+`<circle cx='46' cy='${y+10.6}' r='2' fill='${i===2?'#62c02c':'#f4a544'}' stroke='#3d4662' stroke-width='.6'/>`).join(''),
 download(){const d='M20 3H36V19H46L28 39L10 19H20Z';return bandeja()+esp(d,'azul',2.6,1)+vol(d,'azul',{b:2.8})}, upload(){const d='M20 40H36V23H46L28 3L10 23H20Z';return bandeja()+esp(d,'verde',2.6,1)+vol(d,'verde',{b:2.8})},
 notifications:()=>grupo('rotate(9 32 32)',vol(el(32,55,7,6),'ouro',{rad:1,b:2})+vol('M28 7Q28 2.4 32 2.4T36 7C47 10 50 20 50 30C50 40 54 44 59 49Q32 57 5 49C10 44 14 40 14 30C14 20 17 10 28 7Z','ouro',{b:5,f:2,s:.75,g:{x1:0,y1:.1,x2:1,y2:.6}})+risco('M11.6 44.6Q32 50.4 52.4 44.6','#8f5c0c',1.2,.7)+brilho(23,22,3.6,11,.85,12)),
};
const M=[1,2].map(k=>`<filter id='m${k}' x='-30%' y='-30%' width='160%' height='160%'><feGaussianBlur stdDeviation='${k==1?.75:1.7}'/></filter>`).join('');

const SVG={};for(const[k,d]of Object.entries(I)){n=0;defs='';const s=d();SVG[k]=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64' width='384' height='384'><defs>${defs}${M}<filter id='s' x='-20%' y='-20%' width='150%' height='150%'><feDropShadow dx='1.6' dy='2' stdDeviation='1.1' flood-color='#12131f' flood-opacity='.5'/></filter></defs><g filter='url(#s)' transform='translate(.6 .2) scale(.94)'>${s}</g></svg>`}

// ---- vetor → bitmap: média de 8x8, borda do objeto dura, nitidez alta. Roda dentro do navegador
const GRADES=[16,24,32,48];
const SO48=['schedule','monitoring','overview','calendar_month','today','savings','text_compare','upload','download','trip','cake','more_time','coronavirus','beach_access','refresh','flag','warning'];   // 48: janelas, barra de título dos cards e menu lateral
async function bitmaps(svgs,L){const V=8,Q=L*V,saida={};
 for(const[k,s]of Object.entries(svgs)){const im=new Image();im.src='data:image/svg+xml,'+encodeURIComponent(s);await im.decode();
  const c=document.createElement('canvas');c.width=c.height=Q;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,Q,Q);const p=x.getImageData(0,0,Q,Q).data,b=new Float64Array(L*L*4);
  for(let j=0;j<Q;j++)for(let i=0;i<Q;i++){const o=(j*Q+i)*4,d=((j/V|0)*L+(i/V|0))*4,a=p[o+3];b[d]+=p[o]*a;b[d+1]+=p[o+1]*a;b[d+2]+=p[o+2]*a;b[d+3]+=a}
  for(let i=0;i<b.length;i+=4){const a=b[i+3]||1;b[i]/=a;b[i+1]/=a;b[i+2]/=a;b[i+3]/=V*V}
  const r=x.createImageData(L,L),g=[1,2,1,2,4,2,1,2,1];
  for(let j=0;j<L;j++)for(let i=0;i<L;i++){const d=(j*L+i)*4,a=b[d+3];
   for(let q=0;q<3;q++){let s=0,w=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=i+u,Y=j+v;if(X<0||Y<0||X>=L||Y>=L)continue;const e=(Y*L+X)*4,m=g[(v+1)*3+u+1]*b[e+3];s+=b[e+q]*m;w+=m}const m=w?s/w:0;r.data[d+q]=Math.round((b[d+q]+(b[d+q]-m)*1.1)/8)*8}
   r.data[d+3]=a>150?(a-150)*2.2+150:a}
  c.width=c.height=L;x.putImageData(r,0,0);saida[k]=c.toDataURL('image/webp',1)}
 return saida}
const nav=['/opt/microsoft/msedge/msedge','/usr/bin/microsoft-edge','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);if(!nav)throw Error('preciso do Edge ou do Chrome para gerar os bitmaps');
const dir=mkdtempSync(join(tmpdir(),'icones-aero-'));let B;
try{writeFileSync(join(dir,'i.html'),`<!doctype html><meta charset=utf8><body><script>${bitmaps};const S=${JSON.stringify(SVG).replace(/</g,'\\u003c')};Promise.all(${JSON.stringify(GRADES)}.map(L=>bitmaps(S,L))).then(r=>{document.body.innerHTML='<pre>'+JSON.stringify(r)+'</pre>'},e=>{document.body.innerHTML='ERRO '+e})</script>`);
 const dom=execFileSync(nav,['--headless=new','--disable-gpu','--no-first-run','--user-data-dir='+join(dir,'p'),'--virtual-time-budget=60000','--dump-dom','file://'+join(dir,'i.html')],{encoding:'utf8',maxBuffer:1<<26,stdio:['ignore','pipe','ignore'],timeout:90000});
 const m=dom.match(/<pre>(.*?)<\/pre>/s);if(!m)throw Error('o navegador não devolveu os bitmaps: '+dom.slice(-300));B=JSON.parse(m[1])}finally{rmSync(dir,{recursive:true,force:true})}

// ---- CSS ----
const NO_LUGAR = { lapis: '.punch-slot.manual', 'conta-login': '.ms#acctIco[data-ic="login"]' };   // mesmo ícone com outro desenho em um lugar específico
const NO_GEL = ['add', 'settings'];   // aparecem coloridos também dentro dos botões gel (os outros viram glifo branco)
const A = '[data-theme="aero"][data-aero="classico"]', GEL = ':is(.btn-primary, .btn-add, .brand, .btn-config.active)';
const nomes = Object.keys(SVG), com = nomes.filter((k) => !NO_LUGAR[k]);
let css = `/* GERADO por \`npm run icons-aero\` (scripts/icones-aero.mjs) — não editar à mão.
   Temas Aero: ícones autorais no lugar do glifo da fonte. --i16/24/32/48 são as grades; 19c-aero-icones.css escolhe
   a de cada lugar por --img e --tam (sem escolha: 16). O desenho já traz a própria sombra, daí o filter: none. */
${A} .ms:is(${com.map((k) => `[data-ic="${k}"]`).join(', ')}), ${A} ${GEL} .ms:is(${NO_GEL.map((k) => `[data-ic="${k}"]`).join(', ')}) {
  background: var(--img, var(--i16)) center / var(--tam, 16px) var(--tam, 16px) no-repeat; -webkit-background-clip: border-box; background-clip: border-box;
  color: transparent; -webkit-text-fill-color: transparent; -webkit-text-stroke: 0; filter: none; }
`;
for (const k of nomes) css += `${A} ${NO_LUGAR[k] || `.ms[data-ic="${k}"]`} { ${GRADES.map((L, i) => (L === 48 && !SO48.includes(k) ? '' : `--i${L}: url("${B[i][k]}"); `)).join('')}}\n`;
writeFileSync(resolve(import.meta.dirname, '..', 'src', 'styles', '16-icones-aero.css'), css);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(B));
console.log(`${nomes.length} ícones · ${(css.length / 1024).toFixed(1)} KB`);
