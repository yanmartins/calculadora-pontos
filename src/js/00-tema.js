  var $ = function (id) { return document.getElementById(id); };

  // ===== THEME =====
  // O tema Aero é o clássico: data-theme="aero" mais data-aero="classico" (os seletores de
  // 17-tema-aero-classico.css e o cenário 23b dependem dos dois). "aero-classico", de versões
  // anteriores, vira "aero".
  window.setTheme = function (t) {
    if (t === 'aero-classico') t = 'aero';
    document.documentElement.setAttribute('data-theme', t);
    if (t === 'aero') document.documentElement.setAttribute('data-aero', 'classico');
    else document.documentElement.removeAttribute('data-aero');
    document.querySelectorAll('.theme-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-theme-val') === t);
    });
    try { localStorage.setItem('calc-theme', t); } catch (e) {}
    syncThemeColor();
  };
  // cor-tema (paleta); alto contraste ignora e mantém a própria paleta
  var ACCENTS = ['teal', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'rainbow'];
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
  // ===== AERO: as borboletas podem ser desligadas (classe aero-sem-* no <html>, lida pelo cenário) =====
  var CENA = ['borboletas'];
  function aplicaCena(off) {
    CENA.forEach(function (k) { document.documentElement.classList.toggle('aero-sem-' + k, off.indexOf(k) >= 0); });
    document.querySelectorAll('.cena-btn').forEach(function (b) {
      var on = off.indexOf(b.getAttribute('data-cena')) < 0;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
      b.title = on ? 'Ligado — clique para desligar' : 'Desligado — clique para ligar';
    });
  }
  // só valem nomes conhecidos (sobras de versões antigas, como "agua" e "peixes", são ignoradas)
  function cenaOff() { var v = ''; try { v = localStorage.getItem('calc-aero-cena-off') || ''; } catch (e) {} return v ? v.split(',').filter(function (k) { return CENA.indexOf(k) >= 0; }) : []; }
  window.toggleCenaAero = function (k) {
    var off = cenaOff(), i = off.indexOf(k);
    if (i >= 0) off.splice(i, 1); else off.push(k);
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

