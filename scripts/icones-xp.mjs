// Ícones multicoloridos estilo Windows XP para o tema Frutiger Aero: cores chapadas, contorno escuro
// e sem antialiasing (crispEdges) — o leve serrilhado de pixel dos ícones do XP.
// Gera src/styles/16-icones-xp.css com cada ícone como SVG embutido (data URI).
// Rode de novo (npm run icons-xp) depois de mexer num desenho. O build não depende disto.
//
// Cada .ms ganha data-ic="<nome do ícone>" (src/js/22-icones-xp.js); no tema Aero, os nomes
// abaixo trocam o glifo da fonte pelo desenho. Ícone sem desenho aqui segue o glifo com brilho.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const O = '#1e3a5f'; // contorno escuro, marca do XP
const G = { // planos: só um leve degradê de 2 tons, como o XP (sem reflexo de vidro)
  gB: ['#6fb6f2', '#2f7fd6'], gG: ['#8fd25a', '#4ea52a'], gR: ['#f2705a', '#cf3420'],
  gY: ['#ffe066', '#f5b800'], gO: ['#ffb04d', '#ee8410'], gW: ['#ffffff', '#e8eef5'],
  gS: ['#e6ebf1', '#a9b6c6'], gP: ['#ffb6d6', '#f07cb0'], gBr: ['#cf8f4c', '#9c5a22'],
  gT: ['#d9f3ff', '#a8dcf2'], gK: ['#ffe0c4', '#f3bb8c'],
};
function defs(body) {
  const used = Object.keys(G).filter((k) => body.includes(`url(#${k})`));
  return (used.length || body.includes('#hl') ? '<defs>' : '') +
    used.map((k) => `<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${G[k][0]}"/><stop offset="1" stop-color="${G[k][1]}"/></linearGradient>`).join('') +
    (body.includes('#hl') ? '<linearGradient id="hl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' : '') +
    (used.length || body.includes('#hl') ? '</defs>' : '');
}
const s = `stroke="${O}" stroke-width=".9" stroke-linejoin="round"`;
// reaproveitáveis
const relogio = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#gB)" ${s}/><circle cx="${cx}" cy="${cy}" r="${r * .76}" fill="url(#gW)" stroke="#2b5d9c" stroke-width=".6"/>` +
  `<path d="M${cx} ${cy - r * .68}v${r * .16}M${cx + r * .68} ${cy}h-${r * .16}M${cx} ${cy + r * .68}v-${r * .16}M${cx - r * .68} ${cy}h${r * .16}" stroke="${O}" stroke-width="1"/>` +
  `<path d="M${cx} ${cy}V${cy - r * .48}M${cx} ${cy}l${r * .32} ${r * .2}" stroke="${O}" stroke-width="1.5" stroke-linecap="round" fill="none"/>` +
  `<path d="M${cx} ${cy}l-${r * .25} ${r * .38}" stroke="#e8412c" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r=".9" fill="${O}"/>` +
  `<ellipse cx="${cx}" cy="${cy - r * .45}" rx="${r * .55}" ry="${r * .28}" fill="url(#hl)"/>`;
const pagina = (x, y, w, h) => `<path d="M${x} ${y}h${w - 4}l4 4v${h - 4}h-${w}z" fill="url(#gW)" ${s}/><path d="M${x + w - 4} ${y}v4h4" fill="#cfd9e6" ${s}/>`;
const seta = (d, grad) => `<path d="${d}" fill="${grad}" ${s}/>`;
const calendario = (miolo) => `<rect x="3" y="4.5" width="18" height="16.5" rx="2" fill="url(#gW)" ${s}/><path d="M3 9.5V6.5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3z" fill="url(#gR)" ${s}/>` +
  `<rect x="6.5" y="2.5" width="2" height="4.5" rx="1" fill="url(#gS)" ${s}/><rect x="15.5" y="2.5" width="2" height="4.5" rx="1" fill="url(#gS)" ${s}/>` + miolo;
const porta = `<rect x="11" y="3" width="9" height="18" rx="1" fill="url(#gBr)" ${s}/><rect x="12.5" y="4.5" width="6" height="15" rx=".5" fill="none" stroke="#e8b27a" stroke-width=".6"/><circle cx="13.7" cy="12" r=".9" fill="url(#gY)" stroke="${O}" stroke-width=".5"/>`;
const setasCirc = (g) => `<path d="M5 11a7 7 0 0 1 12.3-4.6" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/><path d="M5 11a7 7 0 0 1 12.3-4.6" fill="none" stroke="url(#${g})" stroke-width="2.4" stroke-linecap="round"/>` +
  `<path d="M14.5 3.5l5.5.5-.8 5.6z" fill="url(#${g})" ${s}/>` +
  `<path d="M19 13a7 7 0 0 1-12.3 4.6" fill="none" stroke="${O}" stroke-width="4" stroke-linecap="round"/><path d="M19 13a7 7 0 0 1-12.3 4.6" fill="none" stroke="url(#${g})" stroke-width="2.4" stroke-linecap="round"/>` +
  `<path d="M9.5 20.5L4 20l.8-5.6z" fill="url(#${g})" ${s}/>`;

const ICONES = {
  schedule: relogio(12, 12, 10),
  punch_clock: `<rect x="4" y="2.5" width="16" height="19" rx="2.5" fill="url(#gS)" ${s}/>` + relogio(12, 10, 6) +
    `<rect x="7.5" y="17" width="9" height="2" rx="1" fill="${O}"/><rect x="9" y="15.5" width="6" height="3" fill="url(#gG)" ${s}/>`,
  today: calendario(`<rect x="10" y="12" width="5" height="5" rx="1" fill="url(#gB)" ${s}/>`),
  calendar_month: calendario([0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${6 + c * 4.5}" y="${11.3 + r * 3.1}" width="3" height="2.2" rx=".5" fill="${r === 1 && c === 1 ? 'url(#gB)' : '#9fb3c8'}"/>`).join('')).join('')),
  savings: `<circle cx="12" cy="4.6" r="2.6" fill="url(#gY)" stroke="#9a6200" stroke-width=".8"/><path d="M5.5 18.5v2.2h2.4v-2M14 18.5v2.2h2.4v-2" fill="url(#gP)" ${s}/>` +
    `<ellipse cx="11.5" cy="13.2" rx="8" ry="6.2" fill="url(#gP)" ${s}/><path d="M7 8.6L6 5.6l3.4 1.9" fill="url(#gP)" ${s}/>` +
    `<ellipse cx="19.4" cy="13.4" rx="1.7" ry="2" fill="#ffb3d1" ${s}/><circle cx="15.6" cy="11.4" r=".9" fill="${O}"/><path d="M9.5 8h4" stroke="${O}" stroke-width="1.2" stroke-linecap="round"/>` +
    `<ellipse cx="10.5" cy="9.8" rx="5" ry="2" fill="url(#hl)"/>`,
  flag: `<path d="M6 4h12l-2.8 4L18 12H6z" fill="url(#gR)" ${s}/><path d="M6.5 5h10" stroke="#fff" stroke-opacity=".6" stroke-width="1"/>` +
    `<rect x="4" y="3" width="2" height="19" rx="1" fill="url(#gS)" ${s}/><circle cx="5" cy="2.6" r="1.6" fill="url(#gY)" ${s}/>`,
  refresh: setasCirc('gG'),
  sync: setasCirc('gB'),
  trip: `<path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" fill="none" stroke="${O}" stroke-width="2.2"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" fill="none" stroke="url(#gS)" stroke-width="1.1"/>` +
    `<rect x="3" y="7" width="18" height="13.5" rx="2" fill="url(#gO)" ${s}/><path d="M7.5 7v13.5M16.5 7v13.5" stroke="#8a4a00" stroke-width="1.4"/>` +
    `<rect x="3.5" y="7.5" width="17" height="4" rx="1.5" fill="url(#hl)"/><circle cx="12" cy="15" r="1.8" fill="url(#gB)" ${s}/>`,
  cake: `<ellipse cx="12" cy="20" rx="9.5" ry="2" fill="url(#gS)" ${s}/><rect x="4.5" y="11" width="15" height="8.5" rx="1.5" fill="url(#gP)" ${s}/>` +
    `<path d="M4.5 13c1.5 1.6 2.5 1.6 3.7 0s2.5-1.6 3.8 0 2.5 1.6 3.7 0 2.4-1.6 3.8 0v-.5a1.5 1.5 0 0 0-1.5-1.5h-12a1.5 1.5 0 0 0-1.5 1.5z" fill="#fff" ${s}/>` +
    `<rect x="11" y="5.5" width="2" height="5.5" fill="url(#gB)" ${s}/><path d="M12 1.5c1.6 1.8 1.6 3.4 0 4-1.6-.6-1.6-2.2 0-4z" fill="url(#gY)" stroke="#c45a00" stroke-width=".6"/>`,
  more_time: relogio(10.5, 11, 8.5) + `<circle cx="18" cy="18" r="4.6" fill="url(#gG)" ${s}/><path d="M18 15.6v4.8M15.6 18h4.8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`,
  beach_access: `<path d="M12 11v8.5a2 2 0 0 1-4 0" fill="none" stroke="${O}" stroke-width="2.4" stroke-linecap="round"/><path d="M12 11v8.5a2 2 0 0 1-4 0" fill="none" stroke="url(#gBr)" stroke-width="1.2" stroke-linecap="round"/>` +
    `<path d="M2.5 11.5a9.5 8 0 0 1 19 0c-1.6-1-3.2-1-4.8 0-1.6-1-3.1-1-4.7 0-1.6-1-3.1-1-4.7 0-1.6-1-3.2-1-4.8 0z" fill="url(#gR)" ${s}/>` +
    `<path d="M12 3.6c-2 2-2.4 5-2.4 7.4 1 .5 1.6.5 2.4 0 .8.5 1.4.5 2.4 0 0-2.4-.4-5.4-2.4-7.4z" fill="#fff"/><path d="M5 8a8 5 0 0 1 14 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>`,
  coronavirus: pagina(4, 2.5, 16, 19) + `<path d="M10.5 9.5h3v3h3v3h-3v3h-3v-3h-3v-3h3z" fill="url(#gR)" ${s}/><path d="M7 6h6" stroke="#9fb3c8" stroke-width="1.2"/>`,
  medical_services: `<path d="M9 6V4.5h6V6" fill="none" stroke="${O}" stroke-width="1.6"/><rect x="2.5" y="6" width="19" height="14.5" rx="2.5" fill="url(#gR)" ${s}/>` +
    `<path d="M10.3 9.5h3.4v3h3v3.4h-3v3h-3.4v-3h-3v-3.4h3z" fill="#fff" ${s}/><rect x="3" y="6.5" width="18" height="4.5" rx="2" fill="url(#hl)"/>`,
  monitoring: `<rect x="2.5" y="3" width="19" height="18" rx="2" fill="url(#gW)" ${s}/><path d="M5.5 18.5h13" stroke="${O}" stroke-width="1"/>` +
    `<rect x="6" y="11" width="3" height="7.5" fill="url(#gB)" ${s}/><rect x="10.5" y="6.5" width="3" height="12" fill="url(#gG)" ${s}/><rect x="15" y="9" width="3" height="9.5" fill="url(#gO)" ${s}/>`,
  overview: `<circle cx="12" cy="12" r="9.5" fill="url(#gB)" ${s}/><path d="M12 12V2.5a9.5 9.5 0 0 1 9.2 11.8z" fill="url(#gG)" ${s}/><path d="M12 12l9.2 2.3a9.5 9.5 0 0 1-6.4 6.7z" fill="url(#gO)" ${s}/>` +
    `<ellipse cx="11" cy="7" rx="6.5" ry="3.2" fill="url(#hl)"/>`,
  cloud: `<path d="M7 19.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4-1.3A4.6 4.6 0 0 1 17.5 19.5z" fill="url(#gT)" ${s}/><ellipse cx="11" cy="10.5" rx="5.5" ry="2.8" fill="url(#hl)"/>`,
  settings: `<circle cx="12" cy="12" r="8.4" fill="none" stroke="${O}" stroke-width="4.6" stroke-dasharray="3.3 3.3"/><circle cx="12" cy="12" r="8.4" fill="none" stroke="url(#gS)" stroke-width="3.2" stroke-dasharray="2.6 4"/>` +
    `<circle cx="12" cy="12" r="6.8" fill="url(#gS)" ${s}/><circle cx="12" cy="12" r="2.8" fill="url(#gB)" ${s}/><ellipse cx="12" cy="8.6" rx="4.4" ry="2" fill="url(#hl)"/>`,
  text_compare: pagina(2.5, 2, 12, 15) + pagina(8.5, 7, 13, 15) + `<path d="M11 13h7M11 15.5h7M11 18h5" stroke="#3a86d8" stroke-width="1.1"/><path d="M5 7h5M5 9.5h5" stroke="#9fb3c8" stroke-width="1"/>`,
  login: porta + seta('M2 10.2h6V7.5l5 4.5-5 4.5v-2.7H2z', 'url(#gG)'),
  logout: porta + seta('M13 10.2H7V7.5L2 12l5 4.5v-2.7h6z', 'url(#gR)'),
  keyboard_return: `<path d="M19 4v7a3 3 0 0 1-3 3H8" fill="none" stroke="${O}" stroke-width="4.6" stroke-linejoin="round"/><path d="M19 4v7a3 3 0 0 1-3 3H8" fill="none" stroke="url(#gG)" stroke-width="3" stroke-linejoin="round"/>` +
    seta('M9.5 8.5L3.5 14l6 5.5z', 'url(#gG)'),
  restaurant: `<path d="M7 2.5v6M5 2.5v5a2 2 0 0 0 4 0v-5" fill="none" stroke="${O}" stroke-width="2.2" stroke-linecap="round"/><path d="M7 2.5v6M5 2.5v5a2 2 0 0 0 4 0v-5" fill="none" stroke="url(#gS)" stroke-width="1" stroke-linecap="round"/>` +
    `<rect x="6" y="9" width="2" height="12.5" rx="1" fill="url(#gS)" ${s}/>` +
    `<path d="M16.5 2.5c2.5 1.5 3 6 2.5 9h-3z" fill="url(#gS)" ${s}/><rect x="15.5" y="11" width="2" height="10.5" rx="1" fill="url(#gBr)" ${s}/>`,
  coffee: `<path d="M9 2.5c-1 1.2 1 2 0 3.3M13 2.5c-1 1.2 1 2 0 3.3" fill="none" stroke="#9fb3c8" stroke-width="1" stroke-linecap="round"/>` +
    `<path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" fill="none" stroke="${O}" stroke-width="2.4"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17" fill="none" stroke="url(#gW)" stroke-width="1"/>` +
    `<path d="M4 7.5h13v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="url(#gW)" ${s}/><ellipse cx="10.5" cy="8.3" rx="6" ry="1.2" fill="url(#gBr)"/><path d="M4.5 11h12" stroke="#3a86d8" stroke-width="1.4"/>`,
  hourglass_top: `<rect x="4.5" y="2" width="15" height="2.8" rx="1" fill="url(#gBr)" ${s}/><rect x="4.5" y="19.2" width="15" height="2.8" rx="1" fill="url(#gBr)" ${s}/>` +
    `<path d="M6.5 4.8h11c0 4-3.2 5.6-3.2 7.2s3.2 3.2 3.2 7.2h-11c0-4 3.2-5.6 3.2-7.2S6.5 8.8 6.5 4.8z" fill="url(#gT)" fill-opacity=".7" ${s}/>` +
    `<path d="M8 6.5h8c-.6 2.4-3 3.4-4 5-1-1.6-3.4-2.6-4-5z" fill="url(#gY)"/><path d="M9.5 19.2c.5-1.4 1.5-2 2.5-2s2 .6 2.5 2z" fill="url(#gY)"/>`,
  celebration: `<path d="M3 21l4.5-12.5 8 8z" fill="url(#gY)" ${s}/><path d="M5.2 15l3.8 3.8M6.5 11.5l6 6" stroke="#e8412c" stroke-width="1.3"/>` +
    `<circle cx="15" cy="4" r="1.3" fill="#e8412c"/><circle cx="20" cy="8" r="1.3" fill="#3a86d8"/><circle cx="18.5" cy="13.5" r="1.1" fill="#74c93e"/><circle cx="11" cy="3.5" r="1" fill="#ff9cc8"/>` +
    `<path d="M12.5 9.5c1.5-2 1.5-4.5 3.5-5.5M14.5 11.5c2-1 4.5-.5 6-2" fill="none" stroke="#7a4cd8" stroke-width="1.2" stroke-linecap="round"/>`,
  warning: `<path d="M12 2.5L22 20.5H2z" fill="url(#gY)" stroke="${O}" stroke-width="1" stroke-linejoin="round"/><path d="M12 8.5v6" stroke="#1a1a1a" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.3" fill="#1a1a1a"/>`,
  check_circle: `<circle cx="12" cy="12" r="10" fill="url(#gG)" ${s}/><path d="M7 12.4l3.3 3.3L17.2 8.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="12" cy="7" rx="6.5" ry="3" fill="url(#hl)"/>`,
  light_mode: `<g stroke="${O}" stroke-width=".8" fill="url(#gO)">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 12 12)" d="M12 .8l1.8 4h-3.6z"/>`).join('')}</g>` +
    `<circle cx="12" cy="12" r="6" fill="url(#gY)" ${s}/><ellipse cx="12" cy="9.5" rx="3.6" ry="2" fill="url(#hl)"/>`,
  dark_mode: `<path d="M15.5 3a9 9 0 1 0 5.5 13.5A7.5 7.5 0 0 1 15.5 3z" fill="url(#gY)" ${s}/><circle cx="18" cy="6" r=".9" fill="#ffd53d"/><circle cx="21" cy="10" r=".6" fill="#ffd53d"/>`,
  contrast: `<circle cx="12" cy="12" r="9.5" fill="url(#gW)" ${s}/><path d="M12 2.5a9.5 9.5 0 0 1 0 19z" fill="#1e2a3a"/><circle cx="12" cy="12" r="9.5" fill="none" ${s}/>`,
  person: `<path d="M3.5 21.5c0-4.5 3.8-7 8.5-7s8.5 2.5 8.5 7z" fill="url(#gB)" ${s}/><circle cx="12" cy="8" r="4.8" fill="url(#gK)" ${s}/><path d="M7.4 7.2c.6-3 2.4-4.2 4.6-4.2s4 1.2 4.6 4.2c-1.5-1-3-1.4-4.6-1.4S8.9 6.2 7.4 7.2z" fill="url(#gBr)" ${s}/>`,
  lock: `<path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="${O}" stroke-width="3.2"/><path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="url(#gS)" stroke-width="1.8"/>` +
    `<rect x="4.5" y="10.5" width="15" height="11" rx="2" fill="url(#gY)" ${s}/><circle cx="12" cy="15" r="1.6" fill="${O}"/><path d="M12 15v3.2" stroke="${O}" stroke-width="1.4"/>`,
  download: `<path d="M3 15v4.5a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="${O}" stroke-width="3"/><path d="M3 15v4.5a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="url(#gS)" stroke-width="1.6"/>` +
    seta('M9.5 2.5h5v7h3.5L12 16 6 9.5h3.5z', 'url(#gG)'),
  upload: `<path d="M3 15v4.5a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="${O}" stroke-width="3"/><path d="M3 15v4.5a1.5 1.5 0 0 0 1.5 1.5h15a1.5 1.5 0 0 0 1.5-1.5V15" fill="none" stroke="url(#gS)" stroke-width="1.6"/>` +
    seta('M9.5 16h5V9h3.5L12 2.5 6 9h3.5z', 'url(#gB)'),
};

// sem os reflexos de vidro: o XP é plano
for (const k of Object.keys(ICONES)) ICONES[k] = ICONES[k].replace(/<(ellipse|rect)[^>]*url\(#hl\)[^>]*\/>/g, '');
const uri = (svg) => 'data:image/svg+xml,' + svg.replace(/"/g, "'").replace(/[<>#%\n]/g, (c) => encodeURIComponent(c));
let css = `/* GERADO por \`npm run icons-xp\` (scripts/icones-xp.mjs) — não editar à mão.
   Tema Aero: ícones multicoloridos estilo Windows XP no lugar do glifo da fonte. */
`;
const BASE = '-webkit-background-clip: border-box; background-clip: border-box; background-position: center; background-size: 100% 100%; background-repeat: no-repeat; color: transparent; -webkit-text-fill-color: transparent; -webkit-text-stroke: 0;';
for (const [nome, corpo] of Object.entries(ICONES)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" shape-rendering="crispEdges">${defs(corpo)}${corpo}</svg>`;
  css += `[data-theme="aero"] .ms[data-ic="${nome}"] { background-image: url("${uri(svg)}"); ${BASE} }\n`;
}
writeFileSync(resolve(import.meta.dirname, '..', 'src', 'styles', '16-icones-xp.css'), css);
console.log(`${Object.keys(ICONES).length} ícones XP · ${(css.length / 1024).toFixed(1)} KB`);
