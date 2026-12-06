  // ===== TIME HELPERS =====
  function nowMins() { var d=new Date(); return d.getHours()*60+d.getMinutes(); }
  function nowSecs() { var d=new Date(); return d.getHours()*3600+d.getMinutes()*60+d.getSeconds(); }
  function parseTime(v) { if(!v) return null; var p=v.split(':').map(Number); return p[0]*60+p[1]; }
  function parseDur(s) { // "6:30" -> 390, "6" ou "6.5" -> horas decimais
    if(!s) return null; s=s.trim().replace(',','.');
    if(s.indexOf(':')>=0){ var p=s.split(':'); return (parseInt(p[0])||0)*60+(parseInt(p[1])||0); }
    var n=parseFloat(s); if(isNaN(n)) return null; return Math.round(n*60);
  }
  function fmtTime(m) { if(m==null||isNaN(m)) return '--:--'; var mm=((m%1440)+1440)%1440; return String(Math.floor(mm/60)).padStart(2,'0')+':'+String(mm%60).padStart(2,'0'); }
  function fmtDur(m) { var a=Math.abs(Math.round(m)); return Math.floor(a/60)+':'+String(a%60).padStart(2,'0'); }
  function fmtSaldo(m) { return (m<0?'-':'+')+fmtDur(m); }
  function parseSaldo(s) {
    if(!s||!s.trim()) return null;
    s=s.trim(); var neg=s.charAt(0)==='-'; var clean=s.replace(/^[+-]/,'');
    var p=clean.split(':'); if(p.length!==2) return null;
    var t=(parseInt(p[0])||0)*60+(parseInt(p[1])||0);
    return neg?-t:t;
  }
  function fmtRem(mins) { if(mins<=0) return 'LIVRE'; var h=Math.floor(mins/60),m=mins%60; return h===0?m+'min':h+'h'+String(m).padStart(2,'0'); }
  function nowTimeStr() { var d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  var DEFAULT_LUNCH = 30; // estimativa usada nas previsões até o intervalo real ser batido
  // intervalos já fechados; enquanto não houver nenhum, vale a estimativa (ou o intervalo em curso, se maior)
  function plannedLunch() {
    var s=punchSummary(nowMins());
    if(s&&s.closedBreaks>0) return s.closedBreaks;
    return Math.max(DEFAULT_LUNCH, s?s.breaks:0);
  }

  // ===== GETSTATE =====
  function getState() {
    var cal = calcCalendar(), ps = punchSummary(nowMins());
    return {
      entrada: ps ? ps.entrada : null,
      almoco: plannedLunch(),
      worked: ps ? ps.worked : 0,
      breaks: ps ? ps.breaks : 0,
      saidaReal: ps ? ps.saida : null,
      saldoIcarus: parseSaldo($('saldoIcarus').value),
      diasUteis:cal.diasUteis, diasTrab:cal.diasTrab,
      diasAtest:cal.diasAtest, diasFerias:cal.diasFerias, diasAbono:cal.diasAbono,
      diasRest:cal.diasRest, abonoMinutos:cal.abonoMinutos,
      abonoTrab:cal.abonoTrab, abonoRest:cal.abonoRest, diasTrabAbono:cal.diasTrabAbono
    };
  }

  // ===== CALCULATIONS =====
  function calcExits(st) {
    if (st.entrada == null) return [];
    return getTargets().map(function (t) {
      if (t.saida != null) {   // meta por horário de saída: horas feitas até lá (sem o almoço, se a jornada passa de 6h)
        var bruto = t.saida - st.entrada, liq = bruto - st.almoco, semAlm = liq <= LUNCH_MIN_WORK;
        var feito = semAlm ? Math.min(bruto, LUNCH_MIN_WORK) : liq;
        if (bruto <= 0) return null;
        return { id:t.id, label:t.label, desc:fmtHoras(Math.max(0, feito))+' feitas', color:t.color, mins:feito, exit:t.saida, custom:t.custom, noLunch:semAlm };
      }
      var noLunch = t.mins <= LUNCH_MIN_WORK;
      return { id:t.id, label:t.label, desc:t.desc, color:t.color, mins:t.mins, exit:st.entrada+t.mins+(noLunch?0:st.almoco), custom:t.custom, noLunch:noLunch };
    }).filter(Boolean).sort(function (a, b) { return a.exit - b.exit; });
  }
  // Abono de 48 min do período anterior: o RH só lança no Ícarus alguns dias depois da virada, então até lá o saldo
  // do Ícarus fica sem ele. Dias que valem: o espelho do Ícarus, se estiver carregado para aquele período (dias com
  // batida e sem falta); senão, o calendário (dias úteis fora de feriado, férias, atestado e abono de dia inteiro).
  function abonoAnterior() {
    var p = periodByOffset(-1), ini = toStr(p.inicio), fim = toStr(p.fim), dias = 0, fonte = 'calendário';
    if (espelho && espelho.ini === ini && espelho.days) {
      fonte = 'espelho';
      espelho.days.forEach(function (dy) {
        if (dy.d >= ini && dy.d <= fim && !isWeekend(fromStr(dy.d)) && dy.t.length >= 2 && !dy.falta && regra(dy.d).abono) dias++;
      });
    } else {
      var hd = holidaySetBetween(ini, fim), abInt = {};
      abonos.forEach(function (a) { if (a.tipo === 'integral') abInt[a.date] = true; });
      for (var d = new Date(p.inicio); d <= p.fim; d = addDays(d, 1)) {
        var ds = toStr(d);
        if (!isWeekend(d) && !hd[ds] && !abInt[ds] && !isInRanges(ds, ferias) && !isInRanges(ds, atestados) && regra(ds).abono) dias++;
      }
    }
    var mins = dias * 48, det = abonoAntDetect(mins);
    return { ini: ini, fim: fim, dias: dias, mins: mins, fonte: fonte, pendente: dias > 0 && !(det && det.lancado) };
  }
  // O RH já lançou? Saldo do fim do período anterior (guardado na 1ª vez que foi visto) + extras − faltantes de cada dia
  // do período atual (espelho do Ícarus) é o saldo esperado SEM o abono. Se o saldo real passou disso em pelo menos 60%
  // do abono, ele entrou — seja lançado num dia novo, seja retroativo no período anterior.
  function abonoAntDetect(mins) {
    var k = toStr(period.inicio), base = abonoAntBase[k], saldo = parseSaldo($('saldoIcarus').value), ate = saldoIcarusDate;
    if (base == null || saldo == null || !ate || !mins) return null;
    // sem o espelho do período (saldo digitado à mão, por ex.), compara direto com a base: poucos dias de extra/falta
    // ficam bem abaixo do salto do abono
    var soma = 0;
    if (ate >= k && espelho && espelho.ini === k && espelho.days)
      espelho.days.forEach(function (dy) { if (dy.d >= k && dy.d <= ate) soma += (dy.e || 0) - (dy.f || 0); });
    var dif = saldo - base - soma;
    return { lancado: dif >= mins * 0.6, dif: dif };
  }
  // guarda o saldo do último dia do período anterior (só a primeira leitura: se o RH lançar retroativo, a base não muda)
  function abonoAntGuardarBase(dia, saldo) {
    var k = toStr(period.inicio);
    if (saldo == null || abonoAntBase[k] != null || dia !== toStr(addDays(period.inicio, -1))) return;
    abonoAntBase[k] = saldo;
    var ks = Object.keys(abonoAntBase).sort(); while (ks.length > 3) delete abonoAntBase[ks.shift()];
  }
  // texto do aviso (ícone ao lado do saldo) enquanto o abono do período anterior não entra no Ícarus
  function abonoAntTip(ant) {
    return 'O RH ainda n\u00e3o lan\u00e7ou no \u00cdcarus o abono de ' + fmtDateBr(ant.ini) + ' a ' + fmtDateBr(ant.fim) + ': ' +
      fmtDur(48) + ' \u00d7 ' + ant.dias + ' dias = ' + fmtDur(ant.mins) + ', j\u00e1 somado aqui. ' +
      'Quando ele aparecer no saldo do \u00cdcarus, o app percebe na sincroniza\u00e7\u00e3o e o aviso some.';
  }
  function calcBank(st) {
    if (st.saldoIcarus == null || !st.diasUteis) return null;
    var dr = st.diasRest; if (dr <= 0) return null;
    var ant = abonoAnterior(), abonoAnt = ant.pendente ? ant.mins : 0;
    var abono = st.abonoTrab, saldoPos = st.saldoIcarus + abono + (st.abonoMinutos||0) + abonoAnt;
    var porDia = saldoPos / dr, margemPlr = saldoPos - plrLimit(), plrPorDia = margemPlr / dr;
    var saidaBonus = null;
    if (st.entrada != null) saidaBonus = st.entrada + tolMeta(480 - porDia) + st.almoco;
    return {diasRest:dr,abono:abono,ant:ant,saldoPos:saldoPos,porDia:porDia,margemPlr:margemPlr,plrPorDia:plrPorDia,saidaBonus:saidaBonus};
  }

