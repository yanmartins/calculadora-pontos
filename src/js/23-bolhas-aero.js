  // ===== BOLHAS DO TEMA AERO =====
  // Bolhas de sabão atrás dos cards: flutuam devagar, quicam nas bordas e fogem do mouse.
  // Só transform (composição na GPU, sem layout/pintura). O laço roda no tema Aero com a janela
  // visível e sem "reduzir movimento"; sem foco (html.bg: o app aberto ao lado de outra janela)
  // segue mexendo, mas a ~20 quadros/s para quase não gastar. Minimizada/escondida: para.
  (function () {
    var TAM = [150, 64, 120, 80, 40, 100, 56, 90, 30], RAIO_MOUSE = 140;
    var box = document.createElement('div'), bs = [], mx = -9999, my = -9999, raf = 0, t0 = 0;
    box.className = 'aero-bubbles'; box.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(box, document.body.firstChild);
    var reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
    TAM.forEach(function (d, i) {
      var el = document.createElement('div'); el.className = 'aero-bubble';
      el.style.width = el.style.height = d + 'px'; box.appendChild(el);
      var ang = i * 2.39996, vel = 12 + (i * 7) % 16; // direções espalhadas (ângulo áureo), 12–27 px/s
      bs.push({ el: el, r: d / 2, x: ((i * 0.37 + 0.05) % 1) * innerWidth, y: ((i * 0.61 + 0.1) % 1) * innerHeight,
        bvx: Math.cos(ang) * vel, bvy: Math.sin(ang) * vel, vx: 0, vy: 0, ph: i, sq: 0 });
    });
    function pinta(b, t) {
      var w = 1 + Math.sin(t * 1.3 + b.ph) * 0.025 + b.sq; // respira de leve; "amassa" ao ser empurrada
      b.el.style.transform = 'translate3d(' + (b.x - b.r).toFixed(1) + 'px,' + (b.y - b.r).toFixed(1) + 'px,0) scale(' + w.toFixed(3) + ',' + (2 - w).toFixed(3) + ')';
    }
    function passo(ts) {
      raf = requestAnimationFrame(passo);
      if (t0 && html.classList.contains('bg') && ts - t0 < 48) return; // sem foco: ~20 quadros/s
      var dt = Math.min(0.06, (ts - (t0 || ts)) / 1000), t = ts / 1000, W = innerWidth, H = innerHeight; t0 = ts;
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i], dx = b.x - mx, dy = b.y - my, d = Math.sqrt(dx * dx + dy * dy) || 1, lim = b.r + RAIO_MOUSE;
        if (d < lim) { // empurrão proporcional à proximidade
          var f = (1 - d / lim) * 1400;
          b.vx += dx / d * f * dt; b.vy += dy / d * f * dt;
        }
        b.vx *= Math.pow(0.12, dt); b.vy *= Math.pow(0.12, dt); // o empurrão se dissipa e a deriva volta
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        b.sq += (Math.min(0.12, sp / 2500) - b.sq) * Math.min(1, dt * 8);
        b.x += (b.bvx + b.vx) * dt; b.y += (b.bvy + b.vy + Math.sin(t * 0.7 + b.ph) * 6) * dt;
        if (b.x < b.r) { b.x = b.r; b.bvx = Math.abs(b.bvx); b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r) { b.x = W - b.r; b.bvx = -Math.abs(b.bvx); b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.bvy = Math.abs(b.bvy); b.vy = Math.abs(b.vy); }
        if (b.y > H - b.r) { b.y = H - b.r; b.bvy = -Math.abs(b.bvy); b.vy = -Math.abs(b.vy); }
        pinta(b, t);
      }
    }
    var html = document.documentElement;
    function sync() {
      var on = html.getAttribute('data-theme') === 'aero' && !document.hidden && !reduz.matches;
      if (on && !raf) { t0 = 0; raf = requestAnimationFrame(passo); }
      else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (!on) bs.forEach(function (b) { pinta(b, 0); });
    }
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { mx = my = -9999; });
    sync();
  })();
