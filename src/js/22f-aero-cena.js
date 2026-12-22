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
      var f = nG(u, v), g = nG2(u, v), c = mix3([44, 116, 38], [122, 190, 74], Math.min(1, Math.max(0, f * 1.4 - .2)));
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
    // flores: pétalas com degradê, miolo pontilhado e folhas
    var TX_FLOR = A.texCanvas(128, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var k = 0; k < 16; k++) { var bx = 8 + r() * 112, by = h, tx = bx + (r() - .5) * 30, ty = h - 40 - r() * 60; x.strokeStyle = '#2f8a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(bx, (by + ty) / 2, tx, ty); x.stroke(); x.fillStyle = '#3da735'; x.beginPath(); x.ellipse((bx + tx) / 2 + 5, (by + ty) / 2 + 10, 7, 3, -.6, 0, 7); x.fill(); }
      var cores = [['#ffffff', '#dbe8ff'], ['#ffe94d', '#ffb21a'], ['#ffffff', '#cfe6ff'], ['#9ad8ff', '#3d8fe0'], ['#ffffff', '#fff3c4']];
      for (var q = 0; q < 14; q++) {
        var fx = 12 + r() * 104, fy = 10 + r() * 66, c = cores[q % cores.length], n = 5 + (q % 3), s = 5 + r() * 3;
        for (var p = 0; p < n; p++) { var a = p / n * Math.PI * 2; x.save(); x.translate(fx + Math.cos(a) * s * .8, fy + Math.sin(a) * s * .8); x.rotate(a); var g = x.createRadialGradient(-s * .4, 0, 0, 0, 0, s); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s * .75, s * .42, 0, 0, 7); x.fill(); x.restore(); }
        x.fillStyle = '#f2a81c'; x.beginPath(); x.arc(fx, fy, s * .38, 0, 7); x.fill(); x.fillStyle = '#a5600a'; for (var d = 0; d < 6; d++) x.fillRect(fx + (r() - .5) * s * .5, fy + (r() - .5) * s * .5, 1, 1);
      }
    }, 'recorte');
    // nuvem fofa: bolotas com topo iluminado e base azulada, borda irregular
    var TX_NUVEM = A.texCanvas(128, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      var bol = [[64, 74, 34], [38, 80, 24], [90, 80, 26], [52, 56, 26], [78, 54, 24], [64, 44, 18], [24, 88, 14], [106, 88, 15]];
      bol.forEach(function (b) { var g = x.createRadialGradient(b[0] - b[2] * .3, b[1] - b[2] * .45, b[2] * .1, b[0], b[1], b[2]); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(246,250,255,.98)'); g.addColorStop(.85, 'rgba(206,222,245,.9)'); g.addColorStop(1, 'rgba(190,210,240,0)'); x.fillStyle = g; x.beginPath(); x.arc(b[0], b[1], b[2], 0, 7); x.fill(); });
      var g2 = x.createLinearGradient(0, 70, 0, 110); g2.addColorStop(0, 'rgba(150,175,215,0)'); g2.addColorStop(1, 'rgba(150,175,215,.45)'); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g2; x.fillRect(0, 0, w, h);
    }, false);
    // rocha: camadas horizontais (estratos), fendas e musgo nas bordas de cima
    var nR = fbm(71, 4, 3), nR2 = fbm(77, 3, 12);
    var TX_ROCHA = pixels(128, 128, function (u, v) {
      var f = nR(u, v), g = nR2(u, v), est = nR2(u * 2, v * 2);
      var c = mix3([84, 82, 78], [178, 170, 156], f * .75 + est * .25); c = mix3(c, [62, 60, 58], Math.max(0, g - .6) * 2.2); c = mix3(c, [86, 128, 60], Math.max(0, f - .6) * 2.2);
      return c;
    }, true, function (x, w, h) { for (var i = 0; i < 26; i++) { x.strokeStyle = 'rgba(40,42,48,.45)'; x.lineWidth = 1; var px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 14, py + 4 + r() * 10); x.stroke(); } });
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
    // penhasco ao norte do lago: platô de ~64 com a frente quase vertical, de onde cai a cachoeira
    var QX = -60, QTOP = 78;
    function frentePen(x) { return -452 - 9 * Math.sin(x * .028 + .4) - 5 * Math.sin(x * .083 + 1.7) - 10 * Math.exp(-Math.pow((x - QX) / 30, 2)); }
    // ---------- rio que leva a água do lago embora: sai pela ponta oeste (por baixo da ponte), desce devagar num vale
    // aberto que ele mesmo cavou e some no horizonte. Espinha suave (Catmull-Rom) amostrada a cada ~5, com busca do
    // trecho mais perto por grade (o relevo pergunta isso para cada vértice) ----------
    var RIO_CP = [[-200, -281], [-285, -280], [-335, -286], [-385, -306], [-440, -322], [-500, -308], [-560, -292], [-625, -312], [-700, -338], [-790, -332], [-900, -356], [-1050, -392], [-1250, -380], [-1500, -420], [-1800, -400], [-2200, -440], [-2700, -420]];
    var RIO = [], RIO_S = [], RIO_S0 = 0, RIO_C = 40, RIO_H = {};
    (function () {
      var P = RIO_CP, i, k;
      for (i = 0; i < P.length - 1; i++) {
        var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5));
        for (k = 0; k < n; k++) {
          var u = k / n, u2 = u * u, u3 = u2 * u;
          RIO.push([0, 1].map(function (c) { return .5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3); }));
        }
      }
      RIO.push(P[P.length - 1].slice());
      var s = 0; RIO_S.push(0);
      for (i = 1; i < RIO.length; i++) { s += Math.hypot(RIO[i][0] - RIO[i - 1][0], RIO[i][1] - RIO[i - 1][1]); RIO_S.push(s); }
      for (i = 0; i < RIO.length; i++) if (sdLago(RIO[i][0], RIO[i][1]) > 0) { RIO_S0 = RIO_S[i]; break; }
      for (i = 0; i < RIO.length - 1; i++) {
        var a = RIO[i], b = RIO[i + 1], ex = 125 + Math.max(0, -800 - Math.min(a[0], b[0])) * .06;
        for (var cx = Math.floor((Math.min(a[0], b[0]) - ex) / RIO_C); cx <= Math.floor((Math.max(a[0], b[0]) + ex) / RIO_C); cx++)
          for (var cz = Math.floor((Math.min(a[1], b[1]) - ex) / RIO_C); cz <= Math.floor((Math.max(a[1], b[1]) + ex) / RIO_C); cz++) { var ch = (cx + 200) * 1000 + cz + 200; (RIO_H[ch] = RIO_H[ch] || []).push(i); }
      }
    })();
    function rioLarg(s, x) { return 10 + Math.min(1, Math.max(0, s - RIO_S0) / 500) * 8 + Math.max(0, -800 - x) * .05; }
    function rioNivel(s) { return -.0075 * Math.max(0, s - RIO_S0 - 40); }   // plano na boca (junta com o lago), depois desce
    function rioPerto(x, z) {
      var l = RIO_H[(Math.floor(x / RIO_C) + 200) * 1000 + Math.floor(z / RIO_C) + 200]; if (!l) return null;
      var best = 1e18, bi = 0, bt = 0, bl = 0;
      for (var k = 0; k < l.length; k++) {
        var i = l[k], a = RIO[i], b = RIO[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
        var px = a[0] + dx * u - x, pz = a[1] + dz * u - z, d2 = px * px + pz * pz;
        if (d2 < best) { best = d2; bi = i; bt = u; bl = (dx * (z - a[1]) - dz * (x - a[0])) / Math.sqrt(L2); }
      }
      var s = RIO_S[bi] + (RIO_S[bi + 1] - RIO_S[bi]) * bt;
      return { d: Math.sqrt(best), lat: bl, s: s, w: rioLarg(s, x), y: rioNivel(s) };
    }
    function rioCava(x, z, h) {   // leito em U por baixo da água e margens que sobem num vale aberto até encontrar o relevo
      var q = rioPerto(x, z); if (!q) return h;
      var e = q.d - q.w, leito = e < 0 ? q.y - .5 - 3 * (1 - (q.d / q.w) * (q.d / q.w)) : q.y - .5 + e * .3 + e * e * .004;
      return Math.min(h, leito);
    }
    function rioDist(x, z) { var q = rioPerto(x, z); return q ? q.d - q.w : 1e9; }
    function sdAgua(x, z) { return Math.min(sdLago(x, z), rioDist(x, z) - 2); }   // lago ou rio (para não plantar nada na água)
    // ---------- braço de água à direita: nasce entre pedras nos morros, desce três degraus num vale cavado na encosta e
    // entra no lago por uma boca larga. A distância na espinha (s) cresce rio acima ----------
    var BR = [], BR_S = [], BR_S0 = 0, BR_D = [], BR_CX = [1e9, -1e9, 1e9, -1e9];
    (function () {
      var P = [[60, -335], [105, -362], [150, -392], [188, -432], [205, -485], [196, -545], [180, -605], [188, -670], [215, -730]], i, k;
      for (i = 0; i < P.length - 1; i++) {
        var p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 5);
        for (k = 0; k < n; k++) { var u = k / n, u2 = u * u, u3 = u2 * u; BR.push([0, 1].map(function (c) { return .5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3); })); }
      }
      BR.push(P[P.length - 1].slice());
      BR.forEach(function (q, i) { BR_S.push(i ? BR_S[i - 1] + Math.hypot(q[0] - BR[i - 1][0], q[1] - BR[i - 1][1]) : 0); BR_CX = [Math.min(BR_CX[0], q[0] - 150), Math.max(BR_CX[1], q[0] + 150), Math.min(BR_CX[2], q[1] - 150), Math.max(BR_CX[3], q[1] + 150)]; });
      for (i = 0; i < BR.length; i++) if (sdLago(BR[i][0], BR[i][1]) > 0) { BR_S0 = BR_S[i]; break; }
      BR_D = [[BR_S0 + 78, 6], [BR_S0 + 160, 7], [BR_S0 + 255, 7]];   // degraus: [onde, altura]
    })();
    function bracoLarg(s) { return 22 + 15 * Math.exp(-Math.pow(Math.max(0, s - BR_S0) / 45, 2)) + 2 * Math.sin(s * .05) + 7 * sstB(BR_S[BR_S.length - 1] - 50, BR_S[BR_S.length - 1], s); }
    function sstB(a, b, x) { var f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); }
    function bracoNivel(s) { return BR_D.reduce(function (y, d) { return y + (s > d[0] ? d[1] : 0); }, 0); }
    function bracoFundo(s) { return BR_D.reduce(function (y, d) { return y + d[1] * sstB(d[0] + 1, d[0] + 11, s); }, 0); }   // o leito sobe logo depois da borda de cada degrau
    function bracoEm(s) {   // ponto da espinha e direção (rio acima)
      var i = 0; while (i < BR_S.length - 2 && BR_S[i + 1] < s) i++;
      var a = BR[i], b = BR[i + 1], l = BR_S[i + 1] - BR_S[i], f = (s - BR_S[i]) / l; return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l };
    }
    function bracoPerto(x, z) {
      if (x < BR_CX[0] || x > BR_CX[1] || z < BR_CX[2] || z > BR_CX[3]) return null;
      var best = 1e18, bi = 0, bt = 0, bl = 0;
      for (var i = 0; i < BR.length - 1; i++) {
        var a = BR[i], b = BR[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)), px = a[0] + dx * u - x, pz = a[1] + dz * u - z, d2 = px * px + pz * pz;
        if (d2 < best) { best = d2; bi = i; bt = u; bl = (dx * (z - a[1]) - dz * (x - a[0])) / Math.sqrt(L2); }
      }
      var s = BR_S[bi] + (BR_S[bi + 1] - BR_S[bi]) * bt; return { d: Math.sqrt(best), lat: bl, s: s, w: bracoLarg(s) };
    }
    function bracoCava(x, z, h) {
      // encosta da frente rebaixada em leque, logo abaixo da linha de visão do Calendário (câmera em 330, -200): sem isso
      // ela tapava o braço inteiro. Na borda do leque o corte sobe até encontrar o morro
      var cd = Math.hypot(x - 330, z + 200);
      if (cd > 25 && cd < 360 && x < 330) {
        var fo = Math.max(0, Math.abs(Math.atan2(z + 200, x - 330) + 2.15) - .4) * cd;
        h = Math.min(h, Math.max(124 - .5 * cd + Math.max(0, 60 - cd) * .4, 4 + Math.max(0, cd - 250) * .6) + fo * .35 + fo * fo * .005);
      }
      var q = bracoPerto(x, z); if (!q) return h;
      var e = q.d - q.w; return Math.min(h, e < 0 ? bracoFundo(q.s) - .5 - 3.2 * (1 - (q.d / q.w) * (q.d / q.w)) : bracoNivel(q.s) - .5 + e * .3 + e * e * .0045);
    }
    function noBraco(x, z, folga) { var q = bracoPerto(x, z); return !!q && q.d - q.w < folga; }   // o que cairia na água nova é descartado depois de sorteado: o resto do mapa não anda
    function penhasco(x, z) {
      var lat = Math.max(0, Math.min(1, (230 - Math.abs(x - QX)) / 110)); if (!lat) return -99;
      var f = Math.max(0, Math.min(1, (frentePen(x) + 3 - z) / 13)); f = f * f * (3 - 2 * f);
      return (QTOP + 4 * Math.sin(x * .05 + z * .03) + 9 * (1 - Math.exp(-Math.pow((x - QX) / 32, 2))) + 3 * Math.sin(x * .19) * Math.sin(z * .23)) * f * (lat * lat * (3 - 2 * lat));
    }
    function sst(a, b, x) { var f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); }
    // terraços: [x, z, raio plano, faixa de transição, nível] (sem eles, as construções ficavam meio enterradas ou no ar)
    var TERRACOS = [[-320, -400, 49, 34, null], [95, -150, 18, 16, 4]];
    // riacho no platô: nasce entre pedras e corre num leito próprio até a borda (f: 0 na nascente, 1 na borda)
    function riachoX(f) { return QX + Math.sin(f * 3 + 1) * 14 * (1 - f); }
    function riachoY(f) { return QTOP + .4 + (1 - f) * 6; }
    function altura(x, z) {
      var h = alturaBase(x, z);
      TERRACOS.forEach(function (p) { var d = Math.hypot(x - p[0], z - p[1]); if (d < p[2] + p[3]) { if (p[4] == null) p[4] = alturaBase(p[0], p[1]); h = p[4] + (h - p[4]) * sst(p[2], p[2] + p[3], d); } });
      if (Math.abs(x - QX) < 60 && z < -430 && z > -640) {
        var zi = frentePen(QX) - 138, f = (z - zi) / 130;
        if (f <= 1.02) { var g = Math.max(0, f), dz = Math.max(0, zi - z), e = Math.hypot(x - riachoX(Math.min(1, g)), dz) - 6 - 7 * sst(.5, 1, g); h = e < 0 ? riachoY(Math.min(1, g)) - 1.3 : riachoY(Math.min(1, g)) - 1.3 + e * .45 + (h - riachoY(Math.min(1, g)) + 1.3 - e * .45) * sst(5, 26, e); }
        else { var q = Math.hypot((x - QX) / 27, (z - frentePen(QX) - 15) / 14); if (z > frentePen(QX) + 1) h = Math.min(h, -4.5 + Math.max(0, q - .8) * 16); }   // poço fundo onde a queda bate
      }
      return h;
    }
    function alturaBase(x, z) {
      var d = sdLago(x, z), h = terra(x, z);
      if (d < 70) { var f = Math.max(0, Math.min(1, d / 70)), f2 = f * f * (3 - 2 * f); h = (d < 0 ? -9 * Math.min(1, -d / 50) : 1) * (1 - f2) + h * f2; }
      if (d > 3) h = Math.max(h, penhasco(x, z));
      h = rioCava(x, z, h); return semBraco ? h : bracoCava(x, z, h);
    }
    var semBraco = false;
    function alturaSem(x, z) { semBraco = true; var h = altura(x, z); semBraco = false; return h; }   // relevo antes do vale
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
    var XS = eixo(-3200, 3200, -800, 620, 10), ZS = eixo(-3400, 900, -760, 200, 10), ter = [];
    var areia = [], YG = XS.map(function (x) { return ZS.map(function (z) { return altura(x, z); }); });
    function casa(v, x) { var a = 0, b = v.length - 2; while (a < b) { var m = (a + b + 1) >> 1; if (v[m] <= x) a = m; else b = m - 1; } return a; }
    function chaoM(x, z) {
      var i = casa(XS, x), j = casa(ZS, z), fx = (x - XS[i]) / (XS[i + 1] - XS[i]), fz = (z - ZS[j]) / (ZS[j + 1] - ZS[j]), a = YG[i][j], c = YG[i + 1][j + 1];
      return fx >= fz ? a + (YG[i + 1][j] - a) * fx + (c - YG[i + 1][j]) * fz : a + (YG[i][j + 1] - a) * fz + (c - YG[i][j + 1]) * fx;
    }
    if (A.op) A.op.chaoSombra = chaoM;
    function corTerra(y, dl) {
      if (dl < -4) return mix3(mix3([1, .97, .9], [.72, .95, .92], sst(-.2, 1.5, -y)), [.2, .42, .52], sst(1.5, 7.5, -y));                   // fundo do lago (areia tingida de verde-água)
      var g = Math.max(0, Math.min(1, (y - 10) / 160));
      return [1.02 + .1 * g, 1.05 + .05 * g, .95 + .12 * g];   // grama: a textura dá o verde; no alto, mais clara
    }
    for (var i = 0; i < XS.length - 1; i++) for (var j = 0; j < ZS.length - 1; j++) {
      var x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1];
      var y00 = YG[i][j], y10 = YG[i + 1][j], y11 = YG[i + 1][j + 1], y01 = YG[i][j + 1];
      var dlm = sdLago((x0 + x1) / 2, (z0 + z1) / 2), c = corTerra((y00 + y10 + y11 + y01) / 4, dlm), ehAreia = dlm < -4, esc = ehAreia ? 18 : 36;
      var V4 = [[x0, y00, z0], [x1, y10, z0], [x1, y11, z1], [x0, y01, z1]].map(function (v) { return { p: v, u: [v[0] / esc, v[2] / esc], c: luzSuave(v[0], v[2], ehAreia ? corTerra(v[1], dlm) : c) }; });
      [[0, 1, 2], [0, 2, 3]].forEach(function (t) { t.forEach(function (k) { A.push(ehAreia ? areia : ter, V4[k].p, V4[k].u, V4[k].c); }); });
    }
    A.lotes.push(A.malha(new Float32Array(ter), TX_GRAMA)); A.lotes.push(A.malha(new Float32Array(areia), TX_AREIA));
    // faixa de areia na margem: anéis em volta do centro do lago, achados por busca no raio (sdLago = d), de 14 por
    // dentro a 16 por fora; a textura some na parte de fora, misturando com a grama
    var TX_AREIA_BORDA = pixels(128, 64, function (u, v) {
      v = 1 - v;   // (as texturas sobem com FLIP_Y)
      var f = nA(u * 2, v), c = mix3([214, 196, 160], [250, 240, 215], f), a = v < .55 ? 255 : Math.max(0, 255 * (1 - (v - .55) / .45 - (f - .5) * .6));
      return [c[0], c[1], c[2], a];
    }, 'x', function (x, w, h) { for (var i = 0; i < 400; i++) { x.fillStyle = r() < .5 ? 'rgba(120,95,60,.3)' : 'rgba(255,255,250,.5)'; x.fillRect(r() * w, h - r() * h * .6, 1, 1); } });
    var borda = [], LCX = -60, LCZ = -280, NA = 160, DS = [-14, -7, -2, 2, 6, 10, 16];
    function raioEm(ang, d) { var a = 20, b = 600; for (var it = 0; it < 28; it++) { var m = (a + b) / 2; if (sdLago(LCX + Math.cos(ang) * m, LCZ + Math.sin(ang) * m) < d) a = m; else b = m; } return (a + b) / 2; }
    var LIMB = []; for (var kb = 0; kb <= NA; kb++) { var ab = kb / NA * Math.PI * 2, dm = 16; while (dm > 3 && altura(LCX + Math.cos(ab) * raioEm(ab, dm), LCZ + Math.sin(ab) * raioEm(ab, dm)) > 6.5) dm -= 1; LIMB.push(dm); }
    LIMB = LIMB.map(function (v, k) { var s = 0, m = 99; for (var q = -3; q <= 3; q++) { var w = LIMB[(k + q + NA) % NA]; s += w / 7; m = Math.min(m, w); } return (s + m) / 2; });
    var anelB = DS.map(function (d) { var pts = []; for (var k = 0; k <= NA; k++) { var an = k / NA * Math.PI * 2, rr = raioEm(an, d <= 2 ? d : 2 + (d - 2) * (LIMB[k] - 2) / 14), x = LCX + Math.cos(an) * rr, z = LCZ + Math.sin(an) * rr; pts.push([x, Math.max(chaoM(x, z), -8) + .5, z]); } return pts; });
    for (var di = 0; di < DS.length - 1; di++) for (var k = 0; k < NA; k++) {
      var v0 = (DS[di] + 14) / 30, v1 = (DS[di + 1] + 14) / 30, u0 = k / NA * 40, u1 = (k + 1) / NA * 40;
      var P0 = anelB[di][k], P1 = anelB[di][k + 1], Q1 = anelB[di + 1][k + 1], Q0 = anelB[di + 1][k];
      // luz própria da faixa (a margem é íngreme e a luz pelo relevo a escurecia); tom verde-água conforme a profundidade
      [[P0, [u0, v0]], [P1, [u1, v0]], [Q1, [u1, v1]], [P0, [u0, v0]], [Q1, [u1, v1]], [Q0, [u0, v1]]].forEach(function (q) { A.push(borda, q[0], q[1], mix3([1, .97, .9], [.72, .95, .92], sst(-.2, 1.5, .5 - q[0][1]))); });
    }
    // fundo e beira do rio: faixa de areia contínua colada no chão, sumindo na grama dos dois lados
    (function () {
      var prev = null;
      for (var i = 0; i < RIO.length - 1; i++) {
        var s = RIO_S[i], a = RIO[Math.max(0, i - 1)], b = RIO[i + 1]; if (s < RIO_S0 + 4 || a[0] < -1500) continue;
        var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = rioLarg(s, RIO[i][0]), bo = w + 4 + Math.sin(s * .09) * 1.5 + Math.sin(s * .23) * .8;
        var lin = [[-bo, 1], [-w - .5, .5], [-w * .75, .4], [-w * .35, .3], [0, .3], [w * .35, .3], [w * .75, .4], [w + .5, .5], [bo, 1]].map(function (q) {
          var x = RIO[i][0] - dz / l * q[0], z = RIO[i][1] + dx / l * q[0], dentro = Math.max(0, 1 - Math.abs(q[0]) / w);
          return { p: [x, chaoM(x, z) + .45, z], u: [s / 14, q[1]], c: mix3([1, .97, .9], [.72, .95, .92], Math.min(1, dentro * 2.2)) }; });
        if (prev) for (var k = 0; k < 8; k++) [prev[k], prev[k + 1], lin[k + 1], prev[k], lin[k + 1], lin[k]].forEach(function (v) { A.push(borda, v.p, v.u, v.c); });
        prev = lin;
      }
      prev = null;
      for (i = 0; i < BR.length; i++) {
        s = BR_S[i]; if (s < BR_S0 + 2) continue;
        var pb = bracoEm(s), wb = bracoLarg(s), bb = wb + 4.5 + Math.sin(s * .11) * 1.5 + Math.sin(s * .27);
        lin = [[-bb, 1], [-wb - .5, .5], [-wb * .75, .4], [-wb * .35, .3], [0, .3], [wb * .35, .3], [wb * .75, .4], [wb + .5, .5], [bb, 1]].map(function (q) {
          var x = pb.x - pb.dz * q[0], z = pb.z + pb.dx * q[0]; return { p: [x, chaoM(x, z) + .45, z], u: [s / 14, q[1]], c: mix3([1, .97, .9], [.72, .95, .92], Math.min(1, Math.max(0, 1 - Math.abs(q[0]) / wb) * 2.2)) }; });
        if (prev) for (k = 0; k < 8; k++) [prev[k], prev[k + 1], lin[k + 1], prev[k], lin[k + 1], lin[k]].forEach(function (v) { A.push(borda, v.p, v.u, v.c); });
        prev = lin;
      }
    })();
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
      [[cx0, cz0], [cx1, cz0], [cx1, cz1], [cx0, cz0], [cx1, cz1], [cx0, cz1]].forEach(function (q) { var yc = chaoM(q[0], q[1]), fc = sst(.6, 3.5, -yc) * .5; A.push(cau, [q[0], yc + .1, q[1]], [q[0] / 30, q[1] / 30], [.35 * fc, .5 * fc, .5 * fc]); });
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
    // rio: correnteza com fios de luz no sentido da água, transparente como o lago; a textura escorre rio abaixo
    var nRio = fbm(97, 3, 4);
    var TX_RIO = pixels(64, 128, function (u, v) {
      var f = nRio(u * 2, v), l = Math.min(1, Math.pow(Math.max(0, Math.sin((u * 3 + f * 1.6) * Math.PI * 2)), 8) * Math.max(0, nRio(u, v * 2) - .4) * 3); return [l * 215, l * 240, l * 255];
    }, true);
    var rioAg = [], visto = {};
    function doLago(a0, b0) { return a0 >= -300 && a0 + 12 <= 192 && b0 >= -520 && b0 + 12 <= -64 && sdLago(a0 + 6, b0 + 6) <= 14; }
    function vRio(x, z) { var q = rioPerto(x, z), raso = q ? Math.min(1, Math.max(0, (q.w - q.d) / q.w)) : 0; return { p: [x, q ? q.y : 0, z], u: [q ? q.lat / 14 : 0, q ? q.s / 24 : 0], c: [.55 - raso * .14, .95 - raso * .07, 1] }; }
    for (var ri = 0; ri < RIO.length; ri++) {
      var rpx = RIO[ri][0], rpz = RIO[ri][1], rq0 = rioPerto(rpx, rpz), rad = rq0.w + 14;
      for (var gx = Math.floor((rpx - rad + 300) / 12); gx <= Math.floor((rpx + rad + 300) / 12); gx++) for (var gz = Math.floor((rpz - rad + 520) / 12); gz <= Math.floor((rpz + rad + 520) / 12); gz++) {
        var ck = gx + ',' + gz; if (visto[ck]) continue; visto[ck] = 1;
        var a0 = -300 + gx * 12, b0 = -520 + gz * 12, qm = rioPerto(a0 + 6, b0 + 6);
        if (doLago(a0, b0) || !qm || qm.d > qm.w + 8 || sdLago(a0 + 6, b0 + 6) < 0) continue;
        var q4 = [vRio(a0, b0), vRio(a0 + 12, b0), vRio(a0 + 12, b0 + 12), vRio(a0, b0 + 12)];
        [0, 1, 2, 0, 2, 3].forEach(function (k) { var v = q4[k], q = rioPerto(v.p[0], v.p[2]), fl = q ? sst(0, 70, q.s - RIO_S0) * .6 : 0; A.push(lago, v.p, [v.p[0] / 50, v.p[2] / 50], v.c); A.push(rioAg, v.p, v.u, [fl, fl, fl]); });
      }
    }
    // braço: até o primeiro degrau é água do lago (mesma grade); daí para cima, uma faixa por patamar
    (function () {
      function cor(q) { var raso = q ? Math.min(1, Math.max(0, (q.w - q.d) / q.w)) : 0; return [.55 - raso * .2, .95 - raso * .1, 1]; }
      for (var gx = Math.floor((BR_CX[0] + 300) / 12); gx * 12 - 300 < BR_CX[1]; gx++) for (var gz = Math.floor((BR_CX[2] + 520) / 12); gz * 12 - 520 < BR_CX[3]; gz++) {
        var a0 = -300 + gx * 12, b0 = -520 + gz * 12, q = bracoPerto(a0 + 6, b0 + 6);
        if (doLago(a0, b0) || !q || q.d > q.w + 9 || q.s > BR_D[0][0] + 8 || sdLago(a0 + 6, b0 + 6) < 0) continue;
        [[a0, b0], [a0 + 12, b0], [a0 + 12, b0 + 12], [a0, b0], [a0 + 12, b0 + 12], [a0, b0 + 12]].forEach(function (v) { var k = bracoPerto(v[0], v[1]), fl = k ? sst(10, 70, k.s - BR_S0) * .5 : 0; A.push(lago, [v[0], 0, v[1]], [v[0] / 50, v[1] / 50], cor(k)); A.push(rioAg, [v[0], .03, v[1]], [k ? k.lat / 14 : 0, k ? -k.s / 24 : 0], [fl, fl, fl]); });
      }
      BR_D.forEach(function (d, i) {
        var ate = i < 2 ? BR_D[i + 1][0] + 7 : BR_S[BR_S.length - 1], n = Math.ceil((ate - d[0]) / 6), y = bracoNivel(d[0] + 1), prev = null;
        for (var k = 0; k <= n; k++) {
          var s = d[0] + (ate - d[0]) * k / n, p = bracoEm(s), w = bracoLarg(s) + 1.5, lin = [-1, -.6, 0, .6, 1].map(function (l) { var x = p.x - p.dz * w * l, z = p.z + p.dx * w * l; return { p: [x, y, z], l: l * w, s: s, c: cor({ w: w, d: Math.abs(l) * w }) }; });
          if (prev) for (var j = 0; j < 4; j++) [prev[j], prev[j + 1], lin[j + 1], prev[j], lin[j + 1], lin[j]].forEach(function (v) { A.push(lago, v.p, [v.p[0] / 50, v.p[2] / 50], v.c); A.push(rioAg, [v.p[0], v.p[1] + .03, v.p[2]], [v.l / 14, -v.s / 24], [.55, .55, .55]); });
          prev = lin;
        }
      });
    })();
    A.lotes.push(A.malha(new Float32Array(lago), TX_AGUA, { a: 'b', agua: 1, refl: 1, uk: [1, 1, 1, .62] }));
    A.lotes.push(A.malha(new Float32Array(rioAg), TX_RIO, { a: 'add', queda: -.28 }));

    // ========== riqueza de detalhes: plantas com folhas recortadas (cartões com alfa), como no resort ==========
    // Cada planta é feita de "cartões": quadros pequenos com uma textura de folhas recortada (o shader descarta o
    // transparente), espalhados pela forma e iluminados pela posição (o lado do sol mais claro, o de baixo e o miolo
    // mais escuros). A copa lisa vira um miolo escuro coberto de cachos de folhas: silhueta recortada, de verdade.
    function folhasEm(x, cx, cy, rr, n, tons, haste) {   // n folhas num círculo, com hastes saindo do centro
      for (var i = 0; i < n; i++) {
        var a = r() * Math.PI * 2, d = Math.sqrt(r()) * rr, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d, s = 3.2 + r() * 3.2, ang = a + (r() - .5) * 1.4, luz = .25 + r() * .75 - d / rr * .25;
        if (haste) { x.strokeStyle = 'rgba(60,70,30,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + Math.cos(a) * d * .3, cy + Math.sin(a) * d * .3); x.lineTo(px, py); x.stroke(); }
        var c = tons[Math.floor(r() * tons.length)];
        x.save(); x.translate(px, py); x.rotate(ang);
        var g = x.createLinearGradient(0, -s * .5, 0, s * .5);
        g.addColorStop(0, 'rgb(' + Math.min(255, c[0] + 70 * luz | 0) + ',' + Math.min(255, c[1] + 80 * luz | 0) + ',' + Math.min(255, c[2] + 40 * luz | 0) + ')');
        g.addColorStop(1, 'rgb(' + (c[0] * .55 | 0) + ',' + (c[1] * .6 | 0) + ',' + (c[2] * .55 | 0) + ')');
        x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, s, s * .48, 0, 0, 7); x.fill();
        x.strokeStyle = 'rgba(20,50,10,.45)'; x.lineWidth = .6; x.beginPath(); x.moveTo(-s * .9, 0); x.lineTo(s * .9, 0); x.stroke();
        if (luz > .78) { x.fillStyle = 'rgba(255,255,220,.45)'; x.beginPath(); x.ellipse(-s * .25, -s * .12, s * .4, s * .1, 0, 0, 7); x.fill(); }
        x.restore();
      }
    }
    var TONS_FOLHA = [[70, 135, 38], [58, 120, 34], [88, 150, 44], [64, 128, 50], [96, 140, 36]];
    var TX_RAMO = A.texCanvas(128, 128, function (x, w, h) { x.clearRect(0, 0, w, h); folhasEm(x, w / 2, h / 2, w * .42, 150, TONS_FOLHA, true); folhasEm(x, w / 2, h / 2, w * .22, 40, TONS_FOLHA, false); }, 'recorte');
    // tufo de grama: lâminas curvas de alturas e verdes diferentes, algumas secas na ponta
    var TX_TUFO = A.texCanvas(64, 64, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var i = 0; i < 46; i++) { var bx = 6 + r() * 52, alt = 22 + r() * 40, v = 100 + r() * 100 | 0, seca = r() < .18;
        x.strokeStyle = seca ? 'rgb(' + (v * .85 | 0) + ',' + (v * .8 | 0) + ',' + (v * .35 | 0) + ')' : 'rgb(' + (v * .42 | 0) + ',' + v + ',' + (v * .25 | 0) + ')'; x.lineWidth = 1.4 + r();
        x.beginPath(); x.moveTo(bx, h); x.quadraticCurveTo(bx + (r() - .5) * 10, h - alt * .6, bx + (r() - .5) * 22, h - alt); x.stroke(); }
    }, 'recorte');
    // samambaia: folha com a nervura central e folíolos em pares que diminuem até a ponta
    var TX_SAMAMBAIA = A.texCanvas(64, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h); x.strokeStyle = '#3c6b22'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 2); x.stroke();
      for (var yy = h - 8; yy > 4; yy -= 5) { var f = 1 - yy / h, lg = (1 - Math.abs(f - .35) * 1.3) * w * .44;
        [-1, 1].forEach(function (l) { var v = 110 + r() * 60 | 0; x.fillStyle = 'rgb(' + (v * .45 | 0) + ',' + v + ',' + (v * .3 | 0) + ')'; x.beginPath(); x.ellipse(w / 2 + l * lg * .5, yy - 2, lg * .5, 2.4, l * -.35, 0, 7); x.fill(); }); }
    }, 'recorte');
    // junco da margem: folhas finas e altas, com taboas marrons
    var TX_JUNCO = A.texCanvas(32, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var i = 0; i < 14; i++) { var bx = 4 + r() * 24, v = 90 + r() * 70 | 0; x.strokeStyle = 'rgb(' + (v * .5 | 0) + ',' + v + ',' + (v * .3 | 0) + ')'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(bx, h); x.quadraticCurveTo(bx + (r() - .5) * 6, h * .5, bx + (r() - .5) * 12, 6 + r() * 30); x.stroke(); }
      for (var k = 0; k < 2; k++) { var tx2 = 10 + k * 12, ty = 14 + r() * 14; x.strokeStyle = '#6a7a35'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(tx2, h); x.lineTo(tx2, ty); x.stroke(); x.fillStyle = '#6b4424'; x.beginPath(); x.ellipse(tx2, ty + 10, 2.6, 9, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,220,180,.25)'; x.fillRect(tx2 - 1.5, ty + 4, 1, 10); }
    }, 'recorte');
    // vitória-régia: disco com o corte, nervuras do centro para a borda; às vezes uma flor rosa
    var TX_VITORIA = A.texCanvas(64, 64, function (x, w, h) {
      x.clearRect(0, 0, w, h); var g = x.createRadialGradient(28, 26, 4, 32, 32, 30); g.addColorStop(0, '#7fc24a'); g.addColorStop(1, '#3f7f2a');
      x.fillStyle = g; x.beginPath(); x.moveTo(32, 32); x.arc(32, 32, 29, .25, Math.PI * 2 - .05); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(30,70,20,.5)'; x.lineWidth = .8; for (var k = 0; k < 14; k++) { var a = .3 + k / 14 * 5.9; x.beginPath(); x.moveTo(32, 32); x.lineTo(32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28); x.stroke(); }
      x.strokeStyle = 'rgba(200,240,150,.6)'; x.lineWidth = 1.2; x.beginPath(); x.arc(32, 32, 28, .3, Math.PI * 2 - .1); x.stroke();
    }, false);
    var TX_FLORLAGO = A.texCanvas(32, 32, function (x, w, h) { x.clearRect(0, 0, w, h); for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2; x.fillStyle = k % 2 ? '#ffc3dc' : '#ff8fbd'; x.beginPath(); x.ellipse(16 + Math.cos(a) * 7, 16 + Math.sin(a) * 7, 7, 3, a, 0, 7); x.fill(); } x.fillStyle = '#ffe27a'; x.beginPath(); x.arc(16, 16, 3.5, 0, 7); x.fill(); }, 'recorte');
    // árvores ao longe: silhuetas recortadas (copa verde à esquerda, ipê florido à direita), para os bosques dos morros
    var TX_LONGE = A.texCanvas(512, 256, function (x, w, h) {
      x.clearRect(0, 0, w, h); var mapa = r; r = A.rnd(555);   // sorteio à parte: o do mapa tem que andar sempre o mesmo tanto
      function arv(cx, tons, flor) {
        x.strokeStyle = flor ? '#4c4a56' : '#54402a'; x.lineCap = 'round';
        [[0, 256, 0, 130, 15], [0, 190, -48, 118, 8], [0, 180, 50, 112, 8], [0, 160, -18, 80, 7], [0, 160, 22, 74, 7]].forEach(function (g) { x.lineWidth = g[4]; x.beginPath(); x.moveTo(cx + g[0], g[1]); x.quadraticCurveTo(cx + g[2] * .35, (g[1] + g[3]) / 2, cx + g[2], g[3]); x.stroke(); });
        // copa em vários volumes: os de trás mais escuros, os do alto e da esquerda mais claros
        [[-64, 116, 44, .62], [66, 112, 44, .58], [2, 112, 52, .66], [-40, 82, 44, .86], [42, 80, 44, .8], [0, 56, 46, 1.02], [-26, 62, 32, 1.12]].forEach(function (b) {
          folhasEm(x, cx + b[0], b[1], b[2], flor ? 100 : 130, tons.map(function (c) { return c.map(function (v) { return v * (flor ? .72 + b[3] * .3 : b[3]); }); }), false);
        });
      }
      arv(128, TONS_FOLHA, false); arv(384, [[232, 232, 224], [244, 242, 236], [214, 214, 204]], true);
      r = mapa; for (var gasta = 0; gasta < 2160; gasta++) r();
    }, 'recorte');
    var TX_FLORADA = A.texCanvas(128, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var i = 0; i < 70; i++) {
        var a = r() * Math.PI * 2, d = Math.sqrt(r()) * w * .4, px = w / 2 + Math.cos(a) * d, py = h / 2 + Math.sin(a) * d, s = 3 + r() * 3, luz = .6 + r() * .4 - d / w * .4;
        for (var k = 0; k < 5; k++) {
          var b = k / 5 * Math.PI * 2 + a, v = 150 + 105 * luz | 0;
          x.fillStyle = 'rgb(' + v + ',' + v + ',' + (v * .96 | 0) + ')'; x.beginPath(); x.ellipse(px + Math.cos(b) * s * .6, py + Math.sin(b) * s * .6, s * .62, s * .38, b, 0, 7); x.fill();
        }
        x.fillStyle = 'rgba(120,80,30,.7)'; x.beginPath(); x.arc(px, py, s * .25, 0, 7); x.fill();
      }
    }, 'recorte');
    var floradas = [];
    function florada(cx, cy, cz, rx, ry, rz, cor, dens) {   // como a folhagem, mas com cachos de flores
      var area = rx * ry + ry * rz + rx * rz, n = Math.max(5, Math.min(30, Math.round(area * .05 * (dens || 1)))), tam = Math.pow(rx * ry * rz, 1 / 3);
      for (var k = 0; k < n; k++) {
        var u = r() * Math.PI * 2, v = Math.asin(r() * 1.6 - .6), nn = [Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u)], fundo = .85 + r() * .22;
        var c = [cx + nn[0] * rx * fundo, cy + nn[1] * ry * fundo, cz + nn[2] * rz * fundo];
        var dir = norm([nn[0] + (r() - .5) * .9, nn[1] + (r() - .5) * .9, nn[2] + (r() - .5) * .9]), ref = Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
        var t1 = norm(cruzV(dir, ref)), t2 = cruzV(dir, t1), ang = r() * 6.3, ca = Math.cos(ang), sa = Math.sin(ang), s = tam * (.54 + r() * .24);
        var e1 = [(t1[0] * ca + t2[0] * sa) * s, (t1[1] * ca + t2[1] * sa) * s, (t1[2] * ca + t2[2] * sa) * s], e2 = [(-t1[0] * sa + t2[0] * ca) * s, (-t1[1] * sa + t2[1] * ca) * s, (-t1[2] * sa + t2[2] * ca) * s];
        var L = Math.max(0, nn[0] * SOLA[0] + nn[1] * SOLA[1] + nn[2] * SOLA[2]), f = .62 + .45 * L + .12 * (.5 + .5 * nn[1]);
        cartao(floradas, c, e1, e2, [cor[0] * f, cor[1] * f, cor[2] * f]);
      }
    }
    var folhas = [], tufos = [], samamb = [], juncos = [], vitorias = [], floresLago = [], longe = [];
    function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    function cruzV(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function cartao(arr, c, e1, e2, cor, u0, u1) {   // quadro centrado em c, meio-eixos e1 e e2
      u0 = u0 || 0; u1 = u1 == null ? 1 : u1;
      var P = function (a, b) { return [c[0] + e1[0] * a + e2[0] * b, c[1] + e1[1] * a + e2[1] * b, c[2] + e1[2] * a + e2[2] * b]; };
      var q = [[P(-1, -1), [u0, 0]], [P(1, -1), [u1, 0]], [P(1, 1), [u1, 1]], [P(-1, 1), [u0, 1]]];   // (texturas sobem com FLIP_Y: v 0 é o pé da imagem)
      [0, 1, 2, 0, 2, 3].forEach(function (k) { A.push(arr, q[k][0], q[k][1], cor); });
    }
    // cachos de folhas cobrindo um elipsoide; a cor vem da posição (sol do alto à esquerda, como o resto da cena)
    var rMapa = r, rExtra = A.rnd(4321);
    function folhagem(cx, cy, cz, rx, ry, rz, verde, dens, minimo) {   // minimo: cachos a mais nas copas pequenas, num sorteio à parte (o do mapa não anda, e nada muda de lugar)
      var area = rx * ry + ry * rz + rx * rz, n = Math.max(6, Math.min(34, Math.round(area * .055 * (dens || 1)))), tam = Math.pow(rx * ry * rz, 1 / 3), tom = .9 + rMapa() * .2;
      var tot = Math.max(n, minimo || 0), rm = rMapa;
      for (var k = 0; k < tot; k++) {
        var r = k < n ? rm : rExtra;
        var u = r() * Math.PI * 2, v = Math.asin(r() * 1.75 - .75), nn = [Math.cos(v) * Math.cos(u), Math.sin(v), Math.cos(v) * Math.sin(u)], fundo = .8 + r() * .24;
        var c = [cx + nn[0] * rx * fundo, cy + nn[1] * ry * fundo, cz + nn[2] * rz * fundo];
        var dir = norm([nn[0] + (r() - .5) * .9, nn[1] + (r() - .5) * .9, nn[2] + (r() - .5) * .9]), ref = Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
        var t1 = norm(cruzV(dir, ref)), t2 = cruzV(dir, t1), ang = r() * 6.3, ca = Math.cos(ang), sa = Math.sin(ang), s = tam * (.56 + r() * .26);
        var e1 = [(t1[0] * ca + t2[0] * sa) * s, (t1[1] * ca + t2[1] * sa) * s, (t1[2] * ca + t2[2] * sa) * s], e2 = [(-t1[0] * sa + t2[0] * ca) * s, (-t1[1] * sa + t2[1] * ca) * s, (-t1[2] * sa + t2[2] * ca) * s];
        var L = Math.max(0, nn[0] * SOLA[0] + nn[1] * SOLA[1] + nn[2] * SOLA[2]), f = (.5 + .6 * L + .18 * (.5 + .5 * nn[1])) * (.75 + .3 * (fundo - .8) / .24) * tom;
        cartao(folhas, c, e1, e2, [(1.02 + verde[0]) * f, (1 + verde[1] * .35) * f, (.95 + verde[2]) * f]);
      }
    }

    // ---------- árvores redondas e brilhantes ----------
    var tron = [], copa = [];
    // só árvores brasileiras: jequitibá (mais comum), pau-brasil, embaúba, jerivá e ipê-branco (o amarelo só em pontos escolhidos: a paleta é verde, azul e branco)
    var TIPOS = ['jequitiba', 'jequitiba', 'paubrasil', 'embauba', 'jeriva', 'jequitiba', 'ipeBranco', 'embauba'];
    function tronco(cx, y, cz, rr, h, cor, inclX, inclZ) {
      var n = 6; inclX = inclX || 0; inclZ = inclZ || 0;
      for (var k = 0; k < n; k++) { var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2; A.quadL(tron, [cx + Math.cos(a0) * rr, y, cz + Math.sin(a0) * rr], [cx + Math.cos(a1) * rr, y, cz + Math.sin(a1) * rr], [cx + inclX + Math.cos(a1) * rr * .7, y + h, cz + inclZ + Math.sin(a1) * rr * .7], [cx + inclX + Math.cos(a0) * rr * .7, y + h, cz + inclZ + Math.sin(a0) * rr * .7], 0, 1, 0, 2, cor || [1, 1, 1], .5); }
    }
    // distância ao enquadramento mais próximo: o que fica longe de todos é montado com menos polígonos
    var LUGARES_V = Object.keys((A.op && A.op.tomadas) || {}).map(function (k) { return A.op.tomadas[k].e; });
    function longeDe(x, z) { var d = 1e9; LUGARES_V.forEach(function (e) { d = Math.min(d, Math.hypot(x - e[0], z - e[2])); }); return LUGARES_V.length ? d : 0; }
    // cartões (6 vértices cada): longe fica um a cada 2 (ou a cada 3), maior, para a copa continuar cheia
    function rareia(arr, d1, d2) {
      var o = [], vez = 0;
      for (var i = 0; i < arr.length; i += 48) {
        var c = [0, 1, 2].map(function (k) { return (arr[i + k] + arr[i + 16 + k]) / 2; }), d = longeDe(c[0], c[2]), n = d > d2 ? 3 : d > d1 ? 2 : 1, f = n === 3 ? 1.65 : n === 2 ? 1.38 : 1;
        if (vez++ % n) continue;
        for (var v = 0; v < 48; v++) o.push(v % 8 < 3 ? c[v % 8] + (arr[i + v] - c[v % 8]) * f : arr[i + v]);
      }
      return new Float32Array(o);
    }
    function bola(cx, cy, cz, rx0, ry0, rz0, verde) {   // miolo facetado (mais escuro) coberto de cachos de folhas
      folhagem(cx, cy, cz, rx0, ry0, rz0, verde, 0, 20);
      var rx = rx0 * .66, ry = ry0 * .62, rz = rz0 * .66;
      var perto = longeDe(cx, cz) < 220, N = perto ? 8 : 6, Mv = perto ? 5 : 4, tom = .55 + r() * .1;
      function P(ii, jj) { var u = ii / N * Math.PI * 2, v = jj / Mv * Math.PI - Math.PI / 2, nx = Math.cos(v) * Math.cos(u), ny = Math.sin(v), nz = Math.cos(v) * Math.sin(u); return { p: [cx + nx * rx, cy + ny * ry, cz + nz * rz], l: Math.max(0, nx * -.4 + ny * .8 + nz * .4) * .7 }; }
      for (var ii = 0; ii < N; ii++) for (var jj = 0; jj < Mv; jj++) {
        var q = [P(ii, jj), P(ii + 1, jj), P(ii + 1, jj + 1), P(ii, jj + 1)];
        [[0, 1, 2], [0, 2, 3]].forEach(function (t) { t.forEach(function (k) { var L = q[k].l; A.push(copa, q[k].p, [k % 2, k > 1 ? 1 : 0], [(.62 + verde[0] + tom * .2) * (.4 + L * .4), (.62 + verde[1] * .5 + tom * .2) * (.4 + L * .4), (.62 + verde[2] + tom * .1) * (.4 + L * .4)]); }); });
      }
    }
    var VISTAS = Object.keys((A.op && A.op.tomadas) || {}).map(function (k) { return A.op.tomadas[k]; });
    function vistaLivre(x, z) {
      if (Math.hypot(x + 320, z + 400) < 72 || Math.hypot(x - 95, z + 150) < 38) return false;   // longe do domo e do mirante
      return VISTAS.every(function (tm) {
        var ex = tm.e[0], ez = tm.e[2], dx = tm.c[0] - ex, dz = tm.c[2] - ez, L2 = dx * dx + dz * dz, f = Math.max(0, Math.min(1, ((x - ex) * dx + (z - ez) * dz) / L2));
        return Math.hypot(x - ex - dx * f, z - ez - dz * f) > 28 + f * 20;
      });
    }
    var PLANTADAS = [];   // [x, z, raio da copa]
    function arvore(cx, cz, s, tipo) {
      var cala = noBraco(cx, cz, 9), nA = [tron.length, copa.length, folhas.length, floradas.length];
      if (!cala) PLANTADAS.push([cx, cz, s * 1.2]);
      var y = altura(cx, cz) - 1, sombraR = s;
      tipo = tipo || TIPOS[Math.floor(r() * TIPOS.length)];
      var k, a, bx, bz;
      if (tipo === 'ipeAmarelo' || tipo === 'ipeBranco') {   // ipê em flor: galhos abertos e a copa toda de flores, poucas folhas
        var corI = tipo === 'ipeAmarelo' ? [1.38, 1.08, .16] : [1.32, 1.3, 1.22], g0 = r() * 6.3;
        tronco(cx, y, cz, s * .11, s * 1.2);
        for (k = 0; k < 4; k++) {
          a = g0 + k / 4 * Math.PI * 2 + (r() - .5) * .5; bx = Math.cos(a) * s * .55; bz = Math.sin(a) * s * .55;
          tronco(cx, y + s * 1.1, cz, s * .055, s * .8, null, bx, bz);
          florada(cx + bx * 1.1, y + s * 2 + (r() - .5) * s * .3, cz + bz * 1.1, s * .55, s * .42, s * .55, corI);
        }
        florada(cx, y + s * 2.3, cz, s * .62, s * .46, s * .62, corI);
        folhagem(cx, y + s * 1.95, cz, s * .7, s * .4, s * .7, [.3, .6, .15], .25);
        sombraR = s;
      } else if (tipo === 'quaresmeira') {   // copa verde arredondada salpicada de flores roxas
        tronco(cx, y, cz, s * .1, s * 1.1); bola(cx, y + s * 1.75, cz, s * .85, s * .6, s * .85, [.28, .56, .16]);
        florada(cx, y + s * 1.8, cz, s * .95, s * .68, s * .95, [.82, .42, 1.15], .7); sombraR = s;
      } else if (tipo === 'embauba') {       // tronco claro e fino, galhos em candelabro e folhas prateadas em sombrinha
        tronco(cx, y, cz, s * .075, s * 2.2, [1.35, 1.38, 1.35]);
        var g1 = r() * 6.3;
        for (k = 0; k < 5; k++) {
          a = g1 + k / 5 * Math.PI * 2; bx = Math.cos(a) * s * .45; bz = Math.sin(a) * s * .45;
          tronco(cx, y + s * 1.9, cz, s * .04, s * .55, [1.35, 1.38, 1.35], bx, bz);
          folhagem(cx + bx * 1.15, y + s * 2.5, cz + bz * 1.15, s * .5, s * .24, s * .5, [.55, .5, .55], 1.6);
        }
        sombraR = s * .7;
      } else if (tipo === 'jeriva') {        // jerivá: palmeira de folhas arqueadas
        var pj = [cx, y + 1, cz, s * 3.1, .04 + r() * .1, r() * 6.3]; if (!cala) A.palmeira(pj); sombraR = s * .6;
      } else if (tipo === 'paubrasil') {     // tronco escuro, copa irregular e florzinhas amarelas
        tronco(cx, y, cz, s * .1, s * 1.3, [.8, .62, .58]);
        bola(cx, y + s * 1.85, cz, s * .7, s * .5, s * .7, [.24, .52, .12]); bola(cx + s * .5, y + s * 1.6, cz - s * .2, s * .45, s * .38, s * .45, [.24, .52, .12]); bola(cx - s * .45, y + s * 1.65, cz + s * .25, s * .45, s * .38, s * .45, [.24, .52, .12]);
        florada(cx, y + s * 1.85, cz, s * .66, s * .48, s * .66, [1.32, 1.1, .2], .3); florada(cx + s * .5, y + s * 1.6, cz - s * .2, s * .42, s * .36, s * .42, [1.32, 1.1, .2], .1); sombraR = s;
      } else {                                // jequitibá: tronco alto e reto, copa larga em vários volumes
        tronco(cx, y, cz, s * .14, s * 1.9); tronco(cx, y + s * 1.4, cz, s * .06, s * .7, null, s * .6, s * .1); tronco(cx, y + s * 1.4, cz, s * .06, s * .7, null, -s * .55, -s * .15);
        bola(cx, y + s * 2.55, cz, s * 1, s * .55, s * 1, [.26, .55, .15]); bola(cx + s * .75, y + s * 2.2, cz + s * .1, s * .62, s * .45, s * .62, [.28, .57, .15]); bola(cx - s * .7, y + s * 2.25, cz - s * .15, s * .62, s * .45, s * .62, [.28, .57, .15]);
        sombraR = s * 1.3;
      }
      if (cala) { tron.length = nA[0]; copa.length = nA[1]; folhas.length = nA[2]; floradas.length = nA[3]; return; }
      A.sombra(cx, y + 1, cz, sombraR);
    }
    for (var t1 = 0; t1 < 34; t1++) {
      var tx = -520 + r() * 1100, tz = -760 + r() * 760;
      if (sdAgua(tx, tz) > 30 && Math.hypot(tx, tz - 60) > 60 && vistaLivre(tx, tz)) arvore(tx, tz, 12 + r() * 10);
    }
    arvore(-95, -10, 18, 'ipeAmarelo'); arvore(110, -60, 15, 'jequitiba'); arvore(-140, -60, 16, 'jeriva'); arvore(150, -110, 14, 'paubrasil');
    A.extras.push(A.malha(new Float32Array(tron), null, { tx: TX_CASCA }));
    A.extras.push(A.malha(new Float32Array(copa), null, { tx: TX_COPA, vento: .25, freq: 1 }));

    // ---------- flores e capim ----------
    var flo = [];
    function cruz(a, cx, cz, s) { var y = altura(cx, cz), g = r() * 3; if (noBraco(cx, cz, 1)) return; [g, g + Math.PI / 2].forEach(function (an) { var dx = Math.cos(an) * s, dz = Math.sin(an) * s; A.quadL(a, [cx - dx, y, cz - dz], [cx + dx, y, cz + dz], [cx + dx, y + s * 1.6, cz + dz], [cx - dx, y + s * 1.6, cz - dz], 0, 1, 0, 1, [1, 1, 1], .85); }); }
    for (var f1 = 0; f1 < 160; f1++) { var fx = -320 + r() * 560, fz = -240 + r() * 300; if (sdAgua(fx, fz) > 12) cruz(flo, fx, fz, 2 + r() * 1.6); }
    A.extras.push(A.malha(new Float32Array(flo), null, { miudo: 1, tx: TX_FLOR, vento: .3, freq: 1.3 }));

    // ---------- turbinas eólicas na crista, pás girando ----------
    // peça torneada: perfil [[altura, raio]] girado em n lados com luz lisa; leva(x, y, z) põe o eixo y no mundo
    function torno(arr, perfil, n, cor, leva) {
      var L = perfil.length, P = function (i, k) {
        var a = k / n * Math.PI * 2, p = perfil[i], p0 = perfil[Math.max(0, i - 1)], p1 = perfil[Math.min(L - 1, i + 1)], dy = p1[0] - p0[0], dr = p1[1] - p0[1], l = Math.hypot(dy, dr) || 1;
        var o = leva(0, 0, 0), q = leva(Math.cos(a) * dy / l, -dr / l, Math.sin(a) * dy / l), nn = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], d = Math.max(0, nn[0] * SOLA[0] + nn[1] * SOLA[1] + nn[2] * SOLA[2]), f = .62 + .42 * d + .06 * nn[1];
        return { p: leva(Math.cos(a) * p[1], p[0], Math.sin(a) * p[1]), u: [k / n, i / (L - 1)], c: [cor[0] * f, cor[1] * f, cor[2] * f] };
      };
      for (var i = 0; i < L - 1; i++) for (var k = 0; k < n; k++) { var q = [P(i, k), P(i, k + 1), P(i + 1, k + 1), P(i + 1, k)]; [0, 1, 2, 0, 2, 3].forEach(function (j) { A.push(arr, q[j].p, q[j].u, q[j].c); }); }
    }
    var torre = [], pas = [];
    (function () {   // pá: raiz fina, corda máxima a 20% e ponta afilada, com torção
      var PF = [[2, .9, .9], [6, 1.1, 1.1], [11, 3.6, .7], [18, 3.3, .5], [28, 2.6, .35], [40, 1.8, .2], [49, 1.1, .12], [52, .2, .05]];   // [distância, corda, espessura]
      for (var k = 0; k < 3; k++) {
        var a0 = k / 3 * Math.PI * 2, ca = Math.cos(a0), sa = Math.sin(a0), prev = null;
        PF.forEach(function (s) {
          var tor = .5 * (1 - s[0] / 52), P = [[-.35, 0], [.2, s[2]], [.65, 0], [.2, -s[2]]].map(function (q) { var x = q[0] * s[1], z = q[1] + x * tor; return [ca * s[0] - sa * x, sa * s[0] + ca * x, z]; });
          if (prev) for (var j = 0; j < 4; j++) A.quadL(pas, prev[j], prev[(j + 1) % 4], P[(j + 1) % 4], P[j], .2, .8, .4, .6, [1, 1, 1], .74);
          prev = P;
        });
      }
      torno(pas, [[-2.6, 2.3], [-.5, 2.5], [1.4, 1.9], [2.8, .9], [3.3, 0]], 10, [1, 1.01, 1.03], function (x, y, z) { return [x, z, y]; });   // cubo
    })();
    var pasL = A.malha(new Float32Array(pas), null, { tx: TX_TURBINA });
    [[-560, -860], [-340, -930], [-120, -880], [100, -950], [320, -890], [540, -940]].forEach(function (p, k) {
      var y = altura(p[0], p[1]) - 2, H = 120;
      torno(torre, [[0, 5], [1.6, 5], [2, 3.7], [H * .5, 2.9], [H, 2]], 12, [1, 1, 1], function (a, b, c) { return [p[0] + a, y + b, p[1] + c]; });
      torno(torre, [[-7.5, 0], [-7, 1.7], [-5, 2.6], [2, 2.9], [6.6, 2.4], [6.8, 0]], 10, [.97, .98, 1], function (a, b, c) { return [p[0] + a, y + H + 2 + c, p[1] + b]; });
      var ph = k * 1.3, vel = .9 + (k % 3) * .2;
      A.movel(pasL, function (t) { return M(p[0], y + H + 2, p[1] + 9.2, 0, 0, t * vel + ph); });
    });
    A.extras.push(A.malha(new Float32Array(torre), null, { tx: TX_TURBINA }));

    // ========== bichos com mais polígonos, como os do Aero clássico ==========
    // Superfícies lisas: cada bicho é montado com "tubos" (uma espinha com seções elípticas) e nadadeiras/asas em
    // leque; cada vértice guarda a sua normal, e a luz é calculada por vértice (difusa + céu + um brilho de gel no
    // alto), então o corpo fica arredondado em vez de facetado. Os que mexem o corpo (peixes, pombas, borboletas,
    // libélulas) são remontados a cada quadro; os rígidos (cisnes, golfinho, peixe do aquário) são assados uma vez.
    var BH = (function () { var v = [SOLA[0], SOLA[1] + 1, SOLA[2]], l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; })();
    function n3(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    function cr3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function mixC(a, b, f) { f = Math.max(0, Math.min(1, f)); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    function luzB(n, cor, duplo, br) {
      var d = n[0] * SOLA[0] + n[1] * SOLA[1] + n[2] * SOLA[2]; d = Math.max(0, duplo ? Math.abs(d) : d);
      var ny = duplo ? Math.abs(n[1]) : n[1], s = Math.pow(Math.max(0, n[0] * BH[0] + n[1] * BH[1] + n[2] * BH[2]), 22) * (br == null ? .5 : br);
      var f = duplo ? .66 + .38 * d + .1 * ny : .42 + .55 * d + .16 * (.5 + .5 * ny);   // nadadeiras e asas: finas, a luz passa (mais claras)
      return [cor[0] * f + s, cor[1] * f + s, cor[2] * f + s];
    }
    // para o material de pele brilhante (22c): a luz é por pixel, então vai a cor pura, com a normal no lugar do uv
    function octN(n, nad) { var l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1, x = n[0] / l, y = n[1] / l; if (n[2] < 0) { var a = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(x)) * (y < 0 ? -1 : 1); x = a; } return [x + (nad ? 4 : 0), y]; }
    function bicho() { return { v: [] }; }
    function vtx(m, p, n, c, duplo, uv, k) { m.v.push({ p: p, n: n, c: c, d: duplo ? 1 : 0, u: uv || [0, 0], g: m.tag || '', k: k || 0 }); }
    function triB(m, a, b, c, cor, uv) {   // triângulo de nadadeira/asa: dos dois lados, normal da face
      var n = n3(cr3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
      var cs = Array.isArray(cor[0]) ? cor : [cor, cor, cor];
      vtx(m, a, n, cs[0], 1, uv); vtx(m, b, n, cs[1], 1, uv); vtx(m, c, n, cs[2], 1, uv);
    }
    // tubo liso: sec = [{c:[x,y,z], w, h, cor?}], nl lados; cor(u, sn) dá a cor pelo comprimento (u) e altura na seção (sn)
    function tuboB(m, sec, nl, cor, uv) {
      var L = sec.length, an = [], ant = null;
      for (var i = 0; i < L; i++) {
        var a = sec[Math.max(0, i - 1)], b = sec[Math.min(L - 1, i + 1)], tg = n3([b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]]);
        // o "lado" de cada anel segue o do anel anterior (sem saltos quando o tubo fica na vertical, como no pescoço)
        var lado = ant ? n3([ant[0] - tg[0] * (ant[0] * tg[0] + ant[1] * tg[1] + ant[2] * tg[2]), ant[1] - tg[1] * (ant[0] * tg[0] + ant[1] * tg[1] + ant[2] * tg[2]), ant[2] - tg[2] * (ant[0] * tg[0] + ant[1] * tg[1] + ant[2] * tg[2])])
          : Math.abs(tg[1]) > .97 ? [1, 0, 0] : n3(cr3([0, 1, 0], tg)), cima = cr3(tg, lado); ant = lado;
        var ds = Math.hypot(b.c[0] - a.c[0], b.c[1] - a.c[1], b.c[2] - a.c[2]) || 1, dr = ((b.w + b.h) - (a.w + a.h)) / 2 / ds, s = sec[i], anel = [];
        for (var k = 0; k <= nl; k++) {
          var ang = k / nl * Math.PI * 2, cs = Math.cos(ang), sn = Math.sin(ang);
          var pp = [s.c[0] + lado[0] * cs * s.w + cima[0] * sn * s.h, s.c[1] + lado[1] * cs * s.w + cima[1] * sn * s.h, s.c[2] + lado[2] * cs * s.w + cima[2] * sn * s.h];
          var nr = [lado[0] * cs * s.h + cima[0] * sn * s.w, lado[1] * cs * s.h + cima[1] * sn * s.w, lado[2] * cs * s.h + cima[2] * sn * s.w], nl2 = Math.hypot(nr[0], nr[1], nr[2]);
          var nn = nl2 < 1e-4 ? [tg[0] * (i ? 1 : -1), tg[1] * (i ? 1 : -1), tg[2] * (i ? 1 : -1)] : n3([nr[0] / nl2 - tg[0] * dr, nr[1] / nl2 - tg[1] * dr, nr[2] / nl2 - tg[2] * dr]);
          anel.push({ p: pp, n: nn, c: s.cor || cor(i / (L - 1), sn, cs), k: i / (L - 1) });
        }
        an.push(anel);
      }
      for (i = 0; i < L - 1; i++) for (k = 0; k < nl; k++) {
        var q = [an[i][k], an[i + 1][k], an[i + 1][k + 1], an[i][k + 1]];
        [0, 1, 2, 0, 2, 3].forEach(function (j) { vtx(m, q[j].p, q[j].n, q[j].c, 0, uv, q[j].k); });
      }
    }
    function suave(keys, n) {   // reamostra seções-chave em n seções com interpolação suave (cúbica de Catmull-Rom)
      var out = [];
      for (var i = 0; i < n; i++) {
        var f = i / (n - 1) * (keys.length - 1), k = Math.min(keys.length - 2, Math.floor(f)), u = f - k;
        var p0 = keys[Math.max(0, k - 1)], p1 = keys[k], p2 = keys[k + 1], p3 = keys[Math.min(keys.length - 1, k + 2)];
        var cm = function (a, b, c, d) { return .5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u); };
        var o = []; for (var j = 0; j < p1.length; j++) o.push(cm(p0[j], p1[j], p2[j], p3[j]));
        out.push(o);
      }
      return out;
    }
    function assaB(m, arr) { m.v.forEach(function (v) { A.push(arr, v.p, v.u, luzB(v.n, v.c, v.d)); }); }
    // emite um bicho no mundo: deforma (def) no espaço do bicho, inclina (pitch: nariz para cima), gira (yaw) e escala
    function emiteB(arr, m, x, y, z, yaw, pitch, s, def) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0);
      for (var i = 0; i < m.v.length; i++) {
        var v = m.v[i], q = def ? def(v.p) : v.p, n = v.n;
        var y1 = q[1] * cp + q[2] * sp, z1 = -q[1] * sp + q[2] * cp, ny = n[1] * cp + n[2] * sp, nz = -n[1] * sp + n[2] * cp;
        A.push(arr, [x + (q[0] * cy + z1 * sy) * s, y + y1 * s, z + (-q[0] * sy + z1 * cy) * s], v.u, luzB([n[0] * cy + nz * sy, ny, -n[0] * sy + nz * cy], v.c, v.d));
      }
    }
    function olhoB(m, c, lado, r, iris) {   // olho: disco escuro com aro colorido e um pontinho de brilho
      var nn = [lado, 0, 0], N = 5;
      for (var k = 0; k < N; k++) {
        var a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2;
        var P = function (a, rr) { return [c[0] + lado * .02, c[1] + Math.sin(a) * rr, c[2] + Math.cos(a) * rr]; };
        vtx(m, [c[0] + lado * .03, c[1], c[2]], nn, [.02, .02, .04]); vtx(m, P(a0, r * .62), nn, [.02, .02, .04]); vtx(m, P(a1, r * .62), nn, [.02, .02, .04]);
        if (iris) { vtx(m, P(a0, r * .62), nn, iris); vtx(m, P(a0, r), nn, iris); vtx(m, P(a1, r), nn, iris); vtx(m, P(a0, r * .62), nn, iris); vtx(m, P(a1, r), nn, iris); vtx(m, P(a1, r * .62), nn, iris); }
      }
      var b = [c[0] + lado * .05, c[1] + r * .3, c[2] + r * .15]; vtx(m, b, nn, [2, 2, 2]); vtx(m, [b[0], b[1] - r * .25, b[2] + r * .1], nn, [2, 2, 2]); vtx(m, [b[0], b[1] - r * .1, b[2] - r * .25], nn, [2, 2, 2]);
    }

    // ---------- peixinhos dourados: corpo liso de 12 lados, cauda em leque dupla, dorsal, peitorais e olhos ----------
    // três pelagens: dourado-laranja, kohaku (branco e vermelho) e amarelo-limão
    var PELAGEM = [
      { costas: [.95, .3, .06], flanco: [1, .6, .14], barriga: [1, .93, .74], nad: [1, .52, .18], ponta: [1, .85, .6] },
      { costas: [.95, .2, .12], flanco: [1, .97, .93], barriga: [1, 1, .97], nad: [1, .95, .92], ponta: [1, .55, .45] },
      { costas: [1, .72, .05], flanco: [1, .9, .3], barriga: [1, .98, .82], nad: [1, .82, .25], ponta: [1, .97, .7] },
      { costas: [.02, .12, .75], flanco: [.05, .42, 1.15], barriga: [.35, .8, 1.2], nad: [1.15, .85, .05], ponta: [1.2, 1.05, .3] },       // cirurgião-azul
      { costas: [1.1, .3, .02], flanco: [1.25, .48, .04], barriga: [1.2, .7, .25], nad: [1.2, .45, .05], ponta: [.15, .1, .12], faixa: 1 },   // palhaço
      { costas: [.15, .5, .8], flanco: [.75, 1, 1.1], barriga: [1.15, 1.18, 1.18], nad: [.4, .8, 1.05], ponta: [.95, 1.12, 1.18] }         // prata e azul-claro
    ];
    function peixeB(pl) {
      var m = bicho(), K = [[3.1, 0, 0, .02], [2.8, .38, .45, .02], [2.3, .62, .78, .04], [1.6, .74, .98, .05], [.8, .76, 1.05, .05], [0, .7, 1, .04], [-.8, .55, .82, .03], [-1.5, .36, .55, .02], [-2.1, .2, .32, .02], [-2.5, .12, .2, .02]];
      var sec = suave(K, 9).map(function (s) { return { c: [0, s[3], s[0]], w: Math.max(0, s[1]), h: Math.max(0, s[2]) }; });
      sec[0].w = sec[0].h = 0;
      tuboB(m, sec, 8, function (u, sn) { var a = (sn + 1) / 2; var c = a > .58 ? mixC(pl.flanco, pl.costas, (a - .58) / .42) : mixC(pl.barriga, pl.flanco, a / .58); if (pl === PELAGEM[1] && Math.sin(u * 9) > .3 && a > .5) c = mixC(c, pl.costas, .85); if (pl.faixa && (Math.abs(u - .3) < .07 || Math.abs(u - .62) < .06)) c = [1.25, 1.25, 1.25]; return c; });
      // cauda em leque dupla (com o recorte no meio) e pontas mais claras
      var c0 = [0, 0, -2.35], CA = [[0, .3, -2.5], [0, 1, -3.3], [0, 1.75, -4.6], [0, 1.05, -4.25], [0, .4, -3.9], [0, 0, -3.6], [0, -.4, -3.9], [0, -1.05, -4.25], [0, -1.75, -4.6], [0, -1, -3.3], [0, -.3, -2.5]];
      for (var k = 0; k < CA.length - 1; k++) { var f0 = Math.abs(CA[k][2] + 2.4) / 2.2, f1 = Math.abs(CA[k + 1][2] + 2.4) / 2.2; triB(m, c0, CA[k], CA[k + 1], [pl.nad, mixC(pl.nad, pl.ponta, f0), mixC(pl.nad, pl.ponta, f1)]); }
      var DB = [[0, .98, 1.2], [0, 1.03, .4], [0, .98, -.4], [0, .84, -1]], DT = [[0, 1.95, .55], [0, 1.85, -.25], [0, 1.4, -.95]];   // dorsal
      triB(m, DB[0], DB[1], DT[0], pl.nad); for (k = 0; k < 2; k++) { triB(m, DB[k + 1], DT[k + 1], DT[k], [pl.nad, pl.ponta, pl.ponta]); triB(m, DB[k + 1], DB[k + 2], DT[k + 1], pl.nad); }
      triB(m, [0, -.78, -.9], [0, -.52, -1.6], [0, -1.35, -1.65], [pl.nad, pl.nad, pl.ponta]);   // anal
      [-1, 1].forEach(function (sd) {
        triB(m, [sd * .62, -.38, 1.45], [sd * .58, -.48, .9], [sd * 1.3, -.62, .2], [pl.nad, pl.nad, pl.ponta]);   // peitorais, abertas para trás
        triB(m, [sd * .38, -.72, .2], [sd * .3, -.74, -.3], [sd * .62, -1.05, -.85], [pl.nad, pl.nad, pl.ponta]);     // pélvicas
        olhoB(m, [sd * .6, .25, 2.3], sd, .2, [1, .78, .25]);
      });
      return m;
    }
    var PEIXES_B = PELAGEM.map(peixeB);
    var PEIXE_L = PEIXES_B.map(function (m) { var a = []; m.v.forEach(function (v) { A.push(a, v.p, octN(v.n, v.d), v.c); }); return A.malha(new Float32Array(a), null); });
    // o mesmo nado do Frutiger Aero clássico (peixesNaBolha, em 23b), no lago e dentro das bolhas: espinha de 8 gomos em que
    // cada gomo segue o anterior a distância fixa (o corpo dobra de verdade nas curvas), onda lateral correndo até a cauda
    // e mais forte quando acelera, velocidade em impulsos (braçada e planeio), guinada suave que volta para o meio perto da
    // borda, e arfagem lenta. A cauda ainda bate de lado e as peitorais remam (no shader, em 22c)
    var NP = 8, rp = A.rnd(77); for (var gasta = 0; gasta < 54; gasta++) r();   // sorteio próprio; o do mapa anda o mesmo que antes, para nada mudar de lugar
    function difAng(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
    function novoPeixe(l, L, x, y, z) {
      var yaw = rp() * 6.283, o = { l: l, L: L, x: x, y: y, z: z, yaw: yaw, pit: 0, v: L * .5, w: 0, c: rp(), per: 2.2 + rp() * 1.4, ph: rp() * 6.283, tt: 0, s1: rp() * 9, s2: rp() * 9, s3: rp() * 9, dy: 0, P: [],
        Q: new Float32Array(27), D: new Float32Array(27), T: new Float32Array(27) };
      for (var k = 0; k <= NP; k++) o.P.push([x - Math.cos(yaw) * L / NP * k, y, z - Math.sin(yaw) * L / NP * k]);
      return o;
    }
    // volta(p) = [quanto quer virar para o meio (0 a 1), direção do meio, arfagem desejada, arfagem máxima]
    // max (só nas bolhas): raio da esfera de onde nenhum ponto da espinha pode sair
    function prende(v, i, max) { var d = Math.hypot(v[i], v[i + 1], v[i + 2]); if (d > max) { d = max / d; v[i] *= d; v[i + 1] *= d; v[i + 2] *= d; } }
    function andaP(p, dt, volta, max) {
      var L = p.L, P = p.P, k; p.tt += dt; p.c += dt / p.per;
      var pulso = Math.pow(Math.max(0, Math.sin(p.c * 6.283)), 2), vAlvo = L * (.4 + pulso), b = volta(p);   // braçada e planeio
      p.v += (vAlvo - p.v) * Math.min(1, dt * 2.5);
      var wAlvo = .5 * Math.sin(p.tt * .6 + p.s1) + .3 * Math.sin(p.tt * 1.21 + p.s2) + difAng(b[1], p.yaw) * 6 * b[0] * b[0], wMax = p.v / (L * .45);
      p.w += (Math.max(-wMax, Math.min(wMax, wAlvo)) - p.w) * Math.min(1, dt * 2.2); p.yaw += p.w * dt;
      p.pit += (Math.max(-b[3], Math.min(b[3], b[2])) - p.pit) * Math.min(1, dt * 1.5);
      var cp = Math.cos(p.pit); p.x += Math.cos(p.yaw) * cp * p.v * dt; p.y += Math.sin(p.pit) * p.v * dt; p.z += Math.sin(p.yaw) * cp * p.v * dt;
      p.ph += dt * (3.2 + 7 * p.v / L);
      P[0][0] = p.x; P[0][1] = p.y; P[0][2] = p.z; if (max) { prende(P[0], 0, max); p.x = P[0][0]; p.y = P[0][1]; p.z = P[0][2]; }
      for (k = 1; k <= NP; k++) {   // espinha: cada gomo segue o anterior
        var a = P[k - 1], q = P[k], ax = q[0] - a[0], ay = q[1] - a[1], az = q[2] - a[2], m = L / NP / (Math.hypot(ax, ay, az) || 1);
        q[0] = a[0] + ax * m; q[1] = a[1] + ay * m; q[2] = a[2] + az * m; if (max) prende(q, 0, max);
      }
      var Am = L * (.035 + .06 * Math.min(1.2, p.v / L));   // onda lateral correndo para a cauda
      for (k = 0; k <= NP; k++) {
        var j = Math.max(1, k), tx = P[j - 1][0] - P[j][0], tz = P[j - 1][2] - P[j][2], tm = Math.hypot(tx, tz) || 1, o = Am * Math.pow(k / NP, 1.4) * Math.sin(p.ph - k * .775);   // .62 por gomo com 10 gomos
        p.D[k * 3] = -tz / tm; p.D[k * 3 + 2] = tx / tm; p.Q[k * 3] = P[k][0] - tz / tm * o; p.Q[k * 3 + 1] = P[k][1]; p.Q[k * 3 + 2] = P[k][2] + tx / tm * o; if (max) prende(p.Q, k * 3, max);
      }
      for (k = 0; k <= NP; k++) { var i0 = Math.max(0, k - 1) * 3, i1 = Math.min(NP, k + 1) * 3; for (var c = 0; c < 3; c++) p.T[k * 3 + c] = p.Q[i0 + c] - p.Q[i1 + c]; }
    }
    function passoT() { var ant = -1; return function (t) { var dt = ant < 0 ? 0 : Math.min(.1, Math.max(0, t - ant)); ant = t; return dt; }; }
    // no lago: sem raspar no fundo nem sair da água
    function noLago(p) {
      var d = sdLago(p.x, p.z), fundo = Math.min(-2.5, altura(p.x, p.z) + 2), ex = p.y - Math.max(fundo + 1, -4.4); p.y = Math.max(fundo, Math.min(-2.2, p.y));
      return [Math.max(0, Math.min(1, (d + 45) / 30)), Math.atan2(LCZ - p.z, LCX - p.x), .25 * Math.sin(p.tt * .29 + p.s3) - Math.max(-1, Math.min(1, ex / 1.6)) * .5, .35];
    }
    var LAGO_P = [3, 0, 4, 2, 5, 1, 3, 4, 5].map(function (cor, k) { return novoPeixe(PEIXE_L[cor], 18, LCX + (k - 4) * 16, -3.8 - rp() * 2.4, LCZ + (k % 3 - 1) * 24); }), dtLago = passoT();
    for (var aq0 = 0; aq0 < 60; aq0++) LAGO_P.forEach(function (p) { andaP(p, .05, noLago); });   // já começam espalhados e em movimento
    // segunda camada, por cima da água já desenhada (que lava a cor): meio transparente, puxada um pouco para a câmera
    A.lotes.push(Object.assign(A.malha(new Float32Array(8), null), { a: 'b', propria: function (PV) { LAGO_P.forEach(function (p) { A.peixe(p, PV, .6, .35); }); } }));
    A.cardume(function (t) { var dt = dtLago(t); LAGO_P.forEach(function (p) { andaP(p, dt, noLago); }); return LAGO_P; });
    // dentro de uma bolha de raio 1: n peixes que desviam a altura quando se cruzam. onde(t) = [x, y, z, raio] ou null
    // a bolha é uma esfera: quanto mais alto ou baixo o peixe está, menos espaço tem para os lados. Ele começa a virar bem
    // antes da parede, olhando um pouco à frente, e o limite do andaP garante o resto
    function naBolha(p) {
      var L = p.L, x = p.x + Math.cos(p.yaw) * L * .35, z = p.z + Math.sin(p.yaw) * L * .35, dh = Math.hypot(x, z), dy = p.y + p.dy, livre = Math.sqrt(Math.max(.01, p.max * p.max - p.y * p.y)), ex = Math.max(0, Math.abs(dy) - p.max * .3) * (dy < 0 ? -1 : 1);
      return [Math.max(0, Math.min(1, (dh - livre * .4) / (livre * .4))), Math.atan2(-p.z, -p.x), .38 * Math.sin(p.tt * .29 + p.s3) - Math.max(-1, Math.min(1, ex / (p.max * .25))) * .6, .42];
    }
    function aquario(n, cores, onde) {
      var L = [0, .56, .48, .42][n], ps = [], dtB = passoT();
      for (var i = 0; i < n; i++) ps.push(novoPeixe(PEIXE_L[cores[i] % PEIXE_L.length], L, (rp() - .5) * .4, (i - (n - 1) / 2) * .3, (rp() - .5) * .4));
      ps.forEach(function (p) { p.max = .87 - L * .26; });   // desconta a altura das nadadeiras e a borda da bolha
      function anda(dt) {
        ps.forEach(function (a, i) {
          a.dy *= Math.max(0, 1 - dt * .5);
          for (var j = i + 1; j < n; j++) { var b = ps[j], ey = a.y - b.y; if (Math.hypot(a.x - b.x, a.z - b.z) < L * .9 && Math.abs(ey) < L * .5) { var e = (ey >= 0 ? -1 : 1) * L * 1.5 * dt; a.dy += e; b.dy -= e; } }
        });
        ps.forEach(function (p) { andaP(p, dt, naBolha, p.max); });
      }
      for (var k = 0; k < 60; k++) anda(.05);
      A.cardume(function (t) {
        var dt = dtB(t), c = onde(t); if (!c) return [];
        anda(dt); var mt = M(c[0], c[1], c[2], 0, 0, 0, c[3]); ps.forEach(function (p) { p.M = mt; }); return ps;
      });
    }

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

    // ---------- borboletas glossy, no desenho das borboletas do Frutiger Aero clássico (23b) ----------
    // Mesmas asas (contorno das asas de cá do desenho, sem a inclinação de 21°), mesmas cinco paletas, degradê do corpo
    // para a ponta, borda escurecida por dentro e nervuras sutis, tudo pintado numa textura recortada; cada asa é uma
    // plaquinha curva (2 x 2 gomos) que gira em torno do corpo com a batida assimétrica do clássico (desce rápido, sobe
    // devagar). O brilho de gel vem numa segunda passada somada: a mesma asa com uma máscara de brilho, acesa pelo
    // reflexo do sol visto da câmera (especular + borda acesa). Corpo em cápsula com degradê e antenas com bolinha.
    var ASA_PATH = { f: 'M47 50C47 33 59 14 79 6C92 1 100 9 99 24C98 42 95 52 85 60C73 69 58 70 52 63C48 59 47 55 47 50Z',
      t: 'M54 52C63 42 80 39 91 46C98 51 98 65 95 76C92 86 85 91 76 90C66 89 59 80 57 70C55 63 54 57 54 52Z' };
    var PAL_BORB = [
      { fe: ['#62b4ea', '#1478c8'], te: ['#8fd68a', '#0aa04a'], fd: ['#f6a868', '#e2501e'], td: ['#ffd84a', '#f0a030'], c: ['#7a86d0', '#3a4aa8'] },
      { fe: ['#7fe0e8', '#109aa8'], te: ['#9ad0ff', '#2a6ae0'], fd: ['#a8f0d0', '#18b080'], td: ['#c8b8ff', '#7050e0'], c: ['#5a8ac8', '#2a4a8a'] },
      { fe: ['#d0a8ff', '#7a3ae0'], te: ['#ffa8d8', '#e03a9a'], fd: ['#ff9ac0', '#e0306a'], td: ['#ffc8a0', '#f07a40'], c: ['#9a70c8', '#5a2a8a'] },
      { fe: ['#b8e860', '#58a818'], te: ['#7ad8b0', '#10a070'], fd: ['#ffe070', '#f0b010'], td: ['#ffb070', '#f06a20'], c: ['#7aa060', '#3a6a28'] },
      { fe: ['#a8dcff', '#3a8ae8'], te: ['#c8f0ff', '#58b8e8'], fd: ['#80c8ff', '#1a6ad8'], td: ['#b0e8ff', '#3aa0e0'], c: ['#6a7ac8', '#2a3a8a'] }
    ];
    // atlas 1024 x 512, células de 96 x 128 px (10 por linha). Célula: X de -0,1 a 1,4 e Y de -1 a 1 (no referencial do
    // corpo: X para fora, Y para a cabeça), 64 px por unidade. Por paleta: fd, td, fe, te e o corpo; depois as máscaras.
    var BW = 1024, BHt = 512, EIXO_A = 21 * Math.PI / 180;
    function celula(i) { return [(i % 10) * 102, Math.floor(i / 10) * 128]; }
    function uvB(i, X, Y) { var c = celula(i); return [(c[0] + 3 + (X + .1) * 64) / BW, 1 - (c[1] + (1 - Y) * 64) / BHt]; }
    var TX_BORB = A.texCanvas(BW, BHt, function (x) {
      x.clearRect(0, 0, BW, BHt);
      function emCelula(i, desenha) {   // desenha no espaço do SVG (viewBox 100), já desinclinado e posto na célula
        var c = celula(i); x.save(); x.beginPath(); x.rect(c[0], c[1], 96, 128); x.clip();
        x.translate(c[0] + 3 + .1 * 64, c[1] + 64); x.scale(64 / 46, 64 / 46); x.rotate(EIXO_A); x.translate(-52, -56); desenha(); x.restore();
      }
      function asa(i, tipo, cores, mascara) {
        emCelula(i, function () {
          var P = new Path2D(ASA_PATH[tipo]);
          if (mascara) {   // máscara do brilho: faixa clara de gel no alto da asa, o resto bem apagado
            var gm = tipo === 'f' ? x.createLinearGradient(60, 8, 80, 62) : x.createLinearGradient(70, 44, 82, 92);
            gm.addColorStop(0, '#5a5a5a'); gm.addColorStop(.18, '#f0f0f0'); gm.addColorStop(.34, '#8a8a8a'); gm.addColorStop(.5, '#303030'); gm.addColorStop(1, '#262626');
            x.fillStyle = gm; x.fill(P); return;
          }
          var g = tipo === 'f' ? x.createLinearGradient(52, 56, 92, 20) : x.createLinearGradient(58, 64, 92, 80);
          g.addColorStop(0, cores[0]); g.addColorStop(1, cores[1]); x.fillStyle = g; x.fill(P);
          x.save(); x.clip(P); x.strokeStyle = cores[1];   // borda escurecida por dentro
          [[7, .2], [3.5, .22], [1.4, .3]].forEach(function (s) { x.globalAlpha = s[1]; x.lineWidth = s[0]; x.stroke(P); });
          x.globalAlpha = .16; x.lineWidth = .8;              // nervuras saindo da raiz
          (tipo === 'f' ? [[96, 12], [92, 34], [82, 56], [68, 64], [78, 10]] : [[92, 56], [94, 74], [84, 88], [68, 86]]).forEach(function (pp) { x.beginPath(); x.moveTo(52, 56); x.quadraticCurveTo((52 + pp[0]) / 2, (56 + pp[1]) / 2 - 4, pp[0], pp[1]); x.stroke(); });
          x.restore();
        });
      }
      PAL_BORB.forEach(function (P, k) {
        asa(k * 5, 'f', P.fd); asa(k * 5 + 1, 't', P.td); asa(k * 5 + 2, 'f', P.fe); asa(k * 5 + 3, 't', P.te);
        var c = celula(k * 5 + 4), g = x.createLinearGradient(c[0], 0, c[0] + 96, 0);   // corpo: escuro, claro no meio, escuro
        g.addColorStop(0, P.c[1]); g.addColorStop(.55, P.c[0]); g.addColorStop(1, P.c[1]); x.fillStyle = g; x.fillRect(c[0], c[1], 96, 128);
      });
      asa(25, 'f', null, true); asa(26, 't', null, true);
    }, false);
    // corpo (cápsula: cabeça em cima, abdome comprido embaixo) e antenas, no referencial do corpo; u dá a volta
    var CORPO_B = (function () {
      var v = [], NS = 6, NA = 5, R = [];
      for (var i = 0; i <= NS; i++) { var u = i / NS, y = .42 - u * 1.02, r = u < .14 ? .055 : u < .22 ? .05 : .062 * Math.pow(Math.sin(Math.min(1, (u - .14) / .86) * Math.PI), .55) + .008; R.push([y, r]); }
      for (i = 0; i < NS; i++) for (var j = 0; j < NA; j++) {
        var q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]];
        q.forEach(function (ij) { var a = ij[1] / NA * Math.PI * 2, rr = R[ij[0]][1]; v.push({ p: [Math.cos(a) * rr, R[ij[0]][0], Math.sin(a) * rr * .9 + .015], n: [Math.cos(a), 0, Math.sin(a)], u: ij[1] / NA }); });
      }
      [1, -1].forEach(function (s) {   // antena fininha e a bolinha da ponta (losango)
        var b = [s * .24, .76, .09];
        [[s * .015, .44, .03], [s * .03, .44, .03], b].forEach(function (pp) { v.push({ p: pp, n: [0, 0, 1], u: .5 }); });
        [[.03, 0, 0], [0, 0, .03], [-.03, 0, 0], [0, 0, -.03]].forEach(function (d, k, L) {
          var e = L[(k + 1) % 4]; [[b[0], b[1] + .035, b[2]], [b[0] + d[0], b[1], b[2] + d[2]], [b[0] + e[0], b[1], b[2] + e[2]], [b[0], b[1] - .035, b[2]], [b[0] + e[0], b[1], b[2] + e[2]], [b[0] + d[0], b[1], b[2] + d[2]]].forEach(function (pp) { v.push({ p: pp, n: n3([pp[0] - b[0], pp[1] - b[1], pp[2] - b[2]]), u: .55 }); });
        });
      });
      return v;
    })();
    function abreB(f) {   // batida assimétrica do clássico: 1 aberta, 0 fechada; desce rápido (38%), sobe devagar
      var u = f / 6.283; u -= Math.floor(u);
      if (u < .38) { var x = u / .38; return 1 - (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2); }
      return .5 - Math.cos(Math.PI * (u - .38) / .62) / 2;
    }
    var BOR = []; for (var q1 = 0; q1 < 18; q1++) BOR.push({ x: -250 + r() * 420, z: -200 + r() * 230, ph: r() * 20, pal: q1 % 5 });
    // ---- bichos animados na placa (shader pA, em 22c): aqui só se calcula a posição e o ângulo de cada parte ----
    // vértice: posição, uv, cor, normal, [osso, pescoço, asa, luz]
    function vert(a, p, uv, c, n, x) { a.push(p[0], p[1], p[2], uv[0], uv[1], c[0], c[1], c[2], n[0], n[1], n[2], x[0], x[1], x[2], x[3]); }
    // osso k de B: corpo na posição, giro (yaw), inclinação (pitch), escala e balanço (rol), na mesma convenção do emiteB
    function osso(B, k, x, y, z, yaw, pitch, s, rol) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(rol || 0), sr = Math.sin(rol || 0), i = k * 12;
      B[i] = (cy * cr - sy * sp * sr) * s; B[i + 1] = (-cy * sr - sy * sp * cr) * s; B[i + 2] = sy * cp * s; B[i + 3] = x;
      B[i + 4] = cp * sr * s; B[i + 5] = cp * cr * s; B[i + 6] = sp * s; B[i + 7] = y;
      B[i + 8] = (-sy * cr - cy * sp * sr) * s; B[i + 9] = (sy * sr - cy * sp * cr) * s; B[i + 10] = cy * cp * s; B[i + 11] = z;
    }
    // osso k = osso 'pai' vezes a matriz local m (12 números, em linhas)
    function filho(B, k, pai, m) {
      for (var l = 0; l < 3; l++) { var o = pai * 12 + l * 4, d = k * 12 + l * 4, a = B[o], b = B[o + 1], c = B[o + 2]; for (var j = 0; j < 4; j++) B[d + j] = a * m[j] + b * m[4 + j] + c * m[8 + j] + (j === 3 ? B[o + 3] : 0); }
    }
    function viva(a, extra) { return A.malhaViva(a, Object.assign({ sol: SOLA, meio: BH }, extra || {})); }
    // borboletas: corpo (osso 0) e quatro asas curvas; uma malha por paleta, e uma só com a máscara para o brilho
    var ASAS_B = [[1, 0], [1, 1], [-1, 0], [-1, 1]];   // [lado, 0 = anterior / 1 = posterior]
    function asasB(a, celDe) {
      var GX = [-.1, .65, 1.4], GY = [-1, 0, 1];
      ASAS_B.forEach(function (w, k) {
        for (var iy = 0; iy < 2; iy++) for (var ix = 0; ix < 2; ix++) [[ix, iy], [ix + 1, iy], [ix + 1, iy + 1], [ix, iy], [ix + 1, iy + 1], [ix, iy + 1]].forEach(function (q) {
          var X = GX[q[0]], Y = GY[q[1]], xl = X + .045; vert(a, [xl, Y, -.09 * (xl * xl + Y * Y)], uvB(celDe(w), X, Y), [1.08, 1.08, 1.08], [.18 * xl, .18 * Y, 1], [k + 1, 0, 0, 1]);
        });
      });
      return a;
    }
    var BORB_L = PAL_BORB.map(function (P, pal) {
      var a = []; CORPO_B.forEach(function (v) { vert(a, v.p, uvB(pal * 5 + 4, -.05 + v.u * 1.4, 0), [1.05, 1.05, 1.05], v.n, [0, 0, 0, 0]); });
      return viva(asasB(a, function (w) { return pal * 5 + (w[0] > 0 ? 0 : 2) + w[1]; }), { tx: TX_BORB, bs: 0 });
    }), BORB_G = viva(asasB([], function (w) { return 25 + w[1]; }), { tx: TX_BORB }), BORB_V = [];
    BOR.forEach(function (bo) { bo.B = new Float32Array(60); });
    function poeBorb(bo, t) {
      var tt = t * .35 + bo.ph, x = bo.x + Math.sin(tt) * 30 + Math.sin(tt * 2.3) * 8, z = bo.z + Math.cos(tt * .8) * 25, ab = abreB(t * 12 + bo.ph);
      if (!A.ve(x, 40, z, 90)) return false;
      for (var it = 0; it < 3; it++) { var dl = sdAgua(x, z); if (dl > 8) break; var gx = sdAgua(x + 1, z) - sdAgua(x - 1, z), gz = sdAgua(x, z + 1) - sdAgua(x, z - 1), gl = Math.hypot(gx, gz) || 1; x += gx / gl * (9 - dl); z += gz / gl * (9 - dl); }   // ficam sobre a terra: a rota que entra no lago é empurrada para a margem
      var y = Math.max(altura(x, z), 0) + 6 + Math.sin(t * 2 + bo.ph) * 2 + (ab - .5) * .5;   // sobe a cada batida
      if (!A.ve(x, y, z, 7)) return false;
      var yaw = Math.atan2(Math.cos(tt) * 30, -Math.sin(tt * .8) * 20), S = 4.2, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(.3), sp = Math.sin(.3), B = bo.B;
      B.set([cy * S, sy * cp * S, -sy * sp * S, x, 0, sp * S, cp * S, y, -sy * S, cy * cp * S, -cy * sp * S, z]);   // colunas: lado, cabeça, dorso
      ASAS_B.forEach(function (w, k) {
        var ang = (1 - abreB(t * 12 + bo.ph - w[1] * .35)) * 1.3 - .12, ca = Math.cos(ang), sa = Math.sin(ang);
        filho(B, k + 1, 0, [w[0] * ca, 0, -w[0] * sa, 0, 0, 1, 0, 0, sa, 0, ca, 0]);
      });
      return true;
    }
    PAL_BORB.forEach(function (P, pal) {
      A.vivos(BORB_L[pal], function (t) { if (!pal) BORB_V = BOR.filter(function (bo) { return poeBorb(bo, t); }); return BORB_V.filter(function (bo) { return bo.pal === pal; }); });
    });
    A.lotes.push(Object.assign(A.malha(new Float32Array(8), null), { a: 'add', propria: function (PV) { A.desenhaVivos(BORB_G, BORB_V, PV, 1); } }));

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

    // 8. aquários de bolha: bolhas de tamanhos diferentes à deriva sobre o lago, com 1 a 3 peixinhos nadando dentro
    // ([x, y, z, raio, peixes]); nadam como os do clássico (aquario), sem sair da bolha
    var AQ = [[-120, 26, -250, 8.5, 1], [20, 34, -330, 12.5, 2], [-40, 24, -200, 16, 3], [-150, 32, -330, 7, 1]];
    AQ.forEach(function (q, k) {
      var rb = q[3];
      function pos(t) { return [q[0] + Math.sin(t * .11 + k) * 30, q[1] + Math.sin(t * .4 + k * 2) * 3, q[2] + Math.cos(t * .09 + k) * 20]; }
      aquario(q[4], [k, k + 1, k + 2].map(function (x) { return x % 3; }), function (t) { return pos(t).concat(rb); });
      A.dinamico(function (t, R, U) { var a = []; bill(a, pos(t), R, U, rb, [1, 1, 1]); return new Float32Array(a); }, { a: 'add', tx: TX_BOLHA, ue: 1 });
    });

    // 8. golfinho saltando no lago, com respingo
    var gol = [];
    (function () {   // golfinho liso: 16 lados, perfil com melão e bico, costas azul-acinzentadas, barriga clara
      var m = bicho(), K = [[-8.2, .2, .25, 0], [-7, .5, .6, 0], [-5, 1, 1.15, .05], [-2.5, 1.6, 1.85, .1], [0, 1.95, 2.2, .15], [2.5, 1.85, 2.05, .2], [4.5, 1.5, 1.72, .28], [6, 1.1, 1.32, .2], [7, .74, .86, -.05], [7.6, .42, .44, -.22], [8.6, .3, .28, -.3], [9.6, 0, 0, -.34]];
      var sec = suave(K, 13).map(function (s) { return { c: [0, s[3], s[0]], w: Math.max(0, s[1]), h: Math.max(0, s[2]) }; });
      sec[0].w = sec[0].h = .12; sec[sec.length - 1].w = sec[sec.length - 1].h = 0;
      var costas = [.26, .4, .6], flanco = [.5, .64, .82], barriga = [.94, .96, 1];
      tuboB(m, sec, 10, function (u, sn) { var a = (sn + 1) / 2; return a > .5 ? mixC(flanco, costas, (a - .5) / .5) : mixC(barriga, flanco, Math.pow(a / .5, 2)); });
      // dorsal curvada para trás (3 fileiras), nadadeiras peitorais e cauda horizontal
      var B0 = [[0, 2.15, 1.6], [0, 2.3, 0], [0, 2.2, -1.6]], M0 = [[0, 3.3, .3], [0, 3.4, -.9], [0, 2.9, -2.2]], T0 = [0, 4.4, -2.9];
      triB(m, B0[0], B0[1], M0[0], costas); triB(m, B0[1], M0[1], M0[0], costas); triB(m, B0[1], B0[2], M0[1], costas); triB(m, B0[2], M0[2], M0[1], costas); triB(m, M0[0], M0[1], T0, costas); triB(m, M0[1], M0[2], T0, costas);
      [-1, 1].forEach(function (sd) {
        triB(m, [sd * 1.5, -.7, 3], [sd * 1.45, -.85, 1.6], [sd * 3.2, -1.6, 1.2], flanco); triB(m, [sd * 1.45, -.85, 1.6], [sd * 4, -2.1, .1], [sd * 3.2, -1.6, 1.2], flanco);
        triB(m, [0, 0, -7.7], [sd * 1.3, .02, -8.4], [sd * 2.8, .1, -9.2], costas); triB(m, [sd * 1.3, .02, -8.4], [sd * 4.3, .18, -10.3], [sd * 2.8, .1, -9.2], costas);
        triB(m, [0, 0, -7.7], [sd * 2.8, .1, -9.2], [0, 0, -9.3], costas); triB(m, [sd * 2.8, .1, -9.2], [sd * 4.3, .18, -10.3], [sd * 1.6, .05, -9.7], costas);
        olhoB(m, [sd * 1.08, .42, 6.3], sd, .2, [.2, .25, .35]);
      });
      assaB(m, gol);
    })();
    var golL = A.malha(new Float32Array(gol), null);
    function saltoG(t) { var ci = Math.floor(t / 7), fr = t - ci * 7; if (fr > 1.8) return null; var rr = A.rnd(ci * 13 + 3); for (var tn = 0; tn < 12; tn++) { var x0 = -150 + rr() * 140, z0 = -330 + rr() * 80, hd = rr() * 6.28; if (sdLago(x0, z0) < -18 && sdLago(x0 + Math.cos(hd) * 45, z0 + Math.sin(hd) * 45) < -18) return { s: fr / 1.8, x0: x0, z0: z0, hd: hd }; } return null; }
    A.movel(golL, function (t) {
      var j = saltoG(t); if (!j) return null;
      var d = 45, h = 16, s = j.s, x = j.x0 + Math.cos(j.hd) * d * s, z = j.z0 + Math.sin(j.hd) * d * s;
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
        if (sdAgua(bx, bz) < 4) continue;
        var esc = Math.max(1, hc / 7), by = altura(bx, bz) - .3, hh = (1.6 + r() * 2.4) * esc * .45, w = (.22 + r() * .14) * esc * .7, curva = (r() - .5) * 1.6, an = r() * 6.3, cx = Math.cos(an), cz = Math.sin(an);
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
    A.extras.push(A.malha(new Float32Array(mac), null, { miudo: 1, tx: TX_LAMINA, vento: .12, freq: 1.8 }));
    A.dinamico(function (t, R, U) {
      var a = [];
      gotas.forEach(function (g) { var tw = .55 + .45 * Math.max(0, Math.sin(t * 2.2 + g.ph * 4)); bill(a, g.p, R, U, .32 + tw * .18, [tw, tw, tw]); });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_FAISCA, ue: 1 });

    // 10. globo terrestre de vidro girando, esferas cromadas e cristais flutuando
    var nT = fbm(61, 5, 4), nN = fbm(67, 4, 6);
    var TX_TERRA = pixels(256, 128, function (u, v) {
      var h = nT(u, v * .5) + (Math.abs(v - .5) > .42 ? .3 : 0), lat = Math.abs(v - .5) * 2, c;
      if (h > .56) { c = mix3([70, 165, 52], [176, 168, 92], Math.min(.7, Math.max(0, h - .6) * 4)); if (lat > .82) c = [240, 248, 255]; }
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


    // ========== cachoeira nova, marcos (biodomo, mirante, ponte) e mais vida ==========
    // ---------- cachoeira: riacho no platô, borda com espuma, duas camadas de queda (lenta atrás, rápida na frente),
    // poço de espuma que gira, aros de ondulação, névoa e arco-íris; pedras arredondadas emoldurando ----------
    var QZ = frentePen(QX), nQ = fbm(81, 3, 4), nQ2 = fbm(87, 3, 8);
    var TX_QUEDA = pixels(64, 256, function (u, v) {   // fios de água com falhas, espuma em tufos e bordas rasgadas (nada de retângulo)
      var f = nQ(u * 1.5, v * 2), fio = Math.pow(Math.abs(Math.sin((u * 13 + nQ2(u, v * 3) * 2.6) * Math.PI)), 2.2), esp = Math.max(0, nQ2(u * 2, v * 4) - .5) * 2.4;
      var c = mix3([150, 205, 232], [245, 252, 255], Math.min(1, f * .5 + fio * .55 + esp * .9));
      var ed = Math.min(u, 1 - u) - (nQ(v * 3, u * .5) - .5) * .32, borda = Math.max(0, Math.min(1, ed * 6));
      return [c[0], c[1], c[2], Math.round(255 * borda * Math.min(1, .3 + fio * .5 + esp * .5))];
    }, 'x');
    var TX_ESPUMA = pixels(128, 128, function (u, v) {
      var dx = u - .5, dy = v - .5, d = Math.sqrt(dx * dx + dy * dy) * 2, an = Math.atan2(dy, dx), f = nQ((an / 6.283 + 1) % 1 * 3, d * 2) ;
      var a = Math.max(0, 1 - d) * Math.max(0, f - .35) * 1.4; return [225, 242, 252, Math.min(255, Math.round(a * 170))];
    }, false);
    var TX_RIACHO = pixels(64, 128, function (u, v) { var f = nQ(u * 2, v), l = Math.min(1, Math.pow(Math.max(0, Math.sin((u * 3 + f * 1.6) * Math.PI * 2)), 6) * Math.max(0, nQ2(u, v * 2) - .35) * 3); return mix3([72, 158, 200], [236, 249, 255], Math.min(1, f * .3 + l)); }, true);
    var agQ = [], riacho = [], pedras = [];
    var CASCA = [], rochaP = [], nP1 = fbm(131, 3, 3), nP2 = fbm(137, 3, 6), NCX = 84, NCZ = 26;
    (function () {
      for (var i = 0; i <= NCX; i++) {
        var x = QX - 200 + 400 * i / NCX, zf = frentePen(x), pr = [], ac = [0], n = 90;
        for (var k = 0; k <= n; k++) { var z = zf + 24 - 58 * k / n; pr.push([z, chaoM(x, z)]); if (k) ac.push(ac[k - 1] + Math.hypot(pr[k][0] - pr[k - 1][0], pr[k][1] - pr[k - 1][1])); }
        var col = [], kk = 0;
        for (var j = 0; j <= NCZ; j++) {   // pontos igualmente espaçados pelo comprimento do perfil (a parede não estica)
          var alvo = ac[n] * j / NCZ; while (kk < n - 1 && ac[kk + 1] < alvo) kk++;
          var f = (alvo - ac[kk]) / (ac[kk + 1] - ac[kk] || 1), zz = pr[kk][0] + (pr[kk + 1][0] - pr[kk][0]) * f, yy = pr[kk][1] + (pr[kk + 1][1] - pr[kk][1]) * f;
          var gx = (chaoM(x + 6, zz) - chaoM(x - 6, zz)) / 12, gz = (chaoM(x, zz + 6) - chaoM(x, zz - 6)) / 12, nn = norm([-gx, .7, -gz]), incl = Math.hypot(gx, gz);
          var forca = sst(.75, 1.5, incl), perto = 1 - sst(15, 32, Math.abs(x - QX)), rug = nP1(x / 95, (yy + zz * .4) / 80) * 9 + Math.abs(nP2(x / 70, yy / 60) - .5) * 9 - 4;
          var am = -2.2 + forca * (3 + Math.max(-.5, rug) * (1 - perto * .85));
          col.push({ p: [x + nn[0] * am, yy + nn[1] * am * .6, zz + nn[2] * am], m: perto });
        }
        CASCA.push(col);
      }
      for (i = 0; i <= NCX; i++) for (j = 0; j <= NCZ; j++) {
        var A1 = CASCA[Math.max(0, i - 1)][j].p, A2 = CASCA[Math.min(NCX, i + 1)][j].p, B1 = CASCA[i][Math.max(0, j - 1)].p, B2 = CASCA[i][Math.min(NCZ, j + 1)].p, nv = norm(cruzV([A2[0] - A1[0], A2[1] - A1[1], A2[2] - A1[2]], [B2[0] - B1[0], B2[1] - B1[1], B2[2] - B1[2]]));
        CASCA[i][j].n = nv[2] + nv[1] < 0 ? [-nv[0], -nv[1], -nv[2]] : nv;
      }
      for (i = 0; i < NCX; i++) for (j = 0; j < NCZ; j++) {
        var q = [CASCA[i][j], CASCA[i + 1][j], CASCA[i + 1][j + 1], CASCA[i][j + 1]];
        [[0, 1, 2], [0, 2, 3]].forEach(function (tr) {
          var a = q[tr[0]].p, b = q[tr[1]].p, c = q[tr[2]].p, nf = norm(cruzV([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); if (nf[1] < 0 && nf[2] < 0) nf = [-nf[0], -nf[1], -nf[2]];
          tr.forEach(function (k) {
            var p = q[k].p, nk = q[k].n, nn = [nf[0] * .45 + nk[0] * .55, nf[1] * .45 + nk[1] * .55, nf[2] * .45 + nk[2] * .55], d = Math.max(0, nn[0] * SOLA[0] + nn[1] * SOLA[1] + nn[2] * SOLA[2]), lz = .48 + .8 * d + .1 * nn[1], mus = sst(.4, .8, nn[1]) * 1.3 * nP2(p[0] / 50, p[1] / 50), molha = 1 - q[k].m * .28;
            A.push(rochaP, p, [(p[0] + p[2] * .5) / 26, (p[1] - p[2] * .5) / 26], mix3([1.06 * lz * molha, 1.02 * lz * molha, .95 * lz * molha], [.62 * lz, 1.02 * lz, .42 * lz], Math.min(.85, mus)));
          });
        });
      }
    })();
    A.lotes.push(A.malha(new Float32Array(rochaP), TX_ROCHA));
    function frenteRocha(x, y) {   // z da frente da rocha nessa altura (a água e as plantas encostam nela)
      var i = Math.max(0, Math.min(NCX - 1, Math.floor((x - QX + 200) / 400 * NCX))), m = -1e9;
      [i, i + 1].forEach(function (c) { var C = CASCA[c]; for (var j = 0; j < NCZ; j++) { var a = C[j].p, b = C[j + 1].p, lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); if (y >= lo - .5 && y <= hi + .5) m = Math.max(m, a[2] + (b[2] - a[2]) * Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1] || 1)))); } });
      return m < -1e8 ? frentePen(x) - 8 : m;
    }
    // folha d'água: sai da borda do paredão (não do ar), em arco de verdade (anda para a frente sempre igual e cai cada
    // vez mais rápido), ondula de lado, abre embaixo e tem a frente abaulada; em cima é mais fina e azulada, embaixo branca
    function camadaQueda(cx, dz, larg0, larg1, vMax, topo, fundo, sem) {
      var n = 24, prev = null, arr = [], zL = frenteRocha(cx, topo - 3) - 1.5, av = 13 * Math.sqrt((topo - fundo) / QTOP), zAnt = -1e9;
      for (var k = 0; k <= n; k++) {
        var f = k / n, y = topo + .4 - (topo - fundo + .4) * f * f, z = zAnt = Math.max(zAnt, zL + av * f + dz * .5, f > .06 ? Math.max(frenteRocha(cx, y), frenteRocha(cx - larg0, y), frenteRocha(cx + larg0, y)) + 1.4 + dz * .5 : -1e9), w = (larg0 + (larg1 - larg0) * Math.pow(f, 1.3)) * (1 + .2 * Math.sin(f * 7 + sem)), xc = cx + 2.2 * Math.sin(f * 3 + sem) * f;
        var cor = [.82 + f * .18, .92 + f * .08, 1], linha = [];
        for (var c = 0; c <= 3; c++) { var s = c / 3 * 2 - 1; linha.push({ p: [xc + s * w, y, z + 1.2 * (1 - s * s)], u: [c / 3, f * vMax] }); }
        if (prev) for (c = 0; c < 3; c++) [[prev, c], [prev, c + 1], [linha, c + 1], [prev, c], [linha, c + 1], [linha, c]].forEach(function (q) { var v = q[0][q[1]]; A.push(arr, v.p, v.u, q[0] === prev ? prev.cor : cor); });
        linha.cor = cor; prev = linha;
      }
      return new Float32Array(arr);
    }
    function topoEm(x) { var m = 0, C = CASCA[Math.max(0, Math.min(NCX, Math.round((x - QX + 200) / 400 * NCX)))]; for (var j = 0; j <= NCZ; j++) m = Math.max(m, C[j].p[1]); return m; }
    [[QX - 1, -1.2, 13, 20, 2.5, 0, .55, .74], [QX + 5, 0, 7, 12, 3, 2.2, .85, .62], [QX - 5, 1, 6, 11, 3.6, 4.1, 1.25, .58], [QX + 8, .5, 4, 8, 3.2, 5.3, 1, .5]].forEach(function (l) {
      A.lotes.push(A.malha(camadaQueda(l[0], l[1], l[2], l[3], l[4], QTOP, 0, l[5]), TX_QUEDA, { a: 'b', queda: l[6], uk: [1, 1, 1, l[7]] }));
    });
    // filetes que escorrem pelos ombros de rocha até embaixo
    var FIOS = [[QX - 36, 4, 7.5, 0, .4], [QX + 37, 3.6, 7, 0, 1.1]];
    FIOS.forEach(function (fi) { A.lotes.push(A.malha(camadaQueda(fi[0], 0, fi[1], fi[2], 2.6, topoEm(fi[0]) - 5, fi[3], fi[4]), TX_QUEDA, { a: 'b', queda: .9 + fi[4] * .2, uk: [1, 1, 1, .6] })); });
    // riacho que corre no platô até a borda (a textura escorre na direção da queda)
    (function () {
      var n = 26, prev = null, zB = frenteRocha(QX, QTOP - 3) + .5;
      for (var k = 0; k <= n; k++) {
        var f = k / n, z = QZ - 138 + (zB - QZ + 138) * f, fr = Math.min(1, (z - QZ + 138) / 130), x = riachoX(fr), w = f < .15 ? 9 * Math.sqrt(f / .15) : 9 + 5.5 * sst(.5, .97, f), y = riachoY(fr);
        var e1 = [x - w, y, z], e2 = [x + w, y, z], c = [1, 1, 1];
        if (prev) { A.push(riacho, prev[0], [0, prev[2]], c); A.push(riacho, prev[1], [1, prev[2]], c); A.push(riacho, e2, [1, f * 6], c); A.push(riacho, prev[0], [0, prev[2]], c); A.push(riacho, e2, [1, f * 6], c); A.push(riacho, e1, [0, f * 6], c); }
        prev = [e1, e2, f * 6];
      }
    })();
    A.lotes.push(A.malha(new Float32Array(riacho), TX_RIACHO, { queda: -.35 }));
    // pedras arredondadas (esfera deformada) na borda, nas laterais da queda e no poço
    function tomP(tom, ny, L) { var c = [.6 + L * .55, .62 + L * .55, .66 + L * .5]; if (!tom) return c; var m = Math.min(1, Math.max(0, ny - .4) * tom[3]); return [c[0] * tom[0] * (1 - m) + .5 * m, c[1] * tom[1] * (1 - m) + .92 * m, c[2] * tom[2] * (1 - m) + .36 * m]; }
    function pedregulho(cx, cy, cz, s, ach, tom) {
      var N = 9, Mv = 6, sem = A.rnd(Math.round(cx * 13 + cz * 7) & 4095), def = []; for (var q = 0; q < (N + 1) * (Mv + 1); q++) def.push(.82 + sem() * .32);
      function P(i, j) { var u = (i % N) / N * Math.PI * 2, v = j / Mv * Math.PI - Math.PI / 2, d = def[(i % N) * (Mv + 1) + j], nx = Math.cos(v) * Math.cos(u), ny = Math.sin(v), nz = Math.cos(v) * Math.sin(u); var L = Math.max(0, nx * -.4 + ny * .8 + nz * .4); return { p: [cx + nx * s * d, cy + ny * s * d * (ach || .7), cz + nz * s * d], u: [i / N * 2, j / Mv], c: tomP(tom, ny, L) }; }
      for (var i = 0; i < N; i++) for (var j = 0; j < Mv; j++) { var q4 = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; [0, 1, 2, 0, 2, 3].forEach(function (k) { A.push(pedras, q4[k].p, q4[k].u, q4[k].c); }); }
    }
    [[-28, QTOP - 2, -3, 10], [28, QTOP - 2, -2, 11], [-42, QTOP - 4, -8, 13], [44, QTOP - 5, -6, 12], [-32, 2, 11, 11], [34, 1, 13, 12], [-16, -1, 22, 7], [18, -1, 24, 8], [48, 2, 9, 13], [-50, 3, 7, 14]].forEach(function (p) { var alto = p[1] > 20; pedregulho(QX + p[0], p[1] - (alto ? 2.5 : 0), QZ + p[2] - (alto ? 3 : 0), p[3] * (alto ? .8 : 1), .7, [1.02, .95, .86, alto ? 1.3 : .7]); });
    var rq = A.rnd(4242);   // sorteio próprio: não mexe na posição do resto do cenário
    function pendura(x, y, z, L, lado) { cartao(samamb, [x + lado * L * .1, y - L * .42, z + L * .12], [L * .16, 0, 0], [lado * L * .1, -L * .42, L * .12], [.85, .95, .8]); }
    for (var pq = 0; pq < 60; pq++) {   // samambaias e tufos agarrados nas saliências da rocha
      var fc = CASCA[4 + Math.floor(rq() * (NCX - 8))], fj = 3 + Math.floor(rq() * (NCZ - 6)), fv = fc[fj].p, tq;
      if (Math.abs(fv[0] - QX) < 30 || fv[1] < 6) continue;
      if (Math.hypot(chaoM(fv[0] + 6, fv[2]) - chaoM(fv[0] - 6, fv[2]), chaoM(fv[0], fv[2] + 6) - chaoM(fv[0], fv[2] - 6)) / 12 < 1.4) continue;
      for (tq = 0; tq < 3; tq++) pendura(fv[0] + (tq - 1) * 1.6, fv[1] + .6, fv[2] + .5, 4 + rq() * 4, tq - 1 || .3);
    }
    [[-9, -140, 5], [8, -139, 6], [0, -147, 7], [-14, -130, 4], [13, -128, 4.5]].forEach(function (p) { var nx = riachoX(0) + p[0], nz = QZ + p[1]; pedregulho(nx, altura(nx, nz) + p[2] * .1, nz, p[2], .6, [1, .95, .88, 1]); });   // nascente
    for (pq = 0; pq < 40; pq++) { var vx = QX + (rq() - .5) * 220; if (Math.abs(vx - QX) < 14) continue; pendura(vx, topoEm(vx) - 1.5, frenteRocha(vx, topoEm(vx) - 5) + .6, 6 + rq() * 12, rq() < .5 ? -1 : 1); }   // ramas caindo da borda
    var RIO_PEDRA = [];
    for (pq = 0; pq < 30; pq++) {
      var ps = RIO_S0 + 30 + rq() * 900, pi2 = 0; while (pi2 < RIO_S.length - 2 && RIO_S[pi2 + 1] < ps) pi2++;
      var pa = RIO[pi2], pb = RIO[pi2 + 1], pdx = pb[0] - pa[0], pdz = pb[1] - pa[1], pl = Math.hypot(pdx, pdz) || 1, lado = rq() < .5 ? -1 : 1, meio = rq() < .2, pw = rioLarg(ps, pa[0]), off = meio ? (rq() - .5) * pw * .8 : lado * (pw + .5 + rq() * 2);
      var px2 = pa[0] - pdz / pl * off, pz2 = pa[1] + pdx / pl * off, sz = meio ? 1.6 + rq() * 1.6 : 2.5 + rq() * 4;
      pedregulho(px2, rioNivel(ps) - (meio ? .3 : .8), pz2, sz, .55, [1, .95, .88, .9]); if (meio) RIO_PEDRA.push([px2, rioNivel(ps), pz2, sz]);
    }
    // degraus do braço: parede de rocha, lençol de água em duas camadas, pedras na borda e espuma no pé
    (function () {
      var rb = A.rnd(606), parede = [], len = [[], []];
      BR_D.forEach(function (d, di) {
        var p = bracoEm(d[0]), w = bracoLarg(d[0]), hi = bracoNivel(d[0] + 1), lo = hi - d[1], NC = 10;
        var pt = function (l, ds, y) { return [p.x - p.dz * l + p.dx * ds, y, p.z + p.dx * l + p.dz * ds]; }, onda = function (l) { return Math.sin(l * .35 + di * 2) * 1.6 + Math.sin(l * .13 + di) * 1.8; };   // a borda não é reta
        for (var c = 0; c < NC; c++) {
          var l0 = (c / NC * 2 - 1) * (w + 3), l1 = ((c + 1) / NC * 2 - 1) * (w + 3), Q = [pt(l0, onda(l0) - 1.4, lo - 2), pt(l1, onda(l1) - 1.4, lo - 2), pt(l1, onda(l1) + .6, hi - .35), pt(l0, onda(l0) + .6, hi - .35), pt(l1, 12, hi - .9), pt(l0, 12, hi - .9)];
          [[0, 0], [1, 0], [2, 1], [0, 0], [2, 1], [3, 1], [3, 1], [2, 1], [4, 2], [3, 1], [4, 2], [5, 2]].forEach(function (v) { var q = Q[v[0]], t = v[1] ? .8 : .5; A.push(parede, q, [(v[0] === 0 || v[0] === 3 || v[0] === 5 ? l0 : l1) / 14, v[1] * .6], [t, t * .97, t * .9]); });
          [0, 1].forEach(function (cam) {
            var N = 7, prev = null, W = w * (cam ? .8 : .98), m0 = (c / NC * 2 - 1) * W, m1 = ((c + 1) / NC * 2 - 1) * W;
            for (var k = 0; k <= N; k++) {
              var f = k / N, y = hi + .12 + cam * .1 - (hi - lo + .1) * f * f, r0 = function (m) { return pt(m, onda(m) + 1.6 - (4.4 + cam * .8) * f, y); }, cr = [.84 + f * .16, .93 + f * .07, 1], li = [{ p: r0(m0), u: [c / NC * (3 + cam), f * .8] }, { p: r0(m1), u: [(c + 1) / NC * (3 + cam), f * .8] }];
              if (prev) [prev[0], prev[1], li[1], prev[0], li[1], li[0]].forEach(function (v) { A.push(len[cam], v.p, v.u, cr); });
              prev = li;
            }
          });
        }
        [-1, 1].forEach(function (l) { [[2, 1, 6.5, .5], [5.5, -3, 5, -.5], [4, 6, 5, .8]].forEach(function (q) { var a = pt(l * (w + q[0]), q[1], 0); pedregulho(a[0], lo + d[1] * q[3], a[2], q[2] * (.85 + rb() * .3), .75, [1.02, .95, .86, .9]); }); });
        for (var k = 0; k < 4; k++) { var m = (rb() * 2 - 1) * w * .8, b = pt(m, onda(m) + 1, 0), t = 1.5 + rb() * 1.6; pedregulho(b[0], hi - .2, b[2], t, .6, [1, .95, .88, .7]); b = pt(m * .9, -5 - rb() * 4, 0); pedregulho(b[0], lo - .2, b[2], t, .55, [1, .95, .88, .7]); }
        for (k = 0; k < 9; k++) { var e = pt((k / 4 - 1) * w * .85, onda((k / 4 - 1) * w * .85) - 4, 0); RIO_PEDRA.push([e[0], lo + .2, e[2], 4]); }   // espuma
      });
      for (var k = 0; k < 34; k++) { var s = BR_S0 + 20 + rb() * (BR_S[BR_S.length - 1] - BR_S0 - 20), p = bracoEm(s), o = (rb() < .5 ? -1 : 1) * (bracoLarg(s) + rb() * 3), z = 2 + rb() * 3.4; if (sdLago(p.x - p.dz * o, p.z + p.dx * o) > 6) pedregulho(p.x - p.dz * o, bracoNivel(s) - .6, p.z + p.dx * o, z, .55, [1, .95, .88, .9]); }
      var fim = bracoEm(BR_S[BR_S.length - 1] - .01); for (k = 0; k < 9; k++) { var an = Math.atan2(fim.dz, fim.dx) + (k / 8 - .5) * 3; pedregulho(fim.x + Math.cos(an) * 25, bracoNivel(1e9) + .5, fim.z + Math.sin(an) * 25, 5 + rb() * 5, .75, [1.02, .95, .86, 1.1]); }   // nascente
      A.lotes.push(A.malha(new Float32Array(parede), TX_ROCHA));
      len.forEach(function (a, i) { A.lotes.push(A.malha(new Float32Array(a), TX_QUEDA, { a: 'b', queda: .5 + i * .3, uk: [1, 1, 1, .85 - i * .2] })); });
    })();
    A.extras.push(A.malha(new Float32Array(pedras), null, { tx: TX_ROCHA }));
    var c1 = copa.length, t1 = tron.length;
    [[-70, -28, 'jeriva', 13], [-95, -45, 'jequitiba', 14], [-130, -20, 'ipeBranco', 12], [60, -30, 'jequitiba', 15], [90, -50, 'jeriva', 13], [120, -22, 'embauba', 12], [-40, -70, 'paubrasil', 11], [35, -75, 'jequitiba', 13]].forEach(function (a) { arvore(QX + a[0], QZ + a[1], a[3], a[2]); });
    A.extras.push(A.malha(new Float32Array(copa.slice(c1)), null, { tx: TX_COPA, vento: .25, freq: 1 }));
    A.extras.push(A.malha(new Float32Array(tron.slice(t1)), null, { tx: TX_CASCA }));
    // poço: aros de ondulação abrindo e respingos (a água revolta vem depois, junto da névoa)
    var PZ = QZ + 16;
    var TX_ARO = pixels(64, 64, function (u, v) { var d = Math.sqrt((u - .5) * (u - .5) + (v - .5) * (v - .5)) * 2, a = Math.max(0, 1 - Math.abs(d - .85) * 9); return [255, 255, 255, Math.round(a * 200)]; }, false);
    A.dinamico(function (t) {
      var a = [];
      for (var k = 0; k < 4; k++) { var f = ((t * .35 + k / 4) % 1), s = 10 + f * 32, b = (1 - f) * .2, c = [b, b, b]; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [QX + q[0] * s, .3, PZ + 4 + q[1] * s * .7], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); }); }
      return new Float32Array(a);
    }, { a: 'add', tx: TX_ARO, ue: 1 });
    var TX_NEVOA = A.texCanvas(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.5, 'rgba(240,250,255,.3)'); g.addColorStop(1, 'rgba(240,250,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var NEV = []; for (var n2 = 0; n2 < 22; n2++) NEV.push({ ph: r() * 10, dx: (r() - .5) * 40, s: 7 + r() * 9, v: .18 + r() * .14 });
    A.dinamico(function (t, R, U, e, noite) {
      var a = [];
      NEV.forEach(function (nv) { var k = ((t * nv.v + nv.ph) % 1), x = QX + nv.dx * 1.5 * (.5 + k), y = 1 + k * 26, z = PZ + k * 12, b = Math.sin(k * Math.PI) * (1 - (noite || 0) * .5) * .07; bill(a, [x, y, z], R, U, nv.s * (.6 + k * .9), [b, b, b]); });
      // respingos subindo da borda do poço
      for (var k2 = 0; k2 < 16; k2++) { var f2 = ((t * .9 + k2 * .37) % 1), an = k2 * 2.4, rr = 8 + f2 * 10, y2 = Math.sin(f2 * Math.PI) * 9, b2 = (1 - f2) * .35; bill(a, [QX + Math.cos(an) * rr, y2 + .5, PZ + Math.sin(an) * rr * .6], R, U, .8, [b2, b2, b2]); }
      return new Float32Array(a);
    }, { a: 'add', tx: TX_NEVOA, ue: 1, espelhar: 1 });
    // água revolta no pé da queda: tufos brancos que estufam e somem, espuma que se espalha e vai sumindo no lago,
    // borrifos onde os filetes batem e espuma nas pedras do rio
    var REV = []; for (var rv = 0; rv < 30; rv++) REV.push({ ph: rq(), an: rq() * 6.283, rr: rq() * 9, s: 2.5 + rq() * 3.5, v: .5 + rq() * .7 });
    var MANCHA = []; for (rv = 0; rv < 14; rv++) MANCHA.push({ ph: rq(), an: .25 + rq() * 2.6, s: 3 + rq() * 4, v: .05 + rq() * .05 });
    var BATE = FIOS.map(function (fi) { return [fi[0], 1, frenteRocha(fi[0], 2) + 3]; });
    A.dinamico(function (t, R, U, e, noite) {
      var a = [], nb = 1 - (noite || 0) * .4;
      REV.forEach(function (p) { var k = (t * p.v + p.ph) % 1, rr = p.rr + k * 8, b = Math.sin(k * Math.PI) * .11 * nb; bill(a, [QX + Math.cos(p.an) * rr * 2, .6 + Math.sin(k * Math.PI) * (3 + p.s), PZ - 4 + Math.sin(p.an) * rr * .7 + k * 3], R, U, p.s * (.6 + k * .9), [b, b, b]); });
      MANCHA.forEach(function (p) { var k = (t * p.v + p.ph) % 1, rr = 12 + k * 60, b = (1 - k) * .3 * nb, x = QX + Math.cos(p.an) * rr * 1.3, z = PZ + Math.sin(p.an) * rr * .8, s = p.s * (1 + k), g = t * .2 + p.ph * 6, cg = Math.cos(g) * s, sg = Math.sin(g) * s;
        [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [x + q[0] * cg - q[1] * sg, .35, z + q[0] * sg + q[1] * cg], [(q[0] + 1) / 2, (q[1] + 1) / 2], [b, b, b]); }); });
      BATE.forEach(function (bt, i) { for (var k2 = 0; k2 < 4; k2++) { var f = (t * 1.3 + k2 * .25 + i * .4) % 1, b = (1 - f) * .3 * nb; bill(a, [bt[0] + Math.sin(k2 * 2.3 + i) * f * 3, bt[1] + Math.sin(f * Math.PI) * 3, bt[2] + f * 2], R, U, 1.2 + f * 2, [b, b, b]); } });
      RIO_PEDRA.forEach(function (pd, i) { for (var k2 = 0; k2 < 3; k2++) { var f = (t * .8 + k2 / 3 + i * .17) % 1, b = (1 - f) * .22 * nb; bill(a, [pd[0] + f * 3, pd[1] + .4, pd[2] + Math.sin(k2 * 2 + i) * pd[3] * .6], R, U, pd[3] * (.5 + f * .6), [b, b, b]); } });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_NEVOA, ue: 1 });
    var TX_ARCO2 = A.texCanvas(128, 64, function (x, w, h) {
      ['#ff4040', '#ffa030', '#fff050', '#50e070', '#40a8ff', '#7050ff'].forEach(function (c, i) { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); x.arc(w / 2, h, h - 6 - i * 3, Math.PI, 0); x.stroke(); });
      x.globalCompositeOperation = 'destination-out'; var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); g.addColorStop(.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false);
    A.dinamico(function (t, R, U, e, noite) {
      if (noite > .4) return null; var a = [], al = .15 * (1 - (noite || 0) * 2) * (.8 + .2 * Math.sin(t * .5)), c = [al, al, al], p = [QX, 2, PZ + 12];
      [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [p[0] + R[0] * q[0] * 34, p[1] + q[1] * 34, p[2] + R[2] * q[0] * 34], [(q[0] + 1) / 2, q[1]], c); });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_ARCO2, ue: 1 });

    // ---------- biodomo de vidro na colina leste: cúpula geodésica com painéis turquesa e estrutura branca, árvores dentro ----------
    var DX = -320, DZ = -400, DY = altura(DX, DZ) - 2, DR = 46, vid = [], est = [];
    (function () {
      var N = 18, Mv = 7;
      function P(i, j) { var u = i / N * Math.PI * 2, v = j / Mv * Math.PI / 2; return [DX + Math.cos(u) * Math.cos(v) * DR, DY + Math.sin(v) * DR * .82, DZ + Math.sin(u) * Math.cos(v) * DR]; }
      for (var i = 0; i < N; i++) for (var j = 0; j < Mv; j++) {
        var a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1), m = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4];
        var nx = (m[0] - DX) / DR, ny = (m[1] - DY) / DR, nz = (m[2] - DZ) / DR, L = Math.max(0, nx * -.4 + ny * .75 + nz * .5), sp = Math.pow(L, 12) * 1.2;
        var cv = [.45 + sp + ny * .2, .85 + sp, .95 + sp];
        [[a, b, m], [b, c, m], [c, d, m], [d, a, m]].forEach(function (tr, k) { var t2 = k % 2 ? .92 : 1; tr.forEach(function (p) { A.push(vid, p, [0, 0], cv.map(function (x) { return x * t2; })); }); });
        // estrutura: tiras finas ao longo dos meridianos e paralelos
        [[a, b], [a, d]].forEach(function (ar) {
          var p0 = ar[0], p1 = ar[1], dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2], l = Math.hypot(dx, dy, dz), nn = [(p0[0] - DX) / DR * .6, (p0[1] - DY) / DR * .6, (p0[2] - DZ) / DR * .6];
          var px = [dy * nn[2] - dz * nn[1], dz * nn[0] - dx * nn[2], dx * nn[1] - dy * nn[0]], pl = Math.hypot(px[0], px[1], px[2]) || 1; px = px.map(function (v) { return v / pl * .5; });
          A.quadL(est, [p0[0] - px[0], p0[1] - px[1], p0[2] - px[2]], [p1[0] - px[0], p1[1] - px[1], p1[2] - px[2]], [p1[0] + px[0] + nn[0], p1[1] + px[1] + nn[1], p1[2] + px[2] + nn[2]], [p0[0] + px[0] + nn[0], p0[1] + px[1] + nn[1], p0[2] + px[2] + nn[2]], 0, 1, 0, 1, [1, 1, 1], .7);
        });
      }
      // anel de base branco e uma porta
      for (var k = 0; k < N; k++) { var a0 = k / N * Math.PI * 2, a1 = (k + 1) / N * Math.PI * 2; A.quadL(est, [DX + Math.cos(a0) * (DR + 1.5), DY, DZ + Math.sin(a0) * (DR + 1.5)], [DX + Math.cos(a1) * (DR + 1.5), DY, DZ + Math.sin(a1) * (DR + 1.5)], [DX + Math.cos(a1) * (DR + 1.5), DY + 4, DZ + Math.sin(a1) * (DR + 1.5)], [DX + Math.cos(a0) * (DR + 1.5), DY + 4, DZ + Math.sin(a0) * (DR + 1.5)], 0, 1, 0, 1, [1, 1, 1], .65); }
    })();
    (function () {   // porta: moldura branca saindo da cúpula, virada para o lago
      var a = .75, ca = Math.cos(a), sa = Math.sin(a), P = function (f, l, y) { return [DX + ca * f - sa * l, DY + y, DZ + sa * f + ca * l]; };
      var cx = function (f0, f1, l0, l1, y0, y1) { var q = [P(f0, l0, y0), P(f1, l0, y0), P(f1, l1, y0), P(f0, l1, y0), P(f0, l0, y1), P(f1, l0, y1), P(f1, l1, y1), P(f0, l1, y1)]; [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]].forEach(function (f) { A.quadL(est, q[f[0]], q[f[1]], q[f[2]], q[f[3]], 0, 1, 0, 1, [1, 1, 1], .7); }); };
      cx(DR - 5, DR + 6, -6, -4.6, 0, 14); cx(DR - 5, DR + 6, 4.6, 6, 0, 14); cx(DR - 7, DR + 7, -7, 7, 14, 15.6); cx(DR - 2, DR + 11, -8, 8, 0, 2.6);
      [P(DR + 4, -4.6, 2.6), P(DR + 4, 4.6, 2.6), P(DR + 4, 4.6, 14), P(DR + 4, -4.6, 2.6), P(DR + 4, 4.6, 14), P(DR + 4, -4.6, 14)].forEach(function (p, k) { A.push(vid, p, [0, 0], [.4, .72, .82]); });
      [-.12, .12].forEach(function (l) { cx(DR + 3.8, DR + 4.3, l * 4 - .15, l * 4 + .15, 2.6, 14); });
    })();
    // as malhas de copa/tronco já foram criadas: as árvores de dentro do domo viram lotes próprios
    var c0 = copa.length, t0 = tron.length;
    arvore(DX - 12, DZ + 6, 11, 'ipeAmarelo'); arvore(DX + 14, DZ - 8, 9, 'jequitiba'); arvore(DX + 2, DZ + 18, 8, 'jeriva');
    A.extras.push(A.malha(new Float32Array(copa.slice(c0)), null, { tx: TX_COPA, vento: .1, freq: 1 }));
    A.extras.push(A.malha(new Float32Array(tron.slice(t0)), null, { tx: TX_CASCA }));
    A.extras.push(A.malha(new Float32Array(est), null, { tx: TX_TURBINA }));
    A.lotes.push(A.malha(new Float32Array(vid), null, { a: 'b', uk: [1, 1, 1, .42], ue: .35 }));

    // ---------- mirante branco com cúpula de vidro na margem sul, e ponte em arco cruzando a ponta oeste do lago ----------
    var MX = 95, MZ = -150, MY = altura(MX, MZ), mir = [], mirV = [];
    (function () {
      var n = 10, rr = 13, h = 15;
      var noM = function (cx, cz) { return function (x, y, z) { return [cx + x, MY + y, cz + z]; }; };
      torno(mir, [[-9, 17], [.5, 17], [.5, 15.4], [1.4, 15.4], [1.4, 0]], 28, [1, .99, .96], noM(MX, MZ));
      for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2; torno(mir, [[1.4, 1.25], [2.2, 1.25], [2.5, .85], [h * .5, .8], [h - 1, .68], [h - .6, 1.1], [h, 1.2]], 10, [1, 1, 1], noM(MX + Math.cos(a) * rr, MZ + Math.sin(a) * rr)); }
      for (k = 0; k < n; k++) {
        var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
        A.quadL(mir, [MX + Math.cos(a0) * (rr + 1), MY + h, MZ + Math.sin(a0) * (rr + 1)], [MX + Math.cos(a1) * (rr + 1), MY + h, MZ + Math.sin(a1) * (rr + 1)], [MX + Math.cos(a1) * (rr + 1), MY + h + 2, MZ + Math.sin(a1) * (rr + 1)], [MX + Math.cos(a0) * (rr + 1), MY + h + 2, MZ + Math.sin(a0) * (rr + 1)], 0, 1, 0, 1, [1, 1, 1], .7);
        for (var j = 0; j < 4; j++) {
          var v0 = j / 4 * Math.PI / 2, v1 = (j + 1) / 4 * Math.PI / 2, R0 = rr + 1;
          function Q(a, v) { return [MX + Math.cos(a) * Math.cos(v) * R0, MY + h + 2 + Math.sin(v) * R0 * .7, MZ + Math.sin(a) * Math.cos(v) * R0]; }
          var L = .5 + .5 * Math.cos((a0 + a1) / 2 + 2) * (1 - j / 4), sp = j === 2 ? .5 : 0, cv = [.5 + L * .3 + sp, .85 + sp, 1];
          [Q(a0, v0), Q(a1, v0), Q(a1, v1), Q(a0, v0), Q(a1, v1), Q(a0, v1)].forEach(function (p) { A.push(mirV, p, [0, 0], cv); });
        }
      }
    })();
    A.extras.push(A.malha(new Float32Array(mir), null, { tx: TX_TURBINA }));
    A.lotes.push(A.malha(new Float32Array(mirV), null, { a: 'b', uk: [1, 1, 1, .5], ue: .3 }));
    (function ponte() {                     // arco branco com guarda-corpo, de margem a margem
      var a1 = 2.75, a2 = 3.55, p1 = [LCX + Math.cos(a1) * raioEm(a1, 4), 0, LCZ + Math.sin(a1) * raioEm(a1, 4)], p2 = [LCX + Math.cos(a2) * raioEm(a2, 4), 0, LCZ + Math.sin(a2) * raioEm(a2, 4)];
      (function () { var ex = p2[0] - p1[0], ez = p2[2] - p1[2], el = Math.hypot(ex, ez); ex *= 9 / el; ez *= 9 / el; p1[0] -= ex; p1[2] -= ez; p2[0] += ex; p2[2] += ez; })(); p1[1] = chaoM(p1[0], p1[2]) - .6; p2[1] = chaoM(p2[0], p2[2]) - .6;
      var n = 22, dx = p2[0] - p1[0], dz = p2[2] - p1[2], l = Math.hypot(dx, dz), px = -dz / l, pz = dx / l, w = 4, pts = [], pon = [];
      for (var k = 0; k <= n; k++) { var f = k / n; pts.push([p1[0] + dx * f, p1[1] + (p2[1] - p1[1]) * f + Math.sin(f * Math.PI) * 16 + .8, p1[2] + dz * f]); }
      for (k = 0; k < n; k++) {
        var A0 = pts[k], A1 = pts[k + 1];
        A.quadL(pon, [A0[0] - px * w, A0[1], A0[2] - pz * w], [A1[0] - px * w, A1[1], A1[2] - pz * w], [A1[0] + px * w, A1[1], A1[2] + pz * w], [A0[0] + px * w, A0[1], A0[2] + pz * w], 0, 1, 0, 1, [1, 1, 1], .75);
        A.quadL(pon, [A0[0] - px * w, A0[1] - 1.4, A0[2] - pz * w], [A1[0] - px * w, A1[1] - 1.4, A1[2] - pz * w], [A1[0] + px * w, A1[1] - 1.4, A1[2] + pz * w], [A0[0] + px * w, A0[1] - 1.4, A0[2] + pz * w], 0, 1, 0, 1, [.85, .88, .92], .6);
        [-1, 1].forEach(function (sd) {
          var ld = function (P, o, y) { return [P[0] + px * o * sd, P[1] + y, P[2] + pz * o * sd]; }, viga = function (o0, o1, y0, y1) {
            A.quadL(pon, ld(A0, o1, y0), ld(A1, o1, y0), ld(A1, o1, y1), ld(A0, o1, y1), 0, 1, 0, .3, [1, 1, 1], .7); A.quadL(pon, ld(A0, o0, y0), ld(A1, o0, y0), ld(A1, o0, y1), ld(A0, o0, y1), 0, 1, 0, .3, [.94, .96, 1], .65);
            A.quadL(pon, ld(A0, o0, y1), ld(A1, o0, y1), ld(A1, o1, y1), ld(A0, o1, y1), 0, 1, 0, .3, [1, 1, 1], .8); A.quadL(pon, ld(A0, o0, y0), ld(A1, o0, y0), ld(A1, o1, y0), ld(A0, o1, y0), 0, 1, 0, .3, [.85, .88, .92], .6);
          };
          viga(w - .5, w + .3, -1.6, .5); viga(w - .4, w + .15, 3.5, 4.1); viga(w - .22, w + 0, 2, 2.3);
          torno(pon, [[-.4, .34], [4.6, .3], [4.9, .5], [5.3, .36], [5.5, 0]], 6, [1, 1, 1], function (x, y, z) { return [A0[0] + px * (w - .12) * sd + x, A0[1] + y, A0[2] + pz * (w - .12) * sd + z]; });
          if (k === 6 || k === 16) torno(pon, [[-A0[1] - 11, 1.5], [-A0[1] + .6, 1.5], [-A0[1] + .9, 1.1], [-1.4, 1]], 10, [.98, .99, 1], function (x, y, z) { return [A0[0] + px * (w - 1.2) * sd + x, A0[1] + y, A0[2] + pz * (w - 1.2) * sd + z]; });
        });
      }
      A.extras.push(A.malha(new Float32Array(pon), null, { tx: TX_TURBINA }));
    })();

    // ---------- balões de ar quente coloridos derivando no céu ----------
    function balaoM(cor) {
      var balao = [];
      var perfil = [[0, -12], [5, -10], [10, -5], [12.5, 1], [12, 7], [9.5, 12], [5.5, 15.5], [0, 17]], n = 12;
      var listras = [cor, [1.02, 1.04, 1.05], cor, [1.02, 1.04, 1.05]];
      perfil[0] = [2.6, -12.4]; perfil = suave(perfil, 16); var ng = n * 3;
      var PB = function (k, j) {
        var a = k / ng * Math.PI * 2, p = perfil[j], p0 = perfil[Math.max(0, j - 1)], p1 = perfil[Math.min(15, j + 1)], est = 1 + .035 * Math.sin((k % 3) / 3 * Math.PI) * Math.min(1, p[0] / 6), dy = p1[1] - p0[1], dr = p1[0] - p0[0], l = Math.hypot(dy, dr) || 1;
        var nn = [Math.cos(a) * dy / l, -dr / l, Math.sin(a) * dy / l], d = Math.max(0, nn[0] * SOLA[0] + nn[1] * SOLA[1] + nn[2] * SOLA[2]);
        return { p: [Math.cos(a) * Math.max(0, p[0]) * est, p[1], Math.sin(a) * Math.max(0, p[0]) * est], f: .66 + .3 * d + .1 * nn[1] + .22 * Math.pow(Math.max(0, nn[0] * -.4 + nn[1] * .55 + nn[2] * .73), 5) };
      };
      for (var k = 0; k < ng; k++) for (var j = 0; j < 15; j++) { var c = listras[Math.floor(k / 3) % 4], q = [PB(k, j), PB(k + 1, j), PB(k + 1, j + 1), PB(k, j + 1)]; [0, 1, 2, 0, 2, 3].forEach(function (i) { var v = q[i]; A.push(balao, v.p, [0, 0], [c[0] * v.f, c[1] * v.f, c[2] * v.f]); }); }
      A.caixa(balao, [0, -19, 0], 2.2, 1.6, 2.2, 0, [.6, .42, .25]);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { A.quadL(balao, [q[0] * 2, -17.5, q[1] * 2], [q[0] * 2.2, -17.5, q[1] * 2.2], [q[0] * 4.6, -11.6, q[1] * 4.6], [q[0] * 4.4, -11.6, q[1] * 4.4], 0, 1, 0, 1, [.3, .25, .2], .5); });
      return A.malha(new Float32Array(balao), null);
    }
    var BAL_AZUL = balaoM([.22, .6, .98]), BAL_VERDE = balaoM([.45, .82, .3]);
    var BALOES = [[-500, 200, -900, 1.6, 0], [180, 260, -1100, 1.9, 2], [520, 170, -700, 1.3, 4]];
    function balaoPos(b, k, t) { return [((b[0] + t * 3.2 + 1400) % 2800) - 1400, b[1] + Math.sin(t * .2 + k) * 8, b[2] + Math.sin(t * .05 + k) * 30]; }
    BALOES.forEach(function (b, k) {
      A.movel(k === 1 ? BAL_VERDE : BAL_AZUL, function (t) { var q = balaoPos(b, k, t); return M(q[0], q[1], q[2], Math.sin(t * .07 + k) * .3, 0, Math.sin(t * .3 + k) * .03, b[3]); });
    });

    // ---------- cisnes deslizando no lago, com rastro em V ----------
    var cis = [], CISNE = null;
    (function () {   // cisne liso: corpo de 14 lados com a traseira subindo, asas dobradas, pescoço em S, cabeça e bico
      var m = bicho(), br = [1, 1, .98], cinza = [.9, .92, .95]; m.tag = 'corpo';
      var K = [[3.6, 0, 0, .55], [3.2, .9, .8, .6], [2.4, 1.45, 1.15, .7], [1.4, 1.7, 1.3, .8], [.2, 1.75, 1.35, .85], [-1, 1.65, 1.4, .9], [-2.2, 1.35, 1.4, 1], [-3.1, .8, 1.1, 1.25], [-3.7, 0, 0, 1.6]];
      tuboB(m, suave(K, 10).map(function (s) { return { c: [0, s[3], s[0]], w: Math.max(0, s[1]), h: Math.max(0, s[2]) }; }), 8, function (u, sn) { return sn < -.3 ? cinza : br; });
      [-1, 1].forEach(function (sd) {   // asas dobradas sobre o dorso, com as pontas levantadas atrás
        m.tag = sd < 0 ? 'asaE' : 'asaD';
        var W = [[1.8, .95, 1.55, .5, .38], [.6, 1.1, 1.7, .62, .42], [-.8, 1.05, 1.85, .6, .42], [-2, .9, 2.05, .5, .36], [-3, .65, 2.4, .34, .26], [-3.8, .4, 2.9, .12, .1]];
        tuboB(m, suave(W, 7).map(function (s) { return { c: [sd * s[1], s[2], s[0]], w: Math.max(.02, s[3]), h: Math.max(.02, s[4]) }; }), 6, function (u, sn) { return u > .8 ? cinza : br; });
      });
      m.tag = 'pesc'; var N = suave([[0, 1.3, 2.6], [0, 2.4, 3.35], [0, 3.6, 3.25], [0, 4.6, 2.7], [0, 5.4, 2.7], [0, 6, 3.1]], 10);   // pescoço em S
      tuboB(m, N.map(function (p, i) { var rr = .46 - i / 9 * .16; return { c: p, w: rr, h: rr }; }), 6, function () { return br; });
      m.tag = 'cab'; var H = [[0, 6.02, 2.85, .3, .3, br], [0, 6.16, 3.2, .34, .34, br], [0, 6.14, 3.58, .28, .28, br], [0, 6.06, 3.8, .2, .2, [.06, .06, .08]], [0, 5.98, 4.05, .16, .13, [1, .48, .08]], [0, 5.9, 4.5, .1, .07, [1, .52, .1]], [0, 5.83, 4.85, 0, 0, [1, .55, .12]]];
      tuboB(m, H.map(function (s) { return { c: [s[0], s[1], s[2]], w: s[3], h: s[4], cor: s[5] }; }), 6);
      [-1, 1].forEach(function (sd) { olhoB(m, [sd * .31, 6.2, 3.45], sd, .07); });
      assaB(m, cis); CISNE = m;
    })();
    // ---------- cisnes vivos: cada um tem a sua rotina (nadar em remadas, olhar em volta, mergulhar a cabeça,
    // alisar as penas da asa com o bico, sacudir as asas), com transições suaves e fora de sincronia entre eles ----------
    var CIS = [[-110, -260, 40, .07], [10, -300, 55, -.05], [-60, -330, 30, .09]];
    function posCis(c, k, t) {   // avança em remadas: a velocidade pulsa (surto a cada braçada)
      var an = t * c[3] + k * 2 + Math.sin(t * 1.7 + k) * .012 * Math.sign(c[3]) * 3;
      return { an: an, x: c[0] + Math.cos(an) * c[2], z: c[1] + Math.sin(an) * c[2] * .55 };
    }
    function janela(t, a, b, rampa) { function ss(e0, e1, x) { var f = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return f * f * (3 - 2 * f); } return ss(a, a + rampa, t) * (1 - ss(b - rampa, b, t)); }
    function poseCis(t, k) {
      var T = (t + k * 9.3) % 28;
      var mergulho = janela(T, 8, 11.5, 1.1), alisa = janela(T, 16, 21.5, 1.2), asas = janela(T, 23, 25.6, .5), olha = 1 - Math.max(mergulho, alisa);
      var yaw = olha * (Math.sin(t * .45 + k) * .35 + Math.sin(t * 1.3 + k * 2) * .12 + (T > 3 && T < 7 ? Math.sin((T - 3) / 4 * Math.PI * 2) * .7 : 0));
      yaw += alisa * (2.55 * (k % 2 ? -1 : 1) + Math.sin(t * 9) * .06);                 // vira para a asa, com bicadinhas
      var pitch = mergulho * (1.72 + Math.sin(t * 6) * .05) + alisa * (1.12 + Math.sin(t * 11) * .07) + olha * Math.sin(t * .8 + k) * .06;
      var abre = asas * (.55 + .35 * Math.sin(t * 13));                                  // sacode as asas
      return { yaw: yaw, pitch: pitch, abre: abre, inclina: -mergulho * .16 };
    }
    // o pescoço dobra mais perto da cabeça, e a cabeça acompanha a ponta (no shader)
    var CISNE_L = (function () {
      var a = []; CISNE.v.forEach(function (v) {
        var s = v.g === 'cab' ? 1 : v.k, sd = v.g === 'asaD' ? 1 : v.g === 'asaE' ? -1 : 0;
        vert(a, v.p, v.u, v.c, v.n, [0, v.g === 'pesc' || v.g === 'cab' ? s * s * (3 - 2 * s) * .85 + s * .15 : 0, sd * Math.min(1, Math.abs(v.p[0]) / 1.2 + .3), v.d]);
      }); return viva(a);
    })();
    CIS.forEach(function (c) { c.v = { B: new Float32Array(12), dob: [0, 0, 0, 0] }; });
    A.vivos(CISNE_L, function (t) {
      var lista = [];
      CIS.forEach(function (c, k) {
        var P = posCis(c, k, t); if (!A.ve(P.x, 5, P.z, 12)) return;
        var ps = poseCis(t, k);
        osso(c.v.B, 0, P.x, .1 + Math.sin(t * 3.4 + k) * .06, P.z, Math.atan2(-Math.sin(P.an) * c[3], Math.cos(P.an) * c[3] * .55), ps.inclina, 1.3, Math.sin(t * 1.7 + k) * .035);
        c.v.dob = [ps.pitch, ps.yaw, ps.abre, Math.sin(t * 2.6 + k) * .12]; lista.push(c.v);   // por último, o rabinho balançando
      });
      return lista;
    });
    A.dinamico(function (t) {
      var a = [];
      CIS.forEach(function (c, k) {
        for (var q = 1; q <= 5; q++) {
          var Pq = posCis(c, k, t - q * .9), x = Pq.x, z = Pq.z, s = 2 + q * 1.6, b = (1 - q / 6) * .5, col = [b, b, b];
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (p) { A.push(a, [x + p[0] * s, .25, z + p[1] * s], [(p[0] + 1) / 2, (p[1] + 1) / 2], col); });
        }
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_ARO, ue: 1 });

    // ---------- revoada de pombas brancas cruzando o céu em V: corpo liso, asas em 4 gomos que dobram, penas na ponta ----------
    var POMBA = (function () {
      var m = bicho(), br = [1, 1, 1], K = [[1.65, 0, 0, .1], [1.4, .06, .05, .12], [1.2, .2, .2, .18], [.95, .3, .3, .2], [.5, .42, .42, .08], [0, .5, .5, 0], [-.6, .4, .4, 0], [-1.1, .24, .24, .05], [-1.4, .1, .1, .1]];
      tuboB(m, suave(K, 8).map(function (s, i) { return { c: [0, s[3], s[0]], w: Math.max(0, s[1]), h: Math.max(0, s[2]), cor: i < 2 ? [.95, .62, .55] : undefined }; }), 5, function (u, sn) { return sn < -.2 ? [.9, .92, .96] : br; });
      for (var k = 0; k < 5; k++) { var a0 = -.5 + k / 5, a1 = -.5 + (k + 1) / 5; triB(m, [0, .1, -1.3], [Math.sin(a0) * .9, .12, -1.3 - Math.cos(a0) * 1.4], [Math.sin(a1) * .9, .12, -1.3 - Math.cos(a1) * 1.4], [br, [.92, .94, .97], [.92, .94, .97]]); }   // cauda em leque
      [-1, 1].forEach(function (sd) { olhoB(m, [sd * .25, .26, 1.15], sd, .06); });
      return m;
    })();
    // cada asa: 4 gomos do ombro à ponta, cada um dobrando um pouco mais, e penas primárias soltas nos dois últimos.
    // ossos: 0 = corpo; por lado, 4 gomos e 2 grupos de penas
    var GOMO = [.8, .8, .75, .7], POMBA_L = (function () {
      var a = []; POMBA.v.forEach(function (v) { vert(a, v.p, v.u, v.c, v.n, [0, 0, 0, v.d]); });
      for (var sd = 0; sd < 2; sd++) for (var g = 0; g < 4; g++) {
        var fr0 = g / 4, fr1 = (g + 1) / 4, fz0 = .55 - fr0 * .25, fz1 = .55 - fr1 * .25, bz0 = -.55 + fr0 * .1 - (g === 3 ? .2 : 0), bz1 = -.55 + fr1 * .1 - (g >= 2 ? .35 : 0), cor = mixC([1, 1, 1], [.84, .87, .93], fr1), k = 1 + sd * 6;
        var Q = [[0, 0, fz0], [GOMO[g], 0, fz1], [GOMO[g], -.05, bz1], [0, -.05, bz0]]; [0, 1, 2, 0, 2, 3].forEach(function (j) { vert(a, Q[j], [0, 0], cor, [0, 1, 0], [k + g, 0, 0, 1]); });
        if (g >= 2) for (var pn = 0; pn < 3; pn++) [0, .17, .33].forEach(function (f, j) { vert(a, [j === 1 ? 1 : 0, 0, fz1 + (bz1 - fz1) * (pn / 3 + f)], [0, 0], cor, [0, 1, 0], [k + 2 + g, 0, 0, 1]); });
      }
      return viva(a);
    })();
    var BANDO = []; for (var pb = 0; pb < 9; pb++) BANDO.push({ B: new Float32Array(156) });
    A.vivos(POMBA_L, function (t, noite) {
      var ciclo = 38, k = (t % ciclo) / ciclo; if (noite > .5 || k > .7) return [];
      var x0 = -700 + k / .7 * 1400, y0 = 150 + Math.sin(k * 6) * 10, z0 = -520, S = 1.7;
      return BANDO.filter(function (o, i) {
        var lin = Math.ceil(i / 2), lado = i % 2 ? 1 : -1, x = x0 - lin * 9, y = y0 + (i ? lado * lin * .6 : 0), z = z0 + (i ? lado * lin * 7 : 0), bat = Math.sin(t * 9 + i) * .8, B = o.B;
        if (!A.ve(x, y, z, 8)) return false;
        osso(B, 0, x, y, z, Math.PI / 2, .05, S);
        [-1, 1].forEach(function (sd, n) {
          var cx = .3, cy = .2, ang = bat, b0 = 1 + n * 6, pc = Math.cos(bat) * .45, ps = Math.sin(bat * 1.6) * .45;
          function poe(j, ax, ay, ca, sa) { B.set([0, 0, S, x, ay * S, ca * S, 0, y + cy * S, sd * ax * S, -sd * sa * S, 0, z + sd * cx * S], (b0 + j) * 12); }   // o voo é para +x: o lado da asa é o z do mundo
          for (var g = 0; g < 4; g++) {
            var ca = Math.cos(ang), sa = Math.sin(ang); poe(g, ca, sa, ca, sa); cx += ca * GOMO[g]; cy += sa * GOMO[g];
            if (g >= 2) poe(2 + g, pc, ps, ca, sa);
            ang += bat * .35 - .05;
          }
        });
        return true;
      });
    });

    // ---------- sementes de dente-de-leão flutuando e libélulas sobre a água ----------
    var TX_SEMENTE = A.texCanvas(32, 32, function (x, w, h) { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = .8; for (var k = 0; k < 14; k++) { var a = k / 14 * Math.PI * 2; x.beginPath(); x.moveTo(16, 16); x.lineTo(16 + Math.cos(a) * 12, 16 + Math.sin(a) * 12); x.stroke(); } x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 2, 0, 7); x.fill(); var g = x.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var SEM = []; for (var s1 = 0; s1 < 26; s1++) SEM.push({ x: (r() - .5) * 2, y: r(), z: r(), ph: r() * 9, v: .012 + r() * .015 });
    A.dinamico(function (t, R, U, e) {
      var a = [], fw = [-U[2] * R[1] + U[1] * R[2], -U[0] * R[2] + U[2] * R[0], -U[1] * R[0] + U[0] * R[1]];
      SEM.forEach(function (sm) {
        var d = 10 + sm.z * 60, k = (t * sm.v + sm.ph) % 1, lat = (k * 2 - 1) * d * .8 + sm.x * 6, alt = (sm.y - .3) * d * .5 + Math.sin(t * .7 + sm.ph) * 2 + k * 6;
        var p = [e[0] - fw[0] * d + R[0] * lat + U[0] * alt, e[1] - fw[1] * d + R[1] * lat + U[1] * alt, e[2] - fw[2] * d + R[2] * lat + U[2] * alt], b = Math.sin(k * Math.PI);
        bill(a, p, R, U, .7 + sm.z * .5, [b, b, b]);
      });
      return new Float32Array(a);
    }, { a: 'add', tx: TX_SEMENTE, ue: 1 });
    var LIB = []; for (var l1 = 0; l1 < 6; l1++) LIB.push({ an: r() * 6.3, ph: r() * 20 });
    var TX_LIBEL = A.texCanvas(64, 32, function (x, w, h) {   // asa com nervuras (metade esquerda) e cor do corpo (direita)
      x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(225,245,255,1)'; x.beginPath(); x.ellipse(16, 16, 15.5, 6, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(40,80,110,.75)'; x.lineWidth = .6; for (var k = 0; k < 5; k++) { x.beginPath(); x.moveTo(1, 16); x.quadraticCurveTo(16, 10 + k * 3, 31, 16); x.stroke(); }
      for (k = 3; k < 30; k += 3) { x.beginPath(); x.moveTo(k, 11); x.lineTo(k + 1, 21); x.stroke(); }
      x.fillStyle = '#1b3550'; x.beginPath(); x.ellipse(27, 14.5, 2.4, 1.2, 0, 0, 7); x.fill();
      var g = x.createLinearGradient(32, 0, 64, 0); g.addColorStop(0, '#0f6f78'); g.addColorStop(.5, '#3fe0d0'); g.addColorStop(1, '#0f6f78'); x.fillStyle = g; x.fillRect(32, 0, 32, 32);
    }, false);
    var CORPO_LIB = (function () {   // cabeça com olhos grandes, tórax e abdome longo e fino em gomos
      var m = bicho(), K = [[2.3, 0, 0], [2.15, .28, .26], [1.9, .3, .28], [1.65, .2, .2], [1.2, .3, .3], [.7, .26, .26], [.4, .12, .12]];
      for (var g = 0; g < 4; g++) K.push([.1 - g * .74, g % 2 ? .1 : .085, g % 2 ? .1 : .085]);
      K.push([-2.9, 0, 0]);
      tuboB(m, K.map(function (s) { return { c: [0, 0, s[0]], w: s[1], h: s[2] }; }), 5, function () { return [1.1, 1.1, 1.1]; }, [.75, .5]);
      return m;
    })();
    // ossos: 0 = corpo; 1 a 4 = asas (par da frente e de trás de cada lado), batendo defasadas
    var LIB_L = (function () {
      var a = [], c = [1.05, 1.05, 1.05]; CORPO_LIB.v.forEach(function (v) { vert(a, v.p, v.u, v.c, v.n, [0, 0, 0, v.d]); });
      [-1, 1].forEach(function (sd, n) { [.9, .25].forEach(function (ex, w) {
        var px = ex - .25 - w * .2, Q = [[sd * .2, 0, ex + .32, 0, .25], [sd * .2, 0, ex - .32, 0, .75], [sd * 2.9, 0, px - .3, .5, .75], [sd * 2.9, 0, px + .3, .5, .25]];
        [0, 1, 2, 0, 2, 3].forEach(function (j) { vert(a, Q[j], [Q[j][3], Q[j][4]], c, [0, 1, 0], [1 + n * 2 + w, 0, 0, 2]); });
      }); });
      return viva(a, { tx: TX_LIBEL });
    })();
    LIB.forEach(function (lb) {   // pousos sorteados (sempre os mesmos para o mesmo número)
      lb.B = new Float32Array(60); lb.n = null;
      lb.pouso = function (n) { return lb.an + A.rnd(((n * 7919 + (lb.ph * 1000 | 0) * 131) % 233280 + 233280) % 233280)() * 1.1; };
    });
    A.vivos(LIB_L, function (t) {
      return LIB.filter(function (lb) {
        var tt = t * .5 + lb.ph, salto = Math.floor(tt), fr = tt - salto;
        if (salto !== lb.n) { lb.n = salto; lb.a0 = lb.pouso(salto); lb.a1 = lb.pouso(salto + 1); }
        var g = Math.min(1, fr * 2.2), an = lb.a0 + (lb.a1 - lb.a0) * g * g * (3 - 2 * g); if (an !== lb.am) { lb.am = an; lb.dist = raioEm(an, -6); }
        var x = LCX + Math.cos(an) * lb.dist, z = LCZ + Math.sin(an) * lb.dist, y = 3 + Math.sin(g * Math.PI) * 2.5 + Math.sin(t * 3 + lb.ph) * .5;
        if (!A.ve(x, y, z, 5)) return false;
        var sg = lb.a1 > lb.a0 ? 1 : -1, rumo = Math.atan2(-Math.sin(an) * 1.5 * sg, Math.cos(an) * sg), bat = Math.sin(t * 40 + lb.ph) * .4 * 1.6 / 2.7;   // tangente à margem
        osso(lb.B, 0, x, y, z, rumo, 0, 1);
        for (var k = 0; k < 4; k++) { var sd = k < 2 ? -1 : 1, b = k % 2 ? -bat : bat; filho(lb.B, k + 1, 0, [1, 0, 0, 0, sd * b, 1, 0, .15 - .2 * b, 0, 0, 1, 0]); }
        osso(lb.B, 0, x, y, z, rumo, 0, .85);
        return true;
      });
    });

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
    // ---------- riqueza de detalhes no chão: tufos, flores, arbustos, samambaias, juncos, vitórias-régias, pedras ----------
    var OLHOS = Object.keys((A.op && A.op.tomadas) || {}).map(function (k) { return A.op.tomadas[k].e; });
    function pertoOlho(x, z) { var d = 1e9; OLHOS.forEach(function (e) { d = Math.min(d, Math.hypot(x - e[0], z - e[2])); }); return d; }
    function chaoLivre(x, z, folga) {   // grama de verdade: fora do lago, do paredão da cachoeira e não colado na câmera
      if (sdAgua(x, z) < (folga || 4)) return false;
      if (Math.abs(x - QX) < 140 && z < -395 && z > -530) return false;
      if (Math.hypot(x - 95, z + 150) < 19) return false;   // piso do mirante
      var dd = Math.hypot(x + 320, z + 400); if (dd > 38 && dd < 56) return false;   // parede e porta do domo
      if (Math.abs(x - QX) < 26 && z < -440 && z > -620) return false;   // riacho do platô
      return pertoOlho(x, z) > 7;
    }
    // densidade maior perto das câmeras: aceita o ponto com chance que cai com a distância ao olho mais próximo
    function sorteia(n, x0, x1, z0, z1, raio, fn) { for (var i = 0; i < n; i++) { var x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0); if (r() < Math.min(1, raio / Math.max(1, pertoOlho(x, z)))) fn(x, z); } }
    function tufo(x, z, s, arr, tex) {
      var y = altura(x, z) - .2, g = r() * 3, v = 1.2 + r() * .3, cor = [v * (.95 + r() * .15), v, v * (.85 + r() * .1)];   // no tom do gramado (mais escuro vira pontinho)
      if (noBraco(x, z, 1)) return;
      for (var k = 0; k < 3; k++) { var an = g + k * Math.PI / 3, dx = Math.cos(an) * s, dz = Math.sin(an) * s; cartao(arr || tufos, [x, y + s * .62, z], [dx, 0, dz], [0, s * .62, 0], cor); }
    }
    sorteia(3600, -520, 520, -720, 90, 120, function (x, z) { if (chaoLivre(x, z) && pertoOlho(x, z) < 230) tufo(x, z, 1.5 + r() * 2.2); });   // longe, o tufo vira mancha: só até ~230 das câmeras
    // canteiros de flores silvestres: manchas com várias flores juntas
    var flo2 = [];
    sorteia(170, -480, 480, -680, 60, 160, function (x, z) { if (!chaoLivre(x, z, 8)) return; for (var q = 0; q < 7 + r() * 6; q++) { var fx = x + (r() - .5) * 18, fz = z + (r() - .5) * 18; if (chaoLivre(fx, fz)) cruz(flo2, fx, fz, 1.4 + r() * 1.4); } });
    // arbustos: miolo escuro e muitos cachos de folhas, em grupinhos nas encostas e na volta das árvores
    var cB = copa.length, tB = tron.length;   // arbustos e bosques ganham malhas próprias
    function arbusto(x, z, s) { var y = altura(x, z) + s * .3, n = [copa.length, folhas.length]; bola(x, y, z, s * 1.15, s * .75, s * 1.05, [.3 + r() * .08, .58, .15]); if (noBraco(x, z, 3)) { copa.length = n[0]; folhas.length = n[1]; } }
    sorteia(260, -520, 520, -760, 80, 170, function (x, z) { if (chaoLivre(x, z, 10)) { var n = 1 + (r() * 3 | 0); for (var q = 0; q < n; q++) arbusto(x + (r() - .5) * 10, z + (r() - .5) * 10, 2.4 + r() * 3.2); } });
    // samambaias: frondes arqueadas saindo do centro
    function samambaia(x, z, s) {
      var y = altura(x, z) - .2, n = 6 + (r() * 3 | 0), g = r() * 6.3, n0 = samamb.length;
      for (var k = 0; k < n; k++) { var a = g + k / n * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), incl = .55 + r() * .35;
        var ponta = [x + ca * s * incl, y + s * (1 - incl * .6), z + sa * s * incl], meio = [(x + ponta[0]) / 2, (y + ponta[1]) / 2, (z + ponta[2]) / 2];
        cartao(samamb, meio, [-sa * s * .22, 0, ca * s * .22], [(ponta[0] - x) / 2, (ponta[1] - y) / 2, (ponta[2] - z) / 2], [.95, 1, .9]); }
      if (noBraco(x, z, 2)) samamb.length = n0;
    }
    sorteia(170, -520, 520, -760, 60, 150, function (x, z) { if (chaoLivre(x, z, 10)) samambaia(x, z, 4 + r() * 4); });
    // margem do lago: juncos com taboas; na água, vitórias-régias (algumas com flor)
    for (var jq = 0; jq < 900 && juncos.length < 260 * 36; jq++) {
      var ang = r() * Math.PI * 2, rr2 = 60 + r() * 220, jx = LCX + Math.cos(ang) * rr2 * 1.5, jz = LCZ + Math.sin(ang) * rr2, dl = sdLago(jx, jz);
      if (dl > -3 && dl < 5 && pertoOlho(jx, jz) > 40 && !(Math.abs(jx - QX) < 120 && jz < -420)) { var hj = 5 + r() * 6, y0j = Math.max(0, altura(jx, jz)) - .3, gj = r() * 3;
        if (!noBraco(jx, jz, 2)) for (var k2 = 0; k2 < 2; k2++) { var an2 = gj + k2 * Math.PI / 2; cartao(juncos, [jx, y0j + hj / 2, jz], [Math.cos(an2) * hj * .22, 0, Math.sin(an2) * hj * .22], [0, hj / 2, 0], [.95, 1, .92]); } }
    }
    for (var vq = 0; vq < 400 && vitorias.length < 70 * 6; vq++) {
      var av = r() * Math.PI * 2, rv = 40 + r() * 200, vx = LCX + Math.cos(av) * rv * 1.5, vz = LCZ + Math.sin(av) * rv, dv = sdLago(vx, vz);
      if (dv < -10 && dv > -55 && !(Math.abs(vx - QX) < 90 && vz < -380)) { var n2 = 2 + (r() * 4 | 0);
        for (var k3 = 0; k3 < n2; k3++) { var px = vx + (r() - .5) * 14, pz = vz + (r() - .5) * 14, sv = 1.6 + r() * 1.6, ga = r() * 6.3, y = .12 + k3 * .01;
          cartao(vitorias, [px, y, pz], [Math.cos(ga) * sv, 0, Math.sin(ga) * sv], [-Math.sin(ga) * sv, 0, Math.cos(ga) * sv], [.95 + r() * .1, 1, .95]);
          if (r() < .22) { var sf = .9 + r() * .4; [0, Math.PI / 2].forEach(function (b) { cartao(floresLago, [px + .4, y + sf * .6, pz], [Math.cos(ga + b) * sf, 0, Math.sin(ga + b) * sf], [0, sf * .6, 0], [1, 1, 1]); }); cartao(floresLago, [px + .4, y + .3, pz], [sf, 0, 0], [0, 0, sf], [1, 1, 1]); } } }
    }
    // margens do braço: juncos, capim e samambaias, num sorteio à parte
    (function () {
      var mapa = r; r = A.rnd(777);
      for (var i = 0; i < 230; i++) {
        var s = BR_S0 + 12 + r() * (BR_S[BR_S.length - 1] - BR_S0 - 12), p = bracoEm(s), l = r() < .5 ? -1 : 1, t = r(), e = t < .45 ? -1.5 + r() * 2 : 2 + r() * 9, o = l * (bracoLarg(s) + e), x = p.x - p.dz * o, z = p.z + p.dx * o;
        if (sdLago(x, z) < 3) continue;
        if (t < .45) { var h = 4 + r() * 5, y = Math.max(bracoNivel(s) - .3, altura(x, z) - .2), g = r() * 3; for (var k = 0; k < 2; k++) cartao(juncos, [x, y + h / 2, z], [Math.cos(g + k * 1.57) * h * .22, 0, Math.sin(g + k * 1.57) * h * .22], [0, h / 2, 0], [.95, 1, .92]); }
        else if (t < .85) tufo(x, z, 2 + r() * 2); else samambaia(x, z, 4 + r() * 3);
      }
      r = mapa;
    })();
    // pedras com musgo soltas no gramado e na beira do lago
    var pd0 = pedras.length;
    sorteia(100, -480, 480, -700, 40, 150, function (x, z) { if (chaoLivre(x, z, 2) && r() < .5) { var s = 1.5 + r() * 3.5; var ap = .55 + r() * .3; if (!noBraco(x, z, 2)) pedregulho(x, altura(x, z) - s * .35, z, s, ap); if (r() < .6) tufo(x + s, z, 1.5 + r()); } });
    A.extras.push(A.malha(new Float32Array(pedras.slice(pd0)), null, { tx: TX_ROCHA }));
    // bosques: grupos de árvores de verdade a meia distância e silhuetas recortadas cobrindo os morros do fundo
    for (var bq = 0; bq < 16; bq++) {
      var bx = -650 + r() * 1300, bz = -420 - r() * 520;
      if (sdAgua(bx, bz) < 40 || (Math.abs(bx - QX) < 170 && bz < -380 && bz > -560)) continue;
      var nb = 3 + (r() * 5 | 0), tipoB = r() < .3 ? 'jeriva' : null;
      for (var q4 = 0; q4 < nb; q4++) { var ax = bx + (r() - .5) * 70, az = bz + (r() - .5) * 60; if (sdAgua(ax, az) > 30 && vistaLivre(ax, az)) arvore(ax, az, 11 + r() * 9, tipoB || TIPOS[Math.floor(r() * TIPOS.length)]); }
    }
    // as árvores do fundo não podem nascer uma dentro da outra (a copa da frente cortava a de trás em meia-lua): os ipês
    // escolhem o lugar primeiro e as verdes entram onde sobra espaço
    var FUNDO = [];
    var MANCHAS = []; for (var mq = 0; mq < 46; mq++) MANCHAS.push([-1500 + r() * 3000, -640 - r() * 880, 50 + r() * 110]);
    for (var lq = 0; lq < 1500; lq++) {
      var mc = MANCHAS[lq % MANCHAS.length], ra = Math.sqrt(r()) * mc[2], aa = r() * 6.3, lx = mc[0] + Math.cos(aa) * ra * 1.4, lz = mc[1] + Math.sin(aa) * ra * .8, ly = alturaSem(lx, lz);
      if (ly < 26 || sdAgua(lx, lz) < 60 || (Math.abs(lx - QX) < 180 && lz > -560)) continue;
      var hl = 24 + r() * 24, pin = r() < .08, gl = r() * 3, tl = .78 + r() * .3, cl = pin ? (r() < .25 ? [1.4 * tl, 1.16 * tl, .28] : [1.34 * tl, 1.32 * tl, 1.24 * tl]) : [tl * .92, tl, tl * .9];   // pin: ipê florido
      if (!noBraco(lx, lz, 14)) FUNDO.push({ x: lx, y: altura(lx, lz), z: lz, h: hl, g: gl, c: cl, pin: pin });
    }
    FUNDO.sort(function (a, b) { return b.pin - a.pin; }).forEach(function (q) {
      var raio = q.h * .42; if (PLANTADAS.some(function (o) { return Math.hypot(o[0] - q.x, o[1] - q.z) < (o[2] + raio) * (q.pin || o[3] ? 1 : .72); })) return;
      PLANTADAS.push([q.x, q.z, raio, q.pin]);
      for (var k4 = 0; k4 < 2; k4++) { var an4 = q.g + k4 * Math.PI / 2; cartao(longe, [q.x, q.y - 2 + q.h / 2, q.z], [Math.cos(an4) * q.h * .5, 0, Math.sin(an4) * q.h * .5], [0, q.h / 2, 0], q.c, q.pin ? .5 : 0, q.pin ? 1 : .5); }
    });
    A.extras.push(A.malha(rareia(folhas, 200, 380), null, { tx: TX_RAMO, vento: .22, freq: 1.1 }));
    A.extras.push(A.malha(rareia(floradas, 200, 380), null, { tx: TX_FLORADA, vento: .22, freq: 1.1 }));
    A.extras.push(A.malha(new Float32Array(copa.slice(cB)), null, { tx: TX_COPA, vento: .25, freq: 1 }));
    A.extras.push(A.malha(new Float32Array(tron.slice(tB)), null, { tx: TX_CASCA }));
    A.extras.push(A.malha(new Float32Array(tufos), null, { miudo: 1, tx: TX_TUFO, vento: .32, freq: 1.6 }));
    A.extras.push(A.malha(new Float32Array(flo2), null, { miudo: 1, tx: TX_FLOR, vento: .3, freq: 1.3 }));
    A.extras.push(A.malha(new Float32Array(samamb), null, { miudo: 1, tx: TX_SAMAMBAIA, vento: .2, freq: 1.2 }));
    A.extras.push(A.malha(new Float32Array(juncos), null, { tx: TX_JUNCO, vento: .4, freq: 1.4 }));
    A.extras.push(A.malha(new Float32Array(vitorias), null, { miudo: 1, tx: TX_VITORIA }));
    A.extras.push(A.malha(new Float32Array(floresLago), null, { miudo: 1, tx: TX_FLORLAGO }));
    A.extras.push(A.malha(new Float32Array(longe), null, { tx: TX_LONGE, vento: .1, freq: .8 }));
    // ---------- bolhas glossy que nascem no mapa: brotam da água e da grama, crescem, se soltam e sobem até o céu. Os pontos
    // de onde saem ficam mais para os lados de cada enquadramento, deixando o meio livre; as com peixe saem do lago ----------
    var TX_BOLHAG = A.texCanvas(256, 256, function (x) {
      var g = x.createRadialGradient(128, 128, 60, 128, 128, 124);
      g.addColorStop(0, 'rgba(255,255,255,.03)'); g.addColorStop(.6, 'rgba(190,235,255,.12)'); g.addColorStop(.84, 'rgba(120,205,255,.34)'); g.addColorStop(.93, 'rgba(225,250,255,.85)'); g.addColorStop(.98, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
      x.lineCap = 'round'; x.lineWidth = 7;                    // película: arcos de cor na borda
      [['rgba(255,190,230,.28)', .2, 1.1], ['rgba(170,255,225,.4)', 1.2, 2.2], ['rgba(255,245,190,.28)', 2.4, 3.1], ['rgba(170,205,255,.45)', 5.2, 6]].forEach(function (q) { x.strokeStyle = q[0]; x.beginPath(); x.arc(128, 128, 112, q[1], q[2]); x.stroke(); });
      x.save(); x.beginPath(); x.arc(128, 128, 106, 0, 7); x.clip();   // reflexo largo do céu em cima e luz por dentro embaixo
      g = x.createLinearGradient(0, 24, 0, 116); g.addColorStop(0, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,.04)');
      x.fillStyle = g; x.beginPath(); x.ellipse(122, 66, 74, 44, -.12, 0, 7); x.fill();
      g = x.createRadialGradient(140, 232, 4, 140, 232, 80); g.addColorStop(0, 'rgba(235,255,255,.6)'); g.addColorStop(1, 'rgba(200,245,255,0)'); x.fillStyle = g; x.fillRect(0, 128, 256, 128);
      x.restore();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(76, 66, 17, 9, -.75, 0, 7); x.fill(); x.beginPath(); x.arc(184, 190, 6, 0, 7); x.fill();
    }, false);
    var rg = A.rnd(4711), qB = (window.aeroQtd || {}).bolhas, kB = [.5, 1, 1.4, 1.8][qB >= 0 && qB <= 3 ? qB : 1], SOBEM = [];
    VISTAS.forEach(function (tm) {
      var dx = tm.c[0] - tm.e[0], dz = tm.c[2] - tm.e[2], l = Math.hypot(dx, dz), n = Math.round(15 * kB), nPx = Math.round(3 * kB), olho = Math.max(0, chaoM(tm.e[0], tm.e[2])) + tm.e[1]; dx /= l; dz /= l;
      for (var k = 0; k < n; k++) {
        var px = k < nPx, d, lat, x, z, tenta = 0;
        do {
          d = px ? 60 + rg() * 110 : 42 + rg() * rg() * 210; lat = (px || rg() < .75 ? (rg() < .5 ? -1 : 1) * (.42 + rg() * .55) : rg() * 2 - 1) * d * .95;
          x = tm.e[0] + dx * d - dz * lat; z = tm.e[2] + dz * d + dx * lat;
        } while (++tenta < 60 && (px ? sdLago(x, z) > -12 : Math.abs(x - QX) < 40 && z < QZ + 10));
        if (px && sdLago(x, z) > -12) continue;
        var s = px ? d * (.055 + rg() * .04) : Math.min(11, d * .6 * (rg() < .16 ? .085 + rg() * .04 : .022 + rg() * .05)), y0 = Math.max(0, chaoM(x, z)), v = 5 + rg() * 5, H = Math.max(45, olho + d * .8 - y0);
        SOBEM.push({ x: x, y: y0, z: z, s: s, v: v, T: H / v + 2.5, ph: rg() * 60, w: rg() * 6, n: px ? (s > 11 ? 3 : s > 7 ? 2 : 1) : 0 });
      }
    });
    function bolhaEm(b, t) {                                   // posição e tamanho no instante t: brota (2,5 s), solta-se, sobe balançando e estoura
      var q = (t + b.ph) % b.T, g = Math.min(1, q / 2.5), s = b.s * (g * (2 - g)) * (1 + Math.sin(t * 1.7 + b.w) * .03), u = Math.max(0, q - 1.8), sobe = b.v * (u < 2 ? u * u / 4 : u - 1), bal = Math.min(1, u / 4), fim = b.T - q;
      if (fim < .25) s *= 1 + (.25 - fim) * .8;
      return [b.x + (Math.sin(t * .45 + b.w) * 5 + u * .5) * bal, b.y + s * .7 + sobe, b.z + Math.cos(t * .37 + b.w) * 4 * bal, s];
    }
    A.dinamico(function (t, R, U, e, noite) {
      var a = [], n = noite || 0, c = [1 - n * .45, 1 - n * .25, 1];
      SOBEM.map(function (b) { var p = bolhaEm(b, t); return [Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]), p]; }).sort(function (m, n) { return n[0] - m[0]; })
        .forEach(function (q) { if (q[0] > q[1][3] * 3.5) bill(a, q[1], R, U, q[1][3], c); });   // colada na câmera: não desenha
      return a.length ? new Float32Array(a) : new Float32Array(8);
    }, { a: 'b', tx: TX_BOLHAG, ue: 1 });
    SOBEM.forEach(function (b, k) {                            // peixes dentro das que saíram do lago
      if (b.n) aquario(b.n, [k * 2, k * 2 + 1, k * 2 + 2], function (t) { var p = bolhaEm(b, t); return p[3] < b.s * .2 ? null : p; });
    });

    // ---------- cidade de vidro no horizonte: torres brancas e curvas atrás dos morros, janelas acesas à noite ----------
    var rc = A.rnd(2012), cid = [];
    function predioTex(noite) { var s = A.rnd(5); return pixels(64, 64, function (u, v) {
      var y = Math.floor(v * 64) % 8, col = Math.floor(u * 16), and = Math.floor(v * 8), h = Math.abs(Math.sin(col * 12.9 + and * 78.2) * 43758.5) % 1;
      if (noite) return y < 1 ? [44, 100, 130] : h > .74 && Math.floor(u * 64) % 4 ? (h > .9 ? [110, 205, 225] : [225, 190, 115]) : [16, 40, 74];
      if (y < 2) return [236, 244, 250];                       // laje branca
      var g = (y - 2) / 6, k = h * 26; return [38 + g * 62 + k, 112 + g * 66 + k, 178 + g * 52 + k * .6];
    }, true); }
    function predio(x, z, H, R, tipo) {
      var y0 = altura(x, z) - 14, NR = tipo === 2 ? 34 : 18, NL = 18, an = [], gx = .82, gz = .57, rot = rc() * 6;
      for (var i = 0; i <= NR; i++) {
        var f = i / NR, an1 = [], q = tipo === 2 ? R * (.26 * (1 - f * .7) + .8 * Math.sqrt(Math.max(0, 1 - Math.pow((f - .42) / .1, 2))) + .5 * Math.sqrt(Math.max(0, 1 - Math.pow((f - .68) / .065, 2)))) * (f > .97 ? 0 : 1)
          : tipo === 1 ? R * Math.sqrt(Math.max(0, 1 - Math.pow(f, 2.4))) : tipo === 3 ? R * (1 - f * .4) * (i === NR ? 0 : 1) : R * (.7 + .42 * Math.sin(Math.PI * (f * .75 + .14))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, f - .55) / .45, 3)));
        for (var k = 0; k <= NL; k++) {
          var b = k / NL * Math.PI * 2, c = Math.cos(b), s = Math.sin(b), sq = tipo === 3 ? 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), .2) : 1, el = tipo === 1 ? .5 : 1, tw = rot + (tipo === 3 ? f * 1.5 : 0);
          var lx = c * q * sq + (tipo === 1 ? R * .8 * f * f : 0), lz = s * q * sq * el, ct = Math.cos(tw), st = Math.sin(tw), nx = c * ct * el - s * st, nz = c * st * el + s * ct, nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
          var L = .6 + .26 * Math.max(0, nx * SOLA[0] + nz * SOLA[2] + .25) + Math.pow(Math.max(0, nx * gx + nz * gz), 14) * .5, h2 = .02 + .08 * f;
          an1.push({ p: [x + lx * ct - lz * st, y0 + f * H, z + lx * st + lz * ct], u: [k / NL * 2, f * H / 88], c: [L + h2, L + h2, L + h2 * .6] });
        }
        an.push(an1);
      }
      for (i = 0; i < NR; i++) for (k = 0; k < NL; k++) [an[i][k], an[i + 1][k], an[i + 1][k + 1], an[i][k], an[i + 1][k + 1], an[i][k + 1]].forEach(function (v) { A.push(cid, v.p, v.u, v.c); });
    }
    // em leque, vista da encosta: as altas no meio do grupo, prédios baixos arredondados aos pés
    for (var ci = 0; ci < 19; ci++) {
      var cf = ci / 18, ca = (-84 + cf * 50 + (rc() - .5) * 3) * Math.PI / 180, cd = 1180 + rc() * 320, meio = Math.exp(-Math.pow((cf - .45) / .3, 2)), baixo = ci % 3 === 2;
      for (var cq = 0; cq < 12 && sdAgua(70 + Math.sin(ca) * cd, -30 - Math.cos(ca) * cd) < 62; cq++) ca += .02;   // fora do rio
      predio(70 + Math.sin(ca) * cd, -30 - Math.cos(ca) * cd, baixo ? 50 + rc() * 40 : 95 + meio * 170 + rc() * 70, baixo ? 34 + rc() * 14 : 20 + rc() * 12, baixo ? 0 : [1, 0, 2, 3][(ci * 5 + (ci >> 1)) % 4]);
    }
    A.extras.push(A.malha(new Float32Array(cid), null, { tx: predioTex(false), txNoite: predioTex(true) }));

    // ---------- folhas largas nos cantos da frente, com gotas grandes de orvalho escorrendo ----------
    var fol = [], GOTAS = [], rf = A.rnd(909), FLV = [];         // FLV: onde as vistas em terra veem a grama da frente
    Object.keys((A.op && A.op.tomadas) || {}).forEach(function (nome) {
      var tm = A.op.tomadas[nome], d = [tm.c[0] - tm.e[0], tm.c[2] - tm.e[2]], l = Math.hypot(d[0], d[1]); if (sdLago(tm.e[0], tm.e[2]) < 10) return;
      d = [d[0] / l, d[1] / l]; var hc = Math.max(4, tm.e[1]), esc = hc / 7, P = function (fr, lt) { return [tm.e[0] + d[0] * fr - d[1] * lt, tm.e[2] + d[1] * fr + d[0] * lt]; };
      FLV.push({ P: P, hc: hc });
      var q0 = null, lado = 1;
      for (var k = 0; k < 28; k++) {
        if (k % 7 === 0) { lado = k % 14 ? 1 : -1; var fr = hc * 1.4 + 5 + rf() * hc * .6; q0 = P(fr, lado * fr * (.62 + rf() * .32)); }
        var q = [q0[0] + (rf() - .5) * esc * .5, q0[1] + (rf() - .5) * esc * .5]; if (sdAgua(q[0], q[1]) < 3) continue;
        var by = chaoM(q[0], q[1]) - .4, L = (1.9 + rf() * 1.1) * esc, w = L * (.062 + rf() * .022), az = k % 7 / 7 * Math.PI * 2 + rf() * .5, sx = Math.sin(az), cz = Math.cos(az), alto = .95 + rf() * .35, N = 9, tom = .85 + rf() * .3, ant = null;
        var eixo = (function (q, by, L, sx, cz, alto) { return function (f) { var g = Math.sin(f * 2.05) * alto, h = f * f * .42 + f * .28; return [q[0] + sx * L * h, by + L * g * .8, q[1] + cz * L * h]; }; })(q, by, L, sx, cz, alto);
        for (var i = 0; i <= N; i++) {
          var f = i / N, c = eixo(f), ww = w * Math.pow(Math.sin(Math.PI * Math.min(1, f * .93 + .06)), .7), v = [-1, 0, 1].map(function (s) { return [c[0] + cz * ww * s, c[1] + Math.abs(s) * ww * .28, c[2] - sx * ww * s]; }), lu = (.62 + f * .5) * tom;
          if (ant) [0, 1].forEach(function (s) { var cor = function (x, m) { return [x * (.62 + m * .2), x * (1.12 + m * .15), x * .5]; };
            [[ant.v[s], s, ant.lu], [v[s], s, lu], [v[s + 1], s + 1, lu], [ant.v[s], s, ant.lu], [v[s + 1], s + 1, lu], [ant.v[s + 1], s + 1, ant.lu]].forEach(function (z) { A.push(fol, z[0], [z[1] / 2, f], cor(z[2], z[1] === 1 ? 1 : 0)); }); });
          ant = { v: v, lu: lu };
        }
        for (var g = 0; g < 3; g++) GOTAS.push({ e: eixo, f: .3 + g * .17 + rf() * .08, w: w, lt: (rf() - .5) * .6, cz: cz, sx: sx, s: w * (.42 + rf() * .4), ph: rf() * 20, anda: g === 2 && k % 2 });
      }
    });
    A.extras.push(A.malha(new Float32Array(fol), null, { tx: TX_LAMINA }));
    var TX_GOTA = A.texCanvas(128, 128, function (x) {          // gota: o céu aparece invertido dentro dela (claro embaixo), aro escuro e brilho
      var g = x.createLinearGradient(0, 6, 0, 122); g.addColorStop(0, 'rgba(20,90,40,.62)'); g.addColorStop(.5, 'rgba(110,205,120,.4)'); g.addColorStop(1, 'rgba(240,255,245,.92)');
      x.fillStyle = g; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.strokeStyle = 'rgba(10,60,25,.4)'; x.lineWidth = 3; x.stroke();
      g = x.createRadialGradient(64, 100, 2, 64, 100, 34); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(44, 34, 17, 11, -.6, 0, 7); x.fill(); x.beginPath(); x.arc(70, 24, 4, 0, 7); x.fill();
    }, false);
    A.dinamico(function (t, R, U, e, noite) {
      var a = [], k = 1 - (noite || 0) * .5;
      GOTAS.forEach(function (g) {
        var f = g.f, s = g.s, c;
        if (g.anda) { var z = ((t + g.ph) % 16) / 16; f = .55 + (z > .5 ? Math.pow((z - .5) * 2, 2) * .45 : 0); s *= Math.min(1, z * 3) * (z > .96 ? (1 - z) / .04 : 1); }   // cresce, pesa e escorre até a ponta
        c = g.e(f); c = [c[0] + g.cz * g.w * g.lt * (g.anda ? 0 : 1), c[1] + s * .75, c[2] - g.sx * g.w * g.lt * (g.anda ? 0 : 1)]; bill(a, c, R, U, s, [k, k, k]);
      });
      return new Float32Array(a);
    }, { a: 'b', tx: TX_GOTA, ue: .5 });

    // ---------- flores grandes de pétala lustrosa: tulipas e margaridas em canteiros ----------
    var flg = [], rl = A.rnd(321), PETC = [[[1.05, 1.08, 1.02], [1.25, 1.25, 1.25]], [[1.1, 1.12, 1.1], [1.25, 1.25, 1.22]], [[.3, .68, 1.1], [.85, 1.1, 1.3]], [[1.05, 1.08, 1.1], [1.2, 1.25, 1.3]], [[1.15, .85, .2], [1.3, 1.15, .55]], [[.45, .78, 1.12], [1, 1.18, 1.3]]];
    var simples = false;   // canteiro longe das câmeras: metade dos gomos
    function malhaP(nu, nv, fn, cor) {
      if (simples) { nu = nu > 2 ? Math.max(3, Math.ceil(nu / 2)) : nu; nv = Math.max(2, Math.ceil(nv / 2)); }                       // superfície: normal pelas diferenças, dos dois lados
      var g = [], i, j; for (i = 0; i <= nu; i++) { g.push([]); for (j = 0; j <= nv; j++) g[i].push(fn(i / nu, j / nv)); }
      var V = function (i, j) { var a = g[Math.min(nu, i + 1)][j], b = g[Math.max(0, i - 1)][j], c = g[i][Math.min(nv, j + 1)], d = g[i][Math.max(0, j - 1)], n = n3(cr3([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]])); A.push(flg, g[i][j], [0, 0], luzB(n, cor(i / nu, j / nv), 1)); };
      for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) { V(i, j); V(i + 1, j); V(i + 1, j + 1); V(i, j); V(i + 1, j + 1); V(i, j + 1); }
    }
    function lustro(u, v, u0, v0) { return .75 * Math.exp(-Math.pow((u - u0) / .16, 2) - Math.pow((v - v0) / .2, 2)); }
    function flor(x, z, H, tipo, cc) {
      var n0 = flg.length; florDe(x, z, H, tipo, cc); if (noBraco(x, z, 1)) flg.length = n0;
    }
    function florDe(x, z, H, tipo, cc) {
      simples = longeDe(x, z) > 11 * H;
      var y = chaoM(x, z) - .1, tb = (rl() - .5) * H * .25, tc = (rl() - .5) * H * .25, topo = [x + tb, y + H, z + tc], e = H * .035, s = H * (tipo ? .3 : .24), rot = rl() * 6;
      malhaP(4, 4, function (u, v) { var f = v * v, a = u * Math.PI * 2; return [x + tb * f + Math.cos(a) * e, y + H * v, z + tc * f + Math.sin(a) * e]; }, function (u, v) { return [.25 + v * .1, .7 + v * .15, .18]; });
      [0, 2.6].forEach(function (q) { var a = rot + q, ca = Math.cos(a), sa = Math.sin(a); malhaP(2, 4, function (u, v) { var o = (u - .5) * H * .13 * Math.sin(Math.PI * Math.min(1, v * .9 + .1)), rr = H * .34 * v * v + .05, yy = y + H * .72 * Math.sin(v * 1.7); return [x + ca * rr - sa * o, yy, z + sa * rr + ca * o]; }, function (u, v) { var b = lustro(u, v, .5, .6) * .5; return [.2 + b, .75 + b, .22 + b]; }); });
      if (!tipo) for (var k = 0; k < 6; k++) (function (k) {      // tulipa: taça de 6 pétalas, 3 por dentro
        var a0 = rot + k * Math.PI / 3, R0 = s * (k % 2 ? .82 : 1);
        malhaP(4, 5, function (u, v) { var a = a0 + (u - .5) * 1.35 * Math.pow(Math.max(0, 1 - Math.pow(v, 3.2)), .6), rr = R0 * (.12 + .88 * Math.sin(Math.min(1, v * 1.5 + .05) * 1.57)) * (1 - .28 * Math.max(0, v - .55) / .45); return [topo[0] + Math.cos(a) * rr, topo[1] + v * s * 2.5, topo[2] + Math.sin(a) * rr]; },
          function (u, v) { var b = lustro(u, v, .4, .58), c = mix3(cc[0], cc[1], v * .7 + Math.abs(u - .5) * .5); return [c[0] + b, c[1] + b, c[2] + b]; });
      })(k);
      else {                                                    // margarida: aberta para cima e para o lado da câmera (sul)
        var T = function (p) { var c = .62, q = .78; return [topo[0] + p[0], topo[1] + p[1] * c - p[2] * q * .9, topo[2] + p[1] * q + p[2] * c]; };
        for (k = 0; k < 11; k++) (function (k) { var a0 = rot + k / 11 * Math.PI * 2; malhaP(2, 4, function (u, v) { var o = (u - .5) * s * .62 * Math.sin(Math.PI * Math.min(1, v * .78 + .16)), rr = s * (.2 + v * 1.1), ca = Math.cos(a0), sa = Math.sin(a0); return T([ca * rr - sa * o, s * (.22 * Math.sin(v * 2.6) - Math.abs(u - .5) * .1) + (k % 2) * .04 * s, sa * rr + ca * o]); }, function (u, v) { var b = lustro(u, v, .5, .55), c = mix3(cc[0], cc[1], v); return [c[0] + b, c[1] + b, c[2] + b]; }); })(k);
        malhaP(8, 3, function (u, v) { var a = u * Math.PI * 2, b = v * 1.57; return T([Math.cos(a) * Math.cos(b) * s * .36, s * (.12 + Math.sin(b) * .26), Math.sin(a) * Math.cos(b) * s * .36]); }, function (u, v) { var b = v > .6 ? .35 : 0; return [1.2 + b, .78 + b, .08 + b]; });
      }
    }
    function canteiro(x, z, n, H, raio) {
      var ti = rl() < .55 ? 0 : 1, c1 = Math.floor(rl() * 6), c2 = Math.floor(rl() * 6);
      for (var i = 0; i < n; i++) { var a = i * 2.4 + rl(), d = raio * Math.sqrt((i + .4) / n), fx = x + Math.cos(a) * d, fz = z + Math.sin(a) * d; if (sdAgua(fx, fz) < 4 || Math.hypot(fx + 320, fz + 400) < 62 || Math.hypot(fx - 95, fz + 150) < 21) continue; flor(fx, fz, H * (.75 + rl() * .5), ti, PETC[rl() < .7 ? c1 : c2]); }
    }
    FLV.forEach(function (v) { [[-1.02, 2.1], [-.7, 3.1], [.72, 2.7], [1.02, 3.6], [-.3, 4.6], [.4, 5]].forEach(function (q) { var fr = v.hc * q[1], c = v.P(fr, q[0] * fr * .82); canteiro(c[0], c[1], 7, Math.min(7.5, v.hc * .27), v.hc * .36); }); });
    for (var nc = 0, tc2 = 0; nc < 14 && tc2 < 300; tc2++) {     // em volta do lago
      var af = rl() * Math.PI * 2, rfl = raioEm(af, 14 + rl() * 26), cx9 = LCX + Math.cos(af) * rfl, cz9 = LCZ + Math.sin(af) * rfl;
      if (Math.abs(cx9 - QX) < 190 && cz9 < LCZ || sdAgua(cx9, cz9) < 9) continue; nc++; canteiro(cx9, cz9, 6, 5.5, 7);
    }
    [[35, 1], [62, -1], [112, 1], [135, -1], [190, 1], [215, -1], [290, -1]].forEach(function (q) { var s = BR_S0 + q[0], p = bracoEm(s), o = q[1] * (bracoLarg(s) + 9); canteiro(p.x - p.dz * o, p.z + p.dx * o, 7, 6.5, 6); });   // beira do braço
    A.extras.push(A.malha(new Float32Array(flg), null, { vento: .16, freq: 1.2 }));

    // ---------- vidro de verdade nas cúpulas ----------
    var TX_PANO = A.texCanvas(64, 64, function (x) {             // reflexo de vidraça: duas faixas na diagonal
      var g = x.createLinearGradient(0, 0, 64, 64); [[0, .1], [.24, .16], [.26, .75], [.44, .5], [.46, .12], [.54, .12], [.56, .55], [.62, .45], [.64, .08], [1, .05]].forEach(function (q) { g.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')'); }); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    }, true);
    var bri = [];
    function cupula(cx, cy, cz, R, ky, N, Mv) {
      var P = function (i, j) {
        var u = i / N * Math.PI * 2, v = j / Mv * Math.PI / 2, n = [Math.cos(u) * Math.cos(v), Math.sin(v), Math.sin(u) * Math.cos(v)], L = Math.max(0, n[0] * .15 + n[1] * .72 + n[2] * .68), k = .22 + .5 * Math.pow(L, 5) + 1.5 * Math.pow(L, 60) + .3 * Math.pow(1 - n[1], 5);
        return [[cx + n[0] * R * 1.012, cy + n[1] * R * ky * 1.012, cz + n[2] * R * 1.012], [k * .85, k * .97, k]];
      };
      for (var i = 0; i < N; i++) for (var j = 0; j < Mv; j++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (q) { var p = P(i + q[0], j + q[1]); A.push(bri, p[0], [(i + q[0]) * (Mv > 7 ? .25 : 1), (j + q[1]) * (Mv > 7 ? .25 : 1)], p[1]); });
    }
    cupula(DX, DY, DZ, DR, .82, 18, 7); cupula(MX, MY + 17, MZ, 14, .7, 40, 12);
    A.lotes.push(A.malha(new Float32Array(bri), null, { a: 'add', tx: TX_PANO, ue: .3 }));
    return { altura: altura, sdTerra: function (x, z) { return -sdLago(x, z); } };
  }
