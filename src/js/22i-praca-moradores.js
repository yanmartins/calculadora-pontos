  // ===== TEMA PRAÇA 3D: moradores. Dados (guardados em calc-praca), corpo, rosto, cabelo, animação e comportamento.
  // Desenho próprio: cabeça grande e macia, bochechas coradas, braços e sapatos roliços. Nada copiado de jogos.
  var PRACA_OPC = {
    pele: ['#ffe0c7', '#f8c9a2', '#e3a877', '#c18354', '#94603a', '#65402a'],
    corCabelo: ['#2b2320', '#5b3a26', '#94602f', '#d9a441', '#c4532d', '#9aa3aa', '#f2f0ea', '#4f79c9', '#d86a9c'],
    roupa: ['#27a5dc', '#ef6351', '#f7b733', '#63b84a', '#9a6fd6', '#ef82b0', '#2fb9a5', '#f5f7f8', '#46525c'],
    calca: ['#3f5a7d', '#46525c', '#8a6a4c', '#d9d3c4', '#7d4f73', '#4f7f5b'],
    cabelo: ['curto', 'topete', 'chanel', 'longo', 'coque', 'rabo', 'cacheado', 'moicano', 'bone', 'careca'],
    rosto: ['redondo', 'oval', 'quadrado'], olhos: ['redondos', 'ovais', 'cilios', 'alegres', 'calmos', 'pequenos'],
    sobr: ['finas', 'grossas', 'erguidas', 'bravas', 'nenhuma'], boca: ['sorriso', 'sorrisao', 'dentinho', 'lado', 'reta', 'bico'],
    extra: ['nada', 'sardas', 'barba', 'bigode', 'pinta'], oculos: ['nenhum', 'redondo', 'quadrado', 'escuro'],
    altura: [0, 1, 2, 3, 4], largura: [0, 1, 2, 3, 4]
  };
  var PRACA_MAX = 12;
  // itens de presente (22k). g: quem tem um desses interesses adora; p: gosta; os outros ficam curiosos. Ninguém desgosta
  var PRACA_GOSTOS = { musica: 'Música', esporte: 'Esporte', natureza: 'Natureza', doces: 'Doces', arte: 'Arte' };
  var PRACA_ITENS = {
    bola: { nome: 'Bola', um: 'uma bola', o: 'a bola', g: ['esporte'], p: ['natureza'], cel: 8 },
    pipa: { nome: 'Pipa', um: 'uma pipa', o: 'a pipa', g: ['natureza', 'arte'], p: ['esporte'], cel: 9 },
    violao: { nome: 'Violão', um: 'um violão', o: 'o violão', g: ['musica'], p: ['arte'], cel: 10 },
    sorvete: { nome: 'Sorvete', um: 'um sorvete', o: 'o sorvete', g: ['doces'], p: ['natureza', 'musica'], cel: 11 }
  };
  function pracaNivel(d, item) { var i = PRACA_ITENS[item], tem = function (l) { return d.gostos.some(function (g) { return l.indexOf(g) >= 0; }); }; return tem(i.g) ? 2 : tem(i.p) ? 1 : 0; }
  // interesses de quem ainda não tem: saem do id, para não mudarem a cada abertura
  function pracaGostos(id) { var k = Object.keys(PRACA_GOSTOS), h = 0; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 100003; }); var a = h % 5; return [k[a], k[(a + 1 + Math.floor(h / 5) % 4) % 5]]; }
  function pracaExtras(l, o) {
    var g = Array.isArray(o.gostos) ? o.gostos.filter(function (x, i, v) { return Object.prototype.hasOwnProperty.call(PRACA_GOSTOS, x) && v.indexOf(x) === i; }).slice(0, 2) : []; l.gostos = g.length === 2 ? g : pracaGostos(l.id);
    l.itens = Array.isArray(o.itens) ? o.itens.filter(function (x, i, v) { return Object.prototype.hasOwnProperty.call(PRACA_ITENS, x) && v.indexOf(x) === i; }) : []; return l;
  }
  function pracaSorteia(nome) {
    var o = { id: 'm' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), nome: nome || ['Lia', 'Caju', 'Téo', 'Nina', 'Beto', 'Dora', 'Zeca', 'Mel', 'Iara', 'Gil', 'Rosa', 'Tito', 'Luma', 'Ravi', 'Bia'][Math.floor(Math.random() * 15)] };
    Object.keys(PRACA_OPC).forEach(function (k) { var l = PRACA_OPC[k]; o[k] = l[Math.floor(Math.random() * l.length)]; });
    if (Math.random() < .55) o.extra = 'nada'; if (Math.random() < .6) o.oculos = 'nenhum'; if (o.sobr === 'bravas') o.sobr = 'finas';
    return pracaExtras(o, {});
  }
  // dado guardado (ou importado) pode vir incompleto ou estranho: só entram valores conhecidos
  function pracaLimpa(o, i) {
    var l = { id: typeof o.id === 'string' && /^[\w-]{1,40}$/.test(o.id) ? o.id : 'p' + i, nome: String(o.nome || 'Sem nome').slice(0, 14) };
    Object.keys(PRACA_OPC).forEach(function (k) { l[k] = PRACA_OPC[k].indexOf(o[k]) >= 0 ? o[k] : PRACA_OPC[k][k === 'altura' || k === 'largura' ? 2 : 0]; });
    if (o.eu) l.eu = true; return pracaExtras(l, o);
  }
  var PRACA_INICIAL = [
    { nome: 'Você', eu: true, pele: 1, corCabelo: 1, roupa: 0, calca: 0, cabelo: 0, rosto: 0, olhos: 1, sobr: 0, boca: 0, extra: 0, oculos: 0, altura: 2, largura: 2 },
    { nome: 'Nina', pele: 3, corCabelo: 0, roupa: 2, calca: 0, cabelo: 6, rosto: 0, olhos: 2, sobr: 0, boca: 1, extra: 0, oculos: 0, altura: 1, largura: 2 },
    { nome: 'Caju', pele: 1, corCabelo: 4, roupa: 3, calca: 2, cabelo: 1, rosto: 2, olhos: 0, sobr: 1, boca: 2, extra: 1, oculos: 0, altura: 0, largura: 3 },
    { nome: 'Dora', pele: 0, corCabelo: 5, roupa: 4, calca: 1, cabelo: 4, rosto: 0, olhos: 3, sobr: 0, boca: 0, extra: 0, oculos: 1, altura: 1, largura: 3 },
    { nome: 'Téo', pele: 5, corCabelo: 0, roupa: 7, calca: 1, cabelo: 8, rosto: 1, olhos: 1, sobr: 1, boca: 3, extra: 0, oculos: 0, altura: 4, largura: 1 },
    { nome: 'Mel', pele: 0, corCabelo: 3, roupa: 5, calca: 0, cabelo: 5, rosto: 1, olhos: 2, sobr: 2, boca: 1, extra: 0, oculos: 0, altura: 2, largura: 1 },
    { nome: 'Zeca', pele: 2, corCabelo: 1, roupa: 1, calca: 3, cabelo: 9, rosto: 2, olhos: 4, sobr: 1, boca: 0, extra: 2, oculos: 2, altura: 3, largura: 4 },
    { nome: 'Iara', pele: 2, corCabelo: 0, roupa: 6, calca: 4, cabelo: 3, rosto: 1, olhos: 0, sobr: 0, boca: 0, extra: 4, oculos: 0, altura: 3, largura: 1 }
  ];
  function pracaCarrega() {
    var v = null; try { v = JSON.parse(localStorage.getItem('calc-praca')); } catch (e) {}
    if (Array.isArray(v)) return v.filter(function (o) { return o && typeof o === 'object'; }).slice(0, PRACA_MAX).map(pracaLimpa);
    return PRACA_INICIAL.map(function (o, i) { var l = { id: 'p' + i, nome: o.nome }; if (o.eu) l.eu = true; Object.keys(PRACA_OPC).forEach(function (k) { l[k] = PRACA_OPC[k][o[k]]; }); return pracaExtras(l, {}); });
  }

  // ---- rosto: 4 expressões num canvas (normal, piscando, feliz, falando)
  function pracaRosto(d) {
    var c = document.createElement('canvas'), L = 256, x; c.width = L * 2; c.height = L * 3; x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
    var ESC = '#33262a', cab = d.cabelo === 'careca' || d.cabelo === 'bone' ? d.corCabelo : d.corCabelo, claro = PracaMat.hex(cab).reduce(function (a, b) { return a + b; }) > 2.3; if (claro) cab = '#b9b2a6';
    var neg = PRACA_OPC.pele.indexOf(d.pele) >= 4, labio = neg ? '#3d1f1c' : '#8c3f3c';
    function linha(w, cor, fn) { x.lineWidth = w; x.strokeStyle = cor; x.beginPath(); fn(); x.stroke(); }
    function el(cx, cy, rx, ry, cor) { x.fillStyle = cor; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); }
    [0, 1, 2, 3, 4, 5].forEach(function (e) {   // aberto, piscando, feliz, falando, com sono, bocejando
      x.save(); x.translate(e % 2 * L, (e >> 1) * L); x.beginPath(); x.rect(0, 0, L, L); x.clip();
      var g; [-1, 1].forEach(function (s) { g = x.createRadialGradient(128 + s * 62, 158, 2, 128 + s * 62, 158, 23); g.addColorStop(0, neg ? 'rgba(200,80,60,.42)' : 'rgba(255,110,105,.5)'); g.addColorStop(1, 'rgba(255,110,105,0)'); x.fillStyle = g; x.fillRect(0, 100, L, 120); });
      if (d.extra === 'barba') { x.fillStyle = cab; x.globalAlpha = .93; x.beginPath(); x.moveTo(36, 140); x.quadraticCurveTo(62, 176, 92, 170); x.quadraticCurveTo(128, 156, 164, 170); x.quadraticCurveTo(194, 176, 220, 140); x.quadraticCurveTo(222, 250, 128, 254); x.quadraticCurveTo(34, 250, 36, 140); x.fill(); x.globalAlpha = 1; }
      if (d.extra === 'bigode') { x.fillStyle = cab; x.beginPath(); x.moveTo(128, 164); x.quadraticCurveTo(104, 156, 84, 180); x.quadraticCurveTo(108, 184, 128, 174); x.quadraticCurveTo(148, 184, 172, 180); x.quadraticCurveTo(152, 156, 128, 164); x.fill(); }
      if (d.extra === 'sardas') [-1, 1].forEach(function (s) { [[50, 144], [62, 150], [73, 143], [57, 158], [69, 159]].forEach(function (p) { el(128 + s * p[0], p[1], 2.4, 2.2, 'rgba(150,75,45,.6)'); }); });
      if (d.extra === 'pinta') el(168, 178, 3.6, 3.4, 'rgba(70,35,30,.9)');
      [-1, 1].forEach(function (s) {
        var ox = 128 + s * 37, oy = 122;
        if (e === 1 || e === 2 || e === 5 || d.olhos === 'alegres' && e < 3) {
          var cima = e === 2 || d.olhos === 'alegres' && e === 0;
          linha(7, ESC, function () { if (cima) { x.moveTo(ox - 14, oy + 6); x.quadraticCurveTo(ox, oy - 14, ox + 14, oy + 6); } else { x.moveTo(ox - 13, oy + 3); x.quadraticCurveTo(ox, oy + 10, ox + 13, oy + 3); } });
        } else {
          var t = { redondos: [12, 13], ovais: [10, 17], cilios: [11.5, 16], alegres: [11, 14], calmos: [13, 13], pequenos: [7, 8] }[d.olhos];
          el(ox, oy, t[0], t[1], ESC); el(ox - t[0] * .3, oy - t[1] * .38, t[0] * .34, t[1] * .3, '#fff'); el(ox + t[0] * .3, oy + t[1] * .42, t[0] * .17, t[1] * .15, 'rgba(255,255,255,.75)');
          if (d.olhos === 'cilios') linha(4.5, ESC, function () { x.moveTo(ox + s * 9, oy - 11); x.lineTo(ox + s * 19, oy - 19); x.moveTo(ox + s * 12, oy - 4); x.lineTo(ox + s * 22, oy - 8); });
          if (e === 4) { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fillRect(ox - 24, oy - 26, 48, 28); x.restore(); linha(6, ESC, function () { x.moveTo(ox - 16, oy + 1); x.quadraticCurveTo(ox, oy + 3, ox + 16, oy + 1); }); }
          else if (d.olhos === 'calmos') { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fillRect(ox - 20, oy - 24, 40, 19); x.restore(); linha(5.5, ESC, function () { x.moveTo(ox - 16, oy - 5); x.lineTo(ox + 16, oy - 5); }); }
        }
        if (d.sobr !== 'nenhuma') linha(d.sobr === 'grossas' ? 10 : 5.5, cab, function () { var b = oy - 31 - (e === 2 ? 5 : 0) - (d.sobr === 'erguidas' ? 6 : 0), k = d.sobr === 'bravas' ? 7 : -2; x.moveTo(ox - s * 15, b + k); x.quadraticCurveTo(ox, b - (d.sobr === 'erguidas' ? 13 : 6), ox + s * 16, b + 1); });
      });
      var my = 188;
      if (e === 5) { el(128, my + 5, 17, 22, '#7a2b30'); el(128, my + 17, 11, 8, '#f08a86'); }
      else if (e === 4) linha(6, labio, function () { x.moveTo(114, my + 2); x.quadraticCurveTo(128, my - 4, 142, my + 2); });
      else if (e === 3) { el(128, my + 2, 12, 13, '#7a2b30'); el(128, my + 9, 7.5, 5, '#f08a86'); }
      else if (e === 2 || d.boca === 'sorrisao') { x.fillStyle = '#7a2b30'; x.beginPath(); x.moveTo(100, my - 8); x.quadraticCurveTo(128, my - 1, 156, my - 8); x.quadraticCurveTo(152, my + 22, 128, my + 23); x.quadraticCurveTo(104, my + 22, 100, my - 8); x.fill(); x.save(); x.clip(); x.fillStyle = '#fff'; x.fillRect(95, my - 12, 66, 13); el(128, my + 21, 15, 9, '#f08a86'); x.restore(); }
      else linha(6, labio, function () {
        if (d.boca === 'sorriso' || d.boca === 'dentinho') { x.moveTo(106, my - 4); x.quadraticCurveTo(128, my + 15, 150, my - 4); }
        else if (d.boca === 'lado') { x.moveTo(114, my + 3); x.quadraticCurveTo(136, my + 10, 152, my - 7); }
        else if (d.boca === 'reta') { x.moveTo(112, my); x.lineTo(144, my); }
        else { x.ellipse(128, my, 7, 6, 0, 0, 7); }
      });
      if (d.boca === 'dentinho' && e < 2) { x.fillStyle = '#fff'; x.strokeStyle = labio; x.lineWidth = 2.5; x.beginPath(); x.roundRect(120, my + 4, 16, 12, 3); x.fill(); x.stroke(); }
      x.restore();
    });
    return c;
  }
  // ---- desenhos dos itens e do presente, centrados em (0, 0), raio ~26
  var PRACA_DES = {
    bola: function (x) { x.fillStyle = '#fff'; x.strokeStyle = '#4a5a66'; x.lineWidth = 3.5; x.beginPath(); x.arc(0, 0, 24, 0, 7); x.fill(); x.stroke(); x.save(); x.clip(); x.fillStyle = '#27a5dc'; [[0, 0, 9], [0, -25, 9], [24, -8, 9], [15, 21, 9], [-15, 21, 9], [-24, -8, 9]].forEach(function (p) { x.beginPath(); for (var i = 0; i < 5; i++) { var a = i * 1.2566 - 1.5708; x.lineTo(p[0] + Math.cos(a) * p[2], p[1] + Math.sin(a) * p[2]); } x.fill(); }); x.restore(); },
    pipa: function (x) { x.save(); x.rotate(.35); [['#ef6351', 0, -26, 18, -4], ['#f7b733', 18, -4, 0, 20], ['#27a5dc', 0, 20, -18, -4], ['#63b84a', -18, -4, 0, -26]].forEach(function (c) { x.fillStyle = c[0]; x.beginPath(); x.moveTo(0, -4); x.lineTo(c[1], c[2]); x.lineTo(c[3], c[4]); x.fill(); }); x.strokeStyle = '#7b8a95'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, 20); x.quadraticCurveTo(10, 26, 2, 32); x.stroke(); x.restore(); },
    violao: function (x) { x.save(); x.rotate(.7); x.fillStyle = '#7a4a28'; x.fillRect(-3, -32, 6, 30); x.fillRect(-5, -36, 10, 9); x.fillStyle = '#d98b3f'; x.beginPath(); x.arc(0, 2, 11, 0, 7); x.arc(0, 17, 15, 0, 7); x.fill(); x.fillStyle = '#5a3218'; x.beginPath(); x.arc(0, 8, 5, 0, 7); x.fill(); x.fillRect(-7, 21, 14, 3); x.restore(); },
    sorvete: function (x) { x.fillStyle = '#e0a458'; x.beginPath(); x.moveTo(-13, 0); x.lineTo(13, 0); x.lineTo(0, 32); x.fill(); x.fillStyle = '#ff9dbb'; x.beginPath(); x.arc(0, -8, 16, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(-6, -14, 4, 0, 7); x.fill(); x.fillStyle = '#e0405e'; x.beginPath(); x.arc(2, -26, 5, 0, 7); x.fill(); },
    presente: function (x) { x.fillStyle = '#fff'; x.strokeStyle = '#8fa3b0'; x.lineWidth = 2.5; x.beginPath(); x.roundRect(-22, -8, 44, 32, 4); x.fill(); x.stroke(); x.beginPath(); x.roundRect(-26, -16, 52, 12, 4); x.fill(); x.stroke(); x.fillStyle = '#27a5dc'; x.fillRect(-5, -16, 10, 40); x.strokeStyle = '#27a5dc'; x.lineWidth = 5; x.beginPath(); x.ellipse(-10, -23, 9, 6, .5, 0, 7); x.stroke(); x.beginPath(); x.ellipse(10, -23, 9, 6, -.5, 0, 7); x.stroke(); }
  };
  function pracaIcone(k) { var g = pracaIcone.g || (pracaIcone.g = {}); if (!g[k]) { var c = document.createElement('canvas'); c.width = c.height = 144; var x = c.getContext('2d'); x.scale(2, 2); x.translate(36, 36); x.lineCap = x.lineJoin = 'round'; PRACA_DES[k](x); g[k] = c.toDataURL(); } return g[k]; }
  // ---- ícones dos balões: 8 de conversa e os itens e, no fim, sanduíche, sono, bolo e prato vazio, em 4x4
  var PRACA_ICO = 8;
  function pracaBaloes() {
    var c = document.createElement('canvas'), L = 128, x; c.width = L * 4; c.height = L * 4; x = c.getContext('2d'); x.lineCap = x.lineJoin = 'round';
    var des = [
      function () { x.fillStyle = '#f0607c'; x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-44, -6, -20, -36, 0, -14); x.bezierCurveTo(20, -36, 44, -6, 0, 22); x.fill(); },
      function () { x.strokeStyle = x.fillStyle = '#8a62d0'; x.lineWidth = 5; x.beginPath(); x.moveTo(-11, 14); x.lineTo(-11, -18); x.lineTo(17, -24); x.lineTo(17, 8); x.stroke(); x.beginPath(); x.ellipse(-18, 15, 9, 7, -.3, 0, 7); x.ellipse(10, 9, 9, 7, -.3, 0, 7); x.fill(); },
      function () { x.strokeStyle = '#f5a623'; x.lineWidth = 5; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; x.beginPath(); x.moveTo(Math.cos(a) * 19, Math.sin(a) * 19); x.lineTo(Math.cos(a) * 26, Math.sin(a) * 26); x.stroke(); } x.fillStyle = '#ffc93c'; x.beginPath(); x.arc(0, 0, 13, 0, 7); x.fill(); },
      function () { x.fillStyle = '#a9673a'; x.strokeStyle = '#a9673a'; x.lineWidth = 5; x.beginPath(); x.roundRect(-20, -8, 31, 26, [2, 2, 10, 10]); x.fill(); x.beginPath(); x.arc(13, 3, 8, -1.4, 1.4); x.stroke(); x.lineWidth = 4; x.strokeStyle = '#c9b5a4'; [-12, -1].forEach(function (k) { x.beginPath(); x.moveTo(k, -14); x.quadraticCurveTo(k + 6, -19, k, -25); x.stroke(); }); },
      function () { x.fillStyle = '#ffc93c'; x.beginPath(); for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 11 : 26; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); },
      function () { x.fillStyle = '#7b8a95'; [-17, 0, 17].forEach(function (k) { x.beginPath(); x.arc(k, 0, 6, 0, 7); x.fill(); }); },
      function () { x.strokeStyle = '#27a5dc'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.stroke(); x.beginPath(); x.moveTo(0, -12); x.lineTo(0, 0); x.lineTo(9, 6); x.stroke(); },
      function () { x.fillStyle = '#63b84a'; x.beginPath(); x.moveTo(-20, 18); x.bezierCurveTo(-26, -22, 2, -26, 24, -24); x.bezierCurveTo(24, 4, 10, 24, -20, 18); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(-20, 20); x.lineTo(10, -10); x.stroke(); }
    ];
    Object.keys(PRACA_ITENS).forEach(function (k) { des[PRACA_ITENS[k].cel] = function () { x.scale(.92, .92); PRACA_DES[k](x); }; });
    des[12] = function () { x.fillStyle = '#e8b76a'; x.beginPath(); x.roundRect(-26, -20, 52, 15, [13, 13, 3, 3]); x.fill(); x.fillStyle = '#63b84a'; x.beginPath(); x.roundRect(-28, -6, 56, 7, 3); x.fill(); x.fillStyle = '#ef6351'; x.fillRect(-24, 1, 48, 6); x.fillStyle = '#ffd34d'; x.fillRect(-25, 6, 50, 4); x.fillStyle = '#e8b76a'; x.beginPath(); x.roundRect(-26, 10, 52, 11, [3, 3, 8, 8]); x.fill(); };
    des[13] = function () { x.strokeStyle = '#5b7fd0'; [[-18, 8, 9, 6], [2, -2, 7, 5], [18, -14, 5, 4]].reverse().forEach(function (z) { x.lineWidth = z[3]; x.beginPath(); x.moveTo(z[0] - z[2], z[1] - z[2]); x.lineTo(z[0] + z[2], z[1] - z[2]); x.lineTo(z[0] - z[2], z[1] + z[2]); x.lineTo(z[0] + z[2], z[1] + z[2]); x.stroke(); }); };
    des[14] = function () { x.fillStyle = '#f7a8c4'; x.beginPath(); x.roundRect(-25, -4, 50, 25, 5); x.fill(); x.fillStyle = '#fff3dc'; x.beginPath(); x.roundRect(-25, -8, 50, 11, 5); x.fill(); [-16, 0, 16].forEach(function (k) { x.beginPath(); x.arc(k, 3, 6, 0, 7); x.fill(); }); x.fillStyle = '#27a5dc'; x.fillRect(-2.5, -20, 5, 13); x.fillStyle = '#ffb02e'; x.beginPath(); x.ellipse(0, -25, 4, 6, 0, 0, 7); x.fill(); };
    des[15] = function () { x.strokeStyle = '#8fa3b0'; x.lineWidth = 3; x.fillStyle = '#f1f5f7'; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(0, 0, 9, 0, 7); x.stroke(); x.strokeStyle = '#5a6b77'; x.lineWidth = 4; x.beginPath(); x.moveTo(-28, -20); x.lineTo(-28, 22); x.moveTo(-34, -20); x.lineTo(-34, -8); x.quadraticCurveTo(-28, -2, -22, -8); x.lineTo(-22, -20); x.moveTo(28, 22); x.lineTo(28, -20); x.quadraticCurveTo(36, -8, 28, 2); x.stroke(); };   // prato vazio
    des.forEach(function (fn, i) {
      x.save(); x.translate(i % 4 * L + 64, (i >> 2) * L + 56); x.shadowColor = 'rgba(40,70,90,.35)'; x.shadowBlur = 8; x.shadowOffsetY = 3; x.fillStyle = '#fff';
      x.beginPath(); x.roundRect(-50, -46, 100, 84, 34); x.moveTo(-11, 36); x.lineTo(0, 55); x.lineTo(13, 36); x.fill(); x.shadowColor = 'transparent'; x.translate(0, -4); fn(); x.restore();
    });
    return c;
  }

  // G: motor (pracaMotor). Devolve quem cuida dos moradores
  function pracaGente(G) {
    var K = PracaMat, T = K.T, S = K.S, RX = K.RX, RY = K.RY, RZ = K.RZ, m = K.m, W = [1, 1, 1], M = {}, TX_BAL = G.textura(pracaBaloes());
    function faz(n, fn) { var A = PracaMalha(); fn(A); M[n] = G.malha(A); }
    // ---- peças do corpo (cor vem na hora de desenhar)
    faz('tronco', function (A) { A.torno([[.001, .6], [.3, .6], [.4, .68], [.425, .84], [.4, 1.06], [.33, 1.3], [.23, 1.44], [.13, 1.5], [.001, 1.51]], W, null, 24); });
    faz('quadril', function (A) { A.torno([[.001, .53], [.24, .54], [.38, .62], [.432, .74], [.436, .84], [.4, .86]], W, null, 24); });
    faz('gola', function (A) { A.aro(.17, .05, W, { m: m(T(0, 1.45, 0), RX(Math.PI / 2)) }, 20, 7); });
    faz('perna', function (A) { A.capsula(.17, .135, .46, W); });
    faz('sapato', function (A) { A.bola(.165, .125, .25, W, { m: T(0, -.57, .075) }, 16, 10); });
    faz('sola', function (A) { A.bola(.172, .05, .258, W, { m: T(0, -.655, .075) }, 16, 6); });
    faz('manga', function (A) { A.capsula(.14, .135, .24, W); });
    faz('braco', function (A) { A.capsula(.1, .085, .5, W); A.bola(.125, .135, .125, W, { m: T(0, -.6, 0) }, 12, 8); A.bola(.045, .075, .05, W, { m: m(T(0, -.56, .11), RX(-.4)) }, 8, 6); });
    faz('cabeca', function (A) {   // esfera um pouco quadrada, com queixo cheio
      A.poe(32, 22, function (i, j) { var a = i / 32 * Math.PI * 2, b = j / 22 * Math.PI, d = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)], q = Math.pow(Math.pow(Math.abs(d[0]), 2.35) + Math.pow(Math.abs(d[1]), 2.35) + Math.pow(Math.abs(d[2]), 2.35), -1 / 2.35), k = d[1] < 0 ? 1 + .05 * d[1] * -1 : 1; return [[d[0] * q * .6 * k, d[1] * q * .565, d[2] * q * .545]]; }, W, { volta: true });
    });
    faz('orelhas', function (A) { [-1, 1].forEach(function (s) { A.bola(.075, .125, .1, W, { m: T(s * .6, -.05, -.02) }, 10, 8); }); });
    faz('nariz', function (A) { A.bola(.06, .05, .055, W, { m: T(0, -.075, .55) }, 10, 8); });
    // cabelo: casca por cima da cabeça até a linha 'lim(az)' (ângulo a partir do topo); vol engorda; cai desce atrás
    function casca(A, lim, vol, cai) {
      A.poe(36, 14, function (i, j) {
        var az = i / 36 * Math.PI * 2, b = Math.abs(az > Math.PI ? az - Math.PI * 2 : az), t = Math.min(1, j / 12), ph = lim(b, az) * t, d = [Math.sin(az) * Math.sin(ph), Math.cos(ph), Math.cos(az) * Math.sin(ph)];
        var q = Math.pow(Math.pow(Math.abs(d[0]), 2.35) + Math.pow(Math.abs(d[1]), 2.35) + Math.pow(Math.abs(d[2]), 2.35), -1 / 2.35), k = j === 13 ? 1.03 : j === 14 ? .9 : 1.075 + vol(b, t, az), p = [d[0] * q * .6 * k, d[1] * q * .565 * k, d[2] * q * .545 * k];
        if (cai) p[1] -= cai(b, t);
        return [p];
      }, W, { volta: true });
    }
    function sv(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
    var LC = function (b, az) { return .92 + .14 * Math.sin(az * 2.5 + .6) * (1 - sv(.5, 1, b)) + sv(.75, 1.2, b) * .5 + sv(1.7, 2.4, b) * .62; }, V0 = function () { return 0; };
    faz('h_curto', function (A) { casca(A, LC, function (b, t) { return .03 * (1 - t); }); });
    faz('h_topete', function (A) { casca(A, LC, function (b, t) { return .34 * Math.exp(-Math.pow((t - .72) * 3, 2)) * (1 - sv(.3, 1.25, b)) + .04; }); });
    faz('h_chanel', function (A) { casca(A, function (b) { return 1.12 + sv(.62, .98, b) * 1.1; }, function (b, t) { return .05 + .1 * sv(.6, 1, t) * sv(.7, 1.2, b); }, function (b, t) { return .14 * sv(.7, 1.1, b) * t * t; }); });
    faz('h_longo', function (A) { casca(A, function (b, az) { return .86 + .1 * Math.sin(az + .8) + sv(.62, 1.05, b) * 1.4; }, function (b, t) { return .04 + .1 * sv(.5, 1, t) * sv(.8, 1.4, b); }, function (b, t) { return .62 * sv(1, 1.75, b) * t * t * t + .1 * sv(.7, 1, b) * t * t; }); });
    faz('h_coque', function (A) { casca(A, function (b) { return .98 + sv(.8, 1.3, b) * .5 + sv(1.8, 2.5, b) * .5; }, V0); A.bola(.27, .24, .27, W, { m: T(0, .72, -.16) }, 14, 10); });
    faz('h_rabo', function (A) { casca(A, function (b, az) { return .92 + .12 * Math.sin(az * 2 + .5) * (1 - sv(.5, 1, b)) + sv(.8, 1.3, b) * .55 + sv(1.8, 2.5, b) * .4; }, V0); });
    faz('rabo', function (A) { A.torno([[.001, .12], [.09, .08], [.13, 0], [.19, -.2], [.17, -.45], [.08, -.66], [.001, -.72]].reverse(), W, null, 12); });
    faz('h_cacheado', function (A) { casca(A, LC, V0); for (var i = 0; i < 64; i++) { var y = 1 - (i + .5) / 64 * 1.55, a = i * 2.39996, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(a) * r; if (z > .35 && y < .52 || Math.abs(Math.sin(a) * r) > .7 && y < -.2) continue; A.bola(.2, .19, .2, W, { m: T(Math.sin(a) * r * .66, y * .64 + .03, z * .6 - .02) }, 8, 6); } });
    faz('h_moicano', function (A) { for (var i = 0; i < 9; i++) { var a = -.62 + i / 8 * 2.5, k = Math.sin((i + 1) / 10 * Math.PI); A.bola(.1, .17 + .13 * k, .15, W, { m: m(RX(-a), T(0, .62, 0)) }, 10, 8); } });
    faz('h_bone', function (A) { casca(A, function (b) { return 1.02 + sv(.8, 1.2, b) * .45 + sv(1.8, 2.5, b) * .6; }, function () { return -.035; }); });
    faz('bone', function (A) {
      casca(A, function (b) { return 1.1 + .16 * sv(1, 2.4, b); }, function (b, t) { return .05 + .03 * (1 - t); });
      A.poe(18, 6, function (i, j) { var a = (i / 18 - .5) * 2.1, k = j / 6, r = .5 + k * .42 * Math.cos(a * .62); return [[Math.sin(a) * r * 1.02, .27 - k * k * .07 - Math.sin(a) * Math.sin(a) * .07, Math.cos(a) * r + .08], [0, 1, .1]]; }, W); A.bola(.06, .04, .06, W, { m: T(0, .635, 0) }, 8, 6);
    });
    faz('o_redondo', function (A) { [-1, 1].forEach(function (s) { A.aro(.145, .02, W, { m: m(T(s * .182, .03, .575), RY(s * .2)) }, 22, 6); A.caixa(.03, .035, .5, .012, W, { m: m(T(s * .47, .05, .33), RY(-s * .42)) }, 1); }); A.caixa(.1, .03, .03, .01, W, { m: T(0, .06, .6) }, 1); });
    function quadrado(A, cheio) {
      [-1, 1].forEach(function (s) { var B = m(T(s * .185, .02, .575), RY(s * .2));
        if (cheio) A.caixa(.33, .24, .035, .015, W, { m: B }, 2); else { [-.115, .115].forEach(function (y) { A.caixa(.33, .035, .035, .012, W, { m: m(B, T(0, y, 0)) }, 1); }); [-.15, .15].forEach(function (x) { A.caixa(.035, .24, .035, .012, W, { m: m(B, T(x, 0, 0)) }, 1); }); }
        A.caixa(.03, .035, .5, .012, W, { m: m(T(s * .48, .07, .33), RY(-s * .42)) }, 1); }); A.caixa(.08, .035, .03, .01, W, { m: T(0, .07, .6) }, 1);
    }
    faz('o_quadrado', function (A) { quadrado(A, false); }); faz('o_escuro', function (A) { quadrado(A, true); });

    // ---- itens (com cores próprias) e presente
    faz('i_bola', function (A) { A.bola(.3, .3, .3, W, null, 20, 14); for (var i = 0; i < 12; i++) { var y = i < 1 ? 1 : i < 6 ? .447 : i < 11 ? -.447 : -1, a = i * 1.2566 + (i > 5 ? .628 : 0), q = Math.sqrt(1 - y * y), d = [Math.sin(a) * q, y, Math.cos(a) * q]; A.bola(.1, .1, .1, [.15, .62, .85], { m: T(d[0] * .215, d[1] * .215, d[2] * .215) }, 10, 8); } });
    faz('i_pipa', function (A) {
      var P = [[0, .95], [.68, .2], [0, -.95], [-.68, .2]], C = ['#ef6351', '#f7b733', '#27a5dc', '#63b84a'];
      P.forEach(function (p, i) { var q = P[(i + 1) % 4]; A.poe(1, 1, function (u, v) { var a = v ? (u ? q : p) : [0, .2]; return [[a[0], a[1], v ? 0 : .12], [0, 0, 1]]; }, K.hex(C[i])); });
      for (var i = 0; i < 5; i++) A.bola(.14 - i * .012, .06, .03, K.hex(C[i % 4]), { m: m(T(Math.sin(i * 1.3) * .16, -1.2 - i * .3, 0), RZ(Math.sin(i * 2) * .6)) }, 8, 5);
    });
    faz('fio', function (A) { A.torno([[.018, 0], [.018, 1]], [.96, .97, .98], null, 5); });
    faz('i_violao', function (A) {
      var MD = K.hex('#d98b3f'), ES = K.hex('#6b3f22'); A.bola(.29, .29, .1, MD, { m: T(-.14, 0, 0) }, 18, 10); A.bola(.215, .215, .1, MD, { m: T(.14, 0, 0) }, 18, 10); A.bola(.085, .085, .03, ES, { m: T(.06, 0, .085) }, 12, 6); A.caixa(.04, .2, .04, .01, ES, { m: T(-.2, 0, .09) }, 1);
      A.caixa(.62, .075, .05, .02, ES, { m: T(.56, 0, .06) }, 1); A.caixa(.17, .13, .05, .02, MD, { m: T(.93, 0, .05) }, 1);
    });
    faz('i_sorvete', function (A) { A.torno([[.001, 0], [.1, .24], [.115, .26], [.001, .27]], K.hex('#e0a458'), null, 14); A.bola(.135, .13, .135, K.hex('#ff9dbb'), { m: T(0, .34, 0) }, 12, 9); A.bola(.1, .095, .1, K.hex('#fff3dc'), { m: T(0, .47, 0) }, 12, 8); A.bola(.035, .035, .035, K.hex('#e0405e'), { m: T(0, .58, 0) }, 8, 6); });
    faz('caixa', function (A) { A.caixa(.84, .62, .84, .06, W, { m: T(0, .31, 0) }); A.caixa(.94, .2, .94, .06, W, { m: T(0, .68, 0) }); });
    faz('laco', function (A) { A.caixa(.17, .8, .97, .02, W, { m: T(0, .4, 0) }, 1); A.caixa(.97, .8, .17, .02, W, { m: T(0, .4, 0) }, 1); [-1, 1].forEach(function (s) { A.aro(.15, .055, W, { m: m(T(s * .17, .92, 0), RZ(s * .5), S(1.25, .8, 1)) }, 18, 7); }); A.bola(.09, .08, .09, W, { m: T(0, .82, 0) }, 10, 7); });

    faz('i_lanche', function (A) { var P = K.hex('#e8b76a'); A.bola(.2, .1, .15, P, { m: T(0, .07, 0) }, 14, 8); A.caixa(.38, .035, .29, .015, K.hex('#63b84a'), { m: T(0, .03, 0) }, 1); A.caixa(.33, .035, .25, .015, K.hex('#ef6351'), { m: T(0, 0, 0) }, 1); A.caixa(.36, .03, .27, .01, K.hex('#ffd34d'), { m: T(0, -.03, 0) }, 1); A.bola(.19, .065, .14, P, { m: T(0, -.06, 0) }, 14, 8); });
    faz('barriga', function (A) { A.bola(.34, .3, .26, W, null, 22, 14); });
    faz('prato', function (A) { A.torno([[.001, 0], [.2, 0], [.33, .06], [.34, .075], [.2, .025], [.001, .02]], [.96, .98, .99], null, 22); A.bola(.075, .075, .075, K.hex('#ef6351'), { m: T(-.1, .09, .06) }, 10, 7); A.bola(.06, .06, .06, K.hex('#8fcf5a'), { m: T(.02, .08, .13) }, 8, 6); });
    // aniversário: mesa com toalha, bolo de dois andares, chapeuzinho e bexigas
    faz('mesa', function (A) {
      var AZ = K.hex('#38b6e8'); A.torno([[.001, 0], [.42, 0], [.42, .06], [.1, .12], [.1, .8]], [.86, .88, .9], null, 18);
      // toalha ondulada; a última faixa é azul
      function pano(de, ate, cor) { A.poe(64, 3, function (i, j) { var a = i / 64 * 6.2832, q = de + (ate - de) * j / 3, o = Math.sin(a * 9), R = 1 + q * (.08 + o * .05), k = K.nr([Math.sin(a), .12, Math.cos(a)]); return [[Math.sin(a) * R, .94 - q * .44, Math.cos(a) * R], k]; }, cor, { volta: true }); }
      pano(0, .78, W); pano(.78, 1, AZ); A.torno([[1, .94], [.97, .95], [.001, .95]], W, null, 48);
    });
    faz('bolo', function (A) {
      var RO = K.hex('#f79fbe'), CR = K.hex('#fff5e2'), VM = K.hex('#e0405e'), i, a;
      A.torno([[.001, 0], [.62, 0], [.64, .03], [.001, .035]], [.93, .95, .97], null, 32);
      A.torno([[.5, .03], [.5, .36], [.47, .4], [.001, .4]], RO, null, 32); A.torno([[.32, .4], [.32, .68], [.29, .72], [.001, .72]], CR, null, 28);
      for (i = 0; i < 12; i++) { a = i * .5236; A.bola(.09, .1 + i % 3 * .025, .06, CR, { m: m(RY(a), T(0, .34, .475)) }, 8, 6); }
      for (i = 0; i < 8; i++) { a = i * .7854 + .2; A.bola(.055, .055, .055, i % 2 ? VM : K.hex('#38b6e8'), { m: T(Math.sin(a) * .41, .43, Math.cos(a) * .41) }, 8, 6); A.bola(.06, .07, .045, RO, { m: m(RY(a), T(0, .67, .295)) }, 8, 6); }
      [[0, 0], [.16, .06], [-.16, .06], [.08, -.15], [-.08, -.15]].forEach(function (p, i) { A.torno([[.024, .72], [.024, .95], [.001, .95]], K.hex(['#38b6e8', '#f7b733', '#63b84a', '#8a62d0', '#ef6351'][i]), { m: T(p[0], 0, p[1]) }, 8); });
    });
    faz('chamas', function (A) { [[0, 0], [.16, .06], [-.16, .06], [.08, -.15], [-.08, -.15]].forEach(function (p) { A.bola(.032, .062, .032, [1, .74, .2], { m: T(p[0], 1.01, p[1]) }, 8, 6); }); });
    faz('chapeu', function (A) { A.torno([[.27, 0], [.18, .2], [.09, .4], [.001, .58]], W, null, 20); });
    faz('chapeu2', function (A) { A.torno([[.232, .1], [.192, .19], [.182, .19], [.22, .1]], [.98, .78, .22], null, 20); A.torno([[.142, .3], [.102, .39], [.092, .39], [.13, .3]], [.98, .78, .22], null, 20); A.bola(.075, .075, .075, [.98, .78, .22], { m: T(0, .59, 0) }, 10, 7); });
    faz('bexiga', function (A) { A.bola(.34, .42, .34, W, null, 18, 12); A.torno([[.001, -.4], [.07, -.48]], W, null, 8); });
    faz('peso', function (A) { A.torno([[.001, .22], [.14, .2], [.2, .1], [.2, 0]], K.hex('#38b6e8'), null, 14); });

    // ---- pose: cada junta é uma mola. Rigidez e amortecimento diferentes fazem cabeça e braços chegarem depois do corpo
    var JUNTAS = { y: [170, 17], inc: [90, 13], rol: [90, 11], pe: [240, 26], pd: [240, 26], be: [110, 12], bd: [110, 12], ae: [120, 12], ad: [120, 12], cy: [55, 11], cx: [70, 9], cr: [60, 8], am: [260, 15] };
    var gente = [], foco = null, relogio = 0, celebra = 0;
    var pausa = false, comensais = [], sono = 0, bolo = null, MESA = [-1.1, 9], obMesa = null;   // o dia de quem usa o app (22l): almoço, cansaço e aniversário
    var panca = '';   // 'fome' antes do almoço, 'cheia' logo depois
    function cansado(o) { return o.d.eu ? sono : 0; }
    function barriga(o) { return o.d.eu && !sono && !pausa && o !== foco ? panca : ''; }
    function novo(d) {
      var o = { d: d, x: 0, z: 0, dir: Math.random() * 6.28, vel: 0, fase: Math.random() * 6, est: 'parado', ate: 1 + Math.random() * 3, social: 3 + Math.random() * 6, pisca: Math.random() * 4, ritmo: .8 + Math.random() * .5, olha: 0, olhaT: 0, p: {}, v: {}, entra: 1, balao: null, banco: null };
      Object.keys(JUNTAS).forEach(function (k) { o.p[k] = o.v[k] = 0; });
      for (var i = 0; i < 60; i++) { ponto(o); o.x = o.alvo[0]; o.z = o.alvo[1]; if (!gente.some(function (g) { return Math.hypot(g.x - o.x, g.z - o.z) < 2.2; })) break; }
      veste(o); return o;
    }
    function veste(o) {
      var d = o.d; o.rostoTx = G.textura(pracaRosto(d), o.rostoTx);
      o.c = { pele: K.hex(d.pele), cab: K.hex(d.corCabelo), rou: K.hex(d.roupa), cal: K.hex(d.calca) };
      o.c.cor2 = d.roupa === '#f5f7f8' ? [.16, .65, .86] : [1, 1, 1]; o.c.sap = d.calca === '#46525c' ? [.93, .94, .95] : [.3, .26, .28];
      o.esc = .84 + d.altura * .075; o.larg = .84 + d.largura * .09; o.cab = { redondo: [1, 1, 1], oval: [.93, 1.07, .97], quadrado: [1.06, .98, 1] }[d.rosto];
    }
    // lugar livre para ir; na maior parte das vezes, um que a câmera mostra
    var visivel = null;
    function livre(x, z, folga) { return !G.obst.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < b[2] + folga; }); }
    function ponto(o) {
      for (var i = 0; i < 26; i++) {
        var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 21.5, x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (!livre(x, z, .8) || foco && Math.hypot(x - PALCO[0], z - PALCO[1]) < 4.5) continue;
        if (i < 20 && visivel && !visivel(x, z) && Math.random() < .85) continue;
        o.alvo = [x, z]; return;
      }
      o.alvo = o.alvo || [0, 8];
    }
    function outro(o) { var j = o.jogo; return j ? j.a === o ? j.b : j.a : null; }
    function sai(o) {
      var x = outro(o); o.plano = o.uso = o.jogo = null; o.pronto = false;
      if (x && x.jogo) { x.plano = x.uso = x.jogo = null; x.pronto = false; muda(x, 'parado', 1 + Math.random()); }
      solta(o);
    }
    function solta(o) { if (o.banco) { o.banco.lug[o.vaga] = null; o.banco = null; } if (o.par) { var p = o.par; o.par = null; if (p.par === o) { p.par = null; muda(p, 'parado', 1 + Math.random() * 2); } } o.balao = null; }
    function muda(o, e, dura) { o.est = e; o.ate = relogio + dura; o.ini = relogio; }
    function noCampo(x, z) { return livre(x, z, .9) && Math.hypot(x, z) < 21.5 && !(foco && Math.hypot(x - PALCO[0], z - PALCO[1]) < 4.5) && (!visivel || visivel(x, z)); }
    function vaiUsar(o, dura) { o.plano = function () { muda(o, 'usa', dura); if (o.uso === 'violao') convida(o); }; muda(o, 'anda', 40); o.preso = 0; }
    // começa a usar um item; devolve falso quando ele não ocupa o morador (o sorvete vai junto no passeio)
    function usa(o, item) {
      o.proxUso = relogio + 30 + Math.random() * 40;
      if (item === 'sorvete') { o.mao = relogio + 40; return false; }
      o.mao = 0; o.uso = item;
      if (item === 'violao' && Math.random() < .5 && banco(o)) return true;
      if (item === 'bola') {   // chama alguém que esteja livre; sem ninguém, faz embaixadinhas
        var g = gente.filter(function (x) { return x !== o && x !== foco && !x.par && !x.uso && !x.plano && (x.est === 'parado' || x.est === 'anda' && !x.banco) && Math.hypot(x.x - o.x, x.z - o.z) < 14; }).sort(function (a, b) { return Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z); })[0];
        for (var i = 0; g && i < 40; i++) {
          var a = Math.random() * 6.283, x = (Math.random() - .5) * 40, z = (Math.random() - .5) * 40, dx = Math.sin(a) * 2.4, dz = Math.cos(a) * 2.4;
          if (!noCampo(x, z) || !noCampo(x + dx, z + dz) || !noCampo(x - dx, z - dz)) continue;
          solta(g); g.mao = 0; g.uso = 'bola'; o.jogo = g.jogo = { a: o, b: g, t: 0 }; o.alvo = [x + dx, z + dz]; g.alvo = [x - dx, z - dz]; vaiUsar(o, 34); vaiUsar(g, 34); return true;
        }
      }
      for (var k = 0; k < 30; k++) { ponto(o); if (noCampo(o.alvo[0], o.alvo[1])) break; }
      vaiUsar(o, 26 + Math.random() * 8); return true;
    }
    // violão tocando junta gente para dançar em volta
    function convida(o) {
      var n = 0, c = G.cam().olho, ang = Math.atan2(c[0] - o.x, c[2] - o.z);
      gente.forEach(function (g) {
        if (n >= 3 || g === o || g === foco || g.par || g.uso || g.plano || g.banco || g.est !== 'parado' && g.est !== 'anda' || Math.hypot(g.x - o.x, g.z - o.z) > 11) return;
        var a = ang + [1.25, -1.25, 2.4][n], x = o.x + Math.sin(a) * 2.5, z = o.z + Math.cos(a) * 2.5; if (!livre(x, z, .6)) return;
        n++; g.alvo = [x, z]; g.plano = function () { if (o.uso === 'violao') { g.som = o; muda(g, 'danca', 14 + Math.random() * 8); } else muda(g, 'parado', 1); }; muda(g, 'anda', 25); g.preso = 0;
      });
    }
    // senta num banco para comer ou dormir. ja: aparece sentado, sem a caminhada (app aberto no meio, ou movimento reduzido)
    function ocupa(o, b, i, ja) {
      o.banco = b; o.vaga = i; b.lug[i] = o; var s = Math.sin(b.dir), c = Math.cos(b.dir), k = i ? .65 : -.65; o.lugar = [b.x + c * k + s * .1, b.z - s * k + c * .1]; o.alvo = [o.lugar[0] + s * 1.5, o.lugar[1] + c * 1.5]; o.preso = 0;
      if (ja) { o.x = o.lugar[0]; o.z = o.lugar[1]; o.dir = b.dir; o.vel = 0; muda(o, 'senta', tempoBanco(o)); o.ini -= 1; o.sentado = true; o.sy = .62; } else muda(o, 'anda', 60);
    }
    function tempoBanco(o) { return o.uso === 'sono' || o.uso === 'lanche' && o.d.eu ? 1e9 : o.uso === 'lanche' ? 150 + Math.random() * 120 : 14 + Math.random() * 26; }
    function repousa(o, uso, ja) {
      var e = G.cam().olho, ca = Math.atan2(e[0], e[2]), am = null, vs = [];
      if (uso === 'lanche') gente.some(function (g) { if (g !== o && g.uso === 'lanche' && g.banco && !g.banco.lug[1 - g.vaga]) am = g; return !!am; });
      if (am) vs = [[am.banco, 1 - am.vaga]];
      else {   // um banco vazio à vista e, de preferência, virado para a câmera
        G.bancos.forEach(function (b) { if (!b.lug[0] && !b.lug[1]) vs.push([b, Math.random() < .5 ? 0 : 1, Math.cos(b.dir - ca) + (visivel && visivel(b.x, b.z) ? 3 : 0)]); }); vs.sort(function (a, b) { return b[2] - a[2]; });
        if (!vs.length) G.bancos.forEach(function (b) { b.lug.forEach(function (l, i) { if (!l) vs.push([b, i]); }); });
      }
      if (!vs.length) return false; o.mao = 0; o.uso = uso; ocupa(o, vs[0][0], vs[0][1], ja); return true;
    }
    // larga o que está fazendo; quem está sentado levanta direito
    function larga(o) { if (o === foco) return; if (o.sentado) { o.ate = relogio; return; } if (o.est === 'pula' || o.est === 'levanta') return; sai(o); muda(o, 'parado', .1); }
    function dever(o, ja) {   // o que o dia pede; devolve verdadeiro se ele foi fazer
      if (o === foco) return false;
      if (o.d.eu && sono >= 2) return repousa(o, 'sono', ja);
      if (pausa && comensais.indexOf(o.d.id) >= 0 && !o.comeu) return repousa(o, 'lanche', ja);
      if (bolo && (aniv(o) || relogio > (o.proxBolo || 0) && Math.random() < .5)) return vaiMesa(o, ja);
      return false;
    }
    function aniv(o) { return !!bolo && bolo.indexOf(o.d.id) >= 0; }
    // em volta da mesa: 7 lugares; os do fundo, de frente para a câmera, ficam para quem faz aniversário
    function vaiMesa(o, ja) {
      var e = G.cam().olho, ca = Math.atan2(e[0] - MESA[0], e[2] - MESA[1]) + Math.PI, oc = gente.filter(function (g) { return g !== o && g.uso === 'festa'; }).map(function (g) { return g.vagaMesa; });
      if (!aniv(o) && oc.length >= 5) return false;
      var l = [0, 1, -1, 2, -2, 3, -3].filter(function (i) { return oc.indexOf(i) < 0 && (aniv(o) || Math.abs(i) >= Math.min(2, bolo.length)); }); if (!l.length) return false;
      var i = l[0], a = ca + i * .72, x = MESA[0] + Math.sin(a) * 1.95, z = MESA[1] + Math.cos(a) * 1.95; o.mao = 0; o.uso = 'festa'; o.vagaMesa = i; o.alvo = [x, z]; var dura = aniv(o) ? 150 : 24 + Math.random() * 26;
      if (ja) { o.x = x; o.z = z; o.vel = 0; o.dir = a + Math.PI; muda(o, 'usa', dura); } else vaiUsar(o, dura); return true;
    }
    function decide(o) {
      if (dever(o)) return;
      if (Math.random() < (barriga(o) === 'cheia' ? .75 : cansado(o))) { if (Math.random() < .65 && banco(o)) return; ponto(o); muda(o, 'anda', 40); o.preso = 0; return; }
      var its = o.d.itens; if (its.length && relogio > (o.proxUso || 0) && Math.random() < .6) { var pr = its.filter(function (i) { return pracaNivel(o.d, i) === 2; }); if (!pr.length || Math.random() < .35) pr = its; if (usa(o, pr[Math.floor(Math.random() * pr.length)])) return; }
      if (Math.random() < .3 && banco(o)) return;
      ponto(o); muda(o, 'anda', 40); o.preso = 0;
    }
    function banco(o) {

        var bs = []; G.bancos.forEach(function (b) { b.lug.forEach(function (l, i) { if (!l) bs.push([b, i]); }); });
        var vb = bs.filter(function (b) { return visivel && visivel(b[0].x, b[0].z); }); if (vb.length) bs = vb;   // de preferência, um banco à vista
        if (bs.length) { var b = bs[Math.floor(Math.random() * bs.length)]; o.banco = b[0]; o.vaga = b[1]; b[0].lug[b[1]] = o; var s = Math.sin(b[0].dir), c = Math.cos(b[0].dir), k = b[1] ? .65 : -.65; o.lugar = [b[0].x + c * k + s * .1, b[0].z - s * k + c * .1]; o.alvo = [o.lugar[0] + s * 1.5, o.lugar[1] + c * 1.5]; muda(o, 'anda', 60); o.preso = 0; return true; }
      return false;
    }
    function gira(o, alvo, vel, dt) { var d = Math.atan2(Math.sin(alvo - o.dir), Math.cos(alvo - o.dir)); o.dir += Math.max(-vel * dt, Math.min(vel * dt, d * Math.min(1, dt * 9))); return Math.abs(d); }
    function mostra(o, i, dura) { o.balao = { i: i, t: relogio, fim: relogio + dura }; }

    function vive(o, dt) {
      var t = relogio, q = null, dx, dz, L;
      if (o === foco) { o.vel = 0; gira(o, o.vira || 0, 6, dt); return; }
      if (o.est === 'anda') {
        dx = o.alvo[0] - o.x; dz = o.alvo[1] - o.z; L = Math.hypot(dx, dz);
        if (L < .35) { if (o.plano) { o.entregando = null; q = o.plano; o.plano = null; o.pronto = true; q(); } else if (o.banco) { muda(o, 'senta', tempoBanco(o)); if (o.uso === 'violao') convida(o); } else muda(o, 'parado', 1.5 + Math.random() * 4.5); return; }
        var vx = dx / L, vz = dz / L, ux = vx, uz = vz;
        G.obst.forEach(function (b) { evita(b[0], b[1], b[2] + .35, 1.3, 1); }); gente.forEach(function (g) { if (g !== o && g.est !== 'senta') evita(g.x, g.z, .75, 1.1, .8); }); if (foco) evita(PALCO[0], PALCO[1], 3.2, 1, 1);
        function evita(bx, bz, r, faixa, peso) { var ax = o.x - bx, az = o.z - bz, D = Math.hypot(ax, az) || .01; if (D > r + faixa) return; ax /= D; az /= D; var w = Math.min(1, (r + faixa - D) / faixa) * peso, fr = ux * ax + uz * az; if (fr < 0) { var s = ux * az - uz * ax > 0 ? 1 : -1; vx += (az * s + ax * .8) * w * 1.5 * -fr; vz += (-ax * s + az * .8) * w * 1.5 * -fr; } if (D < r) { vx += ax * 1.6; vz += az * 1.6; } }
        var er = gira(o, Math.atan2(vx, vz), 4.2, dt), quer = (er > 1.2 ? .35 : 1) * (1.15 + o.ritmo * .55) * (o.pressa || 1) * (1 - Math.min(1, cansado(o)) * .6) * (barriga(o) === 'cheia' ? .62 : 1) * Math.min(1, .35 + L * .6);
        o.vel += (quer - o.vel) * Math.min(1, dt * 5); o.x += Math.sin(o.dir) * o.vel * dt; o.z += Math.cos(o.dir) * o.vel * dt; o.fase += o.vel * dt * 4.1 / o.esc;
        o.preso = L < (o.perto || 1e9) - .02 ? 0 : o.preso + dt; o.perto = o.preso ? o.perto : L; if (o.preso > 4 || t > o.ate) { q = o.entregando; sai(o); o.perto = 1e9; if (q) { o.entregando = null; q(); } else muda(o, 'parado', 1); }
      } else { o.vel += (0 - o.vel) * Math.min(1, dt * 8); o.perto = 1e9; }
      if (o.est === 'senta') {
        if (t - o.ini < .5) gira(o, o.banco.dir, 7, dt); else { q = Math.min(1, dt * 5); o.x += (o.lugar[0] - o.x) * q; o.z += (o.lugar[1] - o.z) * q; gira(o, o.banco.dir, 7, dt); o.sentado = true; }
        var viz = o.banco.lug[1 - o.vaga]; o.viz = viz && viz.est === 'senta' && viz.sentado ? viz : null;
        if (o.viz && t > o.social && o.uso !== 'sono' && o.viz.uso !== 'sono') { mostra(o, Math.floor(Math.random() * PRACA_ICO), 2.2); o.social = t + 5 + Math.random() * 4; o.viz.social = Math.max(o.viz.social, t + 2.6); o.fala = t + 2; }
        if (o.uso === 'sono' && o.sentado && t > (o.ronco || 0)) { mostra(o, 13, 2.6); o.ronco = t + 4.2; }
        if (o.uso === 'lanche' && o.sentado && t > (o.ronco || 0)) { if (o.ronco) mostra(o, Math.random() < .6 ? 12 : 0, 1.8); o.ronco = t + 9 + Math.random() * 8; }
        if (t > o.ate) { if (o.uso === 'lanche') o.comeu = true; o.levanta = [o.lugar[0] + Math.sin(o.banco.dir) * 1.5, o.lugar[1] + Math.cos(o.banco.dir) * 1.5]; o.sentado = false; o.viz = null; sai(o); muda(o, 'levanta', .9); }
      } else o.sentado = false;
      // barriga roncando (treme e pede comida) ou lomba depois do almoço (pede um café)
      q = barriga(o); if (q && t > (o.proxRonca || 0) && !o.uso && !o.par && o.est !== 'pula') { if (o.proxRonca) { mostra(o, q === 'fome' ? (Math.random() < .5 ? 15 : 12) : 3, 2.2); o.ronca = t; } o.proxRonca = t + 9 + Math.random() * 7; }
      if (o.est === 'danca') { gira(o, Math.atan2(o.som.x - o.x, o.som.z - o.z), 5, dt); if (t > o.ate || o.som.uso !== 'violao') { muda(o, 'acena', 1.4); o.som = null; } }
      if ((o.est === 'usa' || o.sentado) && o.uso === 'violao' && t > (o.nota || 0)) { mostra(o, 1, 1.6); o.nota = t + 4 + Math.random() * 3; }
      if (o.est === 'usa') {
        var cm = G.cam().olho, ca = Math.atan2(cm[0] - o.x, cm[2] - o.z), x2 = outro(o), j = o.jogo;
        if (x2) {
          gira(o, Math.atan2(x2.x - o.x, x2.z - o.z), 5, dt);
          if (x2.est !== 'usa') o.ate = Math.max(o.ate, t + 12);
          else if (j.a === o) { j.t += dt / 1.25; if (j.t >= 1) { j.t = 0; j.volta = !j.volta; j.alto = .5 + Math.random() * .9; (j.volta ? j.b : j.a).chute = t; } }
        } else if (o.uso === 'festa') { gira(o, Math.atan2(MESA[0] - o.x, MESA[1] - o.z), 5, dt); if (!bolo) o.ate = t - 1; if (t > (o.nota || 0)) { if (o.nota) mostra(o, [14, 4, 0, 1][Math.floor(Math.random() * 4)], 1.8); o.nota = t + 5 + Math.random() * 7; } if (t > o.ate) o.proxBolo = t + 25 + Math.random() * 45; }
        else gira(o, ca + (o.uso === 'pipa' ? 1.1 : .25), 4, dt);
        if (t > o.ate) { sai(o); o.social = Math.max(o.social, t + 3); muda(o, Math.random() < .4 ? 'acena' : 'parado', 1.5); }
      }
      if (o.est === 'levanta') { q = Math.min(1, dt * 4); o.x += (o.levanta[0] - o.x) * q; o.z += (o.levanta[1] - o.z) * q; if (t > o.ate) muda(o, 'parado', .5); }
      if (o.est === 'conversa') {
        var p = o.par; if (!p) return muda(o, 'parado', 1);
        gira(o, Math.atan2(p.x - o.x, p.z - o.z), 5, dt); L = Math.hypot(p.x - o.x, p.z - o.z);
        if (L > 1.9) { o.x += (p.x - o.x) / L * dt * .7; o.z += (p.z - o.z) / L * dt * .7; o.fase += dt * 3.4; o.vel = .7; } else if (L < 1.45) { o.x -= (p.x - o.x) / (L || 1) * dt * .5; o.z -= (p.z - o.z) / (L || 1) * dt * .5; }
        if (o.guia && t > o.ini + 1.5) {
          if (t > o.ate) { o.par = p.par = null; [o, p].forEach(function (g) { g.balao = null; g.social = t + 12 + Math.random() * 18; muda(g, 'acena', 1.5); }); }
          else if (t > o.troca) { var f = o.vez ? o : p; o.vez = !o.vez; mostra(f, Math.random() < .5 ? o.assunto : Math.floor(Math.random() * PRACA_ICO), 1.9); f.fala = t + 1.7; (f === o ? p : o).ri = Math.random() < .4 ? t + 1.6 : 0; o.troca = t + 2.1; }
        }
      }
      if ((o.est === 'parado' || o.est === 'acena' || o.est === 'pula') && t > o.ate) { if (o.logo) { var lg = o.logo; o.logo = null; if (usa(o, lg)) return; muda(o, 'parado', 1); } else if (o.est === 'parado') decide(o); else muda(o, 'parado', .6 + Math.random() * 2); }
      // encontros: quem está de bobeira perto de outro para e conversa
      if ((o.est === 'parado' || o.est === 'anda' && !o.banco && !o.plano) && t > o.social) gente.some(function (g) {
        if (g === o || g === foco || g.par || t < g.social || !(g.est === 'parado' || g.est === 'anda' && !g.banco && !g.plano) || Math.hypot(g.x - o.x, g.z - o.z) > 3.4) return false;
        o.par = g; g.par = o; o.guia = true; g.guia = false; o.vez = true; o.troca = t + 1.5; o.assunto = Math.floor(Math.random() * PRACA_ICO); var du = 8 + Math.random() * 8; muda(o, 'conversa', du); muda(g, 'conversa', du + 2); return true;
      });
      if (!o.par && t > o.social + 8) o.social = t + 2;
    }

    // alvo das molas para o que ele está fazendo agora
    function pose(o, dt) {
      var t = relogio, a = { y: 0, inc: 0, rol: 0, pe: 0, pd: 0, be: 0, bd: 0, ae: .16, ad: .16, cy: 0, cx: 0, cr: 0, am: 0 }, w = Math.min(1, o.vel / 1.2), f = Math.sin(o.fase), r = Math.sin(t * o.ritmo * 1.9 + o.pisca * 3), d;
      a.y = r * .008; a.ae += r * .02; a.ad += r * .02;
      if (w > .05) { a.pe = f * .72 * w; a.pd = -f * .72 * w; a.be = -f * .62 * w; a.bd = f * .62 * w; a.y += Math.abs(Math.cos(o.fase)) * .075 * w; a.rol = Math.sin(o.fase) * .05 * w; a.inc = .07 * w; a.cr = -a.rol * .8; a.ae += .08 * w; a.ad += .08 * w; }
      if (t > o.olhaT) { o.olha = Math.random() < .45 ? 0 : (Math.random() - .5) * 1.5; o.olhaC = (Math.random() - .5) * .25; o.olhaT = t + 1.4 + Math.random() * 3; }
      if (o.est === 'parado' || o.est === 'senta') { a.cy = o.olha; a.cx = o.olhaC || 0; }
      if (o.sentado) { a.pe = -1.5 + Math.sin(t * 2.2 * o.ritmo) * .1; a.pd = -1.5 - Math.sin(t * 2.2 * o.ritmo) * .1; a.y = -.02; a.be = a.bd = -.45; a.inc = -.06; if (o.viz) { d = Math.atan2(o.viz.x - o.x, o.viz.z - o.z) - o.dir; a.cy = Math.max(-1.05, Math.min(1.05, Math.atan2(Math.sin(d), Math.cos(d)))); } }
      var ac = o.est === 'acena' || o.est === 'conversa' && t - o.ini < 1.3 || o === foco && t < (o.oi || 0);
      if (o.uso === 'sono' && o.sentado) { a.pe = a.pd = -1.5; a.cy = 0; a.cx = .42 + Math.sin(t * 1.5) * .045; a.cr = .2; a.inc = .05 + Math.sin(t * 1.5) * .02; a.ae = a.ad = .1; a.be = a.bd = -.55; }
      if (o.uso === 'lanche' && o.sentado) {   // leva o sanduíche à boca, morde e mastiga
        d = (t + o.pisca) % 3.8; d = Math.max(0, Math.min(1, d / .45, (1.25 - d) / .35)); a.be = -.85; a.ae = -.28; a.bd = -1.05 - d * .95; a.ad = -.2 - d * .16; a.cy *= .4; a.cx = .16 - d * .06 + (d ? 0 : Math.sin(t * 8) * .025);
      }
      if (o.uso === 'festa' && o.est === 'usa') { d = Math.sin(t * 6 + o.pisca * .4); a.be = a.bd = -1.25; a.ae = a.ad = -.12 - Math.max(0, d) * .3; a.y = Math.abs(Math.sin(t * 3 + o.pisca * .2)) * .07; a.rol = Math.sin(t * 3 + o.pisca * .2) * .06; a.cr = -a.rol; a.cx = .1; if ((t + o.pisca * 2) % 9 < 1.3) a.ae = a.ad = 2.5; if ((t + o.pisca * 2) % 9 < 1.3) a.be = a.bd = -.2; }
      // cansaço: ombros caídos, passo arrastado, bocejo com a mão na boca ou esfregando os olhos
      var can = o.uso === 'sono' ? 0 : Math.min(1, cansado(o)); o.boceja = false;
      if (can > 0 && o !== foco && o.est !== 'pula' && !ac && !o.uso) {
        a.inc += .1 * can; a.cx += .2 * can; a.be *= .6; a.bd *= .6;
        if (can === 1) {   // exausto: curvado; parado, apoia as mãos nos joelhos e respira fundo
          a.inc += .09; a.cx += .1; if (o.est === 'parado') { d = Math.sin(t * 3.4); a.inc = .46 + d * .035; a.be = a.bd = -.78; a.ae = a.ad = .05; a.cx = -.12 + d * .05; a.cy *= .3; a.am = d * .025; a.y = -.03; } else if (o.sentado) { a.inc = .1; a.rol = Math.sin(t * .9) * .05; }
        }
        if (t > (o.proxBoc || 0)) { o.boc = t; o.esfrega = !!o.proxBoc && Math.random() < .4; o.proxBoc = t + 12 - can * 6 + Math.random() * 4; }
        d = t - (o.boc || -9); if (d < 2.4 && o.est !== 'conversa') { o.boceja = true; if (o.esfrega) { a.bd = -2.05 + Math.sin(t * 13) * .07; a.ad = -.32 + Math.sin(t * 13) * .05; a.cx = .22; } else { a.bd = -1.55; a.ad = -.3; a.cx = -.2; a.am = .03; } }
      }
      var bar = barriga(o), dr = t - (o.ronca || -9), livreMao = !ac && !o.uso && o.est !== 'pula' && o.est !== 'conversa' && t > (o.mao || 0);
      o.panca = (o.panca || 0) + ((bar === 'cheia' ? 1 : 0) - (o.panca || 0)) * Math.min(1, dt * 1.6); o.treme = bar === 'fome' && dr < 1.6 ? Math.sin(t * 34) * .02 * (1.6 - dr) : 0;
      if (bar === 'fome' && livreMao) { a.inc += .07; a.cx += .1; if (dr < 2.6) { a.be = a.bd = -.78; a.ae = a.ad = -.62; a.inc += .1; a.cx = .3; a.rol += o.treme; } }   // segura a barriga e olha para ela
      if (bar === 'cheia' && livreMao) { a.inc -= .09; a.rol += w * Math.sin(o.fase) * .06; a.ae += .16; a.ad += .16; if (dr < 4) { a.bd = -1.12 + Math.sin(t * 4) * .09; a.ad = -.42 + Math.cos(t * 4) * .1; a.cx = .14; } }   // alisa a barriga
      if (ac) { a.ad = 2.1 + Math.sin(t * 11) * .3; a.bd = -.35; a.cr = .12; a.rol += -.04; }
      if (t < (o.fala || 0)) { a.cx = Math.sin(t * 7) * .07; if (!o.sentado) { a.be = -.75 + Math.sin(t * 5.2) * .3; a.bd = -.6 + Math.cos(t * 4.4) * .35; } }
      if (o.est === 'conversa' && t < (o.ri || 0)) { a.y += Math.abs(Math.sin(t * 9)) * .04; a.cx = -.12; }
      if (o.est === 'danca') { a.y = Math.abs(Math.sin(t * 5.2 + o.pisca)) * .1; a.rol = Math.sin(t * 5.2 + o.pisca) * .13; a.cr = -a.rol; a.ae = 1.25 + Math.sin(t * 5.2 + o.pisca) * .55; a.ad = 1.25 - Math.sin(t * 5.2 + o.pisca) * .55; a.be = a.bd = -.3; }
      var usando = o.est === 'usa' || o.sentado;
      if (usando && o.uso === 'violao') { a.be = -.9 + Math.sin(t * 9) * .13; a.ae = -.5; a.bd = -1.25; a.ad = .55 + Math.sin(t * 2.1) * .08; a.rol += Math.sin(t * 2.6) * .05; a.cr = Math.sin(t * 2.6) * .09; a.cx = .1; a.cy *= .3; }
      if (o.est === 'usa' && o.uso === 'pipa') { a.bd = -2.35 + Math.sin(t * 2.4) * .16; a.ad = .1; a.be = -1.5 + Math.sin(t * 2.4) * .1; a.ae = -.2; a.cx = -.42; a.cy = 0; a.inc = -.07; }
      if (o.est === 'usa' && o.uso === 'bola') {
        a.ae = a.ad = .55; a.cx = .18;
        if (o.jogo) { d = t - (o.chute || -9); if (d < .28) { a.pd = -1.05; a.inc = -.12; } var jj = o.jogo; if (jj.t > .8 && (jj.volta ? jj.b : jj.a) !== o) a.pd = .5; if (d > .28) a.y += Math.abs(Math.sin(t * 6)) * .03; }
        else { d = Math.sin(t * 2.9); a[d > 0 ? 'pd' : 'pe'] = -.75 * Math.pow(Math.abs(Math.cos(t * 2.9)), 6); a.cx = .3; }
      }
      if (t < (o.mao || 0) && !o.uso && !ac && o.est !== 'pula') { d = (t + o.pisca) % 3.4 < 1 ? 1 : 0; a.bd = -1.2 - d * .5; a.ad = -.28 - d * .14; a.cx += d * .1; }
      if (o.est === 'pula') {   // antecipação (agacha), salto com braços para o alto, amassa na chegada
        var c = (t - o.ini) % .78; if (c < .16) { a.y = -.12; a.am = -.16; a.be = a.bd = .5; } else if (c < .54) { a.y = Math.sin((c - .16) / .38 * Math.PI) * .75; a.am = .1; a.ae = a.ad = 2.7; } else { a.am = -.1; a.ae = a.ad = 2.2; }
      }
      Object.keys(JUNTAS).forEach(function (k) {
        var j = JUNTAS[k], n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; if (k === 'pe' || k === 'pd') { o.p[k] += (a[k] - o.p[k]) * Math.min(1, dt * 16); return; }
        for (var i = 0; i < n; i++) { o.v[k] += ((a[k] - o.p[k]) * j[0] - o.v[k] * j[1]) * h; o.p[k] += o.v[k] * h; }
      });
      o.feliz = o.est === 'pula' || o.uso === 'festa' && o.est === 'usa' || t < (o.ri || 0) || ac; if (o.balao && t > o.balao.fim) o.balao = null;
    }

    function desenha(peca, sombra) {
      gente.forEach(function (o) {
        var p = o.p, d = o.d, c = o.c, t = relogio, ent = Math.min(1, o.entra), k = o.esc * ent, senta = o.sentado ? .62 : 0; o.sy = (o.sy || 0) + (senta - (o.sy || 0)) * .18;
        var base = m(T(o.x, 0, o.z), RY(o.dir), S(k * (1 - p.am * .5), k * (1 + p.am), k * (1 - p.am * .5)));
        var corpo = m(base, T(0, p.y + o.sy * (.74 / o.esc - .5), 0), RX(p.inc), RZ(p.rol)), L = m(corpo, S(o.larg, 1, o.larg * .92 + .06));
        [-1, 1].forEach(function (s) {
          var pr = m(corpo, T(s * .185 * o.larg, .68, 0), RX(s < 0 ? p.pe : p.pd)); peca(M.perna, pr, c.cal); peca(M.sapato, pr, c.sap); peca(M.sola, pr, [.97, .97, .96]);
          var br = m(corpo, T(s * .325 * o.larg, 1.3, 0), RX(s < 0 ? p.be : p.bd), RZ(s * (s < 0 ? p.ae : p.ad))); peca(M.braco, br, c.pele); peca(M.manga, br, c.rou);
          if (s > 0 && o.uso === 'lanche' && o.sentado) peca(M.i_lanche, m(br, T(0, -.66, .05), RZ(-p.ad), RX(-p.bd)), null);
          if (s > 0) o.punho = K.pt(br, [0, -.62, .04]);
          if (s > 0 && t < (o.mao || 0) && !o.uso) peca(M.i_sorvete, m(br, T(0, -.6, .02), RZ(-p.ad), RX(-p.bd), T(0, -.06, .02)), null);
        });
        if (o.uso === 'violao' && (o.est === 'usa' || o.sentado)) peca(M.i_violao, m(corpo, T(.04, .97, .4 * o.larg + .1), RZ(.26)), null);
        if (o.uso === 'lanche' && o.sentado) peca(M.prato, m(corpo, T(-.06, .83, .52)), null);
        peca(M.quadril, L, c.cal); peca(M.tronco, L, c.rou); if (o.panca > .03) peca(M.barriga, m(L, T(0, .92, .16 + .13 * o.panca), S(.9 + .1 * o.panca, 1, .6 + .4 * o.panca)), c.rou); peca(M.gola, L, c.cor2);
        var cb = m(corpo, T(0, 1.96, .02), RY(p.cy), RX(p.cx), RZ(p.cr), S(o.cab[0], o.cab[1], o.cab[2]));
        var mast = o.uso === 'lanche' && o.sentado ? (t + o.pisca) % 3.8 : 9, e = o.feliz ? 2 : o.uso === 'sono' && o.sentado ? 1 : o.boceja ? (o.esfrega ? 1 : 5) : mast > .3 && mast < .95 ? 3 : t < (o.fala || 0) && Math.sin(t * 15) > -.1 ? 3 : (t + o.pisca) % (3.1 + o.ritmo) < .13 ? 1 : (cansado(o) > 0 && o !== foco || barriga(o) === 'cheia' && (t + o.pisca) % 7 < 4.6) ? 4 : 0;
        if (aniv(o)) { var hc = m(cb, T(.1, d.cabelo === 'coque' ? .78 : .6, .02), RZ(-.16)); peca(M.chapeu, hc, [.94, .36, .5]); peca(M.chapeu2, hc, null); }
        peca(M.cabeca, cb, c.pele, sombra ? null : { cel: [e % 2 * .5, (e >> 1) / 3, .5, 1 / 3], tx: o.rostoTx }); if (d.cabelo !== 'longo' && d.cabelo !== 'chanel') peca(M.orelhas, cb, c.pele); peca(M.nariz, cb, [c.pele[0] * .97, c.pele[1] * .9, c.pele[2] * .87]);
        if (M['h_' + d.cabelo]) peca(M['h_' + d.cabelo], cb, c.cab);
        if (d.cabelo === 'bone') peca(M.bone, cb, c.rou);
        if (d.cabelo === 'rabo') peca(M.rabo, m(cb, T(0, .28, -.6), RX(.35 + p.y * 1.5 + p.inc * 2 - p.cx), RZ(-p.rol * 5 - o.v.cy * .06)), c.cab);
        if (d.oculos !== 'nenhum') peca(M['o_' + d.oculos], cb, d.oculos === 'escuro' ? [.12, .13, .16] : [.22, .23, .28]);
      });
      // bola, pipa e linha: ficam soltas no mundo
      gente.forEach(function (o) {
        if (o.est !== 'usa') return; var t = relogio, s = Math.sin(o.dir), c = Math.cos(o.dir), x, y, z, j = o.jogo;
        if (o.uso === 'bola' && (!j || j.a === o)) {
          if (!j) { var q = Math.abs(Math.sin(t * 2.9)); x = o.x + s * .62; z = o.z + c * .62; y = .34 + q * .62; }
          else { var A = j.volta ? j.b : j.a, B = j.volta ? j.a : j.b, k = B.est === 'usa' ? j.t : 0, ax = B.x - A.x, az = B.z - A.z, l = Math.hypot(ax, az) || 1; ax /= l; az /= l; x = A.x + ax * (.6 + (l - 1.2) * k); z = A.z + az * (.6 + (l - 1.2) * k); y = .3 + Math.sin(k * Math.PI) * (j.alto || .7); }
          peca(M.i_bola, m(T(x, y, z), RY(t * 1.3), RX(t * 5)), null);
        }
        if (o.uso === 'pipa' && o.punho) {
          var sobe = Math.min(1, (t - o.ini) / 2.6, Math.max(.05, (o.ate - t) / 1.2)); sobe = sobe * sobe * (3 - 2 * sobe);
          x = o.x + s * (1 + 2.2 * sobe) + Math.sin(t * .9) * .9 * sobe; z = o.z + c * (1 + 2.2 * sobe) + Math.cos(t * .7) * .5 * sobe; y = 1.6 + 4.6 * sobe + Math.sin(t * 1.4) * .35 * sobe;
          var e = G.cam().olho, h = o.punho, v = [x - h[0], y - h[1], z - h[2]], n = K.nr(v), d = K.nr(K.cx(n, [0, 0, 1])), u = K.cx(d, n), L = Math.hypot(v[0], v[1], v[2]);
          peca(M.i_pipa, m(T(x, y, z), RY(Math.atan2(e[0] - x, e[2] - z)), RX(-.25), RZ(Math.sin(t * 1.7) * .25)), null);
          if (!sombra) peca(M.fio, new Float32Array([d[0], d[1], d[2], 0, v[0], v[1], v[2], 0, u[0], u[1], u[2], 0, h[0], h[1], h[2], 1]), null);
        }
      });
      if (bolo) {
        var bm = T(MESA[0], 0, MESA[1]), tb = relogio; peca(M.mesa, bm, null); peca(M.bolo, m(bm, T(0, .95, 0)), null); peca(M.chamas, m(bm, T(0, .95, 0), RZ(Math.sin(tb * 9) * .006)), null);
        BEXIGAS.forEach(function (g, gi) {
          peca(M.peso, T(g[0], 0, g[1]), null);
          for (var q = 0; q < 3; q++) {   // três bexigas por peso, balançando na ponta do fio
            var f = tb * .9 + gi * 1.7 + q * 2.1, bx = g[0] + [-.42, .42, 0][q] + Math.sin(f) * .13, by = [2.7, 2.85, 3.4][q] + Math.sin(f * 1.4) * .05, bz = g[1] + [.1, -.1, .15][q] + Math.cos(f * .8) * .1;
            peca(M.bexiga, m(T(bx, by, bz), RZ(-Math.sin(f) * .1)), COR_BEX[(gi + q) % 5]); if (!sombra) fio([g[0], .2, g[1]], [bx, by - .46, bz]);
          }
        });
      }
      function fio(h, f) { var v = [f[0] - h[0], f[1] - h[1], f[2] - h[2]], n = K.nr(v), d = K.nr(K.cx(n, [0, 0, 1])), u = K.cx(d, n); peca(M.fio, new Float32Array([d[0], d[1], d[2], 0, v[0], v[1], v[2], 0, u[0], u[1], u[2], 0, h[0], h[1], h[2], 1]), null); }
      // presentes boiando na fonte, do lado da câmera
      for (var i = 0; i < Math.min(3, nPres); i++) { var P = lugarPres(i); peca(M.caixa, P[1], [1, 1, 1]); peca(M.laco, P[1], CORES_PRES[i]); }
    }
    var BEXIGAS = [[-4.9, 7.2], [3.1, 9.2]].concat([1.31, -1.31, -2.35].map(function (a) { return [Math.sin(a - .22) * 9.2, Math.cos(a - .22) * 9.2]; })), COR_BEX = [[.93, .33, .32], [.98, .74, .2], [.18, .65, .9], [.4, .74, .32], [.58, .42, .85]];
    var nPres = 0, CORES_PRES = [[.16, .65, .9], [.96, .45, .5], [.98, .74, .25]];
    function lugarPres(i) {
      var e = G.cam().olho, a = Math.atan2(e[0], e[2]) + [0, .85, -.85][i] + (bolo ? .5 : 0) + Math.sin(relogio * .23 + i) * .16, r = 3.05, s = Math.sin(relogio * 1.5 + i * 2), pulo = Math.max(0, Math.sin(relogio * 1.1 + i) - .93) * 5, x = Math.sin(a) * r, y = .42 + s * .05 + pulo, z = Math.cos(a) * r;
      return [[x, y, z], m(T(x, y, z), RY(a + s * .1), RX(s * .06), RZ(Math.cos(relogio * 1.2 + i) * .07))];
    }
    function altura(o) { return (2.62 + (o.d.cabelo === 'coque' ? .25 : 0) + o.p.y) * o.esc + (o.sentado ? .1 : 0); }
    var PALCO = [0, 13], parada = false;
    function comeca(o, ja) { if (o === foco) return; if (ja) { sai(o); o.sentado = false; dever(o, true); } else larga(o); }
    var eu = {
      lista: gente,
      // recebe os dados do editor: cria, troca a roupa ou tira
      dados: function (l) {
        gente.slice().forEach(function (o) { if (!l.some(function (d) { return d.id === o.d.id; })) { sai(o); if (foco === o) foco = null; G.gl.deleteTexture(o.rostoTx); gente.splice(gente.indexOf(o), 1); } });
        l.forEach(function (d) { var o = eu.acha(d.id); if (!o) { o = novo(d); if (relogio) o.entra = 0; gente.push(o); } else if (JSON.stringify(o.d) !== JSON.stringify(d)) { o.d = Object.assign({}, d); veste(o); o.v.am += 1.1; } });
        gente.sort(function (a, b) { return a.d.id === b.d.id ? 0 : l.findIndex(function (d) { return d.id === a.d.id; }) - l.findIndex(function (d) { return d.id === b.d.id; }); });
      },
      acha: function (id) { return gente.filter(function (o) { return o.d.id === id; })[0]; },
      enxerga: function (fn) { visivel = fn; },
      // morador em edição: vai para a frente da câmera e fica de pé, olhando para ela
      foco: function (id, dir) {
        var o = id ? eu.acha(id) : null; if (o === foco) return; if (foco) { muda(foco, 'parado', 1.5); }
        foco = o; if (!o) return; sai(o); o.sentado = false; o.x = PALCO[0]; o.z = PALCO[1]; o.dir = o.vira = dir || 0; o.vel = 0; o.entra = 0; o.oi = relogio + 1.7; o.est = 'parado';
        gente.forEach(function (g) { var L = Math.hypot(g.x - PALCO[0], g.z - PALCO[1]); if (g !== o && L < 4) { g.x += (g.x >= PALCO[0] ? 5 : -5); } });
      },
      palco: PALCO,
      reage: function (o) { if (o === foco) { o.oi = relogio + 1.6; return; } if (o.sentado || o.est === 'usa' || o.plano || o.est === 'danca') { o.ri = relogio + 1.5; mostra(o, 0, 1.8); return; } sai(o); if (Math.random() < .5) muda(o, 'pula', 1.56); else muda(o, 'acena', 1.8); mostra(o, [0, 4, 1][Math.floor(Math.random() * 3)], 1.9); var c = G.cam().olho; o.dir = Math.atan2(c[0] - o.x, c[2] - o.z); },
      festa: function (n) { gente.forEach(function (o, i) { if (o === foco || o.sentado || o.plano) return; if (n && !o.d.eu) return; sai(o); muda(o, 'pula', n ? 1.56 : 3.12 + i % 3 * .78); mostra(o, 4, 2.4); }); },
      presentes: function (n) { nPres = n; },
      sobPresente: function (x, y) { for (var i = 0; i < Math.min(3, nPres); i++) { var p = lugarPres(i)[0], a = G.tela(p), b = G.tela([p[0], p[1] + 1.1, p[2]]), h = b[1] - a[1]; if (a[2] > 0 && y > a[1] - h * .25 && y < b[1] + h * .25 && Math.abs(x - a[0]) < h * .75 / G.cam().asp) return true; } return false; },
      // vem buscar o presente na fonte, reage (nivel: 2 adora, 1 gosta, 0 curioso) e já sai usando
      entrega: function (id, item, nivel, fim) {
        var o = eu.acha(id); if (!o) return;
        function abre() { o.pressa = 1; mostra(o, PRACA_ITENS[item].cel, 1.5); setTimeout(function () { if (gente.indexOf(o) < 0) return; mostra(o, nivel === 2 ? 0 : nivel ? 4 : 2, 2.2); fim(); }, parada ? 0 : 1300); if (o !== foco) { muda(o, nivel === 2 ? 'pula' : 'acena', nivel === 2 ? 2.34 : 2); o.logo = item; } else o.oi = relogio + 2.4; o.proxUso = 0; }
        if (o === foco || parada) return abre();
        sai(o); o.sentado = false; var e = G.cam().olho, a = Math.atan2(e[0], e[2]) + .12; o.alvo = [Math.sin(a) * 6.3, Math.cos(a) * 6.3]; o.pressa = 1.9; o.plano = abre; muda(o, 'anda', 25); o.preso = 0; o.entregando = abre;
      },
      semAnimar: function (s) { parada = s; },
      // hora do intervalo: quem usa o app senta para comer, com uma ou duas companhias sorteadas
      almoco: function (on, ja) {
        if (on === pausa) return; pausa = on; ja = ja || parada; var mim = gente.filter(function (o) { return o.d.eu; });
        gente.forEach(function (o) { o.comeu = false; }); if (!on) { gente.forEach(function (o) { if (o.uso === 'lanche') larga(o); }); comensais = []; return; }
        if (!mim.length) return; var L = gente.filter(function (o) { return !o.d.eu && o !== foco && !aniv(o); }); comensais = mim.map(function (o) { return o.d.id; });
        for (var n = 1 + (Math.random() < .5 ? 1 : 0); n && L.length; n--) comensais.push(L.splice(Math.floor(Math.random() * L.length), 1)[0].d.id);
        gente.filter(function (o) { return comensais.indexOf(o.d.id) >= 0; }).sort(function (a, b) { return (b.d.eu ? 1 : 0) - (a.d.eu ? 1 : 0); }).forEach(function (o) { comeca(o, ja); });
      },
      barriga: function (b) { if (b !== panca) { panca = b; gente.forEach(function (o) { if (o.d.eu) o.proxRonca = 0; }); } },
      // 0: descansado; até .6: cada vez mais cansado; 1: exausto; 2: passou do limite do dia e dorme
      sono: function (n, ja) { var antes = sono; sono = n; ja = ja || parada; gente.forEach(function (o) { if (!o.d.eu) return; if (n >= 2 && o.uso !== 'sono' && antes < 2) comeca(o, ja); else if (n < 2 && o.uso === 'sono') larga(o); }); },
      // ids dos moradores que fazem aniversário hoje (lista vazia: alguém faz, mas não tem morador); null: ninguém
      bolo: function (ids, ja) {
        if (JSON.stringify(ids) === JSON.stringify(bolo)) return; var novo = !bolo && ids; bolo = ids; ja = ja || parada;
        if (obMesa) { G.obst.splice(G.obst.indexOf(obMesa[0]), obMesa.length); obMesa = null; } if (!bolo) return;
        obMesa = [[MESA[0], MESA[1], 1.1]].concat(BEXIGAS.map(function (b) { return [b[0], b[1], .3]; })); obMesa.forEach(function (b) { G.obst.push(b); });
        if (!novo) return; var n = 0;
        gente.filter(function (o) { return o !== foco && o.uso !== 'sono' && o.uso !== 'lanche'; }).sort(function (a, b) { return (aniv(b) ? 1 : 0) - (aniv(a) ? 1 : 0); }).forEach(function (o) {
          if (!aniv(o) && (n >= 4 || !ja && (o.uso || o.sentado || o.plano))) return; if (!aniv(o)) n++;
          if (ja) { sai(o); o.sentado = false; vaiMesa(o, true); } else { larga(o); o.proxBolo = 0; }
        });
      },
      sobBolo: function (x, y) { if (!bolo) return false; var a = G.tela([MESA[0], .4, MESA[1]]), b = G.tela([MESA[0], 2, MESA[1]]), h = b[1] - a[1]; return a[2] > 0 && y > a[1] && y < b[1] && Math.abs(x - a[0]) < h * .65 / G.cam().asp; },
      passo: function (dt) { relogio += dt; gente.forEach(function (o) { o.entra = Math.min(1, o.entra + dt * 3.2); vive(o, dt); }); gente.forEach(function (o) { pose(o, dt); }); },
      desenha: desenha,
      baloes: function (quad) {
        var olho = G.cam().olho;
        gente.slice().sort(function (a, b) { return Math.hypot(b.x - olho[0], b.z - olho[2]) - Math.hypot(a.x - olho[0], a.z - olho[2]); }).forEach(function (o) {
          if (!o.balao) return; var b = o.balao, k = Math.min((relogio - b.t) / .22, (b.fim - relogio) / .15, 1); if (k <= 0) return; k = k < 1 ? k * (1.35 - .35 * k) : 1;
          quad([o.x, altura(o) + .06, o.z], 1.25 * k, 1.25 * k, [b.i % 4 / 4, (b.i >> 2) / 4, .25, .25], TX_BAL, 1);
        });
      },
      // quem está sob o ponteiro (coordenadas de tela de -1 a 1)
      sob: function (x, y) {
        var m = null, md = 1e9; gente.forEach(function (o) { var h = altura(o), a = G.tela([o.x, .2, o.z]), b = G.tela([o.x, h, o.z]); if (a[2] < 0) return; var e = (b[1] - a[1]), l = e * .3 / G.cam().asp; if (y > a[1] - e * .08 && y < b[1] + e * .05 && Math.abs(x - (a[0] + b[0]) / 2) < l && a[2] < md) { md = a[2]; m = o; } }); return m;
      },
      topo: function (o) { return G.tela([o.x, altura(o), o.z]); }
    };
    return eu;
  }
