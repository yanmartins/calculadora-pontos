  // diferença entre o que as batidas somam e o que o Ícarus contou (normais + extras), em minutos; 0 se não dá para comparar
  // (dia aberto, batidas ímpares, abono/atestado, falta ou abono da empresa: nesses o Ícarus soma minutos que não são batida).
  // Fim de semana só acusa quando o Ícarus contou a menos (no DSR a hora extra pode entrar em dobro).
  function espIcarusDiff(dy) {
    var n = dy.t.length; if (!n || n % 2 || dy.d >= toStr(new Date()) || dy.ab || dy.falta || regraDia(dy.d).abono) return 0;
    var mins = dy.t.map(parseTime), trab = 0;
    for (var i = 1; i < n; i += 2) trab += mins[i] - mins[i - 1];
    var diff = trab - ((dy.w || 0) + (dy.e || 0)), tol = Math.max(10, REGRA.tolMax - REGRA.jornada), dow = fromStr(dy.d).getDay();
    if (Math.abs(diff) <= tol || ((dow === 0 || dow === 6) && diff < 0)) return 0;
    return diff;
  }
  // quanto o Ícarus deixou de contar no período atual (só dias até "ate", se dado): { min, n }
  function icarusFalta(ate) {
    var r = { min: 0, n: 0 };
    if (!espelho || !espelho.days || espelho.ini !== toStr(getCurrentPeriod().inicio)) return r;
    espelho.days.forEach(function (dy) { if (ate && dy.d > ate) return; var df = espIcarusDiff(dy); if (df > 0) { r.min += df; r.n++; } });
    return r;
  }
  // abono (seu ou da empresa) num dia que já está no saldo, mas que o RH ainda não lançou no Ícarus: o espelho do dia
  // não tem marca de abono e ainda conta faltante. Devolve quanto o saldo vai subir quando lançarem (0 = lançado ou sem dados)
  function abonoNaoLancado(ds, minutos) {
    if (!espelho || !espelho.days) return 0;
    var dy = null; espelho.days.forEach(function (x) { if (x.d === ds) dy = x; });
    if (!dy || dy.ab || dy.falta || !(dy.f > 0)) return 0;
    var feito = (dy.w || 0) + minutos;   // trabalhado + abono: dentro da tolerância o dia vale a jornada inteira
    return feito >= REGRA.tolMin ? dy.f : Math.min(minutos, dy.f);
  }
  // abonos (seus parciais e os da empresa) do período atual, até o dia do saldo, que o RH ainda não lançou: [{ d, ab, min }]
  function abonosNaoLancados(ate) {
    var out = [], ini = toStr(getCurrentPeriod().inicio), dias = {};
    abonos.forEach(function (a) { if (a && a.tipo === 'parcial') dias[a.date] = a.minutos; });
    Object.keys(ABONOS_EMPRESA).forEach(function (d) { dias[d] = ABONOS_EMPRESA[d].minutos; });
    Object.keys(dias).sort().forEach(function (d) {
      if (d < ini || (ate && d > ate)) return;
      var nl = abonoNaoLancado(d, dias[d]); if (nl) out.push({ d: d, ab: dias[d], min: nl });
    });
    return out;
  }
  // correção do saldo do Ícarus: o que ele deixou de contar + abonos que o RH ainda não lançou
  function saldoCorrecao() {
    var f = icarusFalta(saldoIcarusDate), nl = abonosNaoLancados(saldoIcarusDate);
    return { falta: f, nl: nl, min: f.min + nl.reduce(function (t, a) { return t + a.min; }, 0) };
  }
  // saldo do campo = saldo cru do Ícarus + a correção; reaplica quando o espelho muda (ex.: o RH lançou o abono)
  function saldoCertoAplica() {
    var el = $('saldoIcarus');
    if (saldoIcarusOrig == null || !el || document.activeElement === el) return;
    var v = fmtSaldoDp(saldoIcarusOrig + saldoCorrecao().min);
    if (el.value !== v) { el.value = v; if (window.renderProjection) setTimeout(renderProjection, 0); }
  }
  // inconsistências: Ícarus calculou diferente das batidas, almoço curto, batidas ímpares, jornada sem intervalo/excessiva, interjornada curta, falta
  function espelhoIssues(days) {
    var todayStr = toStr(new Date()), out = [];
    function add(dy, txt, err) { out.push({ d: dy.d, dw: dy.dw, txt: txt, err: !!err }); }
    days.forEach(function (dy) {
      var n = dy.t.length, closed = dy.d < todayStr;
      if (!n) { if (dy.falta) add(dy, 'Falta injustificada', true); return; }
      var mins = dy.t.map(parseTime);
      if (closed && n % 2 === 1) add(dy, 'Batidas &iacute;mpares (<b>' + n + '</b>) &mdash; falta uma marca&ccedil;&atilde;o', true);
      if (n >= 3 && mins[2] - mins[1] < 30) add(dy, 'Almo&ccedil;o de <b>' + fmtDur(mins[2] - mins[1]) + '</b> (m&iacute;nimo 0:30)');
      if (closed && n === 2 && mins[1] - mins[0] > REGRA.almocoApos) add(dy, 'Jornada de <b>' + fmtDur(mins[1] - mins[0]) + '</b> sem intervalo');
      var trab = 0;
      for (var i = 1; i < n; i += 2) trab += mins[i] - mins[i - 1];
      var dIc = espIcarusDiff(dy);
      if (dIc) add(dy, '&Iacute;carus contou <b>' + fmtDur((dy.w || 0) + (dy.e || 0)) + '</b>, mas as batidas somam <b>' + fmtDur(trab) + '</b> &mdash; ' +
        (dIc > 0 ? '<b>' + fmtDur(dIc) + '</b> a menos no saldo; pe&ccedil;a ajuste ao RH' : '<b>' + fmtDur(-dIc) + '</b> a mais no saldo'), true);
      var abE = regraDia(dy.d).abono ? regraDia(dy.d).abono.minutos : 0;
      abonos.forEach(function (a) { if (a.tipo === 'parcial' && a.date === dy.d) abE = abE || a.minutos; });
      var abNL = closed && abE ? abonoNaoLancado(dy.d, abE) : 0;
      if (abNL) add(dy, 'Abono de <b>' + fmtDur(abE) + '</b> ainda n&atilde;o lan&ccedil;ado pelo RH &mdash; o &Iacute;carus conta <b>' + fmtDur(dy.f) + '</b> faltando; quando lan&ccedil;arem, o saldo sobe <b>+' + fmtDur(abNL) + '</b>' + (abNL > abE ? ' (a toler&acirc;ncia completa o dia)' : ''));
      var rdE = regraDia(dy.d), maxDia = REGRA.maxDia; // jornada + 2h extras (CLT art. 59): 10h
      if (rdE.abono && closed && trab > rdE.maxDia + 10) add(dy, rdE.abono.nome + ': <b>' + fmtDur(trab) + '</b> trabalhadas, mas o dia n&atilde;o tem hora extra (o que passa de ' + fmtDur(rdE.maxDia) + ' s&oacute; reduz o abono)');
      else if (trab > maxDia) add(dy, 'Jornada de <b>' + fmtDur(trab) + '</b> (acima de ' + fmtDur(maxDia) + ')');
    });
    // interjornada: dias consecutivos (lista vem do mais recente para o mais antigo)
    for (var k = 0; k < days.length - 1; k++) {
      var cur = days[k], prev = days[k + 1];
      if (!cur.t.length || prev.t.length < 2 || prev.t.length % 2) continue;
      var nx = fromStr(prev.d); nx.setDate(nx.getDate() + 1);
      if (toStr(nx) !== cur.d) continue;
      var rest = 1440 - parseTime(prev.t[prev.t.length - 1]) + parseTime(cur.t[0]);
      if (rest < 660) add(cur, 'Interjornada de <b>' + fmtDur(rest) + '</b> (m&iacute;nimo 11:00)');
    }
    out.sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : (b.err - a.err); });
    return out;
  }
  function renderEspelho() {
    var mEl = $('espelhoMetrics'), lEl = $('espelhoList');
    if (!mEl) return;
    function tile(v, l, c) { return '<div class="cal-stat"><div class="cal-stat-val ' + (c || '') + '">' + v + '</div><div class="cal-stat-lbl">' + l + '</div></div>'; }
    var days = (espelho && espelho.days) || [];
    if (!days.length) {
      setHTML(mEl, '<div class="empty-hint">Sem dados ainda — conecte o &Iacute;carus e toque em Atualizar.</div>');
      setHTML($('espelhoCharts'), '');
      setHTML(lEl, '<div class="board-empty">Nenhuma batida carregada</div>');
      setHTML($('espelhoIssues'), '');
      return;
    }
    var m = espelhoMetrics(days);
    setHTML(mEl,
      tile(m.ent != null ? chCu('espEnt', m.ent, 'time') : '--:--', 'Entrada m&eacute;dia', '') +
      tile(m.sai != null ? chCu('espSai', m.sai, 'time') : '--:--', 'Sa&iacute;da m&eacute;dia', '') +
      tile(m.alm != null ? chCu('espAlm', m.alm, 'dur') : '--:--', 'Almo&ccedil;o m&eacute;dio', '') +
      tile(m.trab != null ? chCu('espTrab', m.trab, 'dur') : '--:--', 'Trabalhado/dia', 'accent-c') +
      tile(chCu('espN', m.n, 'int'), 'Dias com registro no per&iacute;odo', 'positive'));
    chCount(mEl);
    renderEspelhoCharts(days, m);
    var issues = espelhoIssues(days), byDay = {};
    var icFalta = 0, icDias = 0;
    days.forEach(function (dy) { var df = espIcarusDiff(dy); if (df > 0) { icFalta += df; icDias++; } });
    issues.forEach(function (it) { (byDay[it.d] = byDay[it.d] || []).push(it); });
    setHTML($('espelhoIssues'), !issues.length
      ? '<div class="esp-issues-ok"><span class="ms" aria-hidden="true">check_circle</span>Nenhuma inconsist&ecirc;ncia no per&iacute;odo</div>'
      : '<div class="esp-issues-head"><span class="ms" aria-hidden="true">warning</span>Inconsist&ecirc;ncias <span class="esp-issues-count">' + issues.length + '</span></div>' +
        (icFalta > 0 ? '<div class="esp-ic-alerta" role="alert"><span class="ms" aria-hidden="true">warning</span><span>O &Iacute;carus deixou de contar <b>' + fmtDur(icFalta) + '</b> neste per&iacute;odo (' + icDias + ' dia' + (icDias > 1 ? 's' : '') + '). O saldo dele est&aacute; menor do que as suas batidas: confira e pe&ccedil;a ajuste ao RH.</span></div>' : '') +
        '<ul class="esp-issue-list">' + issues.map(function (it) {
          return '<li class="esp-issue' + (it.err ? ' err' : '') + '"><span class="esp-issue-dia">' + fmtDateBr(it.d) + ' <small>' + (it.dw || '') + '</small></span><span class="esp-issue-txt">' + it.txt + '</span></li>';
        }).join('') + '</ul>');
    var html = '<div class="esp-scroll"><table class="esp-table"><thead><tr>' +
      '<th scope="col">Dia</th><th scope="col">Batidas</th><th scope="col">Trabalhado</th><th scope="col">Devido</th><th scope="col">Intervalo</th></tr></thead><tbody>';
    days.forEach(function (dy) {
      var dow = fromStr(dy.d).getDay(), weekend = dow === 0 || dow === 6;
      var itv = dy.t.length >= 3 ? espelhoInterval(dy.t) : 0, dev = dy.f || 0;
      var cls = '', bat;
      if (dy.t.length) {                       // dia com batidas
        bat = dy.t.join(' ');
      } else if (dy.falta) {                    // falta injustificada
        cls = ' class="esp-tr-falta"'; bat = '<span class="esp-tag esp-tag-falta">Falta</span>';
      } else if (dy.ab || /abon|atest|f[e\u00e9]ri|afast|licen|folga|feriad/i.test(dy.re)) {
        var mot = (dy.abn || []).map(function (a) { return a.m; }).join(', ');
        cls = ' class="esp-tr-abono"'; bat = '<span class="esp-tag esp-tag-abono">' + (mot || dy.re || 'Abonado') + '</span>';
      } else if (weekend) {                     // s\u00e1bado/domingo sem batida
        cls = ' class="esp-tr-descanso"'; bat = '<span class="esp-tag esp-tag-descanso">Descanso</span>';
      } else {                                  // feriado/dia vazio
        bat = '<span class="esp-tag esp-tag-descanso">' + (dy.re && dy.re !== 'Nenhum ponto' ? dy.re : '\u2014') + '</span>';
      }
      var showNums = dy.t.length > 0;
      var he = dy.e || 0, trabTot = dy.w + he;
      var dIcT = espIcarusDiff(dy);
      var trabCell = showNums && (dy.w || dIcT)
        ? '<span class="esp-trab' + (he > 0 ? ' esp-has-he' : '') + (dIcT ? ' esp-ic-dif' : '') + '"' +
          (dIcT ? ' title="\u00cdcarus: ' + fmtDur(trabTot) + ' \u00b7 batidas: ' + fmtDur(trabTot + dIcT) + '"' : he > 0 ? ' title="' + fmtDur(dy.w) + ' + ' + fmtDur(he) + ' HE"' : '') + '>' +
          fmtDur(trabTot) + (dIcT ? ' <small>(' + fmtDur(trabTot + dIcT) + ')</small>' : '') + '</span>'
        : '\u2014';
      html += '<tr' + cls + '>' +
        '<td class="esp-td-dia">' + fmtDateBr(dy.d) + ' <small>' + (dy.dw || '') + '</small>' + espWarn(byDay[dy.d]) + espAbono(dy.abn) + '</td>' +
        '<td class="esp-td-bat">' + bat + '</td>' +
        '<td class="esp-td-num">' + trabCell + '</td>' +
        '<td class="esp-td-num' + (showNums && dev > 0 ? ' negative' : '') + '">' + (showNums && dev > 0 ? fmtDur(dev) : '\u2014') + '</td>' +
        '<td class="esp-td-num">' + (itv > 0 ? fmtDur(itv) : '\u2014') + '</td></tr>';
    });
    html += '</tbody></table></div>';
    setHTML(lEl, html);
    render();   // alerta do Ícarus na bolha do topo e saldo certo no Panorama
    function espAbono(list) {
      if (!list || !list.length) return '';
      var tip = list.map(function (a) { return a.m + ' \u00b7 ' + (a.min ? fmtDur(a.min) : 'dia todo'); }).join(' \u2022 ');
      return '<span class="ms esp-abono-ico" title="' + tip + '" aria-label="Abono: ' + tip + '">medical_services</span>';
    }
    function espWarn(list) {
      if (!list) return '';
      var tip = list.map(function (it) { return it.txt.replace(/<[^>]+>/g, ''); }).join(' \u2022 ');
      var err = list.some(function (it) { return it.err; });
      return '<span class="ms esp-warn' + (err ? ' err' : '') + '" title="' + tip + '" aria-label="' + tip + '">warning</span>';
    }
  }
  // motivo e tempo dos abonos (só GET): detalha apenas os dias que o espelho marca com abono/ajuste
  // gráficos do espelho: trabalhado por dia (barras, período inteiro) e entrada → saída (halteres, dias fechados)
  function renderEspelhoCharts(days, m) {
    var porDia = {}, ini = espelho && espelho.ini ? fromStr(espelho.ini) : espelhoPeriod().inicio, hoje = toStr(new Date()), bars = [], rows = [], i = 0;
    days.forEach(function (dy) { porDia[dy.d] = dy; });
    // período 26 → 25 a partir do início dos dados carregados (a navegação pode estar em outro período até o sync)
    var per = { inicio: ini, fim: new Date(ini.getFullYear(), ini.getMonth() + 1, 25) };
    var jorn = REGRA.jornada;
    for (var d = new Date(per.inicio); d <= per.fim; d = addDays(d, 1), i++) {
      var ds = toStr(d), dy = porDia[ds], wk = isWeekend(d), lbl = ds.slice(8);
      var nome = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'][d.getDay()] + ' ' + fmtDateBr(ds);
      if (wk && !(dy && dy.t.length)) continue; // fim de semana sem batida não entra
      var it = { v: 0, l: lbl };
      if (!dy) { it.cls = ds >= hoje ? 'fut' : 'off'; it.t = nome + ' &middot; ' + (ds >= hoje ? 'ainda n&atilde;o chegou' : 'sem dados'); }
      else if (dy.falta) { it.cls = 'falta'; it.t = nome + ' &middot; <b>falta</b>'; }
      else if (!dy.t.length) {
        var ab = dy.ab || /abon|atest|f[eé]ri|afast|licen|folga/i.test(dy.re);
        it.cls = ab ? 'abono' : 'off';
        it.t = nome + ' &middot; ' + (((dy.abn || []).map(function (a) { return a.m; }).join(', ')) || dy.re || 'sem batida');
      } else {
        var tot = (dy.w || 0) + (dy.e || 0), aberto = dy.t.length % 2 === 1;
        it.v = tot;
        if (aberto) it.cls = 'open';
        else if (dy.e > 0) { it.cls = 'he'; it.st = '--b:' + Math.round(dy.w / tot * 100) + '%'; }
        else if (dy.f > 0) it.cls = 'short';
        it.t = nome + ' &middot; <b>' + fmtDur(tot) + '</b>' + (aberto ? '<small>dia em andamento</small>' : '') +
          (dy.e > 0 ? '<small>' + fmtDur(dy.e) + ' de hora extra</small>' : '') + (!aberto && dy.f > 0 ? '<small>faltaram ' + fmtDur(dy.f) + '</small>' : '');
        // halteres: só dias fechados (número par de batidas); o dia aberto ainda não tem saída
        if (!aberto && dy.t.length >= 2)
          rows.push({ a: parseTime(dy.t[0]), b: parseTime(dy.t[dy.t.length - 1]), l: lbl + ' <small>' + (dy.dw || '').slice(0, 3) + '</small>',
            t: nome + ' &middot; <b>' + dy.t[0] + ' &rarr; ' + dy.t[dy.t.length - 1] + '</b><small>' + dy.t.join(' ') + '</small>' });
      }
      bars.push(it);
    }
    rows.reverse(); // mais recente em cima, como a tabela
    var html = '<section class="esp-chart"><div class="ch-title">Trabalhado por dia<small>jornada ' + fmtDur(jorn) + '</small></div>' +
      chBars(bars, { ref: jorn, refLbl: fmtDur(jorn), max: jorn + 120, label: 'Horas trabalhadas por dia no período' }) +
      '<div class="ch-legend"><span><i style="--c:var(--ch-1)"></i>Trabalhado</span><span><i style="--c:var(--ch-good)"></i>Hora extra</span>' +
      '<span><i style="--c:var(--ch-warn)"></i>Faltou tempo</span><span><i style="--c:var(--ch-bad)"></i>Falta</span><span><i style="--c:var(--ch-5)"></i>Abono/atestado</span></div></section>';
    html += '<section class="esp-chart"><div class="ch-title">Entrada e sa&iacute;da<small>m&eacute;dia ' + (m.ent != null ? fmtTime(m.ent) : '--') + ' &rarr; ' + (m.sai != null ? fmtTime(m.sai) : '--') + '</small></div>' +
      (rows.length ? chDumbbell(rows, { refs: [{ v: m.ent, cls: 'ent' }, { v: m.sai, cls: 'sai' }], label: 'Horário de entrada e saída por dia' }) +
        '<div class="ch-legend"><span><i style="--c:var(--ch-3)"></i>Entrada</span><span><i style="--c:var(--ch-2)"></i>Sa&iacute;da</span><span><i class="ln" style="--c:var(--text-2)"></i>M&eacute;dias</span></div>'
        : '<div class="empty-hint">Nenhum dia fechado ainda neste per&iacute;odo.</div>') + '</section>';
    setHTML($('espelhoCharts'), html);
  }

  function espelhoAbonos() {
    if (!espelho || !icarusAuth || !icarusAuth.token || !icarusAuth.idColaborador) return;
    var alvo = espelho.days.filter(function (dy) { return dy.ab && !dy.abn; }), ref = espelho, id = Number(icarusAuth.idColaborador);
    if (!alvo.length) return;
    Promise.all(alvo.map(function (dy) {
      return icarusGet('/solicitacao/buscarAjustesPorData/' + id + '/' + icarusDateParam(fromStr(dy.d))).then(function (list) {
        var abs = (list || []).filter(function (x) { return x.tipoAjuste === 'ABONO' && String(x.status).toUpperCase() === 'APROVADO' && x.idAjusteAbono; });
        return Promise.all(abs.map(function (x) { return icarusGet('/abonoPonto/' + x.idAjusteAbono); }));
      }).then(function (det) {
        dy.abn = det.map(function (a) {
          var tp = String(a.tipoPeriodoAbono || '').toUpperCase();
          var min = tp.indexOf('DIA') === 0 ? 0 : (hhmmToMin(a.tempoAbonoFormatado) || (a.horaInicio && a.horaFim ? hhmmToMin(a.horaFim) - hhmmToMin(a.horaInicio) : 0));
          return { m: (a.motivoAbono && a.motivoAbono.descricao) || 'Abono', min: min };
        });
      }, function () {}); // falha em um dia não derruba os outros; tenta de novo no próximo sync
    })).then(function () {
      if (espelho !== ref) return; // trocou de período no meio
      try { localStorage.setItem('icarus-espelho', JSON.stringify(espelho)); } catch (e) {}
      renderEspelho();
    });
  }
  window.espelhoSync = function (force) {
    if (espelhoSyncing) return;
    espelhoRenderNav();
    renderEspelho();
    if (!icarusAuth || !icarusAuth.token) { espelhoSetStatus('Conecte sua conta \u00cdcarus para carregar o espelho', 'err'); loginOpen(); return; }
    if (!icarusAuth.idColaborador) { espelhoSetStatus('Informe o ID do colaborador em Conta Ícarus', 'err'); icarusAccount(); return; }
    var per = espelhoPeriod(), ini = toStr(per.inicio);
    if (!force && espelho && espelho.ini === ini && (Date.now() - espelho.at) < 15 * 60 * 1000) { espelhoAbonos(); return; }
    espelhoSyncing = true;
    $('btnIcarusSync').classList.add('spinning');
    espelhoSetStatus('Carregando espelho\u2026', '');
    var hoje = new Date(), fim = per.fim < hoje ? per.fim : hoje;
    fetch(ICARUS_BASE + '/ponto/consultarRegistrosPonto', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + icarusAuth.token },
      body: JSON.stringify({
        idColaborador: Number(icarusAuth.idColaborador),
        dataInicio: ini + 'T00:00:00',
        dataFim: toStr(fim) + 'T23:59:59',
        esconderDiasDescanso: false
      })
    })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('sess\u00e3o expirada \u2014 conecte novamente em Conta Ícarus');
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var days = [];
        ((data && data.pontos) || []).forEach(function (p) {
          var d = icarusDayStr(p); if (!d) return;
          days.push({
            d: d,
            dw: p.diaSemanaAbreviado || '',
            t: icarusPunchTimes(p),
            w: p.minutosNormaisTotais || 0,
            e: p.minutosExtrasTotais || 0,
            f: p.minutoFaltante || 0,
            falta: String(p.falta).toUpperCase() === 'SIM',
            re: (p.registrosEspelho || '').trim(), // rótulo do próprio Ícarus (ex.: "Abono Aprovado")
            ab: !!p.temAbonoOuAjusteRegistrado
          });
        });
        days.sort(function (a, b) { return a.d < b.d ? 1 : -1; });
        var old = {}; ((espelho && espelho.days) || []).forEach(function (o) { if (o.abn) old[o.d] = o.abn; });
        days.forEach(function (dy) { if (dy.ab && old[dy.d]) dy.abn = old[dy.d]; });
        espelho = { at: Date.now(), ini: ini, v: 4, days: days };
        try { localStorage.setItem('icarus-espelho', JSON.stringify(espelho)); } catch (e) {}
        espelhoSetStatus('Atualizado \u00e0s ' + nowTimeStr() + ' \u2014 ' + days.length + ' dia(s)', 'ok'); syncFlash();
        renderEspelho();
        espelhoAbonos();
      })
      .catch(function (e) { espelhoSetStatus('Erro: ' + e.message, 'err'); })
      .finally(function () { espelhoSyncing = false; $('btnIcarusSync').classList.remove('spinning'); });
  };

