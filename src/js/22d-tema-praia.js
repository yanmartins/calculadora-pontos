  // ===== TEMAS 3D: liga o cenário (22c-praia-gl.js) conforme data-cena: "praia" (resort, 22e) ou "aero3d" (mapa do
  // Frutiger Aero, 22f). Tudo gerado por código, nenhum arquivo externo. Roda no limite de FPS do Aero, para com a janela escondida e
  // desenha um quadro só com "reduzir movimento".
  (function () {
    var html = document.documentElement, reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
    // resort autoral (22e-resort-cena.js), gerado por código. Um enquadramento por aba, com transição suave
    var TOMADAS = {
      hoje: { e: [10, 11, 0], c: [-120, 118, -460] },          // na ilhota, olhando o hotel por cima da lagoa
      banco: { e: [100, 80, -196], c: [112, 40, -420] },         // do alto, a piscina e o hotel
      calendario: { e: [-30, 16, -205], c: [-420, 45, 40] },    // da areia, o píer e o mar aberto
      espelho: { e: [520, 20, -150], c: [668, 52, -228] }       // a ponta da praia com o farol e a quadra
    };
    var CENAS = {
      praia: {
        gerar: gerarResort, tomadas: TOMADAS,
        cam: TOMADAS.hoje, fov: 62, retro: 270,   // retro: imagem de jogo antigo em TV de tubo, com ~270 linhas (menos = mais serrilhado)
        anel: [-2, 10, -48], aneisAte: [-70, 10, -150],
        palmeiras: [[-32, 2.5, -58, 64, .16, 3.6]]
      },
      // Frutiger Aero (22f-aero-cena.js): alturas relativas ao relevo; o "anel" é um orbe de vidro
      aero3d: {
        gerar: gerarAero, orbe: orbeAero, relativo: true, fov: 62, nivelAgua: 0,
        pos: true, espelho: true, raios: true, arcoIris: true, ceuFofo: true, galaxia: galaxiaAero, dof: [320, 1700, .42], bloom: .4,
        nevoa: 1, nevoaFim: 1300, brilhos: .4,                                // névoa começa cedo: o longe fica claro e azulado, sem disputar com os cards. brilhos: raios de sol e reflexos de lente mais fracos
        mira: { hoje: 8, banco: 7, calendario: 9, espelho: 11 },  // graus acima do horizonte: mais céu, menos chão (o mapa continua plantado pelas tomadas)
        ceuDia: ['#1b7ad2', '#4aaeee', '#bfe8ff', '#ffffff', [.72, .88, 1]],
        ceuNoite: ['#03061c', '#07143c', '#0c4a66', '#25587a', [.03, .11, .16], [.3, .44, .58]],   // espaço azul-violeta em cima, azul-petróleo do Aero no horizonte
        tomadas: {
          hoje: { e: [70, 24, -30], c: [-150, 10, -380] },          // encosta: o lago, a cachoeira, o domo e a ponte
          banco: { e: [-450, 46, -400], c: [-230, -4, -356] },     // atrás do biodomo: ele, o rio, a ponte e o lago
          calendario: { e: [330, 22, -200], c: [-200, 70, -700] }, // do alto do morro, o vale e a aurora
          espelho: { e: [-40, 18, -250], c: [-60, 40, -470] }      // de frente para a cachoeira
        },
        cam: { e: [70, 24, -30], c: [-150, 10, -380] },
        anel: [48, 9, -85], aneisAte: [-10, 14, -170]
      }
    };
    var cv = null, cena = null, raf = 0, ult = 0, tipo = null, prep = null, vez = 0, ultAba = 'hoje', opc = null, refaz = false;
    // opções do cenário; no resort a imagem de TV antiga pode ser desligada em Preferências
    function opcoes(t) { var o = Object.assign({}, CENAS[t]); if (o.retro && !pref('tvAntiga')) { delete o.retro; o.voo = true; } return o; }
    function ativo() { return !!CENAS[html.getAttribute('data-cena')]; }
    function tamanho() {
      if (!cv) return;
      var dpr = Math.min(window.devicePixelRatio || 1, window.aeroLeve ? 1 : (opc || {}).retro ? 2 : 1.5);   // na TV antiga a cena é pequena: dá para ter a grade de fósforo no tamanho real
      var w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; if (cena && !raf) cena.quadro(performance.now()); }
    }
    function passo(ms) {
      raf = requestAnimationFrame(passo);
      if (ms - ult < 1000 / (window.aeroFps || 60) - 1) return;
      ult = ms; cena.quadro(ms);
    }
    // Carregamento sem segurar o app: 1) deixa a página pintar; 2) pede os shaders, que compilam em segundo plano; 3) com
    // eles prontos e a página à toa, monta o mapa e desenha; 4) o cenário surge por cima do céu provisório
    // horas cheias trabalhadas hoje (sem os intervalos), contando a que está em curso
    function horasHoje() { var s = punchSummary(nowMins()); return s ? Math.floor(s.worked / 60) : 0; }
    function depoisDePintar(fn) { if (document.hidden) setTimeout(fn, 0); else requestAnimationFrame(function () { setTimeout(fn, 0); }); }
    // espera o app aparecer de verdade na tela (não só ser desenhado): antes disso a placa está ocupada com ele
    function depoisDeAparecer(fn) {
      var foi = false, ja = function () { if (!foi) { foi = true; depoisDePintar(fn); } };
      if (document.hidden || !window.PerformanceObserver || performance.getEntriesByName('first-contentful-paint').length) return ja();
      try { new PerformanceObserver(function (l, o) { if (l.getEntriesByName('first-contentful-paint').length) { o.disconnect(); ja(); } }).observe({ type: 'paint', buffered: true }); } catch (e) { return ja(); }
      setTimeout(ja, 1500);
    }
    function aToa(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 600 }); else setTimeout(fn, 50); }
    function carrega(minha) {
      var meu = cv;
      function etapa(fn) { return function () { if (minha !== vez) return; try { fn(); } catch (e) { cena = null; console.warn('[praia]', e); } }; }
      var espera = etapa(function () {
        if (!prep.pronto()) { setTimeout(espera, 30); return; }
        aToa(monta);
      });
      var monta = etapa(function () {
        cena = praiaCena(meu, './local-assets/', opc, prep); aplicaModoCor(); cena.horas(horasHoje(), reduz.matches);
        cena.tomada(ultAba, true);   // já nasce no enquadramento da aba
        cena.quadro(performance.now());
        cena.carregou.then(function () { if (minha === vez && !raf && ativo()) cena.quadro(performance.now()); });
        depoisDePintar(function () { meu.classList.add('pronto'); });
        sync();
      });
      depoisDeAparecer(etapa(function () {
        prep = praiaPrepara(meu, opc); if (!prep) return;
        espera();
      }));
    }
    function sync() {
      var on = ativo(), quer = html.getAttribute('data-cena');
      if (cv && on && (quer !== tipo || refaz)) {   // trocou de cenário (ou ligou/desligou a TV antiga): descarta o anterior e libera o contexto WebGL
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        vez++;   // cancela um carregamento em andamento
        try { var ext = prep && prep.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) {}
        cv.remove(); cv = null; cena = null; prep = null;
      }
      if (on && !cv) {
        tipo = quer; opc = opcoes(quer); refaz = false;
        cv = document.createElement('canvas'); cv.className = 'praia-cv'; cv.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(cv, document.body.firstChild); tamanho();
        carrega(++vez);
      }
      if (cv) cv.hidden = !on;
      var anima = on && cena && !document.hidden && !reduz.matches;
      if (anima && !raf) raf = requestAnimationFrame(passo);
      else if (!anima && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (on && cena && !anima) cena.quadro(performance.now());
    }
    // aba atual: a câmera desliza para o enquadramento dela (conta e preferências ficam no último)
    var trocaAba = window.switchPage;
    if (trocaAba) window.switchPage = function (p) { trocaAba.apply(this, arguments); 
      if (!TOMADAS[p]) return;   // conta, preferências: fica onde está
      ultAba = p;
      if (!cena) return;
      cena.tomada(p, !raf);   // sem animação rodando (reduzir movimento, outro estilo) vai direto
      if (!raf && ativo() && !document.hidden) cena.quadro(performance.now());
    };
    // parallax: a câmera acompanha um pouco o mouse
    window.addEventListener('pointermove', function (e) { if (cena && ativo()) cena.mouse(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    // o anel reage ao app: batida nova (gira e pula, sem som), jornada completa (festa maior) e banco de horas
    // positivo (um anel a mais por hora, até 10). Conferido a cada 1,5 s enquanto o tema está ativo
    var nBat = -1, celebrado = null;
    setInterval(function () {
      if (!cena || !ativo()) return;
      var n = Array.prototype.filter.call(document.querySelectorAll('#punchRow input'), function (i) { return i.value; }).length;
      if (nBat >= 0 && n > nBat) { cena.evento('batida'); }
      nBat = n;
      var c = ''; try { c = localStorage.getItem('calc-celebrated') || ''; } catch (e) {}   // sem comemoração ainda: null vira '' (senão 'mudava' a cada conferência e o orbe pulava sem parar)
      if (celebrado !== null && c !== celebrado) { cena.evento('jornada'); }
      celebrado = c || '';
      var sv = document.getElementById('saldoIcarus'), m = sv && /^\s*([+-])?\s*(\d+):(\d{2})/.exec(sv.value);
      if (cena.horas(horasHoje(), !raf) && !raf && !document.hidden) cena.quadro(performance.now());
      cena.saldo(m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0);
    }, 1500);
    // modo e cor do tema dentro do cenário: claro = dia (o sol segue o relógio entre 7h30 e 16h30), escuro = noite
    // (segue o relógio à noite; de dia fica às 22h). A cor do tema pinta os objetos do mapa (a: principal, b: a que
    // acompanha), um tanto da água e a luz. O verde-água é o padrão: as cores em que os cenários foram desenhados
    var CORES = {   // [a, b, cor da água, quanto a água muda, cor da luz]
      red: [[1, .15, .13], [1, .56, .2], [1, .45, .4], .22, [1, .6, .54]], orange: [[1, .48, .07], [1, .82, .24], [1, .68, .4], .2, [1, .76, .52]],
      yellow: [[1, .83, .1], [1, .56, .14], [1, .92, .5], .22, [1, .94, .62]], green: [[.2, .78, .22], [.74, .9, .2], [.25, .85, .5], .6, [.72, 1, .68]],
      blue: [[.13, .42, 1], [.22, .8, 1], [.12, .42, 1], .6, [.66, .8, 1]], purple: [[.6, .22, .98], [1, .42, .82], [.5, .36, 1], .55, [.84, .7, 1]],
      pink: [[1, .32, .63], [.74, .38, 1], [1, .55, .8], .4, [1, .72, .86]], black: [[.13, .13, .16], [.45, .46, .51], [.2, .25, .32], .6, [.8, .8, .9]],
      gray: [[.55, .57, .61], [.86, .88, .91], [.62, .7, .76], .6, [.88, .9, .95]], white: [[1, 1, 1], [.78, .89, 1], [.8, .95, 1], .4, [1, 1, 1]]
    };
    function aplicaModoCor() {
      if (!cena) return;
      var m = html.getAttribute('data-modo');
      cena.mapaHora(m === 'escuro' ? function (h) { return (h >= 19.8 || h <= 4.8) ? h : 22; } : function (h) { return Math.min(16.5, Math.max(7.5, h)); });
      var a = html.getAttribute('data-accent') || 'teal';
      var c = CORES[a];
      cena.tinta(c ? { a: c[0], b: c[1], agua: c[2], fAgua: c[3] } : a === 'rainbow' ? { a: [1, .4, .6], b: [.4, .7, 1], agua: [1, 1, 1], fAgua: 0, ciclo: true } : null);
      if (a === 'rainbow') cena.tom(null, .1, true);
      else if (a === 'black') cena.tom(c[4], .5, false, .72);       // luz mais baixa, clima de tempestade
      else if (a === 'gray') cena.tom(c[4], .6, false, .92);        // dia nublado
      else if (a === 'white') cena.tom(c[4], .2, false, 1.08);      // luz mais clara e limpa
      else if (c) cena.tom(c[4], .3, false, 0, c[0]); else cena.tom(null);
    }
    new MutationObserver(aplicaModoCor).observe(html, { attributes: true, attributeFilter: ['data-modo', 'data-accent'] });
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-cena'] });
    // o filtro muda texturas, shaders e o próprio canvas: o resort é montado de novo (se estiver escondido, quando voltar)
    document.addEventListener('prefs', function (e) { if (e.detail === 'tvAntiga' && tipo === 'praia') { refaz = !!opc.retro !== !!pref('tvAntiga'); sync(); } });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('resize', tamanho);
    sync();
  })();
