  // ===== TEMA PRAIA: cenário 3D em WebGL =====
  // Duas origens de cenário: o resort autoral de 22e-resort-cena.js (op.gerar, tudo feito por código) ou, só
  // localmente, um modelo em local-assets/praia (cena.bin + cena.json) com texturas em local-assets/emerald.
  // Desenho: lotes com textura e cor por vértice (luz já "assada"), névoa até o céu, água com UV rolando, e por cima:
  // céu que acompanha a hora do dia (amanhecer, dia, pôr do sol, noite), sol/lua com reflexo na água e brilho de
  // lente, objetos animados (gaivotas, golfinhos, barco, bandeiras), luzes à noite, câmera com parallax do mouse
  // e um enquadramento por aba, e o anel que reage às batidas.
  // Primeira parte: abre o WebGL e só PEDE a compilação dos shaders, sem perguntar o resultado (perguntar trava a página
  // até acabar). O navegador compila em outra thread; pronto() avisa quando dá para usar. Sem a extensão, pronto() é
  // sempre verdadeiro e a espera acontece em confere(), já com o app na tela
  function praiaPrepara(cv, op) {
    op = op || {};
    var gl = cv.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: !!op.preserve });
    if (!gl) return null;
    // vento: uw = (tempo, amplitude, frequência). Amplitude > 0 balança tudo junto (folhas); < 0 balança em
    // proporção ao u da textura (bandeiras: u 0 preso no mastro, 1 na ponta)
    var vs = 'attribute vec3 p;attribute vec2 t;attribute vec3 c;uniform mat4 m;uniform vec2 uo;uniform vec3 uw;varying vec2 vt;varying vec3 vc,vw;varying float vd,vy;' +
      'void main(){vec3 q=p;if(uw.y!=0.){float a=uw.y>0.?uw.y:-uw.y*t.x,ph=uw.x*uw.z+p.x*.07+p.z*.05-t.x*2.5*step(uw.y,0.);' +
      'q.x+=sin(ph)*a;q.z+=cos(ph*1.3)*a*.6;q.y+=sin(ph*1.7)*a*.35;}vec4 o=m*vec4(q,1.);gl_Position=o;vt=t+uo;vc=c;vd=o.w;vy=p.y;vw=p;}';
    // ul: luz do horário (multiplica); ue: 1 = luz própria (janelas acesas, céu, brilhos); uk: cor/alfa extra
    // uy: passada do espelho (descarta o que está abaixo da água); ur: lago com o reflexo da passada espelhada (s2)
    var fs = 'precision mediump float;uniform sampler2D s,s2;uniform float ut,ua,ue,uy,ur;uniform vec3 nc,ul,ucam,usol;uniform vec2 nf,ures;uniform vec4 uk;varying vec2 vt;varying vec3 vc,vw;varying float vd,vy;' +
      'void main(){if(uy>.5&&vy<-.3)discard;vec4 k=ut>.5?texture2D(s,vt):vec4(1.);k*=uk;k.rgb*=vc*mix(ul,vec3(1.),ue);if(k.a<ua)discard;' +
      // lago: reflexo com Fresnel (mais espelho olhando rente, mais transparente de cima) e brilho do sol na superfície
      'if(ur>.5){vec2 rp=vec2(sin(vt.y*37.+vt.x*9.),cos(vt.x*31.+vt.y*5.));vec3 V=normalize(ucam-vw);rp*=smoothstep(5.,22.,7000.*max(V.y,0.)/max(vd,1.));vec2 sc=gl_FragCoord.xy/ures+rp*.004;' +
      'float fr=.18+.8*pow(1.-max(V.y,0.),3.);k.rgb=mix(k.rgb,texture2D(s2,sc).rgb*ul,fr);k.a=max(k.a,.55+fr*.45);' +
      'vec2 rl=vec2(sin(vt.y*9.+vt.x*3.),cos(vt.x*8.-vt.y*4.));vec3 N=normalize(vec3(rp.x*.06+rl.x*.025,1.,rp.y*.06+rl.y*.025));float sp=pow(max(dot(reflect(-V,N),usol),0.),180.);k.rgb+=vec3(1.,.97,.88)*sp*.9;}' +
      'float f=clamp((vd-nf.x)/(nf.y-nf.x),0.,1.);gl_FragColor=vec4(mix(k.rgb,nc,f*f*(1.-ue*.6)),k.a);}';
    var ext = gl.getExtension('KHR_parallel_shader_compile'), pedidos = [];
    function sh(tp, src) { var s = gl.createShader(tp); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function pede(v, f) { var p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); pedidos.push({ p: p, s: [a, b] }); return p; }
    var o = { gl: gl, pr: pede(vs, fs) };
    if (op.pos && gl.getExtension('WEBGL_depth_texture')) {
      var vq = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
      var fB = 'precision mediump float;uniform sampler2D s;uniform vec2 d;varying vec2 v;void main(){vec4 c=texture2D(s,v)*.227;' +
        'c+=(texture2D(s,v+d*1.38)+texture2D(s,v-d*1.38))*.316;c+=(texture2D(s,v+d*3.23)+texture2D(s,v-d*3.23))*.07;gl_FragColor=c;}';
      // FXAA simplificado: a cena no framebuffer não tem o antisserrilhado do navegador, então suaviza as bordas aqui
      var fC = 'precision mediump float;uniform sampler2D s,z,b;uniform vec4 k;uniform vec2 nf,px;varying vec2 v;' +
        'float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}' +
        'vec3 fxaa(){vec3 cM=texture2D(s,v).rgb,cNW=texture2D(s,v+vec2(-1.,-1.)*px).rgb,cNE=texture2D(s,v+vec2(1.,-1.)*px).rgb,cSW=texture2D(s,v+vec2(-1.,1.)*px).rgb,cSE=texture2D(s,v+vec2(1.,1.)*px).rgb;' +
        'float lM=lu(cM),lNW=lu(cNW),lNE=lu(cNE),lSW=lu(cSW),lSE=lu(cSE),mn=min(lM,min(min(lNW,lNE),min(lSW,lSE))),mx=max(lM,max(max(lNW,lNE),max(lSW,lSE)));' +
        'if(mx-mn<max(.04,mx*.12))return cM;vec2 d=vec2(-((lNW+lNE)-(lSW+lSE)),(lNW+lSW)-(lNE+lSE));float r=max((lNW+lNE+lSW+lSE)*.03,.008);' +
        'd=clamp(d/(min(abs(d.x),abs(d.y))+r),-8.,8.)*px;vec3 a=.5*(texture2D(s,v-d*.17).rgb+texture2D(s,v+d*.17).rgb),b2=a*.5+.25*(texture2D(s,v-d*.5).rgb+texture2D(s,v+d*.5).rgb);' +
        'float lb=lu(b2);return(lb<mn||lb>mx)?a:b2;}' +
        'void main(){vec3 c=fxaa(),bl=texture2D(b,v).rgb;' +
        'float d=texture2D(z,v).r*2.-1.,li=2.*nf.x*nf.y/(nf.y+nf.x-d*(nf.y-nf.x));c=mix(c,bl,smoothstep(k.x,k.y,li)*k.z);' +
        'c+=max(bl-vec3(.72),0.)*k.w;gl_FragColor=vec4(c,1.);}';
      o.pB = pede(vq, fB); o.pC = pede(vq, fC);
    }
    o.pronto = function () { return !ext || pedidos.every(function (q) { return gl.getProgramParameter(q.p, ext.COMPLETION_STATUS_KHR); }); };
    o.confere = function () {
      pedidos.forEach(function (q) {
        if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(q.p) || q.s.map(function (s) { return gl.getShaderInfoLog(s); }).join(' '));
      });
    };
    return o;
  }
  // Segunda parte, com os shaders prontos: monta o cenário. As consultas aos programas ficam todas aqui no começo:
  // depois de enviar o mapa para a placa, qualquer pergunta a ela esperaria a fila inteira e travaria a página
  function praiaCena(cv, base, op, prep) {
    op = op || {}; prep = prep || praiaPrepara(cv, op);
    if (!prep) return null;
    var gl = prep.gl, pr = prep.pr, pB = prep.pB, pC = prep.pC;
    prep.confere(); gl.useProgram(pr);
    var L = {}; ['p', 't', 'c'].forEach(function (k) { L[k] = gl.getAttribLocation(pr, k); });
    ['m', 'uo', 'uw', 's', 's2', 'ut', 'ua', 'ue', 'uy', 'ur', 'nc', 'ul', 'ucam', 'usol', 'nf', 'ures', 'uk'].forEach(function (k) { L[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1i(L.s2, 1);
    var lB = null, lC = null;
    if (pB) {
      lB = { p: gl.getAttribLocation(pB, 'p'), s: gl.getUniformLocation(pB, 's'), d: gl.getUniformLocation(pB, 'd') };
      lC = { p: gl.getAttribLocation(pC, 'p'), s: gl.getUniformLocation(pC, 's'), z: gl.getUniformLocation(pC, 'z'), b: gl.getUniformLocation(pC, 'b'), k: gl.getUniformLocation(pC, 'k'), nf: gl.getUniformLocation(pC, 'nf'), px: gl.getUniformLocation(pC, 'px') };
    }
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
    // matriz de modelo: posição, giro em Y (yaw), inclinação em X (pitch) e Z (roll), escala
    function modelo(x, y, z, yaw, pitch, roll, s) {
      s = s || 1; var a = yaw || 0, b = pitch || 0, g = roll || 0;
      var T = new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, x, y, z, 1]);
      var Ry = new Float32Array([Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1]);
      var Rx = new Float32Array([1, 0, 0, 0, 0, Math.cos(b), Math.sin(b), 0, 0, -Math.sin(b), Math.cos(b), 0, 0, 0, 0, 1]);
      var Rz = new Float32Array([Math.cos(g), Math.sin(g), 0, 0, -Math.sin(g), Math.cos(g), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      return mul(T, mul(Ry, mul(Rx, Rz)));
    }

    // ---- malhas: [x,y,z,u,v,r,g,b] por vértice ----
    var lotes = [], texCache = {};
    function malha(arr, tex, extra) {
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, extra && extra.dinamica ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      var l = { buf: b, n: arr.length / 8, tex: tex || null, a: 'o', agua: 0, mat: null }; for (var k in extra || {}) l[k] = extra[k]; return l;
    }
    function atualiza(l, arr) { gl.bindBuffer(gl.ARRAY_BUFFER, l.buf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW); l.n = arr.length / 8; }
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
      var c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d', { willReadFrequently: true }), w, h);
      var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      var wr = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE;   // repete 'x': ladrilha só na horizontal
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repete === 'x' ? gl.CLAMP_TO_EDGE : wr);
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
      extras.push(malha(new Float32Array(fo), null, { tx: TX_FOLHA, vento: .45, freq: 1.4 }));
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
    function sombra(x, y, z, r) {
      var a = [], c = [1, 1, 1];
      if (op.chaoSombra) {   // retalho 6x6 colado no chão (a sombra plana era cortada pelo morro)
        var N = 6, pt = function (i, j) { var u = i / N, v = j / N, px = x + (u * 2 - 1) * r, pz = z + (v * 2 - 1) * r * .8; return [[px, op.chaoSombra(px, pz) + .3, pz], [u, v]]; };
        for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j), pt(i + 1, j + 1), pt(i, j + 1)].forEach(function (q) { push(a, q[0], q[1], c); });
        sombras.push(a); return;
      }
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { push(a, [x + q[0] * r, y + .35, z + q[1] * r * .8], [(q[0] + 1) / 2, (q[1] + 1) / 2], c); }); sombras.push(a); }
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
    // ---- céu que acompanha a hora do dia ----
    function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
    // hora, topo, meio, horizonte, nuvens, névoa, luz da cena, noite (0 dia .. 1 noite)
    var NOITE = ['#020615', '#071440', '#16306a', '#3a4878', [.05, .08, .18], [.3, .36, .6], 1];
    var DIA = ['#0a1e86', '#1236b4', '#9ccaf5', '#ffffff', [.62, .8, .98], [1, 1, 1], 0];
    var FASES = [[0].concat(NOITE), [5.2].concat(NOITE),
      [6.4, '#26357f', '#b06d96', '#ffb07a', '#ffd6c0', [.86, .64, .58], [.86, .74, .7], .25],
      [8].concat(DIA), [16].concat(DIA),
      [17.4, '#17349a', '#5f74cc', '#ffd58f', '#fff1d8', [.95, .82, .62], [1.04, .9, .74], 0],
      [18.4, '#2a2270', '#a8487e', '#ff8a3c', '#ffb990', [.92, .52, .42], [.88, .64, .58], .35],
      [19.4].concat(NOITE), [24].concat(NOITE)];
    // céu de dia próprio do cenário (no Aero: azul-ciano limpo, estilo Vista)
    if (op.ceuNoite) FASES.forEach(function (f) { if (f[7] === 1) { for (var k = 0; k < 4; k++) f[k + 1] = op.ceuNoite[k]; if (op.ceuNoite[4]) { f[5] = op.ceuNoite[4]; f[6] = op.ceuNoite[5]; } } });
    if (op.ceuDia) FASES.forEach(function (f) { if (f[0] === 8 || f[0] === 16) for (var k = 0; k < 4; k++) f[k + 1] = op.ceuDia[k]; });
    function lerp(a, b, f) { return a.map(function (v, i) { return v + (b[i] - v) * f; }); }
    function fase(h) {
      for (var i = 0; i < FASES.length - 1; i++) if (h >= FASES[i][0] && h <= FASES[i + 1][0]) {
        var A = FASES[i], B = FASES[i + 1], f = (h - A[0]) / ((B[0] - A[0]) || 1); f = f * f * (3 - 2 * f);
        return { topo: lerp(hex(A[1]), hex(B[1]), f), meio: lerp(hex(A[2]), hex(B[2]), f), hor: lerp(hex(A[3]), hex(B[3]), f), nuvem: lerp(hex(A[4]), hex(B[4]), f),
          nevoa: lerp(A[5], B[5], f), luz: lerp(A[6], B[6], f), noite: A[7] + (B[7] - A[7]) * f };
      }
      return fase(0);
    }
    function css(c, a) { return 'rgba(' + Math.round(c[0] * 255) + ',' + Math.round(c[1] * 255) + ',' + Math.round(c[2] * 255) + ',' + (a == null ? 1 : a) + ')'; }
    function ceu(raio) {                     // cúpula; as nuvens e as estrelas vêm da textura
      var a = [], N = 24, M = 8;
      for (var i = 0; i < N; i++) for (var j = 0; j < M; j++) {
        var q = function (ii, jj) { var u = ii / N * Math.PI * 2, v = jj / M * Math.PI / 2 * 1.05 - .05; return [[Math.cos(u) * Math.cos(v) * raio, Math.sin(v) * raio, Math.sin(u) * Math.cos(v) * raio], [ii / N * 3, jj / M]]; };
        var A = q(i, j), B = q(i + 1, j), C = q(i + 1, j + 1), D = q(i, j + 1), w = [1, 1, 1];
        push(a, A[0], A[1], w); push(a, B[0], B[1], w); push(a, C[0], C[1], w); push(a, A[0], A[1], w); push(a, C[0], C[1], w); push(a, D[0], D[1], w);
      }
      return new Float32Array(a);
    }
    function texCeu(F) {                     // degradê da fase, nuvens em faixas na cor da hora e estrelas à noite
      return texCanvas(512, 256, function (x, w, h) {
        var g = x.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0, css(F.hor)); g.addColorStop(.16, css(lerp(F.hor, F.meio, .7))); g.addColorStop(.45, css(F.meio)); g.addColorStop(1, css(F.topo));
        x.fillStyle = g; x.fillRect(0, 0, w, h);
        var r = rnd(7);
        if (F.noite > .05) for (var e = 0; e < 260; e++) { var sy = r() * h * .9, br = r(); x.fillStyle = 'rgba(255,255,240,' + (F.noite * (.3 + br * .7) * (sy / h)).toFixed(3) + ')'; x.fillRect(r() * w, h - sy, br > .92 ? 2 : 1, br > .92 ? 2 : 1); }
        r = rnd(7);
        function tufo(cx, cy, s, al) {
          for (var k = 0; k < 9; k++) {
            var rx = cx + (r() - .5) * s * 3, ry = cy + (r() - .5) * s * .35, rr = s * (.35 + r() * .5);
            for (var wx = -w; wx <= w; wx += w) {
              x.save(); x.translate(rx + wx, ry); x.rotate(-.18); x.scale(2.4, .42);
              var rg = x.createRadialGradient(0, 0, 0, 0, 0, rr); rg.addColorStop(0, css(F.nuvem, al)); rg.addColorStop(.6, css(lerp(F.nuvem, F.meio, .15), al * .55)); rg.addColorStop(1, css(F.nuvem, 0));
              x.fillStyle = rg; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); x.restore();
            }
          }
        }
        var al = .85 - F.noite * .6;
        if (op.ceuFofo) {                    // cúmulos fofos: topo branco e base azulada, concentrados perto do horizonte
          for (var i2 = 0; i2 < 34; i2++) {
            var cx = r() * w, cy = h - (8 + Math.pow(r(), 1.5) * h * .55), s = 10 + r() * 16;
            for (var wx2 = -w; wx2 <= w; wx2 += w) for (var k2 = 0; k2 < 7; k2++) {
              var px = cx + wx2 + (r() - .5) * s * 2.6, py = cy - Math.abs(r() - .5) * s * 1.1, rr = s * (.45 + r() * .4);
              var g2 = x.createRadialGradient(px - rr * .2, py - rr * .35, rr * .1, px, py, rr);
              g2.addColorStop(0, css(F.nuvem, al)); g2.addColorStop(.7, css(lerp(F.nuvem, F.meio, .25), al * .9)); g2.addColorStop(1, css(F.nuvem, 0));
              x.fillStyle = g2; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill();
            }
          }
        } else for (var i = 0; i < 90; i++) tufo(r() * w, h - Math.pow(r(), 1.2) * h * .9, 8 + r() * 24, al);
      }, true);
    }
    // sprites: disco do sol com halo, lua, brilho de lente, reflexo cintilante e luz de lâmpada
    var TX_SOL = texCanvas(64, 64, function (x, w, h) {
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.16, 'rgba(255,255,240,1)'); g.addColorStop(.24, 'rgba(255,240,200,.55)'); g.addColorStop(.6, 'rgba(255,220,160,.12)'); g.addColorStop(1, 'rgba(255,200,140,0)');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false);
    var TX_LUA = texCanvas(64, 64, function (x, w, h) {
      var g = x.createRadialGradient(32, 32, 10, 32, 32, 32); g.addColorStop(0, 'rgba(200,215,255,.35)'); g.addColorStop(1, 'rgba(200,215,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#eef2ff'; x.beginPath(); x.arc(32, 32, 11, 0, 7); x.fill();
      x.fillStyle = 'rgba(150,160,190,.5)'; [[28, 29, 3], [36, 35, 2.4], [33, 26, 1.6], [27, 37, 1.8]].forEach(function (c) { x.beginPath(); x.arc(c[0], c[1], c[2], 0, 7); x.fill(); });
    }, false);
    var TX_DISCO = texCanvas(32, 32, function (x, w, h) { var g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var TX_ARO = texCanvas(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 18, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,255,255,.5)'); g.addColorStop(.8, 'rgba(255,255,255,.15)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, false);
    var TX_BRILHO = texCanvas(64, 128, function (x, w, h) {
      var r = rnd(9); x.clearRect(0, 0, w, h);
      for (var i = 0; i < 140; i++) { var px = w / 2 + (r() - .5) * w * Math.pow(r(), .5), py = r() * h, a = r(); x.fillStyle = 'rgba(255,255,255,' + (a * .9).toFixed(2) + ')'; x.fillRect(px, py, 2 + r() * 6, 1 + r() * 1.5); }
      var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.25, 'rgba(0,0,0,0)'); g.addColorStop(.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, true);
    var TX_ARCO = op.arcoIris ? texCanvas(256, 128, function (x, w, h) {
      var cores = ['#ff3030', '#ff9a20', '#fff040', '#40e060', '#30a0ff', '#6040ff', '#b040ff'];
      x.lineWidth = 3.2; cores.forEach(function (c, i) { x.strokeStyle = c; x.globalAlpha = .9; x.beginPath(); x.arc(w / 2, h, h - 8 - i * 3.2, Math.PI, 0); x.stroke(); });
      x.globalCompositeOperation = 'destination-out'; var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    }, false) : null;
    var TX_FACHO = texCanvas(64, 32, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,250,210,.8)'); g.addColorStop(1, 'rgba(255,250,210,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      var v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.5, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,1)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = v; x.fillRect(0, 0, w, h);
    }, false);

    // ---- câmera: enquadramento por aba, transição suave, balanço e parallax do mouse ----
    var cam = op.cam || { e: [150, 40, 350], c: [600, 30, 100] };
    var tomadas = op.tomadas || {}, camDe = { e: cam.e.slice(), c: cam.c.slice() }, camPara = camDe, camT0 = -1e9, camAgora = camDe, camArco = 0;
    // a câmera não atravessa o relevo: o voo entre abas sobe em arco o bastante para passar por cima dos morros,
    // e em todo quadro o olho fica pelo menos FOLGA acima do chão (balanço e mouse incluídos)
    var FOLGA = 4;
    function chao(x, z) { return mundo && mundo.altura ? mundo.altura(x, z) : -1e9; }
    var AGUA = op.nivelAgua != null ? op.nivelAgua + 1.5 - FOLGA : -1e9;   // sobre um lago o chão é o fundo: a câmera também não mergulha
    // o chão "em volta" do olho: embaixo, à frente (para onde olha) e dos lados; numa encosta, o morro logo à frente
    // é o que entraria na tela, não o ponto exatamente embaixo
    function chaoPerto(x, z, fx, fz) {
      var h = chao(x, z), l = Math.hypot(fx, fz) || 1; fx /= l; fz /= l;
      [[6, 0], [12, 0], [3, 5], [3, -5]].forEach(function (d) { h = Math.max(h, chao(x + fx * d[0] - fz * d[1], z + fz * d[0] + fx * d[1]) - d[0] * .25); });
      return h;
    }
    function arcoVoo(a, b) {
      var lift = 0;
      for (var k = 1; k < 24; k++) {
        var s = k / 24, f = s * s * (3 - 2 * s), x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f;
        var falta = Math.max(chaoPerto(x, z, b[0] - a[0], b[2] - a[2]), AGUA) + FOLGA + 4 - y; if (falta > 0) lift = Math.max(lift, falta / Math.sin(Math.PI * s));
      }
      return lift;
    }
    var mouse = [0, 0], mouseS = [0, 0];
    function tomada(nome) {
      var t = tomadas[nome]; if (!t) return;
      camDe = { e: camAgora.e.slice(), c: camAgora.c.slice() }; camPara = t; camT0 = performance.now() / 1000; camArco = arcoVoo(camDe.e, t.e);
    }
    var hdir = (function () { var d = [cam.c[0] - cam.e[0], cam.c[2] - cam.e[2]], l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; })();
    // sol e lua um pouco à esquerda do enquadramento principal, para o brilho de lente e o reflexo aparecerem
    var astroXZ = (function () { var esq = [hdir[1], -hdir[0]], v = [hdir[0] + esq[0] * .75, hdir[1] + esq[1] * .75], l = Math.hypot(v[0], v[1]); return [v[0] / l, v[1] / l]; })();

    // ---- cena ----
    var tint = [1, 1, 1];
    var horaFixa = op.hora, F = null, horaTex = -99, ceuTx = null, mapaHora = null, tom = null;
    function hsv(h) { var k = function (n) { var x = (n + h * 6) % 6; return 1 - Math.max(0, Math.min(1, Math.min(x, 4 - x))); }; return [k(5), k(3), k(1)]; }
    // céu tingido de leve pela cor do tema (só a textura; os astros ficam com a cor deles)
    function tingeFase(F0) {
      if (!tom || tom.ciclo) return F0;
      var o = {}; for (var k in F0) o[k] = F0[k];
      ['topo', 'meio', 'hor', 'nuvem'].forEach(function (c) { o[c] = F0[c].map(function (v, i) { return Math.min(1, v * (1 - tom.k * .6 + tom.k * .6 * tom.cor[i]) * (tom.brilho || 1)); }); });
      return o;
    }
    var ceuL = malha(ceu(4000), null, { ceu: 1 });
    var extras = [], moveis = [], dinamicos = [], luzes = [], fachos = [];
    var anelL = op.orbe ? malha(op.orbe(), null) : malha(anel(3.8, .85), null), anelPos = op.anel || [cam.c[0] * .2 + cam.e[0] * .8, cam.e[1] - 2, cam.c[2] * .2 + cam.e[2] * .8];
    (op.palmeiras || []).forEach(palmeira);
    (op.guardasois || []).forEach(guardaSol);
    (op.cadeiras || []).forEach(espreguicadeira);
    sombra(anelPos[0], anelPos[1] - (op.anelAlt || 8), anelPos[2], 4);
    var mundo = null;
    // cenário autoral: um gerador (22e) monta terreno, água, prédios e bichos aqui mesmo, sem baixar nada
    if (op.gerar) mundo = op.gerar({ malha: malha, atualiza: atualiza, texCanvas: texCanvas, triL: triL, quadL: quadL, push: push, rnd: rnd, tint: tint, lotes: lotes, extras: extras,
      palmeira: palmeira, guardaSol: guardaSol, espreguicadeira: espreguicadeira, sombra: sombra, caixa: caixa, modelo: modelo, gl: gl, op: op,
      movel: function (l, fn) { moveis.push({ l: l, fn: fn }); },
      dinamico: function (fn, extra) { var l = malha(new Float32Array(8), null, Object.assign({ dinamica: 1 }, extra || {})); dinamicos.push({ l: l, fn: fn }); return l; },
      luz: function (p, cor, tam) { luzes.push({ p: p, cor: cor || [1, .85, .5], tam: tam || 6 }); },
      farol: function (p, alcance) { fachos.push({ p: p, r: alcance || 420 }); } }) || null;
    // alturas relativas ao chão: a câmera e os enquadramentos ficam a tantas unidades acima do relevo gerado
    if (op.relativo && mundo && mundo.altura) {
      var sobe = function (v) { return [v[0], v[1] + mundo.altura(v[0], v[2]), v[2]]; };
      Object.keys(tomadas).forEach(function (k) { tomadas[k] = { e: sobe(tomadas[k].e), c: sobe(tomadas[k].c) }; });
      cam = { e: sobe(cam.e), c: sobe(cam.c) }; camDe = camPara = camAgora = { e: cam.e.slice(), c: cam.c.slice() };
      anelPos = sobe(anelPos); if (op.aneisAte) op.aneisAte = sobe(op.aneisAte);
    }
    var sombraL = sombras.length ? malha(new Float32Array([].concat.apply([], sombras)), null, { tx: TX_SOMBRA, a: 'b' }) : null;
    var spriteL = malha(new Float32Array(8), null, { dinamica: 1 });   // reaproveitado para sol, lua, reflexo, brilhos e lente

    // anel: reage às batidas (gira rápido e pula, com faíscas) e ganha companheiros conforme o banco de horas
    var anelGiro = 0, anelPulo = 0, faiscas = [], aneisExtra = 0, aneisAlvo = 0;
    function evento(tipo) {
      var n = tipo === 'jornada' ? 26 : 12; anelGiro += tipo === 'jornada' ? 40 : 22; anelPulo = 1;
      var t = performance.now() / 1000;
      for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; faiscas.push({ t0: t, a: a, v: 8 + Math.random() * 10, s: tipo === 'jornada' ? 1.6 : 1 }); }
    }
    function saldo(min) { aneisAlvo = Math.max(0, Math.min(10, Math.floor((min || 0) / 60))); }

    var pronto = false;
    function carrega() {
      if (op.gerar) { pronto = true; return Promise.resolve(); }
      return fetch(base + 'praia/cena.json').then(function (r) { if (!r.ok) throw new Error('sem cena'); return r.json(); }).then(function (meta) {
        return fetch(base + 'praia/cena.bin').then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
          meta.lotes.forEach(function (l) {
            // só os triângulos perto da câmera (o resto da fase fica longe e flutuando no horizonte)
            var src = new Float32Array(buf, l.off, l.n * 5), arr = new Float32Array(l.n * 8), n = 0, R2 = Math.pow(op.raio || 1600, 2);
            for (var tr = 0; tr < l.n / 3; tr++) {
              var o = tr * 15, mx = (src[o] + src[o + 5] + src[o + 10]) / 3 - cam.e[0], mz = (src[o + 2] + src[o + 7] + src[o + 12]) / 3 - cam.e[2];
              if (mx * mx + mz * mz > R2 || (src[o + 1] + src[o + 6] + src[o + 11]) / 3 > cam.e[1] + (op.teto || 260)) continue;
              for (var v = 0; v < 3; v++) { arr.set(src.subarray(o + v * 5, o + v * 5 + 5), n * 8); arr[n * 8 + 5] = 1; arr[n * 8 + 6] = 1; arr[n * 8 + 7] = 1; n++; }
            }
            if (!n || !l.tex) return; arr = arr.subarray(0, n * 8);   // sem textura: paredes invisíveis de colisão
            var agua = /los_wt|m128_sand0|m128_wave|m128_cos019|sea3_(8|9|10)/.test(l.tex) ? 1 : 0;
            lotes.push(malha(arr, textura(base + 'emerald/' + l.tex), { a: l.a, agua: agua }));
          });
          // mar aberto: o modelo só tem a água em volta das ilhas; um plano grande e ladrilhado fecha o horizonte
          var mY = op.mar != null ? op.mar : -10, S = 9000, k = S / 90, cx = cam.e[0], cz = cam.e[2], mar = [];
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (q) { push(mar, [cx + q[0] * S, mY, cz + q[1] * S], [q[0] * k, q[1] * k], [.9, .95, 1]); });
          lotes.unshift(malha(new Float32Array(mar), textura(base + 'emerald/los_wt00.png'), { agua: 1 }));
          lotes.sort(function (a, b) { return (a.a === 'b') - (b.a === 'b'); });
          pronto = true;
        });
      });
    }
    var ok = carrega().catch(function (e) { if (op.onErro) op.onErro(e); });

    // ---- desenho ----
    var BRANCO = [1, 1, 1, 1];
    function desenha(l, m, t, uo, cor, tx) {
      gl.bindBuffer(gl.ARRAY_BUFFER, l.buf);
      gl.enableVertexAttribArray(L.p); gl.vertexAttribPointer(L.p, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(L.t); gl.vertexAttribPointer(L.t, 2, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(L.c); gl.vertexAttribPointer(L.c, 3, gl.FLOAT, false, 32, 20);
      gl.uniformMatrix4fv(L.m, false, m);
      tx = tx || l.tx || l.tex; gl.uniform1f(L.ut, tx ? 1 : 0); if (tx) gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.uniform2fv(L.uo, uo || [0, 0]);
      gl.uniform3fv(L.uw, [t, l.vento || 0, l.freq || 1.6]);
      gl.uniform4fv(L.uk, cor || l.uk || BRANCO);
      gl.uniform1f(L.ua, l.a === 'b' || l.a === 'add' ? .01 : .5);
      gl.uniform1f(L.ue, l.ue || 0);
      var refl = l.refl && pos && pos.tx.r; gl.uniform1f(L.ur, refl ? 1 : 0);
      if (refl) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pos.tx.r); gl.activeTexture(gl.TEXTURE0); gl.uniform2fv(L.ures, [cv.width, cv.height]); }
      gl.drawArrays(gl.TRIANGLES, 0, l.n);
    }
    var sprBuf = [];
    function sprite(c, rx, ux, s, sy) {      // quadrado centrado em c, nos eixos rx/ux (já em mundo)
      sy = sy || s;
      var P = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      P.forEach(function (q) { sprBuf.push(c[0] + rx[0] * q[0] * s + ux[0] * q[1] * sy, c[1] + rx[1] * q[0] * s + ux[1] * q[1] * sy, c[2] + rx[2] * q[0] * s + ux[2] * q[1] * sy, (q[0] + 1) / 2, (q[1] + 1) / 2, 1, 1, 1); });
    }
    function desenhaSprites(m, tx, cor, modo, ue) {
      if (!sprBuf.length) return;
      atualiza(spriteL, new Float32Array(sprBuf)); sprBuf = [];
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, modo === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      spriteL.a = 'add'; spriteL.ue = ue == null ? 1 : ue; desenha(spriteL, m, 0, null, cor, tx);
      gl.disable(gl.BLEND);
    }
    function sstep(a, b, x) { var f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f); }

    function quadro(ms) {
      var t = ms / 1000, agora = performance.now() / 1000, W = cv.width, H = cv.height;
      // hora: fixa (testes) ou do relógio; a textura do céu é refeita a cada ~5 min de diferença
      var d0 = new Date(), hora = horaFixa != null ? horaFixa : d0.getHours() + d0.getMinutes() / 60 + d0.getSeconds() / 3600;
      if (mapaHora && horaFixa == null) hora = mapaHora(hora);
      if (!F || Math.abs(hora - horaTex) > .08) { F = fase(hora); if (ceuTx) gl.deleteTexture(ceuTx); ceuTx = texCeu(tingeFase(F)); horaTex = hora; }
      var noite = F.noite, nevoa = F.nevoa, luzCena = F.luz;
      if (tom) {   // cor do tema como luz: tinge a iluminação e a névoa (no "colorido", o tom gira devagar)
        var tt = tom.ciclo ? hsv((t / 600) % 1) : tom.cor;
        luzCena = F.luz.map(function (v, i) { return v * (1 - tom.k + tom.k * tt[i]) * (tom.brilho || 1); });
        nevoa = nevoa.map(function (v, i) { return v * (1 - tom.k * .7 + tom.k * .7 * tt[i]) * (tom.brilho || 1); });
      }
      gl.useProgram(pr); gl.uniform3fv(L.ul, luzCena);
      var P, V, e, c;
      if (op.topo) { var bb = op.topo; P = ortho(bb[2], bb[2] * H / W, 1, 5000); V = look([bb[0], 3000, bb[1]], [bb[0], 0, bb[1] + .001]); e = [bb[0], 3000, bb[1]]; c = [bb[0], 0, bb[1]]; }
      else {
        var f = sstep(0, 1, (agora - camT0) / 2.2);
        camAgora = { e: lerp(camDe.e, camPara.e, f), c: lerp(camDe.c, camPara.c, f) };
        if (camArco && f < 1) { var sa = Math.sin(Math.PI * f) * camArco; camAgora.e[1] += sa; camAgora.c[1] += sa * .5; }
        mouseS[0] += (mouse[0] - mouseS[0]) * .04; mouseS[1] += (mouse[1] - mouseS[1]) * .04;
        var dv = [camAgora.c[0] - camAgora.e[0], camAgora.c[2] - camAgora.e[2]], dl = Math.hypot(dv[0], dv[1]) || 1, dir = [-dv[1] / dl, 0, dv[0] / dl];
        var sw = op.balanco === false ? 0 : 1;
        e = [camAgora.e[0] + Math.sin(t * .13) * 3 * sw + dir[0] * mouseS[0] * 9, camAgora.e[1] + Math.sin(t * .21) * .8 * sw - mouseS[1] * 3, camAgora.e[2] + Math.cos(t * .11) * 3 * sw + dir[2] * mouseS[0] * 9];
        c = [camAgora.c[0] + dir[0] * mouseS[0] * 25, camAgora.c[1] - mouseS[1] * 12, camAgora.c[2] + dir[2] * mouseS[0] * 25];
        var piso = Math.max(chaoPerto(e[0], e[2], c[0] - e[0], c[2] - e[2]), AGUA) + FOLGA; if (e[1] < piso) { c[1] += piso - e[1]; e[1] = piso; }
        P = persp((op.fov || 55) * Math.PI / 180, W / H, 2, 6000); V = look(e, c);
      }
      var PV = mul(P, V), R = [V[0], V[4], V[8]], U = [V[1], V[5], V[9]];
      var NF = op.topo ? [1e5, 2e5] : [op.nevoa || 900, 4200];
      gl.uniform3fv(L.nc, nevoa); gl.uniform3fv(L.ucam, e);
      if (pos) {
        pos.ajusta(W, H);
        if (op.espelho && !op.topo) pos.espelho(function () {   // a cena refletida no plano da água (y 0), sem o que fica embaixo dela
          var S = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), Vm = mul(V, S), Vsm = V.slice(); Vsm[12] = Vsm[13] = Vsm[14] = 0; Vsm = mul(Vsm, S);
          gl.clearColor(nevoa[0], nevoa[1], nevoa[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.depthMask(false); gl.uniform2fv(L.nf, [1e5, 2e5]); ceuL.ue = 1; desenha(ceuL, mul(P, Vsm), t, [t * .002, 0], null, ceuTx); gl.depthMask(true);
          gl.uniform2fv(L.nf, NF); gl.uniform1f(L.uy, 1);
          var PVm = mul(P, Vm);
          lotes.forEach(function (l) { if (l.a !== 'b' && l.a !== 'add' && !l.refl) desenha(l, PVm, t); });
          extras.forEach(function (l) { desenha(l, PVm, t); });
          gl.uniform1f(L.uy, 0);
          gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
          dinamicos.forEach(function (d) { if (d.l.espelhar && d.l.n > 1) desenha(d.l, PVm, t); });
          gl.disable(gl.BLEND); gl.depthMask(true);
        });
        pos.alvo();
      }
      gl.viewport(0, 0, W, H); gl.clearColor(nevoa[0], nevoa[1], nevoa[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // céu e astros acompanham a câmera, sem profundidade
      gl.depthMask(false); gl.uniform2fv(L.nf, [1e5, 2e5]);
      var Vs = V.slice(); Vs[12] = Vs[13] = Vs[14] = 0; var PVs = mul(P, Vs);
      ceuL.ue = 1; desenha(ceuL, PVs, t, [t * .002, 0], null, ceuTx);
      var elSol = Math.sin(Math.PI * (hora - 6.1) / 12.8) * 38, temSol = elSol > -3, temLua = noite > .45;
      var el = (temSol ? elSol : 28) * Math.PI / 180, ad = [astroXZ[0] * Math.cos(el), Math.sin(el), astroXZ[1] * Math.cos(el)];
      var ar = (function () { var x = [-ad[2], 0, ad[0]], l = Math.hypot(x[0], x[2]); return [x[0] / l, 0, x[2] / l]; })(), au = [ad[1] * ar[2] - ad[2] * ar[1], ad[2] * ar[0] - ad[0] * ar[2], ad[0] * ar[1] - ad[1] * ar[0]];
      au = [-au[0], -au[1], -au[2]]; if (au[1] < 0) au = au.map(function (v) { return -v; });
      var baixo = 1 - sstep(4, 30, elSol), corSol = [1, .97 - baixo * .4, .88 - baixo * .62, 1];
      if (temSol && noite < .8) { sprite([ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], ar, au, 420); desenhaSprites(PVs, TX_SOL, [corSol[0], corSol[1], corSol[2], 1 - noite], 'add'); }
      if (op.arcoIris && temSol && noite < .3) {
        var ra2 = [-astroXZ[1], 0, astroXZ[0]], dirA = [hdir[0] * .8 - ra2[0] * .6, 0, hdir[1] * .8 - ra2[2] * .6], la = Math.hypot(dirA[0], dirA[2]); dirA = [dirA[0] / la, 0, dirA[2] / la];
        var rA = [-dirA[2], 0, dirA[0]];
        sprite([dirA[0] * 3400, 260, dirA[2] * 3400], rA, [0, 1, 0], 1500, 750); desenhaSprites(PVs, TX_ARCO, [1, 1, 1, .2 * (1 - noite * 3)], 'add');
      }
      if (temLua) { sprite([ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], ar, au, 260); desenhaSprites(PVs, TX_LUA, [1, 1, 1, sstep(.45, .9, noite)], 'b'); }
      gl.depthMask(true); gl.uniform2fv(L.nf, NF); gl.uniform3fv(L.usol, temLua && !temSol ? [0, -1, 0] : ad);

      // terreno, água, prédios e objetos
      var blendL = [];
      lotes.forEach(function (l) {
        if (l.a === 'b' || l.a === 'add') { blendL.push(l); return; }
        desenha(l, PV, t, l.queda ? [0, t * l.queda] : (l.agua ? [Math.sin(t * .5) * .03 + t * .02, Math.cos(t * .4) * .03] : null));
      });
      var acesa = noite > .5;
      extras.forEach(function (l) {
        var tx = acesa && l.txNoite ? l.txNoite : null, ue0 = l.ue; if (tx || (acesa && l.neon)) l.ue = 1;
        desenha(l, PV, t, null, null, tx); l.ue = ue0;
      });
      moveis.forEach(function (m) { var M = m.fn(t); if (M) desenha(m.l, mul(PV, M), t); });
      dinamicos.forEach(function (d) { var arr = d.fn(t, R, U, e, noite); if (arr && arr.length) { atualiza(d.l, arr); if (d.l.a === 'b' || d.l.a === 'add') blendL.push(d.l); else desenha(d.l, PV, t); } });
      // anel principal e os extras do banco de horas, girando
      anelGiro *= .965; anelPulo *= .94;
      var giro = (op.orbe ? t * .5 : t * 2.6) + anelGiro * .05, ay = anelPos[1] + Math.sin(t * 2.2) * .6 + Math.sin(Math.min(1, anelPulo) * Math.PI) * 4;
      desenha(anelL, mul(PV, modelo(anelPos[0], ay, anelPos[2], giro)), t);
      aneisExtra += (aneisAlvo - aneisExtra) * .03;
      var nE = Math.round(aneisExtra), ex = op.aneisAte || [anelPos[0] - 60, anelPos[1], anelPos[2] - 80];
      for (var i = 1; i <= nE; i++) {
        var fr = i / (nE + 1), px = anelPos[0] + (ex[0] - anelPos[0]) * fr, pz = anelPos[2] + (ex[2] - anelPos[2]) * fr, py = anelPos[1] + 3 + Math.sin(fr * Math.PI) * 10 + Math.sin(t * 2.2 + i) * .6;
        desenha(anelL, mul(PV, modelo(px, py, pz, giro + i * .4)), t);
      }

      // transparentes: sombras, espuma da orla e respingos
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (sombraL) desenha(sombraL, PV, t, null, [1, 1, 1, 1 - noite * .6]);
      blendL.forEach(function (l) {
        if (l.a === 'add') gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        desenha(l, PV, t, l.queda ? [0, t * l.queda] : l.onda ? [t * .01, -.1 + Math.sin(t * .7) * .13] : (l.agua ? [Math.sin(t * .5) * .03 + t * .02, Math.cos(t * .4) * .03] : null), l.onda ? [1, 1, 1, .9 - noite * .4] : null);
      });
      gl.disable(gl.BLEND);

      // reflexo do sol (ou da lua) na água: faixa cintilante do pé da câmera até o horizonte, na direção do astro
      var refl = temSol && noite < .8 ? (.18 + baixo * .8) * (1 - noite) : (temLua ? .45 * sstep(.45, .9, noite) : 0);
      if (refl > .02 && !op.topo) {
        var cr = temSol && noite < .8 ? corSol : [.75, .82, 1, 1], ax = astroXZ, px2 = [-ax[1], 0, ax[0]], q = [];
        [[60, 7], [2600, 190]].forEach(function (s) { q.push([e[0] + ax[0] * s[0], .35, e[2] + ax[1] * s[0], s[1]]); });
        var A0 = q[0], A1 = q[1], vv = t * .08;
        [[A0, -1, 0], [A0, 1, 0], [A1, 1, 1], [A0, -1, 0], [A1, 1, 1], [A1, -1, 1]].forEach(function (k) {
          var p0 = k[0]; sprBuf.push(p0[0] + px2[0] * p0[3] * k[1], p0[1], p0[2] + px2[2] * p0[3] * k[1], (k[1] + 1) / 2, k[2] * 14 + vv, 1, 1, 1);
        });
        desenhaSprites(PV, TX_BRILHO, [cr[0], cr[1], cr[2], refl], 'add');
      }
      // luzes de lâmpadas e janelas de cabanas à noite, e o facho girando do farol
      if (noite > .3) {
        var aL = sstep(.3, .8, noite);
        luzes.forEach(function (lz) { sprite(lz.p, R, U, lz.tam); });
        desenhaSprites(PV, TX_DISCO, [1, .86, .55, aL], 'add');
        fachos.forEach(function (fa) {
          var ang = t * .9, dx = Math.cos(ang), dz = Math.sin(ang), pp = [-dz, 0, dx], o = fa.p, rr = fa.r, q2 = [];
          [[0, 2], [rr, 38]].forEach(function (s) { q2.push([o[0] + dx * s[0], o[1] - s[0] * .02, o[2] + dz * s[0], s[1]]); });
          [[q2[0], -1, 0], [q2[0], 1, 0], [q2[1], 1, 1], [q2[0], -1, 0], [q2[1], 1, 1], [q2[1], -1, 1]].forEach(function (k) {
            var p0 = k[0]; sprBuf.push(p0[0] + pp[0] * p0[3] * k[1], p0[1] + (k[1] > 0 ? p0[3] * .3 : -p0[3] * .3), p0[2] + pp[2] * p0[3] * k[1], k[2], (k[1] + 1) / 2, 1, 1, 1);
          });
          desenhaSprites(PV, TX_FACHO, [1, .97, .8, aL * .6], 'add');
        });
      }
      // faíscas do anel
      faiscas = faiscas.filter(function (fz) { return agora - fz.t0 < 1.1; });
      if (faiscas.length) {
        var al2 = 1;
        faiscas.forEach(function (fz) { var k = agora - fz.t0; al2 = Math.min(al2, 1 - k); sprite([anelPos[0] + Math.cos(fz.a) * fz.v * k * 1.4, ay + Math.sin(fz.a) * fz.v * k * 1.4, anelPos[2]], R, U, 1.6 * fz.s * (1 - k * .6)); });
        desenhaSprites(PV, TX_DISCO, [1, .9, .4, 1], 'add');
      }
      if (pos) { pos.compoe([2, 6000], op.dof || [200, 900, .55], (op.bloom == null ? 1.4 : op.bloom) * (1 - noite * .5)); gl.useProgram(pr); gl.viewport(0, 0, W, H); }
      // raios de sol em leque e bokeh flutuando (em tela, por cima da composição)
      if (op.raios && temSol && noite < .6 && !op.topo) telaRaios(PVs, ad, t, noite, baixo, W, H);
      // brilho de lente: em tela, numa linha do sol ao centro, quando o sol aparece no quadro
      if (temSol && noite < .6 && !op.topo) {
        var sp = [ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], cl = [PVs[0] * sp[0] + PVs[4] * sp[1] + PVs[8] * sp[2] + PVs[12], PVs[1] * sp[0] + PVs[5] * sp[1] + PVs[9] * sp[2] + PVs[13], 0, PVs[3] * sp[0] + PVs[7] * sp[1] + PVs[11] * sp[2] + PVs[15]];
        if (cl[3] > 0) {
          var sx = cl[0] / cl[3], sy2 = cl[1] / cl[3], vis = (1 - sstep(.85, 1.15, Math.max(Math.abs(sx), Math.abs(sy2)))) * (1 - noite * 1.6) * (.55 + baixo * .45);
          if (vis > .02) {
            var asp = W / H, I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
            gl.disable(gl.DEPTH_TEST); gl.uniform2fv(L.nf, [1e5, 2e5]);
            var EL = [[0, .5, TX_ARO, [1, .9, .7]], [.35, .05, TX_DISCO, [.6, .8, 1]], [.6, .09, TX_ARO, [.5, 1, .7]], [.85, .03, TX_DISCO, [1, .7, .4]], [1.2, .12, TX_ARO, [.7, .6, 1]], [1.5, .06, TX_DISCO, [.5, .9, 1]], [1.8, .2, TX_ARO, [1, .8, .6]]];
            EL.forEach(function (el2) {
              var cx2 = sx + (0 - sx) * el2[0], cy2 = sy2 + (0 - sy2) * el2[0], s2 = el2[1];
              sprite([cx2, cy2, 0], [1, 0, 0], [0, 1, 0], s2 / asp * (asp > 1 ? 1 : asp), s2 * (asp > 1 ? 1 : asp));
              desenhaSprites(I, el2[2], [el2[3][0], el2[3][1], el2[3][2], vis * .55], 'add');
            });
            gl.enable(gl.DEPTH_TEST); gl.uniform2fv(L.nf, NF);
          }
        }
      }
      gl.depthMask(true);
    }
    // ---- pós-processamento (op.pos): a cena vai para um framebuffer com textura de profundidade; um desfoque em 1/4
    // da tela alimenta o glow (só o que é claro) e a profundidade de campo (o longe vai para o desfocado). Com
    // op.espelho, uma passada espelhada em meia resolução vira o reflexo do lago. Sem a extensão de textura de
    // profundidade, nada disso liga e a cena sai direto na tela ----
    var pos = op.pos ? (function () {
      if (!pB) return null;
      var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
      function tex(w, h, prof) {
        var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        if (prof) gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        var fl = prof ? gl.NEAREST : gl.LINEAR;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      }
      function fb(cor, prof, rbW, rbH) {
        var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cor, 0);
        if (prof) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, prof, 0);
        else if (rbW) { var rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, rbW, rbH); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); f.rb = rb; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f;
      }
      var o = { tx: {}, W: 0, H: 0 }, F = {};
      function libera() {
        ['c', 'z', 'a', 'b', 'r'].forEach(function (k) { if (o.tx[k]) gl.deleteTexture(o.tx[k]); });
        ['c', 'a', 'b', 'r'].forEach(function (k) { if (F[k]) { if (F[k].rb) gl.deleteRenderbuffer(F[k].rb); gl.deleteFramebuffer(F[k]); } });
        o.tx = {}; F = {};
      }
      o.ajusta = function (W, H) {
        if (W === o.W && H === o.H) return;
        libera(); o.W = W; o.H = H; var qw = Math.max(1, W >> 2), qh = Math.max(1, H >> 2), rw = Math.max(1, W >> 1), rh = Math.max(1, H >> 1);
        o.tx.c = tex(W, H); o.tx.z = tex(W, H, true); F.c = fb(o.tx.c, o.tx.z);
        o.tx.a = tex(qw, qh); F.a = fb(o.tx.a); o.tx.b = tex(qw, qh); F.b = fb(o.tx.b);
        if (op.espelho) { o.tx.r = tex(rw, rh); F.r = fb(o.tx.r, null, rw, rh); }
        o.q = [qw, qh]; o.r = [rw, rh];
      };
      o.espelho = function (desenhaEspelho) { gl.bindFramebuffer(gl.FRAMEBUFFER, F.r); gl.viewport(0, 0, o.r[0], o.r[1]); desenhaEspelho(); };
      o.alvo = function () { gl.bindFramebuffer(gl.FRAMEBUFFER, F.c); };
      function passa(p, loc) { gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      o.compoe = function (nf, dof, bloom) {
        gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
        gl.disableVertexAttribArray(L.t); gl.disableVertexAttribArray(L.c);
        gl.useProgram(pB); gl.uniform1i(lB.s, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.a); gl.viewport(0, 0, o.q[0], o.q[1]); gl.bindTexture(gl.TEXTURE_2D, o.tx.c); gl.uniform2fv(lB.d, [2 / o.W, 0]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.b); gl.bindTexture(gl.TEXTURE_2D, o.tx.a); gl.uniform2fv(lB.d, [0, 1 / o.q[1]]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.a); gl.bindTexture(gl.TEXTURE_2D, o.tx.b); gl.uniform2fv(lB.d, [1.6 / o.q[0], 0]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, F.b); gl.bindTexture(gl.TEXTURE_2D, o.tx.a); gl.uniform2fv(lB.d, [0, 1.6 / o.q[1]]); passa(pB, lB.p);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, o.W, o.H);
        gl.useProgram(pC); gl.uniform1i(lC.s, 0); gl.uniform1i(lC.z, 1); gl.uniform1i(lC.b, 2);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.tx.c);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, o.tx.z);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, o.tx.b);
        gl.uniform4fv(lC.k, [dof[0], dof[1], dof[2], bloom]); gl.uniform2fv(lC.nf, nf); gl.uniform2fv(lC.px, [1 / o.W, 1 / o.H]);
        passa(pC, lC.p);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
        gl.enable(gl.DEPTH_TEST);
      };
      return o;
    })() : null;
    // raios de sol (leque girando devagar) e bokeh (discos desfocados que flutuam), em tela, sobre a composição
    var TX_RAIOS = op.raios ? texCanvas(256, 256, function (x, w, h) {
      var r = rnd(21); x.translate(w / 2, h / 2);
      for (var i = 0; i < 26; i++) {
        var a = r() * Math.PI * 2, larg = .03 + r() * .07, g = x.createRadialGradient(0, 0, 4, 0, 0, w / 2);
        g.addColorStop(0, 'rgba(255,255,240,' + (.25 + r() * .3).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,255,240,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, w / 2, a - larg, a + larg); x.closePath(); x.fill();
      }
    }, false) : null;
    var TX_BOKEH = op.raios ? texCanvas(64, 64, function (x, w, h) {
      x.beginPath(); for (var k = 0; k < 6; k++) { var a = k / 6 * Math.PI * 2 + .3; x.lineTo(32 + Math.cos(a) * 29, 32 + Math.sin(a) * 29); } x.closePath();
      var g = x.createRadialGradient(32, 32, 0, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(.8, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,.8)');
      x.fillStyle = g; x.fill();
    }, false) : null;
    var BOK = []; (function () { var r = rnd(33); for (var i = 0; i < 14; i++) BOK.push({ x: r() * 2 - 1, y: r() * 2 - 1, s: .03 + r() * .07, v: .01 + r() * .02, ph: r() * 6, c: [[.6, 1, .9], [.6, .85, 1], [1, 1, .85], [.8, 1, .6]][i % 4] }); })();
    function telaRaios(PVs, ad, t, noite, baixo, W, H) {
      var sp = [ad[0] * 3500, ad[1] * 3500, ad[2] * 3500], cw = PVs[3] * sp[0] + PVs[7] * sp[1] + PVs[11] * sp[2] + PVs[15];
      var I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), asp = W / H;
      gl.disable(gl.DEPTH_TEST); gl.uniform2fv(L.nf, [1e5, 2e5]);
      if (cw > 0) {
        var sx = (PVs[0] * sp[0] + PVs[4] * sp[1] + PVs[8] * sp[2] + PVs[12]) / cw, sy = (PVs[1] * sp[0] + PVs[5] * sp[1] + PVs[9] * sp[2] + PVs[13]) / cw;
        var vis = (1 - sstep(.9, 1.6, Math.max(Math.abs(sx), Math.abs(sy)))) * (1 - noite * 1.6);
        if (vis > .02) {
          var a = t * .02, ca = Math.cos(a), sa = Math.sin(a), s = 1.5;
          sprite([sx, sy, 0], [ca * s / asp, sa * s, 0], [-sa * s / asp, ca * s, 0], 1); desenhaSprites(I, TX_RAIOS, [1, .97, .85, vis * (.5 + baixo * .3)], 'add');
        }
      }
      BOK.forEach(function (b) {
        var y = ((b.y + 1 + t * b.v) % 2) - 1, x = b.x + Math.sin(t * .2 + b.ph) * .05, s = b.s;
        sprite([x, y, 0], [s / asp, 0, 0], [0, s, 0], 1);
        desenhaSprites(I, TX_BOKEH, [b.c[0], b.c[1], b.c[2], (.16 + .1 * Math.sin(t * .5 + b.ph)) * (1 - noite * .8)], 'add');
      });
      gl.enable(gl.DEPTH_TEST);
    }
    return {
      quadro: quadro, pronto: function () { return pronto; }, carregou: ok, cam: cam, gl: gl, mundo: mundo,
      tomada: tomada, evento: evento, saldo: saldo,
      mouse: function (x, y) { mouse[0] = Math.max(-1, Math.min(1, x)); mouse[1] = Math.max(-1, Math.min(1, y)); },
      hora: function (h) { horaFixa = h; F = null; },
      mapaHora: function (fn) { mapaHora = fn; F = null; },
      tom: function (cor, k, ciclo, brilho) { tom = cor || ciclo ? { cor: cor || [1, 1, 1], k: k == null ? .3 : k, ciclo: !!ciclo, brilho: brilho } : null; F = null; }
    };
  }
