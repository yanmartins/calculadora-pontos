  // ===== TEMA PRAIA: liga o cenário 3D (22c-praia-gl.js) quando data-cena="praia" =====
  // Os arquivos do cenário ficam em local-assets/ (fora do git; o build cria dist/local-assets apontando para lá).
  // Sem eles, só o céu e o mar aparecem. Roda no limite de FPS do Aero, para com a janela escondida e
  // desenha um quadro só com "reduzir movimento".
  (function () {
    var html = document.documentElement, reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
    // enquadramento parecido com o vídeo de referência: na ilhota, olhando o hotel por cima da lagoa
    var CENA = {
      cam: {e: [-240, 11, 372], c: [-720, 115, 210]}, fov: 62,
      anel: [-278.8, 10, 343.1],
      palmeiras: [[-298.8, 2, 364.8, 60, 0.16, 2.75], [-565.8, 4, 230.1, 62, 0.12, 0.6], [-466.6, 4, 182.6, 58, 0.15, 3.8], [-356.1, 4, 135.8, 60, 0.1, 1.2], [-256.9, 4, 88.3, 56, 0.14, 4.4], [-665.1, 4, 277.6, 60, 0.1, 2]],
      guardasois: [[-526.5, 4, 246, 30, 0], [-479.7, 4, 228.3, 30, 1], [-426.1, 4, 201.3, 30, 0], [-369.3, 4, 181.5, 30, 1], [-305.7, 4, 152.4, 30, 0], [-600.1, 4, 277.2, 30, 1]],
      cadeiras: [[-537.1, 4, 272.2, 3.543], [-495.7, 4, 254.7, 3.543], [-458.9, 4, 239, 3.543], [-431.3, 4, 227.3, 3.543], [-389.9, 4, 209.8, 3.543], [-343.9, 4, 190.3, 3.543], [-320.9, 4, 180.5, 3.543], [-279.5, 4, 163, 3.543]]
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
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-cena'] });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('resize', tamanho);
    sync();
  })();
