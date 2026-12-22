  // ===== SVG ICONS =====
  var svgFerias = '<span class="ms range-item-icon" aria-hidden="true">beach_access</span>';
  var svgAtest = '<span class="ms range-item-icon" aria-hidden="true">coronavirus</span>';

  // ===== RENDERERS =====
  function renderPeriodLabel() {
    var lbl = fmtDateBr(toStr(period.inicio))+' — '+fmtDateBr(toStr(period.fim));
    $('periodLabel').textContent = lbl;
  }

  function renderCalSummary(st) {
    var ausencias = st.diasFerias + st.diasAtest + st.diasAbono;
    var items = [
      {v:st.diasUteis,l:'Úteis',c:''},
      {v:st.diasTrab,l:'Trabalhados',c:'accent-c'},
      {v:st.diasRest,l:'Restantes',c:st.diasRest<=3?'warn':''},
      {v:ausencias,l:'Ausências',c:ausencias>0?'negative':''}
    ];
    // abonos parciais do Ícarus no período
    var abonoTotal = st.abonoMinutos||0;
    items.push({v:fmtDur(abonoTotal),l:'Abono Período',c:'positive'});
    setHTML($('calSummary'), items.map(function(i){
      return '<div class="cal-stat"><div class="cal-stat-val '+i.c+'">'+i.v+'</div><div class="cal-stat-lbl">'+i.l+'</div></div>';
    }).join(''));
    renderCalMonth();
  }

  // mini-calendário do período (26 → 25): cada dia pintado pelo que ele é
  var CAL_TIPOS = {
    work:  {l:'Trabalhado', c:'var(--ch-1)'},
    rest:  {l:'A trabalhar', c:'var(--ch-neutral)'},
    hol:   {l:'Feriado', c:'var(--ch-2)'},
    fer:   {l:'F\u00e9rias', c:'var(--ch-3)'},
    atest: {l:'Atestado', c:'var(--ch-4)'},
    abono: {l:'Abono', c:'var(--ch-5)'}
  };
  function renderCalMonth() {
    var host=$('calMonth'); if(!host) return;
    var hd=getActiveHolidayDates(), abInt=getAbonoIntegralDates(), todayStr=toStr(new Date()), nomes={}, cont={};
    holidays.concat(customHolidays).forEach(function(h){ nomes[h.date]=h.name; });
    var meses=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
    var html='<div class="cal-grid ch-reveal">'+['D','S','T','Q','Q','S','S'].map(function(w){return '<span class="cal-wd">'+w+'</span>';}).join('');
    var d=new Date(period.inicio), i=0;
    for(var b=0;b<d.getDay();b++) html+='<span class="cal-day blank"></span>';
    while(d<=period.fim){
      var ds=toStr(d), wk=isWeekend(d), tipo, info='';
      if(hd[ds]&&!wk){ tipo='hol'; info=nomes[ds]||'Feriado'; }
      else if(wk) tipo='wkd';
      else if(isInRanges(ds,ferias)) tipo='fer';
      else if(isInRanges(ds,atestados)) tipo='atest';
      else if(abInt[ds]) tipo='abono';
      else tipo=ds<todayStr?'work':'rest';
      if(tipo!=='wkd') cont[tipo]=(cont[tipo]||0)+1;
      var abE=abonoEmpresa(ds), parc=!!abE||abonos.some(function(a){return a.tipo==='parcial'&&a.date===ds;});
      var num=d.getDate()===1||i===0?d.getDate()+' <small>'+meses[d.getMonth()]+'</small>':d.getDate();
      var tip=['dom','seg','ter','qua','qui','sex','s\u00e1b'][d.getDay()]+' '+fmtDateBr(ds)+' &middot; <b>'+(tipo==='wkd'?'Fim de semana':CAL_TIPOS[tipo].l)+'</b>'+
        (info?'<small>'+chA(info)+'</small>':'')+(abE?'<small>'+chA(abE.nome)+': abono de '+fmtDur(abE.minutos)+', sem hora extra</small>':parc?'<small>abono parcial de horas</small>':'')+(ds===todayStr?'<small>hoje</small>':'');
      html+='<span class="cal-day t-'+tipo+(ds===todayStr?' today':'')+(parc?' parc':'')+'" style="--i:'+i+'" data-cht="'+chA(tip)+'">'+num+'</span>';
      d=addDays(d,1); i++;
    }
    html+='</div>';
    // barra empilhada: proporção dos dias de semana do período, na mesma ordem da legenda
    var ordem=['work','rest','hol','fer','atest','abono'], tot=0;
    ordem.forEach(function(k){ tot+=cont[k]||0; });
    html+='<div class="ch-stack" role="img" aria-label="'+ordem.filter(function(k){return cont[k];}).map(function(k){return CAL_TIPOS[k].l+' '+cont[k];}).join(', ')+'">'+
      ordem.filter(function(k){return cont[k];}).map(function(k,j){
        return '<i style="flex-grow:'+cont[k]+';--c:'+CAL_TIPOS[k].c+';--i:'+j+'" data-cht="'+CAL_TIPOS[k].l+' <b>'+cont[k]+' dias</b>"></i>';
      }).join('')+'</div>';
    html+='<div class="ch-legend">'+ordem.filter(function(k){return cont[k];}).map(function(k){
      return '<span><i style="--c:'+CAL_TIPOS[k].c+'"></i>'+CAL_TIPOS[k].l+' <b>'+cont[k]+'</b></span>';
    }).join('')+'</div>';
    setHTML(host,html);
  }

  // mesmo visual da lista de aniversariantes: próximos primeiro com contagem, os que já passaram no fim
  function renderHolidays() {
    var ini=toStr(period.inicio),fim=toStr(period.fim);
    var rows=allYearHolidays.map(function(h){ return {h:h,n:daysUntil(h.date)}; });
    rows.sort(function(a,b){ var pa=a.n<0,pb=b.n<0; return pa!==pb?(pa?1:-1):(pa?b.n-a.n:a.n-b.n); });
    var sep=false;
    $('holidayList').innerHTML = rows.map(function(r){
      var h=r.h,n=r.n,inPeriod=h.date>=ini&&h.date<=fim; // só os do período ficam destacados
      var checked=!disabledHolidays[h.date]?'checked':'';
      var isCustom=customHolidays.some(function(c){return c.date===h.date;});
      var cls=isCustom?' holiday-custom':'';
      var rm=isCustom?'<button class="btn-remove" aria-label="Remover" onclick="removeCustomHoliday(\''+h.date+'\')">×</button>':'';
      var nameEsc=h.name.replace(/'/g,"\\'");
      var badge=n<0?'<span class="aniver-badge">passou</span>'
        :'<span class="aniver-badge'+(n===0&&inPeriod?' hol-today':inPeriod||n<=30?' hol-soon':'')+'">'+(n===0?'hoje':n===1?'amanhã':'em '+n+'d')+'</span>';
      // data em texto; o input de data invisível por cima mantém a edição
      // divisória antes do primeiro feriado que já passou
      var div=(n<0&&!sep)?(sep=true,'<div class="hol-sep">J\u00e1 passaram</div>'):'';
      return div+'<div class="holiday-item aniver-item'+(inPeriod?'':' holiday-dim')+'"><input type="checkbox" aria-label="Considerar feriado" '+checked+' onchange="toggleHoliday(\''+h.date+'\',this.checked)">'+
        '<label class="aniver-date hol-date" title="Alterar data">'+fmtDateBr(h.date)+' <small>'+['dom','seg','ter','qua','qui','sex','sáb'][fromStr(h.date).getDay()]+'</small>'+
        '<input type="date" aria-label="Alterar data de '+h.name+'" value="'+h.date+'" onclick="try{this.showPicker()}catch(e){}" onchange="updateHolidayDate(\''+nameEsc+'\',\''+h.date+'\',this.value)"></label>'+
        '<span class="holiday-name'+cls+'">'+h.name+'</span>'+badge+rm+'</div>';
    }).join('');
  }

  function renderAbonos() {
    var ini=toStr(period.inicio),fim=toStr(period.fim);
    var c=$('abonoList');
    if(!abonos.length){c.innerHTML='<div class="empty-hint">Nenhum abono registrado</div>';return;}
    var sorted=abonos.slice().sort(function(a,b){return a.date<b.date?-1:1;});
    c.innerHTML=sorted.map(function(a,idx){
      var inPeriod=a.date>=ini&&a.date<=fim;
      var dim=inPeriod?'':' abono-dim';
      var badge=inPeriod?'<span class="abono-period-badge">período</span>':'';
      var tipoLabel=(a.tipo==='integral'?'Dia inteiro':fmtDur(a.minutos)+' de abono')+(a.motivo?' <span class="src-motivo">'+a.motivo+'</span>':'');
      if(a.src==='icarus') badge+='<span class="src-icarus">Ícarus</span>';
      var realIdx=abonos.indexOf(a);
      return '<div class="abono-item'+dim+'"><span class="abono-date">'+fmtDateBr(a.date)+'</span><span class="abono-tipo">'+tipoLabel+'</span>'+badge+'<button class="btn-remove" aria-label="Remover" onclick="removeAbono('+realIdx+')">×</button></div>';
    }).join('');
  }

  function renderRangeList(containerId, ranges, removeFunc, icon) {
    var c = $(containerId);
    if (!ranges.length) { c.innerHTML = '<div class="empty-hint">Nenhum registro</div>'; return; }
    c.innerHTML = ranges.map(function(r, idx){
      var days = Math.round((fromStr(r.fim)-fromStr(r.inicio))/86400000)+1;
      var src=r.src==='icarus'?'<span class="src-icarus" title="'+(r.motivo||'')+'">Ícarus</span>':'';
      return '<div class="range-item">'+icon+'<span class="range-item-text">'+fmtDateBr(r.inicio)+' — '+fmtDateBr(r.fim)+(r.motivo?' <span class="src-motivo">'+r.motivo+'</span>':'')+'</span>'+src+'<span class="range-item-days">'+days+'d</span><button class="btn-remove" aria-label="Remover" onclick="'+removeFunc+'('+idx+')">×</button></div>';
    }).join('');
  }

  // ===== VIDA (M3 Expressive): helpers =====
  // só toca o DOM quando o HTML muda — preserva animações CSS entre os ticks de 1s
  function setHTML(el, html) { if (el.__h !== html) { el.__h = html; el.innerHTML = html; } }
  // odômetro: dígitos que mudaram rolam de baixo pra cima
  function odoSet(el, str) {
    var prev = el.__od || '';
    if (prev === str) return;
    var html = '';
    for (var i = 0; i < str.length; i++) {
      html += '<span class="od' + (prev[i] !== str[i] ? ' od-t' : '') + '">' + str[i] + '</span>';
    }
    el.innerHTML = html; el.__od = str;
  }
  // confete discreto ao cumprir as 8h (1x por dia)
  function celebrate() {
    var host = $('secPanorama'); if (!host || host.querySelector('.confetti')) return;
    var wrap = document.createElement('div'); wrap.className = 'confetti';
    var cores = ['var(--accent)', 'var(--green)', 'var(--blue)', 'var(--purple)', 'var(--orange)'];
    for (var i = 0; i < 26; i++) {
      var p = document.createElement('i');
      p.style.left = (6 + Math.random() * 88) + '%';
      p.style.background = cores[i % cores.length];
      p.style.animationDelay = (Math.random() * .4) + 's';
      p.style.animationDuration = (1.2 + Math.random() * .9) + 's';
      wrap.appendChild(p);
    }
    host.appendChild(wrap);
    setTimeout(function () { wrap.remove(); }, 2600);
  }

  function renderBoard(st) {
    var board=$('board'), exits=calcExits(st);
    if(!exits.length){setHTML(board,'<div class="board-empty">Insira o horário de entrada</div>');return;}
    var now=nowMins(),foundNext=false,placedNow=false,saiu=st.saidaReal!=null;
    var nowRow='<div class="tl-now"><span class="tl-now-dot"></span><span class="tl-now-chip">'+nowTimeStr()+' &middot; agora</span><span class="tl-now-line"></span></div>';
    var html='<div class="tl">';
    exits.forEach(function(e){
      var rem=e.exit-now,status='future';
      if(saiu) status=e.exit<=st.saidaReal?'passed':'missed';
      else if(rem<=0)status='passed'; else if(!foundNext){status='next';foundNext=true;}
      if(rem>0&&!placedNow){html+=nowRow;placedNow=true;}   // "agora" sempre na ordem do horário
      var badge=status==='passed'?'LIVRE':status==='missed'?'N&Atilde;O ATINGIDA':fmtRem(rem);
      var rm=e.custom?'<button class="tl-remove" aria-label="Remover meta" onclick="removeMeta(\''+e.id+'\')" title="Remover meta">&times;</button>':'';
      var nl=(e.noLunch?' <span class="nolunch-chip">sem almo&ccedil;o</span>':'')+(e.zerar?' <span class="nolunch-chip zerar-chip" title="É também a saída de hoje no plano da Projeção">plano do banco</span>':'');
      html+='<div class="tl-item '+(status==='missed'?'future missed':status)+'" data-color="'+e.color+'"'+(status==='missed'?' title="Voc&ecirc; saiu &agrave;s '+fmtTime(st.saidaReal)+', antes desta meta"':'')+'>'+
        '<span class="tl-dot">'+(status==='passed'?'<span class="ms" aria-hidden="true">check</span>':'')+'</span>'+
        '<span class="tl-time">'+fmtTime(e.exit)+'</span>'+
        '<span class="tl-info"><span class="tl-name">'+e.label+'</span><span class="tl-dur">'+e.desc+nl+'</span></span>'+
        '<span class="tl-badge">'+badge+'</span>'+rm+'</div>';
    });
    if(!placedNow)html+=nowRow; // todas as metas já passaram: agora fica no fim da linha
    html+='</div>';
    setHTML(board,html);
  }


  function renderDash(st) {
    var trabEl=$('trabalhado'), restEl=$('dashRestante'), intEl=$('dashIntervalo');

    // Banco: o próprio saldo do Ícarus (campo digitável), na cor do sinal; abonos parciais ainda fora dele, embaixo
    var sEl=$('saldoIcarus'), sv=st.saldoIcarus;
    sEl.classList.toggle('positive',sv!=null&&sv>=0); sEl.classList.toggle('negative',sv!=null&&sv<0);
    var sub=st.abonoPend?'+'+fmtDur(st.abonoPend)+' de abonos':'';
    if($('dashBancoSub').textContent!==sub) $('dashBancoSub').textContent=sub;
    // campo já corrigido: o rótulo mostra o saldo como está no Ícarus
    var cor=saldoIcarusOrig!=null?saldoCorrecao():{min:0}, cEl=$('dashBancoCerto');
    cEl.hidden=!cor.min;
    if(cor.min){
      var partes=[];
      if(cor.falta.min) partes.push('o \u00cdcarus deixou de contar '+fmtDur(cor.falta.min)+' ('+cor.falta.n+' dia'+(cor.falta.n>1?'s':'')+')');
      cor.nl.forEach(function(a){ partes.push('abono de '+fmtDur(a.ab)+' em '+fmtDateBr(a.d)+' ainda n\u00e3o lan\u00e7ado pelo RH (+'+fmtDur(a.min)+(a.min>a.ab?', a toler\u00e2ncia completa o dia':'')+')'); });
      var cTxt='\u00cdcarus '+fmtSaldo(saldoIcarusOrig), cTip='O \u00cdcarus mostra '+fmtSaldo(saldoIcarusOrig)+'. O valor acima j\u00e1 soma +'+fmtDur(cor.min)+': '+partes.join('; ')+'.';
      cEl.classList.toggle('so-abono',!cor.falta.min);
      if(cEl.textContent!==cTxt) cEl.textContent=cTxt;
      if(cEl.title!==cTip){ cEl.title=cTip; cEl.setAttribute('aria-label',cTip); }
    }
    var velho=saldoDefasado(), vEl=$('dashBancoVelho'), vTip=velho?'Saldo de '+fmtDateBr(saldoIcarusDate)+': h\u00e1 dias \u00fateis mais recentes. Sincronize com o \u00cdcarus.':'';
    vEl.hidden=!velho; if(vEl.title!==vTip){ vEl.title=vTip; vEl.setAttribute('aria-label',vTip); }

    if(st.entrada==null){
      trabEl.textContent='--:--';
      restEl.textContent='--:--'; restEl.className='dash-tile-val';
      intEl.textContent='--:--';
      dayRingSet(st,0);
      return;
    }
    // fim do dia: saída batida congela o cálculo; intervalo em andamento não conta como trabalho
    var worked=st.worked,lunch=st.breaks;
    trabEl.textContent=fmtDur(worked);
    // 8h cumpridas: celebração discreta, uma vez por dia
    var jh=regraDia(toStr(new Date())).jornada;   // jornada, ou menos num dia de abono da empresa
    if(worked>=jh&&pref('confete')){ try{ var tk=toStr(new Date()); if(localStorage.getItem('calc-celebrated')!==tk){ localStorage.setItem('calc-celebrated',tk); celebrate(); } }catch(e2){} }
    var restante=Math.max(0,jh-worked);
    restEl.textContent=fmtDur(restante);
    restEl.className='dash-tile-val'+(restante<=0?' positive':'');
    intEl.textContent=fmtDur(lunch);
    dayRingSet(st,worked);
  }

  // anéis do Panorama. Anel principal = da entrada até a saída das 8h (8h + almoço), com os trechos de trabalho e
  // de intervalo no tempo. Em volta, um anel fino por meta que vem depois das 8h, em sequência: cada um conta só o
  // tempo da saída da meta anterior até a dele, e só aparece quando a anterior foi atingida (metas antes das 8h ficam
  // no card de metas). O conjunto é dimensionado só pelos anéis visíveis: o principal encolhe quando surge um novo.
  // Os círculos são reaproveitados entre renders, então avanço, anel novo e reescala animam pelo CSS.
  function dayRingSet(st,worked) {
    var host=$('dayRingSvg'), j=regraDia(toStr(new Date())).jornada, done=worked>=j, now=nowMins();
    $('dayRing').classList.toggle('done',done);
    var lbl=done?(worked>j?'+'+fmtDur(worked-j)+' extra':fmtHoras(j)+' cumpridas'):j-worked<=30?'faltam '+fmtDur(j-worked):Math.floor(worked/j*100)+'% de '+fmtDur(j);
    if($('dayRingLbl').textContent!==lbl) $('dayRingLbl').textContent=lbl;
    var aria='Trabalhado '+fmtDur(worked)+' de '+fmtDur(j);
    if($('dayRing').getAttribute('aria-label')!==aria) $('dayRing').setAttribute('aria-label',aria);
    var cTip='<b>Trabalhado hoje: '+fmtDur(worked)+'</b><small>Horas l&iacute;quidas, sem os intervalos &middot; '+lbl+'</small>', cEl=$('dayRingCentro');
    if(cEl&&cEl.getAttribute('data-cht')!==cTip) cEl.setAttribute('data-cht',cTip);

    // volta inteira do anel = a jornada de 8h (saída = entrada + 8h + almoço); as metas que saem depois dela viram anéis
    var ex=calcExits(st), okr=st.entrada!=null?{exit:st.entrada+j+(j<=REGRA.almocoApos?0:st.almoco)}:null, outer=[];
    if(okr) ex.forEach(function(e){ if(e.exit>okr.exit) outer.push(e); });
    outer.sort(function(a,b){ return a.exit-b.exit; });
    // só entram os anéis já liberados (meta anterior atingida); o tamanho do conjunto acompanha
    var fim=st.saidaReal!=null, end=fim?st.saidaReal:now;
    outer=outer.filter(function(e,k){ return st.entrada!=null&&end>=(k?outer[k-1]:okr).exit; });
    // geometria: anel principal r0/traço 8; anéis de meta com traço 3,5 e 2 de folga, de dentro para fora.
    // viewBox fixo; tudo é escalado por k para caber — assim raio e espessura também animam quando entra um anel.
    // Aero 3D: o miolo é uma esfera de vidro com água na altura do que já foi trabalhado; o anel afina para dar lugar a ela
    var esf=document.documentElement.getAttribute('data-cena')==='aero3d';
    var r0=esf?31.5:29, sw0=esf?4.5:8, sw=3.5, gap=2, rr=[];
    outer.forEach(function(e,i){ rr.push(r0+sw0/2+gap+sw/2+i*(sw+gap)); });
    var R=(rr.length?rr[rr.length-1]+sw/2:r0+sw0/2)+1, k=49/R;

    if(esf) esferaSet((r0-sw0/2-1.2)*k, chClamp(worked/j,0,1));
    $('dayRing').style.setProperty('--dm',chN((r0-sw0/2)*k*2));   // diâmetro livre no miolo, em % (o número se ajusta a ele)
    // elementos criados uma vez e reaproveitados por chave: as mudanças de traço passam pela transição do CSS
    if(!host.__g){
      host.innerHTML='<svg class="rr" viewBox="-50 -50 100 100" aria-hidden="true"><g transform="rotate(-90)"></g></svg>';
      host.__g=host.querySelector('g'); host.__els={};
    }
    var g=host.__g, els=host.__els, want={};
    function put(key,cls,r,w,t0,t1,o){
      o=o||{};
      var len=chN(chClamp(t1-t0,0,1)*100), off=chN(-t0*100), el=els[key], fresh=!el;
      if(fresh){
        el=document.createElementNS('http://www.w3.org/2000/svg','circle');
        el.setAttribute('pathLength','100');
        el.style.r=chN(r*k)+"px"; el.style.strokeWidth=chN(w*k);
        el.style.strokeDasharray='0 100'; el.style.strokeDashoffset=off;
        if(o.delay) el.style.transitionDelay=o.delay+'s';
        g.appendChild(el); els[key]=el;
      }
      want[key]=1;
      var c=cls+(len<=0?' zero':'');
      if(el.getAttribute('class')!==c) el.setAttribute('class',c);
      if(o.color&&el.getAttribute('data-color')!==o.color) el.setAttribute('data-color',o.color);
      if(o.tip!=null&&el.getAttribute('data-cht')!==o.tip) el.setAttribute('data-cht',o.tip);
      // alvo sempre guardado no elemento: se outro render vier antes do quadro inicial, vale o mais recente
      el.__t={r:chN(r*k),w:chN(w*k),len:len,off:off};
      var apply=function(){
        var t=el.__t, v=t.r+'|'+t.w+'|'+t.len+'|'+t.off;
        if(el.__v===v) return; el.__v=v;
        el.style.r=t.r+"px"; el.style.strokeWidth=t.w; el.style.strokeDasharray=t.len+' 100'; el.style.strokeDashoffset=t.off;
      };
      if(fresh){
        el.__wait=true;
        requestAnimationFrame(function(){ requestAnimationFrame(function(){
          el.__wait=false; apply();
          if(o.delay) setTimeout(function(){ el.style.transitionDelay=''; },(o.delay+1.2)*1000);
        }); });
      } else if(!el.__wait) apply();
    }
    put('track','rr-track',r0,sw0,0,1,{tip:st.entrada==null
      ?'<b>Jornada de '+fmtHoras(j)+'</b><small>Uma volta inteira = '+fmtHoras(j)+' de trabalho. Bata a entrada para o anel come&ccedil;ar.</small>'
      :'<b>'+(done?fmtHoras(j)+' cumpridas':'Falta para as '+fmtHoras(j)+': '+fmtDur(j-worked))+'</b><small>Uma volta inteira = '+fmtHoras(j)+' de trabalho, da entrada ('+fmtTime(st.entrada)+
        ') at&eacute; a sa&iacute;da das '+fmtHoras(j)+' ('+fmtTime(okr.exit)+')</small>'});
    if(st.entrada!=null&&okr){
      var span=okr.exit-st.entrada, p=punchValues().filter(Boolean).map(parseTime);
      function T(m){ return chClamp((m-st.entrada)/span,0,1); }
      // vão mínimo no topo até as 8h fecharem, para não parecer completo antes da hora
      var lim=done?1:0.985;
      for(var i=0;i<p.length;i++){
        var a=p[i], b=i+1<p.length?p[i+1]:(fim?null:now);
        if(b==null||b<=a) continue;
        var brk=i%2===1, t0=Math.min(T(a),lim), t1=Math.min(T(b),lim);
        // ao surgir, cada trecho começa quando o anterior chegaria nele: o anel "desenha" em sequência
        put('seg'+i,'rr-seg '+(brk?'rr-brk':'rr-work'),r0,brk?sw0*0.55:sw0,t0,t1,{delay:chN(t0*0.9),
          tip:'<b>'+(brk?'Intervalo':'Trabalho')+' '+fmtTime(a)+'&ndash;'+(i+1<p.length?fmtTime(b):'agora')+'</b><small>'+fmtDur(b-a)+' &middot; '+
            (brk?'almo&ccedil;o ou pausa: n&atilde;o conta como trabalho':'conta para as '+fmtHoras(j)+'')+(i+1<p.length?'':' (em andamento)')+'</small>'});
      }
      // anéis das metas: trilho na cor da meta + progresso da saída da meta anterior até a dela
      outer.forEach(function(e,q){
        var prev=q?outer[q-1]:okr;
        var f=chClamp((end-prev.exit)/Math.max(1,e.exit-prev.exit),0,1), passed=end>=e.exit, shown=passed?1:Math.min(f,0.97);
        var tip='<b>'+e.label+' '+fmtTime(prev.exit)+'&ndash;'+fmtTime(e.exit)+'</b><small>'+e.desc+' &middot; '+(passed?'atingida':fim?'n&atilde;o atingida (sa&iacute;da &agrave;s '+fmtTime(end)+')':'faltam '+fmtDur(e.exit-now))+
          '<br>Anel de fora: enche da sa&iacute;da '+(q?'da meta anterior ('+outer[q-1].label+')':'das '+fmtHoras(j)+'')+' at&eacute; a desta meta</small>';
        var d=chN(0.6+q*0.25);
        put('mt'+e.id,'rr-meta rr-mtrack',rr[q],sw,0,1,{color:e.color,delay:d});
        put('mv'+e.id,'rr-meta rr-mval',rr[q],sw,0,shown,{color:e.color,delay:d});
        put('mh'+e.id,'rr-meta rr-hit',rr[q],sw+gap,0,1,{color:e.color,tip:tip});
      });
    }
    Object.keys(els).forEach(function(key){ if(!want[key]){ els[key].remove(); delete els[key]; } });
  }

  // esfera do Panorama (Aero 3D): raio em % do quadro do anel e nível da água de 0 a 1; o CSS anima as mudanças
  function esferaSet(raio,nivel) {
    var pai=$('dayRing'), e=pai.querySelector('.esfera');
    if(!e){
      e=document.createElement('div'); e.className='esfera'; e.setAttribute('aria-hidden','true');
      e.innerHTML='<i class="esf-agua"><b class="esf-onda atras"></b><b class="esf-onda"></b><b class="esf-corpo"></b></i><i class="esf-bolhas"><b></b><b></b><b></b><b></b><b></b></i><i class="esf-vidro"></i>';
      e.style.setProperty('--n','0'); pai.insertBefore(e,$('dayRingCentro'));
      e.getBoundingClientRect();   // parte do vazio: a água sobe ao abrir
    }
    e.style.setProperty('--re',chN(raio)+'%');
    e.style.setProperty('--n',nivel<=0?'-.12':chN(.05+nivel*.87));   // cheia, ainda sobra ar para ver a ondinha
    e.classList.toggle('vazia',nivel<=0);
  }
  // trocar de tema muda a geometria do anel na hora
  new MutationObserver(function(){ if($('dayRingSvg').__g) render(); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-cena']});

  function updateClock() {
    var d=new Date(), el=$('clock');
    if(!el.__built){ el.innerHTML='<span id="clockMain"></span><span class="clock-sec" id="clockSec"></span>'; el.__built=true; }
    odoSet($('clockMain'), String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'));
    odoSet($('clockSec'), String(d.getSeconds()).padStart(2,'0'));
  }
  function updateTimer() {
    var entrada=firstPunch();
    if(entrada==null){$('timer').textContent='';return;}
    var now=nowSecs(),entry=entrada*60;
    if(now<entry){$('timer').textContent='';return;}
    var e=now-entry;
    $('timer').textContent='No local há '+Math.floor(e/3600)+':'+String(Math.floor((e%3600)/60)).padStart(2,'0')+':'+String(e%60).padStart(2,'0');
  }

