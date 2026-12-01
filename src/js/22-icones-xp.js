  // ===== ÍCONES XP (tema Aero) =====
  // marca cada ícone da fonte com o próprio nome (data-ic), para o CSS do tema Aero trocar o glifo
  // pelo desenho multicolorido (src/styles/16-icones-xp.css). Vale para ícones criados depois também.
  (function () {
    function marca(el) { var n = el.textContent.trim(); if (el.getAttribute('data-ic') !== n) el.setAttribute('data-ic', n); }
    function varre(root) {
      if (root.nodeType !== 1) return;
      if (root.classList.contains('ms')) marca(root);
      var l = root.getElementsByClassName('ms');
      for (var i = 0; i < l.length; i++) marca(l[i]);
    }
    varre(document.body);
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.target.nodeType === 1 && m.target.classList.contains('ms')) marca(m.target);
        for (var j = 0; j < m.addedNodes.length; j++) varre(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true });
  })();
