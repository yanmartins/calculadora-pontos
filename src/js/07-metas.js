  // ===== METAS PERSONALIZADAS =====
  var metaSeq = 0;
  // "Adicionar meta" abre um diálogo com duas perguntas: quantas horas fazer (meta por horas trabalhadas) e que horas
  // ir embora (meta por horário de saída; as horas feitas até lá saem da entrada e do almoço do dia, em calcExits).
  // Pode responder uma ou as duas: cada resposta vira uma meta.
  window.metaOpen = function () {
    $('metaDur').value = ''; $('metaSaida').value = '';
    $('metaDur').classList.remove('erro'); $('metaSaida').classList.remove('erro');
    $('metaScrim').hidden = false; $('metaDur').focus();
  };
  window.metaClose = function () { $('metaScrim').hidden = true; };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('metaScrim') && !$('metaScrim').hidden) metaClose(); });
  function lerSaida(v) {
    var m = /^\s*(\d{1,2})(?:[:h.,]?(\d{2}))?\s*$/.exec(v || ''); if (!m) return null;
    var h = +m[1], mm = m[2] ? +m[2] : 0; return h > 23 || mm > 59 ? null : h * 60 + mm;
  }
  window.metaSalvar = function () {
    var d = $('metaDur'), s = $('metaSaida'), dv = d.value.trim(), sv = s.value.trim();
    var mins = dv ? parseDur(dv) : null, t = sv ? lerSaida(sv) : null;
    var dOk = !dv || (mins != null && mins > 0), sOk = !sv || t != null;
    d.classList.toggle('erro', !dOk); s.classList.toggle('erro', !sOk);
    if (!dv && !sv) { d.focus(); return; }
    if (!dOk) { d.focus(); return; }
    if (!sOk) { s.focus(); return; }
    if (dv) { mins = Math.min(mins, 1440); customTargets.push({ id: 'm' + Date.now() + '_' + (metaSeq++), label: 'Fazer ' + fmtHoras(mins), mins: mins }); }
    if (sv) customTargets.push({ id: 'm' + Date.now() + '_' + (metaSeq++), label: 'Sair às ' + fmtTime(t), saida: t });
    metaClose(); save(); render();
  };
  window.removeMeta = function (id) {
    customTargets=customTargets.filter(function(t){return t.id!==id;});
    save(); render();
  };

