  // ===== TEMA PRAÇA 3D: liga a cena ao app (data-cena="praca"), câmera por aba, "Ver a praça" e o editor de moradores
  var PRACA_APP = {};   // o que o 22k (presentes) usa daqui
  (function () {
    var html = document.documentElement, reduz = matchMedia('(prefers-reduced-motion: reduce)');
    var CAMS = {   // ang: posição em volta da praça; alt: altura do olho
      hoje: { ang: 0, dist: 25, alt: 6, alvo: [0, 2.7, 0], fov: 38 },
      banco: { ang: 1.31, dist: 24, alt: 5.4, alvo: [1, 2.5, 0], fov: 38 },
      calendario: { ang: -1.31, dist: 24, alt: 7, alvo: [0, 2.6, -1], fov: 38 },
      espelho: { ang: -2.35, dist: 24, alt: 5.4, alvo: [0, 2.5, 0], fov: 38 }
    };
    var FOCO = { ang: 0, dist: 9.4, alt: 2.2, alvo: [0, 1.5, 13], fov: 30 };
    var cv = null, G = null, gente = null, raf = 0, ult = 0, t = 0, dados = pracaCarrega(), aba = 'hoje', sel = null, cheia = false, montando = 0;
    var livreCam = { ang: 0, dist: 27, alt: 7, alvo: [0, 2.2, 0], fov: 40 }, atual = null, de = null, para = null, tCam = 1, desvio = 0, x0 = 0, dica = null, ver = null, dicaDe = null;
    var SEG = { ang: 0, dist: 11, alt: 4.2, alvo: [0, 1.5, 0], fov: 36 }, segue = null, quem = null, barra = null;   // segue: id do morador que a câmera acompanha; quem: o próximo a seguir
    function ativo() { return html.getAttribute('data-cena') === 'praca'; }
    function parado() { return movimentoReduzido() || reduz.matches; }
    function editando() { return painelAberto === 'configPainel' && cfgAtual === 'secCfgPraca'; }
    function guarda() { try { localStorage.setItem('calc-praca', JSON.stringify(dados)); } catch (e) {} }

    // ---- câmera: vai de um enquadramento ao outro pelo ângulo, contornando a praça
    function alvoCam() { return editando() && sel ? FOCO : cheia ? segue ? SEG : livreCam : CAMS[aba]; }
    function enquadra(seco) {
      var c = alvoCam(); if (c === para && !seco) return;
      para = c; de = atual ? Object.assign({}, atual, { alvo: atual.alvo.slice() }) : null; tCam = seco || !de ? 1 : 0;
      if (de) { var d = Math.atan2(Math.sin(para.ang - de.ang), Math.cos(para.ang - de.ang)); de.ang = para.ang - d; }
    }
    function medeLivre() {   // onde a praça aparece: à direita dos cards (ou do painel aberto)
      x0 = 96; if (cheia) return;
      if (painelAberto) { var p = document.querySelector('#' + painelAberto + ' .tv-painel'); x0 = p ? p.getBoundingClientRect().right : 96; }
      else { var g = document.querySelector('.app'); if (g) x0 = g.getBoundingClientRect().right - 32; if (innerWidth - x0 < 200) x0 = 96; }
    }
    function atualizaCam(dt) {
      if (segue) { var o = gente.acha(segue), q0 = dt ? Math.min(1, dt * 3.5) : 1; if (o) { SEG.alvo[0] += (o.x - SEG.alvo[0]) * q0; SEG.alvo[2] += (o.z - SEG.alvo[2]) * q0; } else if (!dados.some(function (d) { return d.id === segue; })) seguir(null); }
      tCam = Math.min(1, tCam + dt / 1.5); var k = tCam < .5 ? 4 * tCam * tCam * tCam : 1 - Math.pow(-2 * tCam + 2, 3) / 2, a = de && k < 1 ? de : para, b = para; function l(x, y) { return x + (y - x) * k; }
      atual = { ang: l(a.ang, b.ang), dist: l(a.dist, b.dist), alt: l(a.alt, b.alt), fov: l(a.fov, b.fov), alvo: [0, 1, 2].map(function (i) { return l(a.alvo[i], b.alvo[i]); }) };
      var q = (x0 + innerWidth) / innerWidth - 1; desvio += (q - desvio) * (tCam >= 1 && !dt ? 1 : Math.min(1, dt * 4)); G.camera(atual, cv.width / cv.height, desvio);
    }
    function luz() {
      var N = html.getAttribute('data-modo') === 'escuro' ? 1 : 0, d = new Date(), h = Math.min(16.8, Math.max(7.2, d.getHours() + d.getMinutes() / 60)), az = (12 - h) * .12 + .2;
      return { noite: N, quente: N ? 0 : Math.max(0, Math.min(1, (Math.abs(h - 12) - 3.4) / 1.8)), sol: PracaMat.nr(N ? [-.55, .8, .5] : [Math.sin(az), 1.25 - Math.abs(h - 12) * .09, Math.cos(az) * .9]) };
    }
    function corTema() {
      var a = html.getAttribute('data-accent'); if (a === 'teal' || !a) return [.17, .68, .88];
      if (a === 'rainbow') return [0, 1, 2].map(function (i) { return .6 + .38 * Math.sin(t * .35 + i * 2.09); });
      var b = document.querySelector('.accent-btn[data-accent-val="' + a + '"]'), c = b && b.style.getPropertyValue('--sw').trim(); return c && /^#\w{6}$/.test(c) ? PracaMat.hex(c) : [.17, .68, .88];
    }
    function desenha(dt) {
      medeLivre(); atualizaCam(dt); if (dt) gente.passo(dt);
      G.quadro(t, luz(), corTema(), gente.desenha, gente.baloes); poeDica();
    }
    function passo(ms) {
      raf = requestAnimationFrame(passo); if (ms - ult < 1000 / (window.aeroFps || 60) - 1) return;
      var dt = Math.min(.05, (ms - ult) / 1000); ult = ms; t += dt; desenha(dt);
    }
    function quieto() { if (G && gente && ativo() && !raf && !document.hidden) { tCam = 1; desenha(0); } }
    // sem animação (reduzir movimento), adianta a cena o bastante para o morador chegar à pose
    function assenta() { if (gente && !raf) for (var i = 0; i < 40; i++) gente.passo(.03); }
    function tamanho() {
      if (!cv) return; var k = Math.min(window.devicePixelRatio || 1, window.aeroLeve ? 1 : 1.5), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; quieto(); }
    }
    function monta(minha) {
      if (minha !== montando || !cv) return;
      try { G = pracaMotor(cv); } catch (e) { console.warn(e); G = null; } if (!G) return;
      enquadra(true); gente = pracaGente(G); medeLivre(); atualizaCam(0);
      gente.enxerga(function (x, z) { var p = G.tela([x, 1.3, z]); return p[2] > 6 && Math.abs(p[1]) < .97 && p[0] < .97 && p[0] > x0 / innerWidth * 2 - .96; });
      gente.dados(dados); for (var i = 0; i < 90; i++) gente.passo(.05);   // a praça já nasce em movimento
      if (PRACA_APP.pronta) PRACA_APP.pronta(); desenha(0); cv.classList.add('pronto'); sync();
    }
    function sync() {
      var on = ativo();
      if (on && !cv) {
        cv = document.createElement('canvas'); cv.className = 'praia-cv praca-cv'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild); tamanho();
        var minha = ++montando; requestAnimationFrame(function () { setTimeout(function () { monta(minha); }, 30); }); if (document.hidden) setTimeout(function () { if (!G) monta(minha); }, 0);
      } else if (!on && cv) {   // outro estilo: devolve a memória de vídeo
        montando++; if (raf) cancelAnimationFrame(raf); raf = 0; var x = G && G.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); cv.remove(); cv = G = gente = atual = para = null; verPraca(false);
      }
      if (gente) gente.semAnimar(parado());
      var anima = on && gente && !document.hidden && !parado();
      if (anima && !raf) { ult = performance.now(); raf = requestAnimationFrame(passo); } else if (!anima && raf) { cancelAnimationFrame(raf); raf = 0; }
      if (!raf) quieto();
    }

    // ---- "Ver a praça": some com os cards; arrastar gira, a roda aproxima
    function verPraca(on) {
      on = !!on && ativo(); if (on === cheia) return; cheia = on; html.classList.toggle('praca-cheia', on); if (on) fechaPainel();
      document.querySelector('.app').inert = on; ver.setAttribute('aria-pressed', on); if (!on) segue = null; pintaSegue(); ver.lastChild.textContent = on ? 'Voltar' : 'Ver a praça'; ver.firstChild.textContent = on ? 'arrow_back' : 'group';
      if (on && atual) { livreCam.ang = atual.ang; livreCam.dist = 27; livreCam.alt = 7; } dicaDe = null; if (G) { enquadra(); quieto(); }
    }
    ver = document.createElement('button'); ver.type = 'button'; ver.className = 'praca-ver'; ver.setAttribute('aria-pressed', 'false'); ver.innerHTML = '<span class="ms" aria-hidden="true">group</span><span>Ver a praça</span>'; ver.onclick = function () { verPraca(!cheia); }; document.body.appendChild(ver);
    // seguir um morador: a câmera acompanha quem for escolhido; arrastar e a roda continuam valendo em volta dele
    function seguir(id) {
      var o = id && gente ? gente.acha(id) : null, era = segue; segue = o ? id : null;
      if (o) { quem = id; if (!era) { SEG.ang = atual ? atual.ang : 0; SEG.dist = 11; SEG.alt = 4.2; } SEG.alvo[0] = o.x; SEG.alvo[2] = o.z; if (atual) { para = null; enquadra(); } }
      else if (era && atual) { livreCam.ang = atual.ang; enquadra(); }
      pintaSegue(); quieto();
    }
    function vizinho(p) { var i = dados.findIndex(function (d) { return d.id === segue; }); seguir(dados[(i + p + dados.length) % dados.length].id); }
    function pintaSegue() {
      if (!barra) return; barra.hidden = !cheia || !dados.length; if (barra.hidden) return; var d = dados.filter(function (x) { return x.id === (segue || quem); })[0] || dados.filter(function (x) { return x.eu; })[0] || dados[0]; quem = d.id;
      setHTML(barra, segue ? '<button type="button" class="praca-ver" data-s="-1" aria-label="Seguir o morador anterior"><span class="ms" aria-hidden="true">chevron_left</span></button><span class="praca-ver praca-quem" role="status"><i style="background:' + d.roupa + '"></i>Seguindo ' + escH(d.nome) + '</span><button type="button" class="praca-ver" data-s="1" aria-label="Seguir o próximo morador"><span class="ms" aria-hidden="true">chevron_right</span></button><button type="button" class="praca-ver" data-s="0">Parar</button>'
        : '<button type="button" class="praca-ver" data-s="ir" title="Clique em alguém da praça para trocar quem seguir"><i style="background:' + d.roupa + '"></i>Seguir ' + escH(d.nome) + '</button>');
    }
    barra = document.createElement('div'); barra.className = 'praca-segue'; barra.hidden = true; document.body.appendChild(barra);
    barra.addEventListener('click', function (e) { var b = e.target.closest('button'), s; if (!b) return; s = b.dataset.s; if (s === 'ir') seguir(quem); else if (s === '0') seguir(null); else vizinho(+s); var f = barra.querySelector('[data-s="' + (s === 'ir' ? '0' : s === '0' ? 'ir' : s) + '"]'); if (f) f.focus({ preventScroll: true }); });
    dica = document.createElement('div'); dica.className = 'praca-nome'; dica.hidden = true; document.body.appendChild(dica);
    function poeDica() {
      var o = dicaDe && gente.lista.indexOf(dicaDe) >= 0 ? dicaDe : null; dica.hidden = !o || !!o.balao || editando(); if (dica.hidden) return;
      var p = gente.topo(o); if (dica.textContent !== o.d.nome) dica.textContent = o.d.nome; dica.style.transform = 'translate(' + Math.round((p[0] + 1) / 2 * innerWidth) + 'px,' + Math.round((1 - p[1]) / 2 * innerHeight - 8) + 'px) translate(-50%,-100%)';
    }
    function noFundo(e) { return gente && ativo() && !painelAberto && !(e.target.closest && e.target.closest('.card, button, a, input, select, .bottom-nav, .scrim, .header > *')); }
    var arr = null;
    addEventListener('pointerdown', function (e) { if (!e.button && noFundo(e)) { arr = { x: e.clientX, y: e.clientY, ang: (segue ? SEG : livreCam).ang, alt: (segue ? SEG : livreCam).alt, foi: false }; if (cheia) e.preventDefault(); } });
    addEventListener('pointermove', function (e) {
      if (arr && cheia) { var dx = e.clientX - arr.x, dy = e.clientY - arr.y; if (Math.hypot(dx, dy) > 5) arr.foi = true; if (arr.foi) { var cl = segue ? SEG : livreCam; cl.ang = arr.ang - dx * .005; cl.alt = Math.max(1.8, Math.min(segue ? 12 : 18, arr.alt + dy * .03)); quieto(); } return; }
      dicaDe = noFundo(e) ? gente.sob(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2) : null; html.classList.toggle('praca-mao', !!dicaDe || noFundo(e) && (gente.sobPresente(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2) || gente.sobBolo(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2))); if (!raf && gente) poeDica();
    }, { passive: true });
    addEventListener('pointerup', function (e) { if (arr && !arr.foi && noFundo(e)) { var px = e.clientX / innerWidth * 2 - 1, py = 1 - e.clientY / innerHeight * 2, o = gente.sob(px, py); if (gente.sobPresente(px, py)) PRACA_APP.abre(); else if (o) { gente.reage(o); if (cheia) { if (segue && segue !== o.d.id) seguir(o.d.id); else { quem = o.d.id; pintaSegue(); } } quieto(); } else if (gente.sobBolo(px, py)) PRACA_APP.parabens(); } arr = null; });
    addEventListener('wheel', function (e) { if (cheia && gente && !e.ctrlKey) { var cl = segue ? SEG : livreCam; cl.dist = Math.max(segue ? 6 : 9, Math.min(segue ? 22 : 38, cl.dist * (1 + Math.sign(e.deltaY) * .08))); quieto(); } }, { passive: true });
    document.addEventListener('keydown', function (e) { if (!cheia || painelAberto) return; if (e.key === 'Escape') { if (segue) seguir(null); else verPraca(false); } else if (segue && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) vizinho(e.key === 'ArrowLeft' ? -1 : 1); });

    // ---- editor de moradores (Configurações > Moradores): o escolhido vem para a frente da câmera, ao vivo
    var NOMES = {
      cabelo: ['Cabelo', { curto: 'Curto', topete: 'Topete', chanel: 'Chanel', longo: 'Longo', coque: 'Coque', rabo: 'Rabo de cavalo', cacheado: 'Cacheado', moicano: 'Moicano', bone: 'Boné', careca: 'Careca' }],
      rosto: ['Rosto', { redondo: 'Redondo', oval: 'Oval', quadrado: 'Quadrado' }],
      olhos: ['Olhos', { redondos: 'Redondos', ovais: 'Ovais', cilios: 'Com cílios', alegres: 'Alegres', calmos: 'Calmos', pequenos: 'Pequenos' }],
      sobr: ['Sobrancelhas', { finas: 'Finas', grossas: 'Grossas', erguidas: 'Erguidas', bravas: 'Bravas', nenhuma: 'Nenhuma' }],
      boca: ['Boca', { sorriso: 'Sorriso', sorrisao: 'Sorrisão', dentinho: 'Dentinho', lado: 'De lado', reta: 'Séria', bico: 'Bico' }],
      extra: ['Detalhe', { nada: 'Nenhum', sardas: 'Sardas', barba: 'Barba', bigode: 'Bigode', pinta: 'Pinta' }],
      oculos: ['Óculos', { nenhum: 'Nenhum', redondo: 'Redondo', quadrado: 'Quadrado', escuro: 'Escuro' }],
      altura: ['Altura', ['Bem baixa', 'Baixa', 'Média', 'Alta', 'Bem alta']], largura: ['Corpo', ['Bem fino', 'Fino', 'Médio', 'Largo', 'Bem largo']],
      pele: ['Pele'], corCabelo: ['Cor do cabelo'], roupa: ['Camiseta'], calca: ['Calça']
    }, ORDEM = ['pele', 'rosto', 'cabelo', 'corCabelo', 'olhos', 'sobr', 'boca', 'extra', 'oculos', 'altura', 'largura', 'roupa', 'calca'];
    function doSel() { return dados.filter(function (d) { return d.id === sel; })[0]; }
    function aplica() { guarda(); pintaSegue(); if (gente) { gente.dados(dados); gente.foco(editando() ? sel : null, 0); assenta(); enquadra(); quieto(); } pinta(); }
    function pinta() {
      if (!doSel()) sel = dados.length ? dados[0].id : null;
      setHTML($('morLista'), dados.map(function (d) { return '<button type="button" class="mor-chip' + (d.id === sel ? ' active' : '') + '" aria-pressed="' + (d.id === sel) + '" data-mor="' + d.id + '"><i style="background:' + d.roupa + '"></i>' + escH(d.nome) + '</button>'; }).join('') +
        '<button type="button" class="mor-chip mor-novo" data-acao="novo"' + (dados.length >= PRACA_MAX ? ' disabled title="A praça comporta ' + PRACA_MAX + ' moradores"' : '') + '><span class="ms" aria-hidden="true">add</span>Novo</button>');
      var d = doSel(); if (!d) { setHTML($('morForm'), '<div class="empty-hint">A praça está vazia. Crie o primeiro morador.</div>'); return; }
      var foco = document.activeElement, marca = foco && foco.getAttribute && foco.getAttribute('data-f');
      setHTML($('morForm'), '<div class="config-row"><label class="config-label" for="morNome">Nome</label><input type="text" id="morNome" class="mor-nome" maxlength="14" autocomplete="off" value="' + escH(d.nome) + '"></div>' +
        '<div class="config-row"><span class="config-label">Este sou eu<br><small class="config-hint">Pula quando você registra uma batida</small></span><button type="button" class="sw" role="switch" aria-checked="' + !!d.eu + '" data-acao="eu" data-f="eu" aria-label="Este sou eu"><span class="sw-bola"></span></button></div>' +
        ORDEM.map(function (k) {
          var n = NOMES[k], l = PRACA_OPC[k];
          if (!n[1]) return '<div class="config-row mor-cores"><span class="config-label">' + n[0] + '</span><div role="group" aria-label="' + n[0] + '">' + l.map(function (c, i) { return '<button type="button" class="mor-cor' + (c === d[k] ? ' active' : '') + '" style="--c:' + c + '" aria-label="' + n[0] + ' ' + (i + 1) + '" aria-pressed="' + (c === d[k]) + '" data-k="' + k + '" data-i="' + i + '" data-f="' + k + i + '"></button>'; }).join('') + '</div></div>';
          return '<div class="config-row"><span class="config-label">' + n[0] + '</span><div class="mor-passo"><button type="button" data-k="' + k + '" data-p="-1" data-f="' + k + '-" aria-label="' + n[0] + ' anterior"><span class="ms" aria-hidden="true">chevron_left</span></button><output>' + n[1][d[k]] + '</output><button type="button" data-k="' + k + '" data-p="1" data-f="' + k + '+" aria-label="Próximo: ' + n[0] + '"><span class="ms" aria-hidden="true">chevron_right</span></button></div></div>';
        }).join('') + (PRACA_APP.ficha ? PRACA_APP.ficha(d) : '') + '<div class="mor-acoes"><button type="button" class="btn-config" data-acao="sorteia" data-f="sorteia">Sortear aparência</button><button type="button" class="btn-config" data-acao="tira">Remover</button></div>');
      if (marca) { var f = $('morForm').querySelector('[data-f="' + marca + '"]'); if (f) f.focus({ preventScroll: true }); }
    }
    $('secCfgPraca').addEventListener('click', function (e) {
      var b = e.target.closest('button'), d = doSel(), k; if (!b || b.disabled || b.classList.contains('tv-voltar')) return;
      if (b.dataset.mor) sel = b.dataset.mor;
      else if (b.dataset.acao === 'novo') { d = pracaSorteia(); dados.push(d); sel = d.id; }
      else if (b.dataset.acao === 'eu') { k = !d.eu; dados.forEach(function (x) { delete x.eu; }); if (k) d.eu = true; }
      else if (b.dataset.acao === 'sorteia') { var s = pracaSorteia(d.nome); s.id = d.id; s.gostos = d.gostos; s.itens = d.itens; if (d.eu) s.eu = true; dados[dados.indexOf(d)] = s; }
      else if (b.dataset.acao === 'tira') { if (!b.classList.contains('certeza')) { b.classList.add('certeza'); b.textContent = 'Remover mesmo?'; return; } if (PRACA_APP.devolve) PRACA_APP.devolve(d.itens); dados.splice(dados.indexOf(d), 1); sel = null; $('morForm').__h = ''; pinta(); }
      else if (b.dataset.gosto) { var gk = Object.keys(PRACA_GOSTOS), gi = +b.dataset.gosto, at = gk.indexOf(d.gostos[gi]), passo1 = +b.dataset.p; d.gostos = d.gostos.slice(); do { at = (at + passo1 + gk.length) % gk.length; } while (gk[at] === d.gostos[1 - gi]); d.gostos[gi] = gk[at]; }
      else if (b.dataset.dar) { PRACA_APP.dar(b.dataset.dar, d.id, true); return; }
      else if ((k = b.dataset.k)) { var l = PRACA_OPC[k]; d[k] = b.dataset.i ? l[+b.dataset.i] : l[(l.indexOf(d[k]) + +b.dataset.p + l.length) % l.length]; }
      else return;
      aplica();
    });
    $('secCfgPraca').addEventListener('input', function (e) { if (e.target.id !== 'morNome') return; var d = doSel(); d.nome = e.target.value.trim().slice(0, 14) || 'Sem nome'; guarda(); if (gente) gente.dados(dados); $('morLista').querySelector('[data-mor="' + d.id + '"]').lastChild.textContent = d.nome; });
    new MutationObserver(function () { if (editando()) { pinta(); if (gente) gente.foco(sel, 0); } else if (gente) gente.foco(null); if (G) { assenta(); enquadra(); quieto(); } }).observe($('configPainel'), { attributes: true, attributeFilter: ['hidden'], subtree: true });

    PRACA_APP.gente = function () { return ativo() ? gente : null; }; PRACA_APP.dados = function () { return dados; }; PRACA_APP.ativo = ativo; PRACA_APP.aplica = aplica; PRACA_APP.quieto = quieto; PRACA_APP.assenta = assenta;
    PRACA_APP.salva = function () { guarda(); if (gente) gente.dados(dados); };

    // ---- app: aba, batidas e jornada completa
    var troca = window.switchPage;
    window.switchPage = function (p) { troca.apply(this, arguments); if (!CAMS[p]) return; aba = p; if (cheia) verPraca(false); if (G) { enquadra(); quieto(); } };
    var nBat = -1;
    setInterval(function () {
      if (!gente || !ativo()) return;
      var n = [].filter.call(document.querySelectorAll('#punchRow input'), function (i) { return i.value; }).length;
      if (nBat >= 0 && n > nBat) gente.festa(true); nBat = n;   // a festa da jornada completa vem do 22k, junto com o presente
      if (!raf) quieto();
    }, 1500);
    new MutationObserver(function () { sync(); }).observe(html, { attributes: true, attributeFilter: ['data-cena', 'data-modo', 'data-accent'] });
    document.addEventListener('prefs', sync); document.addEventListener('visibilitychange', sync); if (reduz.addEventListener) reduz.addEventListener('change', sync); addEventListener('resize', tamanho);
    sync();
  })();
