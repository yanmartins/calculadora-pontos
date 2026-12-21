  // ===== FRUTIGER AERO 3D: mapa gerado por código para o tema aero3d (usado por 22c-praia-gl.js) =====
  // A estética do Aero (2005–2012) num cenário só: morros de grama saturada, lago transparente com peixes, bolhas que
  // sobem do lago, faixas de aurora no céu, borboletas, árvores redondas e brilhantes, flores, nuvens fofas baixas e
  // turbinas eólicas girando nos morros do fundo. O "anel" vira um orbe de vidro (orbeAero) que reage às batidas.
  // Mesmas diretrizes do resort: poucos polígonos, luz assada nos vértices, texturas pequenas pintadas em canvas.
  // Mapa: a câmera fica numa encosta em (0, 0, 60); o lago é uma elipse em (-60, -300); a crista com as turbinas
  // corre em z -900 a -1200.
  function orbeAero() {                      // esfera de vidro: azul-água com reflexo forte no alto e borda clara
    var a = [], N = 28, M = 18;
    function pt(i, j) {
      var u = i / N * Math.PI * 2, v = j / M * Math.PI - Math.PI / 2, nx = Math.cos(v) * Math.cos(u), ny = Math.sin(v), nz = Math.cos(v) * Math.sin(u);
      var luz = Math.max(0, nx * -.35 + ny * .75 + nz * .55), brilho = Math.pow(luz, 7) * 1.1, borda = Math.pow(1 - Math.abs(nz * .9 + nx * .1), 3) * .5;
      var c = [.12 + ny * .18 + borda + brilho, .55 + ny * .2 + borda + brilho, .92 + borda * .4 + brilho];
      return { p: [nx * 4.2, ny * 4.2, nz * 4.2], c: c };
    }
    for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) {
      var A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1);
      [A, B, C, A, C, D].forEach(function (q) { a.push(q.p[0], q.p[1], q.p[2], 0, 0, q.c[0], q.c[1], q.c[2]); });
    }
    return new Float32Array(a);
  }
  function gerarAero(A) {
    var r = A.rnd(77), M = A.modelo;
    function ruido(x, w, h, n, cor, a0, a1, tam) { for (var i = 0; i < n; i++) { x.fillStyle = 'rgba(' + cor + ',' + (a0 + r() * (a1 - a0)).toFixed(3) + ')'; var s = 1 + r() * (tam || 2); x.fillRect(r() * w, r() * h, s, s); } }

    // ---------- texturas ----------
    // ---------- texturas pintadas pixel a pixel, com ruído fractal que ladrilha sem emenda (como as texturas
    // detalhadas dos jogos da época: grão, manchas de tom, sombra e luz desenhadas na própria imagem) ----------
    function ruidoTil(semente, g) {
      var rr = A.rnd(semente), v = []; for (var i = 0; i < g * g; i++) v.push(rr());
      return function (x, y) {
        x = (x % 1 + 1) % 1 * g; y = (y % 1 + 1) % 1 * g;
        var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, x1 = (x0 + 1) % g, y1 = (y0 + 1) % g;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var a = v[y0 * g + x0], b = v[y0 * g + x1], c = v[y1 * g + x0], d = v[y1 * g + x1];
        return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
      };
    }
    function fbm(sem, oit, g0, gx) {         // gx: esticar na horizontal (casca) — grade gx vezes mais fina em x
      var ns = []; for (var o = 0; o < oit; o++) ns.push(ruidoTil(sem + o * 17, g0 << o));
      return function (x, y) { var s = 0, a = .5, t = 0; ns.forEach(function (n) { s += n(x * (gx || 1), y) * a; t += a; a *= .5; }); return s / t; };
    }
    function mix3(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    function pixels(w, h, fn, rep, depois) {
      return A.texCanvas(w, h, function (x) {
        var im = x.createImageData(w, h), d = im.data;
        for (var y = 0; y < h; y++) for (var xx = 0; xx < w; xx++) { var c = fn(xx / w, y / h), i = (y * w + xx) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] == null ? 255 : c[3]; }
        x.putImageData(im, 0, 0); if (depois) depois(x, w, h);
      }, rep);
    }
    function emVolta(w, h, desenha) { [-w, 0, w].forEach(function (ox) { [-h, 0, h].forEach(function (oy) { desenha(ox, oy); }); }); }   // repete nas bordas para ladrilhar

    // grama: manchas claras e escuras, folhas desenhadas uma a uma, trevos e florzinhas raras
    var nG = fbm(3, 4, 4), nG2 = fbm(9, 3, 16);
    var TX_GRAMA = pixels(256, 256, function (u, v) {
      var f = nG(u, v), g = nG2(u, v), c = mix3([46, 120, 30], [128, 200, 62], Math.min(1, Math.max(0, f * 1.4 - .2)));
      c = mix3(c, [70, 150, 40], g * .35); return c;
    }, true, function (x, w, h) {
      for (var i = 0; i < 2600; i++) {
        var px = r() * w, py = r() * h, len = 4 + r() * 7, ang = -Math.PI / 2 + (r() - .5) * .9, claro = r() < .5;
        var cor = claro ? 'rgba(' + (150 + r() * 70 | 0) + ',' + (215 + r() * 40 | 0) + ',' + (80 + r() * 50 | 0) + ',.75)' : 'rgba(' + (20 + r() * 30 | 0) + ',' + (80 + r() * 40 | 0) + ',' + (15 + r() * 20 | 0) + ',.6)';
        emVolta(w, h, function (ox, oy) { x.strokeStyle = cor; x.lineWidth = claro ? 1 : 1.3; x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(ang) * len, py + oy + Math.sin(ang) * len); x.stroke(); });
      }
      for (var k = 0; k < 40; k++) {          // trevos
        var tx = r() * w, ty = r() * h;
        emVolta(w, h, function (ox, oy) { for (var f = 0; f < 3; f++) { var a = f / 3 * Math.PI * 2; x.fillStyle = 'rgba(90,175,50,.85)'; x.beginPath(); x.arc(tx + ox + Math.cos(a) * 2.2, ty + oy + Math.sin(a) * 2.2, 2, 0, 7); x.fill(); } });
      }
      for (var q = 0; q < 26; q++) {          // florzinhas
        var fx = r() * w, fy = r() * h, cor = r() < .6 ? '#ffffff' : '#ffe14a';
        emVolta(w, h, function (ox, oy) { x.fillStyle = cor; for (var p = 0; p < 5; p++) { var a = p / 5 * Math.PI * 2; x.beginPath(); x.arc(fx + ox + Math.cos(a) * 1.4, fy + oy + Math.sin(a) * 1.4, 1.1, 0, 7); x.fill(); } x.fillStyle = '#f0a020'; x.fillRect(fx + ox - .6, fy + oy - .6, 1.2, 1.2); });
      }
    });
    // areia da prainha e fundo do lago: grão fino, pedrinhas e marcas de ondulação
    var nA = fbm(21, 4, 4), nA2 = fbm(27, 2, 32);
    var TX_AREIA = pixels(128, 128, function (u, v) {
      var f = nA(u, v), gr = nA2(u, v), rip = Math.sin((v + f * .15) * Math.PI * 14) * .5 + .5;
      var c = mix3([214, 196, 160], [250, 240, 215], f); c = mix3(c, [255, 252, 240], gr * .3); c = mix3(c, [200, 180, 140], (1 - rip) * .12); return c;
    }, true, function (x, w, h) {
      for (var i = 0; i < 900; i++) { var v = r(); x.fillStyle = v < .5 ? 'rgba(120,95,60,.35)' : 'rgba(255,255,250,.55)'; x.fillRect(r() * w, r() * h, 1, 1); }
      for (var k = 0; k < 22; k++) { var px = r() * w, py = r() * h, s = 1.5 + r() * 2.5, t = 150 + r() * 70 | 0; emVolta(w, h, function (ox, oy) { x.fillStyle = 'rgb(' + t + ',' + (t - 12) + ',' + (t - 30) + ')'; x.beginPath(); x.ellipse(px + ox, py + oy, s, s * .7, r() * 3, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(px + ox - s * .3, py + oy - s * .3, s * .35, 0, 7); x.fill(); }); }
    });
    // água: rede de reflexos de luz (cáusticas) a partir de células de Voronoi ladrilháveis
    var TX_AGUA = (function () {
      var pts = [], rr = A.rnd(31); for (var i = 0; i < 18; i++) pts.push([rr(), rr()]);
      var nW = fbm(33, 3, 4);
      return pixels(128, 128, function (u, v) {
        var d1 = 9, d2 = 9;
        for (var k = 0; k < pts.length; k++) for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
          var dx = u - pts[k][0] - ox, dy = v - pts[k][1] - oy, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
        var e = Math.sqrt(d2) - Math.sqrt(d1), linha = Math.max(0, 1 - e * 14), w2 = nW(u, v);
        var c = mix3([150, 215, 240], [205, 240, 255], w2); c = mix3(c, [255, 255, 255], Math.pow(linha, 1.6) * .95); return c;
      }, true);
    })();
    // casca: sulcos verticais, nós e musgo na base
    var nC = fbm(41, 4, 2, 6);
    var TX_CASCA = pixels(64, 128, function (u, v) {
      var f = nC(u, v), sulco = Math.pow(Math.abs(Math.sin((u * 7 + f * .8) * Math.PI)), .6);
      var c = mix3([70, 48, 30], [158, 122, 86], sulco * (.6 + f * .5)); if (v > .82) c = mix3(c, [70, 120, 40], (v - .82) * 3 * f); return c;
    }, true, function (x, w, h) { for (var k = 0; k < 3; k++) { var px = r() * w, py = r() * h * .8; x.strokeStyle = 'rgba(50,30,15,.7)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(px, py, 3, 5, 0, 0, 7); x.stroke(); } });
    // copa: cacho de folhas desenhadas uma a uma, iluminadas de cima, com nervura e reflexo
    var nF = fbm(51, 3, 4);
    var TX_COPA = pixels(128, 128, function (u, v) { var f = nF(u, v); return mix3([22, 70, 18], [48, 110, 30], f); }, true, function (x, w, h) {
      for (var i = 0; i < 420; i++) {
        var px = r() * w, py = r() * h, s = 4 + r() * 4, ang = r() * Math.PI * 2, luz = .35 + r() * .65;
        emVolta(w, h, function (ox, oy) {
          x.save(); x.translate(px + ox, py + oy); x.rotate(ang);
          var g = x.createLinearGradient(-s, -s, s, s); g.addColorStop(0, 'rgb(' + (110 + 90 * luz | 0) + ',' + (170 + 70 * luz | 0) + ',' + (50 + 40 * luz | 0) + ')'); g.addColorStop(1, 'rgb(' + (30 + 40 * luz | 0) + ',' + (90 + 60 * luz | 0) + ',' + (20 + 20 * luz | 0) + ')');
          x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s, s * .45, 0, 0, 7); x.fill();
          x.strokeStyle = 'rgba(20,60,10,.5)'; x.lineWidth = .7; x.beginPath(); x.moveTo(-s, 0); x.lineTo(s, 0); x.stroke();
          if (luz > .8) { x.fillStyle = 'rgba(255,255,230,.55)'; x.beginPath(); x.ellipse(-s * .3, -s * .15, s * .35, s * .12, 0, 0, 7); x.fill(); }
          x.restore();
        });
      }
    });
    // agulhas de pinheiro: tufos em diagonal, verde-escuro azulado
    var TX_AGULHA = pixels(64, 64, function (u, v) { return mix3([16, 56, 30], [34, 90, 46], nF(u * 2, v * 2)); }, true, function (x, w, h) {
      for (var i = 0; i < 700; i++) { var px = r() * w, py = r() * h, l = 3 + r() * 4, lado = r() < .5 ? -1 : 1, v2 = 70 + r() * 90 | 0; emVolta(w, h, function (ox, oy) { x.strokeStyle = 'rgba(' + (v2 * .4 | 0) + ',' + v2 + ',' + (v2 * .55 | 0) + ',.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + lado * l * .7, py + oy + l); x.stroke(); }); }
    });
    // flores: pétalas com degradê, miolo pontilhado e folhas
    var TX_FLOR = A.texCanvas(128, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var k = 0; k < 16; k++) { var bx = 8 + r() * 112, by = h, tx = bx + (r() - .5) * 30, ty = h - 40 - r() * 60; x.strokeStyle = '#2f8a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx, (by + ty) / 2, tx, ty); x.stroke(); x.fillStyle = '#3da735'; x.beginPath(); x.ellipse((bx + tx) / 2 + 5, (by + ty) / 2 + 10, 7, 3, -.6, 0, 7); x.fill(); }
      var cores = [['#ffffff', '#dbe8ff'], ['#ffe94d', '#ffb21a'], ['#ff8ad0', '#e0409a'], ['#9ad8ff', '#3d8fe0'], ['#ffffff', '#ffd0e8']];
      for (var q = 0; q < 14; q++) {
        var fx = 12 + r() * 104, fy = 10 + r() * 66, c = cores[q % cores.length], n = 5 + (q % 3), s = 5 + r() * 3;
        for (var p = 0; p < n; p++) { var a = p / n * Math.PI * 2; x.save(); x.translate(fx + Math.cos(a) * s * .8, fy + Math.sin(a) * s * .8); x.rotate(a); var g = x.createRadialGradient(-s * .4, 0, 0, 0, 0, s); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s * .75, s * .42, 0, 0, 7); x.fill(); x.restore(); }
        x.fillStyle = '#f2a81c'; x.beginPath(); x.arc(fx, fy, s * .38, 0, 7); x.fill(); x.fillStyle = '#a5600a'; for (var d = 0; d < 6; d++) x.fillRect(fx + (r() - .5) * s * .5, fy + (r() - .5) * s * .5, 1, 1);
      }
    }, false);
    // nuvem fofa: bolotas com topo iluminado e base azulada, borda irregular
    var TX_NUVEM = A.texCanvas(128, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      var bol = [[64, 74, 34], [38, 80, 24], [90, 80, 26], [52, 56, 26], [78, 54, 24], [64, 44, 18], [24, 88, 14], [106, 88, 15]];
      bol.forEach(function (b) { var g = x.createRadialGradient(b[0] - b[2] * .3, b[1] - b[2] * .45, b[2] * .1, b[0], b[1], b[2]); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(246,250,255,.98)'); g.addColorStop(.85, 'rgba(206,222,245,.9)'); g.addColorStop(1, 'rgba(190,210,240,0)'); x.fillStyle = g; x.beginPath(); x.arc(b[0], b[1], b[2], 0, 7); x.fill(); });
      var g2 = x.createLinearGradient(0, 70, 0, 110); g2.addColorStop(0, 'rgba(150,175,215,0)'); g2.addColorStop(1, 'rgba(150,175,215,.45)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g2; x.fillRect(0, 0, w, h);
    }, false);
    // torre e pás das turbinas: branco com emendas de painel e um degradê sutil
    var TX_TURBINA = pixels(32, 64, function (u, v) { var s = 238 + (1 - v) * 14 - Math.abs(u - .5) * 18; return [s, s + 2, s + 6]; }, true, function (x, w, h) { x.fillStyle = 'rgba(150,160,175,.6)'; [16, 40].forEach(function (y) { x.fillRect(0, y, w, 1); }); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(5, 0, 2, h); });
    var TX_BOLHA = A.texCanvas(64, 64, function (x, w, h) {   // bolha de sabão: aro iridescente, miolo quase invisível, reflexo
      var g = x.createRadialGradient(32, 32, 18, 32, 32, 31);
      g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(.7, 'rgba(180,240,255,.25)'); g.addColorStop(.88, 'rgba(255,200,255,.75)'); g.addColorStop(.95, 'rgba(160,255,220,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(22, 20, 8, 4.5, -.7, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(43, 44, 2.6, 0, 7); x.fill();
    }, false);
    var TX_AURORA = A.texCanvas(8, 64, function (x, w, h) {   // faixa: transparente nas bordas, verde-água e branca no meio
      var g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(120,255,200,0)'); g.addColorStop(.35, 'rgba(120,255,200,.55)'); g.addColorStop(.5, 'rgba(230,255,250,.9)'); g.addColorStop(.65, 'rgba(110,210,255,.55)'); g.addColorStop(1, 'rgba(110,210,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, true);
    var TX_ASA = A.texCanvas(32, 32, function (x, w, h) {      // asa de borboleta: azul com borda preta e pintas
      x.clearRect(0, 0, w, h); var g = x.createRadialGradient(4, 16, 2, 4, 16, 28); g.addColorStop(0, '#6fe8ff'); g.addColorStop(.6, '#1f6fe0'); g.addColorStop(.85, '#0b1e50'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 16); x.quadraticCurveTo(30, -4, 30, 12); x.quadraticCurveTo(26, 22, 0, 18); x.quadraticCurveTo(22, 34, 14, 31); x.quadraticCurveTo(4, 26, 0, 18); x.fill();
      x.fillStyle = '#fff'; [[22, 9, 1.6], [25, 13, 1.2], [12, 27, 1.2]].forEach(function (c) { x.beginPath(); x.arc(c[0], c[1], c[2], 0, 7); x.fill(); });
    }, false);
    var TX_BRANCO = A.texCanvas(8, 8, function (x, w, h) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }, true);

    // ---------- relevo: morros ondulados, lago em elipse e crista ao fundo ----------
    function sdLago(x, z) { return Math.hypot((x + 60) / 1.5, z + 280) - 150 - 14 * Math.sin(Math.atan2(z + 280, x + 60) * 3); }
    function morro(x, z, cx, cz, rr, hh) { var d = ((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (rr * rr); return hh * Math.exp(-d); }
    function terra(x, z) {
      var h = 14 * Math.sin(x * .0045 + .6) + 10 * Math.cos(z * .0062 + 1) + 5 * Math.sin((x + z) * .011);
      h += morro(x, z, 40, 80, 160, 26) + morro(x, z, 330, -200, 220, 70) + morro(x, z, -420, -150, 200, 55) + morro(x, z, -350, -620, 260, 90);
      var crista = Math.max(0, Math.min(1, (-780 - z) / 300)); h += crista * (150 + 60 * Math.sin(x * .004) + 30 * Math.sin(x * .013 + 2));
      return h + 18;
    }
    function altura(x, z) {
      var d = sdLago(x, z), h = terra(x, z);
      if (d < 70) { var f = Math.max(0, Math.min(1, d / 70)), f2 = f * f * (3 - 2 * f); h = (d < 0 ? -9 * Math.min(1, -d / 50) : 1) * (1 - f2) + h * f2; }
      return h;
    }
    function eixo(a0, a1, n0, n1, passo) {
      var v = [], x, p;
      for (x = n0; x <= n1; x += passo) v.push(x);
      for (x = n0 - passo, p = passo; x > a0; p *= 1.18, x -= p) v.unshift(x);
      for (x = v[v.length - 1] + passo, p = passo; x < a1; p *= 1.18, x += p) v.push(x);
      return v;
    }
    // sombreado suave, como nos wallpapers da época: luz difusa pela normal do relevo, céu clareando as encostas
    // viradas para cima e um brilho leve (falso especular) nas cristas
    var SOLA = (function () { var v = [-.45, .8, .4], l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); })(), memoL = {};
    function luzSuave(x, z, c) {
      var k = x + ',' + z, n = memoL[k];
      if (!n) { var hx = (altura(x + 3, z) - altura(x - 3, z)) / 6, hz = (altura(x, z + 3) - altura(x, z - 3)) / 6, l = Math.hypot(hx, 1, hz); n = memoL[k] = [-hx / l, 1 / l, -hz / l]; }
      var d = Math.max(0, n[0] * SOLA[0] + n[1] * SOLA[1] + n[2] * SOLA[2]), ceu = .5 + .5 * n[1], br = Math.pow(d, 14) * .25;
      var f = .42 + .45 * d + .18 * ceu;
      return [c[0] * f + br, c[1] * f + br, c[2] * f + br * .7];
    }
    var XS = eixo(-3200, 3200, -520, 620, 10), ZS = eixo(-3400, 900, -760, 200, 10), ter = [];
    var areia = [];
    function corTerra(y, dl) {
      if (dl < -4) return [.72, .95, .92];                   // fundo do lago (areia tingida de verde-água)
      var g = Math.max(0, Math.min(1, (y - 10) / 160));
      return [1.02 + .1 * g, 1.05 + .05 * g, .95 + .12 * g];   // grama: a textura dá o verde; no alto, mais clara
    }
    for (var i = 0; i < XS.length - 1; i++) for (var j = 0; j < ZS.length - 1; j++) {
      var x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1];
      var y00 = altura(x0, z0), y10 = altura(x1, z0), y11 = altura(x1, z1), y01 = altura(x0, z1);
      var c = corTerra((y00 + y10 + y11 + y01) / 4, sdLago((x0 + x1) / 2, (z0 + z1) / 2));
      var dlm = sdLago((x0 + x1) / 2, (z0 + z1) / 2), ehAreia = dlm < -4, esc = ehAreia ? 18 : 36;
      var V4 = [[x0, y00, z0], [x1, y10, z0], [x1, y11, z1], [x0, y01, z1]].map(function (v) { return { p: v, u: [v[0] / esc, v[2] / esc], c: luzSuave(v[0], v[2], c) }; });
      [[0, 1, 2], [0, 2, 3]].forEach(function (t) { t.forEach(function (k) { A.push(ehAreia ? areia : ter, V4[k].p, V4[k].u, V4[k].c); }); });
    }
    A.lotes.push(A.malha(new Float32Array(ter), TX_GRAMA)); A.lotes.push(A.malha(new Float32Array(areia), TX_AREIA));
    // faixa de areia na margem: anéis em volta do centro do lago, achados por busca no raio (sdLago = d), de 14 por
    // dentro a 16 por fora; a textura some na parte de fora, misturando com a grama
    var TX_AREIA_BORDA = pixels(128, 64, function (u, v) {
      var f = nA(u * 2, v), c = mix3([214, 196, 160], [250, 240, 215], f), a = v < .55 ? 255 : Math.max(0, 255 * (1 - (v - .55) / .45 - (f - .5) * .6));
      return [c[0], c[1], c[2], a];
    }, 'x', function (x, w, h) { for (var i = 0; i < 400; i++) { x.fillStyle = r() < .5 ? 'rgba(120,95,60,.3)' : 'rgba(255,255,250,.5)'; x.fillRect(r() * w, r() * h * .6, 1, 1); } });
    var borda = [], LCX = -60, LCZ = -280, NA = 160, DS = [-14, -7, -2, 2, 6, 10, 16];
    function raioEm(ang, d) { var a = 20, b = 600; for (var it = 0; it < 28; it++) { var m = (a + b) / 2; if (sdLago(LCX + Math.cos(ang) * m, LCZ + Math.sin(ang) * m) < d) a = m; else b = m; } return (a + b) / 2; }
    var anelB = DS.map(function (d) { var pts = []; for (var k = 0; k <= NA; k++) { var an = k / NA * Math.PI * 2, rr = raioEm(an, d), x = LCX + Math.cos(an) * rr, z = LCZ + Math.sin(an) * rr; pts.push([x, Math.max(altura(x, z), -8) + .7, z]); } return pts; });
    for (var di = 0; di < DS.length - 1; di++) for (var k = 0; k < NA; k++) {
      var v0 = (DS[di] + 14) / 30, v1 = (DS[di + 1] + 14) / 30, u0 = k / NA * 40, u1 = (k + 1) / NA * 40;
      var P0 = anelB[di][k], P1 = anelB[di][k + 1], Q1 = anelB[di + 1][k + 1], Q0 = anelB[di + 1][k];
      // luz própria da faixa (a margem é íngreme e a luz pelo relevo a escurecia); por dentro d'água, tom verde-água
      var tomB = function (d) { return d < 0 ? mix3([.98, .96, .9], [.72, .95, .92], Math.min(1, -d / 10)) : [1, .97, .9]; }, c0 = tomB(DS[di]), c1 = tomB(DS[di + 1]);
      [[P0, [u0, v0], c0], [P1, [u1, v0], c0], [Q1, [u1, v1], c1], [P0, [u0, v0], c0], [Q1, [u1, v1], c1], [Q0, [u0, v1], c1]].forEach(function (q) { A.push(borda, q[0], q[1], q[2]); });
    }
    A.lotes.push(A.malha(new Float32Array(borda), TX_AREIA_BORDA, { a: 'b' }));
    // cáusticas dançando no fundo do lago (luz atravessando a água), somadas por cima da areia submersa
    var TX_CAUSTICA = (function () {
      var pts = [], rr = A.rnd(91); for (var i = 0; i < 14; i++) pts.push([rr(), rr()]);
      return pixels(128, 128, function (u, v) {
        var d1 = 9, d2 = 9;
        for (var k = 0; k < pts.length; k++) for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) { var dx = u - pts[k][0] - ox, dy = v - pts[k][1] - oy, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        var l = Math.pow(Math.max(0, 1 - (Math.sqrt(d2) - Math.sqrt(d1)) * 11), 2.2) * 255; return [l, l, l];
      }, true);
    })();
    var cau = [];
    for (var ci = 0; ci < XS.length - 1; ci++) for (var cj = 0; cj < ZS.length - 1; cj++) {
      var cx0 = XS[ci], cx1 = XS[ci + 1], cz0 = ZS[cj], cz1 = ZS[cj + 1];
      if (sdLago((cx0 + cx1) / 2, (cz0 + cz1) / 2) > -2) continue;
      [[cx0, cz0], [cx1, cz0], [cx1, cz1], [cx0, cz0], [cx1, cz1], [cx0, cz1]].forEach(function (q) { A.push(cau, [q[0], altura(q[0], q[1]) + .1, q[1]], [q[0] / 30, q[1] / 30], [.35, .5, .5]); });
    }
    A.lotes.push(A.malha(new Float32Array(cau), TX_CAUSTICA, { a: 'add', agua: 1 }));
    // lago transparente (dá para ver o fundo e os peixes), com o reflexo rolando
    var lago = [], LX = eixo(-300, 200, -300, 200, 12), LZ = eixo(-520, -60, -520, -60, 12);
    for (i = 0; i < LX.length - 1; i++) for (j = 0; j < LZ.length - 1; j++) {
      var a0 = LX[i], a1 = LX[i + 1], b0 = LZ[j], b1 = LZ[j + 1];
      if (sdLago((a0 + a1) / 2, (b0 + b1) / 2) > 14) continue;
      [[a0, b0], [a1, b0], [a1, b1], [a0, b0], [a1, b1], [a0, b1]].forEach(function (q) {
        var d = sdLago(q[0], q[1]), raso = Math.max(0, Math.min(1, -d / 60));
        A.push(lago, [q[0], 0, q[1]], [q[0] / 50, q[1] / 50], [.55 - raso * .3, .95 - raso * .15, 1]);
      });
    }
    A.lotes.push(A.malha(new Float32Array(lago), TX_AGUA, { a: 'b', agua: 1, refl: 1, uk: [1, 1, 1, .62] }));

    // ---------- árvores redondas e brilhantes ----------
    var tron = [], copa = [];
    // árvores de formas variadas, todas com o brilho de gel no alto (luz assada pela normal):
    // redonda, pinheiro (cones empilhados), álamo (alongada), nuvem (três copas juntas), bétula (tronco claro,
    // copa pequena e alta) e guarda-chuva (copa larga e achatada)
    var TIPOS = ['redonda', 'pinheiro', 'alamo', 'nuvem', 'betula', 'guardachuva'];
    function tronco(cx, y, cz, rr, h, cor, inclX, inclZ) {
      var n = 6; inclX = inclX || 0; inclZ = inclZ || 0;
      for (var k = 0; k < n; k++) { var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2; A.quadL(tron, [cx + Math.cos(a0) * rr, y, cz + Math.sin(a0) * rr], [cx + Math.cos(a1) * rr, y, cz + Math.sin(a1) * rr], [cx + inclX + Math.cos(a1) * rr * .7, y + h, cz + inclZ + Math.sin(a1) * rr * .7], [cx + inclX + Math.cos(a0) * rr * .7, y + h, cz + inclZ + Math.sin(a0) * rr * .7], 0, 1, 0, 2, cor || [1, 1, 1], .5); }
    }
    function bola(cx, cy, cz, rx, ry, rz, verde) {   // elipsoide facetado 8 x 5
      var N = 12, Mv = 8, tom = .55 + r() * .1;
      function P(ii, jj) { var u = ii / N * Math.PI * 2, v = jj / Mv * Math.PI - Math.PI / 2, nx = Math.cos(v) * Math.cos(u), ny = Math.sin(v), nz = Math.cos(v) * Math.sin(u); return { p: [cx + nx * rx, cy + ny * ry, cz + nz * rz], l: Math.max(0, nx * -.4 + ny * .8 + nz * .4) }; }
      for (var ii = 0; ii < N; ii++) for (var jj = 0; jj < Mv; jj++) {
        var q = [P(ii, jj), P(ii + 1, jj), P(ii + 1, jj + 1), P(ii, jj + 1)];
        [[0, 1, 2], [0, 2, 3]].forEach(function (t) { t.forEach(function (k) { var L = q[k].l, br = Math.pow(L, 9) * .6; A.push(copa, q[k].p, [k % 2, k > 1 ? 1 : 0], [(.62 + verde[0] + tom * .2) * (.55 + L * .6) + br, (.62 + verde[1] * .5 + tom * .2) * (.55 + L * .6) + br, (.62 + verde[2] + tom * .1) * (.55 + L * .6) + br * .6]); }); });
      }
    }
    var pinho = [];
    function cone(cx, y0, cz, rr, h, verde) {       // cone de 8 lados, com saia levemente caída
      var n = 8, topo = [cx, y0 + h, cz];
      for (var k = 0; k < n; k++) {
        var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
        var b0 = [cx + Math.cos(a0) * rr, y0, cz + Math.sin(a0) * rr], b1 = [cx + Math.cos(a1) * rr, y0, cz + Math.sin(a1) * rr], ls = Math.max(0, Math.cos(am) * -.4 + .6 + Math.sin(am) * .3);
        var cTop = [1.2 + ls * .4, 1.2 + ls * .4, 1.15 + ls * .3], cBase = [.75 + ls * .35, .78 + ls * .35, .75 + ls * .3];
        A.push(pinho, b0, [0, 0], cBase); A.push(pinho, b1, [2, 0], cBase); A.push(pinho, topo, [1, 2.4], cTop);
        A.push(pinho, b1, [0, 0], cBase); A.push(pinho, b0, [2, 0], cBase); A.push(pinho, [cx, y0 + h * .12, cz], [1, .6], [.45, .5, .45]);
      }
    }
    function arvore(cx, cz, s, tipo) {
      var y = altura(cx, cz) - 1, sombraR = s;
      tipo = tipo || TIPOS[Math.floor(r() * TIPOS.length)];
      if (tipo === 'pinheiro') {
        var verdeP = [.12, .42, .2]; tronco(cx, y, cz, s * .1, s * .6); 
        for (var k = 0; k < 4; k++) cone(cx, y + s * (.5 + k * .55), cz, s * (.75 - k * .14), s * .95, verdeP);
        sombraR = s * .8;
      } else if (tipo === 'alamo') {
        tronco(cx, y, cz, s * .1, s * 1.1); bola(cx, y + s * 2.1, cz, s * .45, s * 1.35, s * .45, [.28, .58, .16]); sombraR = s * .55;
      } else if (tipo === 'nuvem') {
        tronco(cx, y, cz, s * .13, s * 1.4); tronco(cx, y + s * .9, cz, s * .07, s * .7, null, -s * .45, s * .1); tronco(cx, y + s * .9, cz, s * .07, s * .7, null, s * .45, -s * .1);
        bola(cx, y + s * 2.25, cz, s * .7, s * .55, s * .7, [.3, .62, .16]); bola(cx - s * .62, y + s * 1.8, cz + s * .1, s * .55, s * .45, s * .55, [.33, .64, .16]); bola(cx + s * .62, y + s * 1.85, cz - s * .1, s * .55, s * .45, s * .55, [.33, .64, .16]);
        sombraR = s * 1.3;
      } else if (tipo === 'betula') {
        tronco(cx, y, cz, s * .07, s * 2.1, [1.35, 1.4, 1.4]);   // casca clara (multiplica a textura marrom)
        bola(cx, y + s * 2.3, cz, s * .5, s * .7, s * .5, [.42, .72, .2]); sombraR = s * .6;
      } else if (tipo === 'guardachuva') {
        tronco(cx, y, cz, s * .12, s * 1.6, null, s * .2, 0);
        bola(cx + s * .2, y + s * 1.75, cz, s * 1.15, s * .32, s * 1.05, [.36, .6, .14]); sombraR = s * 1.2;
      } else {
        tronco(cx, y, cz, s * .12, s * 1.6); bola(cx, y + s * 2.15, cz, s * .85, s * .68, s * .85, [.3, .62, .18]); sombraR = s * 1.1;
      }
      A.sombra(cx, y + 1, cz, sombraR);
    }
    for (var t1 = 0; t1 < 34; t1++) {
      var tx = -520 + r() * 1100, tz = -760 + r() * 760;
      if (sdLago(tx, tz) > 30 && Math.hypot(tx, tz - 60) > 60) arvore(tx, tz, 12 + r() * 10);
    }
    arvore(-95, -10, 18, 'nuvem'); arvore(110, -60, 15, 'redonda'); arvore(-140, -60, 16, 'pinheiro'); arvore(150, -110, 14, 'betula');
    A.extras.push(A.malha(new Float32Array(tron), null, { tx: TX_CASCA }));
    A.extras.push(A.malha(new Float32Array(copa), null, { tx: TX_COPA, vento: .25, freq: 1 }));
    A.extras.push(A.malha(new Float32Array(pinho), null, { tx: TX_AGULHA, vento: .18, freq: 1 }));

    // ---------- flores e capim ----------
    var flo = [];
    function cruz(a, cx, cz, s) { var y = altura(cx, cz), g = r() * 3; [g, g + Math.PI / 2].forEach(function (an) { var dx = Math.cos(an) * s, dz = Math.sin(an) * s; A.quadL(a, [cx - dx, y, cz - dz], [cx + dx, y, cz + dz], [cx + dx, y + s * 1.6, cz + dz], [cx - dx, y + s * 1.6, cz - dz], 0, 1, 0, 1, [1, 1, 1], .85); }); }
    for (var f1 = 0; f1 < 160; f1++) { var fx = -320 + r() * 560, fz = -240 + r() * 300; if (sdLago(fx, fz) > 12) cruz(flo, fx, fz, 2 + r() * 1.6); }
    A.extras.push(A.malha(new Float32Array(flo), null, { tx: TX_FLOR, vento: .3, freq: 1.3 }));

    // ---------- turbinas eólicas na crista, pás girando ----------
    var torre = [], pas = [];
    (function () {
      for (var k = 0; k < 3; k++) {
        var a0 = k / 3 * Math.PI * 2;
        A.triL(pas, [Math.cos(a0 - .08) * 1.2, Math.sin(a0 - .08) * 1.2, 0], [Math.cos(a0 + .08) * 1.2, Math.sin(a0 + .08) * 1.2, 0], [Math.cos(a0) * 52, Math.sin(a0) * 52, .6], [0, 0], [0, 0], [0, 0], [1, 1, 1], .75);
        A.triL(pas, [Math.cos(a0 + .08) * 1.2, Math.sin(a0 + .08) * 1.2, 0], [Math.cos(a0 + .02) * 49, Math.sin(a0 + .02) * 49, .4], [Math.cos(a0) * 52, Math.sin(a0) * 52, .6], [0, 0], [0, 0], [0, 0], [.92, .94, .96], .75);
      }
    })();
    var pasL = A.malha(new Float32Array(pas), null, { tx: TX_TURBINA });
    [[-560, -860], [-340, -930], [-120, -880], [100, -950], [320, -890], [540, -940]].forEach(function (p, k) {
      var y = altura(p[0], p[1]) - 2, H = 120, n = 6;
      for (var q = 0; q < n; q++) { var b0 = q / n * Math.PI * 2, b1 = (q + 1) / n * Math.PI * 2; A.quadL(torre, [p[0] + Math.cos(b0) * 3.6, y, p[1] + Math.sin(b0) * 3.6], [p[0] + Math.cos(b1) * 3.6, y, p[1] + Math.sin(b1) * 3.6], [p[0] + Math.cos(b1) * 1.9, y + H, p[1] + Math.sin(b1) * 1.9], [p[0] + Math.cos(b0) * 1.9, y + H, p[1] + Math.sin(b0) * 1.9], 0, 1, 0, 1, [1, 1, 1], .7); }
      A.caixa(torre, [p[0], y + H + 2, p[1] + 3], 3, 3, 6.5, 0, [.96, .97, 1]);
      var ph = k * 1.3, vel = .9 + (k % 3) * .2;
      A.movel(pasL, function (t) { return M(p[0], y + H + 2, p[1] + 9.8, 0, 0, t * vel + ph); });
    });
    A.extras.push(A.malha(new Float32Array(torre), null, { tx: TX_TURBINA }));

    // ---------- peixinhos coloridos nadando no lago (vistos pela água transparente) ----------
    var peixe = [];
    (function () {
      var corpo = [[0, 0, 3], [-1, .9, 0], [1, .9, 0], [0, 0, -2.2], [-1, -.9, 0], [1, -.9, 0]];
      function tri(a, b, c, cor) { A.triL(peixe, a, b, c, [0, 0], [0, 0], [0, 0], cor, .6); }
      var lar = [.85, .55, .25], br = [.75, .85, .9];   // tons já "vistos pela água": mais frios e apagados
      tri(corpo[0], [-.9, 0, 0], [0, 1, 0], lar); tri(corpo[0], [0, 1, 0], [.9, 0, 0], lar); tri(corpo[0], [.9, 0, 0], [0, -1, 0], br); tri(corpo[0], [0, -1, 0], [-.9, 0, 0], br);
      tri([0, 0, -2.4], [-.9, 0, 0], [0, 1, 0], lar); tri([0, 0, -2.4], [0, 1, 0], [.9, 0, 0], lar); tri([0, 0, -2.4], [.9, 0, 0], [0, -1, 0], br); tri([0, 0, -2.4], [0, -1, 0], [-.9, 0, 0], br);
      tri([0, 0, -2.2], [0, 1.4, -4], [0, -1.4, -4], lar);   // cauda
    })();
    var peixeL = A.malha(new Float32Array(peixe), null);
    for (var pk = 0; pk < 9; pk++) (function (k) {
      var cx = -60 + (r() - .5) * 200, cz = -300 + (r() - .5) * 120, rr = 14 + r() * 26, v = (.25 + r() * .3) * (k % 2 ? 1 : -1), ph = r() * 6, yy = -3.8 - r() * 2.4;
      A.movel(peixeL, function (t) {
        var an = t * v + ph, x = cx + Math.cos(an) * rr, z = cz + Math.sin(an) * rr * .6;
        if (sdLago(x, z) > -8) return null;
        var yaw = Math.atan2(-Math.sin(an) * v, Math.cos(an) * v * .6) + Math.sin(t * 6 + k) * .15;
        return M(x, yy + Math.sin(t * 1.3 + k) * .4, z, yaw, 0, 0, 2.6);
      });
    })(pk);

    // ---------- bolhas subindo do lago, oscilando, sempre de frente para a câmera ----------
    var BOL = []; for (var b = 0; b < 30; b++) BOL.push({ x: -60 + (r() - .5) * 280, z: -300 + (r() - .5) * 160, s: 2.5 + r() * 6, v: 5 + r() * 7, ph: r() * 40 });
    A.dinamico(function (t, R, U, e, noite) {
      var a = [];
      BOL.forEach(function (bo) {
        var ciclo = 34, k = ((t + bo.ph) % ciclo) / ciclo, y = k * bo.v * ciclo * .55, x = bo.x + Math.sin(t * .8 + bo.ph) * 6, z = bo.z + Math.cos(t * .6 + bo.ph) * 4, s = bo.s * (.6 + k * .5);
        var al = Math.min(1, k * 8) * (1 - Math.max(0, (k - .85) / .15)), n2 = noite || 0, c = [al * (1 - n2 * .3), al * (1 + n2 * .2), al * (1 + n2 * .5)];
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [x + (R[0] * q[0] + U[0] * q[1]) * s, y + 2 + (R[1] * q[0] + U[1] * q[1]) * s, z + (R[2] * q[0] + U[2] * q[1]) * s], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); });
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_BOLHA, ue: 1 });

    // ---------- nuvens fofas baixas, derivando devagar ----------
    var NUV = []; for (var n1 = 0; n1 < 14; n1++) NUV.push({ x: -1400 + r() * 2800, y: 220 + r() * 160, z: -1300 - r() * 900, s: 90 + r() * 110 });
    A.dinamico(function (t, R, U) {
      var a = [];
      NUV.forEach(function (nv) {
        var x = ((nv.x + t * 4 + 1600) % 3200) - 1600, s = nv.s;
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [x + (R[0] * q[0] * 1.6 + U[0] * q[1]) * s, nv.y + (R[1] * q[0] * 1.6 + U[1] * q[1]) * s, nv.z + (R[2] * q[0] * 1.6 + U[2] * q[1]) * s], [(q[0] + 1) / 2, (q[1] + 1) / 2], [1, 1, 1]); });
      });
      return new Float32Array(a);
    }, { a: 'b', tx: TX_NUVEM });

    // ---------- faixas de aurora ondulando no céu (o "swoosh" do Aero) ----------
    A.dinamico(function (t, R, U, e, noite) {
      var a = [];
      [[0, 330, -1500, 130, [.7, 1, .9]], [1.7, 430, -1700, 100, [.6, .9, 1]], [3.1, 270, -1400, 80, [.95, 1, 1]]].forEach(function (f) {
        var n = 40, prev = null;
        for (var k = 0; k <= n; k++) {
          var u = k / n, x = -1800 + u * 3600, y = f[1] + Math.sin(u * 5 + t * .25 + f[0]) * 60 + Math.sin(u * 11 - t * .4) * 18, z = f[2] + Math.cos(u * 4 + t * .2 + f[0]) * 200;
          var w = f[3] * (.6 + .4 * Math.sin(u * 7 + t * .3 + f[0])), tor = Math.sin(u * 6 + t * .35 + f[0]) * .6;
          var top = [x, y + w * Math.cos(tor), z + w * Math.sin(tor)], bot = [x, y - w * Math.cos(tor), z - w * Math.sin(tor)], al = Math.sin(u * Math.PI);
          var forca = al * (1 + (noite || 0) * 1.8), c = [f[4][0] * forca, f[4][1] * forca, f[4][2] * forca];
          if (prev) { A.push(a, prev.b, [prev.u, 0], prev.c); A.push(a, bot, [u, 0], c); A.push(a, top, [u, 1], c); A.push(a, prev.b, [prev.u, 0], prev.c); A.push(a, top, [u, 1], c); A.push(a, prev.t, [prev.u, 1], prev.c); }
          prev = { t: top, b: bot, u: u, c: c };
        }
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_AURORA, ue: 1, espelhar: 1 });

    // ---------- borboletas azuis voando entre as flores ----------
    var BOR = []; for (var q1 = 0; q1 < 9; q1++) BOR.push({ x: -250 + r() * 420, z: -200 + r() * 230, ph: r() * 20 });
    A.dinamico(function (t) {
      var a = [];
      BOR.forEach(function (bo) {
        var tt = t * .35 + bo.ph, x = bo.x + Math.sin(tt) * 30 + Math.sin(tt * 2.3) * 8, z = bo.z + Math.cos(tt * .8) * 25, y = altura(x, z) + 6 + Math.sin(t * 2 + bo.ph) * 2;
        var yaw = Math.atan2(Math.cos(tt) * 30, -Math.sin(tt * .8) * 20), cy = Math.cos(yaw), sy = Math.sin(yaw), ab = Math.sin(t * 14 + bo.ph) * 1.1, s = 4.2;
        [-1, 1].forEach(function (sd) {
          var ex = Math.cos(ab) * sd, ey = Math.abs(Math.sin(ab));
          function P(u, v) { var lx = u * ex * s, ly = u * ey * s, lz = (v - .5) * s * 1.4; return [x + lx * cy + lz * sy, y + ly, z - lx * sy + lz * cy]; }
          var c = [1, 1, 1];
          [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (q) { A.push(a, P(q[0], q[1]), [q[0], q[1]], c); });
        });
      });
      return new Float32Array(a);
    }, { tx: TX_ASA });


    // ========== mais Aero: brilhos no ar, aquários de bolha, golfinho, grama em macro com orvalho, globo de vidro,
    // esferas cromadas, cristais e faixas de luz perto da câmera ==========
    var TX_FAISCA = A.texCanvas(32, 32, function (x, w, h) {
      var g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,250,200,.7)'); g.addColorStop(1, 'rgba(255,240,180,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(15, 2, 2, 28); x.fillRect(2, 15, 28, 2);
    }, false);
    function bill(a, p, R, U, s, c) { [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [p[0] + (R[0] * q[0] + U[0] * q[1]) * s, p[1] + (R[1] * q[0] + U[1] * q[1]) * s, p[2] + (R[2] * q[0] + U[2] * q[1]) * s], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); }); }

    // 7. pólen e brilhos dourados flutuando em volta da câmera
    var POL = []; for (var p1 = 0; p1 < 40; p1++) POL.push({ x: (r() - .5) * 2, y: r(), z: r(), ph: r() * 9, s: .3 + r() * .5 });
    A.dinamico(function (t, R, U, e) {
      var a = [], fw = [-U[2] * R[1] + U[1] * R[2], -U[0] * R[2] + U[2] * R[0], -U[1] * R[0] + U[0] * R[1]];   // frente da câmera
      POL.forEach(function (p) {
        var d = 12 + p.z * 70, lat = p.x * d * .7 + Math.sin(t * .3 + p.ph) * 3, alt = (p.y - .4) * d * .6 + Math.sin(t * .5 + p.ph) * 2;
        var pp = [e[0] - fw[0] * d + R[0] * lat + U[0] * alt, e[1] - fw[1] * d + R[1] * lat + U[1] * alt, e[2] - fw[2] * d + R[2] * lat + U[2] * alt];
        var tw = .5 + .5 * Math.sin(t * 3 + p.ph * 5), c = [tw, tw, tw];
        bill(a, pp, R, U, p.s * (1 + p.z), c);
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_FAISCA, ue: 1 });

    // 8. aquários de bolha: bolhas grandes à deriva sobre o lago, cada uma com um peixinho nadando dentro
    var AQ = [[-120, 26, -250], [20, 34, -330], [-40, 22, -200]];
    AQ.forEach(function (q, k) {
      function pos(t) { return [q[0] + Math.sin(t * .11 + k) * 30, q[1] + Math.sin(t * .4 + k * 2) * 3, q[2] + Math.cos(t * .09 + k) * 20]; }
      A.movel(peixeL, function (t) { var c = pos(t), an = t * 1.2 + k; return M(c[0] + Math.cos(an) * 2.2, c[1] + Math.sin(t * 2 + k) * .5, c[2] + Math.sin(an) * 2.2, -an, 0, 0, 1.15); });
      A.dinamico(function (t, R, U) { var a = []; bill(a, pos(t), R, U, 8.5, [1, 1, 1]); return new Float32Array(a); }, { a: 'add', tx: TX_BOLHA, ue: 1 });
    });

    // 8. golfinho saltando no lago, com respingo
    var gol = [];
    (function () {
      var sec = [[-8, .25, .35], [-6, .8, .9], [-3, 1.6, 1.9], [0, 2, 2.3], [3, 1.8, 2], [5.5, 1.1, 1.2], [7, .5, .55], [8.4, .25, .25]], n = 10;
      function anelS(s) { var o = []; for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2; o.push([Math.cos(a) * s[1], Math.sin(a) * s[2], s[0]]); } return o; }
      for (var k = 0; k < sec.length - 1; k++) {
        var A0 = anelS(sec[k]), A1 = anelS(sec[k + 1]);
        for (var q = 0; q < n; q++) { var q1 = (q + 1) % n, cimo = (A0[q][1] + A0[q1][1]) > 0, cc = cimo ? [.35, .55, .85] : [.88, .93, 1]; A.quadL(gol, A0[q], A0[q1], A1[q1], A1[q], 0, 1, 0, 1, cc, .6); }
      }
      var dc = [.3, .5, .8];
      A.triL(gol, [0, 2.1, -1.5], [0, 2.1, 2], [0, 4.6, -2.6], [0, 0], [0, 0], [0, 0], dc, .5);
      A.triL(gol, [0, 0, -7.6], [-4, .1, -10], [-1, 0, -9], [0, 0], [0, 0], [0, 0], dc, .5); A.triL(gol, [0, 0, -7.6], [1, 0, -9], [4, .1, -10], [0, 0], [0, 0], [0, 0], dc, .5);
      A.triL(gol, [1.6, -.6, 2.5], [1.6, -.6, .8], [4, -1.6, .4], [0, 0], [0, 0], [0, 0], dc, .5); A.triL(gol, [-1.6, -.6, 2.5], [-4, -1.6, .4], [-1.6, -.6, .8], [0, 0], [0, 0], [0, 0], dc, .5);
    })();
    var golL = A.malha(new Float32Array(gol), null);
    function saltoG(t) { var ci = Math.floor(t / 7), fr = t - ci * 7; if (fr > 1.8) return null; var rr = A.rnd(ci * 13 + 3); return { s: fr / 1.8, x0: -150 + rr() * 140, z0: -330 + rr() * 80, hd: rr() * 6.28 }; }
    A.movel(golL, function (t) {
      var j = saltoG(t); if (!j) return null;
      var d = 45, h = 16, s = j.s, x = j.x0 + Math.cos(j.hd) * d * s, z = j.z0 + Math.sin(j.hd) * d * s;
      if (sdLago(x, z) > -10) return null;
      return M(x, -4 + Math.sin(Math.PI * s) * h, z, Math.PI / 2 - j.hd, -Math.atan(h * Math.PI * Math.cos(Math.PI * s) / d), 0, 1);
    });
    var TX_RESP = A.texCanvas(32, 32, function (x, w, h) { var g = x.createRadialGradient(16, 16, 4, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.6, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    A.dinamico(function (t) {
      var j = saltoG(t); if (!j) return null; var a = [];
      [[0, j.s / .14], [1, (j.s - .86) / .14]].forEach(function (pp) {
        var k = pp[1]; if (k < 0 || k > 1) return;
        var x = j.x0 + Math.cos(j.hd) * 45 * pp[0], z = j.z0 + Math.sin(j.hd) * 45 * pp[0], rr = 2 + k * 8, br = (1 - k) * .9;
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [x + q[0] * rr, .3, z + q[1] * rr], [(q[0] + 1) / 2, (q[1] + 1) / 2], [br, br, br]); });
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_RESP });

    // 9. grama em macro na frente de cada enquadramento, com gotas de orvalho piscando nas pontas
    var mac = [], gotas = [];
    Object.keys((A.op && A.op.tomadas) || {}).forEach(function (nome) {
      var tm = A.op.tomadas[nome], e0 = tm.e, c0 = tm.c, d = [c0[0] - e0[0], c0[2] - e0[2]], l = Math.hypot(d[0], d[1]); d = [d[0] / l, d[1] / l]; var rt = [-d[1], d[0]];
      if (sdLago(e0[0], e0[2]) < 10) return;
      for (var k = 0; k < 30; k++) {
        var hc = Math.max(4, e0[1]), fr = hc * 1.6 + 6 + r() * hc * 1.2, lt = (r() - .5) * fr * 1.9, bx = e0[0] + d[0] * fr + rt[0] * lt, bz = e0[2] + d[1] * fr + rt[1] * lt;
        if (sdLago(bx, bz) < 4) continue;
        var esc = Math.max(1, hc / 7), by = altura(bx, bz) - .3, hh = (1.6 + r() * 2.4) * esc * .8, w = (.22 + r() * .14) * esc, curva = (r() - .5) * 1.6, an = r() * 6.3, cx = Math.cos(an), cz = Math.sin(an);
        var seg = 4, prev = null;
        for (var sg = 0; sg <= seg; sg++) {
          var f = sg / seg, ww = w * (1 - f * .9), px = bx + cz * curva * f * f, pz = bz - cx * curva * f * f, py = by + hh * f;
          var e1 = [px - cx * ww, py, pz - cz * ww], e2 = [px + cx * ww, py, pz + cz * ww], g = .55 + f * .45, cl = [.35 * g + .1, .78 * g + .15, .2 * g];
          if (prev) { A.push(mac, prev[0], [0, 0], prev[2]); A.push(mac, prev[1], [1, 0], prev[2]); A.push(mac, e2, [1, 1], cl); A.push(mac, prev[0], [0, 0], prev[2]); A.push(mac, e2, [1, 1], cl); A.push(mac, e1, [0, 1], cl); }
          prev = [e1, e2, cl];
        }
        if (r() < .45) gotas.push({ p: [bx + cz * curva * .8, by + hh * .92, bz - cx * curva * .8], ph: r() * 9 });
      }
    });
    // folha de grama em macro: nervura clara no meio, bordas mais escuras e brilho de cera
    var TX_LAMINA = pixels(32, 64, function (u, v) { var c = Math.abs(u - .5) * 2, k = 1 - c * .45; return [Math.min(255, (120 + 60 * (1 - c)) * k + (c < .08 ? 60 : 0)), Math.min(255, (220 + 30 * (1 - c)) * k + (c < .08 ? 30 : 0)), Math.min(255, (110 + 40 * (1 - c)) * k)]; }, true,
      function (x, w, h) { for (var i = 0; i < 18; i++) { x.fillStyle = 'rgba(255,255,255,' + (.1 + r() * .25).toFixed(2) + ')'; x.fillRect(4 + r() * 8, r() * h, 1, 6 + r() * 10); } });
    A.extras.push(A.malha(new Float32Array(mac), null, { tx: TX_LAMINA, vento: .12, freq: 1.8 }));
    A.dinamico(function (t, R, U) {
      var a = [];
      gotas.forEach(function (g) { var tw = .55 + .45 * Math.max(0, Math.sin(t * 2.2 + g.ph * 4)); bill(a, g.p, R, U, .32 + tw * .18, [tw, tw, tw]); });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_FAISCA, ue: 1 });

    // 10. globo terrestre de vidro girando, esferas cromadas e cristais flutuando
    var nT = fbm(61, 5, 4), nN = fbm(67, 4, 6);
    var TX_TERRA = pixels(256, 128, function (u, v) {
      var h = nT(u, v * .5) + (Math.abs(v - .5) > .42 ? .3 : 0), lat = Math.abs(v - .5) * 2, c;
      if (h > .56) { c = mix3([70, 160, 50], [150, 140, 80], Math.min(1, (h - .56) * 4 + (lat < .3 ? .3 : 0))); if (lat > .82) c = [240, 248, 255]; }
      else c = mix3([20, 80, 190], [60, 170, 230], Math.max(0, (h - .38) * 5.5));
      var n = nN(u, v); if (n > .58) c = mix3(c, [255, 255, 255], Math.min(1, (n - .58) * 4) * .85);
      return c;
    }, true);
    function esfera(raio, N, Mv, corFn, comUV) {
      var a = [];
      function P(i, j) { var u = i / N * Math.PI * 2, v = j / Mv * Math.PI - Math.PI / 2, nx = Math.cos(v) * Math.cos(u), ny = Math.sin(v), nz = Math.cos(v) * Math.sin(u); return { p: [nx * raio, ny * raio, nz * raio], u: comUV ? [i / N, j / Mv] : [0, 0], c: corFn(nx, ny, nz) }; }
      for (var i = 0; i < N; i++) for (var j = 0; j < Mv; j++) { var q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; [0, 1, 2, 0, 2, 3].forEach(function (k) { A.push(a, q[k].p, q[k].u, q[k].c); }); }
      return new Float32Array(a);
    }
    function brilhoVidro(nx, ny, nz) { var L = Math.max(0, nx * -.4 + ny * .7 + nz * .6), sp = Math.pow(L, 16) * 1.6, bd = Math.pow(1 - Math.abs(nz), 4) * .35, f = .75 + .35 * L; return [f + sp + bd, f + sp + bd, f + sp + bd]; }
    var globoL = A.malha(esfera(11, 28, 18, brilhoVidro, true), TX_TERRA);
    A.movel(globoL, function (t) { return M(-10, altura(-10, -215) + 26 + Math.sin(t * .6) * 2.5, -215, t * .25, -.35, 0); });
    function cromo(nx, ny, nz) {                // reflexo de "ambiente": céu em cima, faixa clara no horizonte, grama embaixo
      var c = ny > 0 ? [.45 + ny * .1, .7 + ny * .2, 1] : [.35 - ny * .1, .6 + ny * .2, .3];
      var hz = Math.pow(1 - Math.abs(ny), 6) * .7, sp = Math.pow(Math.max(0, nx * -.4 + ny * .7 + nz * .6), 30) * 1.8;
      return [c[0] + hz + sp, c[1] + hz + sp, c[2] + hz + sp];
    }
    var cromoL = A.malha(esfera(4, 20, 14, cromo), null);
    [[-200, -120, 18], [210, -250, 24], [-30, -420, 30]].forEach(function (p, k) { A.movel(cromoL, function (t) { return M(p[0], altura(p[0], p[1]) + p[2] + Math.sin(t * .8 + k * 2) * 2, p[1], t * .4); }); });
    var cri = [];
    (function () {   // octaedro alongado, faces alternando claro e escuro como vidro lapidado
      var T = [0, 6, 0], B = [0, -6, 0], E = [[2.4, 0, 0], [0, 0, 2.4], [-2.4, 0, 0], [0, 0, -2.4]];
      for (var k = 0; k < 4; k++) { var c1 = k % 2 ? [.5, .9, 1] : [.25, .7, .95]; A.push(cri, E[k], [0, 0], c1); A.push(cri, E[(k + 1) % 4], [0, 0], c1); A.push(cri, T, [0, 0], [1, 1, 1]); A.push(cri, E[(k + 1) % 4], [0, 0], c1); A.push(cri, E[k], [0, 0], c1); A.push(cri, B, [0, 0], [.15, .5, .8]); }
    })();
    var criL = A.malha(new Float32Array(cri), null, { a: 'add', ue: 1 });
    [[-260, -300, 40], [160, -360, 46], [300, -120, 30], [-80, -520, 60]].forEach(function (p, k) { A.movel(criL, function (t) { return M(p[0], altura(p[0], p[1]) + p[2] + Math.sin(t * .7 + k) * 3, p[1], t * .6 + k, 0, Math.sin(t * .4 + k) * .2); }); });

    // 11. faixas de luz translúcidas cruzando perto da câmera (além da aurora lá no alto)
    A.dinamico(function (t) {
      var a = [];
      [[0, 70, -230, 9, [.7, 1, .9]], [2.2, 95, -300, 7, [.6, .9, 1]]].forEach(function (f) {
        var n = 36, prev = null;
        for (var k = 0; k <= n; k++) {
          var u = k / n, x = -420 + u * 840, y = altura(x * .5, f[2]) * .3 + f[1] + Math.sin(u * 4 + t * .35 + f[0]) * 22, z = f[2] + Math.sin(u * 3 + t * .2 + f[0]) * 60;
          var w = f[3] * (.5 + .4 * Math.sin(u * 6 + t * .5 + f[0])), tor = Math.sin(u * 5 + t * .4 + f[0]) * .8, al = Math.sin(u * Math.PI) * .38;
          var top = [x, y + w * Math.cos(tor), z + w * Math.sin(tor)], bot = [x, y - w * Math.cos(tor), z - w * Math.sin(tor)], c = [f[4][0] * al, f[4][1] * al, f[4][2] * al];
          if (prev) { A.push(a, prev.b, [prev.u, 0], prev.c); A.push(a, bot, [u, 0], c); A.push(a, top, [u, 1], c); A.push(a, prev.b, [prev.u, 0], prev.c); A.push(a, top, [u, 1], c); A.push(a, prev.t, [prev.u, 1], prev.c); }
          prev = { t: top, b: bot, u: u, c: c };
        }
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_AURORA, ue: 1 });

    // ========== noite do Aero, água com brilho, cachoeira e folhas ao vento ==========
    // vaga-lumes: pontinhos verde-amarelados piscando perto do chão, só à noite
    var VAG = []; for (var v1 = 0; v1 < 60; v1++) VAG.push({ x: -320 + r() * 520, z: -460 + r() * 460, ph: r() * 20, h: 2 + r() * 9 });
    A.dinamico(function (t, R, U, e, noite) {
      if (!(noite > .35)) return null; var a = [], k = Math.min(1, (noite - .35) / .4);
      VAG.forEach(function (v) {
        var x = v.x + Math.sin(t * .3 + v.ph) * 12, z = v.z + Math.cos(t * .25 + v.ph) * 10, y = altura(x, z) + v.h + Math.sin(t * .8 + v.ph) * 1.5;
        var pis = Math.max(0, Math.sin(t * 1.7 + v.ph * 3)) * k, c = [pis * .8, pis, pis * .4];
        bill(a, [x, y, z], R, U, .9 + pis * .5, c);
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_FAISCA, ue: 1, espelhar: 1 });

    // cachoeira: paredão de pedras na margem norte, a queda d'água com a textura rolando para baixo, névoa e um
    // arco-íris pequeno na base
    var QX = -60, QZ = -452, QTOP = Math.max(68, altura(QX, QZ - 30) + 8), ped = [], rio = [];
    var TX_PEDRA = pixels(64, 64, function (u, v) { var f = nA(u * 3, v * 3); return mix3([92, 96, 104], [170, 172, 176], f); }, true, function (x, w, h) { for (var i = 0; i < 160; i++) { x.fillStyle = r() < .5 ? 'rgba(40,42,48,.35)' : 'rgba(230,232,236,.35)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1); } x.fillStyle = 'rgba(80,140,50,.5)'; for (var k = 0; k < 30; k++) x.fillRect(r() * w, r() * h * .25, 2, 2); });
    function pedra(cx, cy, cz, sx, sy, sz) {
      var n = 7, topo = [cx + (r() - .5) * sx * .3, cy + sy, cz + (r() - .5) * sz * .3], meio = [], base = [];
      for (var k = 0; k < n; k++) { var an = k / n * Math.PI * 2 + r() * .3; meio.push([cx + Math.cos(an) * sx * (.85 + r() * .3), cy + sy * (.72 + r() * .14), cz + Math.sin(an) * sz * (.85 + r() * .3)]); base.push([cx + Math.cos(an) * sx * .9, cy - 2, cz + Math.sin(an) * sz * .9]); }
      for (k = 0; k < n; k++) { var k1 = (k + 1) % n; A.triL(ped, meio[k], meio[k1], topo, [0, 0], [1, 0], [.5, 1], [1, 1, 1], .45); A.quadL(ped, base[k], base[k1], meio[k1], meio[k], 0, 1, 0, 1, [.9, .9, .92], .4); }
    }
    for (var pp = 0; pp < 9; pp++) { var fx2 = -52 + (pp - 4) * 11, lado = Math.abs(pp - 4); if (lado === 0) continue; pedra(QX + (pp - 4) * 14, -3, QZ - 6 - r() * 6, 13, QTOP + 3 - lado * 5 + r() * 5, 12); }
    pedra(QX - 44, -3, QZ + 2, 16, 20, 12); pedra(QX + 44, -3, QZ + 3, 15, 17, 12); pedra(QX, -3, QZ - 22, 22, QTOP + 2, 14);
    A.extras.push(A.malha(new Float32Array(ped), null, { tx: TX_PEDRA }));
    var nW = fbm(33, 3, 4);
    var TX_QUEDA = pixels(64, 128, function (u, v) {
      var f = nW(u * 2, v * 6), lin = Math.pow(Math.abs(Math.sin((u * 9 + f * 1.5) * Math.PI)), 6);
      var c = mix3([150, 210, 240], [255, 255, 255], Math.min(1, f * .8 + lin * .7)); return [c[0], c[1], c[2], 200 + lin * 55];
    }, true);
    (function () {               // folha d'água em curva: sai do alto, cai em arco e alarga embaixo
      var n = 10, prev = null;
      for (var k = 0; k <= n; k++) {
        var f = k / n, y = QTOP - (QTOP + .5) * f, z = QZ + 2 + Math.sin(f * Math.PI * .5) * 10, w = 10 + f * 6;
        var e1 = [QX - w, y, z], e2 = [QX + w, y, z];
        if (prev) { A.push(rio, prev[0], [0, prev[2]], [1, 1, 1]); A.push(rio, prev[1], [1, prev[2]], [1, 1, 1]); A.push(rio, e2, [1, f * 3], [1, 1, 1]); A.push(rio, prev[0], [0, prev[2]], [1, 1, 1]); A.push(rio, e2, [1, f * 3], [1, 1, 1]); A.push(rio, e1, [0, f * 3], [1, 1, 1]); }
        prev = [e1, e2, f * 3];
      }
      // riacho em cima do paredão
      [[QX - 9, QZ - 40], [QX + 9, QZ - 40], [QX + 10, QZ + 2], [QX - 9, QZ - 40], [QX + 10, QZ + 2], [QX - 10, QZ + 2]].forEach(function (q) { A.push(rio, [q[0], QTOP + .2, q[1]], [q[0] / 20, q[1] / 20], [.8, .95, 1]); });
    })();
    A.lotes.push(A.malha(new Float32Array(rio), TX_QUEDA, { a: 'b', queda: .9, uk: [1, 1, 1, .92] }));
    var TX_NEVOA = A.texCanvas(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.7)'); g.addColorStop(.5, 'rgba(240,250,255,.3)'); g.addColorStop(1, 'rgba(240,250,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var NEV = []; for (var n2 = 0; n2 < 14; n2++) NEV.push({ ph: r() * 10, dx: (r() - .5) * 26, s: 5 + r() * 7 });
    A.dinamico(function (t, R, U, e, noite) {
      var a = [];
      NEV.forEach(function (nv) { var k = ((t * .25 + nv.ph) % 1), x = QX + nv.dx * (.6 + k), y = 1 + k * 20, z = QZ + 13 + k * 8, b = Math.sin(k * Math.PI) * (1 - (noite || 0) * .6); bill(a, [x, y, z], R, U, nv.s * 1.5 * (.6 + k), [b, b, b]); });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_NEVOA, ue: 1 });
    var TX_ARCO2 = A.texCanvas(128, 64, function (x, w, h) {
      ['#ff4040', '#ffa030', '#fff050', '#50e070', '#40a8ff', '#7050ff'].forEach(function (c, i) { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); x.arc(w / 2, h, h - 6 - i * 3, Math.PI, 0); x.stroke(); });
      x.globalCompositeOperation = 'destination-out'; var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.3, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false);
    A.dinamico(function (t, R, U, e, noite) {
      if (noite > .4) return null; var a = [], al = .7 * (1 - (noite || 0) * 2), c = [al, al, al], p = [QX, 2, QZ + 22];
      [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [p[0] + R[0] * q[0] * 30, p[1] + q[1] * 30, p[2] + R[2] * q[0] * 30], [(q[0] + 1) / 2, q[1]], c); });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_ARCO2, ue: 1 });

    // folhas e pétalas atravessando a tela com o vento, girando
    var TX_VOO = A.texCanvas(64, 32, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      var g = x.createLinearGradient(4, 4, 28, 28); g.addColorStop(0, '#9be05a'); g.addColorStop(1, '#3f9a2a'); x.fillStyle = g; x.beginPath(); x.moveTo(3, 16); x.quadraticCurveTo(16, -2, 29, 16); x.quadraticCurveTo(16, 34, 3, 16); x.fill();
      x.strokeStyle = 'rgba(30,80,20,.7)'; x.lineWidth = 1; x.beginPath(); x.moveTo(3, 16); x.lineTo(29, 16); x.stroke();
      var g2 = x.createRadialGradient(44, 12, 1, 48, 16, 14); g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, '#ff9ccc'); x.fillStyle = g2; x.beginPath(); x.ellipse(48, 16, 12, 8, .4, 0, 7); x.fill();
    }, false);
    var VOO = []; for (var v2 = 0; v2 < 18; v2++) VOO.push({ ph: r(), y: r(), z: r(), p: r() < .45, gir: (r() - .5) * 6, vel: .035 + r() * .04 });
    A.dinamico(function (t, R, U, e) {
      var a = [], fw = [-U[2] * R[1] + U[1] * R[2], -U[0] * R[2] + U[2] * R[0], -U[1] * R[0] + U[0] * R[1]];
      VOO.forEach(function (vf) {
        var d = 14 + vf.z * 50, k = ((t * vf.vel + vf.ph) % 1), lat = (k * 2 - 1) * d * .9, alt = (vf.y - .45) * d * .6 + Math.sin(t * 1.3 + vf.ph * 9) * 2 - k * 4;
        var c0 = [e[0] - fw[0] * d + R[0] * lat + U[0] * alt, e[1] - fw[1] * d + R[1] * lat + U[1] * alt, e[2] - fw[2] * d + R[2] * lat + U[2] * alt];
        var an = t * vf.gir + vf.ph * 6, s = .9 + vf.z * .6, ca = Math.cos(an), sa = Math.sin(an), fl = Math.cos(t * 3 + vf.ph * 7);   // gira no plano e "vira" (fl)
        var ex = [(R[0] * ca + U[0] * sa) * s, (R[1] * ca + U[1] * sa) * s, (R[2] * ca + U[2] * sa) * s], ey = [(-R[0] * sa + U[0] * ca) * s * .55 * fl, (-R[1] * sa + U[1] * ca) * s * .55 * fl, (-R[2] * sa + U[2] * ca) * s * .55 * fl];
        var u0 = vf.p ? .5 : 0, u1 = vf.p ? 1 : .5, cor = [1, 1, 1];
        [[-1, -1, u0, 0], [1, -1, u1, 0], [1, 1, u1, 1], [-1, -1, u0, 0], [1, 1, u1, 1], [-1, 1, u0, 1]].forEach(function (q) { A.push(a, [c0[0] + ex[0] * q[0] + ey[0] * q[1], c0[1] + ex[1] * q[0] + ey[1] * q[1], c0[2] + ex[2] * q[0] + ey[2] * q[1]], [q[2], q[3]], cor); });
      });
      return new Float32Array(a);
    }, { tx: TX_VOO });
    return { altura: altura, sdTerra: function (x, z) { return -sdLago(x, z); } };
  }
