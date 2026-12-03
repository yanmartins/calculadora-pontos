  // ===== CENÁRIO VIVO DO TEMA AERO =====
  // Atrás dos cards: sol com reflexo de lente que acompanha o mouse, faixas de aurora ondulando,
  // nuvens de vidro atravessando o céu, bolhas que flutuam e fogem do mouse e ondinha ao clicar
  // no fundo. Nos botões gel, um brilho passa de tempos em tempos.
  // Desempenho: só transform (composição na GPU, sem layout/pintura), num laço só. Roda no tema
  // Aero com a janela visível e sem "reduzir movimento"; sem foco (html.bg) cai para ~20 quadros/s;
  // minimizada/escondida, para. Com "reduzir movimento", tudo fica parado no lugar.
  (function () {
    var html = document.documentElement, reduz = window.matchMedia('(prefers-reduced-motion: reduce)');
    var cena = document.createElement('div'); cena.className = 'aero-cena'; cena.setAttribute('aria-hidden', 'true');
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
    function tr(e, x, y, sx, sy) { e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + (sx != null ? ' scale(' + sx.toFixed(3) + ',' + (sy != null ? sy : sx).toFixed(3) + ')' : ''); }

    // camadas, de trás para frente
    var sol = el('aero-sol');
    var auroras = [['aero-aurora', .15, 0, 22, .26], ['aero-aurora a2', .24, 1.7, 30, .18], ['aero-aurora a3', .08, 3.1, 40, .12]].map(function (a) {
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
      var d = document.createElement('div'); d.className = 'aero-fita'; cena.appendChild(d);
      d.innerHTML = '<svg viewBox="0 0 2400 300" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" x2="1200" spreadMethod="repeat">' +
        '<stop offset="0" stop-color="' + c1 + '" stop-opacity="0"/><stop offset=".35" stop-color="' + c1 + '" stop-opacity=".9"/><stop offset=".6" stop-color="' + c2 + '" stop-opacity=".8"/><stop offset="1" stop-color="' + c2 + '" stop-opacity="0"/></linearGradient></defs>' +
        '<g fill="none" stroke="url(#' + id + ')" stroke-linecap="round">' + ls + '</g></svg>';
      return d;
    }
    var fitas = [{ e: fita('#b8f56a', '#ffffff', 7), y: .24, v: 16, ph: 0 }, { e: fita('#7fe3ff', '#e9fff4', 6), y: .74, v: -11, ph: 2 }];
    fitas[1].e.className += ' fb';
    // nuvens volumétricas com forma sorteada: vários "gomos" redondos (maiores no meio), cada um com luz em
    // cima e sombra azulada embaixo; base reta como um cúmulo; sombra na parte de baixo do conjunto e borda
    // levemente suavizada. Viram uma imagem (SVG) desenhada uma vez; ao sair da tela, ganham forma nova.
    var nseq = 0;
    function nuvemSvg(w) {
      var h = Math.round(w * (.5 + Math.random() * .12)), base = h * .8, ps = [], i, n = 4 + Math.floor(Math.random() * 4);
      function gomo(x, r, cy) { r = Math.min(r, (h - 6) / 2); x = Math.max(r + 3, Math.min(w - r - 3, x)); cy = Math.max(r + 3, Math.min(h - r - 3, cy)); ps.push([x, cy, r]); }
      for (i = 0; i < n; i++) {   // fileira de baixo: maiores no meio
        var u = i / (n - 1), m = 1 - Math.abs(u - .5) * 1.3, r = h * (.2 + .2 * m) * (.8 + Math.random() * .45);
        gomo(w * (.1 + .8 * u) + (Math.random() - .5) * w * .06, r, base - r * (.55 + Math.random() * .35));   // alturas diferentes: a parte de baixo fica ondulada, não reta
      }
      var topo = 2 + Math.floor(Math.random() * 3);
      for (i = 0; i < topo; i++) {  // gomos de cima, afundados no corpo, que dão a altura
        var rt = h * (.17 + Math.random() * .15), xt = w * (.25 + Math.random() * .5), yt = base - h * (.3 + Math.random() * .14);
        gomo(xt, rt, yt);
        // gominhos no contorno de cima (o aspecto de couve-flor)
        for (var q = 0; q < 2; q++) {
          var a = -Math.PI / 2 + (Math.random() - .5) * 2.2, rq = rt * (.35 + Math.random() * .25);
          gomo(xt + Math.cos(a) * rt * .8, rq, yt + Math.sin(a) * rt * .8);
        }
      }
      ps.sort(function (a, b) { return b[1] - a[1]; });   // de baixo para cima: os de cima ficam na frente
      var id = 'n' + (++nseq), circ = ps.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + p[2].toFixed(1) + '"/>'; }).join('');
      // volume sem círculos marcados: a silhueta é a união dos gomos (borda ondulada), o preenchimento é um
      // degradê único e as ondulações internas vêm de luz e sombra bem desfocadas — sombra difusa embaixo de cada
      // gomo e brilho suave em cima, desenhados de baixo para cima (o brilho de um cobre a sombra do de baixo)
      var lobos = ps.map(function (p) {
        return '<ellipse cx="' + p[0].toFixed(1) + '" cy="' + (p[1] + p[2] * .62).toFixed(1) + '" rx="' + (p[2] * .95).toFixed(1) + '" ry="' + (p[2] * .42).toFixed(1) + '" fill="#9dbde2" opacity=".42"/>' +
          '<circle cx="' + (p[0] - p[2] * .12).toFixed(1) + '" cy="' + (p[1] - p[2] * .28).toFixed(1) + '" r="' + (p[2] * .62).toFixed(1) + '" fill="#fff"/>';
      }).join('');
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '"><defs>' +
        '<linearGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="' + h + '"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#f3f8fd"/><stop offset="1" stop-color="#cddff2"/></linearGradient>' +
        '<linearGradient id="' + id + 's" gradientUnits="userSpaceOnUse" x1="0" y1="' + (base - h * .3).toFixed(1) + '" x2="0" y2="' + h + '"><stop offset="0" stop-color="#8fb4dc" stop-opacity="0"/><stop offset="1" stop-color="#8fb4dc" stop-opacity=".45"/></linearGradient>' +
        '<clipPath id="' + id + 'u">' + circ + '</clipPath>' +
        '<filter id="' + id + 'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="' + (h * .07).toFixed(1) + '"/></filter>' +
        '<filter id="' + id + 'f" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".8"/></filter></defs>' +
        '<g filter="url(#' + id + 'f)"><g clip-path="url(#' + id + 'u)">' +
          '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + 'g)"/>' +
          '<g filter="url(#' + id + 'b)">' + lobos + '</g>' +
          '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + 's)"/>' +
        '</g></g></svg>';
      return { img: 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")', w: w, h: h };
    }
    function formaNuvem(n) {
      var f = nuvemSvg(Math.round(n.tam * (.8 + Math.random() * .5)));
      n.e.style.backgroundImage = f.img; n.e.style.width = f.w + 'px'; n.e.style.height = f.h + 'px'; n.w = f.w;
    }
    // [altura na tela, largura base, velocidade, opacidade]: as menores e mais claras parecem mais longe e andam mais devagar
    var nuvens = [[.05, 230, 9, 1], [.16, 300, 7, 1], [.11, 150, 5, .85], [.21, 110, 4, .75], [.02, 190, 8, .95]].map(function (n, i) {
      var c = { e: el('aero-nuvem'), y: n[0], tam: n[1], v: n[2], x: (i * .37 + .1) % 1, w: n[1] };
      c.e.style.opacity = n[3]; formaNuvem(c); return c;
    });
    var flares = [['f1', .35, 70], ['f2', .55, 26], ['f3', .8, 120], ['f4', 1.05, 44]].map(function (f) { return { e: el('aero-flare ' + f[0]), k: f[1], m: f[2] / 2 }; });
    // partículas de luz (bokeh) que sobem devagar perto do sol, acendendo e apagando
    var bokeh = [34, 16, 26, 12, 42, 20, 30, 14, 22].map(function (d, i) {
      var e = el('aero-bokeh'); e.style.width = e.style.height = d + 'px';
      return { e: e, r: d / 2, idade: 0, vida: 1, x: 0, y: 0, vx: 0, vy: 0, nasce: i * 1.3 };
    });
    function renasce(p, W, H) {
      p.x = W * (.04 + Math.random() * .36); p.y = H * (.06 + Math.random() * .42);
      p.vx = 3 + Math.random() * 9; p.vy = -(6 + Math.random() * 12); p.idade = 0; p.vida = 6 + Math.random() * 7;
    }
    var TAM = [150, 64, 120, 80, 40, 100, 56, 90, 30], RAIO_MOUSE = 140;
    var bs = TAM.map(function (d, i) {
      var e = el('aero-bubble'); e.style.width = e.style.height = d + 'px';
      var ang = i * 2.39996, vel = 12 + (i * 7) % 16; // direções espalhadas (ângulo áureo), 12–27 px/s
      return { e: e, r: d / 2, x: ((i * 0.37 + 0.05) % 1) * innerWidth, y: ((i * 0.61 + 0.1) % 1) * innerHeight,
        bvx: Math.cos(ang) * vel, bvy: Math.sin(ang) * vel, vx: 0, vy: 0, ph: i, sq: 0 };
    });

    // colinas: paisagem pintada uma vez (SVG estático, sem custo por quadro). O que se mexe é só a luz:
    // faixas de brisa correndo pela grama (como o vento num campo: o capim deita e brilha em ondas) e as
    // sombras das nuvens deslizando morro abaixo. Tudo por transform, dentro de uma máscara com a silhueta.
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
    function colinasSvg(soMascara) {
      if (soMascara) return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="400"><path d="' + MORROS[0][0] + '"/><path d="' + MORROS[1][0] + '"/></svg>';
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
    function uri(svg) { return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; }
    var colinas = el('aero-colinas'); colinas.style.backgroundImage = uri(colinasSvg());
    var luzMorro = el('aero-colinas-luz'); luzMorro.style.webkitMaskImage = luzMorro.style.maskImage = uri(colinasSvg(true));
    function filho(cls) { var e = document.createElement('div'); e.className = cls; luzMorro.appendChild(e); return e; }
    // brisa: uma faixa sempre passeando devagar + uma por rajada, na velocidade da frente da rajada
    var brisas = [0, 1, 2].map(function () { return { e: filho('aero-brisa'), r: null }; }), brisaX = 0;
    var sombras = nuvens.map(function () { return filho('aero-sombra'); });
    function morros(t, dt, W, H) {
      var ch = luzMorro.offsetHeight || H * .34;
      brisaX += (55 + brisa * 90) * dt; var largB = Math.max(260, W * .3), volta = W + largB * 2;
      tr(brisas[0].e, (brisaX % volta) - largB, 0, largB / 100, 1); brisas[0].e.style.opacity = (.5 + brisa).toFixed(2);
      for (var i = 1; i < brisas.length; i++) {
        var b = brisas[i];
        if (b.r && rajadas.indexOf(b.r) < 0) b.r = null;
        if (!b.r) for (var j = 0; j < rajadas.length; j++) if (!brisas.some(function (o) { return o.r === rajadas[j]; })) { b.r = rajadas[j]; break; }
        if (!b.r) { b.e.style.opacity = 0; continue; }
        var lg = b.r.cauda * .9;   // frente da rajada com a luz vindo atrás dela
        tr(b.e, b.r.frente - lg, 0, lg / 100, 1); b.e.style.opacity = Math.min(1, b.r.forca * .75).toFixed(2);
      }
      // sombras das nuvens: o sol está no alto à esquerda, então caem à direita e embaixo de cada nuvem
      nuvens.forEach(function (n, k) {
        var s = sombras[k], cx = n.x * (W + n.w + 30) - n.w - 30 + n.w * .5 + 140, sw = n.w * 1.7;
        tr(s, cx - sw / 2, ch * (.42 + n.y * .9), sw / 100, (40 + n.w * .12) / 100);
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

    // borboletas desenhadas em partes: asa dianteira e traseira de cada lado (a traseira bate um pouco atrasada),
    // avesso da asa (aparece quando ela fecha), antenas e abdômen. O lado direito é o esquerdo espelhado.
    // formatos de asa (coordenadas do lado esquerdo; o direito é espelhado) e as veias de cada um
    var FORMAS = {
      classica: { f: 'M27 20C24 12 15 4 7 3C3 3 1 7 2 11C3 16 9 21 27 23Z', t: 'M27 23C20 22 11 24 8 30C6 36 10 42 16 41C21 40 25 33 27 26Z',
        vf: 'M27 20L6 6M27 21L3.5 12M27 22L10 18M27 20L14 5', vt: 'M27 24L10 32M27 25L14 39M27 25L21 40' },
      redonda: { f: 'M27 20C25 13 18 6 11 6C5 6 2.5 11 4.5 15C8 20 15 22 27 23Z', t: 'M27 23C21 23 13 26 11.5 32C10.5 38 17 40.5 21 37C25 34 26 29 27 26Z',
        vf: 'M27 20L8 9M27 21L5 14M27 22L12 19', vt: 'M27 24L13 31M27 25L17 37' },
      pontuda: { f: 'M27 20C22 13 12 5 2.5 3.5C1.5 7 3.5 11 7 14C12 19 18 22 27 23Z', t: 'M27 23C22 23 15 25 13 30C12 34 15 36.5 19 34.5C23 32 26 28 27 26Z',
        vf: 'M27 20L4 5M27 21L5 11M27 22L12 17', vt: 'M27 24L15 30M27 25L17 34' },
      rabo: { f: 'M27 20C24 12 15 4 7 3C3 3 1 7 2 11C3 16 9 21 27 23Z', t: 'M27 23C20 22 11 24 8 30C7 34 9 37.5 13 38.5L14.5 45L17.5 38.5C21.5 36.5 25 32 27 26Z',
        vf: 'M27 20L6 6M27 21L3.5 12M27 22L10 18M27 20L14 5', vt: 'M27 24L10 31M27 25L15 41' }
    };
    var PINTAS = '<circle cx="8" cy="7" r="1.1"/><circle cx="5.5" cy="10.5" r=".9"/><circle cx="11" cy="5" r=".8"/>';
    // espécies: cores da asa (dianteira cf, traseira ct), borda, veias, avesso, padrão de cada asa e tamanho base
    var TIPOS_B = [
      { forma: 'classica', cf: ['#bff4ff', '#3aa8ff', '#1050d0'], borda: '#0a1a3a', bw: 1.8, veia: '#0a2a6a', vw: .55, av: ['#c9a477', '#8a6236'], tam: 1.15,   // morfo-azul
        pf: '<g fill="#fff">' + PINTAS + '</g>', pt: '<circle cx="12" cy="38" r=".8" fill="#fff"/>',
        avf: '<circle cx="10" cy="9" r="2.4" fill="#ffcf5a" stroke="#3a2414" stroke-width=".7"/><circle cx="10" cy="9" r="1.1" fill="#3a2414"/>',
        avt: '<circle cx="14" cy="34" r="3" fill="#ffcf5a" stroke="#3a2414" stroke-width=".8"/><circle cx="14" cy="34" r="1.4" fill="#3a2414"/>' },
      { forma: 'classica', cf: ['#ffd08a', '#ff9a1f', '#e86a00'], borda: '#1a0d00', bw: 2.4, veia: '#1a0d00', vw: 1, av: ['#ffe0a8', '#f0a64a'], tam: 1.1,   // monarca
        pf: '<g fill="#fff"><circle cx="5" cy="6" r=".9"/><circle cx="3.6" cy="9.5" r=".8"/><circle cx="7.8" cy="4.2" r=".8"/></g>',
        pt: '<g fill="#fff"><circle cx="9" cy="39" r=".7"/><circle cx="13" cy="40.4" r=".7"/><circle cx="7.5" cy="35.5" r=".7"/></g>' },
      { forma: 'redonda', borda: '#1e3a5f', bw: 1.4, vw: 0, av: ['#f4f8ff', '#cfe0f5'], tam: 1,   // colorida, homenagem ao estilo MSN dos anos 2000
        quatro: [['#ffd59a', '#ff8a1a', '#e85a00'], ['#bfe6ff', '#3a9cff', '#0f5fd6'], ['#d8ffb0', '#5fd03a', '#2e9a12'], ['#fff6a0', '#ffd21a', '#e8a800']],
        pf: '<ellipse cx="14" cy="11" rx="8" ry="3.2" fill="#fff" opacity=".6" transform="rotate(28 14 11)"/>',
        pt: '<ellipse cx="17" cy="31" rx="5" ry="2.2" fill="#fff" opacity=".5" transform="rotate(-32 17 31)"/>' },
      { forma: 'rabo', cf: ['#fff8b0', '#ffe14a', '#f0b800'], borda: '#1a1a1a', bw: 1.6, veia: '#1a1a1a', vw: .9, av: ['#fffbd0', '#ffe680'], tam: 1.2,   // rabo-de-andorinha
        pf: '<path d="M10 2L14 16M15 3L18 18M20 6L22 19" stroke="#1a1a1a" stroke-width="2.2"/>',
        pt: '<path d="M8 33Q14 38 20 34" stroke="#1a1a1a" stroke-width="3" fill="none"/><circle cx="11" cy="35" r="1.2" fill="#3a7bff"/><circle cx="15" cy="37" r="1.2" fill="#3a7bff"/><circle cx="21" cy="34.5" r="1.5" fill="#ff5a3a"/>' },
      { forma: 'pontuda', cf: ['#f8ffc8', '#e4f57a', '#c6dc3a'], borda: '#8a9a2a', bw: 1, veia: '#9aa83a', vw: .5, av: ['#fbffd8', '#e8f598'], tam: .9,   // limão
        pf: '<circle cx="14" cy="13" r="1.4" fill="#ff8a1f"/>', pt: '<circle cx="18" cy="30" r="1.2" fill="#ff8a1f"/>' },
      { forma: 'redonda', cf: ['#ffe0f0', '#ff8cc6', '#e0479a'], borda: '#7a1446', bw: 1.5, veia: '#a02a66', vw: .5, av: ['#ffe8f4', '#f5b0d4'], tam: .85,   // rosa
        pf: '<g fill="#fff"><circle cx="8" cy="10" r="1.1"/><circle cx="11" cy="8" r=".8"/><circle cx="6" cy="13" r=".7"/></g><ellipse cx="16" cy="13" rx="6" ry="2.4" fill="#fff" opacity=".4" transform="rotate(25 16 13)"/>',
        pt: '<g fill="#fff"><circle cx="15" cy="36" r=".9"/><circle cx="18" cy="37.5" r=".7"/></g>' },
      { forma: 'redonda', cf: ['#e6f6ff', '#8ecbff', '#4a8ef0'], borda: '#ffffff', bw: 1.8, veia: '#3a6ac0', vw: .4, av: ['#eef0f2', '#c9cfd6'], tam: .6,   // azulzinha
        pf: '', pt: '', avf: '<g fill="#3a3a3a"><circle cx="12" cy="12" r=".7"/><circle cx="9" cy="14" r=".6"/></g>', avt: '<g fill="#ff8a3a"><circle cx="15" cy="35" r=".9"/><circle cx="18" cy="36" r=".8"/></g>' },
      { forma: 'rabo', cf: ['#2a3a32', '#16241e', '#08120e'], borda: '#050a08', bw: 1.4, veia: '#000', vw: .4, av: ['#4a5a50', '#2a3a32'], tam: 1.15,   // esmeralda
        pf: '<path d="M19 5C15.5 10 14.5 15.5 16 21" stroke="#3dffb0" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/>',
        pt: '<path d="M18 24.5C15.5 28 14.5 32 15.5 36" stroke="#3dffb0" stroke-width="4.5" stroke-linecap="round" fill="none" opacity=".9"/>' },
      { forma: 'classica', cf: ['#e8503a', '#c22a1a', '#8a160c'], borda: '#3a120a', bw: 1.6, veia: '#5a1a10', vw: .5, av: ['#4a3a32', '#1e1612'], tam: 1,   // pavão
        pf: '<circle cx="9" cy="8" r="4.5" fill="#f5e6b0"/><circle cx="9" cy="8" r="3.2" fill="#3a5ad8"/><circle cx="9" cy="8" r="1.6" fill="#111"/><circle cx="8.2" cy="7.2" r=".6" fill="#fff"/>',
        pt: '<circle cx="14" cy="35" r="4" fill="#111"/><circle cx="14" cy="35" r="2.6" fill="#4a7af0"/><circle cx="13.3" cy="34.2" r=".6" fill="#fff"/>' },
      { forma: 'redonda', cf: ['#ffffff', '#f6f7f2', '#e2e5d8'], borda: '#9aa0a8', bw: 1, veia: '#b8bcc4', vw: .4, av: ['#f8f8e8', '#e8ecc8'], tam: .8,   // branca
        pf: '<path d="M2 8Q6 3 13 5L10 9Q5 8 2 11Z" fill="#2a2a2a"/><circle cx="14" cy="14" r="1.6" fill="#2a2a2a"/>', pt: '' },
      { forma: 'pontuda', cf: ['#ffffff', '#e8fbff', '#bfefff'], op: [.12, .2, .38], borda: '#2a1a12', bw: 1.6, veia: '#3a2a20', vw: .5, av: ['#ffffff', '#dff6ff'], tam: 1,   // asa-de-vidro
        pf: '<path d="M2.5 3.5C4 6 6 9 9 11" stroke="#ff8a3a" stroke-width="1.8" fill="none"/><circle cx="5.5" cy="6" r=".7" fill="#fff"/>', pt: '' },
      { forma: 'classica', cf: ['#e3c8ff', '#9a5aff', '#4a1aa0'], borda: '#1a0a30', bw: 1.6, veia: '#2a1050', vw: .5, av: ['#c9b8a0', '#8a7860'], tam: 1.05,   // imperador-roxo
        pf: '<path d="M20 9L12 16" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/><circle cx="7" cy="7" r="1" fill="#fff"/>',
        pt: '<path d="M24 27L15 33" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/><circle cx="13" cy="36" r="1.8" fill="#ff9a1a"/><circle cx="13" cy="36" r=".9" fill="#111"/>' },
      { forma: 'pontuda', cf: ['#ffb870', '#ff7a1a', '#d84a00'], borda: '#1a0d00', bw: 1.8, veia: '#1a0d00', vw: .6, av: ['#ffd8a8', '#f0a060'], tam: .95,   // tigre
        pf: '<path d="M27 21L12 12" stroke="#1a0d00" stroke-width="3.2"/><g fill="#ffe14a"><circle cx="7" cy="7" r="1.5"/><circle cx="10" cy="9.5" r="1.3"/><circle cx="5" cy="9.5" r="1.1"/></g>',
        pt: '<path d="M26 27L15 32" stroke="#1a0d00" stroke-width="2.6"/>' }
    ];
    function degrade(id, c, op) {
      op = op || [1, 1, 1];
      return '<radialGradient id="' + id + '" cx="27" cy="22" r="26" gradientUnits="userSpaceOnUse">' +
        '<stop offset="0" stop-color="' + c[0] + '" stop-opacity="' + op[0] + '"/><stop offset=".45" stop-color="' + c[1] + '" stop-opacity="' + op[1] + '"/><stop offset="1" stop-color="' + c[2] + '" stop-opacity="' + op[2] + '"/></radialGradient>';
    }
    function borboletaSvg(k, uid) {
      var b = TIPOS_B[k], F = FORMAS[b.forma], q = b.quatro, defs = '';
      // degradês: um par (dianteira/traseira) para os dois lados, ou quatro (um por asa)
      if (q) { defs += degrade('ID_fe', q[0]) + degrade('ID_fd', q[1]) + degrade('ID_te', q[2]) + degrade('ID_td', q[3]); }
      else { defs += degrade('ID_fe', b.cf, b.op) + degrade('ID_te', b.ct || b.cf, b.op); }
      function asa(cls, d, fill, veias, padrao, avPad, clip) {
        return '<g class="' + cls + '"><path d="' + d + '" fill="url(#' + fill + ')" stroke="' + b.borda + '" stroke-width="' + b.bw + '" stroke-linejoin="round"/>' +
          '<g clip-path="url(#' + clip + ')">' + (b.vw ? '<path d="' + veias + '" stroke="' + b.veia + '" stroke-width="' + b.vw + '" opacity=".55" fill="none"/>' : '') + (padrao || '') + '</g>' +
          '<g class="avesso"><path d="' + d + '" fill="url(#ID_a)" stroke="' + b.borda + '" stroke-width="1.2"/><g clip-path="url(#' + clip + ')">' +
            '<path d="' + veias + '" stroke="#3a2414" stroke-width=".5" opacity=".4" fill="none"/>' + (avPad || '') + '</g></g></g>';
      }
      function lado(s) {
        var fF = q ? 'ID_f' + s : 'ID_fe', fT = q ? 'ID_t' + s : 'ID_te';
        return asa('asa-t', F.t, fT, F.vt, b.pt, b.avt, 'ID_ct') +
          asa('asa-f', F.f, fF, F.vf, (b.pf || '') + '<path d="M24 16C19 11 13 7 8 6" stroke="#fff" stroke-width="1.6" opacity=".4" fill="none" stroke-linecap="round"/>', b.avf, 'ID_cf');
      }
      return ('<svg viewBox="0 0 56 46" width="56" height="46"><defs>' + defs +
        '<linearGradient id="ID_a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + b.av[0] + '" stop-opacity="' + (b.op ? .45 : 1) + '"/><stop offset="1" stop-color="' + b.av[1] + '" stop-opacity="' + (b.op ? .55 : 1) + '"/></linearGradient>' +
        '<clipPath id="ID_cf"><path d="' + F.f + '"/></clipPath><clipPath id="ID_ct"><path d="' + F.t + '"/></clipPath>' +
        '<linearGradient id="ID_c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1a0e"/><stop offset=".5" stop-color="#6a4a2e"/><stop offset="1" stop-color="#2a1a0e"/></linearGradient></defs>' +
        '<g class="lado-e">' + lado('e') + '</g><g transform="translate(56 0) scale(-1 1)"><g class="lado-d">' + lado('d') + '</g></g>' +
        // abdômen (segmentado), tórax peludo, cabeça e antenas com a pontinha grossa
        '<g class="abd"><ellipse cx="28" cy="29" rx="2.1" ry="8" fill="url(#ID_c)"/><path d="M26.2 26h3.6M26.1 29h3.8M26.3 32h3.4" stroke="#1a0f06" stroke-width=".5" opacity=".6"/></g>' +
        '<ellipse cx="28" cy="19" rx="2.9" ry="4.2" fill="url(#ID_c)" stroke="#1a0f06" stroke-width=".6" stroke-dasharray="1 .8"/>' +
        '<circle cx="28" cy="13.6" r="2.3" fill="#2a1a0e"/><circle cx="27.1" cy="13" r=".6" fill="#fff" opacity=".7"/>' +
        '<g class="ant" fill="none" stroke="#2a1a0e" stroke-width=".8" stroke-linecap="round"><path d="M27.2 12Q24 5 20 2.2"/><path d="M28.8 12Q32 5 36 2.2"/><circle cx="20" cy="2.2" r="1.1" fill="#2a1a0e"/><circle cx="36" cy="2.2" r="1.1" fill="#2a1a0e"/></g>' +
        '</svg>').replace(/ID_/g, uid + '_');
    }
    var bichos = [], proxBicho = 4, seq = 0;
    // borboletas voam numa camada por cima dos cards (para poder pousar neles), sem bloquear cliques
    var ceu = document.createElement('div'); ceu.className = 'aero-pouso'; ceu.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ceu);
    function novoBicho(W, H) {
      var dir = Math.random() < .5 ? 1 : -1, e = document.createElement('div');
      e.className = 'aero-borboleta'; ceu.appendChild(e);
      var tipo = Math.floor(Math.random() * TIPOS_B.length), k = TIPOS_B[tipo].tam * (.75 + Math.random() * .5); // tamanho: base da espécie ± 25%
      e.innerHTML = borboletaSvg(tipo, 'bb' + (++seq)); // ids de degradê únicos
      function partes(sel, ori) { return [].map.call(e.querySelectorAll(sel), function (p) { p.style.transformOrigin = ori; return p; }); }
      bichos.push({ e: e, af: partes('.asa-f', '27px 21px'), at: partes('.asa-t', '27px 24px'), av: [].slice.call(e.querySelectorAll('.avesso')),
        ant: partes('.ant', '28px 12px')[0], abd: partes('.abd', '28px 22px')[0], k: k, ritmo: Math.pow(1 / k, .5), dir: dir, x: dir > 0 ? -60 : W + 60, y: H * (.1 + Math.random() * .45),
        v: 42 + Math.random() * 30, fx: 0, fy: 0, ph: Math.random() * 6, vy: 0, fase: 0, rot: 0,
        // bater (rajada de batidas) ↔ planar (asas abertas, descendo de leve)
        bate: true, troca: 1 + Math.random(),
        // 'voo' → (decide) 'indo' até a borda de um card → 'pousada' → 'saindo' (e não pousa de novo)
        st: 'voo', decide: Math.random() > .75 ? -1 : 1.2 + Math.random() * 2, card: null, cx: 0, fim: 0 });
    }
    // card visível (aba atual, aberto o bastante e com a borda de cima na tela) onde dá para pousar
    function cardParaPousar(H) {
      var cs = [].filter.call(document.querySelectorAll('.card.page-active'), function (c) {
        var r = c.getBoundingClientRect(); return r.width > 160 && r.top > 70 && r.top < H - 160;
      });
      return cs.length ? cs[Math.floor(Math.random() * cs.length)] : null;
    }
    function pontoPouso(c) { var r = c.card.getBoundingClientRect(); return r.width ? { x: r.left + c.cx * r.width, y: r.top - 13 * c.k } : null; }

    var mx = -9999, my = -9999, lx = innerWidth * .6, ly = innerHeight * .5, raf = 0, t0 = 0;
    function quadro(t, dt) {
      var W = innerWidth, H = innerHeight;
      ventoPasso(t, dt, W);
      // sol (cerca de 12% / 4%) com leve paralaxe; reflexo de lente na reta sol → mouse (suavizada)
      var tx = mx > -9000 ? mx : W * .6, ty = my > -9000 ? my : H * .5;
      lx += (tx - lx) * Math.min(1, dt * 3); ly += (ty - ly) * Math.min(1, dt * 3);
      var sx = W * .12 + (lx - W / 2) * -.015, sy = H * .04 + (ly - H / 2) * -.015;
      tr(sol, sx, sy);
      flares.forEach(function (f) { tr(f.e, sx + (lx - sx) * f.k - f.m, sy + (ly - sy) * f.k - f.m); });
      // aurora: ondula devagar (desloca, sobe/desce e estica)
      auroras.forEach(function (a) {
        var w = 2 * Math.PI / a.per;
        tr(a.e, Math.sin(t * w + a.ph) * W * .08, a.y * H + Math.sin(t * w * 1.3 + a.ph) * 18 - a.h * H / 2, 1 + Math.sin(t * w * .7 + a.ph) * .08, 1 + Math.sin(t * w * 1.1 + a.ph) * .25);
      });
      // nuvens: atravessam da esquerda para a direita e voltam pelo outro lado
      nuvens.forEach(function (n) {
        var larg = n.w + 30; n.x += n.v * (1 + ventoEm(n.x * W) * .9) * dt / (W + larg); // some inteira à direita e reentra inteira pela esquerda
        if (n.x >= 1) { n.x -= 1; formaNuvem(n); }   // volta com outra forma
        tr(n.e, n.x * (W + n.w + 30) - n.w - 30, n.y * H + Math.sin(t * .2 + n.y * 40) * 4);
      });
      // faixas de luz: deslizam e ondulam de leve
      fitas.forEach(function (f) {
        var x = ((t * f.v) % W + W) % W;
        tr(f.e, -x, f.y * H - H * .17 + Math.sin(t * .23 + f.ph) * 16, 1, 1 + Math.sin(t * .31 + f.ph) * .18);
      });
      // partículas de luz: sobem perto do sol acendendo e apagando
      bokeh.forEach(function (p) {
        if (p.nasce > 0) { p.nasce -= dt; if (p.nasce > 0 || !dt) { p.e.style.opacity = 0; return; } renasce(p, W, H); }
        p.idade += dt; if (p.idade >= p.vida) renasce(p, W, H);
        p.x += (p.vx + ventoEm(p.x) * 14) * dt; p.y += p.vy * dt;
        p.e.style.opacity = (Math.sin(Math.PI * p.idade / p.vida) * .9).toFixed(2);
        tr(p.e, p.x - p.r, p.y - p.r);
      });
      morros(t, dt, W, H);
      // borboletas (desligáveis nas Preferências: aí nem surgem)
      var semBorb = html.classList.contains('aero-sem-borboletas');
      if (dt) { proxBicho -= dt; if (proxBicho <= 0) { if (bichos.length < 2 && !semBorb) novoBicho(W, H); proxBicho = 10 + Math.random() * 14; } }
      if (semBorb && bichos.length) { bichos.forEach(function (b) { b.e.remove(); }); bichos.length = 0; }
      for (var k = bichos.length - 1; k >= 0; k--) {
        var c = bichos[k], ex = c.x - mx, ey = c.y - my, dd = Math.sqrt(ex * ex + ey * ey) || 1, abre, freq, alvoRot;
        // ciclo bater/planar (no ar)
        if (dt) { c.troca -= dt; if (c.troca <= 0) { c.bate = !c.bate; c.troca = c.bate ? .9 + Math.random() * 1.4 : .35 + Math.random() * .5; } }
        var noCard = c.st === 'indo' || c.st === 'pousada', P = noCard ? pontoPouso(c) : null;
        // card sumiu, saiu da tela ou o mouse chegou perto: decola (e já voa neste mesmo quadro)
        if (noCard && (!P || P.y < 50 || P.y > H - 100 || dd < 120)) { c.st = 'saindo'; c.dir = ex >= 0 ? 1 : -1; c.vy = -90; c.fx = c.dir * 60; }
        if (c.st === 'indo' || c.st === 'pousada') {
          if (c.st === 'indo') { // voa até o ponto; perto, bate devagar e plana até encostar
            var px = P.x - c.x, py = P.y - c.y, pd = Math.sqrt(px * px + py * py) || 1, vv = Math.min(110, 25 + pd * 1.1) * dt;
            if (pd < 3) { c.st = 'pousada'; c.fim = t + 4 + Math.random() * 5; c.x = P.x; c.y = P.y; }
            else {
              var ond = Math.sin(t * 4 + c.ph) * Math.min(1, pd / 70) * 22 * dt;
              c.x += px / pd * Math.min(vv, pd) - py / pd * ond; c.y += py / pd * Math.min(vv, pd) + px / pd * ond;
            }
            freq = (pd > 60 ? 4 : 2.6) * c.ritmo; c.fase += dt * 6.283 * freq;
            abre = pd > 25 ? .2 + .8 * (.5 + .5 * Math.cos(c.fase)) : .9;   // chegando: asas abertas, planando
            alvoRot = (px >= 0 ? 1 : -1) * 12 * Math.min(1, pd / 80);
          } else { // pousada: acompanha o card; asas fechadas para cima, abrindo devagar de vez em quando
            c.x = P.x; c.y = P.y;
            if (t > c.fim) { c.st = 'saindo'; c.dir = Math.random() < .5 ? 1 : -1; c.vy = -80; c.fx = c.dir * 30; }
            abre = .18 + .82 * Math.pow(Math.max(0, Math.sin(t * .9 + c.ph)), 3);
            var vp = ventoEm(c.x);
            if (vp > 1) { abre = .16 + Math.abs(Math.sin(t * 17 + c.ph)) * .1 * (vp - 1); if (vp > 1.6 && Math.random() < dt * .8) c.fim = t; } // rajada forte: segura as asas fechadas, tremendo, e às vezes decola
            alvoRot = Math.sin(t * .5 + c.ph) * 4;
          }
        } else {
          if (c.st === 'voo' && c.decide > 0) { // hora de escolher onde pousar
            c.decide -= dt;
            if (c.decide <= 0) { c.card = cardParaPousar(H); if (c.card) { c.st = 'indo'; c.cx = .12 + Math.random() * .76; } }
          }
          if (dd < 170) { var ff = (1 - dd / 170) * 1100; c.fx += ex / dd * ff * dt; c.vy += ey / dd * ff * dt; c.bate = true; }
          c.fx *= Math.pow(0.2, dt);
          var bate = c.bate || c.st === 'saindo';
          freq = bate ? (4 + (c.st === 'saindo' || dd < 170 ? 1.5 : 0)) * c.ritmo : 0;   // as pequenas batem mais rápido
          if (bate) c.fase += dt * 6.283 * freq;
          // asa descendo (cos crescendo para o fechado) dá sustentação: a borboleta sobe a cada batida e cai planando
          var desce = Math.sin(c.fase);
          abre = bate ? .15 + .85 * (.5 + .5 * Math.cos(c.fase)) : .95;
          var deriva = Math.sin(t * .7 + c.ph) * 18 + Math.sin(t * 1.9 + c.ph * 2) * 10;   // passeio sem rumo fixo
          c.vy += ((bate ? -18 + desce * 60 : 42) + deriva + (H * .32 - c.y) * .06 - c.vy) * Math.min(1, dt * 3);
          // vento: empurra para a direita (mais as pequenas) e tira a estabilidade; contra o vento ela bate mais
          var vento = ventoEm(c.x), forte = vento > .9;
          if (forte) { c.bate = true; c.vy += (Math.sin(t * 7 + c.ph) * 60 - 10) * (vento - .9) * dt * 3; }
          var vx = c.dir * c.v * (bate ? 1 : .75) * (c.dir < 0 ? 1 - Math.min(.6, vento * .3) : 1) + c.fx + vento * 26 / c.k;
          c.x += vx * dt; c.y += c.vy * dt;
          c.y = Math.max(20, Math.min(H - 40, c.y));
          alvoRot = (vx >= 0 ? 1 : -1) * 14 + Math.max(-14, Math.min(14, c.vy * .18)) * (vx >= 0 ? 1 : -1);
          if (c.x < -160 || c.x > W + 160) { c.e.remove(); bichos.splice(k, 1); continue; }
        }
        c.rot += (alvoRot - c.rot) * Math.min(1, dt * 6);
        var pousada = c.st === 'pousada', bob = pousada ? 0 : -Math.sin(c.fase) * 3;
        c.e.style.transform = 'translate3d(' + (c.x - 28).toFixed(1) + 'px,' + (c.y - 23 + bob).toFixed(1) + 'px,0) rotate(' + c.rot.toFixed(1) + 'deg) scale(' + c.k.toFixed(2) + ')';
        // asa traseira acompanha a dianteira com atraso; a dianteira varre um pouco para a frente ao subir
        var bat = !pousada && abre < .93, abreT = bat ? .15 + .85 * (.5 + .5 * Math.cos(c.fase - .55)) : abre;
        var varre = bat ? Math.sin(c.fase) * 7 : 0, F = 'rotate(' + varre.toFixed(1) + 'deg) scaleX(' + abre.toFixed(3) + ')', T = 'scaleX(' + abreT.toFixed(3) + ')';
        c.af[0].style.transform = c.af[1].style.transform = F; c.at[0].style.transform = c.at[1].style.transform = T;
        // fechada, aparece o avesso da asa
        var av = Math.max(0, Math.min(1, (.42 - Math.min(abre, abreT)) / .25)).toFixed(2);
        for (var q = 0; q < c.av.length; q++) c.av[q].style.opacity = av;
        c.ant.style.transform = 'rotate(' + (Math.sin(t * 2.3 + c.ph) * 4 + (bat ? Math.sin(c.fase + 1) * 3 : 0)).toFixed(1) + 'deg)';
        c.abd.style.transform = 'rotate(' + (bat ? Math.sin(c.fase - .8) * 5 : Math.sin(t * 1.2 + c.ph) * 2).toFixed(1) + 'deg)';
      }
      // bolhas
      for (var i = 0; i < bs.length; i++) {
        var b = bs[i], dx = b.x - mx, dy = b.y - my, d = Math.sqrt(dx * dx + dy * dy) || 1, lim = b.r + RAIO_MOUSE;
        if (d < lim) { var f = (1 - d / lim) * 1400; b.vx += dx / d * f * dt; b.vy += dy / d * f * dt; }
        b.vx += Math.max(0, ventoEm(b.x) - .5) * 90 * dt;   // rajada leva as bolhas (a brisa sozinha não)
        b.vx *= Math.pow(0.12, dt); b.vy *= Math.pow(0.12, dt); // o empurrão se dissipa e a deriva volta
        var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
        b.sq += (Math.min(0.12, sp / 2500) - b.sq) * Math.min(1, dt * 8);
        b.x += (b.bvx + b.vx) * dt; b.y += (b.bvy + b.vy + Math.sin(t * 0.7 + b.ph) * 6) * dt;
        if (b.x < b.r) { b.x = b.r; b.bvx = Math.abs(b.bvx); b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r) { b.x = W - b.r; b.bvx = -Math.abs(b.bvx); b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.bvy = Math.abs(b.bvy); b.vy = Math.abs(b.vy); }
        if (b.y > H - b.r) { b.y = H - b.r; b.bvy = -Math.abs(b.bvy); b.vy = -Math.abs(b.vy); }
        var w = 1 + Math.sin(t * 1.3 + b.ph) * 0.025 + b.sq; // respira de leve; "amassa" ao ser empurrada
        tr(b.e, b.x - b.r, b.y - b.r, w, 2 - w);
      }
    }
    function passo(ts) {
      raf = requestAnimationFrame(passo);
      if (t0 && html.classList.contains('bg') && ts - t0 < 48) return; // sem foco: ~20 quadros/s
      var dt = Math.min(0.06, (ts - (t0 || ts)) / 1000); t0 = ts;
      quadro(ts / 1000, dt);
    }

    // gotas d'água no vidro dos cards (posições fixas por card, perto das bordas); de vez em quando uma escorre
    var gotas = [];
    [].forEach.call(document.querySelectorAll('.card:not(.page-back-bar)'), function (card, ci) {
      var r = ci * 7919 + 13, box = document.createElement('div');
      function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
      box.className = 'aero-gotas'; box.setAttribute('aria-hidden', 'true');
      var n = 2 + Math.floor(rnd() * 3);
      for (var i = 0; i < n; i++) {
        var g = document.createElement('i'), canto = rnd() < .65;
        g.style.setProperty('--s', (5 + rnd() * 7).toFixed(1) + 'px');
        g.style.left = (canto ? 86 + rnd() * 11 : 2 + rnd() * 10).toFixed(1) + '%';
        g.style.top = canto ? (6 + rnd() * 34).toFixed(0) + 'px' : (55 + rnd() * 40).toFixed(0) + '%';
        box.appendChild(g); gotas.push(g);
        g.addEventListener('animationend', function () {
          if (this.classList.contains('escorre')) { this.classList.remove('escorre'); this.classList.add('volta'); }
          else this.classList.remove('volta');
        });
      }
      card.appendChild(box);
    });
    function escorre() {
      if (!raf) return;
      var vis = gotas.filter(function (g) {
        if (g.classList.contains('escorre') || g.classList.contains('volta')) return false;
        var r = g.getBoundingClientRect(); return r.width > 0 && r.top > 0 && r.bottom < innerHeight;
      });
      if (vis.length) vis[Math.floor(Math.random() * vis.length)].classList.add('escorre');
    }

    // brilho que segue o mouse (como o "hot-track" do Windows 7): o card e o botão sob o ponteiro
    // recebem a posição em --mx/--my; o CSS desenha um halo ali. Um ajuste por quadro, no máximo.
    var QUENTE = '.dash-tile, .cal-stat, .punch-slot, .btn-primary, .btn-add, .btn-config, .theme-btn, .nav-pill';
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
      if (e.pointerType === 'touch' || html.getAttribute('data-theme') !== 'aero') return;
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
    var prog = document.createElement('div'); prog.className = 'aero-progresso'; prog.setAttribute('aria-hidden', 'true');
    prog.innerHTML = '<i></i>'; document.body.appendChild(prog);
    var bSync = document.getElementById('btnIcarusSync');
    if (bSync) new MutationObserver(function () {
      var on = bSync.classList.contains('spinning');
      if (on) {
        var bolha = bSync.closest('.hdr-bubble') || bSync, r = bolha.getBoundingClientRect();
        prog.style.top = (r.bottom + 8) + 'px'; prog.style.left = Math.max(8, Math.min(innerWidth - 178, r.right - 170)) + 'px';
      }
      html.classList.toggle('aero-sinc', on);
    }).observe(bSync, { attributes: true, attributeFilter: ['class'] });

    // ondinha ao clicar no fundo (fora de cards, botões, campos e barras) — empurra as bolhas perto
    document.addEventListener('pointerdown', function (e) {
      if (html.getAttribute('data-theme') !== 'aero' || reduz.matches || e.button > 0) return;
      if (e.target.closest && e.target.closest('.card, button, a, input, select, textarea, label, .bottom-nav, .hdr-bubble, .clock, .brand, dialog, [role="dialog"]')) return;
      ['', ' o2'].forEach(function (c) {
        var o = el('aero-onda' + c); o.style.setProperty('--x', e.clientX + 'px'); o.style.setProperty('--y', e.clientY + 'px');
        o.addEventListener('animationend', function () { o.remove(); });
      });
      bs.forEach(function (b) {
        var dx = b.x - e.clientX, dy = b.y - e.clientY, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 320) { var f = (1 - d / 320) * 520; b.vx += dx / d * f; b.vy += dy / d * f; }
      });
    });

    // brilho nos botões gel e nos gráficos: a cada ~7 s passa por um (visível na tela), alternando
    // entre botões e gráficos. Nos gráficos o reflexo fica recortado nas marcas (barras, anéis, linha).
    var SHINE = '.brand, .clock, .btn-primary, .btn-add, .btn-config, .theme-btn.active, .nav-item.active .nav-pill';
    var GRAF = '.rr, .ch-ring, .ch-line-plot svg, .ch-bars-plot, .ch-saldo-bar, .ch-stack, .ch-dumb-plot';
    var MARCAS_SVG = '.rr-seg:not(.zero), .rr-mval:not(.zero), .ch-ring-val:not(.zero), .ch-ring-extra:not(.zero), .ch-stroke, .ch-area';
    var MARCAS = '.ch-bar:not(.fut), .ch-saldo-fill, .ch-stack i, .ch-dumb-bar';
    var NS = 'http://www.w3.org/2000/svg', shineT = 0, gotaT = 0, vez = 0, gseq = 0;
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
        s.className = 'aero-shine'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--d', d.toFixed(2) + 's');
        var pos = getComputedStyle(m).position === 'static';
        if (pos) m.style.position = 'relative';
        m.classList.add('aero-luz'); m.appendChild(s); feitos.push([m, s, pos]);
      });
      if (!feitos.length) return false;
      setTimeout(function () {
        feitos.forEach(function (f) { f[1].remove(); f[0].classList.remove('aero-luz'); if (f[2]) f[0].style.position = ''; });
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
      var alvos = visiveis(SHINE).filter(function (x) { return !x.querySelector('.aero-shine'); });
      if (!alvos.length) return false;
      var a = alvos[Math.floor(Math.random() * alvos.length)], s = document.createElement('span');
      s.className = 'aero-shine'; s.setAttribute('aria-hidden', 'true'); a.appendChild(s);
      setTimeout(function () { s.remove(); }, 1000);
      return true;
    }
    function brilho() {
      if (!raf) return;
      vez ^= 1;
      if (vez) luzGrafico() || luzBotao(); else luzBotao() || luzGrafico();
    }

    function sync() {
      var on = html.getAttribute('data-theme') === 'aero' && !document.hidden && !reduz.matches;
      if (on && !raf) { t0 = 0; raf = requestAnimationFrame(passo); shineT = setInterval(brilho, 7000); gotaT = setInterval(escorre, 9000); }
      else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; clearInterval(shineT); clearInterval(gotaT); }
      if (!on && html.getAttribute('data-theme') === 'aero') quadro(0, 0); // parado, mas no lugar
    }
    new MutationObserver(sync).observe(html, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    document.addEventListener('visibilitychange', sync);
    if (reduz.addEventListener) reduz.addEventListener('change', sync);
    window.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    document.addEventListener('pointerleave', function () { mx = my = -9999; });
    sync();
  })();
