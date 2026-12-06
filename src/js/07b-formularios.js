  // ===== FORMULÁRIOS EM DIÁLOGO =====
  // Cada card de cadastro (metas, feriados, aniversariantes, abonos, atestados, férias) e a configuração da Projeção
  // têm um botão só; os campos ficam num diálogo (dialogos.html, classe form-dlg). abreForm mostra e foca o 1º campo;
  // formAdd chama a função de adicionar de sempre e fecha se ela deu certo (ela limpa o campo-chave quando adiciona).
  window.abreForm = function (id) {
    var s = $(id); if (!s) return;
    s.hidden = false;
    if (id === 'aniverDlg') { var pk = $('aniverPick'); if (pk) pk.innerHTML = ''; [].forEach.call(s.querySelectorAll('.aniver-status'), function (e) { e.textContent = ''; e.className = 'icarus-status aniver-status'; }); }
    var f = s.querySelector('input:not([type=hidden]):not([type=checkbox]), select'); if (f) f.focus();
  };
  window.fechaForm = function (id) {
    var s = $(id); if (!s || s.hidden) return;
    s.hidden = true;
    if (id === 'projDlg') { renderProjection(); save(); }   // os campos só aplicam no blur: garante o último
  };
  window.formAdd = function (id, fn, chave) {
    var k = $(chave), antes = k ? k.value : '';
    fn();
    if (!k || (antes && !k.value)) fechaForm(id);
    else if (k) k.focus();
  };
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    [].forEach.call(document.querySelectorAll('.scrim.form-dlg:not([hidden])'), function (s) { fechaForm(s.id); });
  });
  // férias: -1 = novo período (no primeiro espaço livre), 0..2 = editar
  window.abreFerias = function (idx) {
    if (idx < 0) { idx = ferias.findIndex ? ferias.findIndex(function (f) { return !f; }) : -1; if (idx < 0) idx = ferias.length < 3 ? ferias.length : -1; }
    if (idx < 0) return;
    var f = ferias[idx];
    $('feriasDlgIdx').value = idx; $('feriasDlgIni').value = f ? f.inicio : ''; $('feriasDlgFim').value = f ? f.fim : '';
    $('feriasDlgTit').textContent = (f ? 'Editar' : 'Novo') + ' per\u00edodo de f\u00e9rias';
    abreForm('feriasDlg');
  };
  window.salvaFerias = function () {
    var ini = $('feriasDlgIni').value, fim = $('feriasDlgFim').value, idx = +$('feriasDlgIdx').value;
    if (!ini) { $('feriasDlgIni').focus(); return; }
    if (!fim) { $('feriasDlgFim').focus(); return; }
    if (parseInt(ini.substring(0, 4)) < 2000 || parseInt(fim.substring(0, 4)) < 2000) return;
    if (fim < ini) { var t = ini; ini = fim; fim = t; }
    ferias[idx] = { inicio: ini, fim: fim };
    fechaForm('feriasDlg'); renderAll();
  };
