  // ===== NOTIFICATIONS =====
  // Preferências → Notificações: antecedência, metas que avisam, fim do intervalo, lembrete de entrada e som
  function notifica(body, tag) {
    try { new Notification('Calculadora de Pontos', { body: body, tag: tag }); } catch (err) {}
    if (pref('notifSom')) bipe();
  }
  var _audio = null;
  function bipe() {
    try {
      _audio = _audio || new (window.AudioContext || window.webkitAudioContext)();
      var t = _audio.currentTime;
      [0, .18].forEach(function (d, i) {
        var o = _audio.createOscillator(), g = _audio.createGain();
        o.type = 'sine'; o.frequency.value = i ? 1046 : 784;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(.18, t + d + .02); g.gain.exponentialRampToValueAtTime(.001, t + d + .16);
        o.connect(g); g.connect(_audio.destination); o.start(t + d); o.stop(t + d + .17);
      });
    } catch (e) {}
  }
  function checkNotifications(st) {
    if (!notificationsEnabled) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    var cd = toStr(new Date());
    if (cd !== notifDate) { notifiedToday = {}; notifDate = cd; }
    var now = nowMins();
    // lembrete de entrada: dia de trabalho, sem batida até a hora escolhida
    var lemb = parseTime(pref('notifEntrada') || '');
    if (lemb != null && st.entrada == null && now >= lemb && now < lemb + 120 && !notifiedToday._entrada) {
      notifiedToday._entrada = true;
      if (!isWeekend(new Date()) && !getActiveHolidayDates()[cd]) notifica('Ainda sem batida de entrada hoje', 'calc-entrada');
    }
    if (st.entrada == null) return;
    // fim do intervalo: pausa aberta chegou ao intervalo previsto
    if (pref('notifAlmoco')) {
      var vals = punchValues(), p = vals.map(parseTime).filter(function (m) { return m != null; });
      var aberta = p.length >= 2 && p.length % 2 === 0 && !vals[vals.length - 1];
      var k = '_almoco' + p.length;
      if (aberta && now - p[p.length - 1] >= pref('almocoPrev') && !notifiedToday[k]) {
        notifiedToday[k] = true;
        notifica('Intervalo de ' + fmtDur(now - p[p.length - 1]) + ' — hora de voltar', 'calc-almoco');
      }
    }
    var lim = pref('notifAntes'), off = pref('notifMetasOff');
    calcExits(st).forEach(function (e) {
      var rem = e.exit - now;
      if (off.indexOf(e.id) >= 0 || notifiedToday[e.id]) return;
      if (rem <= lim && rem > (lim ? 0 : -2)) {
        notifiedToday[e.id] = true;
        notifica(e.label + ' (' + e.desc + ') ' + (rem > 0 ? 'em ' + rem + ' min' : 'agora') + ' — saída às ' + fmtTime(e.exit), 'calc-' + e.id);
      }
    });
  }
  window.toggleNotifications = function () {
    if (!notificationsEnabled) {
      if (!('Notification' in window)) { alert('Seu navegador não suporta notificações. Abra via HTTP (não file://).'); return; }
      Notification.requestPermission().then(function (p) {
        if (p === 'granted') {
          notificationsEnabled = true;
          $('btnNotif').textContent = 'Desativar';
          $('btnNotif').classList.add('active');
          save();
        }
      });
    } else {
      notificationsEnabled = false;
      $('btnNotif').textContent = 'Ativar';
      $('btnNotif').classList.remove('active');
      save();
    }
  };

