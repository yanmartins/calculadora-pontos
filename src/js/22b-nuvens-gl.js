
  // ===== NUVENS EM WEBGL (usadas pelo cenário do Aero: 23b-cenario-aero-classico.js) =====
  // Para a nuvem mudar como um gás, sem cortes, ela é calculada de novo a cada quadro, na placa de vídeo:
  //  - forma: os gomos do cúmulo (círculos, que o cenário anima devagar) somados viram um campo de densidade;
  //  - fluido: esse campo é lido através de um ruído que evolui no tempo (domain warping) e a borda é corroída por
  //    outro ruído, também animado: a nuvem escorre, incha e se desfia continuamente;
  //  - luz: compara a densidade com a de um ponto deslocado na direção do sol (alto à esquerda): o lado de lá fica
  //    branco, o de cá à sombra; a base fica azulada e desvanece quase reta, como num cúmulo.
  // Desempenho: um canvas só, em resolução reduzida (a nuvem é macia; ESCALA), e cada nuvem desenha apenas o seu
  // retângulo (um quad), com até MAX_GOMOS gomos. Sem WebGL, nuvensGL devolve null e o cenário usa imagens paradas.
  // Com um tema 3D no ar o cenário clássico está escondido: o WebGL só nasce quando ele for desenhado de verdade
  function nuvensGL(pai) {
    if (!document.documentElement.getAttribute('data-cena')) return nuvensGLJa(pai);
    var g, marca = document.createComment('nuvens'); pai.appendChild(marca);
    return { desenha: function (lista, W, H) {
      if (document.documentElement.getAttribute('data-cena')) return;
      if (g === undefined) { g = nuvensGLJa(pai); if (g) pai.insertBefore(pai.lastChild, marca); }   // no lugar certo da pilha
      if (g) g.desenha(lista, W, H);
    } };
  }
  function nuvensGLJa(pai) {
    var ESCALA = .6, MAX_GOMOS = 16;
    var cv = document.createElement('canvas'); cv.className = 'aeroc-nuvens-gl'; cv.style.cssText = 'width:100%;height:100%';
    var gl = null;
    try { gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }); } catch (e) {}
    if (!gl) return null;
    var VS = 'attribute vec2 a;uniform vec4 uBox;uniform vec2 uRes;varying vec2 vP;' +
      'void main(){vP=a*uBox.zw;vec2 p=(uBox.xy+vP)/uRes;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}';
    var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'varying vec2 vP;uniform vec4 uG[' + MAX_GOMOS + '];uniform int uN;uniform float uT,uS,uK,uBase,uOp;' +
      'float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}' +
      'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);' +
        'return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),' +
        'mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}' +
      'float fbm(vec3 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return v;}' +
      'float campo(vec2 p){float f=0.;for(int i=0;i<' + MAX_GOMOS + ';i++){if(i>=uN)break;vec4 c=uG[i];vec2 d=(p-c.xy)/(c.z*1.5);float q=max(0.,1.-dot(d,d));f+=q*q;}return f;}' +
      'void main(){vec2 p=vP;float k=uK;' +
        'vec3 q=vec3(p/(260.*k)+uS,uT*.06);' +
        'vec2 w=vec2(fbm(q),fbm(q+vec3(5.2,1.3,2.7)))-.5;' +            // o gás: deformação que evolui no tempo
        'vec2 pw=p+w*(70.*k);' +
        // segunda deformação, menor e mais rápida: entorta os contornos redondos dos gomos (sem "bolas")
        'vec3 q2=vec3(p/(85.*k)+uS*2.3,uT*.11);pw+=(vec2(fbm(q2),fbm(q2+vec3(3.1,7.7,1.9)))-.5)*(38.*k);' +
        'float det=fbm(vec3(p/(70.*k)+uS*1.7,uT*.1))-.5;' +              // fiapos da borda, também animados
        'float f0=campo(pw);det*=smoothstep(0.,.18,f0);float d=f0+det*mix(.55,.28,smoothstep(.2,.8,f0));' +   // borda mais corroída que o miolo            // fiapos só perto da nuvem (sem pontinhos soltos no céu)
        'float a=smoothstep(.07,.48,d)*smoothstep(uBase+16.*k,uBase-34.*k,p.y);' +
        'if(a<.004)discard;' +
        // luz: média de dois passos na direção do sol (alto à esquerda), com sombra própria suave (sem "buracos")
        'vec2 L=vec2(-.48,-.88)*k;float dl=.5*(campo(pw+L*18.)+campo(pw+L*42.))+det*.22;' +
        'float luz=clamp(.68+(d-dl)*.5+det*.3,.42,1.)*mix(.8,1.,smoothstep(uBase,uBase-130.*k,p.y));' +
        'vec3 c=mix(vec3(.6,.7,.84),vec3(1.),luz);' +
        'gl_FragColor=vec4(c*a,a)*uOp;}';
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
    var la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['uBox', 'uRes', 'uG', 'uN', 'uT', 'uS', 'uK', 'uBase', 'uOp'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var G = new Float32Array(MAX_GOMOS * 4), perdido = false;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); perdido = true; });
    pai.appendChild(cv);
    return {
      // lista: [{ x, y, w, h (retângulo na tela, px CSS), k, base (px do retângulo), seed, t, op, gomos: [[x, y, r]] }]
      desenha: function (lista, W, H) {
        if (perdido) return;
        var cw = Math.max(1, Math.round(W * ESCALA)), ch = Math.max(1, Math.round(H * ESCALA));
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
        gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(U.uRes, W, H);
        lista.forEach(function (c) {
          if (c.x > W || c.x + c.w < 0) return;
          var n = Math.min(MAX_GOMOS, c.gomos.length);
          for (var i = 0; i < n; i++) { G[i * 4] = c.gomos[i][0]; G[i * 4 + 1] = c.gomos[i][1]; G[i * 4 + 2] = c.gomos[i][2]; G[i * 4 + 3] = 0; }
          gl.uniform4fv(U.uG, G); gl.uniform1i(U.uN, n);
          gl.uniform4f(U.uBox, c.x, c.y, c.w, c.h);
          gl.uniform1f(U.uT, c.t); gl.uniform1f(U.uS, c.seed % 97); gl.uniform1f(U.uK, c.k); gl.uniform1f(U.uBase, c.base); gl.uniform1f(U.uOp, c.op);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        });
      }
    };
  }
