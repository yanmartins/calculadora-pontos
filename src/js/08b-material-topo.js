  // ===== TOPO (todos os temas) =====
  // Mesmo layout em todos: 19-material.css no Material, 19b-aero-layout.css nos temas Aero (clássico, Resort e Aero 3D).
  var TITULOS = { banco: 'Banco de horas', calendario: 'Calendário', espelho: 'Espelho', bater: 'Bater ponto' };
  function ehAero() { return document.documentElement.getAttribute('data-theme') === 'aero'; }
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
  // com menu lateral, bater ponto é o ícone do topo dele e sincronizar, configurações e conta ficam no fim
  var telaLarga = matchMedia('(min-width: 840px)');
  function posicionaAcoes() {
    var a = $('acoesApp'), lado = telaLarga.matches, casa = lado ? $('bottomNav') : $('headerFloats');
    if (a.parentNode === casa) return;
    casa.appendChild(a); (lado ? casa : a).prepend($('baterBtn'));
  }
  var tique = 0, tiqueVisto = null;
  function renderTopo(st) {
    posicionaAcoes();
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
    // a forma do relógio anda um dentinho por segundo (ou por minuto, sem os segundos), como um ponteiro;
    // depois da saída ela descansa
    var t = pref('segundos') ? d.getSeconds() : d.getMinutes();
    if (t !== tiqueVisto && !r.fim) { tiqueVisto = t; $('topoForma').style.setProperty('--tique', ++tique); }
    viuBatidas();
  }

  // batida nova: mola no campo e no topo
  var nBatidas = -1;
  function viuBatidas() {
    var v = punchValues(), n = v.filter(function (x) { return parseTime(x) != null; }).length;
    if (nBatidas >= 0 && n === nBatidas + 1 && !movimentoReduzido()) molaBatida(punchInputs());
    nBatidas = n; molaVistos = v.slice();
  }
  var MOLA = 'linear(0, .36 9%, .86 19%, 1.12 28%, 1.17 34%, 1.09 46%, .99 58%, .97 66%, 1 82%, 1)', molaVistos = [];
  function molaBatida(inputs) {
    if (!document.body.animate) return;
    inputs.forEach(function (inp, i) {
      if (!inp.value || molaVistos.indexOf(inp.value) >= 0) return;
      try { inp.parentNode.animate([{ transform: 'scale(.72)', borderRadius: '40px' }, { transform: 'none' }], { duration: 750, easing: MOLA }); } catch (e) {}
    });
    try { $('topoForma').animate(ehAero() ? [{ transform: 'scale(.8)' }, { transform: 'none' }] : [{ transform: 'rotate(-120deg) scale(.7)' }, { transform: 'none' }], { duration: 1100, easing: MOLA }); } catch (e) {}
  }
  // trocar de tema e redimensionar atualizam o topo na hora (sem esperar o segundo)
  new MutationObserver(function () { render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
