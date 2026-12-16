  // ===== CONSTANTS =====
  // Jornada de 40h semanais: 8h por dia útil; hora extra a partir das 8h. Tolerância de 10 min (CLT art. 58 §1º):
  // 7h50..8h10 valem 8h. Limite CLT = jornada + 2h extras (art. 59) = 10h.
  // Os valores vêm das Preferências (padrão: CLT 40h) e são lidos na hora, então mudar a regra vale no próximo render.
  var REGRA = {
    get jornada() { return pref('jornada'); },
    get tolMin() { return pref('jornada') - pref('tol'); },
    get tolMax() { return pref('jornada') + pref('tol'); },
    get maxDia() { return pref('maxDia'); },
    get almocoApos() { return pref('almocoApos'); }   // até essa duração o dia não exige intervalo
  };
  // abonos parciais que a empresa dá a todos (dia → minutos abonados). Nesses dias a jornada a cumprir é só o resto
  // (jornada − abono) e não há hora extra: o abono completa o dia até a jornada, então trabalhar a mais só diminui o abono
  // (fazer 5h abona 3h). Ex.: festa de fim de ano, sexta 18/12/2026, abono de 4h.
  var ABONOS_EMPRESA = { '2026-12-18': { minutos: 240, nome: 'Festa de fim de ano' } };
  function abonoEmpresa(ds) { return ABONOS_EMPRESA[ds] || null; }
  // regra de um dia: a normal, ou jornada reduzida e sem extra (teto = a própria jornada) num dia de abono da empresa
  function regraDia(ds) {
    var a = abonoEmpresa(ds); if (!a) return REGRA;
    var j = REGRA.jornada - a.minutos;
    return { jornada: j, tolMin: j - (REGRA.jornada - REGRA.tolMin), tolMax: j, maxDia: j, abono: a };
  }
  // quanto um dia útil trabalhado vale no banco: dentro da tolerância vale a jornada inteira
  function tolWork(w) { return w >= REGRA.tolMin && w <= REGRA.tolMax ? REGRA.jornada : w; }
  // menor jornada diária que rende pelo menos m: dentro da faixa não rende nada além do piso, então vira o piso ou tolMax+1
  function tolMeta(m) { var r = REGRA; return m > r.tolMin - 1 && m <= r.tolMax ? (m <= r.jornada ? r.tolMin : r.tolMax + 1) : m; }
  // limite de saldo negativo da PLR (padrão: uma jornada, −8h)
  function plrLimit() { return -pref('plrLim'); }
  // metas fixas
  function baseTargets() {
    var r = regraDia(toStr(new Date()));
    if (r.abono) return [   // dia de abono da empresa: meia jornada e nada de hora extra
      { id: 'completo', label: 'Completo',   desc: fmtHoras(r.tolMin), mins: r.tolMin, color: 'green' },
      { id: 'limite',   label: 'Limite do dia', desc: fmtHoras(r.maxDia) + ' · ' + r.abono.nome + ', sem hora extra', mins: r.maxDia, color: 'red' }
    ];
    return [
      { id: 'completo', label: 'Completo',   desc: fmtHoras(r.tolMin), mins: r.tolMin,     color: 'green' },
      { id: 'extra',    label: 'Hora Extra', desc: fmtHoras(r.tolMax + 1), mins: r.tolMax + 1, color: 'amber' },
      { id: 'limite',   label: 'Limite CLT', desc: fmtHoras(r.maxDia), mins: r.maxDia,     color: 'red' }
    ];
  }

  // metas fixas + personalizadas, ordenadas por minutos trabalhados
  function fmtHoras(m) { var h=Math.floor(m/60),mm=m%60; return h+'h'+(mm?String(mm).padStart(2,'0'):''); }
  function getTargets() {
    var all = baseTargets(), rd = regraDia(toStr(new Date()));
    customTargets.forEach(function (t) {
      if (rd.abono && t.saida == null && t.mins > rd.maxDia) return;   // dia sem hora extra: meta acima do teto não vale
      all.push({ id:t.id, label:t.label, desc:t.saida != null ? '' : fmtHoras(t.mins), mins:t.mins, saida:t.saida, color:'purple', custom:true });
    });
    all.sort(function (a,b) { return a.mins-b.mins; });
    return all;
  }

