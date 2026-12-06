
  // ===== PAPEL DE PAREDE DO AERO =====
  // "Animado" é o cenário vivo (23-cenario-aero.js). Um papel de parede do XP (25-papeis-xp.js) troca o céu,
  // as nuvens e as colinas pela foto (classe aero-papel no <html>); as borboletas continuam. A grade de
  // miniaturas das Configurações (#papelGrid) é montada aqui.
  (function () {
    var KEY = 'calc-aero-papel', html = document.documentElement, grade = $('papelGrid');
    function acha(id) { for (var i = 0; i < PAPEIS_XP.length; i++) if (PAPEIS_XP[i].id === id) return PAPEIS_XP[i]; return null; }
    function aplica(id) {
      var p = acha(id);
      html.classList.toggle('aero-papel', !!p);
      if (p) html.style.setProperty('--aero-papel', 'url("' + p.img + '")'); else html.style.removeProperty('--aero-papel');
      if (grade) grade.querySelectorAll('.papel-btn').forEach(function (b) {
        var on = b.getAttribute('data-papel') === (p ? p.id : '');
        b.classList.toggle('active', on); b.setAttribute('aria-pressed', on);
      });
    }
    window.setPapelAero = function (id) {
      try { if (acha(id)) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY); } catch (e) {}
      aplica(id);
    };
    if (grade) {
      var h = '<button class="papel-btn papel-animado" data-papel="" title="Animado (céu, nuvens e colinas)" onclick="setPapelAero(\'\')"><i></i><span>Animado</span></button>';
      PAPEIS_XP.forEach(function (p) {
        h += '<button class="papel-btn" data-papel="' + p.id + '" title="' + p.nome + '" onclick="setPapelAero(\'' + p.id + '\')"><i style="background-image:url(&quot;' + p.img + '&quot;)"></i><span>' + p.nome + '</span></button>';
      });
      grade.innerHTML = h;
    }
    var s = ''; try { s = localStorage.getItem(KEY) || ''; } catch (e) {}
    aplica(s);
  })();
