// Baixa as fontes do Google para src/fonts (só o necessário) e gera src/styles/12-fontes.css.
// Rode de novo (npm run fonts) ao usar um ícone novo. O build em si não precisa de internet.
//
//  - Material Symbols Rounded: só os ícones que aparecem em src/ e só o eixo FILL (0..1);
//    peso 400, grade 0 e tamanho óptico 24 são os únicos usados no CSS.
//  - Roboto Flex: subconjunto "latin" (cobre português), eixos opsz 8..144 e wght 300..800.
//  - Open Sans: subconjunto "latin", wght 300..800 — fonte humanista do tema Frutiger Aero (mesmo
//    desenhista da Segoe UI do Vista/7; Segoe/Frutiger/Myriad não podem ser embutidas).
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { resolve, extname } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const SRC = resolve(ROOT, 'src');
const FONTS = resolve(SRC, 'fonts');
// woff2 só é servido para navegadores modernos
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
const CODEPOINTS = 'https://raw.githubusercontent.com/google/material-design-icons/master/variablefont/' +
  'MaterialSymbolsRounded%5BFILL%2CGRAD%2Copsz%2Cwght%5D.codepoints';
// ícones cujo nome é montado no JS de um jeito que a busca abaixo não enxerga
const EXTRAS = [];

async function get(url, as = 'text') {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} em ${url}`);
  return as === 'buf' ? Buffer.from(await r.arrayBuffer()) : r.text();
}
function arquivos(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = resolve(dir, f);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}
// pega a 1ª url woff2 do bloco @font-face cujo comentário é `subset` (ou o único bloco)
function fontFace(css, subset) {
  const blocos = [...css.matchAll(/(?:\/\* ([\w-]+) \*\/\s*)?@font-face\s*{([^}]*)}/g)];
  const b = subset ? blocos.find((m) => m[1] === subset) : blocos[0];
  if (!b) throw new Error('bloco @font-face não encontrado' + (subset ? ` (${subset})` : ''));
  const url = b[2].match(/url\((https:[^)]+)\)/)[1];
  const range = (b[2].match(/unicode-range:\s*([^;]+);/) || [])[1];
  return { url, range };
}

// ---- ícones ----
const oficiais = new Set((await get(CODEPOINTS)).split('\n').map((l) => l.split(' ')[0]).filter(Boolean));
const texto = arquivos(SRC).filter((f) => ['.html', '.js', '.css'].includes(extname(f)))
  .map((f) => readFileSync(f, 'utf8')).join('\n');
// palavras entre aspas ou entre tags que são nomes de ícone; algum falso positivo só custa poucos bytes
const icones = [...new Set([...texto.matchAll(/['">]([a-z][a-z0-9_]{1,40})['"<]/g)].map((m) => m[1]))]
  .filter((n) => oficiais.has(n)).concat(EXTRAS).sort();
const cssIcones = await get('https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:' +
  'opsz,wght,FILL,GRAD@24,400,0..1,0&icon_names=' + icones.join(','));
const ic = fontFace(cssIcones);
mkdirSync(FONTS, { recursive: true });
const icBuf = await get(ic.url, 'buf');
writeFileSync(resolve(FONTS, 'material-symbols-rounded.woff2'), icBuf);
writeFileSync(resolve(FONTS, 'icones.txt'), icones.join('\n') + '\n');

// ---- Roboto Flex ----
const cssRoboto = await get('https://fonts.googleapis.com/css2?family=Roboto+Flex:opsz,wght@8..144,300..800');
const rf = fontFace(cssRoboto, 'latin');
const rfBuf = await get(rf.url, 'buf');
writeFileSync(resolve(FONTS, 'roboto-flex-latin.woff2'), rfBuf);

// ---- Open Sans (tema Aero) ----
const cssOpen = await get('https://fonts.googleapis.com/css2?family=Open+Sans:wght@300..800');
const os = fontFace(cssOpen, 'latin');
const osBuf = await get(os.url, 'buf');
writeFileSync(resolve(FONTS, 'open-sans-latin.woff2'), osBuf);

writeFileSync(resolve(SRC, 'styles', '12-fontes.css'), `/* GERADO por \`npm run fonts\` (scripts/fontes.mjs) — não editar à mão.
   Fontes embutidas no build: funcionam offline e sem depender do Google. */
@font-face {
  font-family: 'Roboto Flex';
  font-style: normal;
  font-weight: 300 800;
  font-stretch: 100%;
  font-display: swap;
  src: url('../fonts/roboto-flex-latin.woff2') format('woff2');
  unicode-range: ${rf.range};
}
/* Open Sans: fonte humanista do tema Aero (no lugar da Segoe UI / Frutiger) */
@font-face {
  font-family: 'Open Sans';
  font-style: normal;
  font-weight: 300 800;
  font-stretch: 100%;
  font-display: swap;
  src: url('../fonts/open-sans-latin.woff2') format('woff2');
  unicode-range: ${os.range};
}
/* ${icones.length} ícones (lista em src/fonts/icones.txt) */
@font-face {
  font-family: 'Material Symbols Rounded';
  font-style: normal;
  font-weight: 400;
  font-display: block;
  src: url('../fonts/material-symbols-rounded.woff2') format('woff2');
}
`);
console.log(`${icones.length} ícones: ${(icBuf.length / 1024).toFixed(1)} KB · Roboto Flex latin: ${(rfBuf.length / 1024).toFixed(1)} KB · Open Sans latin: ${(osBuf.length / 1024).toFixed(1)} KB`);
