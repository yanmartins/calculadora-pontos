  var $ = function (id) { return document.getElementById(id); };

  // ===== THEME =====
  // O tema Aero é o clássico: data-theme="aero" mais data-aero="classico" (os seletores de
  // 17-tema-aero-classico.css e o cenário 23b dependem dos dois). "aero-classico", de versões
  // anteriores, vira "aero".
  window.setTheme = function (t) {
    if (t === 'aero-classico') t = 'aero';
    if (t === 'contrast') { t = 'dark'; setContraste(true); }   // o antigo tema "alto contraste" vira escuro + alto contraste
    document.documentElement.setAttribute('data-theme', t);
    if (t === 'aero') document.documentElement.setAttribute('data-aero', 'classico');
    else document.documentElement.removeAttribute('data-aero');
    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-val') === t);
    });
    try { localStorage.setItem('calc-theme', t); } catch (e) {}
    syncThemeColor();
  };
  // ===== ALTO CONTRASTE: configuração que vale para qualquer tema (classe alto-contraste no <html>, 18-alto-contraste.css)
  window.setContraste = function (on) {
    on = !!on;
    document.documentElement.classList.toggle('alto-contraste', on);
    var b = $('btnContraste');
    if (b) { b.textContent = on ? 'Ligado' : 'Desligado'; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); }
    try { localStorage.setItem('calc-contraste', on ? '1' : '0'); } catch (e) {}
  };
  window.toggleContraste = function () { setContraste(!document.documentElement.classList.contains('alto-contraste')); };
  (function () { var v = null; try { v = localStorage.getItem('calc-contraste'); } catch (e) {}
    if (v === '1') document.documentElement.classList.add('alto-contraste');
    document.addEventListener('DOMContentLoaded', function () { setContraste(document.documentElement.classList.contains('alto-contraste')); }); })();
  // cor-tema (paleta)
  var ACCENTS = ['teal', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'black', 'gray', 'white', 'rainbow'];
  window.setAccent = function (a) {
    if (ACCENTS.indexOf(a) < 0) a = 'teal';
    document.documentElement.setAttribute('data-accent', a);
    document.querySelectorAll('.accent-btn').forEach(function (btn) {
      var on = btn.getAttribute('data-accent-val') === a;
      btn.classList.toggle('active', on); btn.setAttribute('aria-pressed', on);
    });
    try { localStorage.setItem('calc-accent', a); } catch (e) {}
    syncThemeColor();
  };
  // barra do navegador/PWA acompanha o fundo atual
  function syncThemeColor() {
    var m = document.querySelector('meta[name="theme-color"]'); if (!m) return;
    var c = getComputedStyle(document.documentElement).getPropertyValue('--ground').trim();
    if (c) m.setAttribute('content', c);
  }
  // ===== AERO: cada elemento do cenário pode ser desligado (classe aero-sem-* no <html>; o CSS esconde e o
  // cenário para de calcular). Os peixes são "peixinhos" porque "peixes" já foi usado numa versão antiga.
  var CENA = ['bolhas', 'peixinhos', 'golfinhos', 'morros', 'luzgrama', 'nuvens', 'sol', 'aurora', 'particulas', 'borboletas', 'gotas', 'brilhos'];
  function aplicaCena(off) {
    CENA.forEach(function (k) { document.documentElement.classList.toggle('aero-sem-' + k, off.indexOf(k) >= 0); });
    document.querySelectorAll('input[data-cena]').forEach(function (b) { b.checked = off.indexOf(b.getAttribute('data-cena')) < 0; });
    var r = $('cenaResumo'), lig = CENA.length - off.length;
    if (r) r.textContent = !off.length ? 'Todos ligados' : !lig ? 'Todos desligados' : lig + ' de ' + CENA.length + ' ligados';
    var t = $('cenaTodos'); if (t) t.setAttribute('aria-checked', !off.length ? 'true' : !lig ? 'false' : 'mixed');
  }
  // lista suspensa: abre/fecha no botão e fecha ao clicar fora dela
  window.abreCenaAero = function (abrir) {
    var b = $('cenaBtn'), l = $('cenaLista'); if (!b || !l) return;
    if (abrir === undefined) abrir = l.hidden;
    l.hidden = !abrir; b.setAttribute('aria-expanded', abrir); b.classList.toggle('aberto', abrir);
  };
  document.addEventListener('click', function (e) {
    var l = $('cenaLista'); if (l && !l.hidden && !l.contains(e.target) && !$('cenaBtn').contains(e.target)) abreCenaAero(false);
  });
  // ===== AERO: modo leve =====
  // celular/tablet (toque como ponteiro principal), economia de dados ligada ou "reduzir dados": o cenário roda a
  // 30 quadros/s por padrão (a interface continua a 60), canvas em resolução menor e um pouco menos de partículas.
  // Nenhum elemento sai; o FPS escolhido nas Preferências continua valendo por cima do padrão.
  window.aeroLeve = (function () {
    try {
      return matchMedia('(pointer: coarse)').matches || !!(navigator.connection && navigator.connection.saveData) ||
        matchMedia('(prefers-reduced-data: reduce)').matches;
    } catch (e) { return false; }
  })();
  // ===== AERO: quadros por segundo do cenário (24 a 200; o monitor também limita) =====
  window.aeroFps = window.aeroLeve ? 30 : 200;
  window.setFpsAero = function (v) {
    v = Math.round(Number(v)); if (!(v > 0)) v = 200; v = Math.max(10, Math.min(200, v));
    window.aeroFps = v;
    try { localStorage.setItem('calc-aero-fps', String(v)); } catch (e) {}
    var s = $('fpsSel'); if (s) s.value = String(v);
  };
  (function () { var v = null; try { v = localStorage.getItem('calc-aero-fps'); } catch (e) {} if (v) window.aeroFps = Math.max(10, Math.min(200, Number(v) || 200));
    document.addEventListener('DOMContentLoaded', function () { var s = $('fpsSel'); if (s) s.value = String(window.aeroFps); }); })();
  // ===== AERO: quantidade de cada elemento (0 menos, 1 normal, 2 mais, 3 muito mais) =====
  // window.aeroQtd é lido pelo cenário (23b), que cria ou esconde os extras na hora, ao receber o evento 'aeroqtd'.
  // Em calc-aero-qtd só ficam os que não são "normal".
  var QTD = ['bolhas', 'peixinhos', 'nuvens', 'borboletas', 'golfinhos', 'particulas'];
  window.aeroQtd = {};
  (function () {
    var o = {}; try { o = JSON.parse(localStorage.getItem('calc-aero-qtd') || '{}') || {}; } catch (e) {}
    QTD.forEach(function (k) { var v = Math.round(Number(o[k])); window.aeroQtd[k] = v >= 0 && v <= 3 ? v : 1; });
  })();
  function qtdUi() {
    document.querySelectorAll('select[data-qtd]').forEach(function (s) { s.value = String(window.aeroQtd[s.getAttribute('data-qtd')]); });
  }
  window.setQtdAero = function (k, v) {
    if (QTD.indexOf(k) < 0) return;
    v = Math.round(Number(v)); window.aeroQtd[k] = v >= 0 && v <= 3 ? v : 1;
    var o = {}; QTD.forEach(function (q) { if (window.aeroQtd[q] !== 1) o[q] = window.aeroQtd[q]; });
    try { if (Object.keys(o).length) localStorage.setItem('calc-aero-qtd', JSON.stringify(o)); else localStorage.removeItem('calc-aero-qtd'); } catch (e) {}
    qtdUi(); document.dispatchEvent(new CustomEvent('aeroqtd', { detail: k }));
  };
  window.qtdAeroPadrao = function () { QTD.forEach(function (k) { if (window.aeroQtd[k] !== 1) window.setQtdAero(k, 1); }); };
  document.addEventListener('DOMContentLoaded', qtdUi);
  // só valem nomes conhecidos (sobras de versões antigas, como "agua" e "peixes", são ignoradas)
  function cenaOff() { var v = ''; try { v = localStorage.getItem('calc-aero-cena-off') || ''; } catch (e) {} return v ? v.split(',').filter(function (k) { return CENA.indexOf(k) >= 0; }) : []; }
  window.toggleCenaAero = function (k) {
    var off = cenaOff(), i = off.indexOf(k);
    if (i >= 0) off.splice(i, 1); else off.push(k);
    try { localStorage.setItem('calc-aero-cena-off', off.join(',')); } catch (e) {}
    aplicaCena(off);
  };
  // switch "Todos os elementos": ligado → desliga tudo; desligado ou parte ligada → liga tudo
  window.todosCenaAero = function () {
    var off = cenaOff().length ? [] : CENA.slice();
    try { localStorage.setItem('calc-aero-cena-off', off.join(',')); } catch (e) {}
    aplicaCena(off);
  };
  document.addEventListener('DOMContentLoaded', function () { aplicaCena(cenaOff()); });
  aplicaCena(cenaOff());
  // ===== AERO: nível de transparência do vidro (0 a 100; 100 = o mais transparente, o padrão) =====
  // vira --aeroc-vidro (0 a 1) no <html>, lido por 17-tema-aero-classico.css. Quem tinha desligado a
  // "Translucidez" (versão anterior, "translucidez" em calc-aero-cena-off) começa no 0.
  function vidroUi(v) {
    var r = $('vidroRange'), o = $('vidroVal');
    if (r) { r.value = v; r.style.setProperty('--p', v + '%'); }
    if (o) o.textContent = v + '%';
  }
  window.setVidroAero = function (v) {
    v = Math.round(Number(v)); if (isNaN(v)) v = 100; v = Math.max(0, Math.min(100, v));
    document.documentElement.style.setProperty('--aeroc-vidro', String(v / 100));
    try { localStorage.setItem('calc-aero-vidro', String(v)); } catch (e) {}
    vidroUi(v);
  };
  (function () {
    var v = null, off = '';
    try { v = localStorage.getItem('calc-aero-vidro'); off = localStorage.getItem('calc-aero-cena-off') || ''; } catch (e) {}
    if (v === null) v = off.split(',').indexOf('translucidez') >= 0 ? 0 : 100;
    v = Math.max(0, Math.min(100, Math.round(Number(v)) || 0));
    document.documentElement.style.setProperty('--aeroc-vidro', String(v / 100));
    document.addEventListener('DOMContentLoaded', function () { vidroUi(v); });
  })();
  (function () {
    var VALID = ['light', 'dark', 'contrast', 'aero', 'aero-classico'], s;   // aero-classico (antigo) vira aero
    try { s = localStorage.getItem('calc-theme'); } catch (e) {}
    setTheme(VALID.indexOf(s) >= 0 ? s : 'dark'); // temas easter egg antigos caem no dark
    var a; try { a = localStorage.getItem('calc-accent'); } catch (e) {}
    setAccent(a);
  })();

