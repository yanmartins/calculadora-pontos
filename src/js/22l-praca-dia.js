  // ===== PRAÇA 3D: o seu dia na praça. Lê as batidas e os aniversariantes e avisa os moradores (22i): intervalo = almoço,
  // última hora da jornada = cansaço crescente, jornada cumprida = exausto, passou do limite do dia = sono, uma hora antes do almoço = fome, uma hora depois = barriga cheia, aniversário de hoje = bolo
  (function () {
    function primeiro(n) { return normNome(n).split(/\s+/)[0]; }
    function deHoje() { var h = toStr(new Date()).slice(5); return pref('aniver') ? aniver.filter(function (a) { return a.md === h; }) : []; }
    function noIntervalo(s, r) {   // nº par de batidas, sem a saída do dia; depois de 3h já não é almoço, e jornada cumprida é saída
      var n = punchValues().filter(Boolean).length; if (!s || s.saida != null || n < 2 || n % 2 || s.worked >= r.tolMin) return false;
      var fora = s.breaks - s.closedBreaks; return fora >= 0 && fora <= 180;
    }
    function cansaco(s, r) {
      if (!s || s.saida != null || punchValues().filter(Boolean).length % 2 === 0) return 0;
      if (s.worked > (r.maxDia > r.jornada ? r.maxDia : r.jornada + 120)) return 2;   // em dia de abono o teto é a própria jornada: dá 2h antes de dormir
      if (s.worked >= r.jornada) return 1; var k = (s.worked - (r.jornada - 60)) / 60; return k < 0 ? 0 : .15 + k * .45;
    }
    // hora em que você costuma sair para o almoço: a do meio entre os dias do espelho; sem espelho, 12:00
    function horaAlmoco() {
      var l = (espelho && espelho.days || []).filter(function (d) { return d.t && d.t.length >= 4; }).map(function (d) { return parseTime(d.t[1]); }).filter(function (m) { return m >= 630 && m <= 870; }).sort(function (a, b) { return a - b; });
      return l.length >= 3 ? l[l.length >> 1] : 720;
    }
    function estomago(s) {
      if (!s || s.saida != null) return ''; var p = punchValues().map(parseTime).filter(function (m) { return m != null; }), n = p.length, h = nowMins(), alm = horaAlmoco();
      if (n === 1) return p[0] < alm - 60 && h >= alm - 60 && h < alm + 180 ? 'fome' : '';   // passou da hora e não saiu: a fome continua
      return n % 2 && p[n - 1] - p[n - 2] >= 30 && h - p[n - 1] < 60 ? 'cheia' : '';
    }
    var ultimo = '';
    function confere(ja) {
      var g = PRACA_APP.gente(); if (!g) return; var s = punchSummary(nowMins()), r = regraDia(toStr(new Date())), hj = deHoje(), nomes = hj.map(function (a) { return primeiro(a.nome); });
      var alm = noIntervalo(s, r), can = cansaco(s, r), ids = hj.length ? PRACA_APP.dados().filter(function (d) { return nomes.indexOf(primeiro(d.nome)) >= 0; }).map(function (d) { return d.id; }) : null, bar = estomago(s), k = JSON.stringify([alm, can, ids, bar]);
      g.barriga(bar); g.sono(can, ja); g.almoco(alm, ja); g.bolo(ids, ja); if (k !== ultimo) { ultimo = k; if (!ja) PRACA_APP.assenta(); PRACA_APP.quieto(); }
      if (hj.length) { var dia = toStr(new Date()), visto = ''; try { visto = localStorage.getItem('calc-praca-bolo'); if (visto !== dia) localStorage.setItem('calc-praca-bolo', dia); } catch (e) {} if (visto !== dia) PRACA_APP.parabens(); }
    }
    PRACA_APP.parabens = function () {
      var n = deHoje().map(function (a) { var p = a.nome.trim().split(/\s+/)[0]; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); }); if (!n.length) return;
      PRACA_APP.avisa('Hoje tem bolo: aniversário de ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' : '') + n[n.length - 1] + '!');
    };
    var antes = PRACA_APP.pronta; PRACA_APP.pronta = function () { antes(); ultimo = ''; confere(true); var g = PRACA_APP.gente(); for (var i = 0; i < 24; i++) g.passo(.05); };
    setInterval(function () { confere(false); }, 2000);
  })();
