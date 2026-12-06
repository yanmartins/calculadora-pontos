// Ícones do Windows XP para o tema Frutiger Aero, tirados do "Windows XP High Resolution Icon Pack"
// (March Mountain; ver src/icons/xp/LEIA-ME.txt). Só se usam ícones desse pacote (exceto as setas verdes enviadas pelo usuário; ver o LEIA-ME): nada desenhado à mão.
// Cada src/icons/xp/<nome>.png (64x64) substitui o ícone <nome> do Material Symbols no tema Aero.
// Gera src/styles/16-icones-xp.css com cada PNG embutido (data URI). Rode de novo (npm run icons-xp)
// depois de pôr, trocar ou tirar um PNG. O build não depende disto.
//
// Para trocar um ícone: reduza o PNG do pacote (1024x1024) para 64x64 e salve com o nome do ícone do
// Material que ele substitui (o texto dentro do <span class="ms">, ex.: savings.png).
// Cada .ms ganha data-ic="<nome do ícone>" (src/js/22-icones-xp.js); ícone sem PNG segue o glifo da fonte.
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const PASTA = resolve(import.meta.dirname, '..', 'src', 'icons', 'xp');
// o PNG já traz a própria sombra, então sem o drop-shadow do tema
const BASE = '-webkit-background-clip: border-box; background-clip: border-box; background-position: center; background-size: 100% 100%; background-repeat: no-repeat; color: transparent; -webkit-text-fill-color: transparent; -webkit-text-stroke: 0; filter: none;';
// Exceções por lugar: quando o mesmo ícone do Material aparece em vários pontos e um deles deve ter outro
// desenho. Arquivo (sem .png) → seletor do elemento .ms naquele lugar (o id vence a regra geral do nome).
const NO_LUGAR = {
  'conta-login': '.ms#acctIco[data-ic="login"]', // botão de login do topo (a Entrada do Registro segue com login.png)
};
// Ícones que aparecem com o PNG também dentro dos botões gel (lá os outros viram glifo branco; ver 17-tema-aero-classico.css)
const NO_GEL = ['add', 'settings'];
const GEL = ':is(.btn-primary, .btn-add, .brand, .btn-config.active)';
const nomes = readdirSync(PASTA).filter((f) => f.endsWith('.png')).map((f) => f.slice(0, -4)).sort();
let css = `/* GERADO por \`npm run icons-xp\` (scripts/icones-xp.mjs) — não editar à mão.
   Tema Aero: ícones do Windows XP (src/icons/xp/) no lugar do glifo da fonte. */
`;
for (const nome of nomes) {
  const b64 = readFileSync(resolve(PASTA, `${nome}.png`)).toString('base64');
  const sel = NO_LUGAR[nome] || `.ms[data-ic="${nome}"]`;
  const gel = NO_GEL.includes(nome) ? `, [data-theme="aero"][data-aero="classico"] ${GEL} ${sel}` : '';
  css += `[data-theme="aero"][data-aero="classico"] ${sel}${gel} { background-image: url("data:image/png;base64,${b64}"); ${BASE} }\n`;
}
writeFileSync(resolve(import.meta.dirname, '..', 'src', 'styles', '16-icones-xp.css'), css);
console.log(`${nomes.length} ícones XP · ${(css.length / 1024).toFixed(1)} KB`);
