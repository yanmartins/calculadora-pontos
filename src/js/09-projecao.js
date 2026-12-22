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
      return {date:ds,weekend:weekend,entrada:entrada,almoco:almoco,maxWork:maxWork,saidaLock:saidaLock,falta:falta,expected:expected,prox:!!rd.prox};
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
      '<th scope="col">Dia</th><th scope="col">Entrada</th><th scope="col">Almo&ccedil;o</th><th scope="col">Sa&iacute;da</th><th scope="col">Trabalho</th><th scope="col">Saldo</th><th scope="col"></th></tr></thead><tbody>',totalAlloc=0;
    var alvoChart=parseSaldo($('projAlvo').value)||0;
    var runningSaldo=saldoPos; // mesma régua do card Banco: saldo pós abono, meta líquida de 8h/dia
    var saldoFimPer=null;
    var chPts=[{v:Math.round(saldoPos),t:'Agora <b>'+fmtSaldo(Math.round(saldoPos))+'</b><small>saldo de partida</small>'}];
    dayConfigs.forEach(function(dc,i){
      if(i===proj.nCur&&proj.prox){
        saldoFimPer=runningSaldo;
        html+='<tr class="proj-tr-sep"><td colspan="7">Pr&oacute;ximo per&iacute;odo &middot; '+fmtDateBr(proj.prox.inicio)+' a '+fmtDateBr(proj.prox.fim)+
          ' <small>(come&ccedil;a com '+fmtSaldo(Math.round(runningSaldo))+')</small></td></tr>';
      }
      var work=Math.max(0,allocated[i]);totalAlloc+=work;
      var vale=dc.weekend?work:tolWork(work); // FDS não tem jornada, então não tem tolerância
      runningSaldo+=vale-dc.expected;
      var saida=dc.saida!=null?dc.saida:Math.round(dc.entrada+work+dc.almoco);
      var isLocked=dc.real?dc.travada:dc.saidaLock!=null, vivo=dc.real&&!dc.real.batida;
      var dayName=weekDays[fromStr(dc.date).getDay()];
      var isToday=dc.date===todayStr;
      var weekendOff=dc.weekend&&dc.saidaLock==null;
      var cls=(dc.prox&&dc.date===proj.prox.zera?'proj-tr-zera ':'')+(isToday?'proj-tr-today ':'')+(dc.weekend?'proj-tr-fds ':'')+(dc.falta?'proj-tr-falta':'');
      html+='<tr class="'+cls+'">';
      html+='<td class="esp-td-dia">'+fmtDateBr(dc.date)+' <small>'+dayName+'</small>'+(dc.weekend?' <span class="proj-fds-badge">FDS</span>':'')+'</td>';
      if(dc.falta){
        html+='<td colspan="3"><span class="esp-falta-txt">Falta</span></td>';
      } else {
        html+='<td><input type="time" value="'+fmtTime(dc.entrada)+'" onblur="setProjDay(\''+dc.date+'\',\'entrada\',this.value)" aria-label="Entrada"></td>';
        html+='<td><input type="number" value="'+dc.almoco+'" min="0" max="180" onblur="setProjDay(\''+dc.date+'\',\'almoco\',this.value)" aria-label="Almo\u00e7o (min)"></td>';
        if(weekendOff){
          html+='<td><input type="time" value="" onblur="setProjDay(\''+dc.date+'\',\'saida\',this.value)" title="Defina uma saída para usar este dia como hora extra" aria-label="Sa\u00edda"></td>';
        } else {
          html+='<td><span class="pj-saida"><input type="time" class="'+(isLocked?'pj-locked':'')+'" value="'+fmtTime(saida)+'"'+(dc.real?' title="'+(vivo?'J\u00e1 passou da sa\u00edda planejada ('+fmtTime(dc.planejada)+'): acompanha o hor\u00e1rio atual':'Sa\u00edda batida')+'"':'')+
            ' onblur="'+(dc.real?'if(this.value!==this.defaultValue)':'')+'setProjDay(\''+dc.date+'\',\'saida\',this.value)" aria-label="Sa\u00edda">'+
            (isLocked?'<button class="proj-reset" aria-label="Resetar sa\u00edda" onclick="resetProjSaida(\''+dc.date+'\')" title="Resetar">&times;</button>':'')+'</span></td>';
        }
      }
      var tolTxt=!dc.falta&&!dc.weekend&&vale!==work?' <small class="proj-tol" title="Dentro da toler\u00e2ncia de '+pref('tol')+' min: conta como '+fmtDur(REGRA.jornada)+'">= '+fmtDur(REGRA.jornada)+'</small>':'';
      if(vivo) tolTxt+=' <small class="proj-tol" title="A sa\u00edda acompanha o hor\u00e1rio atual at\u00e9 voc\u00ea bater o ponto">plano era '+fmtTime(dc.planejada)+'</small>';
      if(!dc.falta&&!weekendOff&&dc.almoco===0&&work>REGRA.almocoApos) tolTxt+=' <small class="proj-tol negative" title="Acima de '+fmtDur(REGRA.almocoApos)+' o intervalo &eacute; obrigat&oacute;rio (CLT art. 71)">sem almo&ccedil;o: m&aacute;x. '+fmtDur(REGRA.almocoApos)+'</small>';
      html+='<td class="esp-td-num">'+(dc.falta?'\u2014':(weekendOff?'folga':(work>0&&dc.weekend?'+'+fmtDur(work)+' HE':fmtDur(work))))+tolTxt+'</td>';
      html+='<td class="esp-td-num '+(runningSaldo<0?'negative':'positive')+'">'+fmtSaldo(Math.round(runningSaldo))+'</td>';
      var pt={v:Math.round(runningSaldo),d:dc.date,t:dayName+' '+fmtDateBr(dc.date).slice(0,5)+' &middot; '+(dc.falta?'falta':(weekendOff?'folga':'sa&iacute;da <b>'+fmtTime(saida)+'</b>'))+
        '<small>saldo '+fmtSaldo(Math.round(runningSaldo))+'</small>'};
      if(proj.prox&&dc.date===proj.prox.zera){pt.cls='zera';pt.lbl=alvoChart===0?'zera':'alvo';}
      else if(proj.prox&&i===proj.nCur-1){pt.cls='fim';pt.lbl='fim do per&iacute;odo';}
      else if(isToday){pt.cls='today';}
      chPts.push(pt);
      html+='<td>'+(!dc.weekend?'<button class="proj-falta-btn'+(dc.falta?' active':'')+'" onclick="toggleProjFalta(\''+dc.date+'\')">'+(dc.falta?'Desmarcar':'Falta')+'</button>':'')+'</td>';
      html+='</tr>';
    });
    html+='</tbody></table></div>';
    // gráfico do saldo dia a dia (a tabela abaixo é a versão detalhada/editável)
    var xs=[], passo=Math.max(1,Math.ceil((chPts.length-1)/6));
    // linha do limite da PLR só quando a curva passa por ele (encosta ou fica abaixo de −8h em algum dia)
    var plrNoGraf=chPts.some(function(p){ return p.v<=plrLimit(); });
    for(var xi=1;xi<chPts.length;xi+=passo) xs.push({i:xi,l:fmtDateBr(chPts[xi].d).slice(0,5)});
    html='<div class="ch-title">Saldo projetado dia a dia<small>'+fmtSaldo(Math.round(saldoPos))+' &rarr; '+fmtSaldo(Math.round(chPts[chPts.length-1].v))+'</small></div>'+
      chLine(chPts,{id:'chProj',ref:alvoChart,refLbl:alvoChart===0?'zero':'alvo '+fmtSaldo(alvoChart),ref2:plrNoGraf?plrLimit():null,ref2Lbl:'limite PLR '+fmtSaldo(plrLimit()),fmt:function(v){return fmtSaldo(v).replace(/:00$/,'h');},xs:xs,
        label:'Saldo projetado de '+fmtSaldo(Math.round(saldoPos))+' até '+fmtSaldo(Math.round(chPts[chPts.length-1].v))})+
      '<div class="ch-legend"><span><i style="--c:var(--ch-good)"></i>Saldo positivo</span><span><i style="--c:var(--ch-bad)"></i>Saldo negativo</span><span><i class="ln" style="--c:var(--text-2)"></i>'+(alvoChart===0?'Zero':'Alvo')+'</span>'+(plrNoGraf?'<span><i class="ln" style="--c:var(--red)"></i>Limite PLR</span>':'')+'</div>'+
      '<div class="ch-title">Plano por dia</div>'+html;
    var saldoFinal=Math.round(saldoPos);
    dayConfigs.forEach(function(dc,i){var w=Math.max(0,allocated[i]);saldoFinal+=Math.round((dc.weekend?w:tolWork(w))-dc.expected);});
    var deficit=proj.deficit;
    var alvoFinal=parseSaldo($('projAlvo').value)||0;
    var metaTxt=alvoFinal===0?'zerar':'atingir '+fmtSaldo(alvoFinal);
    html+='<div class="proj-summary">';
    var fimTxt=fmtDateBr(toStr(period.fim));
    if(deficit>1&&!proj.prox)html+='<div class="proj-warn">Não é possível '+metaTxt+' até '+fimTxt+' com a saída máxima atual e o limite de 10h por dia. Déficit: '+fmtDur(deficit)+
      '.<span class="pw-dica"> Ative “Continuar no próximo período” para ver quando dá.</span><button type="button" class="pw-btn" onclick="projSegueProx()">Continuar no próximo período</button></div>';
    if(proj.prox){
      html+='<div class="proj-final proj-final-sub"><span>Saldo em '+fimTxt+' (fim do período)</span><span class="negative">'+fmtSaldo(Math.round(saldoFimPer))+'</span></div>';
      if(proj.prox.zera) html+='<div class="proj-final proj-final-sub"><span>'+(alvoFinal===0?'Zera':'Atinge '+fmtSaldo(alvoFinal))+' em</span><span class="positive">'+fmtDateBr(proj.prox.zera)+' '+weekDays[fromStr(proj.prox.zera).getDay()]+'</span></div>';
      else html+='<div class="proj-warn">Nem até '+fmtDateBr(proj.prox.fim)+' dá para '+metaTxt+' com a saída máxima atual. Ainda faltariam '+fmtDur(proj.prox.falta)+'.</div>';
    }
    // PLR: quanto o saldo de hoje está acima do limite do período (−8h) e quanto dá para ficar abaixo das 8h por dia útil
    html+='<div class="proj-final proj-final-sub"><span>Margem at\u00e9 o limite da PLR ('+fmtSaldo(plrLimit())+')</span><span class="'+(bank.margemPlr>0?'positive':'negative')+'">'+
      fmtSaldo(Math.round(bank.margemPlr))+' <small>('+fmtSaldo(Math.round(bank.plrPorDia))+' por dia \u00fatil)</small></span></div>';
    html+='<div class="proj-final"><span>Saldo projetado</span><span class="'+(Math.abs(saldoFinal-alvoFinal)<2?'positive':saldoFinal>=alvoFinal?'positive':'negative')+'">'+fmtSaldo(saldoFinal)+'</span></div>';
    html+='</div>';
    if(tick&&c.__p===html){projRendering=false;return;}
    var sc=c.querySelector('.proj-scroll'),topo=sc?sc.scrollTop:0;
    c.classList.toggle('sem-anim',tick);   // atualização de minuto não repete a animação do gráfico
    c.innerHTML=html; c.__p=html;
    if(topo) c.querySelector('.proj-scroll').scrollTop=topo;
    projRendering=false;
  };
  window.projSegueProx=function(){ $('projProx').checked=true; renderProjection(); save(); };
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
  window.resetProjSaida=function(date){
    if(projOverrides[date]){ delete projOverrides[date].saida; delete projOverrides[date].saidaFixa; }
    renderProjection(); save();
  };
  window.toggleProjFalta=function(date){
    if(projRendering)return;
    if(!projOverrides[date])projOverrides[date]={};
    projOverrides[date].falta=!projOverrides[date].falta;
    if(!projOverrides[date].falta)delete projOverrides[date].falta;
    renderProjection(); save();
  };


