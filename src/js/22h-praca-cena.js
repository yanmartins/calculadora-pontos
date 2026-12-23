  // ===== TEMA PRAÇA 3D: motor (WebGL2) e cenário. Uma praça autoral com moradores que andam, sentam, acenam e conversam.
  // Tudo gerado por código. Os moradores (corpo, rosto, cabelo, comportamento) ficam em 22i; o que liga ao app, em 22j.
  // Medidas: um morador tem ~2,6 de altura; a praça é um círculo de raio 24 com a fonte em (0, 0).
  var PracaMat = (function () {
    function mm(a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var l = 0; l < 4; l++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + l] * b[c * 4 + k]; o[c * 4 + l] = s; } return o; }
    function T(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); }
    function S(x, y, z) { return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); }
    function RX(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
    function RY(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
    function RZ(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
    function m() { var r = arguments[0]; for (var i = 1; i < arguments.length; i++) r = mm(r, arguments[i]); return r; }
    function pt(M, p) { return [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]]; }
    function nr(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
    function cx(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16) / 255; }); }
    return { m: m, T: T, S: S, RX: RX, RY: RY, RZ: RZ, pt: pt, nr: nr, cx: cx, hex: hex };
  })();

  // ---- montador de malhas: posição, normal, cor e [vento, tipo] por vértice.
  // tipo: 0 comum, 1 chão, 3 água, 4 luz (acende à noite), 5 janela, 6 cor do tema
  function PracaMalha() {
    var K = PracaMat, V = [], I = [];
    function poe(nu, nv, fn, cor, o) {   // grade: fn(i, j) devolve [posição, normal]; sem normal, calcula pela vizinhança
      o = o || {}; var M = o.m, b = V.length / 11, P = [], i, j;
      for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) P.push(fn(i, j));
      if (!P[0][1]) {
        var g = function (i, j) { return P[j * (nu + 1) + i][0]; }, N = [], me = o.meio || [0, 0, 0];
        for (j = 0; j <= nv; j++) for (i = 0; i <= nu; i++) {
          var ia = o.volta && i === 0 ? nu - 1 : Math.max(0, i - 1), ib = o.volta && i === nu ? 1 : Math.min(nu, i + 1), ja = Math.max(0, j - 1), jb = Math.min(nv, j + 1);
          var a = g(ia, j), c = g(ib, j), d = g(i, ja), e = g(i, jb), n = K.cx([c[0] - a[0], c[1] - a[1], c[2] - a[2]], [e[0] - d[0], e[1] - d[1], e[2] - d[2]]), p = g(i, j);
          if (Math.hypot(n[0], n[1], n[2]) < 1e-9) n = [p[0] - me[0], p[1] - me[1], p[2] - me[2]];
          if (n[0] * (p[0] - me[0]) + n[1] * (p[1] - me[1]) + n[2] * (p[2] - me[2]) < 0) n = [-n[0], -n[1], -n[2]];
          N.push(K.nr(n));
        }
        P = P.map(function (q, k) { return [q[0], N[k]]; });
      }
      P.forEach(function (q) {
        var p = q[0], n = q[1];
        if (M) { p = K.pt(M, p); n = K.nr([M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]]); }
        V.push(p[0], p[1], p[2], n[0], n[1], n[2], cor[0], cor[1], cor[2], o.vento || 0, o.tipo || 0);
      });
      for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var k = b + j * (nu + 1) + i; I.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
    }
    var A = {
      V: V, I: I, poe: poe,
      bola: function (rx, ry, rz, cor, o, nu, nv) {
        nu = nu || 16; nv = nv || 10;
        poe(nu, nv, function (i, j) { var a = i / nu * Math.PI * 2, b = j / nv * Math.PI, d = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)]; return [[d[0] * rx, d[1] * ry, d[2] * rz], K.nr([d[0] / rx, d[1] / ry, d[2] / rz])]; }, cor, o);
      },
      // perfil girado em torno do eixo y: [[raio, altura], ...]
      torno: function (perfil, cor, o, nu) {
        nu = nu || 24; var n = perfil.length - 1;
        poe(nu, n, function (i, j) {
          var a = i / nu * Math.PI * 2, p = perfil[j], q0 = perfil[Math.max(0, j - 1)], q1 = perfil[Math.min(n, j + 1)], dr = q1[0] - q0[0], dy = q1[1] - q0[1];
          var nn = K.nr([dy, -dr, 0]); return [[Math.sin(a) * p[0], p[1], Math.cos(a) * p[0]], [Math.sin(a) * nn[0], nn[1], Math.cos(a) * nn[0]]];
        }, cor, o);
      },
      // caixa com cantos arredondados, centrada
      caixa: function (w, h, d, r, cor, o, k) {
        k = k || 3; var hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, nu = 4 * (k + 1) , nv = 2 * (k + 1) - 1;
        poe(nu, nv, function (i, j) {
          var q = Math.floor(i / (k + 1)) % 4, a = i === nu ? 0 : q * Math.PI / 2 + (i % (k + 1)) / k * Math.PI / 2, s = Math.floor(j / (k + 1)), b = s * Math.PI / 2 + (j % (k + 1)) / k * Math.PI / 2;
          var n = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)], sx = q < 2 ? 1 : -1, sz = q === 0 || q === 3 ? 1 : -1, sy = s ? -1 : 1;
          return [[sx * hx + n[0] * r, sy * hy + n[1] * r, sz * hz + n[2] * r], n];
        }, cor, o);
        // tampas de cima e de baixo
        [1, -1].forEach(function (s) { poe(1, 1, function (i, j) { return [[(i * 2 - 1) * hx, s * h / 2, (j * 2 - 1) * hz], [0, s, 0]]; }, cor, o); });
      },
      // tubo com pontas redondas, de y = 0 a y = -comp
      capsula: function (r0, r1, comp, cor, o) {
        var p = [], i; for (i = 0; i <= 4; i++) { var a = i / 4 * Math.PI / 2; p.push([Math.sin(a) * r0 + 1e-4, Math.cos(a) * r0]); }
        for (i = 0; i <= 4; i++) { var b = i / 4 * Math.PI / 2; p.push([Math.cos(b) * r1 + 1e-4, -comp - Math.sin(b) * r1]); }
        A.torno(p.reverse(), cor, o, 14);
      },
      aro: function (R, r, cor, o, nu, nv) {   // no plano xy
        nu = nu || 22; nv = nv || 8;
        poe(nu, nv, function (i, j) { var a = i / nu * Math.PI * 2, b = j / nv * Math.PI * 2, c = R + Math.cos(b) * r; return [[Math.cos(a) * c, Math.sin(a) * c, Math.sin(b) * r], [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]]; }, cor, o);
      }
    };
    return A;
  }

  var PRACA_R = 24, PRACA_LAMP = [[13, 13], [-13, 13], [16, -9], [-16, -9]], PRACA_TORRE = [0, -31];
  function pracaAltura(x, z) {   // praça plana; em volta, morros suaves
    var r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (r - 48) / 60)); k = k * k * (3 - 2 * k);
    return k * (7 + 5 * Math.sin(x * .045 + 1) + 4.5 * Math.cos(z * .05 - .6) + 3 * Math.sin((x + z) * .03));
  }

  // cenário fixo. Devolve também por onde não dá para passar e os bancos
  function pracaMundo() {
    var K = PracaMat, A = PracaMalha(), m = K.m, T = K.T, RY = K.RY, S = K.S, hex = K.hex, obst = [], bancos = [], sd = 11;
    function r() { sd = sd * 16807 % 2147483647; return sd / 2147483647; }
    var BR = hex('#f7f9fa'), CZ = hex('#cfd8dd'), PEDRA = hex('#e6e9e8'), MAD = hex('#c98f5a'), TRONCO = hex('#9a6b45');
    // chão: anéis que abrem com a distância
    var RA = [0, 6, 12, 18, 24, 26, 32, 40, 50, 60, 72, 86, 102, 120, 145, 175, 220];
    A.poe(96, RA.length - 1, function (i, j) {
      var a = i / 96 * Math.PI * 2, x = Math.sin(a) * RA[j], z = Math.cos(a) * RA[j], h = pracaAltura(x, z);
      return [[x, h, z], K.nr([pracaAltura(x - 1, z) - pracaAltura(x + 1, z), 2, pracaAltura(x, z - 1) - pracaAltura(x, z + 1)])];
    }, [1, 1, 1], { tipo: 1 });

    // fonte de três níveis
    A.torno([[4.5, 0], [4.55, .55], [4.45, .72], [4.05, .72], [3.95, .6], [3.95, .3], [0, .3]].map(function (p) { return [Math.max(p[0], 1e-3), p[1]]; }), BR, null, 56);
    A.torno([[4.72, 0], [4.72, .16], [4.5, .2]], CZ, null, 56);
    A.torno([[3.98, .5], [.001, .5]], [.45, .82, .95], { tipo: 3 }, 48);
    A.torno([[.75, .3], [.5, .7], [.36, 1.2], [.42, 1.6], [2.1, 1.95], [2.2, 2.06], [2.05, 2.1], [1.9, 2], [.001, 1.95]], BR, null, 40);
    A.torno([[1.95, 2.04], [.001, 2.04]], [.5, .85, .96], { tipo: 3 }, 36);
    A.torno([[.34, 1.95], [.2, 2.4], [.24, 2.75], [1, 2.95], [1.02, 3.02], [.9, 3.04], [.001, 2.98]], BR, null, 32);
    A.bola(.24, .24, .24, [1, 1, 1], { m: T(0, 3.2, 0), tipo: 6 });
    obst.push([0, 0, 5]);

    // torre do relógio (os ponteiros são desenhados à parte, com a hora real)
    var tx = PRACA_TORRE[0], tz = PRACA_TORRE[1], tm = T(tx, 0, tz);
    A.caixa(5.4, 1.2, 5.4, .25, CZ, { m: m(tm, T(0, .6, 0)) });
    A.caixa(4.1, 12, 4.1, .4, BR, { m: m(tm, T(0, 6.5, 0)) });
    A.caixa(4.9, .5, 4.9, .2, CZ, { m: m(tm, T(0, 11.6, 0)) });
    A.caixa(4.7, 4.6, 4.7, .5, BR, { m: m(tm, T(0, 14, 0)) });
    A.caixa(5.3, .55, 5.3, .25, CZ, { m: m(tm, T(0, 16.4, 0)) });
    A.torno([[2.5, 16.6], [2.3, 17.5], [1.6, 18.7], [.7, 19.5], [.12, 19.9], [.1, 21], [.001, 21.1]], [1, 1, 1], { m: tm, tipo: 6 }, 32);
    for (var f = 0; f < 4; f++) {
      var fm = m(tm, RY(f * Math.PI / 2), T(0, 14, 2.36));
      A.aro(1.75, .14, [1, 1, 1], { m: fm, tipo: 6 }, 40, 8);
      A.poe(40, 1, function (i, j) { var a = i / 40 * Math.PI * 2; return [[Math.cos(a) * 1.72 * j, Math.sin(a) * 1.72 * j, .03], [0, 0, 1]]; }, [1, .995, .97], { m: fm, tipo: 4 });
      for (var h = 0; h < 12; h++) A.caixa(h % 3 ? .07 : .13, h % 3 ? .2 : .34, .06, .02, hex('#54626c'), { m: m(fm, K.RZ(h * Math.PI / 6), T(0, 1.42, .07)) }, 1);
      [3, 6.2].forEach(function (y) { A.caixa(.9, 1.7, .16, .07, [.6, .8, .92], { m: m(tm, RY(f * Math.PI / 2), T(0, y, 2.04)), tipo: 5 }); });
    }
    obst.push([tx, tz, 4]);

    // casinhas em volta, viradas para a praça: cada uma com toldo, porta e janelas
    [[-150, '#fbe3c4', '#ef8f6b'], [-122, '#d8ecf7', '#5f9fd0'], [122, '#fbd9de', '#d9728c'], [150, '#e3f1d3', '#79b45a'], [58, '#fff1c9', '#e6b13d'], [-58, '#e6defa', '#8f7bd0']].forEach(function (c, i) {
      var a = c[0] * Math.PI / 180, R = 36, x = Math.sin(a) * R, z = Math.cos(a) * R, B = m(T(x, 0, z), RY(a + Math.PI)), w = 8 + i % 3, al = 5 + (i * 7 % 3) * .8, par = hex(c[1]), tel = hex(c[2]);
      A.caixa(w, al, 7, .5, par, { m: m(B, T(0, al / 2, 0)) });
      A.caixa(w + .3, .7, 7.3, .3, BR, { m: m(B, T(0, .3, 0)) });
      A.poe(16, 1, function (i, j) { var b = i / 16 * Math.PI, X = Math.cos(b) * (w / 2 + .45), Y = Math.sin(b) * 2.1; return [[X, Y + al - .15, (j * 2 - 1) * 3.95], K.nr([Math.cos(b) / w, Math.sin(b) / 4, 0])]; }, tel, { m: B });
      [1, -1].forEach(function (s) { A.poe(16, 1, function (i, j) { var b = i / 16 * Math.PI; return [[Math.cos(b) * (w / 2 + .45) * j, Math.sin(b) * 2.1 * j + al - .15, s * 3.95], [0, 0, s]]; }, tel, { m: B }); });
      A.aro(.62, .12, BR, { m: m(B, T(0, al + .75, 3.98)) }); A.bola(.58, .58, .06, [.6, .8, .92], { m: m(B, T(0, al + .75, 3.96)), tipo: 5 });
      A.caixa(1.7, 2.9, .2, .09, tel, { m: m(B, T(-w * .22, 1.5, 3.5)) }); A.bola(.1, .1, .1, hex('#ffe9a8'), { m: m(B, T(-w * .22 + .55, 1.4, 3.66)) });
      A.caixa(w * .36 + .3, 2, .16, .08, BR, { m: m(B, T(w * .22, 2.05, 3.48)) }); A.caixa(w * .36, 1.7, .2, .06, [.6, .8, .92], { m: m(B, T(w * .22, 2.05, 3.5)), tipo: 5 });
      for (var k = 0; k < 8; k++) A.poe(1, 4, function (i, j) { var X = -w * .46 + (k + i) * w * .92 / 8, b = j / 4 * 1.25; return [[X, 3.75 - (1 - Math.cos(b)) * 1.1, 3.5 + Math.sin(b) * 1.45], K.nr([0, Math.cos(b), Math.sin(b)])]; }, k % 2 ? BR : tel, { m: B });
      A.caixa(w * .4, .5, .5, .12, MAD, { m: m(B, T(w * .22, .95, 3.8)) });
      for (var q = 0; q < 6; q++) A.bola(.17, .17, .17, hex(['#ff8fa8', '#ffd45e', '#ffffff'][q % 3]), { m: m(B, T(w * .22 + (q - 2.5) * w * .062, 1.27, 3.88)), vento: .3 }, 8, 6);
      obst.push([x, z, 7]);
    });

    // bancos: assento, encosto e pés. Dois lugares cada
    [[9.2, 10.4], [-9.2, 10.4], [12.8, 1.8], [-12.8, 1.8], [10.5, -8.5], [-10.5, -8.5], [4.6, 15.6], [-4.6, -14]].forEach(function (b) {
      var a = Math.atan2(-b[0], -b[1]), B = m(T(b[0], 0, b[1]), RY(a));   // de frente para a fonte
      for (var k = 0; k < 3; k++) A.caixa(2.9, .11, .24, .05, MAD, { m: m(B, T(0, .62, -.27 + k * .27)) });
      for (k = 0; k < 2; k++) A.caixa(2.9, .24, .1, .05, MAD, { m: m(B, T(0, 1.02 + k * .31, -.5 - k * .07), K.RX(-.16)) });
      [-1.2, 1.2].forEach(function (x) { A.caixa(.16, .6, .75, .06, BR, { m: m(B, T(x, .3, -.02)) }); A.caixa(.14, 1.05, .12, .05, BR, { m: m(B, T(x, .95, -.56), K.RX(-.16)) }); });
      obst.push([b[0], b[1], 1.25]);
      bancos.push({ x: b[0], z: b[1], dir: a, lug: [null, null] });
    });

    // postes de luz
    PRACA_LAMP.forEach(function (p) {
      var B = T(p[0], 0, p[1]);
      A.torno([[.42, 0], [.4, .2], [.16, .4], [.1, .8], [.085, 4.3], [.2, 4.45], [.24, 4.55], [.001, 4.56]], BR, { m: B }, 14);
      A.bola(.52, .52, .52, [1, .98, .92], { m: m(B, T(0, 5, 0)), tipo: 4 }); A.bola(.3, .1, .3, BR, { m: m(B, T(0, 5.5, 0)) });
      obst.push([p[0], p[1], .55]);
    });

    // árvores de copa redonda: na borda da praça e pelos morros
    function arvore(x, z, s, cor, perto) {
      var y = pracaAltura(x, z), B = m(T(x, y, z), RY(r() * 6), S(s, s, s)), c = hex(cor), n = perto ? 14 : 9, v = perto ? 9 : 6;
      A.torno([[.42, -.2], [.27, .4], [.2, 1.5], [.24, 2.6]], TRONCO, { m: B }, 9);
      [[0, 3.7, 0, 1.75], [1.05, 3.2, .3, 1.15], [-.95, 3.1, .45, 1.2], [.1, 3, -1, 1.15], [.25, 4.75, .1, 1.15]].forEach(function (q, i) {
        var k = .93 + (i === 4 ? .12 : i ? 0 : .05); A.bola(q[3], q[3] * .92, q[3], [c[0] * k, c[1] * k, c[2] * k], { m: m(B, T(q[0], q[1], q[2])), vento: 1 }, n, v);
      });
      if (Math.hypot(x, z) < 27) obst.push([x, z, .8 * s]);
    }
    [[19, 11], [-19, 11], [20.5, -3.5], [-20.5, -3.5], [13.5, -18], [-13.5, -18], [9.5, 20.5], [-9.5, 20.5]].forEach(function (p, i) {   // canteiros redondos com flores
      A.torno([[1.75, 0], [1.75, .42], [1.6, .5], [1.45, .5], [1.4, .36], [.001, .4]], BR, { m: T(p[0], 0, p[1]) }, 28);
      A.torno([[1.42, .4], [.001, .55]], hex('#7cc24f'), { m: T(p[0], 0, p[1]) }, 20);
      for (var k = 0; k < 16; k++) { var a = k / 16 * 6.283, R = 1.05 + (k % 2) * .2; A.bola(.15, .13, .15, hex([['#ff8fb0', '#ffffff'], ['#ffd34e', '#ffffff'], ['#8fb6ff', '#ffffff']][i % 3][k % 2]), { m: T(p[0] + Math.sin(a) * R, .66, p[1] + Math.cos(a) * R), vento: .4 }, 7, 5); }
      arvore(p[0], p[1], .95, i % 4 === 2 ? '#f6b7cc' : '#79c457', true); obst[obst.length - 1][2] = 2;
    });
    for (var n = 0, t = 0; n < 62 && t < 900; t++) {
      var a = r() * 6.283, R = 30 + Math.pow(r(), 1.3) * 78, x = Math.sin(a) * R, z = Math.cos(a) * R;
      if (Math.abs(x) < 5 || Math.abs(z) < 5 || obst.some(function (o) { return Math.hypot(o[0] - x, o[1] - z) < o[2] + 2.6; }) || z > 24 && R < 46) continue;
      arvore(x, z, 1 + r() * .7, ['#79c457', '#68b84e', '#8dd062', '#5fae52'][n % 4], false); n++;
      if (R >= 27) obst.push([x, z, 1.6]);
    }
    // arbustos baixos na borda, entre os caminhos
    for (n = 0; n < 72; n++) { a = n / 72 * 6.283; x = Math.sin(a) * 25.6; z = Math.cos(a) * 25.6; if (Math.abs(x) < 3.8 || Math.abs(z) < 3.8) continue; A.bola(1.2, .72, .8, hex(n % 2 ? '#69b84d' : '#74c455'), { m: m(T(x, .3, z), RY(a)), vento: .25 }, 10, 6); }
    // bandeirinhas e balões na cor do tema, só um toque
    [[3.3, 23.6], [-3.3, 23.6], [3.3, -23.6], [-3.3, -23.6]].forEach(function (p) {
      var B = T(p[0], 0, p[1]);
      A.torno([[.3, 0], [.28, .15], [.08, .3], [.06, 5.2], [.001, 5.25]], BR, { m: B }, 10); A.bola(.13, .13, .13, [1, 1, 1], { m: m(B, T(0, 5.3, 0)), tipo: 6 }, 8, 6);
      A.poe(8, 3, function (i, j) { return [[.08 + i * .2, 5 - j * .33, Math.sin(i * .8) * .1], [0, 0, 1]]; }, [1, 1, 1], { m: B, tipo: 6, vento: 1 });
      obst.push([p[0], p[1], .4]);
    });
    return { malha: A, obst: obst, bancos: bancos };
  }

  function pracaMotor(cv) {
    var gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
    var K = PracaMat;
    var CAB = '#version 300 es\nprecision highp float;\n';
    function prog(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (d) { var s = gl.createShader(d[0]); gl.shaderSource(s, CAB + d[1]); gl.compileShader(s); gl.attachShader(p, s); s.d = d; });
      ['aP', 'aN', 'aC', 'aE'].forEach(function (n, i) { gl.bindAttribLocation(p, i, n); });
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('[praça] ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(function (s) { return gl.getShaderInfoLog(s); }).join('\n'));
      var u = {}; for (var i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
      return { p: p, u: u };
    }
    var VENTO = 'uniform float uT; vec3 balanca(vec3 w, float v) { float f = uT * 1.25 + w.x * .35 + w.z * .28; w.x += sin(f) * .07 * v; w.z += cos(f * .8) * .05 * v; return w; }\n';
    var P = prog('in vec3 aP, aN, aC; in vec2 aE; uniform mat4 uVP, uM, uSM; uniform vec4 uCor; out vec3 vW, vN, vC, vL; out vec4 vS; flat out int vTipo;\n' + VENTO +
      'void main() { vec3 w = balanca((uM * vec4(aP, 1.)).xyz, aE.x); vW = w; vN = mat3(uM) * aN; vC = mix(aC, uCor.rgb, uCor.a); vL = aP; vTipo = int(aE.y + .5); vS = uSM * vec4(w + normalize(vN) * .06, 1.); gl_Position = uVP * vec4(w, 1.); }',
      'in vec3 vW, vN, vC, vL; in vec4 vS; flat in int vTipo; out vec4 o; precision highp sampler2DShadow;\n' +
      'uniform vec3 uOlho, uSol, uLuz, uCeu, uChao, uHor, uTema; uniform float uT, uNoite; uniform sampler2DShadow uSomb; uniform sampler2D uRosto; uniform vec4 uCel; uniform vec3 uLamp[4]; uniform float uPele;\n' +
      'float ha(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\n' +
      'float no(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ha(i), ha(i + vec2(1, 0)), f.x), mix(ha(i + vec2(0, 1)), ha(i + 1.), f.x), f.y); }\n' +
      'float sombra() { vec3 s = vS.xyz * .5 + .5; if (any(lessThan(s, vec3(0))) || any(greaterThan(s, vec3(1)))) return 1.; float a = 0.; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += texture(uSomb, vec3(s.xy + vec2(i, j) * .00065, s.z - .0012)); return a / 9.; }\n' +
      // pedras da praça: anéis de placas, com faixas claras e uma na cor do tema; fora dela, grama e caminhos
      'vec3 chao(vec2 p, float px) { float r = length(p); vec3 g = mix(vec3(.53, .79, .35), vec3(.61, .85, .41), smoothstep(.35, .65, no(p * .16))); g *= .95 + .1 * no(p * 2.2) * smoothstep(.5, .05, px) + .025;\n' +
      ' float cam = min(abs(p.x), abs(p.y)), k = smoothstep(-px, px, 24. - r); float c = r > 23. && r < 46. ? smoothstep(-px, px, 2.6 - cam) : 0.; vec3 pd;\n' +
      ' { float R = 1.5, id = floor(r / R), n = max(1., floor(6.2832 * (id + .5) * R / 2.1)), a = (atan(p.y, p.x) / 6.2832 + .5) * n + mod(id, 2.) * .5, ja = min(fract(a), 1. - fract(a)) / n * 6.2832 * r, jr = min(fract(r / R), 1. - fract(r / R)) * R;\n' +
      '   pd = vec3(.87, .86, .83) * (.965 + .06 * ha(vec2(id, mod(floor(a), n)))); if (id == 4. || id == 15.) pd = mix(uTema, vec3(1.), .5); if (id == 5. || id == 9.) pd = vec3(.93, .94, .94);\n' +
      '   float j = smoothstep(.035 + px, .035 - px * .2, min(ja, jr)); pd *= 1. - .17 * j * smoothstep(.5, .06, px); }\n' +
      ' vec2 q = p / 1.3, f = min(fract(q), 1. - fract(q)) * 1.3; vec3 cm = vec3(.87, .86, .83) * (.965 + .06 * ha(floor(q))) * (1. - .15 * smoothstep(.035 + px, .035, min(f.x, f.y)) * smoothstep(.5, .06, px));\n' +
      ' vec3 s = mix(g, cm, c); s = mix(s, pd, k); return s; }\n' +
      'void main() { vec3 n = normalize(vN), v = normalize(uOlho - vW), b = vC; float d = length(uOlho - vW), br = .12;\n' +
      // o que fica colado na câmera (copa, poste) some aos poucos, em pontilhado
      ' if (vTipo != 1 && d < 8.5 && uPele < .5 && fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) > (d - 5.) / 3.5) discard;\n' +
      ' if (vTipo == 1) { b = chao(vW.xz, max(length(fwidth(vW.xz)), .002)); br = 0.; } else if (vTipo == 6) b = uTema;\n' +
      ' if (uCel.w > 0. && vL.z > 0.) { vec2 uv = vL.xy / 1.24 + .5; uv = clamp(uv, .01, .99); vec4 t = texture(uRosto, uCel.xy + vec2(uv.x, 1. - uv.y) * uCel.zw); float f = smoothstep(.06, .2, vL.z); b = b * (1. - t.a * f) + t.rgb * f; }\n' +
      ' float so = sombra(), nl = dot(n, uSol), df = mix(max(nl * .8 + .2, 0.), max(nl * .6 + .4, 0.), uPele) * mix(so, 1., uPele * .25);\n' +
      ' if (vTipo == 3) { vec2 q = vW.xz; float a = sin(q.x * 3.1 + uT * 2.1) + sin(q.y * 3.7 - uT * 1.7) + sin((q.x + q.y) * 2.3 + uT * 1.3) + sin(length(q) * 6. - uT * 4.); n = normalize(vec3(a * .06, 1., cos(a) * .06)); b = mix(b, uHor, .25 + .1 * a * .25); br = .9; }\n' +
      ' vec3 l = mix(uChao, uCeu, n.y * .5 + .5) + uLuz * df;\n' +
      ' if (uNoite > .01) for (int i = 0; i < 4; i++) { vec3 e = uLamp[i] - vW; float q = dot(e, e); l += vec3(1., .78, .48) * uNoite * .72 * (max(dot(n, e / sqrt(q)), 0.) * .8 + .2) / (1. + q * .035); }\n' +
      ' vec3 c = b * l; float h = pow(max(dot(n, normalize(uSol + v)), 0.), 60.); c += uLuz * h * br * so; c += uCeu * pow(1. - max(dot(n, v), 0.), 3.) * .12 * (vTipo == 1 ? 0. : 1.);\n' +
      ' if (vTipo == 4) c = mix(c, vec3(1., .94, .78) * vC, uNoite); if (vTipo == 5) c = mix(c, vec3(1., .82, .5), uNoite * .92);\n' +
      ' c = mix(c, uHor, smoothstep(70., 215., d) * .85); o = vec4(c, 1.); }');
    var PS = prog('in vec3 aP; in vec2 aE; uniform mat4 uVP, uM;\n' + VENTO + 'void main() { gl_Position = uVP * vec4(balanca((uM * vec4(aP, 1.)).xyz, aE.x), 1.); }', 'void main() {}');
    var PC = prog('out vec2 q; void main() { q = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1.; gl_Position = vec4(q, .99999, 1.); }',
      'in vec2 q; out vec4 o; uniform vec3 uF, uD, uU, uSol, uTopo, uHor; uniform float uT, uNoite;\n' +
      'float ha(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat no(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ha(i), ha(i + vec2(1, 0)), f.x), mix(ha(i + vec2(0, 1)), ha(i + 1.), f.x), f.y); }\n' +
      'void main() { vec3 d = normalize(uF + uD * q.x + uU * q.y); float y = max(d.y, 0.); vec3 c = mix(uHor, uTopo, pow(smoothstep(0., .62, y), .7)); float s = max(dot(d, uSol), 0.);\n' +
      ' c += mix(vec3(1., .95, .8), vec3(.75, .85, 1.), uNoite) * (smoothstep(.9991, .9995, s) * .9 + pow(s, 90.) * .22 * (1. - uNoite * .6));\n' +
      ' vec2 p = d.xz / (y + .22) * 1.7 + vec2(uT * .006, 0.); float n = no(p) * .55 + no(p * 2.1 + 7.) * .28 + no(p * 4.3 + 3.) * .17; float k = smoothstep(.55, .72, n) * smoothstep(.02, .16, y);\n' +
      ' c = mix(c, mix(vec3(1.), vec3(.2, .27, .42), uNoite), k * mix(.88, .5, uNoite));\n' +
      ' if (uNoite > .5) { vec2 g = vec2(atan(d.x, d.z) * 60., d.y * 90.), i = floor(g); float h = ha(i); vec2 f = fract(g) - .5 - (vec2(ha(i + 3.), ha(i + 9.)) - .5) * .6; if (h > .95) c += vec3(.9, .95, 1.) * smoothstep(.09, .0, length(f)) * (.55 + .45 * sin(uT * 1.5 + h * 900.)) * (1. - k) * smoothstep(.05, .2, y); }\n' +
      ' o = vec4(c, 1.); }');
    // água da fonte: cada ponto percorre uma parábola própria; aS = [ângulo, nível, atraso, sorte]
    var PG = prog('in vec4 aP; uniform mat4 uVP; uniform float uT, uH; out float vA; void main() { float t = fract(uT * mix(.75, .95, aP.y) + aP.z), a = aP.x; float r0 = mix(.95, 2.1, aP.y), v = mix(.75, 1.35, aP.y), y0 = mix(3.02, 2.05, aP.y), y1 = mix(2.05, .5, aP.y); float r = r0 + v * t * (.85 + .2 * aP.w), y = y0 + .35 * t - (y0 + .35 - y1) * t * t; if (aP.y > 1.5) { r = .1 + .75 * t * aP.w; y = 3.2 + 6.5 * t * (1. - t) * .75; y = max(y, 3.); } gl_Position = uVP * vec4(sin(a) * r, y, cos(a) * r, 1.); gl_PointSize = clamp(uH * .17 / gl_Position.w, 2., 18.); vA = smoothstep(0., .1, t) * (1. - t * .5); }',
      'in float vA; out vec4 o; uniform vec3 uHor; void main() { float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .1, d) * vA * .8; o = vec4(mix(vec3(1.), uHor, .15) * a, a); }');
    // quadros voltados para a câmera: balões de conversa, marcador e halo dos postes
    var PQ = prog('uniform mat4 uVP; uniform vec3 uC, uDi, uSu; uniform vec4 uCel; out vec2 q; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); q = uCel.xy + vec2(p.x, 1. - p.y) * uCel.zw; gl_Position = uVP * vec4(uC + uDi * (p.x - .5) + uSu * p.y, 1.); }',
      'in vec2 q; out vec4 o; uniform sampler2D uTx; uniform float uA; uniform int uHalo; void main() { if (uHalo == 1) { float d = length(q - .5) * 2.; float a = pow(max(1. - d, 0.), 2.6) * uA; o = vec4(vec3(1., .8, .45) * a, 0.); } else o = texture(uTx, q) * uA; }');

    function malha(A) {
      var v = gl.createVertexArray(), i32 = A.V.length / 11 > 65535; gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A.V), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i32 ? new Uint32Array(A.I) : new Uint16Array(A.I), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 44, a[2]); });
      gl.bindVertexArray(null); return { v: v, n: A.I.length, t: i32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
    }
    function textura(c, velha) {
      var t = velha || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
    }
    // mapa de sombra
    var LS = 2048, sTx = gl.createTexture(), sFb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, sTx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, LS, LS);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, sFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sTx, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    var gotas = gl.createVertexArray(), nG = 420; (function () {
      var a = []; for (var i = 0; i < nG; i++) { var n = i < 60 ? 2 : i < 170 ? 0 : 1, k = n === 1 ? 14 : 8; a.push((n === 2 ? Math.random() : Math.floor(Math.random() * k) / k + (Math.random() - .5) * .012) * 6.2832, n, Math.random(), Math.random()); }
      gl.bindVertexArray(gotas); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    })();
    var vazio = gl.createVertexArray();

    var mundo = pracaMundo(), mMundo = malha(mundo.malha), ponteiro = (function () { var A = PracaMalha(); A.caixa(1, 1, .06, .02, [1, 1, 1], { m: K.T(0, .42, 0) }, 1); return malha(A); })();
    var IDENT = K.T(0, 0, 0), cam = { VP: null, olho: [0, 0, 0], f: [0, 0, -1], d: [1, 0, 0], u: [0, 1, 0] };
    // câmera por ângulo em volta do alvo. 'desvio' desloca o centro da imagem para a parte livre de cards (-1 a 1)
    function camera(c, asp, desvio) {
      var o = [c.alvo[0] + Math.sin(c.ang) * c.dist, Math.max(c.alt, .6), c.alvo[2] + Math.cos(c.ang) * c.dist], f = K.nr([c.alvo[0] - o[0], c.alvo[1] - o[1], c.alvo[2] - o[2]]), d = K.nr(K.cx(f, [0, 1, 0])), u = K.cx(d, f), h = Math.tan(c.fov * Math.PI / 360), n = .3, l = 420;
      var V = new Float32Array([d[0], u[0], -f[0], 0, d[1], u[1], -f[1], 0, d[2], u[2], -f[2], 0, -(d[0] * o[0] + d[1] * o[1] + d[2] * o[2]), -(u[0] * o[0] + u[1] * o[1] + u[2] * o[2]), f[0] * o[0] + f[1] * o[1] + f[2] * o[2], 1]);
      var P = new Float32Array([1 / h / asp, 0, 0, 0, 0, 1 / h, 0, 0, -desvio, 0, -(l + n) / (l - n), -1, 0, 0, -2 * l * n / (l - n), 0]);
      cam = { VP: K.m(P, V), olho: o, f: f, d: d, u: u, h: h, asp: asp, desvio: desvio };
    }
    function tela(p) { var M = cam.VP, w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [(M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w, (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w, w]; }
    function mistura(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }

    var SEMCEL = [0, 0, 0, 0], SEMCOR = [0, 0, 0, 0], passe = null;
    // usada pelos moradores nos dois passes (sombra e cor)
    function peca(ml, M, cor, op) {
      gl.uniformMatrix4fv(passe.u.uM, false, M);
      if (passe === P) { gl.uniform4f(P.u.uCor, cor ? cor[0] : 0, cor ? cor[1] : 0, cor ? cor[2] : 0, cor ? 1 : 0); gl.uniform4fv(P.u.uCel, op && op.cel || SEMCEL); if (op && op.tx) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, op.tx); } }
      gl.bindVertexArray(ml.v); gl.drawElements(gl.TRIANGLES, ml.n, ml.t, 0);
    }
    function fixo() {
      peca(mMundo, IDENT); var d = new Date(), mi = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + mi / 60, esc = [.27, .33, .38];
      for (var f = 0; f < 4; f++) {
        var B = K.m(K.T(PRACA_TORRE[0], 14, PRACA_TORRE[1]), K.RY(f * Math.PI / 2), K.T(0, 0, 2.48));
        peca(ponteiro, K.m(B, K.RZ(-h * Math.PI / 6), K.S(.15, 1, 1)), esc); peca(ponteiro, K.m(B, K.T(0, 0, .06), K.RZ(-mi * Math.PI / 30), K.S(.1, 1.45, 1)), esc);
      }
    }
    // luz: s = { sol, noite (0/1), quente (0 a 1) }
    function quadro(t, s, tema, gente, quads) {
      var N = s.noite, q = s.quente, W = cv.width, H = cv.height;
      var hor = N ? [.2, .3, .47] : mistura([.86, .95, .99], [1, .9, .8], q), topo = N ? [.035, .07, .19] : mistura([.33, .68, .93], [.42, .62, .88], q);
      var luz = N ? [.17, .22, .35] : mistura([.62, .59, .52], [.7, .5, .34], q), ceu = N ? [.27, .34, .52] : mistura([.55, .6, .65], [.55, .53, .59], q), chao = N ? [.13, .16, .25] : [.45, .46, .43];
      // sombra: caixa em volta da praça, vista da direção da luz
      var L = s.sol, f = [-L[0], -L[1], -L[2]], d = K.nr(K.cx(f, [0, 1, 0])), u = K.cx(d, f), r = 38, z = 60;
      var SM = new Float32Array([d[0] / r, u[0] / r, f[0] / z, 0, d[1] / r, u[1] / r, f[1] / z, 0, d[2] / r, u[2] / r, f[2] / z, 0, 0, 0, 0, 1]);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sFb); gl.viewport(0, 0, LS, LS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      passe = PS; gl.useProgram(PS.p); gl.uniformMatrix4fv(PS.u.uVP, false, SM); gl.uniform1f(PS.u.uT, t); fixo(); gente(peca, true); gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
      passe = P; gl.useProgram(P.p); var U = P.u;
      gl.uniformMatrix4fv(U.uVP, false, cam.VP); gl.uniformMatrix4fv(U.uSM, false, SM); gl.uniform3fv(U.uOlho, cam.olho); gl.uniform3fv(U.uSol, L); gl.uniform3fv(U.uLuz, luz); gl.uniform3fv(U.uCeu, ceu); gl.uniform3fv(U.uChao, chao); gl.uniform3fv(U.uHor, hor); gl.uniform3fv(U.uTema, tema);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uNoite, N); gl.uniform1i(U.uSomb, 0); gl.uniform1i(U.uRosto, 1); gl.uniform1f(U.uPele, 0);
      gl.uniform3fv(U.uLamp, [].concat.apply([], PRACA_LAMP.map(function (p) { return [p[0], 5, p[1]]; })));
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, branco); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sTx);
      fixo(); gl.uniform1f(U.uPele, 1); gente(peca, false);

      gl.useProgram(PC.p); gl.depthFunc(gl.LEQUAL); gl.bindVertexArray(vazio);
      var c = cam, k = c.h; gl.uniform3f(PC.u.uF, c.f[0] - c.d[0] * k * c.asp * c.desvio, c.f[1] - c.d[1] * k * c.asp * c.desvio, c.f[2] - c.d[2] * k * c.asp * c.desvio); gl.uniform3fv(PC.u.uD, c.d.map(function (v) { return v * k * c.asp; })); gl.uniform3fv(PC.u.uU, c.u.map(function (v) { return v * k; }));
      gl.uniform3fv(PC.u.uSol, L); gl.uniform3fv(PC.u.uTopo, topo); gl.uniform3fv(PC.u.uHor, hor); gl.uniform1f(PC.u.uT, t); gl.uniform1f(PC.u.uNoite, N); gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.useProgram(PG.p); gl.uniformMatrix4fv(PG.u.uVP, false, cam.VP); gl.uniform1f(PG.u.uT, t); gl.uniform1f(PG.u.uH, H); gl.uniform3fv(PG.u.uHor, hor); gl.bindVertexArray(gotas); gl.drawArrays(gl.POINTS, 0, nG);
      gl.useProgram(PQ.p); gl.bindVertexArray(vazio); gl.uniformMatrix4fv(PQ.u.uVP, false, cam.VP); gl.uniform1i(PQ.u.uTx, 1); gl.activeTexture(gl.TEXTURE1);
      function quad(p, w, h, cel, tx, a, halo) { gl.uniform3fv(PQ.u.uC, p); gl.uniform3f(PQ.u.uDi, cam.d[0] * w, cam.d[1] * w, cam.d[2] * w); gl.uniform3f(PQ.u.uSu, cam.u[0] * h, cam.u[1] * h, cam.u[2] * h); gl.uniform4fv(PQ.u.uCel, cel); gl.uniform1f(PQ.u.uA, a); gl.uniform1i(PQ.u.uHalo, halo ? 1 : 0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (N) PRACA_LAMP.forEach(function (p) { quad([p[0] - cam.u[0] * 2.6, 5 - cam.u[1] * 2.6, p[1] - cam.u[2] * 2.6], 5.2, 5.2, [0, 0, 1, 1], branco, .55, true); });
      quads(quad); gl.depthMask(true); gl.bindVertexArray(null);
    }
    var br = document.createElement('canvas'); br.width = br.height = 2; var branco = textura(br);
    return { gl: gl, malha: malha, textura: textura, camera: camera, tela: tela, quadro: quadro, obst: mundo.obst, bancos: mundo.bancos, cam: function () { return cam; } };
  }
