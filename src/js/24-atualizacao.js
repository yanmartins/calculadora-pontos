
  // ===== ATUALIZAÇÃO DO APP =====
  // Cada push na master publica o build no GitHub Pages (.github/workflows/publicar.yml): calculadora-pontos.html
  // + versao.json. O app confere a versão ao abrir, no sync e ao voltar para a janela; se houver mais nova,
  // pergunta. Ao confirmar, baixa o HTML novo e guarda no IndexedDB; o carregador no <head> (vite.config.js,
  // loaderScript) passa a abrir essa cópia no lugar do arquivo. O arquivo em disco não muda, nem os dados.
  var UPD_URL = 'https://yanmartins.github.io/calculadora-pontos/';
  var UPD_KEY = 'calc-upd';
  var updVer = window.PONTOS_VERSAO || { v: 0 };
  var updChecando = false, updUltima = 0, updDispensada = 0, updRemota = null;

  function updMeta() { try { return JSON.parse(localStorage.getItem(UPD_KEY)) || null; } catch (e) { return null; } }
  function updSalvaMeta(m) { try { if (m) localStorage.setItem(UPD_KEY, JSON.stringify(m)); else localStorage.removeItem(UPD_KEY); } catch (e) {} }
  function updData(v) {
    var d = new Date(v * 1000);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function updDb() {
    return new Promise(function (ok, erro) {
      var rq = indexedDB.open('calc-app', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('v'); };
      rq.onsuccess = function () { ok(rq.result); };
      rq.onerror = function () { erro(rq.error); };
    });
  }
  function updGuardar(v, html) {
    return updDb().then(function (db) {
      return new Promise(function (ok, erro) {
        var tx = db.transaction('v', 'readwrite');
        if (html == null) tx.objectStore('v').delete('html'); else tx.objectStore('v').put({ v: v, html: html }, 'html');
        tx.oncomplete = function () { ok(); };
        tx.onerror = tx.onabort = function () { erro(tx.error); };
      });
    });
  }

  // chegar aqui = esta versão abriu até o fim (o init roda antes deste arquivo): confirma a cópia guardada.
  // Se o arquivo em si já é igual ou mais novo que a cópia, ela não serve mais.
  (function () {
    var m = updMeta();
    if (!m || !updVer.v) return;
    if (m.v === updVer.v) { if (m.carregando || m.ruim) { m.carregando = false; m.ruim = false; updSalvaMeta(m); } }
    else if (m.v < updVer.v) { updSalvaMeta(null); updGuardar(0, null).catch(function () {}); }
  })();

  function updStatus(msg, cls) { var el = $('updStatus'); el.textContent = msg || ''; el.className = 'icarus-status' + (cls ? ' ' + cls : ''); }
  function updHint(msg) { var el = $('updVersao'); if (el) el.textContent = msg; }
  function updHintPadrao() { updHint(updVer.v ? updData(updVer.v) + ' · ' + updVer.sha : 'desenvolvimento'); }
  updHintPadrao();

  // manual = botão de sync / "Verificar atualização": sempre consulta e mostra o aviso, mesmo se dispensado.
  // automático (ao abrir / voltar à janela): no máximo a cada 30 min e respeita o "Agora não".
  function updVerificar(manual) {
    if (!updVer.v || updChecando) return;
    if (!manual && Date.now() - updUltima < 30 * 60 * 1000) return;
    updChecando = true; updUltima = Date.now();
    var noConfig = manual === 'config';
    if (noConfig) updHint('Verificando…');
    fetch(UPD_URL + 'versao.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) {
        if (r.status === 404) throw new Error('Nenhuma versão publicada ainda');
        if (!r.ok) throw new Error('Servidor de atualização respondeu ' + r.status);
        return r.json();
      })
      .then(function (r) {
        if (noConfig && window.cfgNovidades) cfgNovidades(r);
        if (!r || !(r.v > updVer.v)) { if (noConfig) updHint('Você está na versão mais recente (' + updData(updVer.v) + ')'); return; }
        if (noConfig) updHintPadrao();
        if (!manual && updDispensada === r.v) return;
        updRemota = r; updAbrir(r);
      })
      // falha de rede (offline, bloqueio) chega como TypeError; resposta do servidor vem com a própria mensagem
      .catch(function (e) { if (noConfig) updHint(e instanceof TypeError ? 'Sem conexão com o servidor de atualização' : e instanceof SyntaxError ? 'Resposta inválida do servidor de atualização' : e.message); })
      .finally(function () { updChecando = false; });
  }
  window.updVerificar = updVerificar;

  function updAbrir(r) {
    $('updSub').textContent = 'Versão de ' + updData(r.v) + ' — você está com a de ' + updData(updVer.v) + '.';
    var notas = (r.notas || []).filter(function (n) { return n.v > updVer.v; }).slice(0, 8);
    setHTML($('updNotas'), notas.length
      ? notas.map(function (n) { return '<li>' + chA(n.s) + '</li>'; }).join('') + ((r.notas || []).filter(function (n) { return n.v > updVer.v; }).length > 8 ? '<li>…e mais</li>' : '')
      : '<li>Melhorias e correções</li>');
    updStatus('');
    $('updGo').disabled = false;
    $('updScrim').hidden = false;
  }
  window.updFechar = function () { $('updScrim').hidden = true; if (updRemota) updDispensada = updRemota.v; };

  // sem IndexedDB (ex.: Safari abrindo o arquivo direto): entrega o arquivo para a pessoa trocar à mão
  function updBaixarArquivo(html) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    a.download = 'calculadora-pontos.html';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }

  window.updAplicar = function () {
    var r = updRemota; if (!r) return;
    $('updGo').disabled = true;
    updStatus('Baixando…', '');
    fetch(UPD_URL + 'calculadora-pontos.html?v=' + r.v, { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
      .then(function (html) {
        // confere que veio o app inteiro e na versão anunciada (o Pages pode demorar a trocar o arquivo)
        var mv = html.match(/\/\*pontos-versao\*\/\{"v":(\d+)/);
        if (!mv || Number(mv[1]) < r.v || html.length < 100000) throw new Error('o arquivo publicado ainda não é o novo, tente em alguns minutos');
        var v = Number(mv[1]);
        return updGuardar(v, html).then(function () {
          updSalvaMeta({ v: v });
          updStatus('Pronto! Abrindo a versão nova…', 'ok');
          setTimeout(function () { location.reload(); }, 500);
        }, function () {
          updBaixarArquivo(html);
          updStatus('Este navegador não deixa guardar a versão aqui. O arquivo novo foi baixado: substitua o calculadora-pontos.html antigo por ele.', 'err');
        });
      })
      .catch(function (e) { updStatus('Não foi possível atualizar: ' + e.message, 'err'); $('updGo').disabled = false; });
  };

  // automático só com Preferências → Ícarus → Verificar atualizações sozinho (o botão em Sobre sempre funciona)
  setTimeout(function () { if (pref('updAuto')) updVerificar(false); }, 4000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && pref('updAuto')) updVerificar(false); });
