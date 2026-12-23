  // ===== PAINÉIS (Configurações e Conta) =====
  // Abrem por cima da tela, ao lado do menu lateral, como o menu de uma TV. Em Configurações, escolher uma seção
  // troca a tela dentro do próprio painel (a seta volta para a lista). Um de cada vez; fecham no X, no Esc, clicando fora, no próprio botão ou trocando de aba.
  var painelAberto = null, painelBotao = null;
  window.abrePainel = function (id, botao, alterna) {
    if (painelAberto === id) { if (alterna) fechaPainel(); return; }
    fechaPainel();
    painelAberto = id; painelBotao = $(botao);
    painelBotao.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('tv-aberto');
    document.querySelector('.app').inert = true;
    var p = $(id); p.hidden = false;
    var f = [].filter.call(p.querySelectorAll(id === 'configPainel' ? '.tv-item' : 'input, button'), function (e) { return e.offsetParent && !(e.type === 'text' && e.value); })[0];
    if (f) f.focus({ preventScroll: true });
  };
  window.fechaPainel = function () {
    if (!painelAberto) return;
    var p = $(painelAberto), b = painelBotao, foco = p.contains(document.activeElement);
    if (foco) document.activeElement.blur();   // aplica o campo que estava sendo editado
    p.hidden = true; painelAberto = painelBotao = null;
    document.documentElement.classList.remove('tv-aberto');
    document.querySelector('.app').inert = false;
    b.setAttribute('aria-expanded', 'false');
    if (foco) b.focus({ preventScroll: true });
  };
  window.openConfig = function () {
    if (painelAberto !== 'configPainel') { cfgPreenche(); cfgTela(null, ''); }
    abrePainel('configPainel', 'cfgBtn', true);
  };
  // telas do painel: null = lista de seções; dir = de que lado a tela entra ('' = sem deslizar)
  var cfgAtual = null;
  function cfgTela(id, dir) {
    cfgAtual = id;
    $('configPainel').setAttribute('data-dir', dir);
    $('cfgLista').hidden = !!id;
    [].forEach.call(document.querySelectorAll('.tv-sec'), function (s) { s.hidden = s.id !== id; });
  }
  window.cfgSecao = function (id) {
    cfgTela(id, 'fwd');
    $(id).querySelector('.tv-corpo').scrollTop = 0;
    $(id).querySelector('.tv-voltar').focus({ preventScroll: true });
  };
  window.cfgVoltar = function () {
    var de = cfgAtual, f = document.activeElement;
    if (f && $(de).contains(f)) f.blur();   // aplica o campo que estava sendo editado
    cfgTela(null, 'back'); $('tab-' + de).focus({ preventScroll: true });
  };
  ['configPainel', 'contaPainel'].forEach(function (id) {
    $(id).addEventListener('mousedown', function (e) { if (e.target === this) { e.preventDefault(); fechaPainel(); } });
  });
  // antes dos outros diálogos (captura): com um deles aberto por cima (ex.: Exportar), o Esc é dele
  document.addEventListener('keydown', function (e) {
    if (!painelAberto) return;
    if (e.key === 'Escape') { if (document.querySelector('.scrim:not(.tv-scrim):not([hidden])')) return; if (painelAberto === 'configPainel' && cfgAtual) cfgVoltar(); else fechaPainel(); return; }
    var it = e.target.closest && e.target.closest('.tv-item'); if (!it) return;
    var its = [].filter.call(document.querySelectorAll('.tv-item'), function (e) { return e.offsetParent; }), i = its.indexOf(it);
    var n = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? its.length - 1 : null;
    if (n == null) return;
    e.preventDefault(); its[(n + its.length) % its.length].focus();
  }, true);
