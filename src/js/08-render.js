  // ===== SVG ICONS =====
  var svgFerias = '<span class="ms range-item-icon" aria-hidden="true">beach_access</span>';
  var svgAtest = '<span class="ms range-item-icon" aria-hidden="true">coronavirus</span>';

  // ===== RENDERERS =====
  function renderPeriodLabel() {
    var lbl = fmtDateBr(toStr(period.inicio))+' — '+fmtDateBr(toStr(period.fim));
    $('periodLabel').textContent = lbl;
    $('bankPeriodLabel').textContent = lbl;
  }

  function renderCalSummary(st) {
    var ausencias = st.diasFerias + st.diasAtest + st.diasAbono;
    var items = [
      {v:st.diasUteis,l:'Úteis',c:''},
      {v:st.diasTrab,l:'Trabalhados',c:'accent-c'},
      {v:st.diasRest,l:'Restantes',c:st.diasRest<=3?'warn':''},
      {v:ausencias,l:'Ausências',c:ausencias>0?'negative':''}
    ];
    // abono de 48 min só nos dias úteis trabalhados até 30/11/2026 (escala 44h) + abonos parciais do Ícarus
    var abonoTotal = st.abonoTrab + st.abonoRest + (st.abonoMinutos||0);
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
    var html='<div class="cal-grid">'+['D','S','T','Q','Q','S','S'].map(function(w){return '<span class="cal-wd">'+w+'</span>';}).join('');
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
      var parc=abonos.some(function(a){return a.tipo==='parcial'&&a.date===ds;});
      var num=d.getDate()===1||i===0?d.getDate()+' <small>'+meses[d.getMonth()]+'</small>':d.getDate();
      var tip=['dom','seg','ter','qua','qui','sex','s\u00e1b'][d.getDay()]+' '+fmtDateBr(ds)+' &middot; <b>'+(tipo==='wkd'?'Fim de semana':CAL_TIPOS[tipo].l)+'</b>'+
        (info?'<small>'+chA(info)+'</small>':'')+(parc?'<small>abono parcial de horas</small>':'')+(ds===todayStr?'<small>hoje</small>':'');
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

  // metas de saída: lista compacta; o "agora" e a posição de cada meta ficam na linha do dia logo abaixo
  function renderBoard(st) {
    var board=$('board'), exits=calcExits(st);
    if(!exits.length){setHTML(board,'<div class="board-empty">Insira o horário de entrada</div>');return;}
    var now=nowMins(),foundNext=false;
    var html='<div class="tl mt">';
    exits.forEach(function(e){
      var rem=e.exit-now,status='future';
      if(rem<=0)status='passed'; else if(!foundNext){status='next';foundNext=true;}
      var badge=status==='passed'?'LIVRE':fmtRem(rem);
      var rm=e.custom?'<button class="tl-remove" aria-label="Remover meta" onclick="removeMeta(\''+e.id+'\')" title="Remover meta">&times;</button>':'';
      var nl=e.noLunch?' <span class="nolunch-chip">sem almo&ccedil;o</span>':'';
      html+='<div class="tl-item '+status+'" data-color="'+e.color+'" data-id="'+e.id+'">'+
        '<span class="tl-dot">'+(status==='passed'?'<span class="ms" aria-hidden="true">check</span>':'')+'</span>'+
        '<span class="tl-time">'+fmtTime(e.exit)+'</span>'+
        '<span class="tl-info"><span class="tl-name">'+e.label+'</span><span class="tl-dur">'+e.desc+nl+'</span></span>'+
        '<span class="tl-badge">'+badge+'</span>'+rm+'</div>';
    });
    html+='</div>';
    setHTML(board,html);
  }
  // passar o mouse/foco numa meta da lista acende a marca dela na linha do dia
  (function(){
    function hl(ev,on){
      var r=ev.target.closest&&ev.target.closest('#board .tl-item[data-id]'); if(!r) return;
      var id=r.getAttribute('data-id');
      document.querySelectorAll('#dayStrip .ds-meta[data-id="'+id+'"], #dayRingSvg [data-id="'+id+'"]').forEach(function(m){ m.classList.toggle('hl',on); });
    }
    document.addEventListener('pointerover',function(e){hl(e,true);});
    document.addEventListener('pointerout',function(e){hl(e,false);});
  })();


  function renderBank(st) {
    var c=$('bankResults'),bank=calcBank(st);
    if(!bank){
      setHTML(c,'<div class="empty-hint">'+(st.saldoIcarus==null
        ?'Informe o Saldo Icarus na aba Hoje para ver o banco.'
        :'Nenhum dia útil restante no período.')+'</div>');
      return;
    }
    function tile(v,l,cls){ return '<div class="cal-stat"><div class="cal-stat-val '+(cls||'')+'">'+v+'</div><div class="cal-stat-lbl">'+l+'</div></div>'; }
    var todayStr=toStr(new Date());

    // Hero: saldo atual + de onde ele vem
    var lim=Math.abs(plrLimit());
    var html='<div class="bank-layout"><div class="bank-hero '+(bank.saldoPos>=0?'pos':'neg')+'">'+
      chGauge(bank.saldoPos,lim,{minLbl:fmtSaldo(-lim)+' PLR',maxLbl:fmtSaldo(lim)})+
      '<div class="bank-hero-row"><div class="bank-hero-val '+(bank.saldoPos>=0?'positive':'negative')+'">'+chCu('bankHero',bank.saldoPos,'saldo')+'</div>'+
      (bank.ant.pendente?'<span class="ms ant-warn" role="img" tabindex="0" aria-label="'+abonoAntTip(bank.ant)+'" title="'+abonoAntTip(bank.ant)+'">warning</span>':'')+'</div>'+
      '<div class="bank-hero-src">Icarus <b>'+fmtSaldo(st.saldoIcarus)+'</b>'+
        (saldoIcarusDate?' ('+fmtDateBr(saldoIcarusDate)+')':'')+
        (st.diasTrabAbono?' + abono <b>'+fmtDur(48)+'</b> × <b>'+st.diasTrabAbono+'</b> dias trabalhados':'')+
        (st.abonoMinutos?' + <b>'+fmtDur(st.abonoMinutos)+'</b> de abonos parciais':'')+
        (bank.ant.pendente?' + abono do per\u00edodo anterior <b>'+fmtDur(bank.ant.mins)+'</b>':'')+'</div>';
    // o saldo é naturalmente "de ontem"; só está defasado se houver dia ÚTIL completo depois dele
    var saldoStale=false;
    if(saldoIcarusDate){
      var hdStale=getActiveHolidayDates(), dStale=addDays(fromStr(saldoIcarusDate),1);
      while(toStr(dStale)<todayStr){
        if(!isWeekend(dStale)&&!hdStale[toStr(dStale)]){saldoStale=true;break;}
        dStale=addDays(dStale,1);
      }
    }
    if(saldoStale)
      html+='<div class="bank-stale">Saldo de '+fmtDateBr(saldoIcarusDate)+' — há dias úteis mais recentes, sincronize na aba Hoje</div>';
    html+='</div>';

    html+='<div class="bank-side">';
    // Para zerar até o fim do período
    var metaDia=tolMeta(Math.max(0,480-bank.porDia)); // 8h líquidas/dia ± ajuste do saldo, respeitando a tolerância de hoje
    html+='<div class="bank-sec-title">Para zerar até '+fmtDateBr(toStr(period.fim))+'</div>';
    html+='<div class="bank-tiles">';
    html+=tile(bank.diasRest,'Dias úteis restantes','');
    html+=tile(fmtDur(metaDia),'Trabalhe por dia',bank.porDia<0?'warn':'positive');
    // saída de hoje vem do mesmo motor da Projeção (respeita travas, faltas e saída máxima)
    var proj=calcProjection(bank),saidaHoje=null,hojeNaProj=false;
    if(proj) proj.dayConfigs.forEach(function(dc){ if(dc.date===proj.todayStr){hojeNaProj=true;saidaHoje=dc.saida;} });
    if(!hojeNaProj&&bank.saidaBonus!=null) saidaHoje=Math.round(bank.saidaBonus);
    if(saidaHoje!=null)
      html+=tile(fmtTime(saidaHoje),'Saindo hoje às','accent-c');
    html+='</div>';

    // PLR
    html+='<div class="bank-sec-title">PLR</div>';
    html+='<div class="bank-tiles">';
    html+=tile(fmtSaldo(plrLimit()),'Limite do período','');
    html+=tile(fmtSaldo(bank.margemPlr),'Margem até o limite',bank.margemPlr>0?'positive':'negative');
    html+=tile(fmtSaldo(bank.plrPorDia),'Tolerância por dia',bank.plrPorDia>0?'positive':'negative');
    html+='</div></div></div>';

    setHTML(c,html); chCount(c);
  }

  function renderDash(st) {
    var trabEl=$('trabalhado'), restEl=$('dashRestante'), intEl=$('dashIntervalo'), bancoEl=$('dashBanco');

    // Banco (independe da entrada; depende do saldo Icarus)
    var bank=calcBank(st);
    if(bank){
      bancoEl.textContent=fmtSaldo(bank.saldoPos);
      bancoEl.className='dash-tile-val '+(bank.saldoPos>=0?'positive':'negative');
    } else {
      bancoEl.textContent='--:--'; bancoEl.className='dash-tile-val';
    }
    var warnEl=$('dashBancoWarn'),tip=bank&&bank.ant.pendente?abonoAntTip(bank.ant):'';
    warnEl.hidden=!tip;
    if(warnEl.title!==tip){ warnEl.title=tip; warnEl.setAttribute('aria-label',tip); }

    if(st.entrada==null){
      trabEl.textContent='--:--';
      restEl.textContent='--:--'; restEl.className='dash-tile-val';
      intEl.textContent='--:--';
      dayRingSet(st,0);
      setHTML($('dayStrip'),'');
      return;
    }
    // fim do dia: saída batida congela o cálculo; intervalo em andamento não conta como trabalho
    var worked=st.worked,lunch=st.breaks;
    trabEl.textContent=fmtDur(worked);
    // 8h cumpridas: celebração discreta, uma vez por dia
    if(worked>=480){ try{ var tk=toStr(new Date()); if(localStorage.getItem('calc-celebrated')!==tk){ localStorage.setItem('calc-celebrated',tk); celebrate(); } }catch(e2){} }
    var restante=Math.max(0,480-worked);
    restEl.textContent=fmtDur(restante);
    restEl.className='dash-tile-val'+(restante<=0?' positive':'');
    intEl.textContent=fmtDur(lunch);
    dayRingSet(st,worked);
    renderDayStrip(st);
  }

  // anéis do Panorama. Anel principal = da entrada até a saída das 8h (8h + almoço), com os trechos de trabalho e
  // de intervalo no tempo. Em volta, um anel fino por meta que vem depois das 8h, em sequência: cada um conta só o
  // tempo da saída da meta anterior até a dele, e só aparece quando a anterior foi atingida (metas antes das 8h ficam
  // na lista e na barra). O conjunto é dimensionado só pelos anéis visíveis: o principal encolhe quando surge um novo.
  // Sem animação nos traços (o SVG é refeito a cada minuto).
  function dayRingSet(st,worked) {
    var host=$('dayRingSvg'), j=480, done=worked>=j, now=nowMins();
    $('dayRing').classList.toggle('done',done);
    var lbl=done?(worked>j?'+'+fmtDur(worked-j)+' extra':'8h cumpridas'):j-worked<=30?'faltam '+fmtDur(j-worked):Math.floor(worked/j*100)+'% de 8:00';
    if($('dayRingLbl').textContent!==lbl) $('dayRingLbl').textContent=lbl;
    var aria='Trabalhado '+fmtDur(worked)+' de 8:00';
    if($('dayRing').getAttribute('aria-label')!==aria) $('dayRing').setAttribute('aria-label',aria);

    var ex=calcExits(st), okr=null, outer=[];
    ex.forEach(function(e){ if(e.id==='okr') okr=e; });
    if(okr) ex.forEach(function(e){ if(e!==okr&&e.exit>okr.exit) outer.push(e); });
    outer.sort(function(a,b){ return a.exit-b.exit; });
    // só entram os anéis já liberados (meta anterior atingida); o tamanho do conjunto acompanha
    var endV=st.saidaReal!=null?st.saidaReal:now;
    outer=outer.filter(function(e,k){ return st.entrada!=null&&endV>=(k?outer[k-1]:okr).exit; });
    // geometria: anel principal r0/traço 8; anéis de meta com traço 3,5 e 2 de folga, de dentro para fora
    var r0=29, sw0=8, sw=3.5, gap=2, rr=[];
    outer.forEach(function(e,i){ rr.push(r0+sw0/2+gap+sw/2+i*(sw+gap)); });
    var R=(rr.length?rr[rr.length-1]+sw/2:r0+sw0/2)+1, vb=chN(-R)+' '+chN(-R)+' '+chN(2*R)+' '+chN(2*R);
    function circ(r,cls,t0,t1,attrs){
      var len=chN(chClamp(t1-t0,0,1)*100); if(len<=0) return '';
      return '<circle class="'+cls+'" r="'+r+'" pathLength="100" stroke-dasharray="'+len+' 100" stroke-dashoffset="'+chN(-t0*100)+'"'+(attrs||'')+'/>';
    }
    var svg='<svg class="rr" viewBox="'+vb+'" aria-hidden="true"><g transform="rotate(-90)">';
    svg+='<circle class="rr-track" r="'+r0+'" style="stroke-width:'+sw0+'"/>';
    var fim=st.saidaReal!=null, end=fim?st.saidaReal:now;
    if(st.entrada!=null&&okr){
      var span=okr.exit-st.entrada, p=punchValues().filter(Boolean).map(parseTime);
      function T(m){ return chClamp((m-st.entrada)/span,0,1); }
      // vão mínimo no topo até as 8h fecharem, para não parecer completo antes da hora
      var lim=done?1:0.985;
      for(var i=0;i<p.length;i++){
        var a=p[i], b=i+1<p.length?p[i+1]:(fim?null:now);
        if(b==null||b<=a) continue;
        var brk=i%2===1, t0=Math.min(T(a),lim), t1=Math.min(T(b),lim);
        svg+=circ(r0,'rr-seg '+(brk?'rr-brk':'rr-work'),t0,t1,' style="stroke-width:'+(brk?sw0*0.55:sw0)+'" data-cht="'+(brk?'Intervalo':'Trabalho')+' <b>'+fmtTime(a)+'&ndash;'+fmtTime(b)+'</b><small>'+fmtDur(b-a)+'</small>"');
      }
      // anéis das metas: trilho na cor da meta + progresso da entrada até a saída dela
      outer.forEach(function(e,k){
        var prev=k?outer[k-1]:okr;
        var f=chClamp((end-prev.exit)/Math.max(1,e.exit-prev.exit),0,1), passed=end>=e.exit, shown=passed?1:Math.min(f,0.97);
        var tip='<b>'+e.label+'</b> '+fmtTime(prev.exit)+'&ndash;'+fmtTime(e.exit)+'<small>'+e.desc+' &middot; '+(passed?'atingida':'faltam '+fmtDur(e.exit-now))+'</small>';
        svg+='<g class="rr-meta'+(passed?' passed':'')+'" data-color="'+e.color+'" data-id="'+e.id+'" data-cht="'+tip+'">'+
          '<circle class="rr-mtrack" r="'+rr[k]+'" style="stroke-width:'+sw+'"/>'+
          circ(rr[k],'rr-mval',0,shown,' style="stroke-width:'+sw+'"')+
          '<circle class="rr-hit" r="'+rr[k]+'" style="stroke-width:'+(sw+gap)+'"/></g>';
      });
    } else {
      outer=[];
    }
    svg+='</g></svg>';
    setHTML(host,svg);
  }

  // linha do dia: entrada → metas de saída. Trabalho e intervalos batidos, "agora", previsão até a 1ª meta
  // ainda não atingida, marcas de cada meta e as faixas de tolerância / hora extra / além do limite CLT
  function renderDayStrip(st) {
    var host=$('dayStrip'), now=nowMins();
    var p=punchValues().filter(Boolean).map(parseTime);
    if(!p.length){ setHTML(host,''); return; }
    var fim=st.saidaReal!=null, segs=[];
    for(var i=0;i<p.length;i++){
      var a=p[i], b=i+1<p.length?p[i+1]:(fim?null:now);
      if(b==null||b<=a) continue;
      segs.push({a:a,b:b,t:i%2?'brk':'work'});
    }
    var ex=calcExits(st), by={}, maxEx=0;
    ex.forEach(function(e){ by[e.id]=e; if(e.exit>maxEx) maxEx=e.exit; });
    var last=fim?st.saidaReal:Math.max(now,p[p.length-1]);
    var nxt=null; if(!fim) ex.forEach(function(e){ if(!nxt&&e.exit>now) nxt=e; });
    var lo=Math.floor(st.entrada/60)*60, hi=Math.ceil(Math.max(last,maxEx)/60)*60;
    if(hi-lo<120) hi=lo+120;
    function P(m){ return chN(chClamp((m-lo)/(hi-lo),0,1)*100); }
    function seg(cls,x0,x1,tip){ return '<i class="'+cls+'" style="left:'+P(x0)+'%;width:'+chN(P(x1)-P(x0))+'%"'+(tip?' data-cht="'+tip+'"':'')+'></i>'; }
    var html='<div class="ds-track"><div class="ds-fill">';
    var zTol=by.completo&&by.extra, zHe=by.extra&&by.limite, zOver=by.limite&&by.limite.exit<hi;
    if(zTol) html+=seg('ds-zone z-tol',by.completo.exit,by.extra.exit,'Toler&acirc;ncia <b>'+fmtTime(by.completo.exit)+'&ndash;'+fmtTime(by.extra.exit)+'</b><small>sair aqui vale a jornada cheia</small>');
    if(zHe) html+=seg('ds-zone z-he',by.extra.exit,by.limite.exit,'Hora extra <b>'+fmtTime(by.extra.exit)+'&ndash;'+fmtTime(by.limite.exit)+'</b>');
    if(zOver) html+=seg('ds-zone z-over',by.limite.exit,hi,'Al&eacute;m do limite CLT <b>depois de '+fmtTime(by.limite.exit)+'</b>');
    if(nxt&&nxt.exit>last) html+=seg('ds-seg ds-fore',last,nxt.exit,'Previs&atilde;o <b>'+fmtTime(last)+'&ndash;'+fmtTime(nxt.exit)+'</b><small>falta '+fmtDur(nxt.exit-last)+' para '+nxt.label+'</small>');
    segs.forEach(function(sg){
      html+=seg('ds-seg ds-'+sg.t,sg.a,sg.b,(sg.t==='work'?'Trabalho':'Intervalo')+' <b>'+fmtTime(sg.a)+'&ndash;'+fmtTime(sg.b)+'</b><small>'+fmtDur(sg.b-sg.a)+'</small>');
    });
    html+='</div>';
    ex.forEach(function(e){
      var passed=e.exit<=(fim?st.saidaReal:now), cls='ds-meta'+(passed?' passed':'')+(nxt===e?' next':'');
      var tip='<b>'+e.label+'</b> '+fmtTime(e.exit)+'<small>'+e.desc+' &middot; '+(passed?'atingida':'faltam '+fmtDur(e.exit-now))+'</small>';
      html+='<span class="'+cls+'" data-color="'+e.color+'" data-id="'+e.id+'" style="left:'+P(e.exit)+'%" tabindex="0" data-cht="'+tip+'" aria-label="'+e.label+' &agrave;s '+fmtTime(e.exit)+'"></span>';
    });
    if(!fim&&now>=lo&&now<=hi) html+='<span class="ds-now" style="left:'+P(now)+'%"></span>';
    function fl(x){ return 'ds-flag'+(x>85?' r':x<12?' l':''); }
    if(fim) html+='<span class="'+fl(P(st.saidaReal))+'" style="left:'+P(st.saidaReal)+'%"><em>sa&iacute;da '+fmtTime(st.saidaReal)+'</em></span>';
    else if(nxt) html+='<span class="'+fl(P(nxt.exit))+'" style="left:'+P(nxt.exit)+'%"><em>'+nxt.label+' '+fmtTime(nxt.exit)+'</em></span>';
    html+='</div><div class="ds-hours">';
    for(var h=lo,k=0;h<=hi;h+=60,k++) html+='<span'+(k%2&&h<hi?' class="odd"':'')+' style="left:'+P(h)+'%">'+Math.floor(h/60)+'h</span>';
    html+='</div><div class="ch-legend"><span><i style="--c:var(--ch-1)"></i>Trabalho</span><span><i style="--c:var(--ch-2)"></i>Intervalo</span>'+
      (zTol?'<span><i class="z-tol"></i>Toler&acirc;ncia</span>':'')+
      (zHe?'<span><i class="z-he"></i>Hora extra</span>':'')+
      (zOver?'<span><i class="z-over"></i>Al&eacute;m do limite CLT</span>':'')+'</div>';
    setHTML(host,html);
  }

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

