  // ===== DATE HELPERS =====
  function toStr(d) { return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
  function fromStr(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1]-1, p[2]); }
  function addDays(d, n) { var r = new Date(d); r.setDate(r.getDate()+n); return r; }
  // "fim de semana" = dia que não é de trabalho (Preferências → Jornada; padrão seg–sex)
  function isWeekend(d) { return pref('diasTrab').indexOf(d.getDay()) < 0; }
  function fmtDateBr(s) { var p = s.split('-'); return p[2]+'/'+p[1]; }

  // ===== PERIOD =====
  // o período começa no dia de fechamento (padrão 26) e vai até a véspera dele no mês seguinte; com fechamento
  // no dia 1, é o mês civil (o dia 0 do mês seguinte é o último dia do mês)
  function getCurrentPeriod() {
    var t = new Date(), y = t.getFullYear(), m = t.getMonth(), d = t.getDate(), f = pref('fechamento');
    if (d >= f) return { inicio: new Date(y,m,f), fim: new Date(y,m+1,f-1) };
    return { inicio: new Date(y,m-1,f), fim: new Date(y,m,f-1) };
  }
  // período deslocado n ciclos do atual (n negativo = passado)
  function periodByOffset(n) {
    var i = getCurrentPeriod().inicio, f = pref('fechamento');
    return { inicio: new Date(i.getFullYear(), i.getMonth()+n, f), fim: new Date(i.getFullYear(), i.getMonth()+n+1, f-1) };
  }

  // ===== EASTER =====
  function easter(year) {
    var a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4;
    var f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
    var h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4;
    var l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
    var month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;
    return new Date(year,month-1,day);
  }
  // abonos de fim de ano definidos pela empresa a cada ano (dia de dezembro); anos fora da lista usam o padrão
  var ABONO_NATAL = { 2026: 24 }, ABONO_NATAL_PADRAO = 26;
  function getNationalHolidays(year) {
    var e = easter(year);
    return [
      {date:toStr(new Date(year,0,1)),name:'Confraternização Universal'},
      {date:toStr(addDays(e,-48)),name:'Carnaval'},
      {date:toStr(new Date(year,2,23)),name:'Aniversário de Florianópolis'},
      {date:toStr(addDays(e,-2)),name:'Paixão de Cristo'},
      {date:toStr(new Date(year,3,21)),name:'Tiradentes'},
      {date:toStr(new Date(year,4,1)),name:'Dia do Trabalhador'},
      {date:toStr(addDays(e,60)),name:'Corpus Christi'},
      {date:toStr(new Date(year,8,7)),name:'Independência do Brasil'},
      {date:toStr(new Date(year,9,12)),name:'Nossa Senhora Aparecida'},
      {date:toStr(new Date(year,10,2)),name:'Finados'},
      {date:toStr(new Date(year,10,15)),name:'Proclamação da República'},
      {date:toStr(new Date(year,10,20)),name:'Dia da Consciência Negra'},
      {date:toStr(new Date(year,11,25)),name:'Natal'},
      {date:toStr(new Date(year,11,ABONO_NATAL[year]||ABONO_NATAL_PADRAO)),name:'Abono de Natal'},
      {date:toStr(new Date(year,11,31)),name:'Abono de Ano Novo'}
    ];
  }

