  // ===== PRAÇA 3D: presentes. Cada dia de jornada completa (com a tolerância e os abonos, como no resto do app) põe um presente
  // na fonte. Um por dia: hora extra não rende nada. Quem não abrir no dia não perde. Guardado em calc-praca-pres:
  // desde = primeiro dia que conta; dias = dias que já renderam; fila = na fonte, por abrir; bau = abertos e guardados para depois
  (function () {
    var IT = Object.keys(PRACA_ITENS), est = null, chave = 'calc-praca-pres';
    function limpa(l) { return Array.isArray(l) ? l.filter(function (k) { return IT.indexOf(k) >= 0; }) : []; }
    try { var v = JSON.parse(localStorage.getItem(chave)); if (v && typeof v === 'object') est = { desde: String(v.desde || ''), dias: Array.isArray(v.dias) ? v.dias.map(String) : [], fila: limpa(v.fila), bau: limpa(v.bau) }; } catch (e) {}
    function guarda() { try { localStorage.setItem(chave, JSON.stringify(est)); } catch (e) {} }
    // sorteia de preferência o que há menos na praça, para os itens variarem
    function sorteia() {
      var n = {}; IT.forEach(function (k) { n[k] = Math.random() * .9; }); est.fila.concat(est.bau).forEach(function (k) { n[k]++; }); PRACA_APP.dados().forEach(function (d) { d.itens.forEach(function (k) { n[k]++; }); });
      return IT.slice().sort(function (a, b) { return n[a] - n[b]; })[0];
    }
    function abonoSeu(ds) { var m = 0; abonos.forEach(function (a) { if (a && a.tipo === 'parcial' && a.date === ds) m = a.minutos || 0; }); return abonoEmpresa(ds) ? 0 : m; }   // o da empresa já reduz a jornada em regraDia
    function confere() {
      if (!est) { if (!PRACA_APP.ativo()) return; est = { desde: toStr(new Date()), dias: [], fila: [], bau: [] }; est.fila.push(sorteia()); guarda(); }   // boas-vindas
      var hoje = toStr(new Date()), s = punchSummary(nowMins()), novos = [], g = PRACA_APP.gente();
      if (s && s.worked > 0 && s.worked + abonoSeu(hoje) >= regraDia(hoje).tolMin) novos.push(hoje);
      // dias passados com o app fechado: pelo espelho do Ícarus, se houver
      if (espelho && espelho.days) espelho.days.forEach(function (d) { if (d.d >= est.desde && d.d < hoje && d.t && d.t.length && (d.w || 0) + (d.e || 0) >= regraDia(d.d).tolMin) novos.push(d.d); });
      novos = novos.filter(function (d) { return est.dias.indexOf(d) < 0; });
      if (novos.length) { novos.forEach(function (d) { est.dias.push(d); est.fila.push(sorteia()); }); est.dias = est.dias.sort().slice(-120); guarda(); if (g && novos.indexOf(hoje) >= 0) { g.festa(false); avisa('Jornada completa! Tem presente na fonte.'); } }
      mostra();
    }

    // ---- na tela: botão com a contagem, janela para escolher quem ganha e aviso da reação
    var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'praca-ver praca-pres'; bt.hidden = true; bt.onclick = function () { abre(); }; document.body.appendChild(bt);
    var av = document.createElement('div'); av.className = 'praca-aviso'; av.setAttribute('role', 'status'); document.body.appendChild(av); var avT = 0;
    function avisa(t) { av.textContent = t; av.classList.add('on'); clearTimeout(avT); avT = setTimeout(function () { av.classList.remove('on'); }, 4500); }
    function mostra() {
      var n = est ? est.fila.length : 0, g = PRACA_APP.gente(); bt.hidden = !n; if (n) setHTML(bt, '<img src="' + pracaIcone('presente') + '" alt="">' + (n > 1 ? n + ' presentes na fonte' : 'Presente na fonte'));
      if (g) { g.presentes(n); PRACA_APP.quieto(); }
    }
    var jan = document.createElement('div'); jan.className = 'scrim praca-jan'; jan.hidden = true; document.body.appendChild(jan); var antes = null;
    function fecha() { jan.hidden = true; if (antes && antes.isConnected && !antes.hidden) antes.focus({ preventScroll: true }); }
    function abre() {
      if (!est || !est.fila.length || !PRACA_APP.ativo()) return; var k = est.fila[0], i = PRACA_ITENS[k], l = PRACA_APP.dados(); antes = document.activeElement;
      jan.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="presTit"><img class="pres-img" src="' + pracaIcone(k) + '" alt=""><div class="dialog-title" id="presTit">Você ganhou ' + i.um + '!</div><div class="dialog-sub">' + (l.length ? 'Para quem vai?' : 'Crie um morador para dar o presente.') + '</div><div class="pres-lista">' +
        l.map(function (d) { var tem = d.itens.indexOf(k) >= 0; return '<button type="button" class="mor-chip" data-id="' + d.id + '"' + (tem ? ' disabled title="Já tem"' : '') + '><i style="background:' + d.roupa + '"></i>' + escH(d.nome) + '</button>'; }).join('') + '</div><div class="dialog-actions"><button type="button" class="btn-config" data-guarda>Guardar para depois</button></div></div>';
      jan.hidden = false; jan.querySelector('button:not(:disabled)').focus({ preventScroll: true });
    }
    jan.addEventListener('click', function (e) {
      if (e.target === jan) return fecha(); var b = e.target.closest('button'); if (!b || b.disabled) return; var k = est.fila.shift();
      est.bau.push(k); guarda(); fecha(); if (b.dataset.id) dar(k, b.dataset.id); else avisa(PRACA_ITENS[k].nome + ': guardado em Configurações, Moradores.'); mostra();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !jan.hidden) { e.stopImmediatePropagation(); fecha(); } }, true);
    // tira do baú e entrega. O item já fica salvo com o morador; a caminhada até a fonte é só a cena
    function dar(k, id, noEditor) {
      var d = PRACA_APP.dados().filter(function (x) { return x.id === id; })[0], p = est.bau.indexOf(k), g = PRACA_APP.gente(); if (!d || p < 0 || d.itens.indexOf(k) >= 0) return;
      est.bau.splice(p, 1); guarda(); d.itens = d.itens.concat(k); if (noEditor) PRACA_APP.aplica(); else PRACA_APP.salva();
      var n = pracaNivel(d, k), i = PRACA_ITENS[k]; if (g) { g.entrega(id, k, n, function () { avisa(d.nome + (n === 2 ? ' adorou ' + i.o + '!' : n ? ' gostou d' + i.o + '.' : ' olhou ' + i.o + ' com curiosidade.')); }); PRACA_APP.quieto(); }
    }
    PRACA_APP.avisa = avisa; PRACA_APP.abre = abre; PRACA_APP.dar = dar; PRACA_APP.pronta = confere; PRACA_APP.devolve = function (l) { if (est && l.length) { est.bau = est.bau.concat(l); guarda(); } };
    // parte da ficha do morador no editor: interesses, o que ele tem e o que está guardado
    PRACA_APP.ficha = function (d) {
      var R = ['Achou curioso', 'Gosta', 'Adora'];
      return d.gostos.map(function (g, i) { return '<div class="config-row"><span class="config-label">Interesse ' + (i + 1) + '</span><div class="mor-passo"><button type="button" data-gosto="' + i + '" data-p="-1" data-f="g' + i + '-" aria-label="Interesse ' + (i + 1) + ' anterior"><span class="ms" aria-hidden="true">chevron_left</span></button><output>' + PRACA_GOSTOS[g] + '</output><button type="button" data-gosto="' + i + '" data-p="1" data-f="g' + i + '+" aria-label="Próximo interesse ' + (i + 1) + '"><span class="ms" aria-hidden="true">chevron_right</span></button></div></div>'; }).join('') +
        '<div class="config-row mor-cores"><span class="config-label">Itens' + (d.itens.length ? '' : '<br><small class="config-hint">Complete a jornada para ganhar um presente por dia</small>') + '</span><div>' + d.itens.map(function (k) { return '<span class="mor-item"><img src="' + pracaIcone(k) + '" alt=""><b>' + PRACA_ITENS[k].nome + '</b><small>' + R[pracaNivel(d, k)] + '</small></span>'; }).join('') + '</div></div>' +
        (est && est.bau.length ? '<div class="config-row mor-cores"><span class="config-label">Guardados<br><small class="config-hint">Clique para dar a ' + escH(d.nome) + '</small></span><div>' + est.bau.map(function (k) { var tem = d.itens.indexOf(k) >= 0; return '<button type="button" class="mor-item" data-dar="' + k + '"' + (tem ? ' disabled' : '') + '><img src="' + pracaIcone(k) + '" alt=""><b>' + PRACA_ITENS[k].nome + '</b><small>' + (tem ? 'Já tem' : 'Dar') + '</small></button>'; }).join('') + '</div></div>' : '');
    };
    setInterval(confere, 3000); if (PRACA_APP.ativo()) confere();
  })();
