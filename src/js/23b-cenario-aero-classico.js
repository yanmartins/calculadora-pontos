  // ===== CENÁRIO VIVO DO TEMA AERO CLÁSSICO =====
  // Cópia do cenário do Aero antes da reforma estilo Windows 7 (classes com prefixo aeroc-); só roda
  // com data-aero="classico".
  // Atrás dos cards: sol com reflexo de lente que acompanha o mouse, faixas de aurora ondulando,
  // nuvens de vidro atravessando o céu, bolhas que flutuam e fogem do mouse e ondinha ao clicar
  // no fundo. Nos botões gel, um brilho passa de tempos em tempos.
  // Desempenho: só transform (composição na GPU, sem layout/pintura), num laço só. Roda no tema
  // Aero com a janela visível e sem "reduzir movimento" (sem foco, segue no limite das Preferências);
  // minimizada/escondida, para. Com "reduzir movimento", tudo fica parado no lugar.
  (function () {
    var html = document.documentElement, reduz = window.matchMedia('(prefers-reduced-motion: reduce)'), LEVE = !!window.aeroLeve;
    // pausa curta do cenário enquanto um card abre/fecha ou a aba troca: a CPU fica toda para a interface.
    // Só no modo leve (celular / economia de dados); no PC o cenário segue animando nas transições
    var pausaAte = 0;
    window.aeroPausa = function (ms) { if (LEVE) pausaAte = Math.max(pausaAte, performance.now() + ms); };
    // altura de elementos fixos do cenário (morros): guardada e atualizada só quando muda (ResizeObserver).
    // Ler offsetHeight a cada quadro forçava um layout no meio da animação dos cards
    var roAlt = window.ResizeObserver ? new ResizeObserver(function (es) { es.forEach(function (e) { e.target.__alt = e.target.offsetHeight; }); }) : null;
    function alturaFixa(e) {
      if (e.__alt == null) { e.__alt = e.offsetHeight; if (roAlt) roAlt.observe(e); else e.__alt = null; }
      return e.__alt != null ? e.__alt : e.offsetHeight;
    }
    function aeroClassico() { return html.getAttribute('data-theme') === 'aero' && html.getAttribute('data-aero') === 'classico'; }
    var cena = document.createElement('div'); cena.className = 'aeroc-cena'; cena.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(cena, document.body.firstChild);
    // filtro "gel" para traços SVG (anéis): relevo de tubo com reflexo especular vindo de cima.
    // Fica num <svg> oculto e é usado pelo CSS do tema (filter: url(#aeroGel)).
    var defs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    defs.setAttribute('aria-hidden', 'true'); defs.setAttribute('width', '0'); defs.setAttribute('height', '0');
    defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    defs.innerHTML = '<filter id="aeroGel" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>' +
      '<feSpecularLighting in="b" surfaceScale="3.2" specularConstant="1" specularExponent="22" lighting-color="#fff" result="s">' +
      '<feDistantLight azimuth="250" elevation="52"/></feSpecularLighting>' +
      '<feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>' +
      '<feComposite in="SourceGraphic" in2="s2" operator="arithmetic" k1="0" k2="1" k3=".85" k4="0"/></filter>';
    document.body.appendChild(defs);
    function el(cls) { var e = document.createElement('div'); e.className = cls; cena.appendChild(e); return e; }
    // extras criados depois (Quantidade nas Preferências) entram logo após o último do mesmo tipo: a ordem das camadas fica
    function elApos(cls, ref) { var e = document.createElement('div'); e.className = cls; ref.parentNode.insertBefore(e, ref.nextSibling); return e; }
    // quantidade escolhida (00-tema.js): 0 menos, 1 normal, 2 mais, 3 muito mais
    function qtd(k) { var v = (window.aeroQtd || {})[k]; return v >= 0 && v <= 3 ? v : 1; }
    function tr(e, x, y, sx, sy) { e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + (sx != null ? ' scale(' + sx.toFixed(3) + ',' + (sy != null ? sy : sx).toFixed(3) + ')' : ''); }

    // camadas, de trás para frente
    var sol = el('aeroc-sol');
    var auroras = [['aeroc-aurora', .15, 0, 22, .26], ['aeroc-aurora a2', .24, 1.7, 30, .18], ['aeroc-aurora a3', .08, 3.1, 40, .12]].slice(0, LEVE ? 2 : 3).map(function (a) {
      return { e: el(a[0]), y: a[1], ph: a[2], per: a[3], h: a[4] }; // h = altura em fração da tela (CSS: 26/18/12vh)
    });
    // faixas curvas de luz: SVG com um período por tela (largura 200vw) — deslizar uma tela fecha o laço sem emenda
    var FITA_D = 'M0 150C200 40 400 40 600 150S1000 260 1200 150S1600 40 1800 150S2200 260 2400 150';
    function fita(c1, c2, n) {
      var id = 'fg' + c1.slice(1), ls = '';
      for (var i = 0; i < n; i++) {
        var k = 1 - i * .09, w = i === 2 ? 22 : i === 3 ? 9 : 1.2 + (i % 3);
        ls += '<path d="' + FITA_D + '" transform="translate(0 ' + (150 * (1 - k) + i * 5).toFixed(1) + ') scale(1 ' + k.toFixed(2) + ')" stroke-width="' + w + '" opacity="' + (i === 2 ? .3 : i === 3 ? .45 : .95) + '"/>';
      }
      var d = document.createElement('div'); d.className = 'aeroc-fita'; cena.appendChild(d);
      d.innerHTML = '<svg viewBox="0 0 2400 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" x2="1200" spreadMethod="repeat">' +
        '<stop offset="0" stop-color="' + c1 + '" stop-opacity="0"/><stop offset=".35" stop-color="' + c1 + '" stop-opacity=".9"/><stop offset=".6" stop-color="' + c2 + '" stop-opacity=".8"/><stop offset="1" stop-color="' + c2 + '" stop-opacity="0"/></linearGradient></defs>' +
        '<g fill="none" stroke="url(#' + id + ')" stroke-linecap="round">' + ls + '</g></svg>';
      return d;
    }
    var fitas = [{ e: fita('#b8f56a', '#ffffff', 7), y: .24, v: 16, ph: 0 }, { e: fita('#7fe3ff', '#e9fff4', 6), y: .74, v: -11, ph: 2 }];
    fitas[1].e.className += ' fb';
    // nuvens realistas (cúmulos), a partir de "Drawing Realistic Clouds with SVG and CSS" (CSS-Tricks, Beau Jackson):
    // a forma vem de gomos (fileira de baixo, cúpulas em cima, gominhos no contorno) desfocados e deformados por
    // ruído (feTurbulence fractalNoise + feDisplacementMap), o método do guia, que deixa a borda esfiapada; a base
    // desvanece quase reta. O volume: cada gomo é uma cúpula (degradê radial no alfa) e a soma vira relevo iluminado
    // do alto à esquerda (feDiffuseLighting), levemente desfocado; a base fica à sombra (azulada).
    // A nuvem se deforma enquanto anda: cada gomo cresce, encolhe e se desloca devagar (cada um no seu ritmo) e o
    // ruído da borda corre por baixo dela. A cada NUV_T segundo ela ganha um quadro novo desse estado, que surge por
    // cima do anterior num esmaecimento linear e sem pausa (só opacidade, feito pelo compositor): a mudança é constante.
    var nseq = 0, NUV_T = 1;
    function nuvemNova(w) {   // sorteia os gomos e o seed; o estado guarda o "repouso" de cada gomo e seus ritmos
      var h = Math.round(w * .66), k = w / 700, mx = w * .14, base = h * .74, L = w - 2 * mx, ps = [], i;
      function gomo(x, y, r) {
        ps.push({ x: x, y: y, r: r, a: [Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3],
          f: [.12 + Math.random() * .14, .06 + Math.random() * .08, .08 + Math.random() * .1] }); // rad/s: ciclos de 25 a 100 s
      }
      var n = 4 + Math.floor(Math.random() * 3);
      for (i = 0; i < n; i++) {
        var u = i / (n - 1), m = 1 - Math.abs(u - .5) * 1.25, r = L * (.1 + .09 * m) * (.85 + Math.random() * .3);
        gomo(mx + L * (.08 + .84 * u), base - r * (.62 + Math.random() * .25), r);
      }
      var topo = 2 + Math.floor(Math.random() * 3);   // sem gominhos soltos no contorno: pareciam bolas
      for (i = 0; i < topo; i++) {
        var rt = L * (.13 + Math.random() * .07), xt = mx + L * (.28 + .44 * (i / (topo - 1))) + (Math.random() - .5) * L * .08;
        var yt = base - L * (.2 + Math.random() * .08);
        gomo(xt, yt, rt);
      }
      return { w: w, h: h, k: k, base: base, L: L, ps: ps, seed: Math.floor(Math.random() * 1000), id: 'n' + (++nseq), ct: Math.random() * 50, fr: 0 };
    }
    // os gomos no instante ct do estado: cada medida soma duas ondas de ritmos diferentes (proporção irracional), então
    // o movimento não tem pausas nem se repete: raio ±16%, deriva de até 14% do raio para o lado e 10% para cima/baixo
    function gomosAgora(s) {
      var ct = s.ct;
      function onda(i, p) { return .62 * Math.sin(ct * p.f[i] + p.a[i]) + .38 * Math.sin(ct * p.f[i] * 2.618 + p.a[(i + 1) % 3]); }
      return s.ps.map(function (p) {
        var cr = onda(0, p);
        return [p.x + onda(1, p) * p.r * .14, p.y + onda(2, p) * p.r * .1 - (1 + cr) * p.r * .05, p.r * (1 + cr * .16)];
      });
    }
    // o desenho (SVG) da nuvem no instante ct do seu estado (sem WebGL: imagem parada)
    function nuvemSvg(s) {
      var w = s.w, h = s.h, k = s.k, base = s.base, L = s.L, ct = s.ct, id = s.id + 'q' + (++s.fr);
      var R = 'filterUnits="userSpaceOnUse" x="0" y="0" width="' + w + '" height="' + h + '"';
      var ps = gomosAgora(s).sort(function (a, b) { return b[1] - a[1]; });
      var circ = ps.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + p[2].toFixed(1) + '"/>'; }).join('');
      var cup = ps.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (p[2] * 1.08).toFixed(1) + '" fill="url(#' + id + 'r)"/>'; }).join('');
      // o ruído da borda corre por baixo da forma sem parar (duas ondas lentas somadas: a velocidade nunca zera de vez)
      // e dentro de um limite (AX, AY), para a área do filtro não crescer; a forma é levada ao trecho do ruído e volta
      var AX = 50 * k, AY = 14 * k, ox = (Math.sin(ct * .045) * .6 + Math.sin(ct * .118 + 1) * .4) * AX, oy = (Math.sin(ct * .061 + 2) * .6 + Math.sin(ct * .149) * .4) * AY;
      var defs =
        '<radialGradient id="' + id + 'r"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".55" stop-color="#fff" stop-opacity=".5"/>' +
          '<stop offset=".82" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
        '<filter id="' + id + 'f" filterUnits="userSpaceOnUse" x="' + (-AX).toFixed(1) + '" y="' + (-AY).toFixed(1) + '" width="' + (w + 2 * AX).toFixed(1) + '" height="' + (h + 2 * AY).toFixed(1) + '">' +
          '<feOffset in="SourceGraphic" dx="' + (-ox).toFixed(1) + '" dy="' + (-oy).toFixed(1) + '"/>' +
          '<feGaussianBlur stdDeviation="' + (7 * k).toFixed(1) + '" result="b0"/>' +
          '<feTurbulence type="fractalNoise" baseFrequency="' + (.024 / k).toFixed(4) + '" numOctaves="5" seed="' + s.seed + '" result="t"/>' +
          '<feDisplacementMap in="b0" in2="t" scale="' + (60 * k).toFixed(1) + '"/>' +
          '<feOffset dx="' + ox.toFixed(1) + '" dy="' + oy.toFixed(1) + '"/></filter>' +

        '<linearGradient id="' + id + 'c" gradientUnits="userSpaceOnUse" x1="0" y1="' + (base - 30 * k).toFixed(1) + '" x2="0" y2="' + (base + 14 * k).toFixed(1) + '">' +
          '<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>' +
        '<mask id="' + id + 'b" maskUnits="userSpaceOnUse" x="0" y="0" width="' + w + '" height="' + h + '"><rect width="' + w + '" height="' + h + '" fill="url(#' + id + 'c)"/></mask>' +
        '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="0" y="0" width="' + w + '" height="' + h + '"><g mask="url(#' + id + 'b)"><g filter="url(#' + id + 'f)" fill="#fff">' + circ + '</g></g></mask>' +
        '<filter id="' + id + 'v" ' + R + ' color-interpolation-filters="sRGB">' +
          '<feGaussianBlur in="SourceAlpha" stdDeviation="' + (18 * k).toFixed(1) + '" result="d"/>' +
          '<feTurbulence type="fractalNoise" baseFrequency="' + (.025 / k).toFixed(4) + '" numOctaves="3" seed="' + (s.seed + 7) + '" result="n"/>' +
          '<feComposite in="n" in2="d" operator="arithmetic" k2=".012" k3="1" result="a"/>' +
          '<feDiffuseLighting in="a" surfaceScale="' + (50 * k + 5).toFixed(1) + '" diffuseConstant="1.3" lighting-color="#fff" result="l">' +
            '<feDistantLight azimuth="235" elevation="35"/></feDiffuseLighting>' +
          '<feGaussianBlur in="l" stdDeviation="' + (5 * k).toFixed(1) + '" result="lb"/>' +
          '<feColorMatrix in="lb" type="matrix" values=".5 0 0 0 .5  0 .42 0 0 .58  0 0 .26 0 .74  0 0 0 0 1"/></filter>' +
        '<linearGradient id="' + id + 's" gradientUnits="userSpaceOnUse" x1="0" y1="' + (base - L * .32).toFixed(1) + '" x2="0" y2="' + base.toFixed(1) + '">' +
          '<stop offset="0" stop-color="#6f94c2" stop-opacity="0"/><stop offset="1" stop-color="#6f94c2" stop-opacity=".32"/></linearGradient>';
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
        '<defs>' + defs + '</defs><g mask="url(#' + id + 'm)">' +
          '<g filter="url(#' + id + 'v)">' + cup + '</g>' +
          '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + 's)"/>' +
        '</g></svg>';
    }
    // desenha um quadro UMA vez num canvas (sem as emendas que o filtro faz quando o navegador o pinta em blocos)
    // e devolve uma imagem (blob); a nuvem é macia, então 1,25x basta mesmo em tela com zoom
    function quadroNuvem(s, pronto) {
      var D = Math.min(1.25, window.devicePixelRatio || 1), img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas'); c.width = Math.round(s.w * D); c.height = Math.round(s.h * D);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { if (b) pronto(URL.createObjectURL(b)); });
      };
      img.src = 'data:image/svg+xml,' + encodeURIComponent(nuvemSvg(s));
    }
    // duas camadas por nuvem: o quadro novo esmaece por cima, em linha reta, durante todo o intervalo, e o anterior
    // fica opaco embaixo até ser coberto (assim a nuvem não "afina" na troca); quando o seguinte chega, o de baixo
    // (já coberto) recebe o quadro novo e vai para cima. Entre um quadro e outro a forma muda pouquíssimo.
    function mostraQuadro(n, url, instantaneo) {
      var novo = n.cam[n.vez ^= 1], velho = n.cam[n.vez ^ 1];
      if (novo.url) URL.revokeObjectURL(novo.url);
      novo.url = url; novo.style.backgroundImage = 'url("' + url + '")';
      novo.style.transition = velho.style.transition = 'none'; novo.style.opacity = 0; novo.style.zIndex = 1; velho.style.zIndex = 0;
      velho.style.opacity = instantaneo ? 0 : 1;
      if (instantaneo) { novo.style.opacity = 1; return; }
      void novo.offsetWidth;   // aplica o opacity 0 antes da transição
      novo.style.transition = 'opacity ' + NUV_T + 's linear'; novo.style.opacity = 1;
    }
    function formaNuvem(n) {   // forma nova (ao nascer e ao reentrar pela esquerda)
      var w = Math.round(n.tam * (.8 + Math.random() * .5)), s = nuvemNova(w);
      if (GL) { n.s = s; n.w = s.w; return; }   // em WebGL a nuvem é calculada a cada quadro (22b-nuvens-gl.js)
      n.s = s; n.prox = NUV_T * (.5 + Math.random()); n.desenhando = true;
      quadroNuvem(s, function (url) {
        n.e.style.width = s.w + 'px'; n.e.style.height = s.h + 'px'; n.w = s.w; n.desenhando = false;
        if (n.s === s) mostraQuadro(n, url, true); else URL.revokeObjectURL(url);
      });
    }
    function evoluiNuvem(n, dt) {   // chamado a cada quadro da animação: avança o tempo da nuvem e, na hora, pede o próximo quadro
      var s = n.s; s.ct += dt; n.prox -= dt;
      if (GL) return;   // WebGL: o tempo basta, a nuvem já é redesenhada a cada quadro
      if (n.prox > 0 || n.desenhando) return;
      n.prox = NUV_T; n.desenhando = true;
      quadroNuvem(s, function (url) { n.desenhando = false; if (n.s === s) mostraQuadro(n, url); else URL.revokeObjectURL(url); });
    }
    // [altura na tela, largura base, velocidade, opacidade]: as menores e mais claras parecem mais longe e andam mais devagar
    // as nuvens: em WebGL, um canvas só (nesta altura das camadas); sem WebGL, cada uma é um elemento com imagens
    var GL = nuvensGL(cena), nuvLista = [];
    var NUV_BASE = [[.01, 380, 9, 1], [.12, 480, 7, 1], [.07, 250, 5, .85], [.18, 190, 4, .75], [-.03, 320, 8, .95]], NUV_QTD = [3, 5, 8, 12];
    function nuvemParam(i) {   // as 5 de sempre; as extras espalhadas pela mesma faixa do céu
      return i < NUV_BASE.length ? NUV_BASE[i] : [-.03 + (i * .618 % 1) * .23, 190 + ((i * .382 + .2) % 1) * 290, 4 + (i * 3) % 6, .75 + (i * .29 % 1) * .25];
    }
    var nuvens = [];
    function criaNuvem(i) {
      var n = nuvemParam(i), c = { e: null, y: n[0], tam: n[1], v: n[2], x: (i * .37 + .1) % 1, w: n[1], vez: 0, op: n[3], ativa: true };
      if (!GL) {
        c.e = nuvens.length ? elApos('aeroc-nuvem', nuvens[nuvens.length - 1].e) : el('aeroc-nuvem'); c.cam = [document.createElement('i'), document.createElement('i')];
        c.cam.forEach(function (q) { c.e.appendChild(q); });
        c.e.style.opacity = n[3];
      }
      formaNuvem(c);
      if (luzes) sombraNuvem(c, i);   // criada depois dos morros: já ganha a sombra
      return c;
    }
    function ajustaNuvens() {
      var q = NUV_QTD[qtd('nuvens')];
      while (nuvens.length < q) nuvens.push(criaNuvem(nuvens.length));
      nuvens.forEach(function (n, i) { n.ativa = i < q; if (n.e) n.e.style.display = n.ativa ? '' : 'none'; });
    }
    ajustaNuvens();
    var flares = [['f1', .35, 70], ['f2', .55, 26], ['f3', .8, 120], ['f4', 1.05, 44]].map(function (f) { return { e: el('aeroc-flare ' + f[0]), k: f[1], m: f[2] / 2 }; });
    // partículas de luz (bokeh) que sobem devagar perto do sol, acendendo e apagando
    var BOK_D = [34, 16, 26, 12, 42, 20, 30, 14, 22], BOK_QTD = LEVE ? [4, 6, 10, 14] : [5, 9, 16, 24], bokeh = [];
    function criaBokeh(i) {
      var d = i < BOK_D.length ? BOK_D[i] : Math.round(BOK_D[i % BOK_D.length] * (.8 + (i * .47 % 1) * .5));
      var e = bokeh.length ? elApos('aeroc-bokeh', bokeh[bokeh.length - 1].e) : el('aeroc-bokeh'); e.style.width = e.style.height = d + 'px';
      return { e: e, r: d / 2, idade: 0, vida: 1, x: 0, y: 0, vx: 0, vy: 0, nasce: (i % BOK_D.length) * 1.3 + (i >= BOK_D.length ? .65 : 0), ativa: true };
    }
    function ajustaBokeh() {
      var q = BOK_QTD[qtd('particulas')];
      while (bokeh.length < q) bokeh.push(criaBokeh(bokeh.length));
      bokeh.forEach(function (p, i) { p.ativa = i < q; if (!p.ativa) p.e.style.opacity = 0; });
    }
    ajustaBokeh();
    function renasce(p, W, H) {
      p.x = W * (.04 + Math.random() * .36); p.y = H * (.06 + Math.random() * .42);
      p.vx = 3 + Math.random() * 9; p.vy = -(6 + Math.random() * 12); p.idade = 0; p.vida = 6 + Math.random() * 7;
    }
    // peixinhos dourados dentro de algumas bolhas, vistos DE LADO. É o mesmo peixe da visão de cima (inspirado no
    // "goldfish" de K-T, codepen.io/K-T/pen/Ldgdab), só que simulado em 3D: espinha de 10 gomos que segue a cabeça e
    // dobra nas curvas, com a onda lateral correndo até a cauda, agora no espaço (x e y na tela, z em profundidade).
    // A câmera olha de lado: quando ele vira para perto ou para longe, o corpo encurta de verdade.
    // Corpo volumétrico: um tubo de seção elíptica (altura e largura por gomo) desenhado como fatias sombreadas de
    // trás para a frente; cada fatia usa um sprite iluminado como um cilindro (costas vermelho-alaranjadas, flancos
    // dourados, barriga creme, faixa especular) que é refeito quando o sol muda. Nadadeiras em 3D (planos da cauda,
    // dorsal, anal; peitorais e pélvicas dos dois lados) e cintilação das escamas.
    function peixesNaBolha(bolha, d, n) {
      var D = Math.min(LEVE ? 1.5 : 2, window.devicePixelRatio || 1), cv = document.createElement('canvas'), R = d / 2;
      cv.className = 'bb-peixes'; cv.width = cv.height = Math.round(d * D); bolha.insertBefore(cv, bolha.firstChild);
      var g = cv.getContext('2d'), L = d * .27, N = 10, SEG = L * .72 / N, SUB = 3, peixes = [], i, k;
      // meia-altura e meia-largura do corpo em cada gomo (× L): corpo alto no meio, fino no pedúnculo
      var ALT = [.125, .175, .2, .205, .195, .172, .138, .102, .072, .052, .042];
      var LAR = [.1, .13, .14, .138, .127, .108, .086, .064, .045, .03, .018];
      var LX = -.6, LY = -.8, LF = 1;
      var NS = N * SUB + 2, ord = [], fx = new Float32Array(NS), fy = new Float32Array(NS), fz = new Float32Array(NS), fa = new Float32Array(NS), fl = new Float32Array(NS), fd = new Float32Array(NS);
      for (i = 0; i < NS; i++) ord.push(i);
      function sorteio(a, b) { return a + (b - a) * Math.random(); }
      // água: ondas numa grade pequena (equação de onda com amortecimento, como no pen, mas em 56×56 em vez de pixel
      // a pixel). Os peixes agitam a água com a cauda; a superfície vira luz e sombra conforme a inclinação em
      // relação ao sol e é desenhada por cima dos peixes, ampliada e suavizada.
      var G = 56, CEL = d / G, hA = new Float32Array(G * G), hB = new Float32Array(G * G), dentro = new Uint8Array(G * G), acc = 0;
      var agua = document.createElement('canvas'); agua.width = agua.height = G;
      var ga = agua.getContext('2d'), img = ga.createImageData(G, G), px = img.data;
      for (var gy = 0; gy < G; gy++) for (var gx = 0; gx < G; gx++) { var ddx = (gx + .5) * CEL - R, ddy = (gy + .5) * CEL - R; dentro[gy * G + gx] = ddx * ddx + ddy * ddy < R * R * .86 ? 1 : 0; }
      function toca(x, y, f) {
        var cx = Math.floor(x / CEL), cy = Math.floor(y / CEL);
        for (var oy = -2; oy <= 2; oy++) for (var ox = -2; ox <= 2; ox++) {   // toque largo e macio: ondas longas, sem serrilhado
          var ii = (cy + oy) * G + cx + ox; if (cx + ox > 0 && cx + ox < G - 1 && cy + oy > 0 && cy + oy < G - 1 && dentro[ii]) hA[ii] += f * Math.exp(-(ox * ox + oy * oy) / 2.2);
        }
      }
      function ondas() {   // um passo da simulação (60 por segundo)
        for (var y = 1; y < G - 1; y++) for (var x = 1; x < G - 1; x++) {
          var ii = y * G + x; if (!dentro[ii]) { hB[ii] = 0; continue; }
          hB[ii] = ((hA[ii - 1] + hA[ii + 1] + hA[ii - G] + hA[ii + G]) / 2 - hB[ii]) * .975;
        }
        var tmp = hA; hA = hB; hB = tmp;
        // suaviza (como o pen): tira o serrilhado da grade e deixa as ondas redondas
        for (y = 1; y < G - 1; y++) for (x = 1; x < G - 1; x++) { ii = y * G + x; if (dentro[ii]) hA[ii] = (hA[ii] * 4 + hA[ii - 1] + hA[ii + 1] + hA[ii - G] + hA[ii + G]) / 8; }
      }
      function superficie() {
        for (var y = 1; y < G - 1; y++) for (var x = 1; x < G - 1; x++) {
          var ii = y * G + x, o = ii * 4;
          var sl = ((hA[ii + 1] - hA[ii - 1]) * -LX + (hA[ii + G] - hA[ii - G]) * -LY) * 3.2;   // encosta virada para o sol: clara
          if (sl > 0) { px[o] = 255; px[o + 1] = 253; px[o + 2] = 240; px[o + 3] = Math.min(90, sl * 255 * LF); }
          else { px[o] = 10; px[o + 1] = 60; px[o + 2] = 110; px[o + 3] = Math.min(45, -sl * 110); }
        }
        ga.putImageData(img, 0, 0);
      }
      // sprite de uma fatia do corpo: um cilindro deitado visto de lado, a cor depende só da altura (v) e a luz vem do
      // sol (em cima/em baixo) e de frente; empilhadas ao longo da espinha, viram um corpo liso e roliço
      var SP = 40;
      function hsl(h, s, l) {
        s /= 100; l /= 100; var a = s * Math.min(l, 1 - l);
        function f(n) { var k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }
        return [f(0), f(8), f(4)];
      }
      function mistura(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
      function pintaSprite(p) {
        var c = p.sp.getContext('2d'), im = c.createImageData(SP, SP), px = im.data;
        var ly = LY, lz = .75, lm = Math.sqrt(ly * ly + lz * lz); ly /= lm; lz /= lm;
        var hy = ly, hz = lz + 1, hm = Math.sqrt(hy * hy + hz * hz); hy /= hm; hz /= hm;
        for (var yy = 0; yy < SP; yy++) {
          var v = (yy + .5) / SP * 2 - 1, nz = Math.sqrt(Math.max(0, 1 - v * v));
          var cor = v < -.35 ? mistura(p.c0, p.c1, (v + 1) / .65) : v < .3 ? mistura(p.c1, p.c2, (v + .35) / .65) : mistura(p.c2, p.c3, (v - .3) / .7);
          var dif = Math.max(0, v * ly + nz * lz), luz = .55 + .6 * dif, esp = Math.pow(Math.max(0, v * hy + nz * hz), 12) * .5 * LF;
          var bord = 1 - .35 * Math.pow(Math.abs(v), 6);   // escurece um pouco a quina de cima e de baixo (volume)
          for (var xx = 0; xx < SP; xx++) {
            var u = (xx + .5) / SP * 2 - 1, r = Math.sqrt(u * u + v * v), o = (yy * SP + xx) * 4;
            var al = r >= 1 ? 0 : r > .9 ? (1 - r) / .1 : 1;
            px[o] = Math.min(255, cor[0] * luz * bord + 255 * esp); px[o + 1] = Math.min(255, cor[1] * luz * bord + 250 * esp); px[o + 2] = Math.min(255, cor[2] * luz * bord + 225 * esp); px[o + 3] = 255 * al;
          }
        }
        c.putImageData(im, 0, 0); p.spLY = LY; p.spLF = LF;
      }
      for (i = 0; i < n; i++) {
        var a0 = sorteio(0, 6.283), r0 = sorteio(0, R * .3), hue = sorteio(4, 24) | 0;
        var p = { x: R + Math.cos(a0) * r0, y: R + (i - (n - 1) / 2) * R * .3, dy: 0, z: Math.sin(a0) * r0, yaw: sorteio(0, 6.283), pit: 0, w: 0,
          v: L * .5, ph: sorteio(0, 6.283), c: Math.random(), per: sorteio(2.2, 3.6), s1: sorteio(0, 9), s2: sorteio(0, 9), s3: sorteio(0, 9), t: 0,
          hue: hue, pts: [], q: [], sx: [], sz: [], rip: sorteio(0, .3), sp: document.createElement('canvas') };
        p.sp.width = p.sp.height = SP;
        p.c0 = hsl(hue, 85, 42); p.c1 = hsl(hue + 10, 96, 50); p.c2 = hsl(hue + 30, 100, 60); p.c3 = hsl(hue + 44, 100, 86);
        for (k = 0; k <= N; k++) { p.pts.push({ x: p.x - Math.cos(p.yaw) * SEG * k, y: p.y, z: p.z - Math.sin(p.yaw) * SEG * k }); p.q.push({ x: 0, y: 0, z: 0 }); p.sx.push(0); p.sz.push(0); }
        p.nad = 'hsla(' + (hue + 18) + ',100%,64%,.55)'; p.nad2 = 'hsla(' + (hue + 32) + ',100%,82%,.4)'; p.raio = 'hsla(' + hue + ',90%,42%,.4)';
        p.anel = 'hsl(' + hue + ',88%,34%)'; p.iris = 'hsl(' + (hue + 34) + ',100%,62%)';
        pintaSprite(p); peixes.push(p);
      }
      function difAng(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
      function afasta(dt) {   // dois peixes perto: cada um puxa sua altura-alvo para o lado oposto, devagar
        for (var a = 0; a < peixes.length; a++) peixes[a].dy *= Math.max(0, 1 - dt * .5);
        for (a = 0; a < peixes.length; a++) for (var b = a + 1; b < peixes.length; b++) {
          var A = peixes[a], B = peixes[b], ex = A.x - B.x, ez = A.z - B.z, ey = B.y - A.y;
          if (ex * ex + ez * ez < L * L * .8 && Math.abs(ey) < L * .5) { var e = (ey >= 0 ? 1 : -1) * L * 1.5 * dt; A.dy += e; B.dy -= e; }
        }
      }
      function anda(p, dt) {
        p.t += dt; p.c += dt / p.per;
        var pulso = Math.pow(Math.max(0, Math.sin(p.c * 6.283)), 2), vAlvo = L * (.4 + 1 * pulso);
        p.v += (vAlvo - p.v) * Math.min(1, dt * 2.5);
        // guinada (plano horizontal x-z): o mesmo passeio e a mesma curva perto da parede da visão de cima
        var wAlvo = .5 * Math.sin(p.t * .6 + p.s1) + .3 * Math.sin(p.t * 1.21 + p.s2);
        var dx = p.x - R, dz = p.z, dh = Math.sqrt(dx * dx + dz * dz), lim = R * .31;
        if (dh > lim) { var f = Math.min(1, (dh - lim) / (R * .3)); wAlvo += difAng(Math.atan2(-dz, -dx), p.yaw) * 6 * f * f; }
        var wMax = p.v / (L * .45); wAlvo = Math.max(-wMax, Math.min(wMax, wAlvo));
        p.w += (wAlvo - p.w) * Math.min(1, dt * 2.2); p.yaw += p.w * dt;
        // arfagem: sobe e desce devagar e volta para o meio da bolha
        var dy = p.y - R + p.dy, ex = Math.max(0, Math.abs(dy) - R * .28) * (dy < 0 ? -1 : 1), pAlvo = .38 * Math.sin(p.t * .29 + p.s3) - Math.max(-1, Math.min(1, ex / (R * .12))) * .6;
        p.pit += (Math.max(-.42, Math.min(.42, pAlvo)) - p.pit) * Math.min(1, dt * 1.5);
        var cp = Math.cos(p.pit), ux = Math.cos(p.yaw) * cp, uy = Math.sin(p.pit), uz = Math.sin(p.yaw) * cp;
        p.x += ux * p.v * dt; p.y += uy * p.v * dt; p.z += uz * p.v * dt;
        p.ph += dt * (3.2 + 7 * p.v / L);
        p.rip -= dt;
        if (p.rip <= 0) { var cd = p.pts[N]; if (p.v > L * .75) toca(R + (cd.x - R) * esc(cd.z), R + (cd.y - R) * esc(cd.z), (p.v / L - .5) * .9); p.rip = .4; }
        // espinha em 3D: cada gomo segue o anterior a distância fixa
        var P = p.pts; P[0].x = p.x; P[0].y = p.y; P[0].z = p.z;
        for (k = 1; k <= N; k++) {
          var ax = P[k].x - P[k - 1].x, ay = P[k].y - P[k - 1].y, az = P[k].z - P[k - 1].z, m = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
          P[k].x = P[k - 1].x + ax / m * SEG; P[k].y = P[k - 1].y + ay / m * SEG; P[k].z = P[k - 1].z + az / m * SEG;
        }
        // onda lateral (no plano horizontal, perpendicular à espinha) correndo para a cauda
        var A = L * (.035 + .06 * Math.min(1.2, p.v / L));
        for (k = 0; k <= N; k++) {
          var j = Math.max(1, k), tx = P[j - 1].x - P[j].x, tz = P[j - 1].z - P[j].z, tm = Math.sqrt(tx * tx + tz * tz) || 1;
          p.sx[k] = -tz / tm; p.sz[k] = tx / tm;   // lado do peixe (horizontal)
          var o = A * Math.pow(k / N, 1.4) * Math.sin(p.ph - k * .62);
          p.q[k].x = P[k].x + p.sx[k] * o; p.q[k].y = P[k].y; p.q[k].z = P[k].z + p.sz[k] * o;
        }
      }
      function esc(z) { return 1 + z / (R * 3); }   // perspectiva leve: mais perto, um pouco maior
      var T = { x: 0, y: 0 };
      function pr(x, y, z) { var s = esc(z); T.x = R + (x - R) * s; T.y = R + (y - R) * s; return T; }
      function folha(ax, ay, bx, by, larg, cor) {   // nadadeira: folha translúcida de A até B (já projetados), com um raio
        var mx = (ax + bx) / 2, my = (ay + by) / 2, nx = -(by - ay), ny = bx - ax;
        g.fillStyle = cor; g.beginPath(); g.moveTo(ax, ay);
        g.quadraticCurveTo(mx + nx * larg, my + ny * larg, bx, by); g.quadraticCurveTo(mx - nx * larg * .45, my - ny * larg * .45, ax, ay); g.fill();
      }
      function cauda(p, lado) {   // véu duplo num plano vertical que gira com a batida (de lado aparece inteiro; de frente, fino)
        var q = p.q, b = q[N], c = q[N - 1], tx = b.x - c.x, ty = b.y - c.y, tz = b.z - c.z, tm = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        tx /= tm; ty /= tm; tz /= tm;
        var be = .55 * Math.sin(p.ph - N * .62 - .9), cb = Math.cos(be), sb = Math.sin(be), sx = p.sx[N], sz = p.sz[N];
        var Tx = tx * cb + sx * sb, Ty = ty * cb, Tz = tz * cb + sz * sb;   // direção da cauda, batendo de lado
        var Ux = -Ty * Tx, Uy = -1 + Ty * Ty, Uz = -Ty * Tz, um = Math.sqrt(Ux * Ux + Uy * Uy + Uz * Uz) || 1; Ux /= um; Uy /= um; Uz /= um;   // "para cima" da cauda
        function pt(a, h) { a *= L; h *= L; return pr(b.x + Tx * a + Ux * h, b.y + Ty * a + Uy * h, b.z + Tz * a + Uz * h); }
        var fl = .05 * Math.sin(p.ph - 2), fl2 = .05 * Math.sin(p.ph - 2.8), x0, y0, s;
        for (var cam = 0; cam < 2; cam++) {
          g.fillStyle = cam ? p.nad2 : p.nad; var e = cam ? .72 : 1;
          for (s = -1; s <= 1; s += 2) {
            var P0 = pt(0, .03 * s); x0 = P0.x; y0 = P0.y; g.beginPath(); g.moveTo(x0, y0);
            var C1 = pt(.18 * e, (.2 + fl) * s * e); var c1x = C1.x, c1y = C1.y;
            var P1 = pt(.5 * e, (.3 + fl2) * s * e); var p1x = P1.x, p1y = P1.y;
            g.quadraticCurveTo(c1x, c1y, p1x, p1y);
            var C2 = pt(.36 * e, (.1 + fl2 * .5) * s * e); var c2x = C2.x, c2y = C2.y;
            var P2 = pt(.27 * e, (.02 + fl * .3) * s * e);
            g.quadraticCurveTo(c2x, c2y, P2.x, P2.y); g.lineTo(x0, y0); g.fill();
          }
        }
        g.strokeStyle = p.raio; g.lineWidth = Math.max(.4, L * .008); g.beginPath();
        for (s = -1; s <= 1; s += 2) for (var r = 1; r <= 2; r++) { var A0 = pt(0, .02 * s); g.moveTo(A0.x, A0.y); var A1 = pt(.42 - r * .06, (.11 * r + fl2 * .8) * s); g.lineTo(A1.x, A1.y); }
        g.stroke();
      }
      function dorsal(p) {   // nadadeira de cima: plano vertical sobre os gomos 2 a 6, ondulando
        var q = p.q, j, B, xs = [], ys = [];
        g.fillStyle = p.nad; g.beginPath();
        for (j = 2; j <= 7; j++) { B = pr(q[j].x, q[j].y - ALT[j] * L * .9, q[j].z); if (j === 2) g.moveTo(B.x, B.y); else g.lineTo(B.x, B.y); }
        var hs = [0, 0, .02, .15, .19, .17, .11, .02];
        for (j = 7; j >= 2; j--) { var q2 = q[Math.min(N, j + 1)], h = hs[j] * L * (1 + .12 * Math.sin(p.ph * .7 - j));
          B = pr(q[j].x * .6 + q2.x * .4, q[j].y - ALT[j] * L * .9 - h, q[j].z * .6 + q2.z * .4); g.lineTo(B.x, B.y); }
        g.closePath(); g.fill();
      }
      function parBaixo(p, k, lado, compr, abre, baixo, cor) {   // peitoral / pélvica de um lado: sai da parte de baixo do flanco
        var q = p.q, a = q[k], b = q[k + 1], tx = b.x - a.x, tz = b.z - a.z, ty = b.y - a.y, tm = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        tx /= tm; ty /= tm; tz /= tm;
        var sx = p.sx[k] * lado, sz = p.sz[k] * lado, W = LAR[k] * L, H = ALT[k] * L;
        var A = pr(a.x + sx * W * .7, a.y + H * baixo, a.z + sz * W * .7), ax = A.x, ay = A.y;
        var Bp = pr(a.x + sx * W * .7 + (tx * .75 + sx * abre) * compr * L, a.y + H * baixo + (ty * .75 + .45) * compr * L, a.z + sz * W * .7 + (tz * .75 + sz * abre) * compr * L);
        folha(ax, ay, Bp.x, Bp.y, .32, cor);
      }
      function anal(p) {
        var q = p.q, a = q[6], b = q[8];
        for (var s = -1; s <= 1; s += 2) {
          var A = pr(a.x + p.sx[6] * s * LAR[6] * L * .3, a.y + ALT[6] * L * .85, a.z + p.sz[6] * s * LAR[6] * L * .3), ax = A.x, ay = A.y;
          var sw = .03 * Math.sin(p.ph - 4.2 + s);
          var B = pr(b.x + p.sx[8] * s * L * .04, b.y + ALT[8] * L + (.12 + sw) * L, b.z + p.sz[8] * s * L * .04);
          folha(ax, ay, B.x, B.y, .3, p.nad);
        }
      }
      function desenha(p) {
        if (Math.abs(p.spLY - LY) > .03 || Math.abs(p.spLF - LF) > .04) pintaSprite(p);
        var q = p.q, k, j, s, n2 = 0;
        // fatias do corpo (com um focinho à frente da cabeça), projetadas
        var hx = q[0].x - q[1].x, hy = q[0].y - q[1].y, hz = q[0].z - q[1].z, hm = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
        function fatia(x, y, z, alt, lar, tz) {
          var s2 = esc(z), P = pr(x, y, z); fx[n2] = P.x; fy[n2] = P.y; fz[n2] = z;
          fa[n2] = alt * s2; fl[n2] = (alt * .62 * (1 - tz) + lar * tz) * s2; n2++;
        }
        fatia(q[0].x + hx / hm * L * .05, q[0].y + hy / hm * L * .05, q[0].z + hz / hm * L * .05, ALT[0] * L * .62, LAR[0] * L * .62, Math.abs(hz / hm));
        for (k = 0; k < N; k++) for (j = 0; j < SUB; j++) {
          var u = j / SUB, a = q[k], b = q[k + 1], tz = Math.abs((a.z - b.z) / SEG);
          fatia(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u, (ALT[k] + (ALT[k + 1] - ALT[k]) * u) * L, (LAR[k] + (LAR[k + 1] - LAR[k]) * u) * L, Math.min(1, tz));
        }
        fatia(q[N].x, q[N].y, q[N].z, ALT[N] * L, LAR[N] * L, 0);
        // lado do peixe que está de frente para a câmera (z para fora da tela = +z)
        var perto = p.sz[2] >= 0 ? 1 : -1, frente = Math.abs(p.sz[2]);
        var caudaAtras = q[N].z < q[3].z;
        // atrás do corpo
        if (caudaAtras) cauda(p);
        dorsal(p); anal(p);
        var rema = Math.sin(p.ph * .5) * .35;
        parBaixo(p, 2, -perto, .17, .5 + rema, .35, p.nad); parBaixo(p, 4, -perto, .13, .35, .8, p.nad);
        // corpo: fatias de trás para a frente
        for (j = 0; j < n2; j++) ord[j] = j;
        ord.length = n2; ord.sort(function (a, b) { return fz[a] - fz[b]; });
        for (j = 0; j < n2; j++) { var o = ord[j]; g.drawImage(p.sp, fx[o] - fl[o], fy[o] - fa[o], fl[o] * 2, fa[o] * 2); }
        // cintilação das escamas no flanco de cá
        for (k = 2; k <= 7; k++) {
          var tw = Math.pow(Math.max(0, Math.sin(p.ph * .45 + k * 1.9 + p.s1)), 10) * LF * frente;
          if (tw < .05) continue;
          var Pk = pr(q[k].x + p.sx[k] * perto * LAR[k] * L * .9, q[k].y - ALT[k] * L * .1, q[k].z + p.sz[k] * perto * LAR[k] * L * .9);
          g.fillStyle = 'rgba(255,252,225,' + tw.toFixed(2) + ')'; g.beginPath(); g.arc(Pk.x, Pk.y, L * .014, 0, 6.283); g.fill();
        }
        // olho do lado de cá (achatado conforme o lado vira), íris dourada, reflexo para o lado do sol
        if (frente > .12) {
          var E = pr(q[0].x * .65 + q[1].x * .35 + p.sx[0] * perto * LAR[0] * L * .8, q[0].y * .65 + q[1].y * .35 - ALT[0] * L * .25, q[0].z * .65 + q[1].z * .35 + p.sz[0] * perto * LAR[0] * L * .8);
          var ex = E.x, ey = E.y, re = L * .036 * esc(q[0].z), sq = Math.min(1, frente * 1.2);
          g.globalAlpha = Math.min(1, (frente - .12) * 4);
          g.fillStyle = p.anel; g.beginPath(); g.ellipse(ex, ey, re * sq, re, 0, 0, 6.283); g.fill();
          g.fillStyle = p.iris; g.beginPath(); g.ellipse(ex, ey, re * .78 * sq, re * .78, 0, 0, 6.283); g.fill();
          g.fillStyle = '#120804'; g.beginPath(); g.ellipse(ex, ey, re * .48 * sq, re * .48, 0, 0, 6.283); g.fill();
          g.fillStyle = 'rgba(255,255,255,' + (.6 + .35 * LF).toFixed(2) + ')'; g.beginPath(); g.arc(ex + LX * re * .3, ey + LY * re * .3, re * .22, 0, 6.283); g.fill();
          g.globalAlpha = 1;
        }
        // na frente
        if (!caudaAtras) cauda(p);
        parBaixo(p, 2, perto, .17, .5 + rema, .35, p.nad); parBaixo(p, 4, perto, .13, .35, .8, p.nad);
      }
      var passo = function (dt, sx, sy, forca) {
        if (sx != null) { LX = sx; LY = sy; LF = forca; }
        dt = Math.min(dt, .05);
        g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, d, d);
        g.save(); g.beginPath(); g.arc(R, R, R * .93, 0, 6.283); g.clip();
        afasta(dt); for (var i = 0; i < peixes.length; i++) anda(peixes[i], dt);
        peixes.sort(function (a, b) { return a.z - b.z; });   // os mais longe primeiro
        for (i = 0; i < peixes.length; i++) { g.globalAlpha = Math.max(.72, Math.min(1, .86 + peixes[i].z / R * .5)); desenha(peixes[i]); }
        g.globalAlpha = 1;
        acc += dt; var passos = 0; while (acc >= 1 / 28 && passos < 2) { ondas(); acc -= 1 / 28; passos++; } if (passos === 2) acc = 0;
        superficie(); g.imageSmoothingEnabled = true; g.drawImage(agua, 0, 0, d, d);
        g.restore();
      };
      passo.cv = cv;   // para tirar os peixes da bolha (Quantidade nas Preferências)
      return passo;
    }
    // bolhas com água e peixinhos (índice em TAM → quantos peixes): só as maiores
    // Quantidade: bolhas 5/9/16/24 (as extras repetem os tamanhos, variando); peixes por bolha conforme o nível
    // (no "normal", 3+3+2 nas três maiores; em "mais" e "muito mais", toda bolha de 80 px ou mais ganha peixes)
    var COM_PEIXES = { 0: 3, 2: 3, 5: 2 };
    var TAM = [150, 64, 120, 80, 40, 100, 56, 90, 30], RAIO_MOUSE = 140, BOL_QTD = [5, 9, 16, 24];
    function peixesQuer(i, d) {
      var q = qtd('peixinhos'), base = COM_PEIXES[i] || 0;
      if (q === 0) return i === 0 ? 2 : 0;
      if (q === 1) return base;
      if (d < 80) return 0;
      return q === 2 ? (base ? base + 1 : 2) : (base ? base + 2 : 3);
    }
    var bs = [];
    function criaBolha(i) {
      var d = i < TAM.length ? TAM[i] : Math.round(TAM[i % TAM.length] * (.75 + (i * .61 % 1) * .5));
      var e = bs.length ? elApos('aeroc-bubble', bs[bs.length - 1].e) : el('aeroc-bubble'); e.style.width = e.style.height = d + 'px';
      e.innerHTML = '<i class="bb-filme"></i><i class="bb-filme f2"></i><i class="bb-luz"></i>';
      e.children[0].style.animationDelay = e.children[1].style.animationDelay = (-i * 3.7) + 's';
      var ang = i * 2.39996, vel = 12 + (i * 7) % 16; // direções espalhadas (ângulo áureo), 12–27 px/s
      return { e: e, luz: e.lastChild, peixes: null, nP: 0, d: d, r: d / 2, x: ((i * 0.37 + 0.05) % 1) * innerWidth, y: ((i * 0.61 + 0.1) % 1) * innerHeight,
        bvx: Math.cos(ang) * vel, bvy: Math.sin(ang) * vel, vx: 0, vy: 0, ph: i, sq: 0, ativa: true };
    }
    function peixesAjusta(b, i) {   // refaz o aquário da bolha quando muda o número de peixes
      var n = peixesQuer(i, b.d); if (n === b.nP) return;
      if (b.peixes) b.peixes.cv.remove();
      b.peixes = n ? peixesNaBolha(b.e, b.d, n) : null; b.nP = n; b.e.classList.toggle('agua', !!n);
    }
    function ajustaBolhas() {
      var q = BOL_QTD[qtd('bolhas')];
      while (bs.length < q) bs.push(criaBolha(bs.length));
      bs.forEach(function (b, i) { b.ativa = i < q; b.e.style.display = b.ativa ? '' : 'none'; if (b.ativa) peixesAjusta(b, i); });
    }
    ajustaBolhas();

    // colinas: paisagem pintada uma vez (SVG estático, sem custo por quadro). O que se mexe é só a luz:
    // faixas de brisa correndo pela grama (como o vento num campo: o capim deita e brilha em ondas) e as
    // sombras das nuvens deslizando morro abaixo. Tudo por transform, dentro de uma máscara com a silhueta.
    // golfinhos saltando de trás das colinas (de vez em quando, em grupos de 1 a 3). 3D de verdade em WebGL, sem
    // biblioteca: a malha do golfinho é gerada aqui (corpo com seção elíptica, melão, bico, dorsal, peitorais e
    // nadadeira caudal) e é DOBRADA ao longo da trajetória do salto no vertex shader, a técnica do "dolphin on a path"
    // (o corpo inteiro segue a curva, como no pen de three.js), só que com a espinha calculada aqui em 16 pontos.
    // Acabamento glossy do Frutiger Aero: azul do céu nas costas, barriga clara, reflexo do céu e da grama,
    // brilho especular forte e uma faixa de brilho em cima, borda acesa (fresnel). A luz vem do sol do cenário.
    // Ao romper a crista e ao mergulhar, solta gotinhas brilhantes. Cada grupo salta ENTRE os níveis de morro: some
    // atrás do morro do seu nível (o shader corta o que fica abaixo da crista dele) e aparece na frente dos de trás;
    // os de trás são menores e mais enevoados. Tudo fica atrás dos cards, como o resto do cenário (aparecem pelo
    // vidro, nos vãos, nas laterais e acima deles). niveis: quais morros usar; antes: elemento antes do qual o
    // canvas entra. Ele fica ACIMA da imagem das colinas (que tem os 3 morros juntos): quem esconde o golfinho atrás
    // do morro do seu nível é o corte pela crista no shader.
    function golfinhosAero(camada, colinas, caminhos, niveis, antes) {
      var cv = document.createElement('canvas');
      cv.className = 'golfinhos'; cv.style.display = 'none';   // só aparece quando um salto começa (ver passo)
      var gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
      if (!gl) return null;
      camada.insertBefore(cv, antes !== undefined ? antes : camada.firstChild);   // antes null = no fim (acima de tudo da camada)
      cv.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;will-change:auto';

      // ---------- malha (unidades: comprimento do corpo = 1; x do focinho (0) à base da cauda (1), y para cima)
      var KS = [0, .03, .07, .1, .14, .2, .3, .42, .54, .66, .77, .86, .93, 1];
      var RYT = [.008, .016, .022, .05, .075, .092, .104, .106, .096, .074, .05, .032, .02, .006];   // meia-altura de cima (melão alto)
      var RYB = [.008, .015, .02, .03, .05, .075, .095, .1, .088, .066, .044, .03, .018, .006];     // de baixo
      var RZ = [.008, .016, .021, .04, .06, .076, .086, .088, .078, .058, .036, .018, .012, .004];   // meia-largura
      var YC = [-.025, -.024, -.022, -.016, -.008, 0, 0, 0, 0, 0, .002, .004, .004, .004];            // eixo (bico mais baixo)
      function perfil(arr, s) {   // Catmull-Rom nos pontos-chave
        s = Math.max(0, Math.min(1, s));
        var i = 0; while (i < KS.length - 2 && s > KS[i + 1]) i++;
        var t = (s - KS[i]) / (KS[i + 1] - KS[i]), p0 = arr[Math.max(0, i - 1)], p1 = arr[i], p2 = arr[i + 1], p3 = arr[Math.min(arr.length - 1, i + 2)];
        return .5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
      }
      function surf(s, a) {
        var sa = Math.sin(a);
        return [s, perfil(YC, s) + sa * (sa > 0 ? perfil(RYT, s) : perfil(RYB, s)), Math.cos(a) * perfil(RZ, s)];
      }
      var V = [], I = [];
      function vert(p, n, fin) { V.push(p[0], p[1], p[2], n[0], n[1], n[2], fin); return V.length / 7 - 1; }
      function norm(v) { var m = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; }
      function cruz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
      var NSs = 64, NA = 28, s, a, i, j;
      for (i = 0; i <= NSs; i++) {
        s = i / NSs; s = s * s * (3 - 2 * s) * .35 + s * .65;   // mais anéis no focinho e na cauda
        for (j = 0; j <= NA; j++) {
          a = j / NA * Math.PI * 2;
          var p = surf(s, a), e = .002, ds = [0, 0, 0], da;
          var p1 = surf(Math.min(1, s + e), a), p0 = surf(Math.max(0, s - e), a); ds = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
          var q1 = surf(s, a + e), q0 = surf(s, a - e); da = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
          var n = norm(cruz(ds, da)), c = [s, perfil(YC, s), 0];
          if ((p[0] - c[0]) * n[0] + (p[1] - c[1]) * n[1] + (p[2] - c[2]) * n[2] < 0) n = [-n[0], -n[1], -n[2]];
          if (i === 0) n = norm([-1, n[1] * .3, n[2] * .3]);
          vert(p, n, 0);
        }
      }
      for (i = 0; i < NSs; i++) for (j = 0; j < NA; j++) {
        var k0 = i * (NA + 1) + j, k1 = k0 + NA + 1;
        I.push(k0, k1, k0 + 1, k0 + 1, k1, k1 + 1);
      }
      var bico = vert([-.004, perfil(YC, 0), 0], [-1, 0, 0], 0), ponta = vert([1.003, perfil(YC, 1), 0], [1, 0, 0], 0);
      for (j = 0; j < NA; j++) { I.push(bico, j + 1, j); I.push(ponta, NSs * (NA + 1) + j, NSs * (NA + 1) + j + 1); }
      // nadadeiras: placas finas levemente abauladas (normais abertas a partir do centro: o brilho escorre nelas)
      function placa(pts, nrm, esp) {
        var cx = 0, cy = 0, cz = 0, m = pts.length;
        pts.forEach(function (p) { cx += p[0] / m; cy += p[1] / m; cz += p[2] / m; });
        [1, -1].forEach(function (lado) {
          var nb = [nrm[0] * lado, nrm[1] * lado, nrm[2] * lado], off = esp / 2 * lado;
          var c = vert([cx + nb[0] * off * 2, cy + nb[1] * off * 2, cz + nb[2] * off * 2], nb, 1), base = V.length / 7;
          pts.forEach(function (p) {
            vert([p[0] + nb[0] * off, p[1] + nb[1] * off, p[2] + nb[2] * off], norm([nb[0] + (p[0] - cx) * 4, nb[1] + (p[1] - cy) * 4, nb[2] + (p[2] - cz) * 4]), 1);
          });
          for (var k = 0; k < m - 1; k++) lado > 0 ? I.push(c, base + k, base + k + 1) : I.push(c, base + k + 1, base + k);
        });
      }
      var topo = function (x) { return perfil(YC, x) + perfil(RYT, x) - .006; };
      placa([[.4, topo(.4), 0], [.47, topo(.47) + .05, 0], [.53, topo(.53) + .1, 0], [.59, topo(.56) + .118, 0], [.575, topo(.57) + .075, 0], [.6, topo(.6) + .02, 0], [.63, topo(.63), 0]], [0, 0, 1], .014);
      var yc1 = perfil(YC, .95);
      placa([[.91, yc1, .012], [.97, yc1, .07], [1.06, yc1, .155], [1.085, yc1, .135], [1.045, yc1, .06], [1.07, yc1, 0], [1.045, yc1, -.06], [1.085, yc1, -.135], [1.06, yc1, -.155], [.97, yc1, -.07], [.91, yc1, -.012]], [0, 1, 0], .012);
      [1, -1].forEach(function (l) {   // peitorais, para trás, para baixo e para fora
        var B = [.22, perfil(YC, .22) - .06, .055 * l], Dl = norm([.62, -.5, .5 * l]), Dw = norm(cruz(Dl, [0, 0, l])), Nn = norm(cruz(Dl, Dw));
        placa([[0, -.022], [.07, -.014], [.125, 0], [.075, .016], [0, .022]].map(function (u) { return [B[0] + Dl[0] * u[0] + Dw[0] * u[1], B[1] + Dl[1] * u[0] + Dw[1] * u[1], B[2] + Dl[2] * u[0] + Dw[2] * u[1]]; }), Nn, .01);
      });

      // ---------- shaders
      var K = 16;
      var vs = 'attribute vec3 aPos; attribute vec3 aNor; attribute float aFin;' +
        'uniform vec3 uP[16]; uniform vec3 uT[16]; uniform vec3 uU[16]; uniform float uL; uniform vec2 uRes;' +
        'varying vec3 vN; varying vec3 vLoc; varying float vFin;' +
        'void main(){ float f = clamp(aPos.x / 1.1, 0., 1.) * 15.; float i0 = floor(min(f, 14.)); float fr = f - i0; int i = int(i0);' +
        ' vec3 P = mix(uP[i], uP[i + 1], fr); vec3 T = normalize(mix(uT[i], uT[i + 1], fr)); vec3 U = normalize(mix(uU[i], uU[i + 1], fr)); vec3 S = normalize(cross(T, U)); U = cross(S, T);' +
        ' vec3 w = P + (U * aPos.y + S * aPos.z) * uL;' +
        ' vN = normalize(T * aNor.x + U * aNor.y + S * aNor.z); vLoc = aPos; vFin = aFin;' +
        ' gl_Position = vec4(w.x / uRes.x * 2. - 1., w.y / uRes.y * 2. - 1., -w.z / (uL * 6.), 1.); }';
      var CORTE = 'uniform sampler2D uCrista; uniform vec2 uTela; uniform float uD;' +   // crista de cada nível (3 linhas × 161 colunas, 16 bits)
        'float crista(float x, float nv){ float f = clamp(x / uTela.x * 160., 0., 159.999); float k = floor(f); float v = (nv + .5) / 3.;' +
        ' vec4 a = texture2D(uCrista, vec2((k + .5) / 161., v)), b = texture2D(uCrista, vec2((k + 1.5) / 161., v));' +
        ' return mix(a.r * 255. * 256. + a.g * 255., b.r * 255. * 256. + b.g * 255., f - k) / 65535. * uTela.y; }';
      var fs = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' + CORTE +
        'varying vec3 vN; varying vec3 vLoc; varying float vFin; uniform vec3 uLuz; uniform float uForca; uniform float uNivel; uniform float uNevoa;' +
        'void main(){ if (gl_FragCoord.y / uD < crista(gl_FragCoord.x / uD, uNivel)) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = vec3(0., 0., 1.);' +
        ' float up = vFin > .5 ? .6 : clamp((vLoc.y + .01) / .09, -1., 1.);' +
        ' vec3 costas = vec3(.05, .38, .78), meio = vec3(.3, .68, .95), barriga = vec3(.93, .97, 1.);' +
        ' vec3 base = mix(barriga, meio, smoothstep(-.55, -.05, up)); base = mix(base, costas, smoothstep(0., .7, up));' +
        ' if (vFin < .5) { vec2 e = vec2(vLoc.x - .118, vLoc.y + .002); float de = length(e * vec2(1., 1.3));' +
        '   base = mix(vec3(.02, .06, .16), base, smoothstep(.0075, .0105, de));' +
        '   float bo = abs(vLoc.y - (-.024 + vLoc.x * .1)); if (vLoc.x < .1 && abs(vLoc.z) > .006) base *= mix(.6, 1., smoothstep(.0, .003, bo)); }' +
        ' float dif = max(dot(N, uLuz), 0.); vec3 col = base * (.42 + .7 * dif);' +
        ' vec3 H = normalize(uLuz + V); float nh = max(dot(N, H), 0.); float sp = (pow(nh, 80.) * 1.4 + pow(nh, 14.) * .25) * uForca;' +
        ' vec3 R = reflect(-V, N); vec3 ceu = mix(vec3(.82, .94, 1.), vec3(.22, .55, .95), clamp(R.y, 0., 1.));' +
        ' vec3 env = (R.y > 0. || vFin > .5) ? ceu : mix(vec3(.82, .94, 1.), vec3(.42, .76, .28), clamp(-R.y * 2.5, 0., 1.) * .7);' +   // nadadeiras só refletem o céu
        ' float fr = pow(1. - max(dot(N, V), 0.), 3.); col = mix(col, env, .16 + .55 * fr);' +
        ' float faixa = smoothstep(.55, .68, R.y) * (1. - smoothstep(.93, 1., R.y)) * smoothstep(-.2, .3, dot(R, uLuz));' +
        ' col += vec3(1.) * (sp + faixa * .42 * uForca);' +
        ' col = mix(col, vec3(.8, .91, 1.), uNevoa); gl_FragColor = vec4(min(col, vec3(1.)), 1.); }';
      // gotinhas: pontos desenhados como esferinhas de vidro
      var vsG = 'attribute vec4 aG; uniform vec2 uRes; varying float vA; varying float vNv; void main(){ gl_Position = vec4(aG.x / uRes.x * 2. - 1., aG.y / uRes.y * 2. - 1., 0., 1.); gl_PointSize = aG.z; vNv = floor(aG.w / 2.); vA = aG.w - vNv * 2.; }';
      var fsG = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' + CORTE +
        'varying float vA; varying float vNv; void main(){ if (gl_FragCoord.y / uD < crista(gl_FragCoord.x / uD, vNv)) discard; vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard;' +
        ' float br = smoothstep(.35, 0., length(p - vec2(-.35, -.35))) + smoothstep(.75, 1., r) * .6; vec3 c = mix(vec3(.55, .82, 1.), vec3(1.), br);' +
        ' float a = (.35 + .65 * br) * vA * smoothstep(1., .8, r); gl_FragColor = vec4(c * a, a); }';
      function prog(v, f) {
        function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
        var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p);
        return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
      }
      var pr = prog(vs, fs), prG = prog(vsG, fsG);
      if (!pr || !prG) { cv.remove(); return null; }
      var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
      var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
      var nI = I.length, gb = gl.createBuffer();
      var loc = { pos: gl.getAttribLocation(pr, 'aPos'), nor: gl.getAttribLocation(pr, 'aNor'), fin: gl.getAttribLocation(pr, 'aFin'),
        P: gl.getUniformLocation(pr, 'uP'), T: gl.getUniformLocation(pr, 'uT'), U: gl.getUniformLocation(pr, 'uU'), L: gl.getUniformLocation(pr, 'uL'),
        res: gl.getUniformLocation(pr, 'uRes'), luz: gl.getUniformLocation(pr, 'uLuz'), forca: gl.getUniformLocation(pr, 'uForca'),
        niv: gl.getUniformLocation(pr, 'uNivel'), nev: gl.getUniformLocation(pr, 'uNevoa'), cri: gl.getUniformLocation(pr, 'uCrista'), tela: gl.getUniformLocation(pr, 'uTela'), d: gl.getUniformLocation(pr, 'uD'),
        criG: gl.getUniformLocation(prG, 'uCrista'), telaG: gl.getUniformLocation(prG, 'uTela'), dG: gl.getUniformLocation(prG, 'uD'),
        g: gl.getAttribLocation(prG, 'aG'), resG: gl.getUniformLocation(prG, 'uRes') };
      var aP = new Float32Array(K * 3), aT = new Float32Array(K * 3), aU = new Float32Array(K * 3), aGt = new Float32Array(4 * 200);

      // ---------- crista do morro do fundo: altura (na tela) em 161 pontos da largura, refeita quando a tela muda
      var mc = document.createElement('canvas').getContext('2d'), morros = caminhos.map(function (c) { return new Path2D(c); }), crista = new Float32Array(3 * 161), cW = 0, cH = 0, cHc = 0;
      var texC = gl.createTexture(), bytes = new Uint8Array(161 * 3 * 4);
      function medeCrista(W, H) {   // altura (y para cima) da crista de cada nível em 161 pontos da largura
        var hc = alturaFixa(colinas) || H * .34, e = Math.max(W / 1600, hc / 400), ox = (W - 1600 * e) / 2, oy = H - 400 * e;
        for (var nv = 0; nv < 3; nv++) for (var k = 0; k <= 160; k++) {
          var x = ((k / 160) * W - ox) / e, lo = 0, hi = 400;
          for (var it = 0; it < 12; it++) { var m = (lo + hi) / 2; if (mc.isPointInPath(morros[nv], x, m)) hi = m; else lo = m; }
          var y = H - (oy + hi * e), v = Math.round(Math.max(0, Math.min(1, y / H)) * 65535), o = (nv * 161 + k) * 4;
          crista[nv * 161 + k] = y; bytes[o] = v >> 8; bytes[o + 1] = v & 255; bytes[o + 2] = 0; bytes[o + 3] = 255;
        }
        gl.bindTexture(gl.TEXTURE_2D, texC);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 161, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        cW = W; cH = H; cHc = hc;
      }
      function cristaEm(x, nv) { var f = Math.max(0, Math.min(160, x / cW * 160)), k = Math.min(159, f | 0), b = nv * 161; return crista[b + k] + (crista[b + k + 1] - crista[b + k]) * (f - k); }

      // ---------- saltos
      var saltos = [], gotas = [], espera = 6 + Math.random() * 8, limpo = true;
      document.addEventListener('aeroqtd', function (e) { if (e.detail === 'golfinhos') espera = Math.min(espera, 1.5); });   // mudou a quantidade: o próximo grupo já vem
      function sorteio(a, b) { return a + (b - a) * Math.random(); }
      var ESC = [.7, .85, 1], NEVOA = [.28, .12, 0];   // por nível: tamanho e névoa (o de trás parece mais longe)
      function novoGrupo(W) {   // sorteia nível, lado e ponto até achar um salto que saia e caia em crista à vista
        for (var tent = 0; tent < 16; tent++) {
          var qG = qtd('golfinhos'), nv = niveis[Math.random() * niveis.length | 0], n = (qG === 3 ? 2 : 1) + (Math.random() * (qG >= 2 ? 4 : 3) | 0), dir = Math.random() < .5 ? 1 : -1;
          var L = Math.max(90, Math.min(150, W * .09)) * ESC[nv], Ta = sorteio(.85, 1.05), vx = dir * L * sorteio(1.5, 2) / Ta;
          var x0 = sorteio(.04, .96) * W, xf = x0 + vx * Ta * 2, ok = true;
          for (var k = 0; k < n && ok; k++) { var xs = x0 - dir * k * L, xe = xs + vx * Ta * 2; ok = xs > 0 && xs < W && xe > 0 && xe < W; }
          if (!ok) continue;
          for (k = 0; k < n; k++) {
            var Lk = L * (k ? sorteio(.8, .92) : 1), xk = x0 - dir * k * L * sorteio(.7, 1.1), h = Lk * sorteio(1.5, 2.3);
            var cr = cristaEm(xk, nv), sobe = h + Lk * 1.05, g = 2 * sobe / (Ta * Ta);
            saltos.push({ t: -k * sorteio(.25, .4), L: Lk, x0: xk, y0: cr - Lk * 1.05, vx: dir * Lk * (vx / dir / L), vy: g * Ta, g: g, z: 0, nv: nv,
              rol: sorteio(.25, .45), dir: dir, saiu: false, mergulhou: false });
          }
          return true;
        }
        return false;
      }
      function pos(d, t, o) {   // trajetória do focinho; antes do salto, uma reta subindo (escondida atrás do morro)
        var tt = Math.max(0, t), x = d.x0 + d.vx * t, y = d.y0 + d.vy * t - .5 * d.g * tt * tt;
        o[0] = x; o[1] = y; o[2] = d.vx; o[3] = d.vy - d.g * tt;
      }
      var tmp = [0, 0, 0, 0];
      function espinha(d) {   // 16 pontos voltando no tempo pela trajetória, espaçados pelo comprimento do corpo
        var t = d.t, seg = d.L * 1.1 / (K - 1), cr = Math.cos(d.rol), sr = Math.sin(d.rol);
        for (var k = 0; k < K; k++) {
          pos(d, t, tmp);
          var sp = Math.sqrt(tmp[2] * tmp[2] + tmp[3] * tmp[3]) || 1, dx = tmp[2] / sp, dy = tmp[3] / sp;
          aP[k * 3] = tmp[0]; aP[k * 3 + 1] = tmp[1]; aP[k * 3 + 2] = d.z;
          aT[k * 3] = -dx; aT[k * 3 + 1] = -dy; aT[k * 3 + 2] = 0;
          var ux = -dy * d.dir, uy = dx * d.dir;   // costas para fora da curva
          aU[k * 3] = ux * cr; aU[k * 3 + 1] = uy * cr; aU[k * 3 + 2] = sr;   // girado um pouco para a câmera: vemos o dorso
          t -= seg / sp;
        }
      }
      // respingo ao sair e ao mergulhar. As gotinhas que passam atrás de um card podem bater no vidro dele e virar
      // gotas do card (respingaNoVidro, nas gotas dos cards): os cards na tela são medidos uma vez, aqui
      function respingo(x, y, vx, vy, L, nv) {
        var vidros = vidrosNaTela();
        for (var k = 0; k < 9; k++) gotas.push({ nv: nv, x: x, y: y, vx: vx * sorteio(.1, .35) + sorteio(-1, 1) * L * .9, vy: Math.abs(vy) * sorteio(.15, .4) + sorteio(.2, 1) * L * 1.2,
          r: sorteio(3, 6.5) * L / 100, v: 0, vida: sorteio(.7, 1.2), vidros: vidros, bate: Math.random() < .6 });
      }
      function passo(dt, W, H, sx, sy, forca, D) {
        if (W !== cW || H !== cH || (alturaFixa(colinas) || 0) !== cHc) {
          medeCrista(W, H); cv.width = Math.round(W * D); cv.height = Math.round(H * D); cv.style.width = W + 'px'; cv.style.height = H + 'px';
        }
        espera -= dt;
        if (espera <= 0 && !saltos.length) espera = novoGrupo(W) ? sorteio(14, 28) * [2, 1, .5, .25][qtd('golfinhos')] : .7;   // Quantidade: intervalo entre grupos   // sem lugar à vista agora: tenta de novo logo
        // sem golfinho no ar o canvas sai de cena (display none): não fica uma camada de tela inteira vazia para a GPU juntar
        if (!saltos.length && !gotas.length) { if (!limpo) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); limpo = true; cv.style.display = 'none'; } return; }
        if (limpo) cv.style.display = '';
        limpo = false;
        gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.enableVertexAttribArray(loc.pos); gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 28, 0);
        gl.enableVertexAttribArray(loc.nor); gl.vertexAttribPointer(loc.nor, 3, gl.FLOAT, false, 28, 12);
        gl.enableVertexAttribArray(loc.fin); gl.vertexAttribPointer(loc.fin, 1, gl.FLOAT, false, 28, 24);
        gl.uniform2f(loc.res, W, H); gl.uniform1f(loc.forca, forca);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texC); gl.uniform1i(loc.cri, 0); gl.uniform2f(loc.tela, W, H); gl.uniform1f(loc.d, cv.width / W);
        saltos.sort(function (a, b) { return b.nv - a.nv; });   // o laço vai do fim ao começo: os de trás são desenhados primeiro
        for (var k = saltos.length - 1; k >= 0; k--) {
          var d = saltos[k]; d.t += dt;
          pos(d, d.t, tmp);
          var cr = cristaEm(tmp[0], d.nv);
          if (!d.saiu && d.t > 0 && tmp[1] > cr) { d.saiu = true; respingo(tmp[0], cr, tmp[2], tmp[3], d.L, d.nv); }
          if (d.saiu && !d.mergulhou && tmp[3] < 0 && tmp[1] < cr) { d.mergulhou = true; respingo(tmp[0], cr, tmp[2], tmp[3], d.L, d.nv); }
          espinha(d);
          var cauda = aP[(K - 1) * 3 + 1], cx = aP[(K - 1) * 3];
          if (d.mergulhou && cauda < cristaEm(cx, d.nv) - d.L * .25) { saltos.splice(k, 1); continue; }
          if (d.t < 0) continue;
          var lx = sx - tmp[0], ly = (H - sy) - tmp[1], lz = Math.sqrt(lx * lx + ly * ly) * .55, lm = Math.sqrt(lx * lx + ly * ly + lz * lz) || 1;
          gl.uniform3f(loc.luz, lx / lm, ly / lm, lz / lm);
          gl.uniform1f(loc.niv, d.nv); gl.uniform1f(loc.nev, NEVOA[d.nv]); gl.clear(gl.DEPTH_BUFFER_BIT);
          gl.uniform3fv(loc.P, aP); gl.uniform3fv(loc.T, aT); gl.uniform3fv(loc.U, aU); gl.uniform1f(loc.L, d.L);
          gl.drawElements(gl.TRIANGLES, nI, gl.UNSIGNED_SHORT, 0);
        }
        gl.disableVertexAttribArray(loc.nor); gl.disableVertexAttribArray(loc.fin);
        // gotinhas
        var n = 0;
        for (k = gotas.length - 1; k >= 0; k--) {
          var g = gotas[k]; g.v += dt; g.vy -= 900 * dt * (g.r / 4); g.x += g.vx * dt; g.y += g.vy * dt;
          if (g.v > g.vida) { gotas.splice(k, 1); continue; }
          // passando atrás de um card (depois de subir um pouco): bate no vidro e gruda nele
          if (g.bate && g.v > .12 && g.vidros.length && Math.random() < dt * 9) {
            var ty = H - g.y, vd = null;
            for (var q = 0; q < g.vidros.length; q++) { var b = g.vidros[q]; if (g.x > b.l && g.x < b.r && ty > b.t && ty < b.b) { vd = b; break; } }
            if (vd && respingaNoVidro(vd.c, g.x - vd.l, ty - vd.t, g.r)) { gotas.splice(k, 1); continue; }
          }
          if (n < 200) { aGt[n * 4] = g.x; aGt[n * 4 + 1] = g.y; aGt[n * 4 + 2] = g.r * 2 * D; aGt[n * 4 + 3] = Math.min(.999, 1 - Math.pow(g.v / g.vida, 3)) + g.nv * 2; n++; }
        }
        if (n) {
          gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.useProgram(prG); gl.uniform2f(loc.resG, W, H); gl.uniform1i(loc.criG, 0); gl.uniform2f(loc.telaG, W, H); gl.uniform1f(loc.dG, cv.width / W);
          gl.bindBuffer(gl.ARRAY_BUFFER, gb); gl.bufferData(gl.ARRAY_BUFFER, aGt.subarray(0, n * 4), gl.DYNAMIC_DRAW);
          gl.disableVertexAttribArray(loc.pos); gl.enableVertexAttribArray(loc.g); gl.vertexAttribPointer(loc.g, 4, gl.FLOAT, false, 16, 0);
          gl.drawArrays(gl.POINTS, 0, n); gl.disableVertexAttribArray(loc.g);
        }
      }
      return { passo: passo };
    }

    var MORROS = [ // [caminho, cor de cima, cor de baixo] de trás para frente (viewBox 1600×400)
      ['M0 236C260 168 640 132 1010 176S1430 222 1600 186V400H0Z', '#94dc55', '#5cb532'],
      ['M0 298C230 226 560 206 880 252S1340 330 1600 278V400H0Z', '#72d034', '#3c9a1c'],
      ['M0 352C280 318 540 314 820 340S1320 388 1600 356V400H0Z', '#5ec42b', '#2b8513']
    ];
    function capim() { // tufos sorteados num ladrilho 90×23 (escuros e claros), para a textura não parecer listrada
      var esc = '', cla = '';
      for (var i = 0; i < 26; i++) {
        var x = Math.random() * 90, y = 4 + Math.random() * 19, h = 2.5 + Math.random() * 4, d = (Math.random() - .5) * 3;
        var tr = 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'q' + (d * .3).toFixed(1) + ' ' + (-h * .6).toFixed(1) + ' ' + d.toFixed(1) + ' ' + (-h).toFixed(1);
        if (i % 3) esc += tr; else cla += tr;
      }
      return '<path d="' + esc + '" stroke="#1d640c" stroke-opacity=".3" stroke-width=".9" fill="none" stroke-linecap="round"/>' +
        '<path d="' + cla + '" stroke="#eaffc4" stroke-opacity=".35" stroke-width=".8" fill="none" stroke-linecap="round"/>';
    }
    // região visível de um morro (o que os da frente não cobrem), para recortar as camadas de luz e sombra dele
    function regiaoSvg(i) {
      return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><defs><mask id="r"><path d="' + MORROS[i][0] + '" fill="#fff"/>' +
        (i < MORROS.length - 1 ? '<path d="' + MORROS[i + 1][0] + '" fill="#000"/>' : '') + '</mask></defs><rect width="1600" height="400" mask="url(#r)"/></svg>';
    }
    function colinasSvg() {
      var defs = '', corpo = '';
      MORROS.forEach(function (m, i) {
        defs += '<linearGradient id="m' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + m[1] + '"/><stop offset="1" stop-color="' + m[2] + '"/></linearGradient>';
        corpo += '<path d="' + m[0] + '" fill="url(#m' + i + ')"/>' +
          '<path d="' + m[0] + '" fill="url(#luz)"/>' +                       // sol vindo do alto à esquerda
          '<path d="' + m[0] + '" fill="url(#capim)" opacity="' + (.25 + i * .25) + '"/>' + // textura de capim (mais nítida perto)
          '<path d="' + m[0] + '" fill="none" stroke="#e9ffd0" stroke-opacity="' + (.55 - i * .12) + '" stroke-width="3" filter="url(#bb)"/>'; // brilho na crista
      });
      defs += '<radialGradient id="luz" cx="300" cy="120" r="1100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fffbe0" stop-opacity=".32"/><stop offset=".45" stop-color="#fffbe0" stop-opacity=".05"/><stop offset="1" stop-color="#0d3a06" stop-opacity=".22"/></radialGradient>' +
        '<filter id="bb" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>' +
        '<pattern id="capim" width="90" height="23" patternUnits="userSpaceOnUse">' + capim() + '</pattern>' +
        '<linearGradient id="nevoa" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#e6f6ff" stop-opacity=".22"/><stop offset=".7" stop-color="#e6f6ff" stop-opacity="0"/></linearGradient>';
      // névoa azulada só no morro do fundo (perspectiva aérea)
      corpo = corpo.replace('<path d="' + MORROS[1][0] + '" fill="url(#m1)"/>', '<path d="' + MORROS[0][0] + '" fill="url(#nevoa)"/><path d="' + MORROS[1][0] + '" fill="url(#m1)"/>');
      return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><defs>' + defs + '</defs>' + corpo + '</svg>';
    }
    // sombra leve da cor do céu nas cristas: uma faixa desfocada ao longo do alto de cada morro, só dentro dele,
    // mais forte nos picos (degradê de cima para baixo entre o pico e o vale da crista) e mais fraca nos de trás
    var CRISTA = [[132, 236], [206, 330], [314, 388]];
    function tomSvg() {
      var defs = '<filter id="b" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>', corpo = '';
      MORROS.forEach(function (m, i) {
        var c = CRISTA[i], a = [.55, .8, 1][i];
        defs += '<linearGradient id="g' + i + '" gradientUnits="userSpaceOnUse" x1="0" y1="' + c[0] + '" x2="0" y2="' + c[1] + '"><stop offset="0" stop-color="#fff" stop-opacity="' + a + '"/><stop offset="1" stop-color="#fff" stop-opacity="' + (a * .3).toFixed(2) + '"/></linearGradient>' +
          '<mask id="r' + i + '"><path d="' + m[0] + '" fill="#fff"/>' + (i < MORROS.length - 1 ? '<path d="' + MORROS[i + 1][0] + '" fill="#000"/>' : '') + '</mask>';
        corpo += '<g mask="url(#r' + i + ')"><path d="' + m[0] + '" fill="none" stroke="url(#g' + i + ')" stroke-width="34" filter="url(#b)"/></g>';
      });
      return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><defs>' + defs + '</defs>' + corpo + '</svg>';
    }
    function uri(svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; }
    // gramado pintado num canvas (uma vez, em pedaços para não travar): o SVG acima fica só de prévia até ele ficar pronto.
    // Cada ponto do morro ganha cor conforme a luz (encosta virada para o sol à esquerda fica mais clara, crista acesa,
    // manchas grandes e médias de capim mais claro/escuro, névoa no morro do fundo) e por cima vão milhares de folhas de
    // capim em perspectiva: miúdas e densas no fundo, maiores na frente, deitando para a direita com a brisa; na crista
    // elas furam o contorno (a borda não fica lisa como recorte).
    function pintaGramado(pronto, mapasLuz) {
      var LW = 1600, LH = 400, S = Math.max(1, Math.min(2, (screen.width || 1600) * (window.devicePixelRatio || 1) / LW));
      var tops = MORROS.map(function (m) {   // altura da crista em cada x (curvas C/S do caminho)
        var v = m[0].match(/-?\d+(\.\d+)?/g).map(Number), y = new Float32Array(LW + 1);
        var P = [[v[0], v[1]], [v[2], v[3]], [v[4], v[5]], [v[6], v[7]]], Q = [[2 * v[6] - v[4], 2 * v[7] - v[5]], [v[8], v[9]], [v[10], v[11]]];
        var segs = [P, [P[3], Q[0], Q[1], Q[2]]], last = 0;
        segs.forEach(function (s) {
          for (var k = 0; k <= 400; k++) {
            var u = k / 400, a = (1 - u) * (1 - u) * (1 - u), b = 3 * u * (1 - u) * (1 - u), c = 3 * u * u * (1 - u), d = u * u * u;
            var x = a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], yy = a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1];
            for (var xi = last; xi <= Math.min(LW, Math.floor(x)); xi++) y[xi] = yy;
            last = Math.max(last, Math.floor(x) + 1);
          }
        });
        return y;
      });
      function topo(i, x) { return tops[i][Math.max(0, Math.min(LW, Math.round(x)))]; }
      function morroEm(x, y) { for (var i = MORROS.length - 1; i >= 0; i--) if (y >= topo(i, x)) return i; return 0; }
      if (mapasLuz) mapasLuz(MORROS.map(function (m, i) {
        var w = 800, h = 200, c = document.createElement('canvas'); c.width = w; c.height = h;
        var cc = c.getContext('2d'), im = cc.createImageData(w, h), d = im.data;
        for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
          var X = x * 2 + 1, Y = y * 2 + 1, t = topo(i, X), cob = Math.min(1, (Y - t) / 2 + .5);
          if (i < MORROS.length - 1) cob = Math.min(cob, (topo(i + 1, X) - Y) / 2 + .5);
          if (cob <= 0) continue;
          var dep = Y - t, sl = (topo(i, X + 8) - topo(i, X - 8)) / 16;
          var r = .42 + Math.max(-.4, Math.min(.5, -sl * 2.6)) + Math.exp(-dep / 18) * .38 - Math.min(dep / 220, .3);
          if (i < MORROS.length - 1) r -= Math.exp(-Math.max(0, topo(i + 1, X) - Y) / 18) * .35;
          var o = (y * w + x) * 4; d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.max(.06, Math.min(1, r)) * cob * 255;
        }
        cc.putImageData(im, 0, 0); return c.toDataURL();
      }));
      var sd = Math.random() * 100;
      function hs(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
      function vn(x, y) {
        var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        var a = hs(ix, iy), b = hs(ix + 1, iy), c = hs(ix, iy + 1), d = hs(ix + 1, iy + 1);
        return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
      }
      function fbm(x, y, o) { var v = 0, a = .5, t = 0; for (var i = 0; i < o; i++) { v += a * vn(x, y); t += a; x = x * 2.03 + 17.3; y = y * 2.03 + 5.1; a *= .5; } return v / t; }
      // [escuro, claro] de trás para frente, e quanto de névoa (cor do céu) cada morro leva
      var PAL = [[[70, 150, 48], [190, 232, 112]], [[50, 134, 30], [164, 222, 78]], [[36, 112, 20], [146, 210, 60]]], NEVOA = [.2, .06, 0], CEU = [205, 230, 246];
      var cor = document.createElement('canvas'); cor.width = LW; cor.height = LH;
      var cx = cor.getContext('2d'), img = cx.createImageData(LW, LH), px = img.data, fila = [];
      for (var y0 = 0; y0 < LH; y0 += 50) fila.push((function (y0) { return function () {   // cor de base, 50 linhas por vez
        for (var y = y0; y < y0 + 50; y++) for (var x = 0; x < LW; x++) {
          var i = morroEm(x, y), t = topo(i, x), dep = Math.max(0, y - t), sl = (topo(i, x + 6) - topo(i, x - 6)) / 12;
          var v = .48 + Math.max(-.36, Math.min(.36, -sl * 1.8))                     // encosta virada para o sol x à sombra
            + Math.exp(-dep / 16) * .22 - Math.min(dep / 200, .3)                      // crista acesa, pé mais escuro (volume)
            + Math.exp(-(dep - 12) * (dep - 12) / 90) * .14 * Math.max(0, .3 - sl * 3)   // brilho acetinado do capim, logo abaixo da crista ao sol
            + (fbm(x / 230 + sd, y / 62, 3) - .5) * .62 + (fbm(x / 46 + sd, y / 13, 2) - .5) * .2;   // manchas de capim
          if (i < MORROS.length - 1) v -= Math.exp(-Math.max(0, topo(i + 1, x) - y) / 26) * .3;   // vale à sombra logo atrás da crista da frente
          v = Math.max(0, Math.min(1, v));
          var sol = Math.exp(-((x - 150) * (x - 150)) / 520000) * .16, p = PAL[i], o = (y * LW + x) * 4;
          for (var c = 0; c < 3; c++) {
            var q = p[0][c] + (p[1][c] - p[0][c]) * v; q += (255 - q) * sol * (c === 2 ? .4 : 1); q += (CEU[c] - q) * NEVOA[i];
            px[o + c] = q;
          }
          px[o + 3] = 255;
        }
      }; })(y0));
      var out = document.createElement('canvas'); out.width = Math.round(LW * S); out.height = Math.round(LH * S);
      var g = out.getContext('2d');
      fila.push(function () {
        cx.putImageData(img, 0, 0);
        g.scale(S, S); g.save(); g.clip(new Path2D(MORROS[0][0])); g.drawImage(cor, 0, 0); g.restore();
      });
      function acimaDe(i) {   // região acima da crista do morro i (o que os morros da frente não cobrem)
        var p = new Path2D(); p.moveTo(-10, -60); p.lineTo(LW + 10, -60); p.lineTo(LW + 10, topo(i, LW));
        for (var x = LW; x >= 0; x -= 4) p.lineTo(x, topo(i, x)); p.lineTo(-10, topo(i, 0)); p.closePath(); return p;
      }
      function persp(y) { var u = Math.max(0, Math.min(1, (y - 130) / 270)); return .32 + .68 * Math.pow(u, 1.15); }
      MORROS.forEach(function (m, i) { fila.push(function () {
        g.save(); g.clip(new Path2D(m[0])); if (i < MORROS.length - 1) g.clip(acimaDe(i + 1));
        // baldes: 4 espessuras × 3 tons (sombra, verde claro, ponta dourada ao sol), cada um num caminho só
        var B = [], k, n = [16000, 14000, 12000][i];
        for (k = 0; k < 12; k++) B.push(new Path2D());
        for (k = 0; k < n * 3; k++) {
          var x = Math.random() * LW, t = topo(i, x), y = t + Math.pow(Math.random(), 1.6) * (LH - t);
          if (i < MORROS.length - 1 && y >= topo(i + 1, x) + 2) continue;
          var p = persp(y); if (Math.random() > Math.pow(.42 / p, 2)) continue;
          var L = (3 + Math.random() * 6) * p * (1 + Math.exp(-(y - t) / 10) * .3), lean = (Math.random() < .8 ? 1 : -1) * (.15 + Math.random() * .4) * L;
          var tom = Math.random(), b = Math.min(3, Math.floor(p * 4)) * 3 + (tom < .5 ? 0 : tom < .9 ? 1 : 2);
          B[b].moveTo(x, y); B[b].quadraticCurveTo(x + lean * .2, y - L * .6, x + lean, y - L);
        }
        var TONS = ['rgba(18,62,8,.3)', 'rgba(205,250,150,.24)', 'rgba(250,255,190,.34)'];
        g.lineCap = 'round';
        for (k = 0; k < 12; k++) { var lv = Math.floor(k / 3); g.lineWidth = .45 + lv * .3; g.globalAlpha = .4 + lv * .2; g.strokeStyle = TONS[k % 3]; g.stroke(B[k]); }   // longe: capim mais discreto
        g.globalAlpha = 1;
        g.restore();
        // crista: folhas que furam o contorno, na cor do próprio morro ali
        g.save(); if (i < MORROS.length - 1) g.clip(acimaDe(i + 1));
        for (var x = 0; x < LW; x += .8) {
          var t = topo(i, x), yr = t + 1 + Math.random() * 2.5, p = persp(yr) * (i ? 1 : .9), L = (1.5 + Math.random() * 3.5) * p * 1.3;
          var o = (Math.min(LH - 1, Math.round(yr + 2)) * LW + Math.round(Math.min(LW - 1, x))) * 4, f = .82 + Math.random() * .3;
          g.strokeStyle = 'rgb(' + (px[o] * f | 0) + ',' + (px[o + 1] * f | 0) + ',' + (px[o + 2] * f | 0) + ')';
          g.lineWidth = .4 + p * .5; g.beginPath(); g.moveTo(x, yr); g.quadraticCurveTo(x + .3, yr - L * .6, x + (.2 + Math.random() * .5) * L, yr - L); g.stroke();
        }
        g.restore();
      }); });
      // profundidade: quanto mais longe (morro de trás e alto de cada encosta), mais desfocado o capim. O desfoque não
      // é uniforme: manchas de ruído fractal (como o das nuvens) deixam uns trechos mais nítidos e outros mais apagados,
      // como névoa leve sobre o campo. Feito uma vez: três cópias desfocadas e, para cada ponto, a mistura entre elas
      // (em alfa pré-multiplicado, para a crista do fundo esfumar contra o céu sem franja escura)
      var RB = [.8, 1.7, 3.2], bl = [], fim, oW = out.width, oH = out.height;
      var DIST = [.18, -.02, -.35];   // longe -> perto, por morro
      fila.push(function () {
        var c = document.createElement('canvas'); c.width = oW; c.height = oH;
        var cc = c.getContext('2d', { willReadFrequently: true }); cc.filter = 'blur(1px)';
        if (cc.filter !== 'blur(1px)') return;   // navegador sem filtro no canvas: fica o gramado nítido
        RB.forEach(function (r) { cc.clearRect(0, 0, oW, oH); cc.filter = 'blur(' + (r * S).toFixed(2) + 'px)'; cc.drawImage(out, 0, 0); bl.push(cc.getImageData(0, 0, oW, oH).data); });
        fim = g.getImageData(0, 0, oW, oH);
      });
      for (var r0 = 0; r0 < oH; r0 += 60) fila.push((function (r0) { return function () {
        if (!fim) return;
        var d = fim.data, L = [d, bl[0], bl[1], bl[2]];
        for (var yy = r0; yy < Math.min(oH, r0 + 60); yy++) {
          var Y = yy / S;
          for (var xx = 0; xx < oW; xx++) {
            var X = xx / S, i = morroEm(X, Y);
            var u = Math.max(0, Math.min(1, (Y - 130) / 270)), dist = 1 - u + DIST[i];
            dist *= Math.max(0, .1 + 1.9 * (fbm(X / 300 + sd, Y / 60 + 3.7, 3) - .5) + .75);   // manchas de névoa
            var v = Math.max(0, Math.min(2.999, dist * 3)); if (v < .04) continue;
            var k = Math.floor(v), f = v - k, A = L[k], B = L[k + 1], o = (yy * oW + xx) * 4;
            var aa = A[o + 3] * (1 - f), ab = B[o + 3] * f, al = aa + ab;
            if (al < .5) { d[o + 3] = 0; continue; }
            d[o] = (A[o] * aa + B[o] * ab) / al; d[o + 1] = (A[o + 1] * aa + B[o + 1] * ab) / al; d[o + 2] = (A[o + 2] * aa + B[o + 2] * ab) / al; d[o + 3] = al;
          }
        }
      }; })(r0));
      fila.push(function () { if (fim) g.putImageData(fim, 0, 0); bl = fim = null; });
      fila.push(function () { out.toBlob(function (b) { if (b) pronto(URL.createObjectURL(b)); }); });
      (function anda() { var f = fila.shift(); if (!f) return; f(); setTimeout(anda, 0); })();
    }
    var colinas = el('aeroc-colinas'); colinas.style.backgroundImage = uri(colinasSvg());
    var tom = el('aeroc-colinas-tom'); tom.style.webkitMaskImage = tom.style.maskImage = uri(tomSvg());
    // luz e sombra de cada morro, em camadas separadas: cada nível tem a sua luz (o de trás, mais longe, recebe a brisa
    // mais devagar, em faixas mais estreitas e mais fracas, com o azul da distância) e a luz que corre é multiplicada pelo
    // mapa de luz do morro (encosta ao sol e crista refletem mais, vale e pé quase nada): a faixa acende o relevo em vez
    // de pintar tudo por igual. As sombras das nuvens caem cada uma num morro, achatadas pela perspectiva.
    var NIVEL = [{ k: .55, lg: .6, a: .6, yc: 205 }, { k: .78, lg: .8, a: .85, yc: 288 }, { k: 1, lg: 1, a: 1, yc: 372 }];
    var luzes = MORROS.map(function (m, i) {
      var l = el('aeroc-colinas-luz aeroc-luz-n' + i), s = el('aeroc-colinas-luz'), reg = uri(regiaoSvg(i));
      l.style.webkitMaskImage = l.style.maskImage = s.style.webkitMaskImage = s.style.maskImage = reg;
      function f(pai, cls) { var e = document.createElement('div'); e.className = cls; pai.appendChild(e); return e; }
      return { l: l, s: s, n: NIVEL[i], f: f, brisas: [0, 1, 2].map(function () { return { e: f(l, 'aeroc-brisa'), r: null }; }), sombras: [] };
    });
    function sombraNuvem(n, k) { var L = luzes[[0, 1, 2, 1, 2][k % 5]]; L.sombras.push({ e: L.f(L.s, 'aeroc-sombra'), n: n }); }
    nuvens.forEach(sombraNuvem);
    // nuvens do horizonte: na parte mais baixa do céu, logo acima dos morros e ATRÁS deles (mesma camada das outras
    // nuvens). Longe, então menores, mais claras e mais lentas; a base some atrás da crista do morro do fundo.
    // Mesma nuvem das de cima (forma, gás e luz), sem sombra no morro. Quantas: segue a quantidade de nuvens.
    // [quanto a base desce atrás da crista (fração da altura da nuvem), largura base, velocidade, opacidade]
    var HOR_BASE = [[.3, 300, 2.2, .9], [.4, 380, 1.6, .85], [.25, 230, 2.8, .8], [.35, 330, 1.9, .88], [.3, 260, 2.4, .82]], HOR_QTD = [1, 3, 4, 5];
    var horizonte = [];
    function criaHorizonte(i) {
      var n = HOR_BASE[i % HOR_BASE.length], c = { e: null, desce: n[0], tam: n[1], v: n[2], x: (i * .41 + .17) % 1, w: n[1], vez: 0, op: n[3], ativa: true };
      if (!GL) {   // sem WebGL: elemento logo depois da última nuvem do céu (antes dos morros, então fica atrás deles)
        var ref = horizonte.length ? horizonte[horizonte.length - 1].e : nuvens[nuvens.length - 1].e;
        c.e = elApos('aeroc-nuvem', ref); c.cam = [document.createElement('i'), document.createElement('i')];
        c.cam.forEach(function (q) { c.e.appendChild(q); });
        c.e.style.opacity = n[3];
      }
      formaNuvem(c);
      return c;
    }
    function ajustaHorizonte() {
      var q = HOR_QTD[qtd('nuvens')];
      while (horizonte.length < q) horizonte.push(criaHorizonte(horizonte.length));
      horizonte.forEach(function (n, i) { n.ativa = i < q; if (n.e) n.e.style.display = n.ativa ? '' : 'none'; });
    }
    ajustaHorizonte();
    function quandoClassico(fn) {   // já, ou assim que o tema 3D sair da frente
      if (!html.getAttribute('data-cena')) return fn();
      new MutationObserver(function (l, o) { if (!html.getAttribute('data-cena')) { o.disconnect(); fn(); } }).observe(html, { attributes: true, attributeFilter: ['data-cena'] });
    }
    quandoClassico(function () { pintaGramado(function (url) { colinas.style.backgroundImage = 'url("' + url + '")'; },
      function (mapas) { mapas.forEach(function (u, i) { luzes[i].l.style.webkitMaskImage = luzes[i].l.style.maskImage = 'url("' + u + '")'; }); }); });
    var golf;   // golfinhos: criados no primeiro quadro (o WebGL só nasce com o tema em uso); null = sem WebGL
    var brisaX = 0;
    // faixa de luz inclinada (a onda de vento atravessa a encosta na diagonal)
    function faixa(e, x, lg, op) { e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) skewX(-32deg) scale(' + (lg / 100).toFixed(3) + ',1)'; e.style.opacity = op.toFixed(2); }
    function morros(t, dt, W, H) {
      var ch = alturaFixa(luzes[0].l) || H * .34, e = Math.max(W / 1600, ch / 400), oy = ch - 400 * e, inc = ch * .65;
      brisaX += (55 + brisa * 90) * dt;
      luzes.forEach(function (L, i) {
        var n = L.n, larg = Math.max(260, W * .3) * n.lg, volta = W + larg * 2 + inc;
        // brisa de fundo: cada nível com a sua velocidade e a sua fase
        faixa(L.brisas[0].e, ((brisaX * n.k + i * W * .37) % volta) - larg, larg, (.5 + brisa) * n.a);
        for (var j = 1; j < L.brisas.length; j++) {
          var b = L.brisas[j];
          if (b.r && rajadas.indexOf(b.r) < 0) b.r = null;
          if (!b.r) for (var q = 0; q < rajadas.length; q++) if (!L.brisas.some(function (o) { return o.r === rajadas[q]; })) { b.r = rajadas[q]; break; }
          if (!b.r) { b.e.style.opacity = 0; continue; }
          var lg = b.r.cauda * .9 * n.lg;   // frente da rajada com a luz vindo atrás dela; longe, ela anda menos na tela
          faixa(b.e, b.r.frente * n.k - lg, lg, Math.min(1, b.r.forca * .75) * n.a);
        }
        // sombras das nuvens: o sol está no alto à esquerda, então caem à direita e embaixo de cada nuvem
        L.sombras.forEach(function (s) {
          if (!s.n.ativa) { s.e.style.opacity = 0; return; }
          var nv = s.n, cx = nv.x * (W + nv.w + 30) - nv.w - 30 + nv.w * .5 + 140, sw = nv.w * 1.7 * n.lg, sh = (40 + nv.w * .12) * n.lg * n.lg;
          tr(s.e, cx - sw / 2, oy + n.yc * e - sh / 2 + nv.y * 60 * n.lg, sw / 100, sh / 100);
          s.e.style.opacity = n.a;
        });
      });
    }

    // ===== VENTO: um campo só para a cena toda =====
    // brisa de fundo (sempre da esquerda para a direita, força variando devagar) + rajadas que atravessam a
    // tela: a frente entra pela esquerda e, depois que passa por um ponto, o vento ali sobe e vai morrendo.
    var brisa = .3, rajadas = [], proxRajada = 8 + Math.random() * 10;
    function ventoEm(x) {
      var v = brisa;
      for (var i = 0; i < rajadas.length; i++) {
        var r = rajadas[i], d = r.frente - x;
        if (d > 0) v += r.forca * Math.min(1, d / 180) * Math.exp(-d / r.cauda);
      }
      return v;
    }
    function ventoPasso(t, dt, W) {
      brisa = .28 + Math.sin(t * .13) * .14 + Math.sin(t * .31 + 1) * .08;
      if (!dt) return;
      proxRajada -= dt;
      if (proxRajada <= 0) { proxRajada = 15 + Math.random() * 20; rajadas.push({ frente: -200, vel: 380 + Math.random() * 260, forca: 1.1 + Math.random() * .9, cauda: 500 + Math.random() * 500 }); }
      for (var i = rajadas.length - 1; i >= 0; i--) {
        var r = rajadas[i]; r.frente += r.vel * dt;
        if (r.frente - r.cauda * 4 > W) rajadas.splice(i, 1);
      }
    }

    // borboletas na linguagem da borboleta do MSN (formas e cores próprias): vista em ¾, quatro asas lisas e
    // translúcidas que se sobrepõem (onde cruzam, as cores se misturam), degradê do lado do corpo (claro) para a
    // ponta, borda escurecida por dentro em vez de contorno, corpo em cápsula inclinada por cima de tudo.
    // As asas do lado de lá (fe, te) ficam atrás das do lado de cá (fd, td). O desenho olha para cima e para a
    // esquerda; voando para a direita, a borboleta é espelhada.
    var EIXO_B = 21, OX_B = 52, OY_B = 56;   // inclinação do corpo e o ponto do eixo (viewBox 100×100)
    var ASAS_B = {
      fe: 'M51 44C43 33 27 22 13 19C4 17 0 23 2 31C6 46 24 63 41 71C50 75 57 60 51 44Z',
      te: 'M53 52C45 44 33 42 30 51C27 63 32 80 44 90C51 96 59 94 60 84C61 72 60 61 53 52Z',
      fd: 'M47 50C47 33 59 14 79 6C92 1 100 9 99 24C98 42 95 52 85 60C73 69 58 70 52 63C48 59 47 55 47 50Z',
      td: 'M54 52C63 42 80 39 91 46C98 51 98 65 95 76C92 86 85 91 76 90C66 89 59 80 57 70C55 63 54 57 54 52Z'
    };
    // paletas: cada asa [claro, fundo] e o corpo
    var PAL_B = [
      { fe: ['#62b4ea', '#1478c8'], te: ['#8fd68a', '#0aa04a'], fd: ['#f6a868', '#e2501e'], td: ['#ffd84a', '#f0a030'], c: ['#7a86d0', '#3a4aa8'] },   // msn
      { fe: ['#7fe0e8', '#109aa8'], te: ['#9ad0ff', '#2a6ae0'], fd: ['#a8f0d0', '#18b080'], td: ['#c8b8ff', '#7050e0'], c: ['#5a8ac8', '#2a4a8a'] },   // lagoa
      { fe: ['#d0a8ff', '#7a3ae0'], te: ['#ffa8d8', '#e03a9a'], fd: ['#ff9ac0', '#e0306a'], td: ['#ffc8a0', '#f07a40'], c: ['#9a70c8', '#5a2a8a'] },   // orquídea
      { fe: ['#b8e860', '#58a818'], te: ['#7ad8b0', '#10a070'], fd: ['#ffe070', '#f0b010'], td: ['#ffb070', '#f06a20'], c: ['#7aa060', '#3a6a28'] },   // pomar
      { fe: ['#a8dcff', '#3a8ae8'], te: ['#c8f0ff', '#58b8e8'], fd: ['#80c8ff', '#1a6ad8'], td: ['#b0e8ff', '#3aa0e0'], c: ['#6a7ac8', '#2a3a8a'] }    // céu
    ];
    function borboletaSvg(k, uid, parte) {   // parte 'tras': só as asas do lado de lá; 'frente': corpo e asas de cá
      var P = PAL_B[k], id = uid + '_', d = '';
      function asa(n, x1, y1, x2, y2) {
        var c = P[n], f = ASAS_B[n];
        d += '<linearGradient id="' + id + n + '" gradientUnits="userSpaceOnUse" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '">' +
          '<stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' +
          '<clipPath id="' + id + n + 'k"><path d="' + f + '"/></clipPath>';
        return '<g class="asa ' + n + '"><g opacity="' + (n[0] === 'f' ? .84 : .94) + '"><path d="' + f + '" fill="url(#' + id + n + ')"/>' +
          '<g clip-path="url(#' + id + n + 'k)" fill="none" stroke="' + c[1] + '"><path d="' + f + '" stroke-width="7" stroke-opacity=".12"/>' +
          '<path d="' + f + '" stroke-width="3.5" stroke-opacity=".14"/><path d="' + f + '" stroke-width="1.4" stroke-opacity=".18"/></g></g></g>';
      }
      var fe = asa('fe', 22, 52, 30, 30), te = asa('te', 36, 60, 54, 90), fd = asa('fd', 52, 56, 92, 20), td = asa('td', 58, 64, 92, 80);
      d += '<linearGradient id="' + id + 'c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + P.c[1] + '"/><stop offset=".55" stop-color="' + P.c[0] + '"/><stop offset="1" stop-color="' + P.c[1] + '"/></linearGradient>';
      if (parte === 'tras') return '<svg viewBox="0 0 100 100" width="64" height="64"><defs>' + d + '</defs>' + fe + te + '</svg>';
      return '<svg viewBox="0 0 100 100" width="64" height="64"><defs>' + d + '</defs>' + (parte === 'frente' ? '' : fe + te) + td + fd +
        '<ellipse cx="' + OX_B + '" cy="' + OY_B + '" rx="4.6" ry="21.5" transform="rotate(-' + EIXO_B + ' ' + OX_B + ' ' + OY_B + ')" fill="url(#' + id + 'c)"/></svg>';
    }
    // a asa gira em torno do corpo: escala perpendicular ao eixo inclinado
    function giraAsa(s) { return 'rotate(-' + EIXO_B + 'deg) scaleX(' + s.toFixed(3) + ') rotate(' + EIXO_B + 'deg)'; }
    // batida assimétrica (0 = fechada, 1 = aberta; fase em radianos): golpe para baixo rápido em 38% do ciclo,
    // subida mais lenta no resto
    function abertura(f) {
      var u = f / 6.283; u -= Math.floor(u);
      if (u < .38) { var x = u / .38; return 1 - (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2); }
      return .5 - Math.cos(Math.PI * (u - .38) / .62) / 2;
    }
    // borboletas 3D glossy (WebGL, sem biblioteca). As asas têm o mesmo contorno das borboletas MSN do tema (as asas
    // do lado de cá do desenho, desinclinadas para o eixo do corpo e espelhadas para o outro lado), viram placas 3D
    // levemente curvas (a ponta cai um pouco: o brilho escorre ao bater) e giram de verdade em torno do corpo.
    // Acabamento Frutiger Aero como peixes e golfinhos: degradê do corpo para a ponta, borda escurecida por dentro,
    // nervuras sutis, translúcidas (a luz atravessa quando o sol está atrás), brilho especular forte, faixa de brilho,
    // borda acesa (fresnel) e reflexo do céu. Corpo em cápsula brilhante, cabeça e antenas com bolinha na ponta.
    // Um WebGL só, fora da tela, desenha cada borboleta e a imagem é copiada para os canvas dela (as duas camadas de
    // sempre: asas de lá / corpo e asas de cá). A imagem casa com o desenho SVG antigo (mesmo eixo inclinado, mesmo
    // ponto das patas), então voo, pouso e recorte atrás do card continuam iguais. Sem WebGL: null (fica o SVG).
    var BORB_PX = 160, BORB_CAIXA = 64;   // canvas de 160 px com a caixa de 64 px do desenho no meio (sobra para as asas)
    function borbRender(PALS) {
      var D = Math.min(LEVE ? 1.5 : 2, window.devicePixelRatio || 1), canvas = document.createElement('canvas');
      canvas.width = canvas.height = Math.round(BORB_PX * D);
      var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true });
      if (!gl) return null;
      var ASAS = {
        f: 'M47 50C47 33 59 14 79 6C92 1 100 9 99 24C98 42 95 52 85 60C73 69 58 70 52 63C48 59 47 55 47 50Z',
        t: 'M54 52C63 42 80 39 91 46C98 51 98 65 95 76C92 86 85 91 76 90C66 89 59 80 57 70C55 63 54 57 54 52Z'
      };
      var OX = 52, OY = 56, EIXO = 21 * Math.PI / 180;
      function contorno(d, n) {   // pontos do contorno no referencial do corpo (x para fora, y para a cabeça), em unidades
        var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
        s.setAttribute('style', 'position:absolute;width:0;height:0;visibility:hidden'); p.setAttribute('d', d); s.appendChild(p); document.body.appendChild(s);
        var L = p.getTotalLength(), out = [], c = Math.cos(EIXO), si = Math.sin(EIXO);
        for (var i = 0; i < n; i++) {
          var q = p.getPointAtLength(L * i / n), x = q.x - OX, y = q.y - OY;
          var xr = x * c - y * si, yr = x * si + y * c;   // tira a inclinação do desenho
          out.push([xr / 46, -yr / 46]);
        }
        s.remove(); return out;
      }
      var CF = contorno(ASAS.f, 72), CT = contorno(ASAS.t, 60);
      var V = [], I = [];
      // vértice: pos(3) normal(3) corA(3) corB(3) t, lado, asa(0 frente,1 trás,2 corpo), ang
      function v(p, n, a, b, t, lado, asa, ang) { V.push(p[0], p[1], p[2], n[0], n[1], n[2], a[0], a[1], a[2], b[0], b[1], b[2], t, lado, asa, ang); return V.length / 16 - 1; }
      function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
      function asa(C, cores, lado, tipo) {
        var raiz = [.03, tipo ? -.02 : .03], ANEIS = 7, n = C.length, base = V.length / 16, a = hex(cores[0]), b = hex(cores[1]);
        for (var r = 0; r <= ANEIS; r++) {
          var t = r / ANEIS;
          for (var i = 0; i < n; i++) {
            var px = raiz[0] + (C[i][0] - raiz[0]) * t, py = raiz[1] + (C[i][1] - raiz[1]) * t;
            var dist = Math.sqrt(px * px + py * py), z = -.09 * dist * dist;   // ponta caída (curvatura)
            // normal da superfície z = -k(x²+y²): (2kx, 2ky, 1)
            var nx = 2 * .09 * px, ny = 2 * .09 * py, nm = Math.sqrt(nx * nx + ny * ny + 1);
            v([(px + .045) * lado, py, z], [nx * lado / nm, ny / nm, 1 / nm], a, b, t, lado, tipo, Math.atan2(py - raiz[1], px - raiz[0]));
          }
        }
        for (r = 0; r < ANEIS; r++) for (i = 0; i < n; i++) {
          var k0 = base + r * n + i, k1 = base + r * n + (i + 1) % n, k2 = k0 + n, k3 = k1 + n;
          I.push(k0, k2, k1, k1, k2, k3);
        }
      }
      function corpo(c) {   // cápsula: cabeça em cima (y+), abdome comprido embaixo
        var A = hex(c[0]), B = hex(c[1]), NS = 18, NA = 14, base = V.length / 16;
        for (var i = 0; i <= NS; i++) {
          var u = i / NS, y = .42 - u * 1.02, r = u < .14 ? .055 * Math.sin(u / .14 * Math.PI * .5 + .2) : u < .22 ? .05 : .062 * Math.pow(Math.sin(Math.min(1, (u - .14) / .86) * Math.PI), .55) + .008;
          for (var j = 0; j <= NA; j++) {
            var a = j / NA * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r * .9 + .015;
            v([x, y, z], [Math.cos(a), 0, Math.sin(a)], A, B, -1, 0, 2, 0);
          }
        }
        for (i = 0; i < NS; i++) for (j = 0; j < NA; j++) { var k0 = base + i * (NA + 1) + j, k1 = k0 + NA + 1; I.push(k0, k1, k0 + 1, k0 + 1, k1, k1 + 1); }
        // antenas: tubinhos curvos com bolinha na ponta
        [1, -1].forEach(function (s) {
          var b0 = V.length / 16, SEG = 10, R = .011;
          for (var k = 0; k <= SEG; k++) {
            var t = k / SEG, x = s * (.02 + .22 * t), y = .44 + .42 * t - .1 * t * t, zc = .03 + .06 * t;
            for (var m = 0; m < 6; m++) { var a = m / 6 * Math.PI * 2; v([x + Math.cos(a) * R, y, zc + Math.sin(a) * R], [Math.cos(a), 0, Math.sin(a)], A, B, -1, 0, 2, 0); }
          }
          for (k = 0; k < SEG; k++) for (m = 0; m < 6; m++) { var q0 = b0 + k * 6 + m, q1 = b0 + k * 6 + (m + 1) % 6; I.push(q0, q0 + 6, q1, q1, q0 + 6, q1 + 6); }
          var bp = [s * .24, .76, .09], b1 = V.length / 16;
          for (k = 0; k <= 6; k++) for (m = 0; m <= 8; m++) {
            var th = k / 6 * Math.PI, ph = m / 8 * Math.PI * 2, n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)];
            v([bp[0] + n[0] * .028, bp[1] + n[1] * .028, bp[2] + n[2] * .028], n, A, B, -1, 0, 2, 0);
          }
          for (k = 0; k < 6; k++) for (m = 0; m < 8; m++) { q0 = b1 + k * 9 + m; I.push(q0, q0 + 9, q0 + 1, q0 + 1, q0 + 9, q0 + 10); }
        });
      }
      function monta(P) {
        V = []; I = []; var faixas = [];
        corpo(P.c); var nCorpo = I.length;
        // asas: [lado, tipo, contorno, cores]  (lado -1 = esquerda do bicho: cores fe/te; +1 = direita: fd/td)
        [[-1, 1, CT, P.te], [-1, 0, CF, P.fe], [1, 1, CT, P.td], [1, 0, CF, P.fd]].forEach(function (w) {
          var i0 = I.length; asa(w[2], w[3], w[0], w[1]); faixas.push({ ini: i0, n: I.length - i0, lado: w[0], tipo: w[1] });
        });
        var vb = gl.createBuffer(), ib = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
        return { vb: vb, ib: ib, faixas: faixas, nCorpo: nCorpo };
      }
      var vs = 'attribute vec3 aP; attribute vec3 aN; attribute vec3 aA; attribute vec3 aB; attribute vec4 aX;' +
        'uniform mat4 uMVP; uniform mat3 uR; uniform mat3 uAj; uniform float uAF; uniform float uAT;' +
        'varying vec3 vN; varying vec3 vA; varying vec3 vB; varying vec4 vX;' +
        'void main(){ vec3 p = aP; vec3 n = aN;' +
        ' if (aX.z < 1.5) { float a = (aX.z < .5 ? uAF : uAT) * aX.y; float c = cos(a), s = sin(a);' +   // dobradiça no eixo do corpo
        '   p = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); n = vec3(n.x * c - n.z * s, n.y, n.x * s + n.z * c); }' +
        ' vN = uR * n; vA = aA; vB = aB; vX = aX; vec4 cp = uMVP * vec4(p, 1.); vec2 nd = (uAj * vec3(cp.xy / cp.w, 1.)).xy;' +
        ' gl_Position = vec4(nd * cp.w, cp.z, cp.w); }';
      var fs = 'precision mediump float; varying vec3 vN; varying vec3 vA; varying vec3 vB; varying vec4 vX; uniform vec3 uL; uniform float uForca; uniform vec4 uClip; uniform float uFlip;' +
        'void main(){ if (uClip.w > .5 && vX.z < 1.5 && vX.y < 0. && dot(uClip.xyz, vec3(gl_FragCoord.xy, 1.)) > 0.) discard;' +   // asas de lá: por trás do card
        ' vec3 N = normalize(vN); float costas = 1.; if (gl_FrontFacing == (uFlip > .5)) { N = -N; costas = 0.; } vec3 V = vec3(0., 0., 1.);' +
        ' vec3 base; float alfa = 1.;' +
        ' if (vX.z > 1.5) { base = mix(vB, vA, smoothstep(-.2, .9, N.x * .5 + N.y * .3 + .5)); }' +
        ' else { float t = vX.x; base = mix(vA, vB, smoothstep(.1, .95, t));' +
        '   base *= 1. - .38 * smoothstep(.8, .985, t);' +                                  // borda escurecida por dentro
        '   base *= 1. - .1 * smoothstep(.93, 1., abs(sin(vX.w * 9.))) * smoothstep(.2, .5, t) * (1. - smoothstep(.85, .95, t));' +   // nervuras
        '   if (costas < .5) base = mix(base, vec3(1.), .08);' +                            // avesso um pouco mais claro
        '   alfa = (vX.z < .5 ? .86 : .93) + .07 * smoothstep(.9, 1., t); }' +
        ' float d = dot(N, uL), dif = max(d, 0.), luzT = max(-d, 0.) * (vX.z > 1.5 ? 0. : .3);' +   // translúcida: luz que atravessa
        ' vec3 col = base * (.62 + .55 * dif) + base * luzT;' +
        ' vec3 H = normalize(uL + V); float nh = max(dot(N, H), 0.); float sp = (pow(nh, 90.) * 1. + pow(nh, 16.) * .12) * uForca;' +
        ' vec3 R = reflect(-V, N); vec3 ceu = mix(vec3(.85, .95, 1.), vec3(.3, .6, .96), clamp(R.y, 0., 1.));' +
        ' float fr = pow(1. - abs(dot(N, V)), 3.); col = mix(col, ceu, .05 + .3 * fr);' +
        ' float faixa = smoothstep(.55, .68, R.y) * (1. - smoothstep(.9, .98, R.y)) * .28;' +
        ' col += vec3(1.) * (sp + faixa * uForca);' +
        ' gl_FragColor = vec4(min(col, vec3(1.)) * alfa, alfa); }';
      function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      var at = ['aP', 'aN', 'aA', 'aB', 'aX'].map(function (n) { return gl.getAttribLocation(pr, n); });
      var un = {}; ['uMVP', 'uR', 'uAj', 'uAF', 'uAT', 'uL', 'uForca', 'uClip', 'uFlip'].forEach(function (n) { un[n] = gl.getUniformLocation(pr, n); });
      var malhas = PALS.map(monta);
      // matrizes
      function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
      function rx(a) { var c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
      function ry(a) { var c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
      function rz(a) { var c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
      function per(f, asp, n, fa) { var t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]; }
      function tr(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
      // pose fixa (3/4, como o ícone do MSN) e um ajuste 2D que leva o eixo do corpo projetado exatamente para o eixo
      // do desenho antigo: inclinado 21° (cabeça para cima e para a esquerda), comprimento e centro iguais
      // Orientação no estilo da caneta-referência (vista do CSS rotate3d(1, .5, 0, 50deg)): a borboleta é um objeto 3D o
      // tempo todo, nunca espelhada. O rumo (giro) gira o corpo em torno do eixo vertical do mundo (para virar, ela dá
      // a volta), e o pouso gira até a pose de lado, de pé na borda com as asas fechadas para fora do card (lado +1:
      // borda direita, asas para a direita; -1: a mesma pose girada meia volta). Tudo por quatérnio (slerp): sem saltos.
      function qa(ax, ay, az, a) { var m = Math.sqrt(ax * ax + ay * ay + az * az), s = Math.sin(a / 2) / m; return [Math.cos(a / 2), ax * s, ay * s, az * s]; }
      function qm(a, b) { return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]]; }
      function qs(a, b, u) {
        var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
        if (d < 0) { b = b.map(function (v) { return -v; }); d = -d; }
        if (d > .9995) { var r = a.map(function (v, i) { return v + (b[i] - v) * u; }), n = Math.sqrt(r[0] * r[0] + r[1] * r[1] + r[2] * r[2] + r[3] * r[3]); return r.map(function (v) { return v / n; }); }
        var th = Math.acos(d), s = Math.sin(th); return a.map(function (v, i) { return (v * Math.sin((1 - u) * th) + b[i] * Math.sin(u * th)) / s; });
      }
      function qM(q) { var w = q[0], x = q[1], y = q[2], z = q[3]; return [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y), 0, 2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x), 0, 2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]; }
      var QCAM = qa(1, -.5, 0, -50 * Math.PI / 180), QP = {};
      QP[1] = qm(qa(0, 0, 1, -.12), qm(qa(1, 0, 0, -.15), qa(0, 1, 0, 1.2)));
      QP[-1] = qm(qa(0, 1, 0, Math.PI), QP[1]);
      // pp: 0 voando, 1 pousada; o centro do corpo fica no meio do canvas (é nele que a borboleta é posicionada)
      function pose(pp, giro, lado) {
        var qf = qm(QCAM, qa(0, 0, 1, giro)), M = qM(pp > 0 ? qs(qf, QP[lado < 0 ? -1 : 1], Math.min(1, pp)) : qf);
        var MVP = mul(per(.5, 1, .5, 10), mul(tr(0, 0, -5.6), M));
        function proj(x, y, z) { var w = MVP[3] * x + MVP[7] * y + MVP[11] * z + MVP[15]; return [(MVP[0] * x + MVP[4] * y + MVP[8] * z + MVP[12]) / w, (MVP[1] * x + MVP[5] * y + MVP[9] * z + MVP[13]) / w]; }
        var sc = .86 * (BORB_CAIXA / BORB_PX) / .6324, cc = proj(0, -.1, 0);
        return { M: M, MVP: MVP, AJ: [sc, 0, 0, 0, sc, 0, -sc * cc[0], -sc * cc[1], 1], flip: 0,
          R3: [M[0], M[1], M[2], M[4], M[5], M[6], M[8], M[9], M[10]], ct: 1, st: 0 };
      }
      // desenha a borboleta 'tipo' no contexto 2D ctx: parte 'tras' (asas do lado de lá) ou 'frente' (corpo e asas de
      // cá); af/at = ângulo das asas da frente/de trás (0 = abertas e planas, π/2 = fechadas para cima, além disso
      // passam para o outro lado); (lx, ly) = direção do sol na imagem (y para cima); forca = brilho. Pousada: pose de
      // lado (pp, de 0 a 1, entre a pose de voo e a de pousada)
      function desenha(ctx, tipo, parte, af, aT, lx, ly, forca, pp, clip, giro, lado) {
        var m = malhas[tipo], W = canvas.width, Q = pose(pp || 0, giro || 0, lado || 1), M = Q.M, ct = Q.ct, st = Q.st;
        gl.viewport(0, 0, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
        var off = [0, 12, 24, 36, 48], tam = [3, 3, 3, 3, 4];
        at.forEach(function (l, i) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, tam[i], gl.FLOAT, false, 64, off[i]); });
        gl.uniformMatrix4fv(un.uMVP, false, Q.MVP); gl.uniformMatrix3fv(un.uR, false, Q.R3); gl.uniformMatrix3fv(un.uAj, false, Q.AJ);
        gl.uniform1f(un.uAF, af); gl.uniform1f(un.uAT, aT); gl.uniform4fv(un.uClip, clip || [0, 0, 0, 0]); gl.uniform1f(un.uFlip, Q.flip);
        var qx = lx * ct - ly * st, qy = lx * st + ly * ct, lm = Math.sqrt(qx * qx + qy * qy + .49) || 1;   // desfaz o giro do ajuste
        gl.uniform3f(un.uL, qx / lm, qy / lm, .7 / lm); gl.uniform1f(un.uForca, forca);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
        if (parte !== 'tras') gl.drawElements(gl.TRIANGLES, m.nCorpo, gl.UNSIGNED_SHORT, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        var fx = m.faixas.filter(function (q) { return parte === 'tudo' || (parte === 'tras' ? q.lado < 0 : q.lado > 0); });
        fx.forEach(function (q) { var a = (q.tipo ? aT : af) * q.lado, cx = .45 * q.lado, p = [cx * Math.cos(a), q.tipo ? -.2 : .2, cx * Math.sin(a)];
          q.z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2]; });
        fx.sort(function (a, b) { return a.z - b.z; }).forEach(function (q) { gl.drawElements(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, q.ini * 2); });
        gl.depthMask(true);
        ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.drawImage(canvas, 0, 0, ctx.canvas.width, ctx.canvas.height);
      }
      return { desenha: desenha, px: Math.round(BORB_PX * D) };
    }
    var B3, B3tentou = false;   // renderizador 3D das borboletas (criado na primeira; null = sem WebGL, fica o SVG)
    var bichos = [], proxBicho = 4, seq = 0;
    // borboletas voam numa camada por cima dos cards (para poder pousar neles), sem bloquear cliques
    var ceu = document.createElement('div'); ceu.className = 'aeroc-pouso'; ceu.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ceu);
    function novoBicho(W, H) {
      // duas camadas: as asas do lado de lá numa camada própria (pousada na lateral de um card, ela é recortada na
      // borda dele: as asas passam por trás do card) e, por cima, o corpo com as asas do lado de cá
      var dir = Math.random() < .5 ? 1 : -1, tw = document.createElement('div'), eT = document.createElement('div'), e = document.createElement('div');
      tw.className = 'aeroc-borb-tras'; eT.className = e.className = 'aeroc-borboleta'; tw.appendChild(eT); ceu.appendChild(tw); ceu.appendChild(e);
      var tipo = Math.floor(Math.random() * PAL_B.length), k = .56 + Math.random() * .3, uid = 'bb' + (++seq);   // ids de degradê únicos
      if (!B3tentou) { B3tentou = true; try { B3 = borbRender(PAL_B); } catch (er) { B3 = null; } }
      var gT = null, gF = null;
      if (B3) {   // 3D: um canvas em cada camada (96 px, com a caixa de 64 px do desenho no meio)
        [e].forEach(function (q) {   // uma camada só (corpo e as quatro asas, na ordem certa de profundidade)
          var cv = document.createElement('canvas'); cv.width = cv.height = B3.px;
          cv.style.cssText = 'position:absolute;left:' + (BORB_CAIXA - BORB_PX) / 2 + 'px;top:' + (BORB_CAIXA - BORB_PX) / 2 + 'px;width:' + BORB_PX + 'px;height:' + BORB_PX + 'px';
          q.style.width = q.style.height = BORB_CAIXA + 'px'; q.style.transformOrigin = (BORB_CAIXA / 2) + 'px ' + (BORB_CAIXA / 2) + 'px'; q.appendChild(cv); gF = cv.getContext('2d');
        });
      } else { eT.innerHTML = borboletaSvg(tipo, uid + 't', 'tras'); e.innerHTML = borboletaSvg(tipo, uid, 'frente'); }
      [].forEach.call(tw.querySelectorAll('.asa'), function (g) { g.style.transformOrigin = '52px 56px'; });
      [].forEach.call(e.querySelectorAll('.asa'), function (g) { g.style.transformOrigin = '52px 56px'; });   // asas giram no eixo do corpo
      bichos.push({ e: e, eT: eT, tw: tw, tipo: tipo, gT: gT, gF: gF, giro: dir > 0 ? -.7 : .7, gl: 0, af: [eT.querySelector('.fe'), e.querySelector('.fd')], at: [eT.querySelector('.te'), e.querySelector('.td')], lado: dir, vira: -dir, k: k, ritmo: Math.pow(1 / k, .25), dir: dir, x: dir > 0 ? -60 : W + 60, y: H * (.1 + Math.random() * .45),
        v: 42 + Math.random() * 30, fx: 0, fy: 0, ph: Math.random() * 6, vy: 0, fase: 0, rot: 0,
        // bater (rajada de batidas) ↔ planar (asas abertas, descendo de leve)
        bate: true, troca: 1 + Math.random(),
        // 'voo' → (decide) 'indo' até a borda de um card → 'pousada' → 'saindo' (e não pousa de novo)
        st: 'voo', decide: Math.random() > .75 ? -1 : 1.2 + Math.random() * 2, card: null, borda: 0, cy: 0, fim: 0,
        so: 0, sv: 0, modo: 'repouso', mt: 0, md: 0 });
    }
    function tiraBicho(c) { c.e.remove(); c.tw.remove(); }
    // pouso na LATERAL de um card visível (aba atual, com a lateral na tela): agarrada à borda, de pé. Escolhe uma
    // borda com espaço do lado de fora para as asas de cá (as grandes); sem espaço em nenhum lado, não pousa nele.
    function cardParaPousar(c, W, H) {
      var op = [], cards = [].slice.call(document.querySelectorAll('.card.page-active')), rs = cards.map(function (el) { return el.getBoundingClientRect(); }), m = 30 * c.k;   // largura das asas de cá abertas
      function livre(x0, x1, r) {   // a faixa ao lado da borda não pode cair em outro card nem fora da tela
        if (x0 < -4 || x1 > W + 4) return false;
        return !rs.some(function (o) { return o !== r && o.left < x1 && o.right > x0 && o.top < r.bottom && o.bottom > r.top; });
      }
      cards.forEach(function (el, i) {
        var r = rs[i];
        if (r.width < 160 || r.bottom < 140 || r.top > H - 160) return;
        if (livre(r.left - m, r.left, r)) op.push([el, -1]);
        if (livre(r.right, r.right + m, r)) op.push([el, 1]);
      });
      return op.length ? op[Math.floor(Math.random() * op.length)] : null;
    }
    function pontoPouso(c) {
      var r = c.card.getBoundingClientRect(); if (!r.width) return null;
      var y = Math.max(r.top + 24, Math.min(r.bottom - 24, r.top + c.cy * r.height));
      return { x: c.borda < 0 ? r.left + 3 : r.right - 3, y: y,   // corpo um pouco para dentro da borda, como na prévia
        ex: c.borda < 0 ? r.left : r.right };
    }
    // asas pousada: em repouso entreabertas, respirando; às vezes abrem ao sol (600 ms, 2–4 s abertas, 400 ms) ou
    // bombeiam (2–3 meias-batidas de 0,7 s)
    // asas de lá pousada: até a abertura de repouso (40%) acompanham as de cá pelo lado de fora (espelhadas por cima do
    // corpo, fechando juntas); abrindo além disso, cruzam o corpo e vão para trás do card
    function asaLa(a) { var r = .4; return a <= r ? -a : -r + (1 + r) * (a - r) / (1 - r); }
    function suave(x) { x = Math.max(0, Math.min(1, x)); return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
    function modoPouso(c, m) { c.modo = m; c.mt = 0; c.md = m === 'sol' ? 3 + Math.random() * 2 : m === 'bomba' ? .7 * (2 + Math.floor(Math.random() * 2)) : 2 + Math.random() * 3; }
    function aberturaPousada(c, t, dt) {
      c.mt += dt; var u = c.mt;
      if (c.modo === 'sol') {
        var fica = c.md - 1;
        if (u < .6) return .4 + .6 * suave(u / .6);
        if (u < .6 + fica) return 1 - .03 * Math.sin((u - .6) * 2);
        if (u < c.md) return 1 - .6 * suave((u - .6 - fica) / .4);
      } else if (c.modo === 'bomba') {
        if (u < c.md) return .4 + .36 * (.5 - .5 * Math.cos(u / .7 * 6.283));
      } else if (u < c.md) return .4 + .04 * Math.sin(t * 1.6 + c.ph);
      var r = Math.random(); modoPouso(c, c.modo !== 'repouso' ? 'repouso' : r < .45 ? 'sol' : r < .75 ? 'bomba' : 'repouso');
      return .4;
    }

    var mx = -9999, my = -9999, lx = innerWidth * .6, ly = innerHeight * .5, raf = 0, t0 = 0;
    function quadro(t, dt) {
      var W = innerWidth, H = innerHeight;
      ventoPasso(t, dt, W);
      // sol (cerca de 12% / 4%) com leve paralaxe; reflexo de lente na reta sol → mouse (suavizada)
      var tx = mx > -9000 ? mx : W * .6, ty = my > -9000 ? my : H * .5;
      lx += (tx - lx) * Math.min(1, dt * 3); ly += (ty - ly) * Math.min(1, dt * 3);
      var sx = W * .12 + (lx - W / 2) * -.015, sy = H * .04 + (ly - H / 2) * -.015;
      tr(sol, sx, sy);
      if (golf === undefined && !html.getAttribute('data-cena')) golf = golfinhosAero(cena, colinas, MORROS.map(function (m) { return m[0]; }), [0, 1, 2], luzes[luzes.length - 1].s.nextSibling) || null;
      if (golf && !sem.golfinhos && !sem.morros) golf.passo(dt, W, H, sx, sy, 1, Math.min(1.5, window.devicePixelRatio || 1));
      if (!sem.sol) flares.forEach(function (f) { tr(f.e, sx + (lx - sx) * f.k - f.m, sy + (ly - sy) * f.k - f.m); });
      // aurora: ondula devagar (desloca, sobe/desce e estica)
      if (!sem.aurora) auroras.forEach(function (a) {
        var w = 2 * Math.PI / a.per;
        tr(a.e, Math.sin(t * w + a.ph) * W * .08, a.y * H + Math.sin(t * w * 1.3 + a.ph) * 18 - a.h * H / 2, 1 + Math.sin(t * w * .7 + a.ph) * .08, 1 + Math.sin(t * w * 1.1 + a.ph) * .25);
      });
      // nuvens: atravessam da esquerda para a direita e voltam pelo outro lado
      if (!sem.nuvens) nuvens.forEach(function (n) {
        if (!n.ativa) return;
        var larg = n.w + 30; n.x += n.v * (1 + ventoEm(n.x * W) * .9) * dt / (W + larg); // some inteira à direita e reentra inteira pela esquerda
        if (n.x >= 1) { n.x -= 1; formaNuvem(n); }   // volta com outra forma
        else if (dt) evoluiNuvem(n, dt);              // e vai mudando de forma enquanto anda
        var nx = n.x * (W + n.w + 30) - n.w - 30, ny = n.y * H + Math.sin(t * .2 + n.y * 40) * 4, s = n.s;
        if (!GL) { tr(n.e, nx, ny); return; }
        nuvLista.push({ x: nx, y: ny, w: s.w, h: s.h, k: s.k, base: s.base, seed: s.seed, t: s.ct, op: n.op, gomos: gomosAgora(s) });
      });
      // nuvens do horizonte: o mesmo caminho, mais devagar, com a base atrás da crista do morro do fundo
      if (!sem.nuvens) {
        var hc = alturaFixa(colinas) || H * .34, he = Math.max(W / 1600, hc / 400), crista = H - 400 * he + 190 * he;   // crista do morro do fundo (desenho 1600x400, em média a 190 do topo)
        horizonte.forEach(function (n) {
          if (!n.ativa) return;
          var larg = n.w + 30; n.x += n.v * (1 + ventoEm(n.x * W) * .9) * dt / (W + larg);
          if (n.x >= 1) { n.x -= 1; formaNuvem(n); }
          else if (dt) evoluiNuvem(n, dt);
          var s = n.s, nx = n.x * (W + n.w + 30) - n.w - 30, ny = crista - s.h * (1 - n.desce) + Math.sin(t * .15 + n.x * 9) * 2;
          if (!GL) { tr(n.e, nx, ny); return; }
          nuvLista.push({ x: nx, y: ny, w: s.w, h: s.h, k: s.k, base: s.base, seed: s.seed, t: s.ct, op: n.op, gomos: gomosAgora(s) });
        });
      }
      if (GL) { GL.desenha(nuvLista, W, H); nuvLista.length = 0; }
      // faixas de luz: deslizam e ondulam de leve
      if (!sem.aurora) fitas.forEach(function (f) {
        var x = ((t * f.v) % W + W) % W;
        tr(f.e, -x, f.y * H - H * .17 + Math.sin(t * .23 + f.ph) * 16, 1, 1 + Math.sin(t * .31 + f.ph) * .18);
      });
      // partículas de luz: sobem perto do sol acendendo e apagando
      if (!sem.particulas) bokeh.forEach(function (p) {
        if (!p.ativa) return;
        if (p.nasce > 0) { p.nasce -= dt; if (p.nasce > 0 || !dt) { p.e.style.opacity = 0; return; } renasce(p, W, H); }
        p.idade += dt; if (p.idade >= p.vida) renasce(p, W, H);
        p.x += (p.vx + ventoEm(p.x) * 14) * dt; p.y += p.vy * dt;
        p.e.style.opacity = (Math.sin(Math.PI * p.idade / p.vida) * .9).toFixed(2);
        tr(p.e, p.x - p.r, p.y - p.r);
      });
      if (!sem.luzgrama && !sem.morros) morros(t, dt, W, H);
      if (!sem.gotas) gotasPasso(dt);
      // borboletas (desligáveis nas Preferências: aí nem surgem)
      var semBorb = html.classList.contains('aero-sem-borboletas');
      // Quantidade: até 1/2/4/7 no ar ao mesmo tempo, surgindo mais vezes
      var qB = qtd('borboletas');
      if (dt) { proxBicho -= dt; if (proxBicho <= 0) { if (bichos.length < [1, 2, 4, 7][qB] && !semBorb) novoBicho(W, H); proxBicho = (10 + Math.random() * 14) / [.7, 1, 2, 3.5][qB]; } }
      if (semBorb && bichos.length) { bichos.forEach(tiraBicho); bichos.length = 0; }
      for (var k = bichos.length - 1; k >= 0; k--) {
        var c = bichos[k], ex = c.x - mx, ey = c.y - my, dd = Math.sqrt(ex * ex + ey * ey) || 1, abre, freq, alvoRot;
        // ciclo bater/planar (no ar)
        if (dt) { c.troca -= dt; if (c.troca <= 0) { c.bate = !c.bate; c.troca = c.bate ? .9 + Math.random() * 1.4 : .35 + Math.random() * .5; } }
        var noCard = c.st === 'indo' || c.st === 'pousada', P = noCard ? pontoPouso(c) : null;
        // card sumiu, saiu da tela ou o mouse chegou perto: decola (e já voa neste mesmo quadro)
        if (noCard && (!P || P.y < 50 || P.y > H - 100 || dd < 120)) { c.st = 'saindo'; c.dir = ex >= 0 ? 1 : -1; c.vy = -90; c.fx = c.dir * 60; }
        if (c.st === 'indo' || c.st === 'pousada') {
          var pose = -c.borda, poseRot = -pose * 21;   // de pé na borda: o corpo (inclinado 21° no desenho) fica vertical
          if (c.st === 'indo') { // voa até o ponto; nos últimos 40 px abre as asas, dá meia-volta e endireita o corpo
            var px = P.x - c.x, py = P.y - c.y, pd = Math.sqrt(px * px + py * py) || 1, vv = Math.min(110, 25 + pd * 1.1) * dt;
            if (pd < 3) { c.st = 'pousada'; c.fim = t + 8 + Math.random() * 8; c.x = P.x; c.y = P.y; c.sv = -c.borda * 70; modoPouso(c, 'sol'); c.mt = .6; c.md = 1.6; }
            else {
              var ond = Math.sin(t * 4 + c.ph) * Math.min(1, pd / 70) * 22 * dt;
              c.x += px / pd * Math.min(vv, pd) - py / pd * ond; c.y += py / pd * Math.min(vv, pd) + px / pd * ond;
            }
            freq = c.gF ? 1 : (pd > 60 ? 2.6 : 2.2) * c.ritmo; c.fase += dt * 6.283 * freq;
            var perto = suave(1 - (pd - 3) / 40);
            abre = pd > 40 ? .2 + .8 * abertura(c.fase) : 1;   // chegando: asas abertas, freando
            c.lado = perto > .5 ? pose : px >= 0 ? 1 : -1;
            alvoRot = c.lado * 6 * Math.min(1, pd / 80); alvoRot += (poseRot - alvoRot) * perto;
          } else { // pousada: acompanha o card e assenta com uma mola curta
            var mola = -300 * c.so - 18 * c.sv; c.sv += mola * dt; c.so += c.sv * dt;
            c.x = P.x + c.so; c.y = P.y; c.lado = pose;
            if (t > c.fim) { c.st = 'saindo'; c.dir = c.borda; c.vy = -80; c.fx = c.dir * 30; }
            abre = aberturaPousada(c, t, dt);
            var vp = ventoEm(c.x);
            if (vp > 1) { abre = .3 + Math.abs(Math.sin(t * 17 + c.ph)) * .1 * (vp - 1); if (vp > 1.6 && Math.random() < dt * .8) c.fim = t; } // rajada forte: segura as asas quase fechadas, tremendo, e às vezes decola
            alvoRot = poseRot + Math.sin(t * .7 + c.ph) * 2;
          }
        } else {
          if (c.st === 'voo' && c.decide > 0) { // hora de escolher onde pousar
            c.decide -= dt;
            if (c.decide <= 0) { var esc = cardParaPousar(c, W, H); if (esc) { c.card = esc[0]; c.borda = esc[1]; c.cy = .25 + Math.random() * .35; c.st = 'indo'; } }
          }
          if (dd < 170) { var ff = (1 - dd / 170) * 1100; c.fx += ex / dd * ff * dt; c.vy += ey / dd * ff * dt; c.bate = true; }
          c.fx *= Math.pow(0.2, dt);
          var bate = c.bate || c.st === 'saindo';
          freq = bate ? (c.gF ? (c.st === 'saindo' || dd < 170 ? 1.4 : 1) : (2.6 + (c.st === 'saindo' || dd < 170 ? .6 : 0)) * c.ritmo) : 0;   // 3D: 1 batida/s (como a caneta)   // 2,6 batidas por segundo, como na prévia (as pequenas, um pouco mais rápido)
          if (bate) c.fase += dt * 6.283 * freq;
          // asa descendo (cos crescendo para o fechado) dá sustentação: a borboleta sobe a cada batida e cai planando
          var desce = c.gF ? 0 : Math.sin(c.fase);   // 3D: o sobe e desce casado com a batida é feito no desenho
          abre = bate ? .15 + .85 * abertura(c.fase) : .95;
          var deriva = Math.sin(t * .7 + c.ph) * 18 + Math.sin(t * 1.9 + c.ph * 2) * 10;   // passeio sem rumo fixo
          c.vy += ((bate ? -18 + desce * 60 : 42) + deriva + (H * .32 - c.y) * .06 - c.vy) * Math.min(1, dt * 3);
          // vento: empurra para a direita (mais as pequenas) e tira a estabilidade; contra o vento ela bate mais
          var vento = ventoEm(c.x), forte = vento > .9;
          if (forte) { c.bate = true; c.vy += (Math.sin(t * 7 + c.ph) * 60 - 10) * (vento - .9) * dt * 3; }
          var vx = c.dir * c.v * (bate ? 1 : .75) * (c.dir < 0 ? 1 - Math.min(.6, vento * .3) : 1) + c.fx + vento * 26 / c.k;
          c.x += vx * dt; c.y += c.vy * dt;
          c.y = Math.max(20, Math.min(H - 40, c.y));
          c.lado = vx >= 0 ? 1 : -1; alvoRot = c.lado * (4 + Math.max(-10, Math.min(10, c.vy * .12)));   // descendo, a cabeça baixa
          if (c.x < -160 || c.x > W + 160) { tiraBicho(c); bichos.splice(k, 1); continue; }
        }
        c.rot += (alvoRot - c.rot) * Math.min(1, dt * 6);
        var pousada = c.st === 'pousada', bob = pousada ? 0 : -Math.sin(c.fase) * 3;
        // ao trocar de lado ela dá a volta (o espelhamento passa pelo meio, como se girasse no ar)
        c.vira += (-c.lado - c.vira) * Math.min(1, dt * 7);
        // (x, y) é o ponto das patas (ponta de baixo do corpo): é nele que ela gira, escala e pousa
        c.e.style.transform = c.eT.style.transform = 'translate3d(' + (c.x - 38.2).toFixed(1) + 'px,' + (c.y - 48.7 + bob).toFixed(1) + 'px,0) rotate(' + c.rot.toFixed(1) + 'deg) scale(' + ((c.gF ? (c.vira < 0 ? -1 : 1) : c.vira) * c.k).toFixed(3) + ',' + c.k.toFixed(2) + ')';
        // pousando/pousada na lateral: as asas de lá ficam por trás do card (recorta o que entra nele)
        var atras = P && (pousada || (c.st === 'indo' && pd < 40));
        c.tw.style.clipPath = atras ? (c.borda < 0 ? 'inset(0 ' + (W - P.ex).toFixed(1) + 'px 0 0)' : 'inset(0 0 0 ' + P.ex.toFixed(1) + 'px)') : '';
        // asas giram em torno do corpo; as traseiras acompanham as dianteiras com 0,1 ciclo de atraso
        var bat = !pousada && abre < .93, abreT = bat ? .15 + .85 * abertura(c.fase - .63) : abre;
        if (c.gF) {   // 3D: abertura → ângulo da dobradiça (1 = aberta e plana, 0 = fechada para cima, < 0 = passou para o outro lado)
          // batida da caneta: asa de +60° (em cima) a −70° (embaixo) e de volta, em ease-in-out; a de trás um pouco atrasada.
          // Planando, as asas param abertas (um pouco acima do plano)
          var ang = function (f) { return (60 - 130 * (1 - Math.cos(f)) / 2) * Math.PI / 180; };
          var planando = !pousada && c.st !== 'indo' && !(c.bate || c.st === 'saindo');
          c.gl += ((planando ? 1 : 0) - c.gl) * Math.min(1, dt * 4);
          if (!pousada || c.vF === undefined) { var a1 = ang(c.fase), a2 = ang(c.fase - .25); c.vF = a1 + (.2 - a1) * c.gl; c.vT = a2 + (.2 - a2) * c.gl; }
          // rumo: o corpo aponta para onde ela voa; para mudar de direção, gira (velocidade de giro limitada)
          if (!pousada) {
            var paraDir = c.st === 'indo' && P ? P.x >= c.x : c.lado > 0, dg = (paraDir ? -.7 : .7) - c.giro;
            c.giro += Math.max(-dt * 2.6, Math.min(dt * 2.6, dg * Math.min(1, dt * 5)));
          }
          if (c.st === 'indo' || pousada) c.ladoP = c.borda;
          // pouso suave: nos últimos 80 px da chegada ela já vai girando para a pose de lado e fechando as asas, e
          // termina de assentar depois de encostar; na decolagem volta do mesmo jeito. Pousada: abertura .4 a 1
          var alvoPP = pousada ? 1 : (P && c.st === 'indo' ? Math.max(0, Math.min(1, 1 - pd / 80)) * .85 : 0);
          c.pp = (c.pp || 0) + (alvoPP - (c.pp || 0)) * Math.min(1, dt * 3.5);
          if (c.pp < .002) c.pp = 0; else if (c.pp > .998) c.pp = 1;
          var pp = c.pp * c.pp * (3 - 2 * c.pp), ab = pousada ? Math.max(0, Math.min(1, (abre - .4) / .6)) : 0;
          var kk = Math.min(1, dt * 8); c.pf = c.pf === undefined ? 1.42 : c.pf + (1.42 - .8 * ab - c.pf) * kk; c.pt = c.pt === undefined ? 1.38 : c.pt + (1.38 - .75 * ab - c.pt) * kk;
          var bF = c.vF + (c.pf - c.vF) * pp, bT = c.vT + (c.pt - c.vT) * pp;
          // sobe e desce casado com a batida: a asa descendo levanta o corpo (pico logo depois da batida) e, enquanto a
          // asa sobe, ela desce; empina ±5° junto. Some pousando e planando
          var uB = (1 - Math.cos(c.fase - .35)) / 2, viva = (1 - pp) * (1 - c.gl), bob3 = (5 - 10 * uB) * viva * c.k, emp = -5 * Math.sin(c.fase - .35) * viva;
          c.e.style.transform = 'translate3d(' + (c.x - BORB_CAIXA / 2).toFixed(1) + 'px,' + (c.y - BORB_CAIXA / 2 + bob3).toFixed(1) + 'px,0) rotate(' + emp.toFixed(1) + 'deg) scale(' + c.k.toFixed(3) + ')';
          // sol na imagem: desfaz a empinada; y para cima
          var rr = -emp * Math.PI / 180, ux = sx - c.x, uy = sy - c.y, qx = ux * Math.cos(rr) - uy * Math.sin(rr), qy = ux * Math.sin(rr) + uy * Math.cos(rr), qm = Math.sqrt(qx * qx + qy * qy) || 1;
          B3.desenha(c.gF, c.tipo, 'tudo', bF, bT, qx / qm, -qy / qm, 1, pp, null, c.giro, c.ladoP || 1);
        } else {
          var F = giraAsa(abre), T = giraAsa(abreT);
          c.af[1].style.transform = F; c.at[1].style.transform = T;
          if (pousada) { var la = giraAsa(asaLa(abre)); c.af[0].style.transform = c.at[0].style.transform = la; }
          else { c.af[0].style.transform = F; c.at[0].style.transform = T; }
        }
      }
      // bolhas: não passam por cima da bolha do relógio (batem e voltam) nem por trás da barra de abas.
      // A posição do relógio é medida duas vezes por segundo, para não forçar layout a cada quadro
      if (t - relT > .5 || t < relT) {
        relT = t; var rf = $('topoForma').getBoundingClientRect(); barra = innerWidth >= 840 ? 110 : 0;
        rel = rf.width ? { x: rf.left + rf.width / 2, y: rf.top + rf.height / 2, r: rf.width / 2 + 10 } : null;
      }
      for (var i = 0; i < (sem.bolhas ? 0 : bs.length); i++) {
        var b = bs[i]; if (!b.ativa) continue;
        var dx = b.x - mx, dy = b.y - my, d = Math.sqrt(dx * dx + dy * dy) || 1, lim = b.r + RAIO_MOUSE;
        if (d < lim) { var f = (1 - d / lim) * 1400; b.vx += dx / d * f * dt; b.vy += dy / d * f * dt; }
        b.vx += Math.max(0, ventoEm(b.x) - .5) * 90 * dt;   // rajada leva as bolhas (a brisa sozinha não)
        b.vx *= Math.pow(0.12, dt); b.vy *= Math.pow(0.12, dt); // o empurrão se dissipa e a deriva volta
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        b.sq += (Math.min(0.12, sp / 2500) - b.sq) * Math.min(1, dt * 8);
        b.x += (b.bvx + b.vx) * dt; b.y += (b.bvy + b.vy + Math.sin(t * 0.7 + b.ph) * 6) * dt;
        if (rel) {
          var rx = b.x - rel.x, ry = b.y - rel.y, rd = Math.sqrt(rx * rx + ry * ry) || 1, ent = rel.r + b.r - rd;
          if (ent > 0) {
            rx /= rd; ry /= rd; var vn = b.bvx * rx + b.bvy * ry;
            if (vn < 0) { b.bvx -= 2 * vn * rx; b.bvy -= 2 * vn * ry; }
            b.x += rx * Math.min(ent, 260 * dt); b.y += ry * Math.min(ent, 260 * dt);
          }
        }
        if (b.x < b.r + barra) { b.x = Math.min(b.r + barra, b.x + 260 * dt); b.bvx = Math.abs(b.bvx); b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r) { b.x = W - b.r; b.bvx = -Math.abs(b.bvx); b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.bvy = Math.abs(b.bvy); b.vy = Math.abs(b.vy); }
        if (b.y > H - b.r) { b.y = H - b.r; b.bvy = -Math.abs(b.bvy); b.vy = -Math.abs(b.vy); }
        var w = 1 + Math.sin(t * 1.3 + b.ph) * 0.025 + b.sq; // respira de leve; "amassa" ao ser empurrada
        tr(b.e, b.x - b.r, b.y - b.r, w, 2 - w);
        // reflexo: aponta para o sol e fica mais forte perto dele (mais fraco do outro lado da tela)
        var ux = sx - b.x, uy = sy - b.y, dd = Math.sqrt(ux * ux + uy * uy), diag = Math.sqrt(W * W + H * H);
        b.luz.style.transform = 'rotate(' + (Math.atan2(uy, ux) + Math.PI / 2).toFixed(3) + 'rad)';
        var forcaLuz = Math.max(.45, Math.min(1, 1.18 - dd / diag)); b.luz.style.opacity = forcaLuz.toFixed(2);
        if (b.peixes && !sem.peixinhos) b.peixes(dt, ux / (dd || 1), uy / (dd || 1), forcaLuz);   // peixes e ondinhas com a mesma luz da bolha
      }
    }
    var relT = -1, rel = null, barra = 0;
    var tq = 0, sem = {};   // sem: elementos desligados nas Preferências
    function passo(ts) {
      raf = requestAnimationFrame(passo);
      // em pausa (card abrindo, aba trocando): não desenha; ao voltar, segue do ponto onde parou (sem salto)
      if (ts < pausaAte) { t0 = 0; return; }
      // limite de quadros por segundo (Preferências). O resto da divisão fica guardado, para a média
      // bater com o escolhido mesmo quando ele não divide a taxa da tela (ex.: 45 num monitor de 60 Hz)
      var alvoQ = 1000 / (window.aeroFps || 200);
      if (t0 && ts - tq < alvoQ - 1.5) return;
      tq = t0 && ts - tq < alvoQ * 2 ? tq + alvoQ : ts;
      var dt = Math.min(0.06, (ts - (t0 || ts)) / 1000); t0 = ts;
      quadro(ts / 1000, dt);
    }

    // gotas d'água no vidro dos cards, com o movimento de gota de verdade: parada, cada gota vai juntando água
    // (cresce devagar, como condensação); quando fica pesada, desce aos trancos (gruda, solta, acelera), serpenteando
    // um pouco, esticada pela velocidade (cabeça larga embaixo, cauda fina em cima). No caminho larga gotinhas que
    // evaporam devagar e vai perdendo água; leve demais, para de novo. Se encosta noutra gota, as duas viram uma
    // (e ela balança com o tranco). Quem sai pela borda de baixo some; depois outra se forma em outro ponto.
    // Tudo por transform; o tamanho do card é relido só uma vez por segundo.
    var GB = 12, G_DESCE = 6.2, G_PARA = 3.6, gotasCards = [], gotasRelê = 0;
    function novaGota(c, x, y, r, rastro) {
      var e = document.createElement('i'); if (rastro) e.className = 'rastro';
      c.box.appendChild(e);
      var g = { e: e, x: x, y: y, r: r, v: 0, desce: false, gruda: 0, fase: Math.random() * 6.3, dist: 0, prox: 6 + Math.random() * 9,
        cresce: .7 + Math.random() * .6, vida: rastro ? 5 + Math.random() * 7 : 0, idade: 0, nasce: 0, bate: 0, r0: r };
      c.gs.push(g); return g;
    }
    function lugarGota(c) {   // perto das bordas (cantos de cima à direita, lateral esquerda embaixo): longe do texto
      var canto = Math.random() < .65;
      return canto ? [c.w * (.74 + Math.random() * .23), 6 + Math.random() * 44] : [c.w * (.02 + Math.random() * .16), c.h * (.4 + Math.random() * .55)];
    }
    [].forEach.call(document.querySelectorAll('.card:not(.page-back-bar)'), function (card) {
      var box = document.createElement('div'); box.className = 'aeroc-gotas'; box.setAttribute('aria-hidden', 'true');
      card.appendChild(box);
      var c = { box: box, gs: [], w: 0, h: 0, falta: 6 + Math.floor(Math.random() * 4), espera: Math.random() * 1.5 };
      gotasCards.push(c);
    });
    function tiraGota(c, k) { var g = c.gs[k]; g.e.remove(); c.gs.splice(k, 1); }
    // cards visíveis agora, com a posição na tela (só no instante de um respingo de golfinho)
    function vidrosNaTela() {
      if (sem.gotas) return [];
      var o = [], H = innerHeight;
      gotasCards.forEach(function (c) {
        if (!c.w || !c.h) return;
        var r = c.box.getBoundingClientRect();
        if (r.bottom > 0 && r.top < H && r.width) o.push({ c: c, l: r.left, t: r.top, r: r.right, b: r.bottom });
      });
      return o;
    }
    // uma gotinha do respingo bateu no vidro do card: vira uma gota dele (já inteira, balançando com o tranco) e
    // espirra umas gotículas em volta, que evaporam logo. Depois ela segue a vida de qualquer gota do card.
    function respingaNoVidro(c, x, y, r) {
      if (sem.gotas || c.gs.length > 22) return false;
      r = Math.max(1.8, Math.min(4.6, r * 1.1));
      // caiu em cima de uma gota: as duas viram uma (a água soma pela área); pesada demais, ela já desce escorrendo
      var g = null;
      for (var k = 0; k < c.gs.length; k++) {
        var h = c.gs[k]; if (h.vida) continue;
        var dx = h.x - x, dy = h.y - y;
        if (dx * dx + dy * dy < (h.r + r) * (h.r + r)) { g = h; break; }
      }
      if (g) {
        g.x = (g.x * g.r * g.r + x * r * r) / (g.r * g.r + r * r); g.r = Math.sqrt(g.r * g.r + r * r);
        if (!g.desce && g.r > G_DESCE) { g.desce = true; g.v = 0; g.gruda = .15; }
        x = g.x; y = g.y;
      } else { g = novaGota(c, x, y, r); g.cresce = .5 + Math.random() * .6; }
      g.nasce = 1; g.bate = 1;
      for (var i = 2 + Math.floor(Math.random() * 3); i > 0; i--) {
        var a = Math.random() * 6.283, d = g.r * (1.6 + Math.random() * 2.2);
        var p = novaGota(c, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, g.r * (.18 + Math.random() * .2), true);
        p.nasce = 1; p.vida = 1.2 + Math.random() * 2;
      }
      return true;
    }
    function gotasPasso(dt) {
      if (!dt) return;
      dt = Math.min(dt, .05);
      gotasRelê -= dt;
      var rele = gotasRelê <= 0; if (rele) gotasRelê = 1;
      gotasCards.forEach(function (c) {
        if (rele) { c.w = c.box.clientWidth; c.h = c.box.clientHeight; }
        if (!c.w || !c.h) return;   // card fechado ou em outra página
        // gotas novas surgem aos poucos até completar o card
        if (c.falta > 0) { c.espera -= dt; if (c.espera <= 0) { var p = lugarGota(c); novaGota(c, p[0], p[1], 3.6 + Math.random() * 2); c.falta--; c.espera = 1 + Math.random() * 3; } }
        for (var k = c.gs.length - 1; k >= 0; k--) {
          var g = c.gs[k]; if (!g) continue;
          g.idade += dt; g.nasce = Math.min(1, g.nasce + dt * 1.2);
          if (g.vida) {   // gotinha do rastro: evapora encolhendo
            var q = 1 - g.idade / g.vida; if (q <= 0) { tiraGota(c, k); continue; }
            pinta(g, g.r * Math.sqrt(q), 1, 1); continue;
          }
          if (!g.desce) {
            g.r += g.cresce * dt / g.r;   // junta água; cresce cada vez mais devagar
            if (g.r > G_DESCE) { g.desce = true; g.v = 0; g.gruda = .2; }
          } else {
            var a = 300 * (g.r - G_PARA) / g.r;   // peso menos a aderência do vidro
            if (g.gruda > 0) { g.gruda -= dt; g.v *= Math.pow(.01, dt); }
            else { g.v += (a - 2.4 * g.v) * dt; if (Math.random() < dt * 1.1) g.gruda = .12 + Math.random() * .7; }
            g.fase += dt * (1.5 + g.v * .04);
            g.x += (Math.sin(g.fase) * .55 + (Math.random() - .5)) * g.v * dt * .22;   // serpenteia
            g.y += g.v * dt; g.dist += g.v * dt;
            if (g.dist > g.prox && g.v > 5) {   // larga uma gotinha e perde essa água
              g.dist = 0; g.prox = 6 + Math.random() * 10;
              var rr = g.r * (.2 + Math.random() * .16);
              novaGota(c, g.x + (Math.random() - .5) * 1.5, g.y - g.r * .5, rr, true);
              g.r = Math.sqrt(Math.max(0, g.r * g.r - rr * rr * 1.4));
            }
            if (g.r < G_PARA) { g.desce = false; g.v = 0; g.cresce = .4 + Math.random() * .4; }
            if (g.y - g.r * 3 > c.h) { tiraGota(c, k); c.falta++; c.espera = 1.5 + Math.random() * 4; continue; }
            // encostou noutra gota: viram uma (a água soma pela área) e a gota balança
            for (var o = c.gs.length - 1; o >= 0; o--) {
              var h = c.gs[o]; if (h === g || h.vida) continue;
              var dx = h.x - g.x, dy = h.y - g.y;
              if (dx * dx + dy * dy < (g.r + h.r) * (g.r + h.r) * .8) {
                g.r = Math.sqrt(g.r * g.r + h.r * h.r); g.bate = 1; g.v *= .6;
                tiraGota(c, o); if (o < k) k--; c.falta++; c.espera = 4 + Math.random() * 8;
              }
            }
          }
          var s = g.desce ? Math.min(.75, g.v / 110) : 0;
          g.bate = Math.max(0, g.bate - dt * 2.2);
          var w = Math.sin(g.idade * 28) * .16 * g.bate;
          g.e.classList.toggle('corre', g.desce && g.v > 4);
          pinta(g, g.r * g.nasce, (1 + w) / Math.sqrt(1 + s), (1 - w) * (1 + s));
        }
      });
    }
    // a base do desenho (cabeça da gota) fica no ponto da gota; esticar puxa a cauda para cima
    function pinta(g, r, sx, sy) {
      var k = 2 * r / GB;
      g.e.style.transform = 'translate3d(' + (g.x - GB / 2).toFixed(2) + 'px,' + (g.y + r - GB).toFixed(2) + 'px,0) scale(' + (k * sx).toFixed(3) + ',' + (k * sy).toFixed(3) + ')';
    }

    // brilho que segue o mouse (como o "hot-track" do Windows 7): o card e o botão sob o ponteiro
    // recebem a posição em --mx/--my; o CSS desenha um halo ali. Um ajuste por quadro, no máximo.
    var QUENTE = '.dash-tile, .cal-stat, .punch-slot, .btn-primary, .btn-add, .btn-config, .theme-btn, .nav-item, .acct-btn, .tv-item, .cal-day';
    var quentes = [], evQ = null, rafQ = 0;
    function marca(alvos, e) {
      quentes.forEach(function (q) { if (alvos.indexOf(q) < 0) { q.style.removeProperty('--mx'); q.style.removeProperty('--my'); } });
      alvos.forEach(function (q) {
        var r = q.getBoundingClientRect();
        q.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); q.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      });
      quentes = alvos;
    }
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !aeroClassico()) return;
      evQ = e;
      if (!rafQ) rafQ = requestAnimationFrame(function () {
        rafQ = 0; var t = evQ.target, alvos = [];
        if (t && t.closest) {
          var a = t.closest(QUENTE), c = t.closest('.card:not(.page-back-bar)');
          if (a) alvos.push(a); if (c) alvos.push(c);
        }
        marca(alvos, evQ);
      });
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { marca([], {}); });

    // barra de progresso gel enquanto sincroniza com o Ícarus (o botão ganha .spinning)
    var prog = document.createElement('div'); prog.className = 'aeroc-progresso'; prog.setAttribute('aria-hidden', 'true');
    prog.innerHTML = '<i></i>'; document.body.appendChild(prog);
    var bSync = document.getElementById('btnIcarusSync');
    if (bSync) new MutationObserver(function () {
      var on = bSync.classList.contains('spinning');
      if (on) {
        var bolha = bSync.closest('.hdr-bubble') || bSync, r = bolha.getBoundingClientRect();
        prog.style.top = (r.bottom + 8) + 'px'; prog.style.left = Math.max(8, Math.min(innerWidth - 178, r.right - 170)) + 'px';
      }
      html.classList.toggle('aeroc-sinc', on);
    }).observe(bSync, { attributes: true, attributeFilter: ['class'] });

    // ondinha ao clicar no fundo (fora de cards, botões, campos e barras) — empurra as bolhas perto
    document.addEventListener('pointerdown', function (e) {
      if (!aeroClassico() || (reduz.matches || html.classList.contains('mov-reduzido')) || e.button > 0) return;
      if (e.target.closest && e.target.closest('.card, button, a, input, select, textarea, label, .bottom-nav, .hdr-bubble, .clock, .brand, dialog, [role="dialog"]')) return;
      ['', ' o2'].forEach(function (c) {
        var o = el('aeroc-onda' + c); o.style.setProperty('--x', e.clientX + 'px'); o.style.setProperty('--y', e.clientY + 'px');
        o.addEventListener('animationend', function () { o.remove(); });
      });
      bs.forEach(function (b) {
        var dx = b.x - e.clientX, dy = b.y - e.clientY, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 320) { var f = (1 - d / 320) * 520; b.vx += dx / d * f; b.vy += dy / d * f; }
      });
    });

    // brilho nos botões gel e nos gráficos: a cada ~7 s passa por um (visível na tela), alternando
    // entre botões e gráficos. Nos gráficos o reflexo fica recortado nas marcas (barras, anéis, linha).
    var SHINE = '.brand, .btn-primary, .btn-add, .btn-config, .theme-btn.active, .nav-item.active .nav-pill';
    var GRAF = '.rr, .ch-ring, .ch-bars-plot, .ch-stack, .ch-dumb-plot';
    var MARCAS_SVG = '.rr-seg:not(.zero), .rr-mval:not(.zero), .ch-ring-val:not(.zero), .ch-ring-extra:not(.zero), .ch-stroke, .ch-area';
    var MARCAS = '.ch-bar:not(.fut), .ch-stack i, .ch-dumb-bar';
    var NS = 'http://www.w3.org/2000/svg', shineT = 0, vez = 0, gseq = 0;
    function visiveis(sel) {
      return [].filter.call(document.querySelectorAll(sel), function (x) {
        var r = x.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !x.__luz;
      });
    }
    function luzSvg(svg) {
      var vb = svg.viewBox.baseVal, W = vb.width, ms = svg.querySelectorAll(MARCAS_SVG);
      if (!ms.length || !W) return false;
      var raiz = svg.getCTM(), feitos = [];
      [].forEach.call(ms, function (m) {
        var pai = m.parentNode, M = raiz && pai.getCTM ? raiz.inverse().multiply(pai.getCTM()).inverse() : null;
        var id = 'aeroLuz' + (++gseq), gr = document.createElementNS(NS, 'linearGradient');
        gr.id = id; gr.setAttribute('gradientUnits', 'userSpaceOnUse');
        gr.setAttribute('x1', vb.x); gr.setAttribute('x2', vb.x + W * .4);
        gr.setAttribute('y1', vb.y); gr.setAttribute('y2', vb.y + W * .12);
        if (M) gr.setAttribute('gradientTransform', 'matrix(' + [M.a, M.b, M.c, M.d, M.e, M.f].join(' ') + ')');
        gr.innerHTML = '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>';
        var an = document.createElementNS(NS, 'animateTransform');
        an.setAttribute('attributeName', 'gradientTransform'); an.setAttribute('type', 'translate');
        an.setAttribute('additive', 'sum'); an.setAttribute('from', (-W * .45) + ' 0'); an.setAttribute('to', (W * 1.1) + ' 0');
        an.setAttribute('dur', '1s'); an.setAttribute('begin', 'indefinite'); an.setAttribute('fill', 'freeze');
        an.setAttribute('calcMode', 'spline'); an.setAttribute('keyTimes', '0;1'); an.setAttribute('keySplines', '.4 0 .2 1');
        gr.appendChild(an);
        var c = m.cloneNode(false), area = m.classList.contains('ch-area');
        c.removeAttribute('data-cht'); c.removeAttribute('id');
        c.style.setProperty(area ? 'fill' : 'stroke', 'url(#' + id + ')', 'important');
        if (area) { c.style.setProperty('stroke', 'none', 'important'); c.style.opacity = '.55'; }
        else c.style.setProperty('fill', 'none', 'important');
        c.style.animation = 'none'; c.style.transition = 'none'; c.style.pointerEvents = 'none'; c.style.filter = 'none';
        pai.appendChild(gr); pai.appendChild(c); feitos.push(gr, c);
        an.beginElement();
      });
      setTimeout(function () { feitos.forEach(function (n) { n.remove(); }); }, 1100);
      return true;
    }
    function luzHtml(box) {
      var cr = box.getBoundingClientRect(), ms = box.querySelectorAll(MARCAS), feitos = [], fim = 0;
      [].forEach.call(ms, function (m) {
        var r = m.getBoundingClientRect(); if (!r.width || !r.height) return;
        var d = Math.max(0, (r.left - cr.left) / cr.width) * .6, s = document.createElement('span');
        fim = Math.max(fim, d);
        s.className = 'aeroc-shine'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--d', d.toFixed(2) + 's');
        var pos = getComputedStyle(m).position === 'static';
        if (pos) m.style.position = 'relative';
        m.classList.add('aeroc-luz'); m.appendChild(s); feitos.push([m, s, pos]);
      });
      if (!feitos.length) return false;
      setTimeout(function () {
        feitos.forEach(function (f) { f[1].remove(); f[0].classList.remove('aeroc-luz'); if (f[2]) f[0].style.position = ''; });
      }, (fim + 1) * 1000);
      return true;
    }
    function luzGrafico() {
      var gs = visiveis(GRAF).filter(function (g) {
        var r = g.getBoundingClientRect(), meio = (r.top + r.bottom) / 2;   // inteiro o bastante na tela (fora da nav)
        return meio > 40 && meio < innerHeight - 110 && !g.closest('.card.collapsible:not(.open), .card:not(.page-active)');
      });
      while (gs.length) {
        var g = gs.splice(Math.floor(Math.random() * gs.length), 1)[0];
        if (g.namespaceURI === NS ? luzSvg(g) : luzHtml(g)) { g.__luz = 1; setTimeout(function () { g.__luz = 0; }, 1700); return true; }
      }
      return false;
    }
    function luzBotao() {
      var alvos = visiveis(SHINE).filter(function (x) { return !x.querySelector('.aeroc-shine'); });
      if (!alvos.length) return false;
      var a = alvos[Math.floor(Math.random() * alvos.length)], s = document.createElement('span');
      s.className = 'aeroc-shine'; s.setAttribute('aria-hidden', 'true'); a.appendChild(s);
      setTimeout(function () { s.remove(); }, 1000);
      return true;
    }
    function brilho() {
      if (!raf || sem.brilhos) return;
      vez ^= 1;
      if (vez) luzGrafico() || luzBotao(); else luzBotao() || luzGrafico();
    }

    function sync() {
      ['bolhas', 'peixinhos', 'golfinhos', 'morros', 'luzgrama', 'nuvens', 'sol', 'aurora', 'particulas', 'gotas', 'brilhos'].forEach(function (k) { sem[k] = html.classList.contains('aero-sem-' + k); });
      var on = aeroClassico() && !html.getAttribute('data-cena') && !document.hidden && !(reduz.matches || html.classList.contains('mov-reduzido'));
      if (on && !raf) { t0 = 0; raf = requestAnimationFrame(passo); shineT = setInterval(brilho, 7000); }
      else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; clearInterval(shineT); }
      if (!on && aeroClassico()) quadro(0, 0); // parado, mas no lugar
    }
    // Quantidade nas Preferências: cria ou esconde os extras na hora
    document.addEventListener('aeroqtd', function () { ajustaNuvens(); ajustaHorizonte(); ajustaBokeh(); ajustaBolhas(); if (!raf && aeroClassico()) quadro(0, 0); });
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-theme', 'data-aero', 'data-cena', 'class'] });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { mx = my = -9999; });
    sync();
  })();
