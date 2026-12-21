  // ===== TEMA PRAIA: liga o cenário 3D (22c-praia-gl.js) quando data-cena="praia" =====
  // O cenário é o resort autoral de 22e-resort-cena.js, todo gerado por código (nenhum arquivo externo). Roda no limite de FPS do Aero, para com a janela escondida e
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
    var CENA = {
      gerar: gerarResort, tomadas: TOMADAS,
      cam: TOMADAS.hoje, fov: 62,
      anel: [-2, 10, -48], aneisAte: [-70, 10, -150],
      palmeiras: [[-32, 2.5, -58, 64, .16, 3.6]]
    };
    var cv = null, cena = null, raf = 0, ult = 0;
    function ativo() { return html.getAttribute('data-cena') === 'praia'; }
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
      var on = ativo();
      if (on && !cv) {
        cv = document.createElement('canvas'); cv.className = 'praia-cv'; cv.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(cv, document.body.firstChild); tamanho();
        try { cena = praiaCena(cv, './local-assets/', CENA); } catch (e) { cena = null; console.warn('[praia]', e); }
        if (cena) cena.carregou.then(function () { if (!raf && ativo()) cena.quadro(performance.now()); });
      }
      if (cv) cv.hidden = !on;
      var anima = on && cena && !document.hidden && !reduz.matches;
      if (anima && !raf) raf = requestAnimationFrame(passo);
      else if (!anima && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (on && cena && !anima) cena.quadro(performance.now());
    }
    // aba atual: a câmera desliza para o enquadramento dela (conta e preferências ficam no último)
    var trocaAba = window.switchPage;
    if (trocaAba) window.switchPage = function (p) { trocaAba.apply(this, arguments); if (cena && TOMADAS[p]) cena.tomada(p); };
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
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-cena'] });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('resize', tamanho);
    sync();
  })();
