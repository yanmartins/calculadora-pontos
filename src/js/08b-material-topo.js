  // ===== TOPO E LINHA DO DIA (temas Material e Aero 3D) =====
  // Só eles mostram estes elementos (19-material.css e 19b-aero3d-layout.css); nos outros temas ficam escondidos e nada muda.
  var TITULOS = { banco: 'Banco de horas', calendario: 'Calendário', espelho: 'Espelho', conta: 'Conta Ícarus', config: 'Configurações', bater: 'Bater ponto' };
  function ehAero3d() { return document.documentElement.getAttribute('data-cena') === 'aero3d'; }
  function layoutNovo() { return ehAero3d() || document.documentElement.getAttribute('data-theme') !== 'aero'; }
  function txt(id, s) { var e = $(id); if (e.textContent !== s) e.textContent = s; }
  function primeiraMaiuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // a resposta do dia: a que horas dá para sair, quanto falta, e o que vem depois
  function respostaDoDia(st) {
    var now = nowMins(), hoje = toStr(new Date()), ex = calcExits(st), comp = null, prox = null;
    ex.forEach(function (e) { if (e.id === 'completo') comp = e; });
    if (st.entrada == null || !comp) {
      var folga = isWeekend(new Date()) || getActiveHolidayDates()[hoje] || getAbonoIntegralDates()[hoje] || isInRanges(hoje, ferias) || isInRanges(hoje, atestados);
      return folga ? { lbl: 'Hoje', val: 'Folga', sub: 'Se for trabalhar, registre a entrada', curto: 'Folga' }
        : { lbl: 'Você pode sair às', val: '--:--', sub: 'Registre a entrada para calcular', curto: 'Sem entrada' };
    }
    if (st.saidaReal != null) {
      var dif = st.worked - regraDia(hoje).jornada, vale = tolWork(st.worked) - regraDia(hoje).jornada;
      return { lbl: 'Você saiu às', val: fmtTime(st.saidaReal), fim: true,
        sub: fmtDur(st.worked) + ' trabalhadas' + (vale ? ' · ' + (dif > 0 ? '+' : '−') + fmtDur(Math.abs(dif)) + (dif > 0 ? ' além da jornada' : ' para a jornada') : ' · jornada completa'),
        curto: 'Saiu às ' + fmtTime(st.saidaReal) };
    }
    if (now < comp.exit) {
      var pausa = punchValues().filter(Boolean).length % 2 === 0;
      return { lbl: 'Você pode sair às', val: fmtTime(comp.exit), sub: 'Falta ' + fmtRem(comp.exit - now) + (pausa ? ' · em intervalo' : ' · completa a jornada'),
        curto: 'Saída ' + fmtTime(comp.exit) + ' · falta ' + fmtRem(comp.exit - now) };
    }
    ex.forEach(function (e) { if (!prox && e.exit > now) prox = e; });
    return { lbl: 'Jornada completa desde', val: fmtTime(comp.exit), livre: true,
      sub: 'Você já pode sair' + (prox ? ' · ' + prox.label + ' às ' + fmtTime(prox.exit) + ', em ' + fmtRem(prox.exit - now) : ''), curto: 'Livre desde ' + fmtTime(comp.exit) };
  }
  function renderTopo(st) {
    if (!layoutNovo()) return;
    var h = document.documentElement, d = new Date();
    if (h.getAttribute('data-pagina') !== curPage) h.setAttribute('data-pagina', curPage);
    var dias = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
    var meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    txt('topoTitulo', TITULOS[curPage] || primeiraMaiuscula(dias[d.getDay()]) + ', ' + d.getDate() + ' de ' + meses[d.getMonth()]);
    var r = respostaDoDia(st);
    txt('topoLbl', r.lbl); txt('topoSub', r.sub); txt('topoCurto', r.curto);
    odoSet($('topoVal'), r.val);
    if ($('topoVal').getAttribute('aria-label') !== r.val) $('topoVal').setAttribute('aria-label', r.val);
    $('topo').classList.toggle('livre', !!r.livre); $('topo').classList.toggle('fim', !!r.fim);
    renderLinhaDia(st);
  }

  // Linha do dia: da entrada até a última meta. Trechos de trabalho e de intervalo, o "agora" e as metas à frente;
  // as batidas (os próprios campos editáveis) ficam embaixo, cada uma na altura do seu horário.
  var nBatidas = -1;
  function renderLinhaDia(st) {
    var LINHA_CAMPO = ehAero3d() ? 136 : 116;   // largura do campo, igual à do CSS
    var host = $('diaLinha'), row = $('punchRow'), W = row.clientWidth;
    var v = punchValues(), p = v.map(parseTime), cheias = p.filter(function (m) { return m != null; }).sort(function (a, b) { return a - b; });
    var inputs = punchInputs();
    // batida nova: mola no campo e no topo
    if (nBatidas >= 0 && cheias.length === nBatidas + 1 && !movimentoReduzido()) molaBatida(inputs);
    nBatidas = cheias.length;
    molaVistos = v.slice();
    if (!W) return;   // card recolhido ou outra aba
    var now = nowMins(), fim = st.saidaReal, ex = calcExits(st), tem = st.entrada != null && cheias.length;
    var ini = tem ? cheias[0] : 0, ult = tem ? Math.max(cheias[cheias.length - 1], fim == null ? now : 0) : 1, comp = null;
    ex.forEach(function (e) { ult = Math.max(ult, e.exit); if (e.id === 'completo') comp = e.exit; });
    if (tem && ult - ini < 60) ult = ini + 60;
    function X(m) { return chClamp((m - ini) / (ult - ini), 0, 1) * 100; }
    var html = '<div class="dl-barra">';
    if (tem) {
      for (var i = 0; i < cheias.length; i++) {
        var a = cheias[i], b = i + 1 < cheias.length ? cheias[i + 1] : (fim != null ? null : now), pausa = i % 2 === 1;
        if (b == null || b <= a) continue;
        html += '<i class="dl-seg ' + (pausa ? 'pausa' : 'trab') + '" style="left:' + chN(X(a)) + '%;width:' + chN(X(b) - X(a)) + '%" data-cht="' +
          chA('<b>' + (pausa ? 'Intervalo' : 'Trabalho') + ' ' + fmtTime(a) + '&ndash;' + (i + 1 < cheias.length ? fmtTime(b) : 'agora') + '</b><small>' + fmtDur(b - a) + '</small>') + '"></i>';
      }
      var de = fim != null ? fim : Math.max(now, ini);
      if (fim == null && comp > de) html += '<i class="dl-seg falta" style="left:' + chN(X(de)) + '%;width:' + chN(X(comp) - X(de)) + '%" data-cht="' + chA('<b>Falta ' + fmtDur(comp - de) + '</b><small>at&eacute; completar a jornada, &agrave;s ' + fmtTime(comp) + '</small>') + '"></i>';
      ex.forEach(function (e) {
        var ok = e.exit <= (fim != null ? fim : now);
        html += '<b class="dl-meta' + (ok ? ' ok' : '') + '" data-color="' + e.color + '" style="left:' + chN(X(e.exit)) + '%" data-cht="' + chA('<b>' + e.label + ' ' + fmtTime(e.exit) + '</b><small>' + e.desc + '</small>') + '"></b>';
      });
      if (fim == null && now >= ini) html += '<span class="dl-agora" style="left:' + chN(X(now)) + '%"><em>agora</em></span>';
    }
    setHTML(host, html + '</div>');

    // posição dos campos: a do horário; os vazios ficam repartidos entre a última batida e a saída prevista
    if (row.contains(document.activeElement)) return;   // digitando: o campo não foge do cursor
    var n = p.length, util = W - LINHA_CAMPO, pos = [], k;
    for (k = 0; k < n; k++) pos[k] = tem && p[k] != null ? X(p[k]) / 100 * util : null;
    if (!tem) for (k = 0; k < n; k++) pos[k] = util * k / (n - 1);
    else {
      if (pos[n - 1] == null) pos[n - 1] = X(comp != null ? Math.max(comp, fim == null ? now : 0) : ult) / 100 * util;
      for (k = 0; k < n; k++) if (pos[k] == null) {
        var j = k; while (pos[j] == null) j++;
        pos[k] = pos[k - 1] + (pos[j] - pos[k - 1]) / (j - k + 1);
      }
    }
    var min = LINHA_CAMPO + 6, cabe = (n - 1) * min <= util;
    row.classList.toggle('dl-solta', !cabe);   // intervalos demais para uma linha: os campos quebram em linhas
    if (!cabe) return;
    for (k = 1; k < n; k++) pos[k] = Math.max(pos[k], pos[k - 1] + min);
    pos[n - 1] = Math.min(pos[n - 1], util);
    for (k = n - 2; k >= 0; k--) pos[k] = Math.min(pos[k], pos[k + 1] - min);
    inputs.forEach(function (inp, q) {
      var x = Math.round(pos[q]) + 'px', el = inp.parentNode;
      if (el.style.getPropertyValue('--x') !== x) el.style.setProperty('--x', x);
    });
  }
  var MOLA = 'linear(0, .36 9%, .86 19%, 1.12 28%, 1.17 34%, 1.09 46%, .99 58%, .97 66%, 1 82%, 1)', molaVistos = [];
  function molaBatida(inputs) {
    if (!document.body.animate) return;
    inputs.forEach(function (inp, i) {
      if (!inp.value || molaVistos.indexOf(inp.value) >= 0) return;
      try { inp.parentNode.animate([{ transform: 'scale(.72)', borderRadius: '40px' }, { transform: 'none' }], { duration: 750, easing: MOLA }); } catch (e) {}
    });
    try { $('topoForma').animate(ehAero3d() ? [{ transform: 'scale(.8)' }, { transform: 'none' }] : [{ transform: 'rotate(0) scale(.8)' }, { transform: 'rotate(80deg) scale(1)' }], { duration: 1100, easing: MOLA }); } catch (e) {}
  }
  // trocar de tema e redimensionar atualizam o topo na hora (sem esperar o segundo)
  new MutationObserver(function () { render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', function () { if (layoutNovo()) renderLinhaDia(getState()); });
