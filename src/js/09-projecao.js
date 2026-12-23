  // ===== PROJECAO =====
  function getRemainingWorkDays() {
    var hd=getActiveHolidayDates(),abonoInt=getAbonoIntegralDates(),todayStr=toStr(new Date()),days=[];
    var d=new Date(period.inicio);
    while(d<=period.fim){
      var ds=toStr(d);
      if(ds>=todayStr){
        if(isWeekend(d)){
          // fim de semana: opcional (hora extra), não conta na meta diária
          days.push({date:ds,weekend:true});
        } else if(!hd[ds]&&!abonoInt[ds]&&!isInRanges(ds,ferias)&&!isInRanges(ds,atestados)){
          days.push({date:ds,weekend:false});
        }
      }
      d=addDays(d,1);
    }
    return days;
  }
  // feriados ativos (nacionais com ajustes + personalizados, menos os desligados) entre ini e fim (AAAA-MM-DD)
  function holidaySetBetween(ini,fim){
    var set={},y,y0=+ini.substring(0,4),y1=+fim.substring(0,4),list=[];
    for(y=y0;y<=y1;y++) list=list.concat(getNationalHolidays(y));
    applyOverrides(list).concat(customHolidays).forEach(function(h){
      if(h.date>=ini&&h.date<=fim&&!disabledHolidays[h.date]) set[h.date]=true;
    });
    return set;
  }
  // dias do próximo período (26→25), com a mesma régua de getRemainingWorkDays
  function getNextPeriodDays(){
    var p=periodByOffset(1),ini=toStr(p.inicio),fim=toStr(p.fim),hd=holidaySetBetween(ini,fim),abonoInt={},days=[];
    abonos.forEach(function(a){ if(a.tipo==='integral'&&a.date>=ini&&a.date<=fim) abonoInt[a.date]=true; });
    for(var d=new Date(p.inicio);d<=p.fim;d=addDays(d,1)){
      var ds=toStr(d);
      if(isWeekend(d)) days.push({date:ds,weekend:true,prox:true});
      else if(!hd[ds]&&!abonoInt[ds]&&!isInRanges(ds,ferias)&&!isInRanges(ds,atestados)) days.push({date:ds,weekend:false,prox:true});
    }
    return {inicio:ini,fim:fim,days:days};
  }
  // enche sempre o dia mais leve, minuto a minuto, contando cada dia pelo que vale no banco (tolWork).
  // Na faixa de tolerância não adianta ficar: do piso (7h50, já vale a jornada) o próximo passo útil é tolMax+1.
  function distributeWork(dayConfigs,totalWork){
    var n=dayConfigs.length,w=dayConfigs.map(function(){return 0;});
    if(totalWork<=0||!n) return w;
    // ponto de partida: divisão igual abaixo da faixa de cada dia (o laço só acerta o resto)
    var base=Math.floor(totalWork/n),got=0;
    dayConfigs.forEach(function(dc,i){ w[i]=Math.max(0,Math.min(base,REGRA.tolMin-1,Math.floor(dc.maxWork))); got+=w[i]; });
    function next(v){ return v===REGRA.tolMin?REGRA.tolMax+1:v+1; }
    while(got<totalWork){
      var best=-1;
      for(var i=0;i<n;i++) if(next(w[i])<=dayConfigs[i].maxWork&&(best<0||w[i]<w[best])) best=i;
      if(best<0) break; // todos no limite de saída
      var nx=next(w[best]);
      got+=tolWork(nx)-tolWork(w[best]); w[best]=nx;
    }
    return w;
  }
  // "Priorizar piso da tolerância" (7h50): fixa o piso do primeiro dia em diante enquanto
  // isso diminui o trabalho total e os outros dias não ficam abaixo do piso; no fim, quem ficou a até `arred` min do
  // piso sobe para ele (você aceita trabalhar um pouco a mais)
  var priorCache={key:null,val:null};
  function priorWork(dayConfigs,totalWork,piso,arred){
    var key=JSON.stringify([dayConfigs.map(function(dc){return [dc.date,dc.maxWork];}),totalWork,piso,arred]);
    if(priorCache.key===key) return priorCache.val.slice();
    var n=dayConfigs.length,fix=dayConfigs.map(function(){return false;});
    function plan(){
      var rest=[],idx=[],need=totalWork,w=[];
      dayConfigs.forEach(function(dc,i){ if(fix[i]){w[i]=REGRA.tolMin;need-=REGRA.jornada;} else {rest.push(dc);idx.push(i);} });
      var a=distributeWork(rest,need);
      idx.forEach(function(i,j){w[i]=a[j];});
      var vale=a.reduce(function(t,v,j){return t+tolWork(v);},0);
      return {w:w,ok:vale>=need-0.5&&idx.every(function(i){return w[i]>=piso;}),total:w.reduce(function(t,v){return t+v;},0)};
    }
    var best=plan(),i;
    if(best.ok) for(i=0;i<n;i++){
      if(dayConfigs[i].maxWork<REGRA.tolMin) continue;
      fix[i]=true; var p=plan();
      if(p.ok&&p.total<=best.total) best=p; else { fix[i]=false; break; }
    }
    for(i=0;i<n;i++){
      var w=best.w[i],tm=REGRA.tolMin;
      if(fix[i]||w>=tm||w<tm-arred||dayConfigs[i].maxWork<tm) continue;
      fix[i]=true; var q=plan();
      if(q.ok) best=q; else { fix[i]=false; best.w[i]=tm; } // os outros já estão no piso: só este sobe
    }
    priorCache={key:key,val:best.w.slice()};
    return best.w;
  }
  window.projPriorToggle=function(){
    $('projPriorOpts').hidden=!$('projPrior').checked;
    renderProjection(); save();
  };
  // saída de hoje que já não é plano: a batida (dia encerrado) ou, se a planejada ficou para trás e você segue
  // trabalhando, o horário atual. null = ainda vale o plano. Saída digitada depois da hora (saidaFixa) é respeitada.
  function saidaDeHoje(dc){
    var ov=projOverrides[dc.date]||{},ps=punchSummary(nowMins());
    if(!ps||dc.falta||dc.saida==null||ov.saidaFixa) return null;
    if(ps.saida!=null) return {saida:ps.saida,almoco:ps.breaks,batida:true};
    return dc.saida<nowMins()?{saida:nowMins(),almoco:Math.max(plannedLunch(),ps.breaks)}:null;
  }
  // soPlano: ignora o que já aconteceu hoje (a meta "Zerar banco" mostra o horário planejado, não o atual)
  function calcProjection(bank,soPlano){
    var days=getRemainingWorkDays(),prox=$('projProx').checked;
    if(!days.length&&!prox) return null;
    var saldoPos=bank.saldoPos;
    var entradaDef=parseTime($('projEntrada').value)||480;
    var saidaMaxMins=parseTime($('projSaidaMax').value)||1080;
    var almocoDef=parseInt($('projAlmoco').value,10); almocoDef=isNaN(almocoDef)?60:Math.max(0,Math.min(180,almocoDef));   // 0 = sem almoço
    var todayStr=toStr(new Date()),entradaHoje=firstPunch();
    var almocoHoje=plannedLunch();
    function dayConfig(rd){
      var ds=rd.date, weekend=rd.weekend, hoje=ds===todayStr;
      var ov=projOverrides[ds]||{};
      var falta=!!ov.falta;
      // hoje herda entrada e almoço reais da aba Hoje (a menos que haja override na projeção)
      var entrada=(hoje&&entradaHoje!=null&&ov.entrada==null)?entradaHoje:(ov.entrada!=null?ov.entrada:entradaDef);
      var almoco=ov.almoco!=null?ov.almoco:(hoje?almocoHoje:almocoDef);
      // teto do dia: a saída máxima e o limite legal de 2h extras (10h na jornada de 8h)
      var rd2=regraDia(ds);   // dia de abono da empresa: jornada menor e teto sem hora extra
      if(rd2.abono&&rd2.jornada<=REGRA.almocoApos&&ov.almoco==null) almoco=0;   // meia jornada não exige intervalo
      // sem almoço o dia só pode ter até 6h (CLT art. 71: acima disso o intervalo é obrigatório)
      var maxWork=falta?0:Math.max(0,Math.min(saidaMaxMins-entrada-almoco,rd2.maxDia,almoco>0?Infinity:REGRA.almocoApos));
      var saidaLock=ov.saida!=null?ov.saida:null;
      var expected=weekend?0:rd2.jornada; // meta líquida: jornada/dia (menos no abono da empresa); FDS não tem meta
      var baseE=hoje&&entradaHoje!=null?entradaHoje:entradaDef, baseA=hoje?almocoHoje:(rd2.abono&&rd2.jornada<=REGRA.almocoApos?0:almocoDef);
      return {mudouE:entrada!==baseE,mudouA:almoco!==baseA,date:ds,weekend:weekend,entrada:entrada,almoco:almoco,maxWork:maxWork,saidaLock:saidaLock,falta:falta,expected:expected,prox:!!rd.prox};
    }
    var dayConfigs=days.map(dayConfig);
    var totalExpected=0;
    dayConfigs.forEach(function(dc){totalExpected+=dc.expected;});
    var alvo=parseSaldo($("projAlvo").value)||0;
    var totalWorkNeeded=totalExpected-saldoPos+alvo;
    var lockedWork,freeConfigs,freeIndices,allocated,freeWork,freeAlloc;
    function distribui(){
    lockedWork=0; freeConfigs=[]; freeIndices=[];
    allocated=dayConfigs.map(function(){return 0;});
    dayConfigs.forEach(function(dc,i){
      if(dc.falta){
        allocated[i]=0;
      } else if(dc.saidaLock!=null){
        var w=Math.max(0,dc.saidaLock-dc.entrada-dc.almoco);
        if(dc.real&&regraDia(dc.date).abono) w=Math.min(w,regraDia(dc.date).maxDia);   // abono da empresa: passar do teto não rende
        allocated[i]=w;lockedWork+=dc.weekend?w:tolWork(w);
      } else if(dc.weekend){
        allocated[i]=0; // fim de semana desligado por padrão; só conta se você definir uma saída
      } else {
        freeConfigs.push(dc);freeIndices.push(i);
      }
    });
    freeWork=totalWorkNeeded-lockedWork;
    freeAlloc=$('projPrior').checked
      ?priorWork(freeConfigs,freeWork,parseTime($('projPiso').value)||420,Math.max(0,parseInt($('projArred').value)||0))
      :distributeWork(freeConfigs,freeWork);
    freeIndices.forEach(function(idx,j){allocated[idx]=freeAlloc[j];});
    // saída planejada de cada dia (null = folga/falta)
    dayConfigs.forEach(function(dc,i){
      var work=Math.max(0,allocated[i]);
      if(dc.falta||(dc.weekend&&dc.saidaLock==null)) dc.saida=null;
      else dc.saida=dc.saidaLock!=null?dc.saidaLock:Math.round(dc.entrada+work+dc.almoco);
    });
    }
    distribui();
    // hoje passou da saída planejada (ou já terminou): vale o real, e os outros dias se ajustam a ele
    var h0=dayConfigs[0],real=!soPlano&&h0&&h0.date===todayStr?saidaDeHoje(h0):null;
    if(real){
      h0.real=real; h0.planejada=h0.saida; h0.travada=h0.saidaLock!=null; h0.saidaLock=real.saida;
      if((projOverrides[todayStr]||{}).almoco==null) h0.almoco=real.almoco;
      distribui();
    }
    var deficit=Math.round(freeWork-freeAlloc.reduce(function(a,b,j){return a+tolWork(b);},0));
    var nCur=dayConfigs.length,proxInfo=null;
    // não zera neste período: segue pelo próximo, saindo o mais tarde que der (até a saída máxima), até atingir o alvo
    if(prox&&deficit>1){
      var np=getNextPeriodDays(),falta=deficit,zera=null;
      for(var k=0;k<np.days.length&&falta>1;k++){
        var dc=dayConfig(np.days[k]),w;
        if(dc.falta) w=0;
        else if(dc.saidaLock!=null) w=Math.max(0,dc.saidaLock-dc.entrada-dc.almoco);
        else if(dc.weekend) w=0;
        else w=Math.min(dc.maxWork,tolMeta(dc.expected+falta));
        falta-=(dc.weekend?w:tolWork(w))-dc.expected;
        dc.saida=(dc.falta||(dc.weekend&&dc.saidaLock==null))?null:(dc.saidaLock!=null?dc.saidaLock:Math.round(dc.entrada+w+dc.almoco));
        dayConfigs.push(dc); allocated.push(w);
        if(falta<=1) zera=dc.date;
      }
      proxInfo={inicio:np.inicio,fim:np.fim,zera:zera,falta:Math.round(falta)};
    }
    return {dayConfigs:dayConfigs,allocated:allocated,saldoPos:saldoPos,deficit:deficit,todayStr:todayStr,nCur:nCur,prox:proxInfo};
  }
  var projRendering=false;
  // resumo das configurações (que ficam no diálogo "Configurar") no alto do card
  function projResumo(){
    var rs=$('projResumo'); if(!rs) return;
    var alvo=$('projAlvo').value.trim()||'0';
    rs.innerHTML='Entrada <b>'+($('projEntrada').value||'--:--')+'</b> · saída máx. <b>'+($('projSaidaMax').value||'--:--')+'</b> · almoço <b>'+($('projAlmoco').value||0)+' min</b> · alvo <b>'+(alvo==='0'?'zerar':alvo)+'</b>'+
      ($('projPrior').checked?' · priorizando':'')+($('projProx').checked?' · segue no próximo período':'');
  }
  // a cada minuto, com o dia em andamento: a saída de hoje pode ter passado e virar o horário atual
  var projMin=null;
  function projTick(){
    var m=nowMins(); if(m===projMin) return;
    var ps=punchSummary(m),c=$('projResult'),a=document.activeElement;
    if(ps&&ps.saida==null){
      if(a&&a.tagName==='INPUT'&&c.contains(a)) return;   // editando a tabela: espera terminar
      renderProjection(true);
    }
    projMin=m;
  }
  // a resposta em destaque ("Zera na quarta, 23/12") e a escada do saldo até o alvo
  function projEscada(proj,dias,ini,fim,alvo,fimTxt){
    var semana=['no domingo','na segunda','na terça','na quarta','na quinta','na sexta','no sábado'], verbo=alvo===0?'zerar':'chegar a '+fmtSaldo(alvo);
    function quando(ds){ return semana[fromStr(ds).getDay()]+', '+fmtDateBr(ds).slice(0,5); }
    function marca(ds){ dias.forEach(function(d){ if(d.k===ds) d.zera=true; }); }
    var usa=ini>=alvo, falta=0, tit, sub, tom='', bot='';
    if(proj.prox){
      if(proj.prox.zera){ tit=(alvo===0?'Zera ':'Chega a '+fmtSaldo(alvo)+' ')+quando(proj.prox.zera); sub='No próximo período. Em '+fimTxt+' o saldo ainda fica em '+fmtSaldo(dias[proj.nCur-1]?dias[proj.nCur-1].ate:ini)+'.'; marca(proj.prox.zera); }
      else { falta=proj.prox.falta; tom='falta'; tit='Faltam '+fmtDur(falta)+' para '+verbo; sub='Nem até '+fmtDateBr(proj.prox.fim).slice(0,5)+' dá, com a saída máxima atual.'; }
    } else if(proj.deficit>1){
      falta=proj.deficit; tom='falta'; tit='Faltam '+fmtDur(falta)+' para '+verbo; sub='Com este plano, o saldo fica em '+fmtSaldo(fim)+' no dia '+fimTxt+'.';
      bot='<button type="button" class="btn-config" onclick="projSegueProx()">Continuar no próximo período</button>';
    } else if(!usa){
      // primeiro dia a partir do qual o saldo não volta a ficar abaixo do alvo
      var z=null; for(var i=dias.length-1;i>=0&&dias[i].ate>=alvo-1;i--) if(!dias[i].off) z=dias[i].k;
      if(z){ marca(z); tit=(alvo===0?'Zera ':'Chega a '+fmtSaldo(alvo)+' ')+quando(z); }
      else tit='Dá para '+verbo+' até '+fimTxt;
      sub=fim>alvo+1?'O período termina com '+fmtSaldo(fim)+'.':'Seguindo as saídas abaixo.';
    } else {
      tit=ini-fim>1?fmtDur(ini-fim)+' para usar até '+fimTxt:'Nada a recuperar'; sub='O período termina com '+fmtSaldo(fim)+'.';
    }
    var min=Math.min.apply(null,[ini].concat(dias.map(function(d){ return d.ate; }))), plr=plrLimit();
    return '<div class="pj-topo'+(dias.filter(function(d){ return !d.off; }).length>7?' largo':'')+'"><div class="pj-resp '+tom+'"><p class="pj-tit">'+tit+'</p><p class="pj-sub">'+sub+'</p>'+bot+'</div>'+
      chEscada(dias,{ini:ini,iniT:'Agora <b>'+fmtSaldo(ini)+'</b><small>saldo de partida</small>',alvo:alvo,alvoLbl:alvo===0?'zero':'alvo '+fmtSaldo(alvo),
        plr:min<=plr*.75?plr:null,plrLbl:'limite da PLR '+fmtSaldo(plr),falta:falta,usa:usa,label:tit+'. '+sub+' Saldo agora: '+fmtSaldo(ini)+'.'})+'</div>';
  }
  window.renderProjection=function(tick){
    tick=tick===true;
    zerarCache=null; // o plano pode ter mudado: a meta "Zerar banco" recalcula no próximo render
    projResumo();
    projRendering=true;
    var c=$('projResult'),st=getState(),bank=calcBank(st);
    if(!bank){c.innerHTML='<div class="empty-hint">Preencha o saldo do Ícarus</div>';projRendering=false;return;}
    var proj=calcProjection(bank);
    if(!proj){c.innerHTML='<div class="empty-hint">Nenhum dia restante no período</div>';projRendering=false;return;}
    var dayConfigs=proj.dayConfigs,allocated=proj.allocated,saldoPos=proj.saldoPos,todayStr=proj.todayStr;
    var weekDays=['dom','seg','ter','qua','qui','sex','sáb'];
    var html='<div class="esp-scroll proj-scroll"><table class="esp-table proj-table"><thead><tr>'+
      '<th scope="col">Dia</th><th scope="col">Entrada</th><th scope="col">Almo&ccedil;o</th><th scope="col">Sa&iacute;da</th><th scope="col">Trabalho</th><th scope="col">No dia</th><th scope="col">Saldo</th><th scope="col"></th></tr></thead><tbody>',totalAlloc=0;
    var runningSaldo=saldoPos; // mesma régua do card Banco: saldo pós abono, meta líquida de 8h/dia
    var saldoFimPer=null;
    var degraus=[],mudados=0,fds=[];
    // dias de folga seguidos viram uma linha só, com um botão para trabalhar em cada um
    function fechaFds(){
      if(!fds.length) return '';
      var h='<tr class="proj-tr-folga"><td colspan="8"><div class="pj-folga"><span><b>'+fds.map(function(d){ return d.nome+' '+fmtDateBr(d.ds).slice(0,5); }).join(' e ')+'</b> folga</span>'+
        fds.map(function(d){ return '<button type="button" class="pj-acao" data-f="'+d.ds+'|trab" onclick="projTrabalhar(\''+d.ds+'\')">Trabalhar '+['no domingo','na segunda','na ter\u00e7a','na quarta','na quinta','na sexta','no s\u00e1bado'][fromStr(d.ds).getDay()]+'</button>'; }).join('')+'</div></td></tr>';
      fds=[]; return h;
    }
    function campo(dc,f,tipo,val,meu,nome,extra){
      return '<input type="'+tipo+'" data-f="'+dc.date+'|'+f+'"'+(meu?' class="meu"':'')+' value="'+val+'" onblur="projSai(this)" onkeydown="projTecla(event,this)" aria-label="'+nome+' de '+fmtDateBr(dc.date).slice(0,5)+'"'+(extra||'')+'>';
    }
    dayConfigs.forEach(function(dc,i){
      if(i===proj.nCur&&proj.prox){
        saldoFimPer=runningSaldo;
        html+=fechaFds()+'<tr class="proj-tr-sep"><td colspan="8">Pr&oacute;ximo per&iacute;odo &middot; '+fmtDateBr(proj.prox.inicio)+' a '+fmtDateBr(proj.prox.fim)+
          ' <small>(come&ccedil;a com '+fmtSaldo(Math.round(runningSaldo))+')</small></td></tr>';
      }
      var work=Math.max(0,allocated[i]);totalAlloc+=work;
      var vale=dc.weekend?work:tolWork(work); // FDS não tem jornada, então não tem tolerância
      var antes=Math.round(runningSaldo);
      runningSaldo+=vale-dc.expected;
      var saida=dc.saida!=null?dc.saida:Math.round(dc.entrada+work+dc.almoco);
      var isLocked=dc.real?dc.travada:dc.saidaLock!=null, vivo=dc.real&&!dc.real.batida;
      var dayName=weekDays[fromStr(dc.date).getDay()];
      var isToday=dc.date===todayStr;
      var weekendOff=dc.weekend&&dc.saidaLock==null;
      var cls=(dc.prox&&dc.date===proj.prox.zera?'proj-tr-zera ':'')+(isToday?'proj-tr-today ':'')+(dc.weekend?'proj-tr-fds ':'')+(dc.falta?'proj-tr-falta':'');
      var mudou=!!(dc.falta||isLocked||dc.mudouE||dc.mudouA); if(mudou) mudados++;
      if(weekendOff) fds.push({ds:dc.date,nome:dayName});
      else {
      html+=fechaFds()+'<tr class="'+cls+'">';
      html+='<td class="esp-td-dia"><b>'+(isToday?'hoje':dayName)+'</b> '+fmtDateBr(dc.date).slice(0,5)+(dc.weekend?' <span class="proj-fds-badge">extra</span>':'')+'</td>';
      if(dc.falta){
        html+='<td colspan="3"><span class="esp-falta-txt">Falta</span></td>';
      } else {
        html+='<td>'+campo(dc,'entrada','time',fmtTime(dc.entrada),dc.mudouE,'Entrada')+'</td>';
        html+='<td><span class="pj-min">'+campo(dc,'almoco','number',dc.almoco,dc.mudouA,'Almo\u00e7o, em minutos,',' min="0" max="180"')+'</span></td>';
        html+='<td>'+
          campo(dc,'saida','time',fmtTime(saida),isLocked,'Sa\u00edda',dc.real?' title="'+(vivo?'J\u00e1 passou da sa\u00edda planejada ('+fmtTime(dc.planejada)+'): acompanha o hor\u00e1rio atual':'Sa\u00edda batida')+'"':'')+'</td>';
      }
      var tolTxt=!dc.falta&&!dc.weekend&&vale!==work?' <small class="proj-tol" title="Dentro da toler\u00e2ncia de '+pref('tol')+' min: conta como '+fmtDur(REGRA.jornada)+'">= '+fmtDur(REGRA.jornada)+'</small>':'';
      if(vivo) tolTxt+=' <small class="proj-tol" title="A sa\u00edda acompanha o hor\u00e1rio atual at\u00e9 voc\u00ea bater o ponto">plano era '+fmtTime(dc.planejada)+'</small>';
      if(!dc.falta&&!weekendOff&&dc.almoco===0&&work>REGRA.almocoApos) tolTxt+=' <small class="proj-tol negative" title="Acima de '+fmtDur(REGRA.almocoApos)+' o intervalo &eacute; obrigat&oacute;rio (CLT art. 71)">sem almo&ccedil;o: m&aacute;x. '+fmtDur(REGRA.almocoApos)+'</small>';
      html+='<td class="esp-td-num">'+(dc.falta?'\u2014':fmtDur(work))+tolTxt+'</td>';
      var dif=Math.round(runningSaldo)-antes;
      html+='<td class="esp-td-num pj-dif '+(dif>0?'sobe':dif<0?'desce':'')+'">'+(dif?chSeta(dif)+fmtDur(Math.abs(dif)):'\u2014')+'</td>';
      html+='<td class="esp-td-num '+(runningSaldo<0?'negative':'positive')+'">'+fmtSaldo(Math.round(runningSaldo))+'</td>';
      }
      degraus.push({k:dc.date,de:antes,ate:Math.round(runningSaldo),dia:dayName,num:+dc.date.slice(8),off:weekendOff,hoje:isToday,
        sep:!!proj.prox&&i===proj.nCur,sai:dc.falta?'falta':fmtTime(saida),
        t:dayName+' '+fmtDateBr(dc.date).slice(0,5)+' &middot; '+(dc.falta?'falta':(weekendOff?'folga':'sa&iacute;da <b>'+fmtTime(saida)+'</b>'))+'<small>saldo '+fmtSaldo(antes)+' &rarr; '+fmtSaldo(Math.round(runningSaldo))+'</small>'});
      if(!weekendOff) html+='<td class="pj-acoes">'+(mudou?'<button type="button" class="pj-acao desfaz" data-f="'+dc.date+'|desfaz" onclick="resetProjDia(\''+dc.date+'\')">'+(dc.weekend?'Folgar':'Desfazer')+'</button>':'')+
        (!dc.weekend&&!dc.falta?'<button type="button" class="pj-acao falta" data-f="'+dc.date+'|falta" onclick="toggleProjFalta(\''+dc.date+'\')">Vou faltar</button>':'')+'</td></tr>';
    });
    html+=fechaFds()+'</tbody></table></div>';
    var tabela='<div class="pj-tab-topo"><div><div class="ch-title">Plano por dia</div><p>Mude s&oacute; os dias que v&atilde;o ser diferentes. As outras sa&iacute;das se ajustam sozinhas.</p></div>'+
      (mudados?'<button type="button" class="btn-config" onclick="resetProjTudo()">'+(mudados>1?'Desfazer as '+mudados+' mudan&ccedil;as':'Desfazer a mudan&ccedil;a')+'</button>':'')+'</div>'+html;
    var saldoFinal=Math.round(saldoPos);
    dayConfigs.forEach(function(dc,i){var w=Math.max(0,allocated[i]);saldoFinal+=Math.round((dc.weekend?w:tolWork(w))-dc.expected);});
    var alvoFinal=parseSaldo($('projAlvo').value)||0;
    var fimTxt=fmtDateBr(toStr(period.fim)).slice(0,5);
    html=projEscada(proj,degraus,Math.round(saldoPos),saldoFinal,alvoFinal,fimTxt)+tabela+'<div class="proj-summary">';
    if(proj.prox){
      html+='<div class="proj-final proj-final-sub"><span>Saldo em '+fimTxt+' (fim do período)</span><span class="negative">'+fmtSaldo(Math.round(saldoFimPer))+'</span></div>';
    }
    // PLR: quanto o saldo de hoje está acima do limite do período (−8h) e quanto dá para ficar abaixo das 8h por dia útil
    html+='<div class="proj-final proj-final-sub"><span>Margem at\u00e9 o limite da PLR ('+fmtSaldo(plrLimit())+')</span><span class="'+(bank.margemPlr>0?'positive':'negative')+'">'+
      fmtSaldo(Math.round(bank.margemPlr))+' <small>('+fmtSaldo(Math.round(bank.plrPorDia))+' por dia \u00fatil)</small></span></div>';
    html+='<div class="proj-final"><span>Saldo projetado</span><span class="'+(Math.abs(saldoFinal-alvoFinal)<2?'positive':saldoFinal>=alvoFinal?'positive':'negative')+'">'+fmtSaldo(saldoFinal)+'</span></div>';
    html+='</div>';
    if(tick&&c.__p===html){projRendering=false;return;}
    var sc=c.querySelector('.proj-scroll'),topo=sc?sc.scrollTop:0;
    // a escada só se desenha na primeira vez (e na troca de período); depois os degraus vão do lugar antigo para o novo
    var antesPos=chEscadaPos(c),tinha=!!Object.keys(antesPos).length;
    c.classList.toggle('sem-anim',tick||tinha);   // atualização de minuto não repete a animação do gráfico
    var foco=projFoco||(c.contains(document.activeElement)&&document.activeElement.getAttribute('data-f')); projFoco=null;
    c.innerHTML=html; c.__p=html;
    if(foco){
      var fd=foco.split('|')[0],alvoF=c.querySelector('[data-f="'+foco+'"]')||c.querySelector('[data-f="'+fd+'|saida"]')||c.querySelector('[data-f="'+fd+'|falta"], [data-f="'+fd+'|trab"], [data-f="'+fd+'|desfaz"]');
      if(alvoF) alvoF.focus({preventScroll:true});
    }
    if(tinha) chEscadaMove(c,antesPos);
    if(topo) c.querySelector('.proj-scroll').scrollTop=topo;
    projRendering=false;
  };
  window.projSegueProx=function(){ $('projProx').checked=true; renderProjection(); save(); };
  // ---- preencher a tabela: só vira mudança sua o que foi mesmo alterado, e o foco continua onde estava ----
  var projFoco=null,projPonteiro=false;
  addEventListener('pointerdown',function(){ projPonteiro=true; },true);
  ['pointerup','pointercancel'].forEach(function(t){ addEventListener(t,function(){ projPonteiro=false; },true); });
  window.projSai=function(el){
    if(projRendering||el.value===el.defaultValue) return;
    var k=el.getAttribute('data-f').split('|'),v=el.value,ir=window.event&&event.relatedTarget;
    el.defaultValue=v;
    if(projPonteiro){   // saiu clicando em outro lugar: redesenhar agora engoliria esse clique
      addEventListener('pointerup',function(){ setTimeout(function(){ setProjDay(k[0],k[1],v); },0); },{once:true}); return;
    }
    projFoco=projFoco||(ir&&ir.getAttribute&&ir.getAttribute('data-f'));
    setProjDay(k[0],k[1],v);
  };
  // Enter confirma e desce para o mesmo campo do dia seguinte; Esc desiste
  window.projTecla=function(e,el){
    if(e.key==='Escape'){ el.value=el.defaultValue; e.stopPropagation(); return; }
    if(e.key!=='Enter') return;
    e.preventDefault();
    var f=el.getAttribute('data-f').split('|')[1],l=[].slice.call($('projResult').querySelectorAll('input[data-f$="|'+f+'"]')),px=l[l.indexOf(el)+1]||el,k=px.getAttribute('data-f');
    if(el.value===el.defaultValue){ px.focus(); return; }
    projFoco=k; el.blur();
  };
  window.projTrabalhar=function(date){   // dia de folga: começa com 4h sem almoço, e daí é só ajustar
    projOverrides[date]={almoco:0,saida:Math.min(1439,(parseTime($('projEntrada').value)||480)+240)};
    projFoco=date+'|saida'; renderProjection(); save();
  };
  window.resetProjDia=function(date){ delete projOverrides[date]; renderProjection(); save(); };
  window.resetProjTudo=function(){
    var hoje=toStr(new Date()); Object.keys(projOverrides).forEach(function(d){ if(d>=hoje) delete projOverrides[d]; });
    renderProjection(); save();
  };
  window.setProjDay=function(date,field,value){
    if(projRendering)return;
    if(!projOverrides[date])projOverrides[date]={};
    if(field==='entrada')projOverrides[date].entrada=parseTime(value);
    else if(field==='almoco'){   // 0 vale (sem almoço); vazio volta ao padrão da Projeção
      var a=parseInt(value,10);
      if(isNaN(a)) delete projOverrides[date].almoco; else projOverrides[date].almoco=Math.max(0,Math.min(180,a));
    }
    else if(field==='saida'){
      var s=parseTime(value),hoje=date===toStr(new Date()),ps=hoje&&punchSummary(nowMins());
      projOverrides[date].saida=s;
      // hoje, saída que já passou (ou com o dia encerrado) é um fato informado, não um plano: não acompanha o relógio
      if(s!=null&&ps&&(s<nowMins()||ps.saida!=null)) projOverrides[date].saidaFixa=true; else delete projOverrides[date].saidaFixa;
    }
    renderProjection(); save();
  };
  window.toggleProjFalta=function(date){
    if(projRendering)return;
    if(!projOverrides[date])projOverrides[date]={};
    projOverrides[date].falta=!projOverrides[date].falta;
    if(!projOverrides[date].falta)delete projOverrides[date].falta;
    renderProjection(); save();
  };


