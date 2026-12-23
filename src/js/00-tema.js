  var $ = function (id) { return document.getElementById(id); };

  // ===== THEME =====
  // Duas escolhas independentes: o ESTILO (material, aero ou um dos cenários 3D: praia = Resort, aero3d) e o MODO (claro, escuro ou seguir o sistema).
  // No <html>: data-theme = light/dark no Material e "aero" no Aero (mais data-aero="classico": os seletores de
  // 17-tema-aero-classico.css e o cenário 23b dependem dos dois); data-modo = claro/escuro nos dois estilos
  // (o Aero escuro, em 17b-tema-aero-noite.css, usa [data-theme="aero"][data-modo="escuro"]).
  // Guardados em calc-estilo e calc-modo. calc-theme é o formato antigo (light/dark/aero/contrast): se aparecer
  // (primeira abertura depois da atualização ou backup antigo importado), é convertido e apagado.
  var tema = { estilo: 'material', modo: 'escuro' };
  var mqEscuro = null; try { mqEscuro = matchMedia('(prefers-color-scheme: dark)'); } catch (e) {}
  function modoEfetivo() { return tema.modo === 'sistema' ? (mqEscuro && !mqEscuro.matches ? 'claro' : 'escuro') : tema.modo; }
  function temaUi() {
    document.querySelectorAll('[data-estilo-val]').forEach(function (b) {
      var on = b.getAttribute('data-estilo-val') === tema.estilo; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
    document.querySelectorAll('[data-modo-val]').forEach(function (b) {
      var on = b.getAttribute('data-modo-val') === tema.modo; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
    });
  }
  function aplicaTema() {
    var h = document.documentElement, m = modoEfetivo();
    h.setAttribute('data-modo', m);
    // Resort 3D (praia) e Aero 3D (aero3d) usam o vidro do Aero nos cards e um cenário WebGL no fundo (22d-tema-praia.js)
    var cena3d = tema.estilo === 'praia' || tema.estilo === 'aero3d';
    if (tema.estilo === 'aero' || cena3d) { h.setAttribute('data-theme', 'aero'); h.setAttribute('data-aero', 'classico'); }
    else { h.setAttribute('data-theme', m === 'claro' ? 'light' : 'dark'); h.removeAttribute('data-aero'); }
    // a Praça 3D (22h a 22j) usa os cards do Material, com cenário próprio
    if (cena3d || tema.estilo === 'praca') h.setAttribute('data-cena', tema.estilo); else h.removeAttribute('data-cena');
    temaUi(); syncThemeColor();
  }
  function salvaTema() {
    try { localStorage.setItem('calc-estilo', tema.estilo); localStorage.setItem('calc-modo', tema.modo); localStorage.removeItem('calc-theme'); } catch (e) {}
  }
  var ESTILOS = ['material', 'aero', 'praia', 'aero3d', 'praca'];
  window.setEstilo = function (e) { tema.estilo = ESTILOS.indexOf(e) >= 0 ? e : 'material'; salvaTema(); aplicaTema(); };
  window.setModo = function (m) { tema.modo = ['claro', 'escuro', 'sistema'].indexOf(m) >= 0 ? m : 'escuro'; salvaTema(); aplicaTema(); };
  // formato antigo (ainda aceito): light, dark, aero, contrast
  window.setTheme = function (t) {
    if (t === 'aero-classico') t = 'aero';
    if (t === 'contrast') { t = 'dark'; setContraste(true); }   // o antigo tema "alto contraste" vira escuro + alto contraste
    if (t === 'aero') { tema.estilo = 'aero'; tema.modo = 'claro'; }   // o Aero antigo era sempre claro
    else if (t === 'praia' || t === 'aero3d') { tema.estilo = t; tema.modo = 'claro'; }   // temas 3D das branches de teste
    else { tema.estilo = 'material'; tema.modo = t === 'light' ? 'claro' : 'escuro'; }   // temas easter egg antigos caem no escuro
    salvaTema(); aplicaTema();
  };
  if (mqEscuro) {
    var mudouSistema = function () { if (tema.modo === 'sistema') aplicaTema(); };
    if (mqEscuro.addEventListener) mqEscuro.addEventListener('change', mudouSistema); else if (mqEscuro.addListener) mqEscuro.addListener(mudouSistema);
  }
  document.addEventListener('DOMContentLoaded', temaUi);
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
  // ===== AERO: quadros por segundo do cenário (24 a 200; o monitor também limita). O padrão é 60: acima disso a placa
  // de vídeo trabalha em dobro sem diferença que se note num cenário calmo =====
  window.aeroFps = window.aeroLeve ? 30 : 60;
  window.setFpsAero = function (v) {
    v = Math.round(Number(v)); if (!(v > 0)) v = 60; v = Math.max(10, Math.min(200, v));
    window.aeroFps = v;
    try { localStorage.setItem('calc-aero-fps', String(v)); } catch (e) {}
    var s = $('fpsSel'); if (s) s.value = String(v);
  };
  (function () { var v = null; try { v = localStorage.getItem('calc-aero-fps'); } catch (e) {} if (v) window.aeroFps = Math.max(10, Math.min(200, Number(v) || 60));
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
    var antigo = null, e = null, m = null;
    try { antigo = localStorage.getItem('calc-theme'); e = localStorage.getItem('calc-estilo'); m = localStorage.getItem('calc-modo'); } catch (x) {}
    if (antigo !== null) setTheme(antigo);   // converte o formato antigo e apaga calc-theme
    else {
      tema.estilo = ESTILOS.indexOf(e) >= 0 ? e : 'material';
      tema.modo = ['claro', 'escuro', 'sistema'].indexOf(m) >= 0 ? m : 'escuro';
      aplicaTema();
    }
    var a; try { a = localStorage.getItem('calc-accent'); } catch (e) {}
    setAccent(a);
  })();

