  // ===== GRÁFICOS (SVG/HTML próprios, sem biblioteca) =====
  // Cada helper devolve uma string, para passar por setHTML (só reescreve quando o HTML muda).
  // Geometria responsiva: anéis/gauge usam viewBox uniforme; linhas e barras usam % em HTML e
  // um SVG esticado (preserveAspectRatio="none") só para traços, com vector-effect="non-scaling-stroke".
  // A animação de entrada é CSS (13-graficos.css): roda quando o elemento é criado ou volta a aparecer
  // (troca de aba = display:none → visível; card colapsado zera a animação e ela roda de novo ao abrir).
  var chRM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function chReduced() { return !!(chRM && chRM.matches); }
  function chA(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function chN(n) { return Math.round(n * 100) / 100; }
  function chClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---- anel de progresso: frac 0..1, extra 0..1 (segunda camada por cima), band [a,b] em fração ----
  function chRing(o) {
    var s = '<svg class="ch-ring ' + (o.cls || '') + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle class="ch-ring-track" cx="50" cy="50" r="44" pathLength="100"/>';
    if (o.band) s += '<circle class="ch-ring-band" cx="50" cy="50" r="44" pathLength="100" style="stroke-dasharray:' +
      chN((o.band[1] - o.band[0]) * 100) + ' 100;stroke-dashoffset:' + chN(-o.band[0] * 100) + '"/>';
    s += '<circle class="ch-ring-val" cx="50" cy="50" r="44" pathLength="100" style="--v:' + chN(chClamp(o.frac, 0, 1) * 100) + '"/>';
    if (o.extra != null) s += '<circle class="ch-ring-extra" cx="50" cy="50" r="44" pathLength="100" style="--v:' + chN(chClamp(o.extra, 0, 1) * 100) + '"/>';
    return s + '</svg>';
  }

  // ---- gauge semicircular divergente: v em [-lim, +lim], zero no topo ----
  // ---- régua do saldo: onde o saldo está em relação ao zero e ao limite da PLR ----
  // escala automática (nunca corta o valor), faixas: abaixo do limite | entre limite e zero | positivo
  function chSaldo(v, lim, o) {
    o = o || {};
    var plr = -Math.abs(lim), lo = Math.min(plr, v, 0), hi = Math.max(v, 0, Math.abs(plr) * 0.25);
    var pad = (hi - lo) * 0.1; lo -= pad; hi += pad;
    function X(m) { return chN((m - lo) / (hi - lo) * 100); }
    var P = X(plr), Z = X(0), V = X(v), st = v >= 0 ? 'pos' : v >= plr ? 'neg' : 'risco';
    var a = Math.min(Z, V), w = chN(Math.abs(V - Z));
    return '<div class="ch-saldo ' + st + '" role="img" aria-label="' + chA(o.label || '') + '">' +
      '<div class="ch-saldo-bar">' +
        '<span class="ch-saldo-zone z-risco" style="left:0;width:' + P + '%"></span>' +
        '<span class="ch-saldo-zone z-neg" style="left:' + P + '%;width:' + chN(Z - P) + '%"></span>' +
        '<span class="ch-saldo-zone z-pos" style="left:' + Z + '%;right:0"></span>' +
        '<span class="ch-saldo-tick" style="left:' + P + '%"></span><span class="ch-saldo-tick" style="left:' + Z + '%"></span>' +
        '<span class="ch-saldo-fill' + (v < 0 ? ' rev' : '') + '" style="left:' + a + '%;width:' + w + '%"></span>' +
        '<span class="ch-saldo-run" style="--v:' + V + '%;--z:' + Z + '%"><i class="ch-saldo-dot" tabindex="0" data-cht="' + chA(o.tip || '') + '"></i></span>' +
      '</div>' +
      // rótulo do PLR à esquerda da marca quando cabe; senão ele cresce para a direita e o "zerado" desce uma linha
      '<div class="ch-saldo-lbls' + (P < 22 ? ' duas' : '') + '">' +
        '<span class="' + (P >= 22 ? 'end' : '') + '" style="left:' + P + '%">' + chA(o.plrLbl || '') + '</span>' +
        '<span class="' + (Z > 78 ? 'end' : '') + (P < 22 ? ' baixo' : '') + '" style="left:' + Z + '%">' + chA(o.zeroLbl || '') + '</span>' +
      '</div>' +
    '</div>';
  }

  // ---- linha/área ao longo de dias (pts: [{v, t (tooltip), cls (marcador), lbl (rótulo do marcador)}]) ----
  // o.ref = linha de referência (ex.: 0 / saldo-alvo); o.refLbl; o.fmt para os rótulos do eixo
  function chLine(pts, o) {
    o = o || {};
    if (pts.length < 2) return '';
    var vs = pts.map(function (p) { return p.v; }), ref = o.ref || 0;
    var lo = Math.min(ref, Math.min.apply(null, vs)), hi = Math.max(ref, Math.max.apply(null, vs));
    if (hi - lo < 1) { hi += 30; lo -= 30; }
    var pad = (hi - lo) * 0.12; lo -= pad; hi += pad;
    var n = pts.length;
    function X(i) { return (i + 0.5) / n * 100; }
    function Y(v) { return (1 - (v - lo) / (hi - lo)) * 100; }
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + chN(X(i)) + ' ' + chN(Y(p.v)); }).join(' ');
    var yr = chN(Y(ref));
    var area = d + ' L' + chN(X(n - 1)) + ' ' + yr + ' L' + chN(X(0)) + ' ' + yr + ' Z';
    var fmt = o.fmt || function (v) { return v; };
    var html = '<div class="ch-line" role="img" aria-label="' + chA(o.label || '') + '">' +
      '<div class="ch-line-plot">' +
        '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
          '<defs><clipPath id="' + o.id + 'Up"><rect x="0" y="0" width="100" height="' + yr + '"/></clipPath>' +
          '<clipPath id="' + o.id + 'Dn"><rect x="0" y="' + yr + '" width="100" height="' + chN(100 - yr) + '"/></clipPath></defs>' +
          '<path class="ch-area pos" d="' + area + '" clip-path="url(#' + o.id + 'Up)"/>' +
          '<path class="ch-area neg" d="' + area + '" clip-path="url(#' + o.id + 'Dn)"/>' +
          '<path class="ch-stroke" d="' + d + '" vector-effect="non-scaling-stroke"/>' +
        '</svg>' +
        '<div class="ch-ref" style="top:' + yr + '%"><span>' + chA(o.refLbl || fmt(ref)) + '</span></div>' +
        '<span class="ch-ax ch-ax-hi">' + chA(fmt(Math.round(hi))) + '</span>' +
        '<span class="ch-ax ch-ax-lo">' + chA(fmt(Math.round(lo))) + '</span>';
    pts.forEach(function (p, i) {
      if (p.cls) html += '<span class="ch-mark ' + p.cls + '" style="left:' + chN(X(i)) + '%;top:' + chN(Y(p.v)) + '%;--i:' + i + '">' +
        (p.lbl ? '<em>' + p.lbl + '</em>' : '') + '</span>';
    });
    // colunas de hover: guia vertical + ponto + tooltip (área de toque = coluna inteira)
    html += '<div class="ch-cols">';
    pts.forEach(function (p, i) {
      html += '<span class="ch-col" data-cht="' + chA(p.t) + '"><i class="ch-guide"></i><b class="ch-pt" style="top:' + chN(Y(p.v)) + '%"></b></span>';
    });
    html += '</div></div>';
    if (o.xs) html += '<div class="ch-xs">' + o.xs.map(function (x) { return '<span style="left:' + chN(X(x.i)) + '%">' + x.l + '</span>'; }).join('') + '</div>';
    return html + '</div>';
  }

  // ---- barras verticais (items: [{v, cls, t, l (rótulo do eixo)}]), o.ref = linha de referência ----
  function chBars(items, o) {
    o = o || {};
    var max = Math.max(o.max || 0, o.ref || 0, Math.max.apply(null, items.map(function (i) { return i.v; }).concat([1]))) * 1.08;
    var html = '<div class="ch-bars" role="img" aria-label="' + chA(o.label || '') + '"><div class="ch-bars-plot ch-reveal">';
    if (o.ref) html += '<div class="ch-ref" style="top:' + chN((1 - o.ref / max) * 100) + '%"><span>' + chA(o.refLbl || '') + '</span></div>';
    items.forEach(function (it, i) {
      var h = chN(chClamp(it.v / max, 0, 1) * 100);
      html += '<span class="ch-bar-col" data-cht="' + chA(it.t) + '" style="--i:' + i + '">' +
        '<i class="ch-bar ' + (it.cls || '') + '" style="height:' + (it.v > 0 ? 'max(' + h + '%,4px)' : '4px') + ';' + (it.st || '') + '"></i></span>';
    });
    html += '</div>';
    if (items.some(function (i) { return i.l; }))
      html += '<div class="ch-bars-x">' + items.map(function (it) { return '<span>' + (it.l || '') + '</span>'; }).join('') + '</div>';
    return html + '</div>';
  }

  // ---- halteres entrada→saída por dia (rows: [{a, b, t, l}]), em minutos do dia ----
  function chDumbbell(rows, o) {
    o = o || {};
    var all = []; rows.forEach(function (r) { all.push(r.a, r.b); });
    if (o.refs) o.refs.forEach(function (r) { if (r.v != null) all.push(r.v); });
    var lo = Math.floor((Math.min.apply(null, all) - 20) / 60) * 60, hi = Math.ceil((Math.max.apply(null, all) + 20) / 60) * 60;
    function P(m) { return chN((m - lo) / (hi - lo) * 100); }
    var html = '<div class="ch-dumb" role="img" aria-label="' + chA(o.label || '') + '"><div class="ch-dumb-plot ch-reveal"><div class="ch-dumb-grid">';
    for (var h = lo; h <= hi; h += 60) html += '<span class="ch-vgrid" style="left:' + P(h) + '%"><em>' + Math.floor(h / 60) + 'h</em></span>';
    (o.refs || []).forEach(function (r) {
      if (r.v != null) html += '<span class="ch-vref ' + (r.cls || '') + '" style="left:' + P(r.v) + '%"></span>';
    });
    html += '</div>';
    rows.forEach(function (r, i) {
      html += '<div class="ch-dumb-row" data-cht="' + chA(r.t) + '" style="--i:' + i + '"><span class="ch-dumb-lbl">' + r.l + '</span>' +
        '<span class="ch-dumb-track"><i class="ch-dumb-bar" style="left:' + P(r.a) + '%;width:' + chN(P(r.b) - P(r.a)) + '%"></i>' +
        '<b class="ch-dumb-a" style="left:' + P(r.a) + '%"></b><b class="ch-dumb-b" style="left:' + P(r.b) + '%"></b></span></div>';
    });
    return html + '</div></div>';
  }

  // ---- tooltip único (mouse, toque e foco), lido de data-cht ----
  var chTipEl = null, chTipOn = null;
  function chTipShow(t) {
    var txt = t.getAttribute('data-cht'); if (!txt) return;
    if (!chTipEl) { chTipEl = document.createElement('div'); chTipEl.className = 'ch-tip'; chTipEl.setAttribute('role', 'tooltip'); document.body.appendChild(chTipEl); }
    chTipOn = t; chTipEl.innerHTML = txt; chTipEl.classList.add('on');
    var r = t.getBoundingClientRect(), w = chTipEl.offsetWidth, hgt = chTipEl.offsetHeight;
    var x = chClamp(r.left + r.width / 2 - w / 2, 8, window.innerWidth - w - 8), y = r.top - hgt - 8;
    if (y < 8) y = r.bottom + 8;
    chTipEl.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
  }
  function chTipHide() { if (chTipEl) chTipEl.classList.remove('on'); chTipOn = null; }
  document.addEventListener('pointerover', function (e) { var t = e.target.closest && e.target.closest('[data-cht]'); if (t) chTipShow(t); else if (chTipOn) chTipHide(); });
  document.addEventListener('pointerdown', function (e) { var t = e.target.closest && e.target.closest('[data-cht]'); if (t) chTipShow(t); else chTipHide(); });
  document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('[data-cht]'); if (t) chTipShow(t); });
  document.addEventListener('focusout', chTipHide);
  window.addEventListener('scroll', chTipHide, { passive: true });

  // ---- números que contam até o novo valor (data-cu="chave" data-v="minutos" data-f="dur|saldo|time|int") ----
  // a chave guarda o último valor mostrado: troca de dado anima do valor antigo para o novo; o tick de 1s não anima
  var chCuPrev = {};
  function chFmt(f, v) {
    v = Math.round(v);
    return f === 'saldo' ? fmtSaldo(v) : f === 'dur' ? fmtDur(v) : f === 'time' ? fmtTime(v) : String(v);
  }
  function chCount(root) {
    if (!root) return;
    [].forEach.call(root.querySelectorAll('[data-cu]'), function (el) {
      if (el.__cu) return; el.__cu = true;
      var k = el.getAttribute('data-cu'), to = Number(el.getAttribute('data-v')), f = el.getAttribute('data-f');
      var from = chCuPrev[k] != null ? chCuPrev[k] : (f === 'saldo' || f === 'int' || f === 'dur' ? 0 : to);
      chCuPrev[k] = to;
      if (from === to || chReduced() || isNaN(to)) { el.textContent = chFmt(f, to); return; }
      var t0 = performance.now(), dur = 700;
      (function step(now) {
        var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
        el.textContent = chFmt(f, from + (to - from) * e);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }
  function chCu(key, v, f) { return '<span data-cu="' + key + '" data-v="' + Math.round(v) + '" data-f="' + f + '">' + chFmt(f, v) + '</span>'; }
