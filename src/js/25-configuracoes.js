  // ===== TELA DE CONFIGURAÇÕES =====
  // Controles genéricos ligados às Preferências (00b-prefs.js) pelo atributo data-pref:
  //   .sw[data-pref]            liga/desliga (booleano)
  //   select[data-pref]         valor da lista (data-num = número)
  //   input[data-pref]          data-tipo: dur (h:mm), min (minutos), dia (1..28), hora (hh:mm ou vazio)
  var CFG_LIMITES = {
    jornada: [60, 720], tol: [0, 30], maxDia: [60, 960], almocoApos: [0, 600], almocoPrev: [0, 180], fechamento: [1, 28], plrLim: [0, 6000]
  };
  function cfgLeDur(v) {
    v = String(v || '').trim().replace(',', '.');
    if (!v) return null;
    if (/^\d+(\.\d+)?$/.test(v) && v.indexOf('.') >= 0) return Math.round(parseFloat(v) * 60);   // 8.5 = 8h30
    var m = v.match(/^(\d{1,2})\s*(?:[:h]\s*(\d{1,2})?)?$/i);
    return m ? (+m[1]) * 60 + (+(m[2] || 0)) : null;
  }
  function cfgMostraInput(el) {
    var k = el.getAttribute('data-pref'), t = el.getAttribute('data-tipo'), v = pref(k);
    el.value = t === 'dur' ? fmtDurDp(v) : String(v);
    cfgLimpaErro(el);
  }
  function cfgLeInput(el) {
    var k = el.getAttribute('data-pref'), t = el.getAttribute('data-tipo'), raw = el.value, v;
    if (t === 'hora') { v = raw && parseTime(raw) != null ? raw : ''; }
    else if (t === 'dur') v = cfgLeDur(raw);
    else v = /^\s*\d+\s*$/.test(raw) ? parseInt(raw, 10) : null;
    var lim = CFG_LIMITES[k];
    if (v == null || (lim && (v < lim[0] || v > lim[1]))) return null;
    return v;
  }
  // regras que dependem umas das outras
  function cfgRegrasOk(k, v) {
    var j = k === 'jornada' ? v : pref('jornada'), tol = k === 'tol' ? v : pref('tol'), mx = k === 'maxDia' ? v : pref('maxDia');
    if (mx < j + tol) return 'O limite diário precisa passar da jornada mais a tolerância (' + fmtDurDp(j + tol) + ')';
    return '';
  }
  function cfgErro(el, msg) {
    el.classList.add('cfg-erro'); el.setAttribute('aria-invalid', 'true');
    var row = el.closest('.config-row'), h = row && row.querySelector('.cfg-msg');
    if (!h && row) { h = document.createElement('small'); h.className = 'config-hint cfg-msg'; row.querySelector('.config-label').appendChild(h); }
    if (h) h.textContent = msg;
  }
  function cfgLimpaErro(el) {
    el.classList.remove('cfg-erro'); el.removeAttribute('aria-invalid');
    var row = el.closest('.config-row'), h = row && row.querySelector('.cfg-msg'); if (h) h.remove();
  }

  // escreve o estado atual em todos os controles
  function cfgPreenche() {
    [].forEach.call(document.querySelectorAll('.sw[data-pref]'), function (b) { b.setAttribute('aria-checked', pref(b.getAttribute('data-pref')) ? 'true' : 'false'); });
    [].forEach.call(document.querySelectorAll('select[data-pref]'), function (s) { s.value = String(pref(s.getAttribute('data-pref'))); });
    [].forEach.call(document.querySelectorAll('input[data-pref]'), function (i) { if (document.activeElement !== i) cfgMostraInput(i); });
    var dias = pref('diasTrab');
    [].forEach.call(document.querySelectorAll('.cfg-dia'), function (b) { b.setAttribute('aria-pressed', dias.indexOf(+b.getAttribute('data-dia')) >= 0 ? 'true' : 'false'); });
    cfgMetas();
  }
  // metas que avisam: fixas + personalizadas
  function cfgMetas() {
    var off = pref('notifMetasOff'), el = $('cfgNotifMetas'); if (!el) return;
    setHTML(el, getTargets().map(function (t) {
      return '<label class="cfg-chk"><input type="checkbox" value="' + chA(t.id) + '"' + (off.indexOf(t.id) < 0 ? ' checked' : '') + '> ' + chA(t.label) + '</label>';
    }).join(''));
  }

  // eventos (delegados, a tela é estática)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sw[data-pref]');
    if (b) { var k = b.getAttribute('data-pref'); setPref(k, !pref(k)); return; }
    var d = e.target.closest && e.target.closest('.cfg-dia');
    if (d) {
      var n = +d.getAttribute('data-dia'), dias = pref('diasTrab').slice(), i = dias.indexOf(n);
      if (i >= 0) { if (dias.length === 1) return; dias.splice(i, 1); } else dias.push(n);
      dias.sort(); setPref('diasTrab', dias);
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('select[data-pref]')) { setPref(t.getAttribute('data-pref'), t.hasAttribute('data-num') ? +t.value : t.value); return; }
    if (t.matches('input[data-pref]')) {
      var k = t.getAttribute('data-pref'), v = cfgLeInput(t), lim = CFG_LIMITES[k];
      if (v == null) { cfgErro(t, lim ? 'Valor fora do intervalo (' + (t.getAttribute('data-tipo') === 'dur' ? fmtDurDp(lim[0]) + ' a ' + fmtDurDp(lim[1]) : lim[0] + ' a ' + lim[1]) + ')' : 'Valor inválido'); return; }
      var msg = cfgRegrasOk(k, v); if (msg) { cfgErro(t, msg); return; }
      cfgLimpaErro(t); setPref(k, v); cfgMostraInput(t);
      return;
    }
    if (t.closest('#cfgNotifMetas')) {
      setPref('notifMetasOff', [].filter.call(document.querySelectorAll('#cfgNotifMetas input'), function (c) { return !c.checked; }).map(function (c) { return c.value; }));
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches && e.target.matches('input[data-pref]')) e.target.blur(); });

  // reação às mudanças
  var CFG_REDESENHA = ['fmtHoras', 'jornada', 'tol', 'maxDia', 'almocoApos', 'almocoPrev', 'fechamento', 'diasTrab', 'plrLim', 'aniver'];
  document.addEventListener('prefs', function (e) {
    var k = e.detail;
    if (k === 'fechamento') period = getCurrentPeriod();
    if (k === 'jornada' || k === 'tol' || k === 'fechamento') cfgTextosRegra();
    if (CFG_REDESENHA.indexOf(k) >= 0 || k == null) { zerarCache = null; refreshViews(); }
    if (k === 'segundos') updateClock();
    cfgPreenche();
  });

  // textos fixos da Projeção que citam a regra (piso da tolerância, dia final do período)
  function cfgTextosRegra() {
    var j = REGRA.jornada, piso = REGRA.tolMin, tol = pref('tol'), f = pref('fechamento'), fimTxt = f > 1 ? 'até o dia ' + (f - 1) : 'até o fim do mês';
    var t = $('projPriorTit'); if (t) t.textContent = 'Priorizar ' + fmtDurDp(piso);
    var d = $('projPriorDesc'); if (d) d.textContent = tol
      ? 'Cada dia em ' + fmtDurDp(piso) + ' vale ' + fmtDurDp(j) + ' (' + tol + ' min de graça). Os outros dias ficam mais curtos para compensar.'
      : 'Sem tolerância configurada: a opção não muda o plano.';
    var a = $('projArredLbl'); if (a) a.textContent = 'Completar ' + fmtDurDp(piso);
    var p = $('projProxDesc'); if (p) p.textContent = 'Se não der para zerar ' + fimTxt + ', o saldo negativo passa para o período seguinte. Mostra os próximos dias, saindo no máximo, até o dia em que zera.';
  }

  // ações
  window.cfgRestauraLayout = function () {
    if (!confirm('Restaurar a ordem, a largura e os cards abertos ao padrão? A página vai recarregar.')) return;
    try { localStorage.removeItem('calc-layout'); localStorage.removeItem('calc-cards'); } catch (e) {}
    location.reload();
  };
  window.cfgRegrasPadrao = function () {
    REGRAS_CHAVES.forEach(function (k) { delete _prefs[k]; });
    prefsSalvar();
    [].forEach.call(document.querySelectorAll('#secCfgJornada input[data-pref]'), cfgLimpaErro);
    document.dispatchEvent(new CustomEvent('prefs', { detail: 'fechamento' }));
    document.dispatchEvent(new CustomEvent('prefs', { detail: 'jornada' }));
  };
  window.cfgLimpaCache = function () {
    if (!confirm('Apagar o espelho, os abonos buscados e os aniversariantes salvos? O login do Ícarus continua.')) return;
    ['icarus-espelho', 'icarus-abonos-sync', 'icarus-aniver'].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    location.reload();
  };
  window.cfgApagaTudo = function () {
    var r = prompt('Isso apaga TODOS os dados deste app neste dispositivo (batidas, férias, metas, preferências e o login do Ícarus) e não dá para desfazer.\n\nSe quiser guardar algo, cancele e use Exportar antes.\n\nPara confirmar, digite APAGAR:');
    if (r == null) return;
    if (r.trim().toUpperCase() !== 'APAGAR') { alert('Nada foi apagado.'); return; }
    try {
      Object.keys(localStorage).forEach(function (k) { if (/^(calc-|icarus-)/.test(k)) localStorage.removeItem(k); });
    } catch (e) {}
    try { indexedDB.deleteDatabase('calc-app'); } catch (e) {}
    location.reload();
  };
  window.cfgTestaAviso = function () {
    if (pref('notifSom')) bipe();
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Calculadora de Pontos', { body: 'Teste de aviso', tag: 'calc-teste' }); } catch (e) {}
    } else if (!pref('notifSom')) alert('Ative as notificações ou o som para testar.');
  };
  // Sobre → Novidades: notas da versão atual e anteriores (vêm junto da verificação manual)
  window.cfgNovidades = function (r) {
    var notas = ((r && r.notas) || []).filter(function (n) { return n.v <= updVer.v; }).slice(0, 8);
    $('cfgNovidades').hidden = !notas.length;
    setHTML($('cfgNotas'), notas.map(function (n) { return '<li>' + chA(n.s) + '</li>'; }).join(''));
  };

  // aba inicial
  (function () {
    var a = pref('abaInicial');
    if (a && a !== 'hoje' && document.querySelector('.nav-item[data-page="' + a + '"]')) switchPage(a);
  })();
  cfgTextosRegra();
  cfgPreenche();
