// Papéis de parede do Windows XP para o tema Frutiger Aero (ver src/wallpapers/xp/LEIA-ME.txt).
// Gera src/js/25-papeis-xp.js com cada src/wallpapers/xp/<id>.webp embutido (data URI), para o app
// seguir funcionando offline. Rode de novo (npm run papeis-xp) depois de pôr, trocar ou tirar uma imagem.
// O build não depende disto. A escolha e a grade das Configurações ficam em src/js/26-papel-de-parede.js.
import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const PASTA = resolve(import.meta.dirname, '..', 'src', 'wallpapers', 'xp');
// nomes como no Windows XP (os que não são do XP ganharam um nome descritivo); a ordem da grade é esta (o Bliss, padrão do XP, primeiro)
const NOMES = {
  bliss: 'Bliss', autumn: 'Autumn', ascent: 'Ascent', 'blue-hills': 'Blue hills', winter: 'Winter', forest: 'Forest',
  'water-lilies': 'Water lilies', island: 'Island', fish: 'Fish', canyon: 'Canyon',
};
const ids = readdirSync(PASTA).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5));
const ordem = Object.keys(NOMES).filter((id) => ids.includes(id)).concat(ids.filter((id) => !(id in NOMES)).sort());
const lista = ordem.map((id) => `  { id: '${id}', nome: '${NOMES[id] || id}', img: 'data:image/webp;base64,${readFileSync(resolve(PASTA, `${id}.webp`)).toString('base64')}' }`);
const js = `  // GERADO por \`npm run papeis-xp\` (scripts/papeis-xp.mjs) — não editar à mão.
  // Papéis de parede do Windows XP (src/wallpapers/xp/), usados por 26-papel-de-parede.js.
  var PAPEIS_XP = [
${lista.join(',\n')}
  ];
`;
writeFileSync(resolve(import.meta.dirname, '..', 'src', 'js', '25-papeis-xp.js'), js);
console.log(`${ordem.length} papéis de parede · ${(js.length / 1024).toFixed(1)} KB`);
