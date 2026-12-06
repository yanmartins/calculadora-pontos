  // ===== CONSTANTS =====
  var LUNCH_MIN_WORK = 360; // até 6h de trabalho não exige intervalo
  // Jornada de 40h semanais: 8h por dia útil; hora extra a partir das 8h. Tolerância de 10 min (CLT art. 58 §1º):
  // 7h50..8h10 valem 8h. Limite CLT = jornada + 2h extras (art. 59) = 10h.
  var REGRA = { jornada: 480, tolMin: 470, tolMax: 490, maxDia: 600 };
  // quanto um dia útil trabalhado vale no banco: dentro da tolerância vale a jornada inteira
  function tolWork(w) { return w >= REGRA.tolMin && w <= REGRA.tolMax ? REGRA.jornada : w; }
  // menor jornada diária que rende pelo menos m: dentro da faixa não rende nada além do piso, então vira o piso ou tolMax+1
  function tolMeta(m) { var r = REGRA; return m > r.tolMin - 1 && m <= r.tolMax ? (m <= r.jornada ? r.tolMin : r.tolMax + 1) : m; }
  // limite de saldo negativo da PLR: uma jornada (−8h)
  function plrLimit() { return -REGRA.jornada; }
  // metas fixas
  function baseTargets() {
    var r = REGRA;
    return [
      { id: 'okr',      label: 'OKR',        desc: '8h',               mins: 480,          color: 'green' },
      { id: 'completo', label: 'Completo',   desc: fmtHoras(r.tolMin), mins: r.tolMin,     color: 'green' },
      { id: 'extra',    label: 'Hora Extra', desc: fmtHoras(r.tolMax + 1), mins: r.tolMax + 1, color: 'amber' },
      { id: 'limite',   label: 'Limite CLT', desc: fmtHoras(r.maxDia), mins: r.maxDia,     color: 'red' }
    ];
  }

  // metas fixas + personalizadas, ordenadas por minutos trabalhados
  function fmtHoras(m) { var h=Math.floor(m/60),mm=m%60; return h+'h'+String(mm).padStart(2,'0'); }
  function getTargets() {
    var all = baseTargets();
    customTargets.forEach(function (t) {
      all.push({ id:t.id, label:t.label, desc:t.saida != null ? '' : fmtHoras(t.mins), mins:t.mins, saida:t.saida, color:'purple', custom:true });
    });
    all.sort(function (a,b) { return a.mins-b.mins; });
    return all;
  }

