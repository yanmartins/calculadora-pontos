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
  // quanto um dia útil trabalhado vale no banco: dentro da tolerância vale a jornada inteira
  function tolWork(w) { return w >= REGRA.tolMin && w <= REGRA.tolMax ? REGRA.jornada : w; }
  // menor jornada diária que rende pelo menos m: dentro da faixa não rende nada além do piso, então vira o piso ou tolMax+1
  function tolMeta(m) { var r = REGRA; return m > r.tolMin - 1 && m <= r.tolMax ? (m <= r.jornada ? r.tolMin : r.tolMax + 1) : m; }
  // limite de saldo negativo da PLR (padrão: uma jornada, −8h)
  function plrLimit() { return -pref('plrLim'); }
  // metas fixas
  function baseTargets() {
    var r = REGRA;
    return [
      { id: 'completo', label: 'Completo',   desc: fmtHoras(r.tolMin), mins: r.tolMin,     color: 'green' },
      { id: 'extra',    label: 'Hora Extra', desc: fmtHoras(r.tolMax + 1), mins: r.tolMax + 1, color: 'amber' },
      { id: 'limite',   label: 'Limite CLT', desc: fmtHoras(r.maxDia), mins: r.maxDia,     color: 'red' }
    ];
  }

  // metas fixas + personalizadas, ordenadas por minutos trabalhados
  function fmtHoras(m) { var h=Math.floor(m/60),mm=m%60; return h+'h'+(mm?String(mm).padStart(2,'0'):''); }
  function getTargets() {
    var all = baseTargets();
    customTargets.forEach(function (t) {
      all.push({ id:t.id, label:t.label, desc:t.saida != null ? '' : fmtHoras(t.mins), mins:t.mins, saida:t.saida, color:'purple', custom:true });
    });
    all.sort(function (a,b) { return a.mins-b.mins; });
    return all;
  }

