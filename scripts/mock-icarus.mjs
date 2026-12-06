// Mock local do backend do Ícarus, para testar o app sem acesso à plataforma.
// Serve o build (dist/calculadora-pontos.html) com a URL do Ícarus trocada pela deste servidor e responde às
// rotas que o app usa, com dados fictícios mas no formato real da API:
//   POST /usuario/logar                       → token JWT falso + idColaborador
//   POST /ponto/consultarRegistrosPonto       → dias com batidas, saldo do banco, minutos normais/extras/faltantes
//   GET  /solicitacao/buscarAjustesPorData/…  → ajustes (abonos aprovados) do dia
//   GET  /abonoPonto/{id}                     → detalhe do abono (motivo, dia inteiro ou horas)
//   POST /pessoa/pesquisa/0                   → pessoas pelo nome (data de nascimento, para os aniversariantes)
// Os dados são gerados a partir da data (sempre os mesmos para o mesmo dia). Qualquer usuário e senha entram.
//
// Uso: npm run build && npm run mock   →   abra http://localhost:5180 (ou o endereço da rede, no celular)
// Outro dia: MOCK_HOJE=2026-12-07 npm run mock  →  o mock e o app servido por ele fingem que hoje é essa data
// (a hora continua a real), para ver dia útil num fim de semana, virada de período etc.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';

// MOCK_HOJE: desloca o relógio em dias inteiros (a hora do dia continua a real). Vale para os dados gerados aqui
// e, injetado na página, para o relógio do app.
const DESLOC = (() => {
  const h = process.env.MOCK_HOJE; if (!h) return 0;
  const alvo = new Date(h + 'T00:00:00'), hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  if (isNaN(alvo)) { console.error('MOCK_HOJE inválido (use AAAA-MM-DD):', h); process.exit(1); }
  return Math.round((alvo - hoje) / 864e5) * 864e5;
})();
const RELOGIO = `(function(){var R=Date,o=${DESLOC};if(!o)return;function D(){if(!arguments.length)return new R(R.now()+o);` +
  `return new (Function.prototype.bind.apply(R,[null].concat([].slice.call(arguments))))();}` +
  `D.prototype=R.prototype;D.now=function(){return R.now()+o};D.parse=R.parse;D.UTC=R.UTC;window.Date=D;})();`;
if (DESLOC) (0, eval)(RELOGIO.replace('window.Date', 'globalThis.Date'));

const PORTA = Number(process.env.PORT || 5180);
const DIST = new URL('../dist/calculadora-pontos.html', import.meta.url);
const ID_COLAB = 4242;
const JORNADA = 480;               // 8h por dia útil
const SALDO_INICIAL = -730;        // saldo do banco (min) no início da simulação (−12:10)
const INICIO_SIM = (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 90); return d; })();   // 90 dias atrás

// ---------- dados ----------
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const hm = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
function rnd(seed) { let x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }   // determinístico por dia
function semente(d) { return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); }
const fimDeSemana = (d) => d.getDay() === 0 || d.getDay() === 6;
const FERIADOS = new Set(['2026-01-01', '2026-02-16', '2026-02-17', '2026-04-03', '2026-04-21', '2026-05-01', '2026-06-04',
  '2026-09-07', '2026-10-12', '2026-11-02', '2026-11-15', '2026-11-20', '2026-12-25']);

// abonos: atestado de dia inteiro, abono de dia inteiro e abono de horas (perto de hoje, para aparecer no período)
function abonosDoDia(d) {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dif = Math.round((hoje - d) / 864e5), s = ymd(d);
  const lista = [];
  const util = !fimDeSemana(d) && !FERIADOS.has(s);
  if (!util) return lista;
  if (dif === 9 || dif === 8) lista.push({ id: 900000 + semente(d), motivo: 'Atestado Médico', integral: true });
  if (dif === 16) lista.push({ id: 910000 + semente(d), motivo: 'Doação de Sangue', integral: true });
  if (dif === 4) lista.push({ id: 920000 + semente(d), motivo: 'Consulta Médica', integral: false, ini: '14:00', fim: '16:00' });
  return lista;
}

// batidas de um dia útil: entrada ~8h45–9h10, almoço ~12h–12h20 por ~1h, saída para fechar ~8h (às vezes mais, às vezes menos)
function batidasDoDia(d, ateMin, menos) {
  const s = semente(d), r = (k) => rnd(s * 7 + k);
  const ent = 525 + Math.floor(r(1) * 26);
  const alm = 720 + Math.floor(r(2) * 21);
  const volta = alm + 58 + Math.floor(r(3) * 12);
  const extra = Math.floor((r(4) - .45) * 70);   // -31..+38 min
  const sai = volta + (JORNADA - (alm - ent)) + extra - (menos || 0);   // com abono de horas, sai mais cedo
  let t = [ent, alm, volta, sai];
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  if (Math.round((hoje - d) / 864e5) === 6) t = [ent, alm, sai];   // um dia recente com batida esquecida (inconsistência)
  if (ateMin != null) t = t.filter((m) => m <= ateMin);
  return t;
}

function trabalhado(t) { let w = 0; for (let i = 0; i + 1 < t.length; i += 2) w += t[i + 1] - t[i]; return w; }

// percorre do início da simulação até o dia pedido, acumulando o saldo do banco
function diaInfo(d, cache) {
  const s = ymd(d), hoje = new Date(), ehHoje = s === ymd(hoje);
  const abs = abonosDoDia(d), integral = abs.some((a) => a.integral);
  // hoje conta sempre como dia útil (para ver batidas e previsão de saída mesmo no fim de semana)
  const util = ehHoje || (!fimDeSemana(d) && !FERIADOS.has(s));
  let t = [];
  const horasAbono = abs.filter((a) => !a.integral).reduce((m, a) => m + (toMin(a.fim) - toMin(a.ini)), 0);
  if (util && !integral) t = batidasDoDia(d, ehHoje ? hoje.getHours() * 60 + hoje.getMinutes() : null, horasAbono);
  let w = trabalhado(t) + horasAbono;
  if (integral) w = JORNADA;
  const devido = util ? JORNADA : 0, fechado = !ehHoje;
  const diff = fechado ? w - devido : 0;
  return { s, d, t, w, devido, diff, util, abs, integral, falta: util && fechado && !t.length && !integral };
}
const toMin = (x) => { const [h, m] = x.split(':').map(Number); return h * 60 + m; };

function consultar(ini, fim) {
  const dias = [];
  let saldo = SALDO_INICIAL;
  for (let d = new Date(INICIO_SIM); d <= fim; d.setDate(d.getDate() + 1)) {
    const x = diaInfo(new Date(d));
    saldo += x.diff;
    if (d >= ini) dias.push({ ...x, saldo });
  }
  return {
    pontos: dias.map((x) => ({
      dataBatida: x.s + 'T00:00:00',
      dataBatidaLocalDate: { year: x.d.getFullYear(), monthValue: x.d.getMonth() + 1, dayOfMonth: x.d.getDate() },
      diaSemanaAbreviado: DIAS[x.d.getDay()],
      pontosHorariosBatidasOrdenados: x.t.map((m) => ({ tipoMarcacao: 'ORIGINAL', horarioFormatadoSemData: hm(m), horarioDateTime: x.s + 'T' + hm(m) + ':00' })),
      saldoBanco: x.saldo,
      minutosNormaisTotais: Math.min(x.w, x.devido || x.w),
      minutosExtrasTotais: Math.max(0, x.w - x.devido),
      minutoFaltante: x.s === ymd(new Date()) ? 0 : Math.max(0, x.devido - x.w),
      falta: x.falta ? 'SIM' : 'NAO',
      registrosEspelho: x.abs.length ? (x.abs[0].motivo === 'Atestado Médico' ? 'Atestado Médico' : 'Abono Aprovado') : FERIADOS.has(x.s) ? 'Feriado' : '',
      temAbonoOuAjusteRegistrado: x.abs.length > 0
    }))
  };
}

const PESSOAS = [
  ['Ana Beatriz Moreira', '1994-03-14'], ['Bruno Carvalho Lima', '1989-12-09'], ['Camila Duarte Rocha', '1997-12-21'],
  ['Diego Fernandes Souza', '1991-07-02'], ['Eduarda Prado Nunes', '1995-01-08'], ['Felipe Augusto Ramos', '1988-12-30'],
  ['Gabriela Teixeira', '1999-02-17'], ['Henrique Matos', '1986-10-25'], ['Isabela Cunha Freitas', '1993-12-07'],
  ['João Pedro Almeida', '1990-05-19'], ['Larissa Monteiro', '1996-08-11'], ['Mariana Costa Alves', '1992-12-15']
];
const semAcento = (x) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function jwt(payload) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return b({ alg: 'HS256', typ: 'JWT' }) + '.' + b(payload) + '.' + Buffer.from('assinatura-falsa').toString('base64url');
}
const MESES = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

// ---------- servidor ----------
function corpo(req) { return new Promise((ok) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { try { ok(JSON.parse(b || '{}')); } catch { ok({}); } }); }); }
function json(res, obj, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}
const autorizado = (req) => /^Bearer ey/.test(req.headers.authorization || '');

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = decodeURIComponent(url.pathname);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST' });
    return res.end();
  }
  console.log(new Date().toLocaleTimeString(), req.method, p);
  if (req.method === 'GET' && (p === '/' || p === '/index.html' || p === '/calculadora-pontos.html')) {
    if (!existsSync(DIST)) { res.writeHead(500); return res.end('Rode "npm run build" antes.'); }
    // o app passa a chamar este servidor no lugar do Ícarus (mesma origem: sem CORS)
    let html = readFileSync(DIST, 'utf8').split('https://backendicarus.pontoicarus.com.br').join('');
    if (DESLOC) html = html.replace(/<head[^>]*>/i, (m) => m + '<script>' + RELOGIO + '</script>');   // antes de qualquer script do app
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(html);
  }
  if (req.method === 'POST' && p === '/usuario/logar') {
    const b = await corpo(req);
    if (!b.username || !b.password) return json(res, { message: 'Usuário ou senha inválidos' }, 401);
    return json(res, { usuario: { username: b.username, nome: 'Colaborador de Teste' }, token: jwt({ sub: b.username, idColaborador: ID_COLAB }), idColaborador: ID_COLAB });
  }
  if (!autorizado(req) && p !== '/favicon.ico') return json(res, { message: 'Não autorizado' }, 401);
  if (req.method === 'POST' && p === '/ponto/consultarRegistrosPonto') {
    const b = await corpo(req);
    const ini = new Date(String(b.dataInicio).slice(0, 10) + 'T00:00:00'), fim = new Date(String(b.dataFim).slice(0, 10) + 'T00:00:00');
    return json(res, consultar(ini, fim));
  }
  let m = p.match(/^\/solicitacao\/buscarAjustesPorData\/\d+\/(\w{3}) (\d{1,2}) (\d{4})$/);
  if (req.method === 'GET' && m) {
    const d = new Date(+m[3], MESES[m[1]], +m[2]);
    return json(res, abonosDoDia(d).map((a) => ({ tipoAjuste: 'ABONO', status: 'APROVADO', idAjusteAbono: a.id })));
  }
  m = p.match(/^\/abonoPonto\/(\d+)$/);
  if (req.method === 'GET' && m) {
    const id = +m[1];
    for (let d = new Date(); ; d.setDate(d.getDate() - 1)) {
      const a = abonosDoDia(new Date(d)).find((x) => x.id === id);
      if (a) return json(res, a.integral
        ? { id, motivoAbono: { descricao: a.motivo }, tipoPeriodoAbono: 'DIA_INTEIRO', tempoAbonoFormatado: '08:00' }
        : { id, motivoAbono: { descricao: a.motivo }, tipoPeriodoAbono: 'HORAS', horaInicio: a.ini, horaFim: a.fim, tempoAbonoFormatado: hm(toMin(a.fim) - toMin(a.ini)) });
      if (new Date() - d > 400 * 864e5) return json(res, { message: 'Abono não encontrado' }, 404);
    }
  }
  if (req.method === 'POST' && p === '/pessoa/pesquisa/0') {
    const b = await corpo(req), q = semAcento(String(b.nome || '')).split(/\s+/).filter(Boolean);
    const lista = PESSOAS.filter(([n]) => q.every((w) => semAcento(n).includes(w)))
      .map(([nome, nasc]) => ({ nome, dataNascimento: nasc, dataNascimentoFormatado: nasc.slice(8, 10) + '/' + nasc.slice(5, 7) + '/' + nasc.slice(0, 4) }));
    return json(res, { content: lista.slice(0, 10), totalElements: lista.length });
  }
  json(res, { message: 'Rota não simulada: ' + req.method + ' ' + p }, 404);
}).listen(PORTA, '0.0.0.0', () => {
  console.log('Mock do Ícarus rodando:');
  console.log('  neste computador: http://localhost:' + PORTA);
  Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal)
    .forEach((i) => console.log('  na rede (celular): http://' + i.address + ':' + PORTA));
  console.log('Entre com qualquer usuário e senha.');
  if (DESLOC) console.log('Hoje simulado: ' + new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }));
});
