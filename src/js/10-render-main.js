  // ===== MAIN RENDER =====
  function render() {
    saldoCertoAplica();
    var st=getState();
    renderCalSummary(st);renderDash(st);renderBoard(st);renderHojeCountdown();
    updatePunchSlots();renderTopo(st);
    checkNotifications(st);save();
  }
  // férias: lista dos períodos (clicar edita no diálogo; × remove) e o botão "Adicionar férias" (até 3)
  function renderFeriasSlots() {
    var html='', total=0, n=0;
    function br(s){ return s.split('-').reverse().join('/'); }
    for(var i=0;i<3;i++){
      var f=ferias[i]; if(!f) continue; n++;
      var d=Math.round((fromStr(f.fim)-fromStr(f.inicio))/86400000)+1; total+=d;
      html+='<div class="ferias-slot"><button class="ferias-slot-btn" onclick="abreFerias('+i+')" title="Editar per\u00edodo">'+
        '<span class="ms lbl-ico" aria-hidden="true">beach_access</span><span class="ferias-slot-title">Per\u00edodo '+(i+1)+'</span>'+
        '<span class="ferias-slot-datas">'+br(f.inicio)+' a '+br(f.fim)+'</span><span class="ferias-days">'+d+' dias</span></button>'+
        '<button class="btn-remove" aria-label="Remover" onclick="clearFerias('+i+')">\u00d7</button></div>';
    }
    if(!n) html='<div class="empty-hint">Nenhum per\u00edodo de f\u00e9rias</div>';
    else if(total>0) html+='<div class="ferias-total">Total: '+total+' dias</div>';
    $('feriasSlots').innerHTML=html;
    var b=$('feriasAddBtn'); if(b) b.disabled = n>=3;
  }
  function renderAll() {
    initHolidays();renderPeriodLabel();renderHolidays();renderFeriasSlots();
    renderRangeList('atestadoList',atestados,'removeAtestado',svgAtest);
    renderAbonos();render();renderProjection();
  }

