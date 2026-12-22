  // ===== RESORT AUTORAL: cenário 3D gerado por código para o tema Praia (usado por 22c-praia-gl.js) =====
  // Nada vem de fora: ilhas, lagoa, hotel, cabana, píer, pedras e texturas são feitos aqui, no estilo dos jogos 3D
  // do fim dos anos 90 (poucos polígonos, sombreado chapado, texturas pequenas pintadas em canvas).
  // Mapa (unidades do cenário; uma palmeira tem ~60): a câmera fica numa ilhota em (0, 0); a praia principal corre
  // de x -260 a 640 a partir de z -170; o hotel fica atrás dela, em leque; morros ao fundo e ilhas no horizonte.
  function gerarResort(A) {
    var r = A.rnd(42);

    // ---------- texturas ----------
    function ruido(x, w, h, n, cor, a0, a1, tam) {
      for (var i = 0; i < n; i++) { x.fillStyle = 'rgba(' + cor + ',' + (a0 + r() * (a1 - a0)).toFixed(3) + ')'; var s = 1 + r() * (tam || 2); x.fillRect(r() * w, r() * h, s, s); }
    }
    var TX_AREIA = A.texCanvas(64, 64, function (x, w, h) {
      x.fillStyle = '#efe2c4'; x.fillRect(0, 0, w, h);
      ruido(x, w, h, 700, '150,120,80', .05, .18); ruido(x, w, h, 300, '255,255,245', .2, .5);
    }, true);
    var TX_AGUA = A.texCanvas(64, 64, function (x, w, h) {   // reflexos de luz em rede, claros: a cor vem do vértice
      x.fillStyle = '#d8eef2'; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 1.6;
      for (var i = 0; i < 26; i++) {
        var cx = r() * w, cy = r() * h, rr = 5 + r() * 9; x.beginPath();
        for (var k = 0; k <= 6; k++) { var a = k / 6 * Math.PI * 2 + r() * .4, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * .7; if (k) x.lineTo(px, py); else x.moveTo(px, py); }
        x.stroke();
        for (var ox = -w; ox <= w; ox += w) for (var oy = -h; oy <= h; oy += h) if (ox || oy) { x.save(); x.translate(ox, oy); x.stroke(); x.restore(); }
      }
    }, true);
    var TX_REBOCO = A.texCanvas(32, 32, function (x, w, h) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); ruido(x, w, h, 220, '120,110,100', .04, .12); }, true);
    // fachada: quatro vãos por textura (16 x 14 unidades cada): parede, porta-janela de vidro verde-água e sacada com
    // faixa coral. A versão da noite tem parede no tom do luar e janelas acesas ao acaso (é desenhada com luz própria)
    function vao(x, ox, noite, aceso) {
      x.fillStyle = noite ? '#4a5585' : '#f6eedf'; x.fillRect(ox, 0, 64, 64); ruido(x, 64, 64, 0, '0,0,0', 0, 0);
      var g = x.createLinearGradient(0, 10, 0, 44);
      if (noite && aceso) { g.addColorStop(0, '#fff2b8'); g.addColorStop(.6, '#ffc861'); g.addColorStop(1, '#e8963a'); }
      else if (noite) { g.addColorStop(0, '#1d2a55'); g.addColorStop(1, '#0d1533'); }
      else { g.addColorStop(0, '#5fb7c4'); g.addColorStop(.5, '#2b7f95'); g.addColorStop(1, '#174f63'); }
      x.fillStyle = g; x.fillRect(ox + 10, 10, 44, 34);
      if (!noite) { x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(ox + 14, 12); x.lineTo(ox + 30, 12); x.lineTo(ox + 18, 42); x.lineTo(ox + 14, 42); x.fill(); }
      if (noite && aceso) { x.fillStyle = 'rgba(120,70,30,.5)'; x.fillRect(ox + 10, 10, 9, 34); x.fillRect(ox + 45, 10, 9, 34); }   // cortinas
      x.fillStyle = noite ? '#5a6593' : '#e9e2d4'; x.fillRect(ox + 31, 10, 2, 34);
      x.fillStyle = noite ? '#8a94bf' : '#ffffff'; x.fillRect(ox + 4, 38, 56, 3); for (var i = 6; i < 60; i += 5) x.fillRect(ox + i, 41, 1.5, 12);
      x.fillRect(ox + 4, 52, 56, 3); x.fillStyle = noite ? '#8a4a5a' : '#ef8a6a'; x.fillRect(ox, 55, 64, 5);
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(ox, 60, 64, 4);
    }
    var TX_FACHADA = A.texCanvas(256, 64, function (x, w, h) { for (var k = 0; k < 4; k++) vao(x, k * 64, false); ruido(x, w, h, 500, '120,100,80', .03, .1); }, true);
    var TX_FACHADA_NOITE = A.texCanvas(256, 64, function (x, w, h) { for (var k = 0; k < 4; k++) vao(x, k * 64, true, r() < .62); }, true);
    function terreo(x, noite) {             // térreo: arcos com vidro e toldo listrado; à noite, o saguão aceso
      x.fillStyle = noite ? '#4a5585' : '#f6eedf'; x.fillRect(0, 0, 64, 64);
      if (noite) { var g = x.createLinearGradient(0, 20, 0, 64); g.addColorStop(0, '#fff0b0'); g.addColorStop(1, '#f0a850'); x.fillStyle = g; } else x.fillStyle = '#1f5f73';
      x.beginPath(); x.moveTo(12, 64); x.lineTo(12, 30); x.arc(32, 30, 20, Math.PI, 0); x.lineTo(52, 64); x.fill();
      x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(16, 26, 6, 38);
      for (var i = 0; i < 8; i++) { x.fillStyle = i % 2 ? (noite ? '#8a94bf' : '#ffffff') : (noite ? '#2a5560' : '#2a9d8f'); x.fillRect(i * 8, 0, 8, 9); }
      x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, 9, 64, 2);
    }
    var TX_TERREO = A.texCanvas(64, 64, function (x) { terreo(x, false); }, true);
    var TX_TERREO_NOITE = A.texCanvas(64, 64, function (x) { terreo(x, true); }, true);
    var TX_TELHA = A.texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#c8643c'; x.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 6) { x.fillStyle = 'rgba(90,30,10,.45)'; x.fillRect(0, y + 4, w, 2); for (var k = (y / 6 % 2) * 4; k < w; k += 8) x.fillRect(k, y, 1.5, 6); }
    }, true);
    var TX_MADEIRA = A.texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#9c6b43'; x.fillRect(0, 0, w, h); ruido(x, w, h, 200, '60,35,15', .1, .3, 3);
      for (var y = 0; y < h; y += 8) { x.fillStyle = 'rgba(50,28,10,.6)'; x.fillRect(0, y, w, 1.5); }
    }, true);
    var TX_PALHA = A.texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#b8954e'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 160; i++) { var v = 120 + r() * 80 | 0; x.strokeStyle = 'rgba(' + v + ',' + (v - 25) + ',' + (v - 80) + ',.8)'; x.lineWidth = 1; var px = r() * w, py = r() * h; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - .5) * 3, py + 6 + r() * 6); x.stroke(); }
      for (var y = 0; y < h; y += 11) { x.fillStyle = 'rgba(70,50,20,.5)'; x.fillRect(0, y, w, 2); }
    }, true);
    var TX_PEDRA = A.texCanvas(32, 32, function (x, w, h) { x.fillStyle = '#8d8a82'; x.fillRect(0, 0, w, h); ruido(x, w, h, 260, '40,38,35', .1, .35, 3); ruido(x, w, h, 120, '220,215,200', .1, .3); }, true);

    // ---------- forma das ilhas (distância com sinal: < 0 é terra) ----------
    function sdCirculo(x, z, cx, cz, rr) { return Math.hypot(x - cx, z - cz) - rr; }
    function sdCaixa(x, z, x0, x1, z0, z1, raio) {    // retângulo de cantos arredondados
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 - raio, hz = (z1 - z0) / 2 - raio;
      var qx = Math.abs(x - cx) - hx, qz = Math.abs(z - cz) - hz;
      return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - raio;
    }
    function smin(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }
    // a orla da praia ondula um pouco para não parecer régua
    function orla(x) { return Math.sin(x * .011) * 18 + Math.sin(x * .027 + 1) * 7; }
    function sdTerra(x, z) {
      var d = sdCirculo(x, z, -18, -26, 46 + Math.sin(Math.atan2(z + 26, x + 18) * 3) * 5);   // ilhota
      var praia = sdCaixa(x, z + orla(x) * (z > -260 ? 1 : 0), -270, 700, -900, -175, 90);
      d = Math.min(d, praia);
      d = Math.min(d, sdCirculo(x, z, -1050, -1450, 240), sdCirculo(x, z, -700, -1750, 170));  // ilhas do horizonte
      d = smin(d, sdCirculo(x, z, 1300, -1900, 420), 60);
      return d;
    }
    function morros(x, z) {                            // relevo por trás do hotel e nas ilhas distantes
      var m = 0;
      if (z < -430) m += Math.max(0, Math.min(1, (-430 - z) / 220)) * (70 + 50 * Math.sin(x * .006 + 1.3) + 35 * Math.sin(x * .017 + z * .01));
      m += Math.max(0, 1 - Math.hypot(x + 1050, z + 1450) / 240) * 140 + Math.max(0, 1 - Math.hypot(x + 700, z + 1750) / 170) * 90;
      m += Math.max(0, 1 - Math.hypot(x - 1300, z + 1900) / 420) * 260;
      return m;
    }
    function altura(x, z) {
      var d = sdTerra(x, z);
      if (d > 0) return -2 - Math.min(d, 60) * .25;   // fundo da lagoa, escondido pela água
      var praia = Math.min(-d * .09, 5);                // areia sobe suave da água até ~5
      return praia + morros(x, z) * Math.min(1, -d / 60);
    }

    // ---------- grade com passo variável: densa perto da câmera, espaçada longe ----------
    function eixo(a0, a1, n0, n1, passo) {
      var v = [], x = n0, p = passo;
      for (x = n0; x <= n1; x += passo) v.push(x);
      for (x = n0 - passo, p = passo; x > a0; p *= 1.18, x -= p) v.unshift(x);
      for (x = v[v.length - 1] + passo, p = passo; x < a1; p *= 1.18, x += p) v.push(x);
      return v;
    }
    var XS = eixo(-2600, 2800, -360, 760, 8), ZS = eixo(-3000, 900, -640, 120, 8);

    // terreno: só onde há terra ou fundo raso perto da orla; cor por altura (areia, grama, rocha)
    var ter = [];
    function corTerra(y, d) {
      if (y < 6.5 && d > -120) return [1, .97, .9];                       // areia
      var g = Math.min(1, (y - 6.5) / 40);
      return y > 120 ? [.62, .66, .5] : [.42 + .15 * (1 - g), .7 - .1 * g, .3];   // grama, mais escura no alto
    }
    for (var i = 0; i < XS.length - 1; i++) for (var j = 0; j < ZS.length - 1; j++) {
      var x0 = XS[i], x1 = XS[i + 1], z0 = ZS[j], z1 = ZS[j + 1];
      var dm = sdTerra((x0 + x1) / 2, (z0 + z1) / 2);
      if (dm > Math.max(12, (x1 - x0))) continue;
      var y00 = altura(x0, z0), y10 = altura(x1, z0), y11 = altura(x1, z1), y01 = altura(x0, z1);
      var c = corTerra((y00 + y10 + y11 + y01) / 4, dm);
      A.quadL(ter, [x0, y00, z0], [x1, y10, z0], [x1, y11, z1], [x0, y01, z1], x0 / 18, x1 / 18, z0 / 18, z1 / 18, c, .6);
    }
    A.lotes.push(A.malha(new Float32Array(ter), TX_AREIA));

    // água: um plano em y 0 com cor por vértice: verde-água no raso, azul no fundo e espuma branca na orla
    var agua = [], WX = eixo(-5000, 5000, -400, 800, 16), WZ = eixo(-6000, 1500, -700, 160, 16);
    function corAgua(x, z) {
      var d = sdTerra(x, z), f = Math.min(1, Math.max(0, (d - 4) / 150));
      var raso = [.42, .95, .88], fundo = [.05, .32, .78];
      var c = [raso[0] + (fundo[0] - raso[0]) * f, raso[1] + (fundo[1] - raso[1]) * f, raso[2] + (fundo[2] - raso[2]) * f];
      if (d < 7) { var e = 1 - Math.max(0, d) / 7; c = c.map(function (v) { return v + (1.15 - v) * e * .75; }); }
      return [c[0] * A.tint[0], c[1] * A.tint[1], c[2] * A.tint[2]];
    }
    for (i = 0; i < WX.length - 1; i++) for (j = 0; j < WZ.length - 1; j++) {
      var a0 = WX[i], a1 = WX[i + 1], b0 = WZ[j], b1 = WZ[j + 1];
      if (sdTerra((a0 + a1) / 2, (b0 + b1) / 2) < -Math.max(30, a1 - a0)) continue;   // por baixo da terra
      var P = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(function (q) { return { p: [q[0], 0, q[1]], u: [q[0] / 60, q[1] / 60], c: corAgua(q[0], q[1]) }; });
      [[0, 1, 2], [0, 2, 3]].forEach(function (t) { t.forEach(function (k) { A.push(agua, P[k].p, P[k].u, P[k].c); }); });
    }
    A.lotes.unshift(A.malha(new Float32Array(agua), TX_AGUA, { agua: 1, cor: { agua: 1 } }));

    // ---------- hotel: três blocos em leque, andares recuados em degraus com terraço de telha ----------
    var pr = { fach: [], terreo: [], reboco: [], telha: [] };
    function bloco(cx, cz, ang, larg, andares) {
      var ca = Math.cos(ang), sa = Math.sin(ang), H = 14, prof0 = 70, recuo = 9;
      function P(u, y, v) { return [cx + u * ca + v * sa, y, cz + u * sa - v * ca]; }   // u ao longo da fachada, v para o fundo (-z)
      for (var f = 0; f < andares; f++) {
        var y0 = 5 + f * H, y1 = y0 + H, v0 = f * recuo, v1 = prof0, hl = larg / 2 - f * 2;
        var vaos = Math.max(1, Math.round(hl * 2 / 16));
        var u0 = f ? (f * .37 + cx * .013) % 1 : 0, u1 = u0 + (f ? vaos / 4 : vaos);
        A.quadL(f ? pr.fach : pr.terreo, P(-hl, y0, v0), P(hl, y0, v0), P(hl, y1, v0), P(-hl, y1, v0), u0, u1, 0, 1, [1, 1, 1], .62);
        A.quadL(pr.reboco, P(-hl, y0, v1), P(-hl, y0, v0), P(-hl, y1, v0), P(-hl, y1, v1), 0, 3, 0, 1, [.96, .93, .86], .55);   // laterais
        A.quadL(pr.reboco, P(hl, y0, v0), P(hl, y0, v1), P(hl, y1, v1), P(hl, y1, v0), 0, 3, 0, 1, [.96, .93, .86], .55);
        A.quadL(pr.reboco, P(hl, y0, v1), P(-hl, y0, v1), P(-hl, y1, v1), P(hl, y1, v1), 0, vaos, 0, 1, [.9, .87, .8], .5);       // fundo
        var proxV = (f + 1) * recuo, phl = larg / 2 - (f + 1) * 2;
        if (f < andares - 1) {   // terraço: faixa de telha entre esta fachada e a recuada de cima
          A.quadL(pr.telha, P(-hl, y1, v0), P(hl, y1, v0), P(hl, y1, proxV), P(-hl, y1, proxV), 0, vaos, 0, .5, [1, 1, 1], .7);
          A.quadL(pr.reboco, P(-hl, y1, proxV), P(-phl, y1, proxV), P(-phl, y1, v1), P(-hl, y1, v1), 0, 1, 0, 1, [.96, .93, .86], .7);
          A.quadL(pr.reboco, P(phl, y1, proxV), P(hl, y1, proxV), P(hl, y1, v1), P(phl, y1, v1), 0, 1, 0, 1, [.96, .93, .86], .7);
        } else {                 // cobertura com platibanda coral
          A.quadL(pr.reboco, P(-hl, y1, v0), P(hl, y1, v0), P(hl, y1, v1), P(-hl, y1, v1), 0, 4, 0, 2, [.93, .9, .84], .7);
          A.quadL(pr.reboco, P(-hl, y1, v0), P(hl, y1, v0), P(hl, y1 + 3, v0), P(-hl, y1 + 3, v0), 0, 4, 0, .2, [.94, .55, .42], .6);
        }
      }
    }
    bloco(-60, -330, .22, 150, 6);
    bloco(110, -355, 0, 190, 7);
    bloco(290, -335, -.2, 150, 6);
    // torre redonda no encontro dos blocos, com cúpula de telha: o marco do resort
    (function (cx, cz, rr, alt) {
      var n = 12;
      for (var k = 0; k < n; k++) {
        var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
        for (var f = 0; f < alt / 14; f++) {
          var y0 = 5 + f * 14, y1 = y0 + 14;
          A.quadL(f ? pr.fach : pr.terreo, [cx + Math.cos(a1) * rr, y0, cz + Math.sin(a1) * rr], [cx + Math.cos(a0) * rr, y0, cz + Math.sin(a0) * rr], [cx + Math.cos(a0) * rr, y1, cz + Math.sin(a0) * rr], [cx + Math.cos(a1) * rr, y1, cz + Math.sin(a1) * rr], f ? (k + f) % 4 * .25 : 0, f ? (k + f) % 4 * .25 + .25 : 1, 0, 1, [1, 1, 1], .55);
        }
        var yt = 5 + alt, ap = [cx, yt + rr * 1.1, cz];
        A.triL(pr.telha, [cx + Math.cos(a1) * rr * 1.08, yt, cz + Math.sin(a1) * rr * 1.08], [cx + Math.cos(a0) * rr * 1.08, yt, cz + Math.sin(a0) * rr * 1.08], ap, [0, 0], [1, 0], [.5, 2], [1, 1, 1], .55);
      }
    })(200, -318, 22, 126);
    A.extras.push(A.malha(new Float32Array(pr.fach), null, { tx: TX_FACHADA, txNoite: TX_FACHADA_NOITE, cor: { de: 'coral', alvo: 1 }, corNoite: { de: 'rosado', alvo: 1 } }));
    A.extras.push(A.malha(new Float32Array(pr.terreo), null, { tx: TX_TERREO, txNoite: TX_TERREO_NOITE, cor: { de: 'anil', alvo: 1 } }));
    A.extras.push(A.malha(new Float32Array(pr.reboco), null, { tx: TX_REBOCO, cor: { de: 'coral', alvo: 1 } }));
    A.extras.push(A.malha(new Float32Array(pr.telha), null, { tx: TX_TELHA, cor: { alvo: 1 } }));

    // ---------- cabana de palha, píer e pedras ----------
    var mad = [], pal = [], ped = [];
    function cabana(cx, cz, s) {
      var y = altura(cx, cz);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.caixa(mad, [cx + q[0] * s, y + s * .45, cz + q[1] * s], .6, s * .45, .6, 0, [1, 1, 1]); });
      var topo = [cx, y + s * 1.6, cz], base = [[-1.35, -1.35], [1.35, -1.35], [1.35, 1.35], [-1.35, 1.35]].map(function (q) { return [cx + q[0] * s, y + s * .85, cz + q[1] * s]; });
      for (var k = 0; k < 4; k++) A.triL(pal, base[k], base[(k + 1) % 4], topo, [0, 0], [2, 0], [1, 1.6], [1, 1, 1], .55);
      A.caixa(mad, [cx, y + 3.2, cz], s * .7, .4, s * .5, 0, [1, 1, 1]);   // balcão
      A.sombra(cx, y, cz, s * 1.6);
    }
    cabana(150, -205, 14);
    cabana(-160, -215, 11);
    // píer saindo da praia para a lagoa
    for (var k = 0; k < 9; k++) {
      var pz = -178 + k * 10;
      A.caixa(mad, [-75, 1.6, pz], 6, .5, 4.6, 0, [1, 1, 1]);
      if (k % 2 === 0) { A.caixa(mad, [-80.5, -1, pz], .7, 3.5, .7, 0, [.8, .8, .8]); A.caixa(mad, [-69.5, -1, pz], .7, 3.5, .7, 0, [.8, .8, .8]); }
    }
    function pedra(cx, cz, s) {
      var y = altura(cx, cz) - s * .2, n = 6, cima = [cx + (r() - .5) * s * .3, y + s * (.7 + r() * .4), cz + (r() - .5) * s * .3], anel = [];
      for (var q = 0; q < n; q++) { var a = q / n * Math.PI * 2, rr = s * (.75 + r() * .45); anel.push([cx + Math.cos(a) * rr, y + s * (.15 + r() * .25), cz + Math.sin(a) * rr]); }
      for (q = 0; q < n; q++) {
        A.triL(ped, anel[q], anel[(q + 1) % n], cima, [0, 0], [1, 0], [.5, 1], [1, 1, 1], .4);
        A.triL(ped, [anel[q][0], y - s * .2, anel[q][2]], [anel[(q + 1) % n][0], y - s * .2, anel[(q + 1) % n][2]], anel[(q + 1) % n], [0, 0], [1, 0], [1, 1], [.85, .85, .85], .35);
      }
    }
    [[-262, -190, 14], [-250, -230, 9], [-275, -260, 18], [640, -200, 16], [665, -240, 12], [-55, -8, 6], [12, -66, 5]].forEach(function (p) { pedra(p[0], p[1], p[2]); });
    A.extras.push(A.malha(new Float32Array(mad), null, { tx: TX_MADEIRA }));
    A.extras.push(A.malha(new Float32Array(pal), null, { tx: TX_PALHA }));
    A.extras.push(A.malha(new Float32Array(ped), null, { tx: TX_PEDRA }));

    // ---------- vegetação: coqueiros na orla e nos morros, ao alcance da câmera ----------
    for (var x = -240; x < 660; x += 36 + r() * 30) {
      var zz = -200 - r() * 30 - orla(x) * .5, aa = altura(x, zz);
      if (aa > 1 && Math.abs(x + 75) > 14) A.palmeira([x, aa, zz, 52 + r() * 18, .08 + r() * .14, r() * 6.3]);
    }
    for (var m = 0; m < 26; m++) {
      var mx = -300 + r() * 1000, mz = -450 - r() * 260, ma = altura(mx, mz);
      if (ma > 8) A.palmeira([mx, ma, mz, 50 + r() * 20, .05 + r() * .1, r() * 6.3]);
    }
    // guarda-sóis e espreguiçadeiras em fileira na frente do hotel
    for (var u = -150; u <= 400; u += 46) {
      var gz = -238 - orla(u) * .3, ga = altura(u, gz);
      A.guardaSol([u, ga, gz, 26, (u / 46 | 0) % 2]);
      A.espreguicadeira([u + 12, altura(u + 12, gz + 14), gz + 14, Math.PI]);
    }

    // ========== adições: espuma, piscina, letreiro, vôlei, caiaques, farol, vegetação, luzes, bandeiras e bichos ==========
    var M = A.modelo, T = A.tint;
    function cor(c) { return [c[0] * T[0], c[1] * T[1], c[2] * T[2]]; }

    // espuma da orla: faixa por distância até a terra; o deslocamento do v faz a onda ir e voltar na areia
    var TX_ESPUMA = A.texCanvas(64, 64, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var px = 0; px < w; px++) {
        var b = 8 + Math.sin(px * .4) * 2 + Math.sin(px * 1.3) * 1.5;   // borda irregular
        var g = x.createLinearGradient(0, h - 4, 0, h - 22 - b);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.25, 'rgba(255,255,255,.95)'); g.addColorStop(.55, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(px, h - 26 - b, 1, 26 + b);
      }
      x.fillStyle = 'rgba(255,255,255,.35)'; for (var i = 0; i < 40; i++) x.fillRect(r() * w, h - 30 - r() * 16, 2, 1);
    }, 'x');
    var esp = [], EX = eixo(-1400, 1600, -300, 720, 6), EZ = eixo(-2400, 400, -260, 60, 6);
    for (var i2 = 0; i2 < EX.length - 1; i2++) for (var j2 = 0; j2 < EZ.length - 1; j2++) {
      var e0 = EX[i2], e1 = EX[i2 + 1], f0 = EZ[j2], f1 = EZ[j2 + 1];
      var dd = sdTerra((e0 + e1) / 2, (f0 + f1) / 2); if (dd < -6 || dd > 22) continue;
      var Q = [[e0, f0], [e1, f0], [e1, f1], [e0, f1]].map(function (q) { var d = sdTerra(q[0], q[1]); return { p: [q[0], .12, q[1]], u: [(q[0] + q[1]) / 50, (d + 3) / 20] }; });
      [[0, 1, 2], [0, 2, 3]].forEach(function (t) { t.forEach(function (k) { A.push(esp, Q[k].p, Q[k].u, [1, 1, 1]); }); });
    }
    A.lotes.push(A.malha(new Float32Array(esp), TX_ESPUMA, { a: 'b', onda: 1 }));

    // ---------- piscina na frente do bloco central, com deque, borda, trampolim e espreguiçadeiras ----------
    var TX_PISO = A.texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#efe4d0'; x.fillRect(0, 0, w, h);
      for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { x.fillStyle = (a + b) % 2 ? '#e2d2b6' : '#f4ecdc'; x.fillRect(a * 16 + 1, b * 16 + 1, 14, 14); }
      ruido(x, w, h, 80, '120,100,70', .05, .12);
    }, true);
    var TX_AZULEJO = A.texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#e8f6fb'; x.fillRect(0, 0, w, h);
      for (var a = 0; a < 4; a++) for (var b = 0; b < 4; b++) { x.fillStyle = (a + b) % 2 ? '#3f9fd8' : '#7cc6ee'; x.fillRect(a * 8 + .5, b * 8 + .5, 7, 7); }
    }, true);
    var piso = [], azul = [], pisc = [], PX0 = 40, PX1 = 180, PZ0 = -298, PZ1 = -268, yD = 5.7;
    function ret(a, x0, x1, z0, z1, y, tex, k) { A.quadL(a, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], x0 / k, x1 / k, z0 / k, z1 / k, [1, 1, 1], .7); }
    ret(piso, 14, PX0 - 3, -318, -250, yD, 0, 8); ret(piso, PX1 + 3, 206, -318, -250, yD, 0, 8);
    ret(piso, PX0 - 3, PX1 + 3, -318, PZ0 - 3, yD, 0, 8); ret(piso, PX0 - 3, PX1 + 3, PZ1 + 3, -250, yD, 0, 8);
    // borda de azulejo em volta da água (caixas baixas)
    A.caixa(azul, [(PX0 + PX1) / 2, yD + .2, PZ0 - 1.5], (PX1 - PX0) / 2 + 3, .6, 1.5, 0, [1, 1, 1]);
    A.caixa(azul, [(PX0 + PX1) / 2, yD + .2, PZ1 + 1.5], (PX1 - PX0) / 2 + 3, .6, 1.5, 0, [1, 1, 1]);
    A.caixa(azul, [PX0 - 1.5, yD + .2, (PZ0 + PZ1) / 2], 1.5, .6, (PZ1 - PZ0) / 2, 0, [1, 1, 1]);
    A.caixa(azul, [PX1 + 1.5, yD + .2, (PZ0 + PZ1) / 2], 1.5, .6, (PZ1 - PZ0) / 2, 0, [1, 1, 1]);
    var pw = [];   // água da piscina: mais clara que o mar, com o mesmo reflexo rolando
    [[PX0, PZ0], [PX1, PZ0], [PX1, PZ1], [PX0, PZ0], [PX1, PZ1], [PX0, PZ1]].forEach(function (q) { A.push(pw, [q[0], yD - .3, q[1]], [q[0] / 30, q[1] / 30], cor([.6, 1, 1.05])); });
    A.lotes.push(A.malha(new Float32Array(pw), TX_AGUA, { agua: 1, cor: { agua: 1 } }));
    A.caixa(piso, [PX1 - 6, yD + 1.8, (PZ0 + PZ1) / 2], 12, .35, 2.2, 0, [1, 1, 1]);   // trampolim
    A.caixa(piso, [PX1 + 4, yD + .9, (PZ0 + PZ1) / 2], 1.5, .9, 2.2, 0, [.8, .8, .8]);
    A.extras.push(A.malha(new Float32Array(piso), null, { tx: TX_PISO }));
    A.extras.push(A.malha(new Float32Array(azul), null, { tx: TX_AZULEJO, cor: { alvo: 1 } }));
    [[30, -262], [195, -262], [30, -305], [195, -305]].forEach(function (p) { A.espreguicadeira([p[0], yD, p[1], p[0] < 100 ? Math.PI / 2 : -Math.PI / 2]); });

    // ---------- letreiro no topo do bloco central (aceso à noite) ----------
    var TX_LETREIRO = A.texCanvas(256, 64, function (x, w, h) {
      x.clearRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '900 40px "Arial Black", Impact, sans-serif';
      x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = '#1b6f7a'; x.strokeText('MARESIA', w / 2, 26);
      x.lineWidth = 5; x.strokeStyle = '#ef8a6a'; x.strokeText('MARESIA', w / 2, 26);
      var g = x.createLinearGradient(0, 8, 0, 44); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#ffe9b8'); x.fillStyle = g; x.fillText('MARESIA', w / 2, 26);
      x.font = 'bold 15px Arial, sans-serif'; x.lineWidth = 4; x.strokeStyle = '#1b6f7a'; x.strokeText('R E S O R T', w / 2, 54); x.fillStyle = '#fff'; x.fillText('R E S O R T', w / 2, 54);
    }, false);
    var let_ = [], ly = 5 + 7 * 14 + 3, lz = -355 - 6 * 9 - 1;
    A.quadL(let_, [40, ly, lz], [180, ly, lz], [180, ly + 34, lz], [40, ly + 34, lz], 0, 1, 0, 1, [1, 1, 1], 1);
    A.extras.push(A.malha(new Float32Array(let_), null, { tx: TX_LETREIRO, neon: 1, cor: { alvo: 1 } }));
    var post = []; [52, 168].forEach(function (x0) { A.caixa(post, [x0, ly + 6, lz - 1], .6, 6, .6, 0, [.7, .7, .75]); });

    // ---------- quadra de vôlei, caiaques e farol ----------
    var TX_LINHAS = A.texCanvas(64, 64, function (x, w, h) { x.clearRect(0, 0, w, h); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.strokeRect(2, 2, w - 4, h - 4); x.beginPath(); x.moveTo(w / 2, 2); x.lineTo(w / 2, h - 2); x.stroke(); }, false);
    var TX_REDE = A.texCanvas(32, 32, function (x, w, h) { x.clearRect(0, 0, w, h); x.strokeStyle = '#f4f4f4'; x.lineWidth = 1.2; for (var k = 0; k < w; k += 5) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.stroke(); x.beginPath(); x.moveTo(0, k); x.lineTo(w, k); x.stroke(); } x.fillStyle = '#fff'; x.fillRect(0, 0, w, 4); }, true);
    var qy = altura(505, -215) + .25, lin = [], rede = [];
    A.quadL(lin, [470, qy, -232], [540, qy, -232], [540, qy, -198], [470, qy, -198], 0, 1, 0, 1, [1, 1, 1], .8);
    A.extras.push(A.malha(new Float32Array(lin), null, { tx: TX_LINHAS }));
    A.caixa(post, [505, qy + 6.5, -238], .5, 6.5, .5, 0, [.85, .85, .85]); A.caixa(post, [505, qy + 6.5, -192], .5, 6.5, .5, 0, [.85, .85, .85]);
    A.quadL(rede, [505, qy + 7.5, -238], [505, qy + 7.5, -192], [505, qy + 12.5, -192], [505, qy + 12.5, -238], 0, 9, 0, 1, [1, 1, 1], .9);
    A.extras.push(A.malha(new Float32Array(rede), null, { tx: TX_REDE }));
    function caiaque(cx, cz, ang, c) {
      var a = [], y = altura(cx, cz) + .6, L = 15, W = 2.6, ca = Math.cos(ang), sa = Math.sin(ang);
      function P(u, h, v) { return [cx + u * ca - v * sa, y + h, cz + u * sa + v * ca]; }
      var sec = [[-L, 0, .3], [-L * .6, W * .8, 1.1], [0, W, 1.3], [L * .6, W * .8, 1.1], [L, 0, .3]];
      for (var k = 0; k < sec.length - 1; k++) {
        var s0 = sec[k], s1 = sec[k + 1];
        A.quadL(a, P(s0[0], 0, -s0[1]), P(s1[0], 0, -s1[1]), P(s1[0], s1[2], -s1[1] * .9), P(s0[0], s0[2], -s0[1] * .9), 0, 1, 0, 1, c, .5);
        A.quadL(a, P(s0[0], s0[2], s0[1] * .9), P(s1[0], s1[2], s1[1] * .9), P(s1[0], 0, s1[1]), P(s0[0], 0, s0[1]), 0, 1, 0, 1, c, .5);
        A.quadL(a, P(s0[0], s0[2], -s0[1] * .9), P(s1[0], s1[2], -s1[1] * .9), P(s1[0], s1[2], s1[1] * .9), P(s0[0], s0[2], s0[1] * .9), 0, 1, 0, 1, c.map(function (v) { return v * .92; }), .6);
      }
      A.caixa(a, P(0, 1.45, 0), 2.2, .2, 1.2, 0, [.15, .15, .18]);   // abertura do assento
      A.extras.push(A.malha(new Float32Array(a), null, { tx: TX_REBOCO, cor: {} })); A.sombra(cx, y - .5, cz, 9);
    }
    caiaque(-205, -196, .35, [1, .82, .1]); caiaque(-188, -204, .5, [.95, .25, .2]); caiaque(262, -196, -.25, [.2, .7, .95]);
    (function farol(cx, cz) {
      var y0 = altura(cx, cz), tor = [], n = 8, H = 70;
      for (var f = 0; f < 7; f++) {
        var ya = y0 + f * H / 7, yb = ya + H / 7, ra = 9 - f * .45, rb = 9 - (f + 1) * .45, c = f % 2 ? [1, 1, 1] : [.88, .16, .14];
        for (var k = 0; k < n; k++) {
          var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2;
          A.quadL(tor, [cx + Math.cos(a0) * ra, ya, cz + Math.sin(a0) * ra], [cx + Math.cos(a1) * ra, ya, cz + Math.sin(a1) * ra], [cx + Math.cos(a1) * rb, yb, cz + Math.sin(a1) * rb], [cx + Math.cos(a0) * rb, yb, cz + Math.sin(a0) * rb], 0, 1, 0, 1, c, .5);
        }
      }
      var yt = y0 + H;
      A.caixa(tor, [cx, yt + .6, cz], 8, .6, 8, 0, [.2, .2, .22]);                     // galeria
      A.caixa(tor, [cx, yt + 5.5, cz], 4.2, 4.3, 4.2, 0, [.55, .8, .9]);                // sala da lanterna (vidro)
      for (var k2 = 0; k2 < n; k2++) {
        var b0 = k2 / n * Math.PI * 2, b1 = (k2 + 1) / n * Math.PI * 2;
        A.triL(tor, [cx + Math.cos(b0) * 5.5, yt + 10, cz + Math.sin(b0) * 5.5], [cx + Math.cos(b1) * 5.5, yt + 10, cz + Math.sin(b1) * 5.5], [cx, yt + 17, cz], [0, 0], [1, 0], [.5, 1], [.85, .15, .12], .5);
      }
      A.extras.push(A.malha(new Float32Array(tor), null, { tx: TX_REBOCO, cor: { alvo: 1 } }));
      A.luz([cx, yt + 5.5, cz], [1, .95, .7], 16); A.farol([cx, yt + 5.5, cz], 520);
    })(668, -228);
    A.extras.push(A.malha(new Float32Array(post), null, { tx: TX_REBOCO }));

    // ---------- vegetação variada: arbustos, flores e capim ----------
    var TX_FOLHAGEM = A.texCanvas(32, 32, function (x, w, h) { x.fillStyle = '#3f8a3a'; x.fillRect(0, 0, w, h); for (var k = 0; k < 90; k++) { var v = 90 + r() * 90 | 0; x.fillStyle = 'rgba(' + (v * .4 | 0) + ',' + v + ',' + (v * .35 | 0) + ',.8)'; x.beginPath(); x.ellipse(r() * w, r() * h, 2.5, 1.3, r() * 3, 0, 7); x.fill(); } }, true);
    var TX_FLOR = A.texCanvas(64, 64, function (x, w, h) {
      x.clearRect(0, 0, w, h);
      for (var k = 0; k < 10; k++) { x.strokeStyle = '#3d8a35'; x.lineWidth = 2.5; var bx = 6 + r() * 52; x.beginPath(); x.moveTo(bx, h); x.lineTo(bx + (r() - .5) * 14, h - 20 - r() * 30); x.stroke(); }
      var cores = ['#ff3b5c', '#ff8fb8', '#ffd23f', '#ff6a2b', '#ffffff'];
      for (var q = 0; q < 9; q++) { var fx = 8 + r() * 48, fy = 8 + r() * 30, c = cores[q % cores.length]; x.fillStyle = c; for (var p = 0; p < 5; p++) { var a = p / 5 * Math.PI * 2; x.beginPath(); x.arc(fx + Math.cos(a) * 3.5, fy + Math.sin(a) * 3.5, 3, 0, 7); x.fill(); } x.fillStyle = '#ffe680'; x.beginPath(); x.arc(fx, fy, 2, 0, 7); x.fill(); }
    }, false);
    var TX_CAPIM = A.texCanvas(32, 32, function (x, w, h) { x.clearRect(0, 0, w, h); for (var k = 0; k < 22; k++) { var v = 110 + r() * 80 | 0; x.strokeStyle = 'rgb(' + (v * .5 | 0) + ',' + v + ',' + (v * .3 | 0) + ')'; x.lineWidth = 1.5; var bx = r() * w; x.beginPath(); x.moveTo(bx, h); x.quadraticCurveTo(bx + (r() - .5) * 6, h - 14, bx + (r() - .5) * 12, h - 18 - r() * 12); x.stroke(); } }, false);
    var arb = [], flo = [], cap = [];
    function arbusto(cx, cz, s) {
      var y = altura(cx, cz), n = 7, topo = [cx, y + s * 1.3, cz], anel1 = [], anel2 = [];
      for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2 + r() * .3, rr = s * (.9 + r() * .3); anel1.push([cx + Math.cos(a) * rr, y + s * .5, cz + Math.sin(a) * rr]); anel2.push([cx + Math.cos(a + .2) * rr * .7, y + s * .05, cz + Math.sin(a + .2) * rr * .7]); }
      var c = [.75 + r() * .2, .9 + r() * .1, .7];
      for (k = 0; k < n; k++) {
        var k1 = (k + 1) % n;
        A.triL(arb, anel1[k], anel1[k1], topo, [0, 0], [1, 0], [.5, 1], c, .45);
        A.quadL(arb, anel2[k], anel2[k1], anel1[k1], anel1[k], 0, 1, 0, 1, c.map(function (v) { return v * .85; }), .4);
      }
    }
    function cruz(a, cx, cz, s, y) {           // dois quadros cruzados (flor ou capim)
      y = y == null ? altura(cx, cz) : y; var g = r() * 3;
      [g, g + Math.PI / 2].forEach(function (an) { var dx = Math.cos(an) * s, dz = Math.sin(an) * s; A.quadL(a, [cx - dx, y, cz - dz], [cx + dx, y, cz + dz], [cx + dx, y + s * 1.6, cz + dz], [cx - dx, y + s * 1.6, cz - dz], 0, 1, 0, 1, [1, 1, 1], .8); });
    }
    for (var b = 0; b < 46; b++) {             // arbustos na base do hotel, nos cantos do deque e nos morros
      var bx = -150 + r() * 600, bz = b < 20 ? -322 - r() * 14 : (b < 28 ? -250 - r() * 70 : -430 - r() * 200);
      if (b >= 20 && b < 28) bx = r() < .5 ? 8 + r() * 6 : 206 + r() * 8;
      if (sdTerra(bx, bz) < -10) arbusto(bx, bz, 4 + r() * 4);
      if (b < 34) for (var q2 = 0; q2 < 2; q2++) cruz(flo, bx + (r() - .5) * 12, bz + 5 + r() * 6, 2.2 + r());
    }
    for (var c2 = 0; c2 < 70; c2++) { var gx = -260 + r() * 940, gz = -380 - r() * 90; if (altura(gx, gz) > 6) cruz(cap, gx, gz, 2.5 + r() * 2); }
    A.extras.push(A.malha(new Float32Array(arb), null, { tx: TX_FOLHAGEM }));
    A.extras.push(A.malha(new Float32Array(flo), null, { tx: TX_FLOR, cor: { de: 'menosVerde' }, vento: .25, freq: 1.2 }));
    A.extras.push(A.malha(new Float32Array(cap), null, { tx: TX_CAPIM, vento: .35, freq: 1.5 }));
    for (var yp = 0; yp < 6; yp++) { var px3 = -200 + r() * 800, pz3 = -205 - r() * 20 - orla(px3) * .5; if (altura(px3, pz3) > 1) A.palmeira([px3, altura(px3, pz3), pz3, 26 + r() * 10, .05, r() * 6]); }

    // ---------- postes de luz no calçadão e lâmpadas nas cabanas e no píer (acesas à noite) ----------
    var pos = [];
    for (var lx = -140; lx <= 430; lx += 72) {
      if (lx > 10 && lx < 210) continue;
      var lz2 = -252, ly2 = altura(lx, lz2);
      A.caixa(pos, [lx, ly2 + 7, lz2], .45, 7, .45, 0, [.25, .3, .35]);
      A.caixa(pos, [lx, ly2 + 14.6, lz2], 1.2, 1.2, 1.2, 0, [1, .97, .85]);
      A.luz([lx, ly2 + 14.6, lz2], null, 7);
    }
    [[10, -252], [210, -252], [10, -318], [210, -318]].forEach(function (p) { A.caixa(pos, [p[0], yD + 5, p[1]], .45, 5, .45, 0, [.25, .3, .35]); A.caixa(pos, [p[0], yD + 10.4, p[1]], 1, 1, 1, 0, [1, .97, .85]); A.luz([p[0], yD + 10.4, p[1]], null, 6); });
    A.extras.push(A.malha(new Float32Array(pos), null, { tx: TX_REBOCO }));
    A.luz([150, altura(150, -205) + 11, -205], [1, .75, .4], 9); A.luz([-160, altura(-160, -215) + 9, -215], [1, .75, .4], 8);
    A.luz([-75, 9, -98], null, 6);

    // ---------- bandeiras e bandeirinhas tremulando (u 0 no mastro, 1 na ponta) ----------
    var ban = [], mastro = [];
    function bandeira(x0, y0, z0, c1, c2, comp, alt, ang) {
      var n = 6, ca = Math.cos(ang || 0), sa = Math.sin(ang || 0);
      for (var k = 0; k < n; k++) {
        var u0 = k / n, u1 = (k + 1) / n;
        A.quadL(ban, [x0 + ca * comp * u0, y0, z0 + sa * comp * u0], [x0 + ca * comp * u1, y0, z0 + sa * comp * u1], [x0 + ca * comp * u1, y0 + alt, z0 + sa * comp * u1], [x0 + ca * comp * u0, y0 + alt, z0 + sa * comp * u0], u0, u1, 0, 1, k % 2 ? c1 : c2, .7);
      }
    }
    function mastroB(x0, yb, z0, h, c1, c2) { A.caixa(mastro, [x0, yb + h / 2, z0], .3, h / 2, .3, 0, [.9, .9, .92]); bandeira(x0, yb + h - 6, z0, c1, c2, 10, 6, -.3); }
    mastroB(-75, 1.6, -94, 18, [.94, .45, .35], [1, .9, .3]);
    mastroB(150, altura(150, -205) + 22, -205, 10, [.1, .6, .65], [1, 1, 1]);
    mastroB(200, 5 + 126 + 24, -318, 16, [.94, .45, .35], [1, 1, 1]);
    [-60, 290].forEach(function (x0, k) { var zb = k ? -335 - 5 * 9 : -330 - 5 * 9; mastroB(x0, 5 + 6 * 14, zb, 14, [.2, .45, .9], [1, 1, 1]); });
    // varal de bandeirinhas entre dois postes do calçadão
    (function (xa, xb, z0, y0) {
      var n = 16, cores = [[.95, .25, .3], [1, .85, .2], [.2, .7, .95], [.35, .85, .4], [1, .55, .2]];
      for (var k = 0; k < n; k++) {
        var f0 = k / n, f1 = (k + .8) / n, sag = function (f) { return -Math.sin(f * Math.PI) * 4; };
        var p0 = [xa + (xb - xa) * f0, y0 + sag(f0), z0], p1 = [xa + (xb - xa) * f1, y0 + sag(f1), z0], pm = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 3.5, z0];
        A.triL(ban, p0, p1, pm, [0, 0], [0, 0], [1, 1], cores[k % cores.length], .8);
      }
    })(-140, -68, -252, altura(-140, -252) + 13);
    A.extras.push(A.malha(new Float32Array(ban), null, { cor: {}, vento: -1.4, freq: 4.2 }));
    A.extras.push(A.malha(new Float32Array(mastro), null, { tx: TX_REBOCO }));

    // ---------- boias e veleiro balançando no mar ----------
    function boia(cx, cz) {
      var a = [], n = 8;
      for (var f = 0; f < 3; f++) for (var k = 0; k < n; k++) {
        var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, ra = 2.2 - f * .5, rb = 2.2 - (f + 1) * .5, c = f % 2 ? [1, 1, 1] : [.95, .2, .15];
        A.quadL(a, [Math.cos(a0) * ra, f * 1.6 - 1, Math.sin(a0) * ra], [Math.cos(a1) * ra, f * 1.6 - 1, Math.sin(a1) * ra], [Math.cos(a1) * rb, (f + 1) * 1.6 - 1, Math.sin(a1) * rb], [Math.cos(a0) * rb, (f + 1) * 1.6 - 1, Math.sin(a0) * rb], 0, 1, 0, 1, c, .5);
      }
      var l = A.malha(new Float32Array(a), null, { cor: { alvo: 1 } }), ph = r() * 6;
      A.movel(l, function (t) { return M(cx, Math.sin(t * 1.3 + ph) * .35, cz, t * .1, Math.sin(t * .9 + ph) * .12, Math.cos(t * 1.1 + ph) * .1); });
    }
    boia(-125, -112); boia(60, -122); boia(-300, -60);
    (function veleiro(cx, cz) {
      var a = [], L = 16, W = 5, c = [1, 1, 1], cs = [.94, .45, .35];
      var casco = [[-L, 0, 0], [-L * .5, W, 0], [L * .6, W, 0], [L, 0, 0]];
      for (var k = 0; k < 3; k++) {
        var s0 = casco[k], s1 = casco[k + 1];
        A.quadL(a, [s0[0], 3, -s0[1]], [s1[0], 3, -s1[1]], [s1[0] * .9, -1.5, -s1[1] * .5], [s0[0] * .9, -1.5, -s0[1] * .5], 0, 1, 0, 1, k === 1 ? [.15, .35, .7] : [.2, .45, .8], .5);
        A.quadL(a, [s0[0] * .9, -1.5, s0[1] * .5], [s1[0] * .9, -1.5, s1[1] * .5], [s1[0], 3, s1[1]], [s0[0], 3, s0[1]], 0, 1, 0, 1, k === 1 ? [.15, .35, .7] : [.2, .45, .8], .5);
        A.quadL(a, [s0[0], 3, -s0[1]], [s1[0], 3, -s1[1]], [s1[0], 3, s1[1]], [s0[0], 3, s0[1]], 0, 1, 0, 1, [.85, .7, .5], .6);
      }
      A.caixa(a, [0, 18, 0], .4, 15, .4, 0, [.9, .9, .9]);
      A.triL(a, [.5, 5, 0], [.5, 32, 0], [13, 5.5, 0], [0, 0], [0, 1], [1, 0], c, .7);      // vela grande
      A.triL(a, [-.5, 6, 0], [-.5, 29, 0], [-10, 5.5, 0], [0, 0], [0, 1], [1, 0], cs, .7);  // vela de proa
      var l = A.malha(new Float32Array(a), null, { cor: {} });
      A.movel(l, function (t) { return M(cx + Math.sin(t * .015) * 60, Math.sin(t * 1.1) * .6, cz + Math.cos(t * .012) * 20, .6 + Math.sin(t * .015) * .2, Math.sin(t * .7) * .04, Math.sin(t * .9) * .09, 1.3); });
    })(-520, -330);

    // ---------- gaivotas voando em círculos (asas batendo e planando) ----------
    var GAI = []; for (var g2 = 0; g2 < 6; g2++) GAI.push({ cx: -200 + r() * 450, cz: -250 - r() * 200, rr: 60 + r() * 90, y: 110 + r() * 70, v: (.18 + r() * .12) * (r() < .5 ? -1 : 1), ph: r() * 6.3 });
    A.dinamico(function (t) {
      var a = [];
      GAI.forEach(function (gv) {
        var an = t * gv.v + gv.ph, x0 = gv.cx + Math.cos(an) * gv.rr, z0 = gv.cz + Math.sin(an) * gv.rr, yaw = -an + (gv.v > 0 ? 0 : Math.PI);
        var plana = Math.sin(t * .4 + gv.ph) > .3, bat = plana ? .12 + Math.sin(t * 2 + gv.ph) * .05 : Math.sin(t * 7 + gv.ph) * .7;
        var y1 = Math.sin(bat) * 2.6, y2 = y1 * 1.7 + Math.sin(bat) * .8, cy = Math.cos(yaw), sy = Math.sin(yaw), s = 1.3;
        function P(x, y, z) { return [x0 + (x * cy + z * sy) * s, gv.y + y * s, z0 + (-x * sy + z * cy) * s]; }
        var bra = cor([.98, .98, .98]), cin = cor([.72, .75, .8]), pre = cor([.15, .15, .18]);
        [[P(0, 0, 3), P(-.6, 0, 0), P(0, .5, 0), bra], [P(0, 0, 3), P(0, .5, 0), P(.6, 0, 0), bra], [P(0, 0, -3), P(0, .5, 0), P(-.6, 0, 0), bra], [P(0, 0, -3), P(.6, 0, 0), P(0, .5, 0), bra]].forEach(function (tr) { [0, 1, 2].forEach(function (k) { A.push(a, tr[k], [0, 0], tr[3]); }); });
        [-1, 1].forEach(function (sd) {
          var r0 = P(.4 * sd, 0, 1), r1 = P(.4 * sd, 0, -1), m0 = P(4 * sd, y1, .4), m1 = P(4 * sd, y1, -1), tp = P(8.5 * sd, y2, -1.6);
          [[r0, r1, m1, bra], [r0, m1, m0, bra], [m0, m1, tp, cin]].forEach(function (tr) { [0, 1, 2].forEach(function (k) { A.push(a, tr[k], [0, 0], tr[3]); }); });
          var tq = P(7.6 * sd, y2 * .95, -1.5); [[tq, tp, m1, pre]].forEach(function (tr) { [0, 1, 2].forEach(function (k) { A.push(a, tr[k], [0, 0], tr[3]); }); });
        });
      });
      return new Float32Array(a);
    });

    // ---------- golfinhos saltando no mar aberto, com respingo ----------
    var gol = [];
    (function () {
      var sec = [[-8, .25, .35], [-6, .8, .9], [-3, 1.6, 1.9], [0, 2, 2.3], [3, 1.8, 2], [5.5, 1.1, 1.2], [7, .5, .55], [8.4, .25, .25]], n = 8;
      function anelS(s) { var o = []; for (var k = 0; k < n; k++) { var a = k / n * Math.PI * 2; o.push([Math.cos(a) * s[1], Math.sin(a) * s[2], s[0]]); } return o; }
      for (var k = 0; k < sec.length - 1; k++) {
        var A0 = anelS(sec[k]), A1 = anelS(sec[k + 1]);
        for (var q = 0; q < n; q++) {
          var q1 = (q + 1) % n, cimo = (A0[q][1] + A0[q1][1]) > 0, cc = cimo ? [.42, .52, .68] : [.86, .89, .93];
          A.quadL(gol, A0[q], A0[q1], A1[q1], A1[q], 0, 1, 0, 1, cc, .5);
        }
      }
      var dc = [.38, .47, .62];
      A.triL(gol, [0, 2.1, -1.5], [0, 2.1, 2], [0, 4.6, -2.6], [0, 0], [0, 0], [0, 0], dc, .5);                            // nadadeira dorsal
      A.triL(gol, [0, 0, -7.6], [-4, .1, -10], [-1, 0, -9], [0, 0], [0, 0], [0, 0], dc, .5);                              // cauda
      A.triL(gol, [0, 0, -7.6], [1, 0, -9], [4, .1, -10], [0, 0], [0, 0], [0, 0], dc, .5);
      A.triL(gol, [1.6, -.6, 2.5], [1.6, -.6, .8], [4, -1.6, .4], [0, 0], [0, 0], [0, 0], dc, .5);                        // peitorais
      A.triL(gol, [-1.6, -.6, 2.5], [-4, -1.6, .4], [-1.6, -.6, .8], [0, 0], [0, 0], [0, 0], dc, .5);
    })();
    var golL = A.malha(new Float32Array(gol), null), SALTO = 1.9, CICLO = 8;
    function golfinho(k) {
      function salto(t) {
        var ci = Math.floor((t + k * 2.7) / CICLO), fr = (t + k * 2.7) - ci * CICLO; if (fr > SALTO) return null;
        var rr = A.rnd(ci * 7 + k * 131 + 5); var x0 = -420 + rr() * 260, z0 = -150 + rr() * 110, hd = -.4 + rr() * .5 + (k % 2) * .25;
        return { s: fr / SALTO, x0: x0 + k * 14, z0: z0 + k * 8, hd: hd };
      }
      A.movel(golL, function (t) {
        var j = salto(t); if (!j) return null;
        var s = j.s, d = 70, h = 20, x = j.x0 + Math.cos(j.hd) * d * s, z = j.z0 + Math.sin(j.hd) * d * s, y = -5 + Math.sin(Math.PI * s) * h;
        var pitch = -Math.atan(h * Math.PI * Math.cos(Math.PI * s) / d);
        return M(x, y, z, Math.PI / 2 - j.hd, pitch, 0, 1.15);
      });
      A.dinamico(function (t) {                 // respingo: aro que abre na água ao sair e ao entrar
        var j = salto(t); if (!j) return null;
        var a = [], d = 70, pts = [[0, j.s], [1, j.s - .9]];
        pts.forEach(function (pp) {
          var k2 = pp[0] ? (j.s - .88) / .12 : j.s / .14; if (k2 < 0 || k2 > 1) return;
          var x = j.x0 + Math.cos(j.hd) * d * pp[0], z = j.z0 + Math.sin(j.hd) * d * pp[0], rr = 2 + k2 * 9, br = (1 - k2) * .9;
          var c = [br, br, br];
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { A.push(a, [x + q[0] * rr, .4, z + q[1] * rr], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); });
        });
        return new Float32Array(a);
      }, { a: 'add', tx: TX_RESPINGO });
    }
    var TX_RESPINGO = A.texCanvas(32, 32, function (x, w, h) { var g = x.createRadialGradient(16, 16, 4, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(.6, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    golfinho(0); golfinho(1);
    return { altura: altura, sdTerra: sdTerra };
  }
