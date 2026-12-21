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
        cam: TOMADAS.hoje, fov: 62,
        anel: [-2, 10, -48], aneisAte: [-70, 10, -150],
        palmeiras: [[-32, 2.5, -58, 64, .16, 3.6]]
      },
      // Frutiger Aero (22f-aero-cena.js): alturas relativas ao relevo; o "anel" é um orbe de vidro
      aero3d: {
        gerar: gerarAero, orbe: orbeAero, relativo: true, fov: 62,
        pos: true, espelho: true, raios: true, arcoIris: true, ceuFofo: true, dof: [320, 1700, .42], bloom: .9,
        ceuDia: ['#0a45c0', '#2384ea', '#a8e2ff', '#ffffff'],
        ceuNoite: ['#020c22', '#05304e', '#0b5e6e', '#25587a', [.03, .11, .16], [.3, .44, .58]],   // noite azul-petróleo do Aero
        tomadas: {
          hoje: { e: [70, 24, -30], c: [-150, 10, -380] },          // encosta: o lago, a cachoeira, o domo e a ponte
          banco: { e: [-10, 5, -150], c: [-80, -9, -330] },        // rente ao lago, peixes e bolhas
          calendario: { e: [330, 22, -200], c: [-200, 70, -700] }, // do alto do morro, o vale e a aurora
          espelho: { e: [-40, 18, -250], c: [-60, 40, -470] }      // de frente para a cachoeira
        },
        cam: { e: [70, 24, -30], c: [-150, 10, -380] },
        anel: [48, 9, -85], aneisAte: [-10, 14, -170]
      }
    };
    var cv = null, cena = null, raf = 0, ult = 0, tipo = null;
    function ativo() { return !!CENAS[html.getAttribute('data-cena')]; }
    function tomadasAtuais() { return (CENAS[tipo] || {}).tomadas || {}; }
    function tamanho() {
      if (!cv) return;
      var dpr = Math.min(window.devicePixelRatio || 1, window.aeroLeve ? 1 : 1.5);
      var w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; if (cena && !raf) cena.quadro(performance.now()); }
    }
    function passo(ms) {
      raf = requestAnimationFrame(passo);
      if (ms - ult < 1000 / (window.aeroFps || 60) - 1) return;
      ult = ms; cena.quadro(ms);
    }
    function sync() {
      var on = ativo(), quer = html.getAttribute('data-cena');
      if (cv && on && quer !== tipo) {   // trocou de cenário: descarta o anterior e libera o contexto WebGL
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        try { var ext = cena && cena.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) {}
        cv.remove(); cv = null; cena = null;
      }
      if (on && !cv) {
        tipo = quer;
        cv = document.createElement('canvas'); cv.className = 'praia-cv'; cv.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(cv, document.body.firstChild); tamanho();
        try { cena = praiaCena(cv, './local-assets/', CENAS[tipo]); } catch (e) { cena = null; console.warn('[praia]', e); }
        if (cena) { aplicaModoCor(); cena.carregou.then(function () { if (!raf && ativo()) cena.quadro(performance.now()); }); }
      }
      if (cv) cv.hidden = !on;
      var anima = on && cena && !document.hidden && !reduz.matches;
      if (anima && !raf) raf = requestAnimationFrame(passo);
      else if (!anima && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (on && cena && !anima) cena.quadro(performance.now());
    }
    // aba atual: a câmera desliza para o enquadramento dela (conta e preferências ficam no último)
    var trocaAba = window.switchPage;
    if (trocaAba) window.switchPage = function (p) { trocaAba.apply(this, arguments); if (cena && tomadasAtuais()[p]) cena.tomada(p); };
    // parallax: a câmera acompanha um pouco o mouse
    window.addEventListener('pointermove', function (e) { if (cena && ativo()) cena.mouse(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
    // o anel reage ao app: batida nova (gira, pula e toca um "plim"), jornada completa (festa maior) e banco de horas
    // positivo (um anel a mais por hora, até 10). Conferido a cada 1,5 s enquanto o tema está ativo
    var nBat = -1, celebrado = null, actx = null;
    function plim(grande) {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        var t0 = actx.currentTime, notas = grande ? [1318.5, 1760, 2093] : [1318.5, 1975.5];
        notas.forEach(function (f, i) {
          var o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine'; o.frequency.value = f;
          g.gain.setValueAtTime(0, t0 + i * .07); g.gain.linearRampToValueAtTime(.12, t0 + i * .07 + .01); g.gain.exponentialRampToValueAtTime(.001, t0 + i * .07 + .35);
          o.connect(g); g.connect(actx.destination); o.start(t0 + i * .07); o.stop(t0 + i * .07 + .4);
        });
      } catch (e) {}
    }
    setInterval(function () {
      if (!cena || !ativo()) return;
      var n = Array.prototype.filter.call(document.querySelectorAll('#punchRow input'), function (i) { return i.value; }).length;
      if (nBat >= 0 && n > nBat) { cena.evento('batida'); plim(false); }
      nBat = n;
      var c = null; try { c = localStorage.getItem('calc-celebrated'); } catch (e) {}
      if (celebrado !== null && c !== celebrado) { cena.evento('jornada'); plim(true); }
      celebrado = c || '';
      var sv = document.getElementById('saldoIcarus'), m = sv && /^\s*([+-])?\s*(\d+):(\d{2})/.exec(sv.value);
      cena.saldo(m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0);
    }, 1500);
    // modo e cor do tema dentro do cenário: claro = dia (o sol segue o relógio entre 7h30 e 16h30), escuro = noite
    // (segue o relógio à noite; de dia fica às 22h). A cor do tema vira a cor da luz, da névoa e do céu
    var CORES = { teal: [.55, 1, .95], red: [1, .5, .45], orange: [1, .72, .45], yellow: [1, .95, .55], green: [.62, 1, .55], blue: [.55, .72, 1],
      purple: [.82, .58, 1], pink: [1, .6, .82] };
    function aplicaModoCor() {
      if (!cena) return;
      var m = html.getAttribute('data-modo');
      cena.mapaHora(m === 'escuro' ? function (h) { return (h >= 19.8 || h <= 4.8) ? h : 22; } : function (h) { return Math.min(16.5, Math.max(7.5, h)); });
      var a = html.getAttribute('data-accent') || 'teal';
      if (a === 'rainbow') cena.tom(null, .35, true);
      else if (a === 'black') cena.tom([.8, .8, .9], .5, false, .72);       // luz mais baixa, clima de tempestade
      else if (a === 'gray') cena.tom([.88, .9, .95], .6, false, .92);      // dia nublado
      else if (a === 'white') cena.tom([1, 1, 1], .2, false, 1.08);         // luz mais clara e limpa
      else cena.tom(CORES[a] || null, a === 'teal' ? .12 : .32);
    }
    new MutationObserver(aplicaModoCor).observe(html, { attributes: true, attributeFilter: ['data-modo', 'data-accent'] });
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-cena'] });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('resize', tamanho);
    sync();
  })();
