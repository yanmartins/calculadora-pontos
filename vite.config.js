import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { minify as minifyJs } from 'terser';
import { minify as minifyHtml } from 'html-minifier-terser';
import { readFileSync, readdirSync, writeFileSync, chmodSync, existsSync, symlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';

const SRC = resolve(import.meta.dirname, 'src');
const OUT_NAME = 'calculadora-pontos.html';
const EXTRAS = resolve(import.meta.dirname, 'extras');

// O app nasceu como um único <script> com todas as funções num mesmo escopo.
// Os arquivos de src/js são fatias desse escopo: aqui eles voltam a ser concatenados,
// em ordem alfabética (por isso o prefixo numérico), dentro de uma IIFE — mesmo
// comportamento de antes, sem "use strict" de módulo ES.
function appScript() {
  const dir = resolve(SRC, 'js');
  const parts = readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
  const body = parts.map((f) => `// ---- ${f} ----\n` + readFileSync(resolve(dir, f), 'utf8')).join('');
  return `(function () {\n${body}})();\n`;
}

// só em dev: avisa no console quando um ícone usado não está na fonte reduzida (src/fonts/icones.txt).
// Ícone que falta aparece como texto (ex.: "account_circle" escrito) — rode `npm run fonts`.
function devIconCheck() {
  const lista = readFileSync(resolve(SRC, 'fonts', 'icones.txt'), 'utf8').split('\n').filter(Boolean);
  return `<script>(function(){var ok=new Set(${JSON.stringify(lista)}),visto=new Set();
function check(){document.querySelectorAll('.ms').forEach(function(e){var n=e.textContent.trim();
if(n&&!ok.has(n)&&!visto.has(n)){visto.add(n);console.warn('[ícones] "'+n+'" não está na fonte embutida: rode npm run fonts',e);}});}
check();new MutationObserver(check).observe(document.body,{subtree:true,childList:true,characterData:true});})();</script>`;
}

// ===== VERSÃO (atualização automática) =====
// A versão é o horário do último commit (segundos): cresce a cada commit e é igual em qualquer build do
// mesmo commit. O build publica versao.json ao lado do HTML; o GitHub Actions envia os dois ao GitHub Pages.
function gitVersao() {
  const git = (c) => execSync('git ' + c, { cwd: import.meta.dirname, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  try {
    const [v, sha] = git('log -1 --format=%ct%x09%h').split('\t');
    const notas = git('log -20 --no-merges --format=%ct%x09%s').split('\n').filter(Boolean)
      .map((l) => { const i = l.indexOf('\t'); return { v: Number(l.slice(0, i)), s: l.slice(i + 1) }; });
    return { v: Number(v), sha, notas };
  } catch (e) {
    return { v: Math.floor(Date.now() / 1000), sha: 'local', notas: [] };
  }
}

// Carregador: roda antes de tudo. Se o navegador guardou uma versão mais nova (baixada pelo botão
// "Atualizar", src/js/24-atualizacao.js), engole o resto deste arquivo com <plaintext> — o app antigo
// nem chega a rodar — e escreve a versão guardada no lugar. Se a versão guardada não terminou de abrir
// da última vez (ficou "carregando"), ela é marcada como ruim e este arquivo abre normalmente.
// ?original força a versão do arquivo. Em dev a versão é 0: nunca troca nada.
function loaderScript(v) {
  return `<script>(function(){var V=/*pontos-versao*/${JSON.stringify({ v: v.v, sha: v.sha })};window.PONTOS_VERSAO=V;
if(!V.v||/[?&]original\\b/.test(location.search))return;
var K='calc-upd',m;try{m=JSON.parse(localStorage.getItem(K));}catch(e){}
if(!m||!(m.v>V.v)||m.ruim)return;
function grava(){try{localStorage.setItem(K,JSON.stringify(m));}catch(e){}}
if(m.carregando){m.ruim=true;m.carregando=false;grava();return;}
m.carregando=true;grava();
document.write('<plaintext style="display:none">');
function falhou(){m.ruim=true;m.carregando=false;grava();location.reload();}
try{var rq=indexedDB.open('calc-app',1);
rq.onupgradeneeded=function(){rq.result.createObjectStore('v');};
rq.onerror=falhou;
rq.onsuccess=function(){try{var g=rq.result.transaction('v').objectStore('v').get('html');
g.onsuccess=function(){var h=g.result;if(!h||h.v!==m.v)return falhou();document.open();document.write(h.html);document.close();};
g.onerror=falhou;}catch(e){falhou();}};}catch(e){falhou();}
})();</script>`;
}

// <!-- @include html/x.html --> → conteúdo do arquivo
function expandIncludes(html) {
  return html.replace(/<!-- @include (\S+) -->\n?/g, (_, p) => readFileSync(resolve(SRC, p), 'utf8'));
}

function pontosApp() {
  let isBuild = false;
  let versao = { v: 0, sha: 'dev', notas: [] };
  return {
    name: 'pontos-app',
    configResolved(c) { isBuild = c.command === 'build'; if (isBuild) versao = gitVersao(); },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        let js = appScript();
        if (isBuild) js = (await minifyJs(js, { compress: true, mangle: true })).code;
        // ícone embutido como data URI (o Vite não inlina o href de <link rel=icon>)
        const icon = 'data:image/svg+xml;base64,' + readFileSync(resolve(SRC, 'icon.svg')).toString('base64');
        return expandIncludes(html)
          .replace('<!-- @versao -->', () => loaderScript(versao))
          .replaceAll('href="./icon.svg"', `href="${icon}"`)
          .replace('<!-- @app-script -->', () => `<script>${js}</script>` + (isBuild ? '' : devIconCheck()));
      },
    },
    // em dev, qualquer mudança em src/js ou src/html recarrega a página
    configureServer(server) {
      server.watcher.add([resolve(SRC, 'js'), resolve(SRC, 'html')]);
      server.watcher.on('change', (f) => {
        if (/[\\/]src[\\/](js|html)[\\/]/.test(f)) server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

// build: renomeia a página para o nome de entrega e copia os extras; o acabamento (minificar o
// HTML) roda em closeBundle, sobre o arquivo já gravado, porque o singlefile embute JS/CSS depois daqui
function finalPage() {
  let outDir;
  return {
    name: 'pontos-final-page',
    enforce: 'post',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    generateBundle(_, bundle) {
      const page = bundle['index.html'];
      if (!page) return;
      delete bundle['index.html'];
      this.emitFile({ type: 'asset', fileName: OUT_NAME, source: page.source });
      // o que o app consulta para saber se há versão nova (e o que mudou)
      const versao = gitVersao();
      this.emitFile({ type: 'asset', fileName: 'versao.json', source: JSON.stringify(versao) });
      // extras opcionais, para quem quiser abrir via servidor local (notificações + janela de app)
      for (const f of readdirSync(EXTRAS)) {
        this.emitFile({ type: 'asset', fileName: f, source: readFileSync(resolve(EXTRAS, f)) });
      }
    },
    async closeBundle() {
      const file = resolve(outDir, OUT_NAME);
      let html = await minifyHtml(readFileSync(file, 'utf8'), {
        collapseWhitespace: true, conservativeCollapse: true, removeComments: true,
        minifyCSS: false, minifyJS: false,
      });
      // o main.js só importa CSS: sobra um <script type="module"> vazio
      html = html.replace(/<script type="module"[^>]*>\s*<\/script>/g, '');
      writeFileSync(file, html);
      for (const f of readdirSync(EXTRAS)) if (/\.(sh|command)$/.test(f)) chmodSync(resolve(outDir, f), 0o755);
      // tema praia: os arquivos do cenário 3D ficam em local-assets/ (fora do git); localmente o dist aponta para lá
      const locais = resolve(import.meta.dirname, 'local-assets');
      if (existsSync(locais)) try { symlinkSync(locais, resolve(outDir, 'local-assets'), 'dir'); } catch (e) {}
    },
  };
}

export default defineConfig({
  root: SRC,
  base: './',
  plugins: [pontosApp(), viteSingleFile({ removeViteModuleLoader: true }), finalPage()],
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    assetsInlineLimit: Infinity,
  },
});
