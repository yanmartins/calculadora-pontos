  var $ = function (id) { return document.getElementById(id); };

  // ===== THEME =====
  window.setTheme = function (t) {
    document.documentElement.setAttribute('data-theme', t);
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
  // ===== CENÁRIO DO AERO: borboletas, peixes e água podem ser desligados (classe no <html>, lida pelo cenário) =====
  var CENA = ['borboletas', 'peixes', 'agua'];
  function aplicaCena(off) {
    CENA.forEach(function (k) { document.documentElement.classList.toggle('aero-sem-' + k, off.indexOf(k) >= 0); });
    var semAgua = off.indexOf('agua') >= 0;
    document.querySelectorAll('.cena-btn').forEach(function (b) {
      var k = b.getAttribute('data-cena'), on = off.indexOf(k) < 0, bloq = k === 'peixes' && semAgua;
      b.classList.toggle('active', on && !bloq); b.setAttribute('aria-pressed', on && !bloq);
      b.disabled = bloq; b.title = bloq ? 'Os peixes precisam da água' : (on ? 'Ligado — clique para desligar' : 'Desligado — clique para ligar');
    });
  }
  function cenaOff() { var v = ''; try { v = localStorage.getItem('calc-aero-cena-off') || ''; } catch (e) {} return v ? v.split(',') : []; }
  window.toggleCenaAero = function (k) {
    var off = cenaOff(), i = off.indexOf(k);
    if (i >= 0) off.splice(i, 1); else off.push(k);
    try { localStorage.setItem('calc-aero-cena-off', off.join(',')); } catch (e) {}
    aplicaCena(off);
  };
  document.addEventListener('DOMContentLoaded', function () { aplicaCena(cenaOff()); });
  aplicaCena(cenaOff());
  (function () {
    var VALID = ['light', 'dark', 'contrast', 'aero'], s;
    try { s = localStorage.getItem('calc-theme'); } catch (e) {}
    setTheme(VALID.indexOf(s) >= 0 ? s : 'dark'); // temas easter egg antigos caem no dark
    var a; try { a = localStorage.getItem('calc-accent'); } catch (e) {}
    setAccent(a);
  })();

