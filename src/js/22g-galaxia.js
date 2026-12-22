  // Céu da noite do Aero 3D: uma galáxia espiral inclinada, girando bem devagar, a faixa de uma via láctea cruzando o céu
  // e estrelas que cintilam. Tudo desenhado aqui (nenhuma imagem baixada) e só quando anoitece pela primeira vez.
  // Devolve as camadas na ordem do desenho: { l: malha, tx: textura, m(t): posição ou null, k(t): força }
  function galaxiaAero(A) {
    var RAD = Math.PI / 180, r = A.rnd(77);
    function rumo(az, el) { return [Math.cos(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.sin(az * RAD) * Math.cos(el * RAD)]; }
    function sua(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    // ruído suave em 3D: na direção do céu, para a faixa não ter emenda
    var T = new Float32Array(4096); for (var i = 0; i < 4096; i++) T[i] = r();
    function no(x, y, z) { return T[(x * 73 + y * 1181 + z * 2377) & 4095]; }
    function ruido(x, y, z) {
      var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = x - X, g = y - Y, h = z - Z; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = h * h * (3 - 2 * h);
      var a = no(X, Y, Z), b = no(X, Y + 1, Z), c = no(X, Y, Z + 1), d = no(X, Y + 1, Z + 1);
      a += (no(X + 1, Y, Z) - a) * f; b += (no(X + 1, Y + 1, Z) - b) * f; c += (no(X + 1, Y, Z + 1) - c) * f; d += (no(X + 1, Y + 1, Z + 1) - d) * f;
      a += (b - a) * g; c += (d - c) * g; return a + (c - a) * h;
    }
    function nuvens(x, y, z) { return ruido(x, y, z) * .5 + ruido(x * 2.1 + 7, y * 2.1, z * 2.1) * .27 + ruido(x * 4.3, y * 4.3 + 5, z * 4.3) * .15 + ruido(x * 8.9, y * 8.9, z * 8.9 + 3) * .08; }
    function pinta(w, h, cor) {   // cor(x, y) em 0..1; o grão de meio tom evita degraus nas passagens escuras
      return function (cx) { var im = cx.createImageData(w, h), d = im.data; for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i += 4) { var c = cor(x, y), g = r(); for (var k = 0; k < 3; k++) d[i + k] = c[k] * 255 + g; d[i + 3] = 255; } cx.putImageData(im, 0, 0); };
    }

    // ---- via láctea: faixa em volta de um grande círculo, mais alta perto da galáxia e baixa atrás do biodomo ----
    var EL0 = -4, EL1 = 80, polo = rumo(125, 56), NADA = [0, 0, 0], FW = 1024, FH = 256;
    var txFaixa = A.texCanvas(FW, FH, pinta(FW, FH, function (x, y) {
      var el = EL1 - (y + .5) / FH * (EL1 - EL0), d = rumo(x / FW * 360, el), s = d[0] * polo[0] + d[1] * polo[1] + d[2] * polo[2]; if (Math.abs(s) > .5) return NADA;
      var n = nuvens(d[0] * 3.2 + 9, d[1] * 3.2 + 9, d[2] * 3.2 + 9), m = nuvens(d[0] * 6 + 30, d[1] * 6 + 20, d[2] * 6 + 10), sd = s + (n - .5) * .22;
      var larga = Math.exp(-sd * sd / .03) * (1 - sua(.38, .5, Math.abs(s))), fina = Math.exp(-sd * sd / .005), poeira = 1 - .75 * sua(.46, .62, m) * Math.exp(-sd * sd / .008);
      var f = sua(-2, 16, el) * poeira, a = larga * (.12 + .3 * n) * f, b = fina * (.1 + .32 * m) * f, rosa = sua(.52, .72, n) * larga * f * .2;
      return [a * .42 + b * .95 + rosa, a * .55 + b * .85 + rosa * .3, a * 1.05 + b * .95 + rosa * .8];
    }), 'x');
    var ab = [], N = 48, M = 8;
    for (var u = 0; u < N; u++) for (var v = 0; v < M; v++) [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (q) {
      var p = rumo((u + q[0]) / N * 360, EL0 + (v + q[1]) / M * (EL1 - EL0)); A.push(ab, [p[0] * 3900, p[1] * 3900, p[2] * 3900], [(u + q[0]) / N, (v + q[1]) / M], [1, 1, 1]);
    });

    // ---- a galáxia: núcleo quente, dois braços em espiral azulados com poeira escura e berçários de estrelas rosados ----
    var G = 512;
    function braco(R, th) { return Math.cos(2 * (th - Math.log(R + .02) * 2.7)); }   // 1 no meio do braço, -1 entre eles
    var disco = pinta(G, G, function (x, y) {
      var X = (x + .5) / G * 2 - 1, Y = (y + .5) / G * 2 - 1, R = Math.hypot(X, Y); if (R >= 1) return NADA;
      var th = Math.atan2(Y, X), n = nuvens(X * 5 + 20, Y * 5 + 20, 3), m = nuvens(X * 13 + 40, Y * 13 + 40, 8);
      var b = braco(R, th + (n - .5) * .9), fim = 1 - sua(.55, .98, R + (n - .5) * .25), arm = Math.pow(sua(-.35, 1, b), 1.6), po = 1 - .7 * sua(.42, .62, m) * sua(.1, .3, R) * sua(-.6, .5, b);
      var disc = Math.exp(-R * 2.8) * .27 * po, bra = arm * Math.exp(-R * 1.5) * (.35 + 1.15 * m) * sua(.06, .24, R) * fim * po * 1.25, nuc = Math.exp(-R * R / .0035) * .8 + Math.exp(-R * 11) * .5;
      var ber = arm * sua(.58, .7, m) * sua(.15, .3, R) * fim * .75, k = Math.min(1, R * 2.2);
      return [nuc + disc * (1 - k * .4) + bra * (.8 - k * .32) + ber, nuc * .82 + disc * (.8 - k * .15) + bra * .72 + ber * .35, nuc * .56 + disc * (.62 + k * .5) + bra * 1.2 + ber * .7].map(function (c) { return Math.min(1, c * fim + nuc * (1 - fim)); });
    });
    var txDisco = A.texCanvas(1024, 1024, function (cx, w) {
      var c = document.createElement('canvas'); c.width = c.height = G; disco(c.getContext('2d')); cx.imageSmoothingQuality = 'high'; cx.drawImage(c, 0, 0, w, w);
      cx.globalCompositeOperation = 'lighter';                      // estrelas do disco, nítidas, acompanhando os braços
      for (var i = 0; i < 5200; i++) {
        var R = Math.pow(r(), .75) * .94, th = r() * 6.2832, sorte = r(), br = r(), cor = r(), tam = br > .97 ? 2.4 : 1.2; if (sorte > .12 + .88 * Math.pow(sua(-.3, 1, braco(R, th)), 1.5)) continue;
        cx.fillStyle = 'rgba(' + (cor > .82 ? '255,190,200' : cor > .6 ? '255,240,215' : '190,215,255') + ',' + ((.2 + br * .7) * (1 - sua(.6, .95, R))).toFixed(2) + ')'; cx.fillRect((R * Math.cos(th) + 1) / 2 * w, (R * Math.sin(th) + 1) / 2 * w, tam, tam);
      }
    }, false);
    // disco inclinado de verdade no espaço (o lado de cá fica maior), centrado entre as vistas de Hoje, Calendário e Espelho
    var D = rumo(-109, 18.5), DIST = 3000, TAM = 1650, dir = [-Math.sin(-109 * RAD), 0, Math.cos(-109 * RAD)], cima = [dir[1] * D[2] - dir[2] * D[1], dir[2] * D[0] - dir[0] * D[2], dir[0] * D[1] - dir[1] * D[0]];
    if (cima[1] < 0) cima = cima.map(function (c) { return -c; });
    var rola = 30 * RAD, inc = 60 * RAD, e1 = [0, 1, 2].map(function (k) { return dir[k] * Math.cos(rola) + cima[k] * Math.sin(rola); }), e2 = [0, 1, 2].map(function (k) { return (cima[k] * Math.cos(rola) - dir[k] * Math.sin(rola)) * Math.cos(inc) + D[k] * Math.sin(inc); });
    var ag = []; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(ag, [q[0], q[1], 0], [(q[0] + 1) / 2, (q[1] + 1) / 2], [1, 1, 1]); });
    function giro(t) {
      var a = t * .006, c = Math.cos(a) * TAM, s = Math.sin(a) * TAM;
      return new Float32Array([e1[0] * c + e2[0] * s, e1[1] * c + e2[1] * s, e1[2] * c + e2[2] * s, 0, e2[0] * c - e1[0] * s, e2[1] * c - e1[1] * s, e2[2] * c - e1[2] * s, 0, 0, 0, 0, 0, D[0] * DIST, D[1] * DIST, D[2] * DIST, 1]);
    }

    // ---- estrelas: duas turmas que cintilam alternadas, mais juntas ao longo da faixa ----
    var txPonto = A.texCanvas(32, 32, function (x) { var g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.75)'); g.addColorStop(.55, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }, false);
    var turmas = [[], []], CORES_E = [[1, 1, 1], [.75, .87, 1], [1, .92, .78], [.82, .8, 1]];
    for (var e = 0, tent = 0; e < 1500 && tent < 9000; tent++) {
      var d = rumo(r() * 360, Math.asin(r() * .97) / RAD), s = d[0] * polo[0] + d[1] * polo[1] + d[2] * polo[2], sorte = r(), br = Math.pow(r(), 5); if (sorte > .3 + .7 * Math.exp(-s * s / .03)) continue;
      var lx = Math.hypot(d[0], d[2]), a = [-d[2] / lx, 0, d[0] / lx], b = [-d[1] * a[2], d[2] * a[0] * -1 + d[0] * a[2], d[1] * a[0]], z = 4.5 + br * 11, f = (.35 + r() * .35 + br * .5) * sua(0, .16, d[1]), co = CORES_E[Math.floor(r() * 4)].map(function (q) { return q * f; });
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(turmas[e % 2], [0, 1, 2].map(function (k) { return d[k] * 3800 + (a[k] * q[0] + b[k] * q[1]) * z; }), [(q[0] + 1) / 2, (q[1] + 1) / 2], co); }); e++;
    }
    function camada(arr, tx, k, m, cor) { return { l: A.malha(new Float32Array(arr), null, { ceu: 1, a: 'add', ue: 1, cor: cor }), tx: tx, k: k, m: m }; }
    return [camada(ab, txFaixa, function () { return 1; }, null, { alvo: 1, f: .8, fixo: 1 }), camada(turmas[0], txPonto, function (t) { return .82 + .18 * Math.sin(t * 1.3); }), camada(turmas[1], txPonto, function (t) { return .82 - .18 * Math.sin(t * 1.7); }), camada(ag, txDisco, function () { return 1; }, giro, { f: .85, fixo: 1 })];
  }
