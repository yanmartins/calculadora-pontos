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
    var nuvens = [[.06, .7, 9], [.17, 1, 6], [.11, .55, 12]].map(function (n, i) {
      return { e: el('aero-nuvem'), y: n[0], s: n[1], v: n[2], x: (i * .41 + .15) % 1 };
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

    // grama: duas faixas de folhas (SVG gerado uma vez) balançando com o "vento"; o mouse passando
    // rápido perto do chão dá uma rajada
    function folhas(alt, n, c1, c2, sem) {
      var r = sem, d = '';
      function rnd() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
      for (var i = 0; i < n; i++) {
        var x = i * 240 / n + rnd() * 6, h = alt * (.45 + rnd() * .55), cv = (rnd() - .5) * 18, w = 3 + rnd() * 3;
        d += 'M' + x.toFixed(1) + ' ' + alt + 'Q' + (x + cv * .3).toFixed(1) + ' ' + (alt - h * .6).toFixed(1) + ' ' + (x + cv + w / 2).toFixed(1) + ' ' + (alt - h).toFixed(1) +
          'Q' + (x + w + cv * .3).toFixed(1) + ' ' + (alt - h * .5).toFixed(1) + ' ' + (x + w).toFixed(1) + ' ' + alt + 'Z';
      }
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="' + alt + '"><defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs><path d="' + d + '" fill="url(#g)"/></svg>';
      return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
    }
    // peixes: nadam na água do rodapé e saltam de vez em quando; fogem do mouse
    var O = '#1e3a5f';
    // peixes desenhados em partes que se mexem: pedúnculo + rabo (dobram como uma onda), dorsal, anal e peitoral.
    // O pedúnculo fica atrás do corpo, então a emenda some sob o contorno. Ids "ID_" viram únicos por peixe.
    var CORPO = 'M18 20C18 11 30 6 42 6C55 6 66 13 67 20C66 27 55 34 42 34C30 34 18 29 18 20Z';
    var ESPECIES = [
      { // palhaço: laranja com três faixas brancas contornadas de preto
        c: ['#ffc06a', '#ff7a12', '#e85d00', '#ffd9a0'], nad: '#ff8a1f', borda: '#1a1a1a', rabo: '#ff8a1f', ped: '#ff7a12',
        extra: '<g clip-path="url(#ID_c)" fill="none"><path d="M53 3Q48 20 53 37M37 3Q33 20 37 37" stroke="#1a1a1a" stroke-width="7"/><path d="M53 3Q48 20 53 37M37 3Q33 20 37 37" stroke="#fff" stroke-width="5"/></g>',
        pedExtra: '<path d="M18 15V25" stroke="#1a1a1a" stroke-width="5"/><path d="M18 15V25" stroke="#fff" stroke-width="3.2"/>' },
      { // cirurgião-patela: azul com o desenho preto e o rabo amarelo
        c: ['#7cc2ff', '#2d72d9', '#1747a6', '#9fd2ff'], nad: '#1f55b8', borda: '#0b1d3d', rabo: '#ffd23a', ped: '#ffd23a',
        extra: '<g clip-path="url(#ID_c)"><path d="M24 15C32 8 46 7 58 12C50 12 44 15 41 21C36 16 30 14 24 15Z" fill="#0b1d3d"/><path d="M30 26C38 22 48 23 54 27C46 27 40 29 30 26Z" fill="#0b1d3d" opacity=".85"/></g>',
        pedExtra: '' },
      { // cirurgião-amarelo: todo amarelo, nadadeiras altas e a marquinha branca no pedúnculo
        c: ['#fff6a0', '#ffd400', '#f0b800', '#fffbd0'], nad: '#f5c400', borda: '#7a5a00', rabo: '#f5c400', ped: '#ffd400', alta: 1,
        extra: '', pedExtra: '<ellipse cx="22" cy="20" rx="2.2" ry="1.2" fill="#fff"/>' }
    ];
    function peixeSvg(k, uid) {
      var e = ESPECIES[k], O = '#1e3a5f', alta = e.alta ? 5 : 0;
      return ('<svg viewBox="0 0 70 40" width="70" height="40"><defs>' +
        '<linearGradient id="ID_b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + e.c[2] + '"/><stop offset=".35" stop-color="' + e.c[1] + '"/><stop offset=".7" stop-color="' + e.c[0] + '"/><stop offset="1" stop-color="' + e.c[3] + '"/></linearGradient>' +
        '<linearGradient id="ID_n" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="' + e.nad + '" stop-opacity=".95"/><stop offset="1" stop-color="' + e.nad + '" stop-opacity=".7"/></linearGradient>' +
        '<clipPath id="ID_c"><path d="' + CORPO + '"/></clipPath>' +
        '<pattern id="ID_e" width="5" height="4" patternUnits="userSpaceOnUse"><path d="M0 4Q2.5 .5 5 4" fill="none" stroke="#fff" stroke-width=".6"/></pattern></defs>' +
        // pedúnculo + rabo (atrás do corpo)
        '<g class="tras"><g class="cauda"><path d="M14 20C10 14 6 8 1.5 5.5C3.5 12 3.5 28 1.5 34.5C6 32 10 26 14 20Z" fill="' + e.rabo + '" stroke="' + e.borda + '" stroke-width="1"/>' +
        '<path d="M12 20L4 10M12 20L3.5 20M12 20L4 30" stroke="' + e.borda + '" stroke-width=".5" opacity=".35"/></g>' +
        '<path d="M12 16Q20 14.5 28 12.5V27.5Q20 25.5 12 24Z" fill="' + e.ped + '" stroke="' + e.borda + '" stroke-width="1"/>' + e.pedExtra + '</g>' +
        // dorsal e anal (atrás do corpo, a base some)
        '<g class="dors"><path d="M28 10Q36 ' + (-1 - alta) + ' 50 3Q49 7 47 9Z" fill="url(#ID_n)" stroke="' + e.borda + '" stroke-width="1"/><path d="M33 8L36 2M39 7L42 1.5M45 7L47 3" stroke="' + e.borda + '" stroke-width=".5" opacity=".4"/></g>' +
        '<g class="anal"><path d="M30 30Q37 ' + (40 + alta) + ' 47 34Q45 32 44 30Z" fill="url(#ID_n)" stroke="' + e.borda + '" stroke-width="1"/></g>' +
        // corpo: degradê, escamas, desenho da espécie, guelra, brilho
        '<path d="' + CORPO + '" fill="url(#ID_b)"/>' +
        '<rect x="18" y="6" width="38" height="28" fill="url(#ID_e)" opacity=".22" clip-path="url(#ID_c)"/>' + e.extra +
        '<path d="M52 10Q46.5 20 52 30" fill="none" stroke="' + e.borda + '" stroke-width=".9" opacity=".45"/>' +
        '<path d="' + CORPO + '" fill="none" stroke="' + e.borda + '" stroke-width="1.1"/>' +
        '<ellipse cx="42" cy="11" rx="15" ry="3.2" fill="#fff" opacity=".5"/>' +
        // olho e boca
        '<circle cx="57.5" cy="16" r="3.8" fill="#fff" stroke="' + O + '" stroke-width=".8"/><circle cx="58.4" cy="16.2" r="2.1" fill="' + O + '"/><circle cx="59.1" cy="15.3" r=".8" fill="#fff"/>' +
        '<path d="M66.5 21.5q-2 1.2 -4 .2" fill="none" stroke="' + e.borda + '" stroke-width=".9" stroke-linecap="round"/>' +
        // peitoral (na frente, rema)
        '<g class="peit"><path d="M49 21Q42 24 40 30Q47 30 51 23Z" fill="url(#ID_n)" stroke="' + e.borda + '" stroke-width=".9" opacity=".92"/></g>' +
        '</svg>').replace(/ID_/g, uid + '_');
    }
    // água no rodapé (atrás da grama) com física de molas: a superfície é uma fileira de pontos, cada um preso
    // a uma mola que o puxa de volta ao nível; a cada passo cada ponto também puxa os vizinhos, e é isso que faz
    // a onda viajar para os lados e refletir nas bordas. Peixe saindo/caindo e o mouse rente à água empurram
    // os pontos. Custo: ~100 pontos por passo + um polígono num <canvas> só da faixa. Água calma = só o desenho.
    var CV = 150, REPOUSO = 34, AGUA = CV - REPOUSO + 12;   // canvas de 150 px no rodapé; linha d'água a 34 px do topo dele
    // duas camadas: o corpo da água (cor, raios, cáusticas) atrás dos peixes e, na frente, só um véu leve,
    // as bolhas, a linha da superfície e as cintilações — assim os peixes mantêm a cor
    var cv = document.createElement('canvas'); cv.className = 'aero-agua-cv'; cena.appendChild(cv);
    var cvF = document.createElement('canvas'); cvF.className = 'aero-agua-cv';
    var cxF = cvF.getContext('2d'), cxT = cv.getContext('2d'), gradF = null;
    var cx = cv.getContext('2d'), PASSO = 16, NP = 0, alt = [], vel = [], acum = 0, agW = 0, dpr = 1, grad = null, grad2 = null, gradRaio = null, gradSup = null;
    var MOLA = .03, ATRITO = .04, ESPALHA = .22;
    function aguaTam() {
      var W = innerWidth; if (W === agW) return; agW = W;
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      // o corpo da água é todo difuso: meia resolução (1/4 dos pixels) basta; a frente fica nítida
      cv.width = Math.round(W * dpr * .5); cv.height = Math.round(CV * dpr * .5);
      cvF.width = Math.round(W * dpr); cvF.height = Math.round(CV * dpr);
      NP = Math.ceil(W / PASSO) + 2;
      while (alt.length < NP) { alt.push(0); vel.push(0); } alt.length = vel.length = NP;
      // água clara e translúcida (o fundo aparece), mais funda e azul embaixo
      grad = cx.createLinearGradient(0, REPOUSO - 12, 0, CV);
      grad.addColorStop(0, 'rgba(100,230,255,.42)'); grad.addColorStop(.4, 'rgba(0,192,240,.4)'); grad.addColorStop(1, 'rgba(0,104,200,.68)');
      grad2 = cx.createLinearGradient(0, REPOUSO - 20, 0, CV);
      grad2.addColorStop(0, 'rgba(210,250,255,.3)'); grad2.addColorStop(1, 'rgba(120,225,250,.12)');
      gradRaio = cx.createLinearGradient(0, REPOUSO, 0, CV);
      gradRaio.addColorStop(0, 'rgba(255,255,255,.34)'); gradRaio.addColorStop(1, 'rgba(255,255,255,0)');
      gradF = cx.createLinearGradient(0, REPOUSO, 0, CV);
      gradF.addColorStop(0, 'rgba(120,230,255,.08)'); gradF.addColorStop(1, 'rgba(0,120,210,.22)');
      gradSup = cx.createLinearGradient(0, REPOUSO - 10, 0, REPOUSO + 20);
      gradSup.addColorStop(0, 'rgba(255,255,255,.55)'); gradSup.addColorStop(1, 'rgba(255,255,255,0)');
    }
    // empurra a superfície em x (px na tela) com velocidade f (positivo = para baixo), espalhando em raio r
    function marola(x, f, r) {
      r = r || 2; var c = Math.round(x / PASSO);
      for (var k = -r; k <= r; k++) { var i = c + k; if (i >= 0 && i < NP) vel[i] += f * (1 - Math.abs(k) / (r + 1)); }
    }
    function aguaFisica(dt) {
      acum = Math.min(acum + dt, .1);
      while (acum >= 1 / 60) {          // passo fixo de 60 Hz: estável mesmo a 20 quadros/s
        acum -= 1 / 60;
        for (var i = 0; i < NP; i++) { vel[i] += -MOLA * alt[i] - ATRITO * vel[i]; alt[i] += vel[i]; }
        for (var p = 0; p < 4; p++) {
          for (var j = 1; j < NP; j++) {
            var d = ESPALHA * (alt[j] - alt[j - 1]); vel[j - 1] += d; vel[j] -= d;
          }
        }
      }
    }
    // bolhinhas dentro d'água (saem da boca dos peixes e do fundo); ao chegar na superfície, estouram com uma marola
    var bolhasAgua = [], proxBolha = 1;
    function bolhaAgua(x, y, r) { if (bolhasAgua.length < 40) bolhasAgua.push({ x: x, y: y, r: r, v: 22 + r * 6, ph: Math.random() * 6 }); }
    function aguaBolhas(t, dt, H) {
      proxBolha -= dt;
      if (proxBolha <= 0) { proxBolha = .8 + Math.random() * 1.8; bolhaAgua(Math.random() * agW, H - 6, 1.5 + Math.random() * 2.5); }
      for (var i = bolhasAgua.length - 1; i >= 0; i--) {
        var b = bolhasAgua[i]; b.y -= b.v * dt; b.x += Math.sin(t * 4 + b.ph) * 12 * dt;
        if (b.y - b.r <= nivel(b.x, H)) { marola(b.x, -.8 - b.r * .3, 0); bolhasAgua.splice(i, 1); }
      }
    }
    function aguaDesenha(t, H) {
      var W = agW, n = NP, i, k, topo = H - CV;
      cx.setTransform(dpr * .5, 0, 0, dpr * .5, 0, 0); cx.clearRect(0, 0, W, CV);
      // camada de trás: véu claro, segue a mesma física mais suave e defasada
      cx.beginPath(); cx.moveTo(0, CV);
      for (i = 0; i < n; i++) cx.lineTo(i * PASSO, REPOUSO - 7 + alt[Math.min(n - 1, i + 2)] * .55 + Math.sin(t * .9 + i * .22) * 2.5);
      cx.lineTo(W, CV); cx.closePath(); cx.fillStyle = grad2; cx.fill();
      // frente: superfície suavizada (curvas pelos pontos médios)
      var ys = []; for (i = 0; i < n; i++) ys.push(REPOUSO + alt[i] + Math.sin(t * 1.3 + i * .35) * 1.6 + Math.sin(t * .7 - i * .13) * 1.4);
      var sup = new Path2D(); sup.moveTo(0, ys[0]);
      for (i = 1; i < n - 1; i++) sup.quadraticCurveTo(i * PASSO, ys[i], (i + .5) * PASSO, (ys[i] + ys[i + 1]) / 2);
      sup.lineTo(W, ys[n - 1]);
      var corpo = new Path2D(sup); corpo.lineTo(W, CV); corpo.lineTo(0, CV); corpo.closePath();
      cx.fillStyle = grad; cx.fill(corpo);
      cx.save(); cx.clip(corpo);
      // raios de sol descendo inclinados, derivando devagar e pulsando
      cx.fillStyle = gradRaio;
      for (k = 0; k < 6; k++) {
        var rx = ((k * 331 + t * (9 + k * 2)) % (W + 300)) - 150, rw = 26 + (k * 17) % 40;
        cx.globalAlpha = .45 + .35 * Math.sin(t * .8 + k * 1.9);
        cx.beginPath(); cx.moveTo(rx, REPOUSO - 10); cx.lineTo(rx + rw, REPOUSO - 10); cx.lineTo(rx + rw + 70, CV); cx.lineTo(rx + 40, CV); cx.closePath(); cx.fill();
      }
      cx.globalAlpha = 1;
      // cáusticas: linhas de luz ondulando no fundo
      cx.strokeStyle = 'rgba(255,255,255,.22)'; cx.lineWidth = 1.4;
      for (k = 0; k < 3; k++) {
        var base = REPOUSO + 30 + k * 28; cx.beginPath();
        for (var x = 0; x <= W + 24; x += 24) {
          var yy = base + Math.sin(x * .03 + t * 1.4 + k * 2) * 3 + Math.sin(x * .011 - t * .9 + k) * 2.5;
          if (x) cx.lineTo(x, yy); else cx.moveTo(x, yy);
        }
        cx.stroke();
      }
      // faixa de brilho logo abaixo da superfície
      cx.fillStyle = gradSup; cx.fillRect(0, REPOUSO - 10, W, 30);
      cx.restore();
      // ---- frente (por cima dos peixes)
      cx = cxF;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, CV);
      cx.fillStyle = gradF; cx.fill(corpo);
      // bolhinhas
      cx.lineWidth = 1;
      bolhasAgua.forEach(function (b) {
        var by = b.y - topo; cx.beginPath(); cx.arc(b.x, by, b.r, 0, 6.283);
        cx.fillStyle = 'rgba(255,255,255,.18)'; cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.85)'; cx.stroke();
        cx.fillStyle = '#fff'; cx.fillRect(b.x - b.r * .45, by - b.r * .55, Math.max(1, b.r * .35), Math.max(1, b.r * .35));
      });
      // linha da superfície: brilho largo e suave + fio branco
      cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 5; cx.stroke(sup);
      cx.strokeStyle = 'rgba(255,255,255,.95)'; cx.lineWidth = 1.6; cx.stroke(sup);
      // cintilações na superfície (estrelinhas que acendem e apagam)
      cx.fillStyle = '#fff';
      for (k = 0; k < 8; k++) {
        var a = Math.pow(Math.max(0, Math.sin(t * 2.1 + k * 1.7)), 6); if (a < .05) continue;
        var sx = ((k * W / 8 + t * 14 * (k % 2 ? 1 : -1)) % W + W) % W, si = Math.min(n - 1, Math.round(sx / PASSO)), sy = ys[si] - 1, r = 1 + a * 4;
        cx.globalAlpha = a;
        cx.beginPath(); cx.moveTo(sx - r * 2, sy); cx.lineTo(sx, sy - .8); cx.lineTo(sx + r * 2, sy); cx.lineTo(sx, sy + .8); cx.closePath(); cx.fill();
        cx.beginPath(); cx.moveTo(sx, sy - r); cx.lineTo(sx + .8, sy); cx.lineTo(sx, sy + r); cx.lineTo(sx - .8, sy); cx.closePath(); cx.fill();
      }
      cx.globalAlpha = 1;
      cx = cxT;
    }
    // altura da superfície (px na tela) em x — o peixe usa para saber quando entra/sai
    function nivel(x, H) { var i = Math.max(0, Math.min(NP - 1, Math.round(x / PASSO))); return H - CV + REPOUSO + alt[i]; }
    aguaTam();
    var cardume = [0, 1, 2].map(function (i) {
      var e = el('aero-peixe fundo'); e.innerHTML = peixeSvg(i, 'pf' + i);
      function parte(sel, ori) { var p = e.querySelector(sel); p.style.transformOrigin = ori; return p; }
      return { e: e, tras: parte('.tras', '27px 20px'), cauda: parte('.cauda', '13px 20px'), dors: parte('.dors', '40px 9px'),
        anal: parte('.anal', '38px 31px'), peit: parte('.peit', '49px 22px'), x: innerWidth * (.15 + i * .3), dir: i % 2 ? -1 : 1, lado: i % 2 ? -1 : 1, v: 38 + i * 10,
        prof: 40 + i * 20, alvoProf: 40 + i * 20, proxProf: 2 + i * 2, y: 0, vy: 0, ph: i * 2.1, fase: 0, ciclo: i * 1.3, fx: 0, susto: 0,
        pulo: null, proxPulo: 5 + i * 6 + Math.random() * 6, proxBolha: 2 + i * 1.5 };
    });
    cena.appendChild(cvF); // véu da água por cima dos peixes (vistos através dela), atrás da grama
    var gramas = [[92, 46, '#3f9a22', '#9fe06a', 7, .9, 3], [66, 40, '#56b52e', '#c4f590', 23, 1.25, 4.5]].map(function (g, i) {
      var e = el('aero-grama g' + (i + 1)); e.style.backgroundImage = folhas(g[0], g[1], g[2], g[3], g[4]); e.style.height = g[0] + 'px';
      return { e: e, w: g[5], a: g[6], ph: i * 1.7 };
    });
    var rajada = 0, pmx = -9999, pmxA = -9999, ultAgua = -1;

    // borboletas desenhadas em partes: asa dianteira e traseira de cada lado (a traseira bate um pouco atrasada),
    // avesso da asa (aparece quando ela fecha), antenas e abdômen. O lado direito é o esquerdo espelhado.
    var TIPOS_B = [
      { // morfo-azul: azul iridescente com borda preta e pintas brancas; avesso marrom com olhos
        cf: ['#bff4ff', '#3aa8ff', '#1050d0'], borda: '#0a1a3a', veia: '#0a2a6a', av: ['#c9a477', '#8a6236'], olho: 1,
        pintas: '<circle cx="8" cy="7" r="1.1"/><circle cx="5.5" cy="10.5" r=".9"/><circle cx="11" cy="5" r=".8"/><circle cx="12" cy="38" r=".8"/>' },
      { // monarca: laranja com veias pretas, borda preta e bolinhas brancas; avesso laranja-claro
        cf: ['#ffd08a', '#ff9a1f', '#e86a00'], borda: '#1a0d00', veia: '#1a0d00', av: ['#ffe0a8', '#f0a64a'], olho: 0, grossa: 1,
        pintas: '<circle cx="5" cy="6" r=".9"/><circle cx="3.6" cy="9.5" r=".8"/><circle cx="7.8" cy="4.2" r=".8"/><circle cx="9" cy="39" r=".7"/><circle cx="13" cy="40.4" r=".7"/><circle cx="7.5" cy="35.5" r=".7"/>' }
    ];
    var ASA_F = 'M27 20C24 12 15 4 7 3C3 3 1 7 2 11C3 16 9 21 27 23Z';
    var ASA_T = 'M27 23C20 22 11 24 8 30C6 36 10 42 16 41C21 40 25 33 27 26Z';
    function borboletaSvg(k, uid) {
      var b = TIPOS_B[k], vw = b.grossa ? 1 : .55;
      var lado =
        '<g class="asa-t"><path d="' + ASA_T + '" fill="url(#ID_f)" stroke="' + b.borda + '" stroke-width="' + (b.grossa ? 2.4 : 1.8) + '" stroke-linejoin="round"/>' +
          '<path d="M27 24L10 32M27 25L14 39M27 25L21 40" stroke="' + b.veia + '" stroke-width="' + vw + '" opacity=".55"/>' +
          '<g class="avesso"><path d="' + ASA_T + '" fill="url(#ID_a)" stroke="' + b.borda + '" stroke-width="1.4"/>' +
            (b.olho ? '<circle cx="14" cy="34" r="3" fill="#ffcf5a" stroke="#3a2414" stroke-width=".8"/><circle cx="14" cy="34" r="1.4" fill="#3a2414"/>' : '<path d="M27 24L10 32M27 25L14 39" stroke="#3a2414" stroke-width=".8"/>') + '</g></g>' +
        '<g class="asa-f"><path d="' + ASA_F + '" fill="url(#ID_f)" stroke="' + b.borda + '" stroke-width="' + (b.grossa ? 2.4 : 1.8) + '" stroke-linejoin="round"/>' +
          '<path d="M27 20L6 6M27 21L3.5 12M27 22L10 18M27 20L14 5" stroke="' + b.veia + '" stroke-width="' + vw + '" opacity=".55"/>' +
          '<path d="M24 16C19 11 13 7 8 6" stroke="#fff" stroke-width="1.6" opacity=".45" fill="none" stroke-linecap="round"/>' +
          '<g fill="#fff">' + b.pintas + '</g>' +
          '<g class="avesso"><path d="' + ASA_F + '" fill="url(#ID_a)" stroke="' + b.borda + '" stroke-width="1.4"/>' +
            (b.olho ? '<circle cx="10" cy="9" r="2.4" fill="#ffcf5a" stroke="#3a2414" stroke-width=".7"/><circle cx="10" cy="9" r="1.1" fill="#3a2414"/>' : '<path d="M27 20L6 6M27 21L3.5 12" stroke="#3a2414" stroke-width=".8"/>') + '</g></g>';
      return ('<svg viewBox="0 0 56 46" width="56" height="46"><defs>' +
        '<radialGradient id="ID_f" cx="27" cy="22" r="26" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="' + b.cf[0] + '"/><stop offset=".45" stop-color="' + b.cf[1] + '"/><stop offset="1" stop-color="' + b.cf[2] + '"/></radialGradient>' +
        '<linearGradient id="ID_a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + b.av[0] + '"/><stop offset="1" stop-color="' + b.av[1] + '"/></linearGradient>' +
        '<linearGradient id="ID_c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a1a0e"/><stop offset=".5" stop-color="#6a4a2e"/><stop offset="1" stop-color="#2a1a0e"/></linearGradient></defs>' +
        '<g class="lado-e">' + lado + '</g><g transform="translate(56 0) scale(-1 1)"><g class="lado-d">' + lado + '</g></g>' +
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
      e.innerHTML = borboletaSvg(Math.floor(Math.random() * TIPOS_B.length), 'bb' + (++seq)); // ids de degradê únicos
      function partes(sel, ori) { return [].map.call(e.querySelectorAll(sel), function (p) { p.style.transformOrigin = ori; return p; }); }
      bichos.push({ e: e, af: partes('.asa-f', '27px 21px'), at: partes('.asa-t', '27px 24px'), av: [].slice.call(e.querySelectorAll('.avesso')),
        ant: partes('.ant', '28px 12px')[0], abd: partes('.abd', '28px 22px')[0], dir: dir, x: dir > 0 ? -60 : W + 60, y: H * (.1 + Math.random() * .45),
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
    function pontoPouso(c) { var r = c.card.getBoundingClientRect(); return r.width ? { x: r.left + c.cx * r.width, y: r.top - 13 } : null; }

    var mx = -9999, my = -9999, lx = innerWidth * .6, ly = innerHeight * .5, raf = 0, t0 = 0;
    function quadro(t, dt) {
      var W = innerWidth, H = innerHeight;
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
        var larg = 240 * n.s + 30; n.x += n.v * dt / (W + larg); // some inteira à direita e reentra inteira pela esquerda
        if (n.x >= 1) n.x -= 1;
        tr(n.e, n.x * (W + larg) - larg, n.y * H + Math.sin(t * .2 + n.y * 40) * 4, n.s);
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
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.e.style.opacity = (Math.sin(Math.PI * p.idade / p.vida) * .9).toFixed(2);
        tr(p.e, p.x - p.r, p.y - p.r);
      });
      // o que está desligado nas Preferências não gasta nada
      var semAgua = html.classList.contains('aero-sem-agua'), semPeixe = semAgua || html.classList.contains('aero-sem-peixes'),
        semBorb = html.classList.contains('aero-sem-borboletas');
      if (!semAgua) {
      // água: mouse rente à superfície faz marola na direção do movimento; física em passos fixos; desenho
      aguaTam();
      if (dt && pmxA > -9000 && my > H - CV - 10 && my < H - CV + REPOUSO + 40) {
        var mv = Math.abs(mx - pmxA); if (mv > 1) marola(mx, Math.min(7, mv * .16), 1);
      }
      pmxA = mx;
      if (dt) { aguaFisica(dt); aguaBolhas(t, dt, H); }
      if (!dt || t - ultAgua >= 1 / 31) { ultAgua = t; aguaDesenha(t, H); } // a água muda devagar: 30 desenhos/s bastam
      }
      // peixes: nadam na água; de tempos em tempos saltam num arco e voltam com respingo
      var sup = H - CV + REPOUSO;
      if (!semPeixe) cardume.forEach(function (c) {
        var ex = c.x - mx, ey = c.y - my, dd = Math.sqrt(ex * ex + ey * ey) || 1;
        // susto: mouse perto → vira para longe e dispara
        if (dd < 160 && !c.pulo) { c.susto = 1; c.dir = ex >= 0 ? 1 : -1; }
        c.susto = Math.max(0, c.susto - dt * .8);
        // nado em arrancadas: impulso (rabo forte) e deslize (rabo quase parado)
        c.ciclo += dt * (1.1 + c.susto * 2);
        var forca = Math.max(c.susto, Math.pow(Math.max(0, Math.sin(c.ciclo)), 2));
        c.lado += (c.dir - c.lado) * Math.min(1, dt * 5);          // curva suave: passa de perfil a perfil
        var vel = c.v * (.4 + 1.1 * forca) * (.3 + .7 * Math.abs(c.lado));
        var vx = c.lado * vel, ang;
        c.fase += dt * 6.283 * (1.2 + 3.3 * forca);              // 1,2 a 4,5 batidas por segundo
        var rabo = Math.sin(c.fase) * (10 + 14 * forca);
        if (c.pulo) {
          vx = c.dir * (c.v * 1.6 + 150); c.pulo.vy += 900 * dt;   // salto em arco, não reto para cima c.y += c.pulo.vy * dt;
          ang = Math.atan2(c.pulo.vy, Math.abs(vx)) * 57.3; rabo = Math.sin(c.fase * 1.4) * 24;
          if (c.pulo.vy > 0 && c.y > nivel(c.x, H)) {
            respingo(c.x, nivel(c.x, H)); marola(c.x, Math.min(16, c.pulo.vy * .022), 2); c.pulo = null; c.proxPulo = 8 + Math.random() * 14;
            for (var q = 0; q < 5; q++) bolhaAgua(c.x + (Math.random() - .5) * 24, c.y + 10 + Math.random() * 14, 1.5 + Math.random() * 2.5);
          }
        } else {
          // profundidade passeia devagar; o corpo inclina para onde está subindo/descendo
          c.proxProf -= dt; if (c.proxProf <= 0) { c.alvoProf = 30 + Math.random() * 62; c.proxProf = 3 + Math.random() * 5; }
          c.prof += (c.alvoProf - c.prof) * Math.min(1, dt * .6);
          var alvo = H - c.prof + Math.sin(t * 1.1 + c.ph) * 3, y0 = c.y;
          c.y = dt ? c.y + (alvo - c.y) * Math.min(1, dt * 2) : alvo;
          c.vy = dt ? (c.y - y0) / dt : 0;
          ang = Math.max(-22, Math.min(22, Math.atan2(c.vy, Math.max(20, Math.abs(vx))) * 57.3));
          if (dt) { c.proxPulo -= dt; c.proxBolha -= dt; }
          if (c.proxBolha <= 0) { c.proxBolha = 3 + Math.random() * 5; for (var b = 0; b < 2 + (Math.random() * 2 | 0); b++) bolhaAgua(c.x + c.lado * 31, c.y - 2 + b * 4, 1.2 + Math.random() * 1.8); }
          if (c.proxPulo <= 0 && c.x > 90 && c.x < W - 90 && Math.abs(c.lado) > .9 && Math.abs(c.y - alvo) < 8) {
            c.y = nivel(c.x, H); c.pulo = { vy: -Math.sqrt(2 * 900 * (110 + Math.random() * H * .22)) }; respingo(c.x, c.y); marola(c.x, -9, 2);
          }
        }
        c.x += vx * dt;
        if ((c.x < -70 && c.dir < 0) || (c.x > W + 70 && c.dir > 0)) c.dir = -c.dir; // dá a volta fora da tela
        var sx = Math.abs(c.lado) < .12 ? (c.lado < 0 ? -.12 : .12) : c.lado;  // de frente fica fininho
        // onda pelo corpo: a cabeça guina de leve para um lado, o pedúnculo para o outro e o rabo atrasado, mais forte
        var guina = -Math.sin(c.fase) * (2 + 2 * forca);
        c.e.style.transform = 'translate3d(' + (c.x - 35).toFixed(1) + 'px,' + (c.y - 20).toFixed(1) + 'px,0) scaleX(' + sx.toFixed(2) + ') rotate(' + (ang + guina).toFixed(1) + 'deg)';
        // partes articuladas: 30 vezes por segundo e só com o peixe na tela (cada mudança repinta o SVG)
        if (dt && (c.x < -40 || c.x > W + 40 || t - (c.ultParte || 0) < 1 / 31)) return;
        c.ultParte = t;
        c.tras.style.transform = 'rotate(' + (rabo * .45).toFixed(1) + 'deg)';
        c.cauda.style.transform = 'rotate(' + (Math.sin(c.fase - .9) * (14 + 16 * forca)).toFixed(1) + 'deg)';
        // peitoral rema (rápida no deslize, colada no corpo na arrancada); dorsal e anal ondulam atrasadas
        var rema = Math.sin(t * 5.5 + c.ph) * (1 - forca * .7);
        c.peit.style.transform = 'rotate(' + (-8 + rema * 22).toFixed(1) + 'deg) scaleY(' + (.85 + .15 * Math.abs(rema)).toFixed(2) + ')';
        c.dors.style.transform = 'skewX(' + (Math.sin(c.fase - 1.6) * 8).toFixed(1) + 'deg)';
        c.anal.style.transform = 'skewX(' + (Math.sin(c.fase - 1.9) * -8).toFixed(1) + 'deg)';
      });
      // grama: balanço contínuo + rajada quando o mouse passa rápido perto do chão
      if (dt && my > H - 220 && pmx > -9000) rajada += Math.max(-1, Math.min(1, (mx - pmx) / 40)) * 3;
      pmx = mx; rajada = Math.max(-10, Math.min(10, rajada)) * Math.pow(0.25, dt);
      gramas.forEach(function (g) { g.e.style.transform = 'skewX(' + (Math.sin(t * g.w + g.ph) * g.a + Math.sin(t * g.w * 2.3) * g.a * .3 - rajada * (g.w)).toFixed(2) + 'deg)'; });
      // peixes e borboletas
      if (dt) { proxBicho -= dt; if (proxBicho <= 0) { if (bichos.length < 2 && !semBorb) novoBicho(W, H); proxBicho = 10 + Math.random() * 14; } }
      if (semBorb && bichos.length) { bichos.forEach(function (b) { b.e.remove(); }); bichos.length = 0; }
      for (var k = bichos.length - 1; k >= 0; k--) {
        var c = bichos[k], ex = c.x - mx, ey = c.y - my, dd = Math.sqrt(ex * ex + ey * ey) || 1, abre, freq, alvoRot;
        // ciclo bater/planar (no ar)
        if (dt) { c.troca -= dt; if (c.troca <= 0) { c.bate = !c.bate; c.troca = c.bate ? .9 + Math.random() * 1.4 : .35 + Math.random() * .5; } }
        if (c.st === 'indo' || c.st === 'pousada') {
          var P = pontoPouso(c);
          if (!P || P.y < 50 || P.y > H - 100 || dd < 120) { c.st = 'saindo'; c.dir = ex >= 0 ? 1 : -1; c.vy = -90; c.fx = c.dir * 60; }
          else if (c.st === 'indo') { // voa até o ponto; perto, bate devagar e plana até encostar
            var px = P.x - c.x, py = P.y - c.y, pd = Math.sqrt(px * px + py * py) || 1, vv = Math.min(110, 25 + pd * 1.1) * dt;
            if (pd < 3) { c.st = 'pousada'; c.fim = t + 4 + Math.random() * 5; c.x = P.x; c.y = P.y; }
            else {
              var ond = Math.sin(t * 4 + c.ph) * Math.min(1, pd / 70) * 22 * dt;
              c.x += px / pd * Math.min(vv, pd) - py / pd * ond; c.y += py / pd * Math.min(vv, pd) + px / pd * ond;
            }
            freq = pd > 60 ? 4 : 2.6; c.fase += dt * 6.283 * freq;
            abre = pd > 25 ? .2 + .8 * (.5 + .5 * Math.cos(c.fase)) : .9;   // chegando: asas abertas, planando
            alvoRot = (px >= 0 ? 1 : -1) * 12 * Math.min(1, pd / 80);
          } else { // pousada: acompanha o card; asas fechadas para cima, abrindo devagar de vez em quando
            c.x = P.x; c.y = P.y;
            if (t > c.fim) { c.st = 'saindo'; c.dir = Math.random() < .5 ? 1 : -1; c.vy = -80; c.fx = c.dir * 30; }
            abre = .18 + .82 * Math.pow(Math.max(0, Math.sin(t * .9 + c.ph)), 3);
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
          freq = bate ? 4 + (c.st === 'saindo' || dd < 170 ? 1.5 : 0) : 0;
          if (bate) c.fase += dt * 6.283 * freq;
          // asa descendo (cos crescendo para o fechado) dá sustentação: a borboleta sobe a cada batida e cai planando
          var desce = Math.sin(c.fase);
          abre = bate ? .15 + .85 * (.5 + .5 * Math.cos(c.fase)) : .95;
          var deriva = Math.sin(t * .7 + c.ph) * 18 + Math.sin(t * 1.9 + c.ph * 2) * 10;   // passeio sem rumo fixo
          c.vy += ((bate ? -18 + desce * 60 : 42) + deriva + (H * .32 - c.y) * .06 - c.vy) * Math.min(1, dt * 3);
          var vx = c.dir * c.v * (bate ? 1 : .75) + c.fx;
          c.x += vx * dt; c.y += c.vy * dt;
          c.y = Math.max(20, Math.min(H - 40, c.y));
          alvoRot = (vx >= 0 ? 1 : -1) * 14 + Math.max(-14, Math.min(14, c.vy * .18)) * (vx >= 0 ? 1 : -1);
          if (c.x < -160 || c.x > W + 160) { c.e.remove(); bichos.splice(k, 1); continue; }
        }
        c.rot += (alvoRot - c.rot) * Math.min(1, dt * 6);
        var pousada = c.st === 'pousada', bob = pousada ? 0 : -Math.sin(c.fase) * 3;
        c.e.style.transform = 'translate3d(' + (c.x - 28).toFixed(1) + 'px,' + (c.y - 23 + bob).toFixed(1) + 'px,0) rotate(' + c.rot.toFixed(1) + 'deg)';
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

    // respingo: anel achatado na linha d'água + gotinhas pulando
    function respingo(x, y) {
      if (!raf) return;
      var o = el('aero-respingo'); o.style.setProperty('--x', x + 'px'); o.style.setProperty('--y', y + 'px');
      o.addEventListener('animationend', function () { o.remove(); });
      for (var i = 0; i < 4; i++) {
        var g = el('aero-gotinha'); g.style.setProperty('--x', x + 'px'); g.style.setProperty('--y', y + 'px');
        g.style.setProperty('--dx', ((i - 1.5) * 16 + (Math.random() - .5) * 8).toFixed(0) + 'px'); g.style.setProperty('--dy', (22 + Math.random() * 26).toFixed(0) + 'px');
        g.addEventListener('animationend', function () { this.remove(); });
      }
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
      if (e.clientY > innerHeight - CV) marola(e.clientX, 24, 3); // clique na água: onda que se espalha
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
