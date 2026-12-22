  // ===== PREFERÊNCIAS =====
  // Tudo que é configurável (fora tema/cor/contraste/Aero, que têm chaves próprias lidas antes do primeiro paint)
  // fica num objeto só em localStorage 'calc-prefs'. Sem a chave, os padrões reproduzem o comportamento original.
  var PREFS_PADRAO = {
    // aparência e comportamento
    abaInicial: 'hoje',          // hoje | banco | calendario | espelho
    fmtHoras: 'dp',              // dp = 8:10 | h = 8h10 | dec = 8,17h
    segundos: true,              // segundos no relógio do topo
    densidade: 'normal',         // normal | compacta
    movimento: 'sistema',        // sistema | reduzir
    tvAntiga: true,              // Resort 3D com imagem de jogo antigo em TV de tubo
    confete: true,               // comemoração ao completar a jornada
    // jornada e regras (minutos)
    jornada: 480, tol: 10, maxDia: 600,
    almocoApos: 360,             // até essa duração o dia não exige intervalo
    almocoPrev: 30,              // intervalo previsto antes de bater a volta
    fechamento: 26,              // dia em que o período começa (vai até o dia anterior do mês seguinte)
    diasTrab: [1, 2, 3, 4, 5],   // 0 = domingo
    plrLim: 480,                 // saldo negativo máximo para a PLR
    // notificações
    notifAntes: 5, notifMetasOff: [], notifAlmoco: false, notifEntrada: '', notifSom: false,
    // Ícarus e privacidade
    syncAbrir: true, abonosAuto: 12, aniver: true, updAuto: true
  };
  var REGRAS_CHAVES = ['jornada', 'tol', 'maxDia', 'almocoApos', 'almocoPrev', 'fechamento', 'diasTrab', 'plrLim'];
  var _prefs = (function () {
    var p = {}; try { p = JSON.parse(localStorage.getItem('calc-prefs')) || {}; } catch (e) {}
    return p && typeof p === 'object' ? p : {};
  })();
  function pref(k) { return _prefs[k] !== undefined ? _prefs[k] : PREFS_PADRAO[k]; }
  function prefsSalvar() {
    try {
      if (Object.keys(_prefs).length) localStorage.setItem('calc-prefs', JSON.stringify(_prefs));
      else localStorage.removeItem('calc-prefs');
    } catch (e) {}
  }
  // grava (valor igual ao padrão sai do objeto) e avisa quem depende (evento 'prefs')
  function setPref(k, v) {
    if (JSON.stringify(v) === JSON.stringify(PREFS_PADRAO[k])) delete _prefs[k]; else _prefs[k] = v;
    prefsSalvar();
    aplicaPrefsHtml();
    document.dispatchEvent(new CustomEvent('prefs', { detail: k }));
  }
  // atributos no <html> que o CSS usa (densidade, animações, segundos)
  function aplicaPrefsHtml() {
    var r = document.documentElement, m = pref('movimento');
    r.setAttribute('data-densidade', pref('densidade'));
    r.classList.toggle('mov-reduzido', m === 'reduzir');
    r.classList.toggle('sem-segundos', !pref('segundos'));
    r.classList.toggle('tv-antiga', !!pref('tvAntiga'));
    r.classList.toggle('sem-aniver', !pref('aniver'));
  }
  aplicaPrefsHtml();
  // reduced-motion do sistema, respeitando a escolha do usuário
  function movimentoReduzido() {
    if (pref('movimento') === 'reduzir') return true;
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
