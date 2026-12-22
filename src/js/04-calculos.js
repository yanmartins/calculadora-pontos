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
  // durações na tela seguem Preferências → Formato das horas (8:10, 8h10 ou 8,17h); campos editáveis usam sempre 8:10
  function fmtDurDp(m) { var a=Math.abs(Math.round(m)); return Math.floor(a/60)+':'+String(a%60).padStart(2,'0'); }
  function fmtDur(m) {
    var f=pref('fmtHoras'), a=Math.abs(Math.round(m));
    if(f==='h') return Math.floor(a/60)+'h'+String(a%60).padStart(2,'0');
    if(f==='dec') return (a/60).toFixed(2).replace('.',',')+'h';
    return fmtDurDp(a);
  }
  function fmtSaldo(m) { return (m<0?'-':'+')+fmtDur(m); }
  function fmtSaldoDp(m) { return (m<0?'-':'+')+fmtDurDp(m); }
  function parseSaldo(s) {
    if(!s||!s.trim()) return null;
    s=s.trim(); var neg=s.charAt(0)==='-'; var clean=s.replace(/^[+-]/,'');
    var p=clean.replace(/h/i,':').split(':'); if(p.length!==2) return null;
    var t=(parseInt(p[0])||0)*60+(parseInt(p[1])||0);
    return neg?-t:t;
  }
  function fmtRem(mins) { if(mins<=0) return 'LIVRE'; var h=Math.floor(mins/60),m=mins%60; return h===0?m+'min':h+'h'+String(m).padStart(2,'0'); }
  function nowTimeStr() { var d=new Date(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  // intervalos já fechados; enquanto não houver nenhum, vale a estimativa (ou o intervalo em curso, se maior)
  function plannedLunch() {
    var s=punchSummary(nowMins());
    if(s&&s.closedBreaks>0) return s.closedBreaks;
    return Math.max(pref('almocoPrev'), s?s.breaks:0);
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
      diasRest:cal.diasRest, abonoMinutos:cal.abonoMinutos, abonoPend:cal.abonoPend
    };
  }

  // ===== CALCULATIONS =====
  // saída de hoje no plano da Projeção. O render roda a cada segundo: guarda o resultado e só refaz quando
  // saldo, entrada ou almoço mudam, quando a Projeção é redesenhada (mudou o plano) ou a cada 30 s
  var zerarCache = null;
  function metaZerar(st) {
    var k = st.saldoIcarus + '|' + st.entrada + '|' + st.almoco + '|' + toStr(new Date()), agora = Date.now();
    if (zerarCache && zerarCache.k === k && agora - zerarCache.t < 30000) return zerarCache.v;
    var v = null, bank = calcBank(st), proj = bank && calcProjection(bank, true);
    if (proj) proj.dayConfigs.forEach(function (dc, i) {
      if (dc.date !== proj.todayStr || dc.saida == null || v) return;
      var alvo = parseSaldo($('projAlvo').value) || 0, w = Math.max(0, dc.saida - dc.entrada - dc.almoco);
      v = { id:'zerar', label: alvo === 0 ? 'Zerar banco' : 'Alvo do banco', desc: fmtHoras(w) + ' no plano da Proje\u00e7\u00e3o',
            color:'blue', mins:w, exit:dc.saida, noLunch:false };
    });
    zerarCache = { k:k, t:agora, v:v };
    return v;
  }
  function calcExits(st) {
    if (st.entrada == null) return [];
    var zr = metaZerar(st);
    var out = getTargets().map(function (t) {
      if (t.saida != null) {   // meta por horário de saída: horas feitas até lá (sem o almoço, se a jornada passa de 6h)
        var bruto = t.saida - st.entrada, liq = bruto - st.almoco, semAlm = liq <= REGRA.almocoApos;
        var feito = semAlm ? Math.min(bruto, REGRA.almocoApos) : liq;
        if (bruto <= 0) return null;
        return { id:t.id, label:t.label, desc:fmtHoras(Math.max(0, feito))+' feitas', color:t.color, mins:feito, exit:t.saida, custom:t.custom, noLunch:semAlm };
      }
      var noLunch = t.mins <= REGRA.almocoApos;
      return { id:t.id, label:t.label, desc:t.desc, color:t.color, mins:t.mins, exit:st.entrada+t.mins+(noLunch?0:st.almoco), custom:t.custom, noLunch:noLunch };
    }).filter(Boolean);
    // a saída do plano cai no horário de uma meta que já existe (ex.: Completo com "Priorizar 7:50"): marca a meta em vez de repetir a linha
    if (zr) { var igual = null; out.forEach(function (e) { if (!igual && e.exit === zr.exit) igual = e; }); if (igual) igual.zerar = true; else out.push(zr); }
    return out.sort(function (a, b) { return a.exit - b.exit; });
  }
  function calcBank(st) {
    if (st.saldoIcarus == null || !st.diasUteis) return null;
    var dr = st.diasRest; if (dr <= 0) return null;
    var saldoPos = st.saldoIcarus + (st.abonoPend||0);   // + abonos parciais de depois do dia do saldo (os de antes já estão nele)
    var margemPlr = saldoPos - plrLimit(), plrPorDia = margemPlr / dr;
    return {diasRest:dr,saldoPos:saldoPos,margemPlr:margemPlr,plrPorDia:plrPorDia};
  }
  // o saldo do Ícarus é naturalmente "de ontem"; está defasado se houver dia ÚTIL completo depois dele
  function saldoDefasado() {
    if (!saldoIcarusDate) return false;
    var hd = getActiveHolidayDates(), hoje = toStr(new Date());
    for (var d = addDays(fromStr(saldoIcarusDate), 1); toStr(d) < hoje; d = addDays(d, 1))
      if (!isWeekend(d) && !hd[toStr(d)]) return true;
    return false;
  }

