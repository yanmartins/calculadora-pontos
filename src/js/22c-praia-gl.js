  // ===== TEMA PRAIA: cenário 3D em WebGL (modelo local, fora do git) =====
  // O modelo vem de local-assets/praia (cena.bin + cena.json, gerados por um conversor de OBJ) e as texturas de
  // local-assets/emerald. Nada disso entra no build: sem os arquivos o tema cai num céu e mar simples.
  // Desenho: um lote por textura, sem luz (as texturas já trazem a iluminação), névoa até o céu, água com UV rolando,
  // palmeiras e um anel dourado gerados aqui.
  function praiaCena(cv, base, op) {
    op = op || {};
    var gl = cv.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: !!op.preserve });
    if (!gl) return null;
    var vs = 'attribute vec3 p;attribute vec2 t;attribute vec3 c;uniform mat4 m;uniform vec2 uo;varying vec2 vt;varying vec3 vc;varying float vd;' +
      'void main(){vec4 q=m*vec4(p,1.);gl_Position=q;vt=t+uo;vc=c;vd=q.w;}';
    var fs = 'precision mediump float;uniform sampler2D s;uniform float ut,ua;uniform vec3 nc;uniform vec2 nf;varying vec2 vt;varying vec3 vc;varying float vd;' +
      'void main(){vec4 k=ut>.5?texture2D(s,vt):vec4(1.);k.rgb*=vc;if(k.a<ua)discard;float f=clamp((vd-nf.x)/(nf.y-nf.x),0.,1.);gl_FragColor=vec4(mix(k.rgb,nc,f*f),k.a);}';
    function sh(tp, src) { var s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr);
    var L = {}; ['p', 't', 'c'].forEach(function (k) { L[k] = gl.getAttribLocation(pr, k); });
    ['m', 'uo', 's', 'ut', 'ua', 'nc', 'nf'].forEach(function (k) { L[k] = gl.getUniformLocation(pr, k); });
    gl.enable(gl.DEPTH_TEST); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    // ---- matemática mínima (colunas, como o GL) ----
    function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
    function persp(fov, asp, n, f) { var t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); }
    function ortho(w, h, n, f) { return new Float32Array([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
    function look(e, c) {
      var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = z.map(function (v) { return v / l; });
      var up = Math.abs(z[1]) > .99 ? [0, 0, -1] : [0, 1, 0];
      var x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; l = Math.hypot(x[0], x[1], x[2]); x = x.map(function (v) { return v / l; });
      var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      function d(a) { return -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]); }
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, d(x), d(y), d(z), 1]);
    }

    // ---- malhas: [x,y,z,u,v,r,g,b] por vértice ----
    var lotes = [], texCache = {};
    function malha(arr, tex, extra) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      var l = { buf: b, n: arr.length / 8, tex: tex || null, a: 'o', agua: 0, mat: null }; for (var k in extra || {}) l[k] = extra[k]; return l;
    }
    function textura(url, cb) {
      if (texCache[url]) return texCache[url];
      var tx = gl.createTexture(); texCache[url] = tx;
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([200, 200, 200, 255]));
      var im = new Image(); im.onload = function () {
        gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        var pot = !(im.width & (im.width - 1)) && !(im.height & (im.height - 1));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, pot ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (pot) gl.generateMipmap(gl.TEXTURE_2D);
        if (cb) cb();
      };
      im.src = url; return tx;
    }

    // ---- objetos gerados no estilo dos jogos 3D do fim dos anos 90: poucos polígonos, texturas pequenas
    // pintadas num canvas (sem suavizar ao ampliar) e luz "assada" nos vértices, de um sol fixo ----
    var SOL = (function () { var v = [-.45, .8, .4], l = Math.hypot(v[0], v[1], v[2]); return v.map(function (x) { return x / l; }); })();
    function push(a, p, u, c) { a.push(p[0], p[1], p[2], u[0], u[1], c[0], c[1], c[2]); }
    // triângulo com sombreado plano: normal da face contra o sol (os dois lados iluminados, como folha fina)
    function triL(a, p1, p2, p3, u1, u2, u3, cor, amb) {
      var ux = p2[0] - p1[0], uy = p2[1] - p1[1], uz = p2[2] - p1[2], vx = p3[0] - p1[0], vy = p3[1] - p1[1], vz = p3[2] - p1[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
      var d = Math.abs((nx * SOL[0] + ny * SOL[1] + nz * SOL[2]) / nl), k = (amb == null ? .5 : amb) + (1 - (amb == null ? .5 : amb)) * d;
      var c = [cor[0] * k * tint[0], cor[1] * k * tint[1], cor[2] * k * tint[2]];
      push(a, p1, u1, c); push(a, p2, u2, c); push(a, p3, u3, c);
    }
    function quadL(a, p00, p10, p11, p01, u0, u1, v0, v1, cor, amb) {
      triL(a, p00, p10, p11, [u0, v0], [u1, v0], [u1, v1], cor, amb); triL(a, p00, p11, p01, [u0, v0], [u1, v1], [u0, v1], cor, amb);
    }
    function rnd(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }; }
    function texCanvas(w, h, pinta, repete) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
      var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      var wr = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D); return tx;
    }
    // casca do coqueiro: anéis escuros e fibras, ladrilhável na vertical
    var TX_TRONCO = texCanvas(32, 64, function (x, w, h) {
      var r = rnd(3); x.fillStyle = '#6f6656'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 300; i++) { var v = 80 + r() * 60 | 0; x.fillStyle = 'rgba(' + (v + 15) + ',' + (v + 5) + ',' + (v - 15) + ',.5)'; x.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 6); }
      for (var y = 0; y < h; y += 8) { x.fillStyle = 'rgba(45,38,28,.45)'; x.fillRect(0, y, w, 2); x.fillStyle = 'rgba(190,175,150,.25)'; x.fillRect(0, y + 2, w, 1); }
    }, true);
    // folha do coqueiro: nervura central e folíolos em diagonal, fundo transparente (recorte por alfa)
    var TX_FOLHA = texCanvas(64, 128, function (x, w, h) {
      x.clearRect(0, 0, w, h); var r = rnd(11);
      for (var y = 4; y < h; y += 3) {
        var f = y / h, larg = w * .5 * Math.sin(Math.PI * Math.min(1, f * 1.1 + .04)) * (.85 + r() * .15);
        [-1, 1].forEach(function (s) {
          var g = 120 + r() * 60 | 0; x.strokeStyle = 'rgb(' + (30 + r() * 30 | 0) + ',' + g + ',' + (30 + r() * 20 | 0) + ')'; x.lineWidth = 2.2;
          x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w / 2 + s * larg, y + 9 + f * 6); x.stroke();
          x.strokeStyle = 'rgba(190,240,120,.45)'; x.lineWidth = .8; x.beginPath(); x.moveTo(w / 2, y - .6); x.lineTo(w / 2 + s * larg * .9, y + 8 + f * 6); x.stroke();
        });
      }
      x.fillStyle = '#7e8a3a'; x.fillRect(w / 2 - 1.5, 0, 3, h);
    }, false);
    // tecido do guarda-sol e plástico da espreguiçadeira: claros, a cor vem do vértice
    var TX_TECIDO = texCanvas(32, 32, function (x, w, h) {
      var r = rnd(5); x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, w, h);
      for (var i = 0; i < 120; i++) { x.fillStyle = 'rgba(0,0,0,' + (r() * .06) + ')'; x.fillRect(r() * w, r() * h, 2, 1); }
      x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(0, h - 3, w, 3);
    }, true);
    var TX_RIPAS = texCanvas(32, 32, function (x, w, h) {
      x.fillStyle = '#fbfbfb'; x.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 8) { x.fillStyle = 'rgba(80,100,120,.35)'; x.fillRect(0, y + 6, w, 2); }
    }, true);
    var TX_SOMBRA = texCanvas(32, 32, function (x, w, h) {
      var g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.7, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false);

    function palmeira(p) {                 // p: [x, y, z, altura, inclinação, direção]
      var x = p[0], y = p[1], z = p[2], alt = p[3] || 60, incl = p[4] == null ? .25 : p[4], rot = p[5] || 0, r = rnd(17 + Math.round(x * 7 + z * 3) & 1023);
      var tr = [], fo = [], seg = 9, lados = 7, r0 = alt * .022, topo = null, dirx = Math.sin(rot), dirz = Math.cos(rot);
      function eixo(f) { return [x + dirx * incl * alt * f * f, y + alt * f, z + dirz * incl * alt * f * f]; }
      for (var i = 0; i < seg; i++) {
        var f0 = i / seg, f1 = (i + 1) / seg, c0 = eixo(f0), c1 = eixo(f1), ra = r0 * (1.25 - f0 * .55), rb = r0 * (1.25 - f1 * .55);
        for (var k = 0; k < lados; k++) {
          var a0 = k / lados * Math.PI * 2, a1 = (k + 1) / lados * Math.PI * 2;
          quadL(tr, [c0[0] + Math.cos(a0) * ra, c0[1], c0[2] + Math.sin(a0) * ra], [c0[0] + Math.cos(a1) * ra, c0[1], c0[2] + Math.sin(a1) * ra],
            [c1[0] + Math.cos(a1) * rb, c1[1], c1[2] + Math.sin(a1) * rb], [c1[0] + Math.cos(a0) * rb, c1[1], c1[2] + Math.sin(a0) * rb],
            k / lados, (k + 1) / lados, f0 * alt / 14, f1 * alt / 14, [1, 1, 1], .45);
        }
        topo = c1;
      }
      var nf = 11;
      for (var j = 0; j < nf; j++) {          // folhas: tira em V (nervura alta, bordas caindo), arqueada para baixo
        var ang = j / nf * Math.PI * 2 + r() * .4, jovem = j % 4 === 3, len = alt * (jovem ? .3 : .48 + r() * .1), queda = jovem ? .05 : .5 + r() * .3, sobe = jovem ? .9 : .35;
        var dx = Math.cos(ang), dz = Math.sin(ang), px = -dz, pz = dx, st = 6, prev = null, larg = alt * .11;
        for (var s = 0; s <= st; s++) {
          var f = s / st, w = larg * Math.sin(Math.PI * Math.min(1, f * 1.1 + .04)) + .3;
          var c = [topo[0] + dx * len * f, topo[1] + len * (sobe * f - queda * f * f), topo[2] + dz * len * f];
          var dobra = w * .45, e = [c[0] + px * w, c[1] - dobra, c[2] + pz * w], d = [c[0] - px * w, c[1] - dobra, c[2] - pz * w];
          if (prev) {
            var g = [.85, 1, .8];   // centro na nervura (u 0,5), bordas nos lados da textura (u 1 e 0)
            triL(fo, prev.c, c, e, [.5, prev.f], [.5, f], [1, f], g, .55); triL(fo, prev.c, e, prev.e, [.5, prev.f], [1, f], [1, prev.f], g, .55);
            triL(fo, prev.c, prev.d, d, [.5, prev.f], [0, prev.f], [0, f], g, .55); triL(fo, prev.c, d, c, [.5, prev.f], [0, f], [.5, f], g, .55);
          }
          prev = { c: c, e: e, d: d, f: f };
        }
      }
      for (var q = 0; q < 4; q++) {           // cocos: octaedros
        var ca = q / 4 * Math.PI * 2 + .3, cc = [topo[0] + Math.cos(ca) * r0 * 1.3, topo[1] - r0 * 1.2, topo[2] + Math.sin(ca) * r0 * 1.3], rr = r0 * 1.05, cor = [.5, .36, .14];
        var P = [[cc[0] + rr, cc[1], cc[2]], [cc[0], cc[1], cc[2] + rr], [cc[0] - rr, cc[1], cc[2]], [cc[0], cc[1], cc[2] - rr]], T = [cc[0], cc[1] + rr, cc[2]], B = [cc[0], cc[1] - rr * 1.2, cc[2]];
        for (var m = 0; m < 4; m++) { triL(tr, P[m], P[(m + 1) % 4], T, [.1, .1], [.2, .1], [.15, .2], cor, .4); triL(tr, P[(m + 1) % 4], P[m], B, [.1, .1], [.2, .1], [.15, .2], cor, .4); }
      }
      extras.push(malha(new Float32Array(tr), null, { tx: TX_TRONCO }));
      extras.push(malha(new Float32Array(fo), null, { tx: TX_FOLHA }));
      sombra(x + dirx * incl * alt * .6, y, z + dirz * incl * alt * .6, alt * .32);
    }
    function guardaSol(p) {                 // p: [x, y, z, altura, cores: 0 vermelho/branco/azul, 1 azul/branco]
      var x = p[0], y = p[1], z = p[2], alt = p[3] || 22, raio = alt * .62, n = 8, a = [], haste = [];
      var CORES = p[4] ? [[.15, .3, .9], [1, 1, 1]] : [[.9, .12, .1], [1, 1, 1], [.15, .3, .9], [1, 1, 1]];
      var topo = [x, y + alt, z];
      for (var k = 0; k < n; k++) {
        var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2, cor = CORES[k % CORES.length];
        var b0 = [x + Math.cos(a0) * raio, y + alt - alt * .24, z + Math.sin(a0) * raio], b1 = [x + Math.cos(a1) * raio, y + alt - alt * .24, z + Math.sin(a1) * raio];
        var mm = [x + Math.cos(am) * raio * .92, y + alt - alt * .2, z + Math.sin(am) * raio * .92];   // gomo levemente abaulado
        triL(a, topo, b0, mm, [.5, 0], [0, 1], [.5, .9], cor, .55); triL(a, topo, mm, b1, [.5, 0], [.5, .9], [1, 1], cor, .55);
        var s0 = [b0[0], b0[1] - alt * .07, b0[2]], s1 = [b1[0], b1[1] - alt * .07, b1[2]];   // babado
        quadL(a, b0, b1, s1, s0, 0, 1, 0, 1, cor, .5);
      }
      var rh = alt * .025;
      for (var q = 0; q < 4; q++) {
        var h0 = q / 4 * Math.PI * 2, h1 = (q + 1) / 4 * Math.PI * 2;
        quadL(haste, [x + Math.cos(h0) * rh, y, z + Math.sin(h0) * rh], [x + Math.cos(h1) * rh, y, z + Math.sin(h1) * rh], [x + Math.cos(h1) * rh, y + alt, z + Math.sin(h1) * rh], [x + Math.cos(h0) * rh, y + alt, z + Math.sin(h0) * rh], 0, 1, 0, 1, [.75, .75, .78], .5);
      }
      extras.push(malha(new Float32Array(a), null, { tx: TX_TECIDO }));
      extras.push(malha(new Float32Array(haste), null, { tx: TX_TECIDO }));
      sombra(x, y, z, raio * 1.1);
    }
    function caixa(a, c, sx, sy, sz, rx, cor) {   // caixa girada em X (rx) e posicionada em c
      var cs = Math.cos(rx), sn = Math.sin(rx);
      function P(i, j, k) { var yy = j * sy, zz = k * sz; return [c[0] + i * sx, c[1] + yy * cs - zz * sn, c[2] + yy * sn + zz * cs]; }
      var f = [[[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1]], [[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]], [[-1, -1, 1], [-1, 1, 1], [1, 1, 1], [1, -1, 1]], [[1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, -1]], [[-1, -1, -1], [-1, 1, -1], [-1, 1, 1], [-1, -1, 1]], [[1, -1, 1], [1, 1, 1], [1, 1, -1], [1, -1, -1]]];
      f.forEach(function (q) { quadL(a, P.apply(null, q[0]), P.apply(null, q[1]), P.apply(null, q[2]), P.apply(null, q[3]), 0, 1, 0, Math.max(1, sz / 4), cor, .5); });
    }
    function espreguicadeira(p) {           // p: [x, y, z, direção]: assento + encosto inclinado + pés
      var x = p[0], y = p[1], z = p[2], rot = p[3] || 0, a = [], cs = Math.cos(rot), sn = Math.sin(rot), w = [1, 1, 1];
      var loc = []; caixa(loc, [0, 3, 0], 3, .35, 8, 0, w); caixa(loc, [0, 6.2, -10], 3, .35, 4.2, -.85, w);
      [[-2.6, -6.5], [2.6, -6.5], [-2.6, 6.5], [2.6, 6.5]].forEach(function (pe) { caixa(loc, [pe[0], 1.4, pe[1]], .35, 1.4, .35, 0, [.85, .85, .88]); });
      for (var i = 0; i < loc.length; i += 8) {   // gira em Y e leva para o lugar
        var lx = loc[i], lz = loc[i + 2]; loc[i] = x + lx * cs + lz * sn; loc[i + 1] += y; loc[i + 2] = z - lx * sn + lz * cs;
      }
      extras.push(malha(new Float32Array(loc), null, { tx: TX_RIPAS }));
      sombra(x, y, z - 2 * cs, 9);
    }
    var sombras = [];
    function sombra(x, y, z, r) { var a = [], c = [1, 1, 1]; [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { push(a, [x + q[0] * r, y + .35, z + q[1] * r * .8], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); }); sombras.push(a); }
    function anel(R, r) {                    // toro dourado com brilho assado; gira inteiro
      var a = [], N = 20, M = 8;
      function pt(i, j) {
        var u = i / N * Math.PI * 2, v = j / M * Math.PI * 2, nx = Math.cos(u) * Math.cos(v), ny = Math.sin(u) * Math.cos(v), nz = Math.sin(v);
        var l = Math.max(0, nx * .25 + ny * .75 + nz * .6), sp = Math.pow(l, 10) * .9;
        return { p: [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)], c: [.6 + .4 * l + sp, .45 + .38 * l + sp, .05 + .08 * l + sp * .7] };
      }
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) {
        var A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1);
        push(a, A.p, [0, 0], A.c); push(a, B.p, [0, 0], B.c); push(a, C.p, [0, 0], C.c); push(a, A.p, [0, 0], A.c); push(a, C.p, [0, 0], C.c); push(a, D.p, [0, 0], D.c);
      }
      return new Float32Array(a);
    }
    function ceu(raio) {                     // cúpula; as nuvens vêm de uma textura gerada num canvas
      var a = [], N = 24, M = 8;
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) {
        var q = function (ii, jj) { var u = ii / N * Math.PI * 2, v = jj / M * Math.PI / 2 * 1.05 - .05; return [[Math.cos(u) * Math.cos(v) * raio, Math.sin(v) * raio, Math.sin(u) * Math.cos(v) * raio], [ii / N * 3, jj / M]]; };
        var A = q(i, j), B = q(i + 1, j), C = q(i + 1, j + 1), D = q(i, j + 1), w = [1, 1, 1];
        push(a, A[0], A[1], w); push(a, B[0], B[1], w); push(a, C[0], C[1], w); push(a, A[0], A[1], w); push(a, C[0], C[1], w); push(a, D[0], D[1], w);
      }
      return new Float32Array(a);
    }
    function texCeu() {                      // azul forte e nuvens em faixas, como os céus pintados dos jogos da época
      return texCanvas(512, 256, function (x, w, h) {
        var g = x.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0, op.noite ? '#0b1640' : '#9ccaf5'); g.addColorStop(.12, op.noite ? '#0a1236' : '#2f62d8'); g.addColorStop(.45, op.noite ? '#060c28' : '#1236b4'); g.addColorStop(1, op.noite ? '#030716' : '#0a1e86');
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        var r = rnd(7);
        function tufo(cx, cy, s, al) {
          for (var k = 0; k < 9; k++) {
            var rx = cx + (r() - .5) * s * 3, ry = cy + (r() - .5) * s * .35, rr = s * (.35 + r() * .5);
            for (var wx = -w; wx <= w; wx += w) {
              x.save(); x.translate(rx + wx, ry); x.rotate(-.18); x.scale(2.4, .42);
              var rg = x.createRadialGradient(0, 0, 0, 0, 0, rr); rg.addColorStop(0, 'rgba(255,255,255,' + al + ')'); rg.addColorStop(.6, 'rgba(235,242,255,' + al * .55 + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)');
              x.fillStyle = rg; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.restore();
            }
          }
        }
        var al = op.noite ? .1 : .85;
        for (var i = 0; i < 90; i++) tufo(r() * w, h - Math.pow(r(), 1.2) * h * .9, 8 + r() * 24, al);
      }, true);
    }

    // ---- câmera e cena ----
    var cam = op.cam || { e: [150, 40, 350], c: [600, 30, 100] };
    var nevoa = op.noite ? [.04, .07, .2] : [.62, .8, .98];
    var tint = op.noite ? [.38, .45, .75] : [1, 1, 1];
    var ceuL = malha(ceu(4000), null, { ceu: 1 }); ceuL.tx = texCeu();
    var extras = [], anelL = malha(anel(3.8, .85), null), anelPos = op.anel || [cam.c[0] * .2 + cam.e[0] * .8, cam.e[1] - 2, cam.c[2] * .2 + cam.e[2] * .8];
    (op.palmeiras || []).forEach(palmeira);
    (op.guardasois || []).forEach(guardaSol);
    (op.cadeiras || []).forEach(espreguicadeira);
    sombra(anelPos[0], anelPos[1] - (op.anelAlt || 8), anelPos[2], 4);
    var sombraL = sombras.length ? malha(new Float32Array([].concat.apply([], sombras)), null, { tx: TX_SOMBRA, a: 'b' }) : null;
    var pronto = false;
    function carrega() {
      return fetch(base + 'praia/cena.json').then(function (r) { if (!r.ok) throw new Error('sem cena'); return r.json(); }).then(function (meta) {
        return fetch(base + 'praia/cena.bin').then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
          meta.lotes.forEach(function (l) {
            // só os triângulos perto da câmera (o resto da fase fica longe e flutuando no horizonte)
            var src = new Float32Array(buf, l.off, l.n * 5), arr = new Float32Array(l.n * 8), n = 0, R2 = Math.pow(op.raio || 1600, 2);
            for (var tr = 0; tr < l.n / 3; tr++) {
              var o = tr * 15, mx = (src[o] + src[o + 5] + src[o + 10]) / 3 - cam.e[0], mz = (src[o + 2] + src[o + 7] + src[o + 12]) / 3 - cam.e[2];
              if (mx * mx + mz * mz > R2 || (src[o + 1] + src[o + 6] + src[o + 11]) / 3 > cam.e[1] + (op.teto || 260)) continue;
              for (var v = 0; v < 3; v++) { arr.set(src.subarray(o + v * 5, o + v * 5 + 5), n * 8); arr[n * 8 + 5] = tint[0]; arr[n * 8 + 6] = tint[1]; arr[n * 8 + 7] = tint[2]; n++; }
            }
            if (!n) return; arr = arr.subarray(0, n * 8);
            var agua = /los_wt|m128_sand0|m128_wave|m128_cos019|sea3_(8|9|10)/.test(l.tex) ? 1 : 0;
            if (!l.tex) return;   // sem textura: paredes invisíveis de colisão
            lotes.push(malha(arr, textura(base + 'emerald/' + l.tex), { a: l.a, agua: agua }));
          });
          // mar aberto: o modelo só tem a água em volta das ilhas; um plano grande e ladrilhado fecha o horizonte
          var mY = op.mar != null ? op.mar : -10, S = 9000, k = S / 90, cx = cam.e[0], cz = cam.e[2], mc = [tint[0] * .9, tint[1] * .95, tint[2]];
          var mar = [];
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { push(mar, [cx + q[0] * S, mY, cz + q[1] * S], [q[0] * k, q[1] * k], mc); });
          lotes.unshift(malha(new Float32Array(mar), textura(base + 'emerald/los_wt00.png'), { agua: 1 }));
          lotes.sort(function (a, b) { return (a.a === 'b') - (b.a === 'b'); });
          pronto = true;
        });
      });
    }
    var ok = carrega().catch(function (e) { if (op.onErro) op.onErro(e); });

    function desenha(l, m, t, uo) {
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
      gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(L.t); gl.vertexAttribPointer(L.t, 2, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(L.c); gl.vertexAttribPointer(L.c, 3, gl.FLOAT, false, 32, 20);
      gl.uniformMatrix4fv(L.m, false, m);
      var tx = l.tx || l.tex; gl.uniform1f(L.ut, tx ? 1 : 0); if (tx) gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform2fv(L.uo, uo || [0, 0]);
      gl.uniform1f(L.ua, l.a === 'b' ? .02 : .5);
      gl.drawArrays(gl.TRIANGLES, 0, l.n);
    }
    function quadro(ms) {
      var t = ms / 1000, W = cv.width, H = cv.height;
      gl.viewport(0, 0, W, H); gl.clearColor(nevoa[0], nevoa[1], nevoa[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var P, V;
      if (op.topo) { var bb = op.topo; P = ortho(bb[2], bb[2] * H / W, 1, 5000); V = look([bb[0], 3000, bb[1]], [bb[0], 0, bb[1] + .001]); }
      else {
        var sw = op.balanco === false ? 0 : 1, e = [cam.e[0] + Math.sin(t * .13) * 6 * sw, cam.e[1] + Math.sin(t * .21) * 1.5 * sw, cam.e[2] + Math.cos(t * .11) * 6 * sw];
        P = persp((op.fov || 55) * Math.PI / 180, W / H, 2, 6000); V = look(e, cam.c);
      }
      var PV = mul(P, V);
      gl.uniform3fv(L.nc, nevoa); gl.uniform2fv(L.nf, op.topo ? [1e5, 2e5] : [op.nevoa || 900, 4200]);
      // céu acompanha a câmera, sem profundidade
      gl.depthMask(false); gl.uniform2fv(L.nf, [1e5, 2e5]);
      var Vs = V.slice(); Vs[12] = Vs[13] = Vs[14] = 0; desenha(ceuL, mul(P, Vs), t, [t * .002, 0]);
      gl.depthMask(true); gl.uniform2fv(L.nf, op.topo ? [1e5, 2e5] : [op.nevoa || 900, 4200]);
      var blend = false;
      lotes.forEach(function (l) {
        if (l.a === 'b' && !blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); blend = true; }
        desenha(l, PV, t, l.agua ? [Math.sin(t * .5) * .03 + t * .02, Math.cos(t * .4) * .03] : null);
      });
      gl.disable(gl.BLEND); gl.depthMask(true);
      extras.forEach(function (l) { desenha(l, PV, t); });
      if (sombraL) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); desenha(sombraL, PV, t); gl.disable(gl.BLEND); gl.depthMask(true); }
      // anel girando e flutuando
      var ay = anelPos[1] + Math.sin(t * 2.2) * .6, rs = t * 2.6, c = Math.cos(rs), s = Math.sin(rs);
      var M = new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, anelPos[0], ay, anelPos[2], 1]);
      desenha(anelL, mul(PV, M), t);
    }
    return { quadro: quadro, pronto: function () { return pronto; }, carregou: ok, cam: cam, gl: gl };
  }
