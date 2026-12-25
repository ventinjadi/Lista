'use strict';
/* Lista · núcleo: datas, repetições, digitação rápida, filtros e mescla. Sem DOM, para poder ser testado sozinho. */
(function (raiz) {
const pad = n => String(n).padStart(2, '0');
const DIA = 864e5;
const num = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const str = n => new Date(n).toISOString().slice(0, 10);
const okData = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && str(num(s)) === s;
const okHora = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const agora = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const mais = (s, n) => str(num(s) + n * DIA);
const dif = (a, b) => Math.round((num(b) - num(a)) / DIA);
const dds = s => new Date(num(s)).getUTCDay();
const ultimoDia = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const maisMes = (s, n, dia) => { let [y, m, d] = s.split('-').map(Number); m = m - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12 + 1; return y + '-' + pad(m) + '-' + pad(Math.min(dia || d, ultimoDia(y, m))); };
const segunda = s => mais(s, -((dds(s) + 6) % 7));
const inicioSemana = (s, ini) => mais(s, -((dds(s) - ini + 7) % 7));
const min = h => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const hhmm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
/* sem acento e minúsculo, com o MESMO comprimento do original (as posições valem nos dois) */
const norm = s => [...String(s ?? '').normalize('NFC')].map(c => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return x.length === c.length ? x : c; }).join('');

/* ---------- vocabulário ---------- */
const WD = [
  ['domingo', 'domingos', 'dom', 'sunday', 'sundays', 'sun'], ['segunda-feira', 'segundas-feiras', 'segunda feira', 'segundas', 'segunda', 'seg', 'monday', 'mondays', 'mon'],
  ['terca-feira', 'tercas-feiras', 'terca feira', 'tercas', 'terca', 'ter', 'tuesday', 'tuesdays', 'tues', 'tue'], ['quarta-feira', 'quartas-feiras', 'quarta feira', 'quartas', 'quarta', 'qua', 'wednesday', 'wednesdays', 'wed'],
  ['quinta-feira', 'quintas-feiras', 'quinta feira', 'quintas', 'quinta', 'qui', 'thursday', 'thursdays', 'thurs', 'thur', 'thu'], ['sexta-feira', 'sextas-feiras', 'sexta feira', 'sextas', 'sexta', 'sex', 'friday', 'fridays', 'fri'],
  ['sabado', 'sabados', 'sab', 'saturday', 'saturdays', 'sat']];
const MESES = [['janeiro', 'january', 'jan'], ['fevereiro', 'february', 'fev', 'feb'], ['marco', 'march', 'mar'], ['abril', 'april', 'abr', 'apr'], ['maio', 'may', 'mai'], ['junho', 'june', 'jun'], ['julho', 'july', 'jul'], ['agosto', 'august', 'ago', 'aug'], ['setembro', 'september', 'sept', 'set', 'sep'], ['outubro', 'october', 'out', 'oct'], ['novembro', 'november', 'nov'], ['dezembro', 'december', 'dez', 'dec']];
const mapa = L => { const o = {}; L.forEach((a, i) => a.forEach(w => o[w] = i)); return o; };
const WDM = mapa(WD), MM = mapa(MESES);
const alt = a => a.slice().sort((x, y) => y.length - x.length).join('|');
const W = '(?:' + alt(WD.flat()) + ')', M = '(?:' + alt(MESES.flat()) + ')';
/* em texto corrido, abreviações que também são palavras comuns ficam de fora */
const WT = '(?:' + alt(WD.flat().filter(w => !['ter', 'dom', 'qui', 'sun', 'sat', 'mon', 'sex', 'wed', 'domingos', 'segundas', 'tercas', 'quartas', 'quintas', 'sextas', 'sabados'].includes(w))) + ')';
const A = '(?<![\\p{L}\\p{N}_#@/])', Z = '(?![\\p{L}\\p{N}_])';
const ORD = { primeir: 1, first: 1, '1st': 1, '1': 1, segund: 2, second: 2, '2nd': 2, '2': 2, terceir: 3, third: 3, '3rd': 3, '3': 3, quart: 4, fourth: 4, '4th': 4, '4': 4, ultim: -1, last: -1 };
const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, outro: 2, outra: 2, other: 2, a: 1 };
const nn = s => s === undefined || s === '' ? 1 : /^\d+$/.test(s) ? +s : NUM[s] || 1;
const NRE = '\\d{1,3}|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|one|two|three|four|five|six|other|outro|outra';
const UN = { dia: 'day', dias: 'day', day: 'day', days: 'day', semana: 'week', semanas: 'week', week: 'week', weeks: 'week', wk: 'week', mes: 'month', meses: 'month', month: 'month', months: 'month', ano: 'year', anos: 'year', year: 'year', years: 'year', hora: 'hour', horas: 'hour', hour: 'hour', hours: 'hour', trimestre: 'quarter', trimestres: 'quarter', quarter: 'quarter', quarters: 'quarter', semestre: 'half', semestres: 'half', bimestre: 'bi', bimestres: 'bi' };
const URE = '(?:' + alt(Object.keys(UN)) + ')';
const re = (s, f = 'u') => new RegExp(s, f);

/* ---------- hora ---------- */
const RE_FAIXA = re(A + '(?:das|de|from)?\\s*(\\d{1,2})(?:h(\\d{2})?|:(\\d{2}))\\s*(?:-|–|as|a|ate|to)\\s*(\\d{1,2})(?:h(\\d{2})?|:(\\d{2}))' + Z);
const RE_HORA = re('(?<![\\p{L}\\p{N}_#@/:.,])(?:(?:as|a|at|pelas)\\s+|@\\s?)?(?:(\\d{1,2})(?:h(\\d{2})?|:(\\d{2}))\\s*(am|pm)?|(\\d{1,2})\\s*(am|pm)|(meio[- ]dia|noon)|(meia[- ]noite|midnight))' + Z);
const RE_HORA2 = re(A + '(?:as|at)\\s+(\\d{1,2})(?:\\s*(?:horas|hrs|hs))?' + Z + '(?!\\s*(?:%|x|/|\\d|dias|de|vezes|pessoas))');
function acharHora(t) {
  let m = RE_HORA.exec(t);
  if (m) {
    let h, mi = 0;
    if (m[7]) h = 12; else if (m[8]) h = 0;
    else { h = +(m[1] ?? m[5]); mi = +(m[2] ?? m[3] ?? 0); const ap = m[4] || m[6]; if (ap) { if (h > 12) return null; if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0; } }
    if (h < 24 && mi < 60) return { i: m.index, f: m.index + m[0].length, hora: pad(h) + ':' + pad(mi) };
  }
  m = RE_HORA2.exec(t);
  if (m && +m[1] < 24) return { i: m.index, f: m.index + m[0].length, hora: pad(+m[1]) + ':00' };
  return null;
}
/* ---------- duração ---------- */
const RE_DUR = re(A + '(?:por|for|durante)\\s+(?:(\\d{1,2})\\s*(?:horas?|hours?|hrs?|h)(?:\\s*(?:e\\s*)?(\\d{1,2})\\s*(?:minutos|minutes|min|m)?)?|(\\d{1,3})\\s*(?:minutos?|minutes?|mins?|m))' + Z);
function acharDuracao(t) { const m = RE_DUR.exec(t); if (!m) return null; const d = m[3] ? +m[3] : +m[1] * 60 + +(m[2] || 0); return d > 0 && d < 1440 ? { i: m.index, f: m.index + m[0].length, dur: d } : null; }

/* ---------- data simples ---------- */
const proxDia = (h, w, pular) => { let n = (w - dds(h) + 7) % 7; if (!n && pular) n = 7; return mais(h, n); };
function dataDMA(h, d, m, y) {
  if (!(m >= 1 && m <= 12 && d >= 1)) return null; let Y = +h.slice(0, 4);
  if (y !== undefined && y !== '') { Y = +y; if (Y < 100) Y += 2000; }
  if (d > ultimoDia(Y, m)) return null; let s = Y + '-' + pad(m) + '-' + pad(d);
  if ((y === undefined || y === '') && s < h) { if (d > ultimoDia(Y + 1, m)) return null; s = Y + 1 + '-' + pad(m) + '-' + pad(d); } return s;
}
/* cada regra: [regex, fn(match, hoje) → data] — a primeira que casar vale */
const REGRAS = solto => { const w = solto ? W : WT, nx = '(?:proxim[ao]|prox|next)'; return [
  [re(A + '(\\d{4})-(\\d{2})-(\\d{2})' + Z), m => okData(m[0]) ? m[0] : null],
  [re(A + '(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?' + Z + '(?!/)'), (m, h) => dataDMA(h, +m[1], +m[2], m[3])],
  [re(A + '(?:dia\\s+)?(\\d{1,2})[ºo]?\\s+(?:de\\s+|of\\s+)?(' + M + ')(?:\\.?,?\\s+(?:de\\s+)?(\\d{4}))?' + Z), (m, h) => dataDMA(h, +m[1], MM[m[2]] + 1, m[3])],
  [re(A + '(' + M + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?' + Z), (m, h) => dataDMA(h, +m[2], MM[m[1]] + 1, m[3])],
  [re(A + '(?:depois de amanha|day after tomorrow)' + Z), (m, h) => mais(h, 2)],
  [re(A + '(?:amanha|tomorrow|tmr|tom)' + Z), (m, h) => mais(h, 1)],
  [re(A + '(?:hoje|today|tod)' + Z), (m, h) => h],
  [re(A + '(?:ontem|yesterday)' + Z), (m, h) => mais(h, -1)],
  [re(A + '(?:daqui a|em|in|dentro de)\\s+(' + NRE + ')\\s+(' + URE + ')' + Z), (m, h) => somar(h, nn(m[1]), UN[m[2]])],
  [re(A + '(' + '\\d{1,3}' + ')\\s+(' + URE + ')\\s+(?:a partir de hoje|from now|from today)' + Z), (m, h) => somar(h, +m[1], UN[m[2]])],
  [re(A + '(?:(?:n[ao]\\s+)?semana que vem|(?:n[ao]\\s+)?' + nx + ' semana|next week)' + Z), (m, h) => mais(segunda(h), 7)],
  [re(A + '(?:(?:no\\s+)?mes que vem|(?:no\\s+)?' + nx + ' mes|next month)' + Z), (m, h) => maisMes(h, 1, 1)],
  [re(A + '(?:(?:no\\s+)?ano que vem|(?:no\\s+)?' + nx + ' ano|next year)' + Z), (m, h) => (+h.slice(0, 4) + 1) + '-01-01'],
  [re(A + '(?:(?:n[oa]|este|neste|this)\\s+)?(?:fim de semana|final de semana|weekend)' + Z), (m, h) => proxDia(h, 6)],
  [re(A + '(?:(?:no\\s+)?(?:fim do mes|final do mes|ultimo dia do mes)|end of month)' + Z), (m, h) => maisMes(h, 0, 31)],
  [re(A + '(?:n[ao]\\s+|este\\s+|esta\\s+|on\\s+)?' + nx + '\\s+(' + W + ')' + Z), (m, h) => mais(segunda(h), 7 + (WDM[m[1]] + 6) % 7)],
  [re(A + '(?:n[ao]\\s+|nest[ae]\\s+|est[ae]\\s+|on\\s+|this\\s+)?(' + w + ')(?:\\s+que vem)?' + Z + (solto ? '' : '(?!\\s+(?:via|vias|parte|etapa|fase|versao|opcao|chamada|mao|vez|temporada|guerra|edicao|rodada))')), (m, h) => proxDia(h, WDM[m[1]], true)],
  [re(A + '(?:no\\s+)?dia\\s+(\\d{1,2})' + Z + '(?![h:/])'), (m, h) => { const d = +m[1]; if (d < 1 || d > 31) return null; let s = maisMes(h, 0, d); return s >= h ? s : maisMes(h, 1, d); }],
]; };
function somar(h, n, u) { return u === 'day' ? mais(h, n) : u === 'week' ? mais(h, 7 * n) : u === 'month' ? maisMes(h, n) : u === 'bi' ? maisMes(h, 2 * n) : u === 'quarter' ? maisMes(h, 3 * n) : u === 'half' ? maisMes(h, 6 * n) : u === 'year' ? maisMes(h, 12 * n) : h; }
const RG = { s: REGRAS(true), t: REGRAS(false) };
function acharData(t, h, solto) { for (const [r, f] of RG[solto ? 's' : 't']) { const m = r.exec(t); if (m) { const d = f(m, h); if (d) return { i: m.index, f: m.index + m[0].length, data: d }; } } return null; }

/* ---------- repetição ----------
   { u:'day|week|month|year|hour', n, wd:[0-6], md:[1-31|-1], nth:[k,wd], ym:[[mes,dia]], done:1 (conta de quando concluí), auto:1, ini, ate } */
const PRE = '(?:(?:a\\s+)?cada|todos\\s+[oa]s|todas\\s+as|todo|toda|every|ev)(!)?';
const SEPL = '(?:\\s*,\\s*(?:e\\s+|and\\s+)?|\\s+e\\s+|\\s+and\\s+|\\s*&\\s*)';
const LW = W + '(?:' + SEPL + '(?:n?[ao]s?\\s+)?' + W + ')*', LD = '\\d{1,2}(?:st|nd|rd|th|º|o)?(?:' + SEPL + '(?:dia\\s+)?\\d{1,2}(?:st|nd|rd|th|º|o)?(?![h:/\\d]))*';
const lerWD = s => [...new Set([...s.matchAll(re(A + W + Z, 'gu'))].map(x => WDM[x[0]]))].sort();
const lerMD = s => [...new Set((s.match(/\d+/g) || []).map(Number).filter(d => d >= 1 && d <= 31))].sort((a, b) => a - b);
const DMES = '(?:\\s+(?:do mes|de cada mes|of the month|of every month))?';
const REC = [
  [re(A + PRE + '\\s+(?:dias?\\s+(?:de semana|util|uteis)|weekdays?|workdays?)' + Z), m => ({ u: 'week', n: 1, wd: [1, 2, 3, 4, 5] })],
  [re(A + '(?:em\\s+)?dias uteis' + Z), () => ({ u: 'week', n: 1, wd: [1, 2, 3, 4, 5] })],
  [re(A + PRE + '\\s+(?:(?:fim|fins|final|finais) de semana|weekends?)' + Z), () => ({ u: 'week', n: 1, wd: [0, 6] })],
  [re(A + PRE + '\\s+(?:ultimo dia|last day)' + DMES + Z), () => ({ u: 'month', n: 1, md: [-1] })],
  [re(A + PRE + '\\s+(primeir|segund|terceir|quart|ultim)[oa]\\s+(' + W + ')' + DMES + Z), m => ({ u: 'month', n: 1, nth: [ORD[m[2]], WDM[m[3]]] })],
  [re(A + PRE + '\\s+(1st|first|2nd|second|3rd|third|4th|fourth|last)\\s+(' + W + ')' + DMES + Z), m => ({ u: 'month', n: 1, nth: [ORD[m[2]], WDM[m[3]]] })],
  [re(A + PRE + '\\s+(?:dia\\s+)?(\\d{1,2})[ºo]?\\s+(?:de\\s+)?(' + M + ')' + Z), m => ano(+m[2], MM[m[3]] + 1)],
  [re(A + PRE + '\\s+(' + M + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?' + Z), m => ano(+m[3], MM[m[2]] + 1)],
  [re(A + PRE + '\\s+(?:dia\\s+)?(\\d{1,2})/(\\d{1,2})' + Z), m => ano(+m[2], +m[3])],
  [re(A + PRE + '\\s+dias?\\s+(' + LD + ')' + DMES + Z + '(?![h:/])'), m => ({ u: 'month', n: 1, md: lerMD(m[2]) })],
  [re(A + PRE + '\\s+(\\d{1,2}(?:st|nd|rd|th)(?:' + SEPL + '\\d{1,2}(?:st|nd|rd|th))*)' + DMES + Z), m => ({ u: 'month', n: 1, md: lerMD(m[2]) })],
  [re(A + PRE + '\\s+(?:(' + NRE + ')\\s+)?(' + URE + ')(?:,?\\s+(?:n[oa]s?\\s+|as\\s+|em\\s+|on\\s+(?:the\\s+)?|(?=dia))(?:(' + LW + ')|dias?\\s+(' + LD + ')|(' + LD + ')))?' + Z), m => {
    const r = uni(nn(m[2]), UN[m[3]]); if (!r) return null;
    if (m[4]) { if (r.u !== 'week') return null; r.wd = lerWD(m[4]); }
    const md = m[5] || m[6]; if (md) { if (r.u !== 'month') return null; r.md = lerMD(md); if (!r.md.length) return null; } return r; }],
  [re(A + PRE + '\\s+(' + LW + ')' + Z), m => ({ u: 'week', n: 1, wd: lerWD(m[2]) })],
  [re(A + '(?:(?:as|aos)\\s+)?((?:segundas|tercas|quartas|quintas|sextas|sabados|domingos)(?:-feiras)?(?:' + SEPL + '(?:[ao]s\\s+)?(?:segundas|tercas|quartas|quintas|sextas|sabados|domingos)(?:-feiras)?)*)' + Z), m => ({ u: 'week', n: 1, wd: lerWD(m[1]) })],
  [re(A + '(diariamente|daily|semanalmente|weekly|quinzenalmente|mensalmente|monthly|bimestralmente|trimestralmente|quarterly|semestralmente|anualmente|yearly|annually)' + Z), m => { const k = m[1]; return /^(dia|dai)/.test(k) ? uni(1, 'day') : /^(semanal|week)/.test(k) ? uni(1, 'week') : /^quin/.test(k) ? uni(2, 'week') : /^bim/.test(k) ? uni(2, 'month') : /^(tri|quar)/.test(k) ? uni(3, 'month') : /^semest/.test(k) ? uni(6, 'month') : /^mon|^men/.test(k) ? uni(1, 'month') : uni(1, 'year'); }],
];
const uni = (n, u) => n < 1 ? null : u === 'bi' ? { u: 'month', n: 2 * n } : u === 'quarter' ? { u: 'month', n: 3 * n } : u === 'half' ? { u: 'month', n: 6 * n } : { u, n };
const ano = (d, m) => m >= 1 && m <= 12 && d >= 1 && d <= ultimoDia(2024, m) ? { u: 'year', n: 1, ym: [m, d] } : null;
const RE_INI = re(A + '(?:a partir de|comecando(?: em| dia)?|starting(?: on)?|from)\\s+'), RE_ATE = re(A + '(?:ate|until|ending(?: on)?|terminando(?: em)?)\\s+(?:o\\s+|a\\s+)?');
function acharRepeticao(t, h) {
  let best = null;
  for (const [r, f] of REC) { const m = r.exec(t); if (!m) continue; const x = f(m); if (x) { if (m[0].includes('!')) x.done = 1; best = { i: m.index, f: m.index + m[0].length, rec: x, extra: [] }; break; } }
  if (!best) return null;
  for (const [r, k] of [[RE_INI, 'ini'], [RE_ATE, 'ate']]) { const m = r.exec(t); if (!m) continue; const p = m.index + m[0].length, d = acharData(t.slice(p), h, true); if (d && d.i === 0) { best.rec[k] = d.data; best.extra.push([m.index, p + d.f]); } }
  return best;
}
function casa(r, d, anc) {
  if (r.u === 'day') { const x = dif(anc, d); return x >= 0 && x % r.n === 0; }
  if (r.u === 'week') { const w = r.wd?.length ? r.wd : [dds(anc)]; if (!w.includes(dds(d))) return false; return r.n === 1 || ((dif(segunda(anc), segunda(d)) / 7) % r.n + r.n) % r.n === 0; }
  const [y, m, dd] = d.split('-').map(Number), [ay, am, ad] = anc.split('-').map(Number), ult = ultimoDia(y, m);
  if (r.u === 'month') {
    const k = (y - ay) * 12 + m - am; if (((k % r.n) + r.n) % r.n) return false;
    if (r.nth) { if (dds(d) !== r.nth[1]) return false; return r.nth[0] < 0 ? dd + 7 > ult : Math.ceil(dd / 7) === r.nth[0]; }
    return (r.md?.length ? r.md : [ad]).some(x => (x < 0 ? ult : Math.min(x, ult)) === dd);
  }
  if (r.u === 'year') { if ((((y - ay) % r.n) + r.n) % r.n) return false; const [a, b] = r.ym || [am, ad]; return m === a && dd === Math.min(b, ult); }
  return false;
}
/* primeira ocorrência em/depois de `de` */
function buscar(r, de, anc, lim = 366 * Math.max(9, r.n + 1)) { if (r.u === 'day') { const x = dif(anc, de); return x <= 0 ? (r.ini && r.ini > de ? r.ini : anc) : mais(anc, Math.ceil(x / r.n) * r.n); } for (let i = 0, d = de; i < lim; i++, d = mais(d, 1)) if (casa(r, d, anc)) return d; return null; }
function primeira(r, h, hora, ag) {
  let de = r.ini && r.ini > h ? r.ini : h;
  if (r.u === 'hour') return { data: de, hora: hora || null };
  const livre = { ...r, n: 1 }, anc = de;
  let d = r.u === 'day' ? de : buscar(livre, de, anc);
  if (d === h && hora && ag && hora < ag) d = r.u === 'day' ? mais(h, r.n) : buscar(livre, mais(h, 1), anc) || d;
  return { data: d, hora: hora || null };
}
/* próxima data depois de concluir. due={date,time,rec}. null = acabou */
function proxima(due, h, ag) {
  const r = due.rec; let d, t = due.time || null;
  if (r.u === 'hour') {
    let base = r.done || !t ? num(h) + min(ag || '00:00') * 6e4 : num(due.date) + min(t) * 6e4; const lim = num(h) + min(ag || '00:00') * 6e4, p = r.n * 36e5;
    base += p; if (base <= lim) base += Math.ceil((lim - base + 1) / p) * p; d = str(base); t = new Date(base).toISOString().slice(11, 16);
  } else if (r.done) d = r.u === 'day' ? mais(h, r.n) : r.u === 'week' && !r.wd?.length ? mais(h, 7 * r.n) : r.u === 'month' && !r.md?.length && !r.nth ? maisMes(h, r.n) : buscar(r.n > 1 && r.u !== 'year' ? { ...r, n: 1 } : r, r.n > 1 ? (r.u === 'week' ? mais(segunda(h), 7 * r.n) : r.u === 'month' ? maisMes(h, r.n, 1) : mais(h, 1)) : mais(h, 1), h);
  else { const base = due.date > h ? due.date : h; d = buscar(r, mais(base, 1), due.date); }
  if (!d || (r.ate && d > r.ate)) return null;
  return { ...due, date: d, time: t };
}
const NWD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], NWDL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], NMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const jun = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
const dm = s => +s.slice(8) + ' ' + NMES[+s.slice(5, 7) - 1];
function descreve(r) {
  if (!r) return ''; const c = r.done ? 'a cada! ' : 'a cada ', n = r.n || 1, wd = r.wd?.join('');
  let s; const e = r.done ? '!' : '';
  if (r.u === 'hour') s = n === 1 ? c + 'hora' : c + n + ' horas';
  else if (r.u === 'day') s = n === 1 ? 'todo' + e + ' dia' : c + n + ' dias';
  else if (r.u === 'week') { const l = !wd ? '' : wd === '12345' ? 'dia útil' : wd === '06' ? 'fim de semana' : r.wd.length === 1 ? NWDL[r.wd[0]] : jun(r.wd.map(x => NWD[x])); s = n === 1 ? !l ? 'toda' + e + ' semana' : (/^(dia|fim|dom$|sáb|domingo)/.test(l) ? 'todo' : 'toda') + e + ' ' + l : c + n + ' semanas' + (l ? ' na ' + l : ''); }
  else if (r.u === 'month') { const l = r.nth ? (r.nth[0] < 0 ? 'últim' : ['', 'primeir', 'segund', 'terceir', 'quart'][r.nth[0]]) + (r.nth[1] === 0 || r.nth[1] === 6 ? 'o ' : 'a ') + NWDL[r.nth[1]] : r.md?.length ? r.md[0] < 0 ? 'último dia' : 'dia ' + jun(r.md.map(String)) : ''; s = n === 1 ? !l ? 'todo' + e + ' mês' : r.nth ? (/o /.test(l.slice(0, 10)) ? 'todo' : 'toda') + e + ' ' + l + ' do mês' : 'todo' + e + ' ' + l : c + n + ' meses' + (l ? (r.nth ? ' na ' : ' ') + l : ''); }
  else s = r.ym ? (n === 1 ? 'todo' + e + ' ' : c + n + ' anos ') + r.ym[1] + ' ' + NMES[r.ym[0] - 1] : n === 1 ? 'todo' + e + ' ano' : c + n + ' anos';
  if (r.ate) s += ' até ' + dm(r.ate); return s;
}

/* ---------- data escrita → vencimento ---------- */
/* texto corrido: devolve {due, dur, spans} */
function lerQuando(orig, h = hoje(), solto = false, ag = agora()) {
  let t = norm(orig); const spans = [], tapa = (i, f) => { spans.push([i, f]); t = t.slice(0, i) + '\u0001'.repeat(f - i) + t.slice(f); };
  let dur = null, hora = null, due = null;
  const D = acharDuracao(t); if (D) { dur = D.dur; tapa(D.i, D.f); }
  const R = acharRepeticao(t, h); if (R) { tapa(R.i, R.f); R.extra.forEach(x => tapa(...x)); }
  const dSo = R ? null : acharData(t, h, solto); if (dSo) tapa(dSo.i, dSo.f);
  const F = RE_FAIXA.exec(t); if (F) { const a = +F[1] * 60 + +(F[2] || F[3] || 0), b = +F[4] * 60 + +(F[5] || F[6] || 0); if (a < 1440 && b <= 1440 && b > a) { hora = hhmm(a); dur = b - a; tapa(F.index, F.index + F[0].length); } }
  if (!hora) { const H = acharHora(t); if (H) { hora = H.hora; tapa(H.i, H.f); } }
  if (R) { const p = primeira(R.rec, h, hora, ag); if (p.data) { const rec = { ...R.rec }; if (rec.u === 'month' && !rec.md && !rec.nth && !rec.done) { rec.md = [+p.data.slice(8)]; rec.auto = 1; } if (rec.u === 'week' && !rec.wd && !rec.done) { rec.wd = [dds(p.data)]; rec.auto = 1; } if (rec.u === 'year' && !rec.ym && !rec.done) { rec.ym = [+p.data.slice(5, 7), +p.data.slice(8)]; rec.auto = 1; } if (rec.u === 'hour' && !hora) p.hora = ag; due = { date: p.data, time: p.hora, rec }; } }
  else if (dSo) due = { date: dSo.data, time: hora };
  else if (hora) due = { date: hora < ag ? mais(h, 1) : h, time: hora };
  if (due && !due.time) delete due.time;
  return { due, dur, spans, resto: t };
}
/* campo de data: tudo tem que ser entendido */
function lerCampo(s, h, ag) { const x = lerQuando(s, h, true, ag); if (!x.due) return null; const sobra = x.resto.replace(/\u0001/g, ' ').replace(/[\s,.]|\b(?:as|at|de|do|da|em|no|na|on|the)\b/g, ''); return sobra ? null : x; }
/* muda só a data; mantém a repetição coerente */
function comData(due, d) { const x = { ...(due || {}), date: d }; if (x.rec?.auto) { x.rec = { ...x.rec }; if (x.rec.md) x.rec.md = [+d.slice(8)]; if (x.rec.wd) x.rec.wd = [dds(d)]; if (x.rec.ym) x.rec.ym = [+d.slice(5, 7), +d.slice(8)]; } return x; }

/* ---------- digitação rápida ----------
   ctx: {projects:[{id,name}], sections:[{id,name,project}], labels:[nome]}  ign: trechos que ela mandou ignorar */
function acharNome(t, sinal, nomes) { let r = null; for (const x of nomes) { const n = norm(x.name); if (!n) continue; let p = -1; while ((p = t.indexOf(sinal + n, p + 1)) >= 0) { const a = t[p - 1], z = t[p + 1 + n.length]; if ((a === undefined || /\s|\u0001/.test(a)) && (z === undefined || /[\s,.;\u0001]/.test(z)) && (!r || n.length > r.n)) r = { i: p, f: p + 1 + n.length, n: n.length, x }; } } return r; }
function rapida(orig, ctx, ign = [], h = hoje(), ag = agora()) {
  orig = orig.normalize('NFC'); let t = norm(orig); const spans = [], out = { labels: [], priority: 4, rem: [] };
  for (const g of ign) { const p = t.indexOf(norm(g)); if (p >= 0) t = t.slice(0, p) + '\u0002'.repeat(g.length) + t.slice(p + g.length); }
  const usa = (i, f, k) => { spans.push([i, f, k]); t = t.slice(0, i) + '\u0001'.repeat(f - i) + t.slice(f); };
  t = t.replace(/https?:\/\/\S+/g, u => '\u0002'.repeat(u.length));
  const P = acharNome(t, '#', ctx.projects || []); if (P) { out.project = P.x.id; usa(P.i, P.f, 'proj'); }
  const S = acharNome(t, '/', (ctx.sections || []).filter(s => s.project === (out.project || ctx.atual))); if (S) { out.section = S.x.id; usa(S.i, S.f, 'sec'); }
  let Q; while ((Q = acharNome(t, '+', ctx.people || []))) { if (!(out.pess ||= []).includes(Q.x.id)) out.pess.push(Q.x.id); usa(Q.i, Q.f, 'pes'); }
  let L; while ((L = acharNome(t, '@', (ctx.labels || []).map(name => ({ name }))))) { out.labels.push(L.x.name); usa(L.i, L.f, 'lab'); }
  let m; const RL = /(?<![^\s\u0001])@([\p{L}\p{N}_-]+)/u; while ((m = RL.exec(t))) { const nome = orig.slice(m.index + 1, m.index + m[0].length); if (!out.labels.includes(nome)) out.labels.push(nome); usa(m.index, m.index + m[0].length, 'lab'); }
  m = /(?<![^\s\u0001])(?:p|!!)([1-4])(?![\p{L}\p{N}])/u.exec(t); if (m) { out.priority = +m[1]; usa(m.index, m.index + m[0].length, 'p' + m[1]); }
  m = /\{([^}]+)\}/.exec(t); if (m) { const d = lerCampo(m[1], h, ag); if (d) { out.deadline = d.due.date; usa(m.index, m.index + m[0].length, 'dl'); } }
  m = /(?<![^\s\u0001])!\s?(\d{1,3})\s?(min|m|h|horas?|d|dias?)(?![\p{L}\p{N}])(?:\s+antes)?/u.exec(t); if (m) { out.rem.push({ min: +m[1] * (m[2][0] === 'm' ? 1 : m[2][0] === 'h' ? 60 : 1440) }); usa(m.index, m.index + m[0].length, 'rem'); }
  const q = lerQuando(t.replace(/\u0002/g, '§'), h, false, ag); if (q.due) { out.due = q.due; } if (q.dur && out.due?.time) out.dur = q.dur;
  if (q.due || q.dur) q.spans.forEach(([i, f]) => { while (/\s/.test(orig[i])) i++; while (f > i && /\s/.test(orig[f - 1])) f--; spans.push([i, f, 'due']); });
  let c = ''; for (let i = 0; i < orig.length; i++) if (!spans.some(([a, b]) => i >= a && i < b)) c += orig[i];
  out.content = c.replace(/\s{2,}/g, ' ').replace(/\s+([,.;])/g, '$1').trim(); out.spans = spans.sort((a, b) => a[0] - b[0]).map(([i, f, k]) => ({ k, txt: orig.slice(i, f), i, f })); return out;
}

/* ---------- filtros ---------- */
class ErroFiltro extends Error {}
function dataFiltro(s, h) { const n = norm(s).trim(); let m; if ((m = /^([+-])\s*(\d+)(?:\s*(?:dias?|days?))?$/.exec(n))) return mais(h, (m[1] === '-' ? -1 : 1) * m[2]); if ((m = /^(\d+) (?:dias?|days?)$/.exec(n))) return mais(h, +m[1]); const x = lerCampo(s, h, '00:00'); if (!x) throw new ErroFiltro('Não entendi a data "' + s.trim() + '".'); return x.due.date; }
const curinga = p => { const s = norm(p).trim().replace(/\\([&|,()!*\\])/g, (_, c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')).split('*').map(x => x.replace(/\\u([0-9a-f]{4})|[.*+?^${}()|[\]\\]/g, (a, h4) => h4 ? '\\u' + h4 : '\\' + a)).join('.*'); const r = new RegExp('^' + s + '$', 'u'); return x => r.test(norm(x).trim()); };
/* db: {task→} funções de apoio: projNome(id), projPai(id), secNome(id) */
function termo(bruto, h, db) {
  const s = bruto.trim(), n = norm(s); let m; const vence = f => t => !!t.due && f(t.due.date);
  if (!s) throw new ErroFiltro('Falta algo entre os operadores.');
  if (s.startsWith('##')) { const c = curinga(s.slice(2)); return t => { let p = t.project, k = 0; while (p && k++ < 30) { if (c(db.projNome(p))) return true; p = db.projPai(p); } return false; }; }
  if (s[0] === '#') { const c = curinga(s.slice(1)); return t => c(db.projNome(t.project)); }
  if (s[0] === '/') { const c = curinga(s.slice(1)); return t => !!t.section && c(db.secNome(t.section)); }
  if (s[0] === '+' && !/^\+\s*\d/.test(s)) { const c = curinga(s.slice(1)); return t => db.pessoas(t).some(c); }
  if ((m = /^(?:pessoa|com|person)\s*:\s*(.+)$/.exec(n))) { const c = curinga(m[1]); return t => db.pessoas(t).some(c); }
  if (/^(sem pessoas?|no person)$/.test(n)) return t => !db.pessoas(t).length;
  if (/^(com pessoas?|tem pessoas?)$/.test(n)) return t => db.pessoas(t).length > 0;
  if (s[0] === '@') { const c = curinga(s.slice(1)); return t => t.labels.some(c); }
  if ((m = /^(?:p|prioridade |priority )([1-4])$/.exec(n))) return t => t.priority === +m[1];
  if (/^(sem prioridade|no priority)$/.test(n)) return t => t.priority === 4;
  if (/^(hoje|today|tod)$/.test(n)) return vence(d => d === h);
  if (/^(atrasad[ao]s?|vencid[ao]s?|overdue|over due|od)$/.test(n)) return vence(d => d < h);
  if (/^(sem data|no date|no due date|sem vencimento)$/.test(n)) return t => !t.due;
  if (/^(com data|tem data)$/.test(n)) return t => !!t.due;
  if (/^(sem (hora|horario)|no time)$/.test(n)) return t => !!t.due && !t.due.time;
  if (/^(recorrentes?|recurring|repete|repetid[ao]s?)$/.test(n)) return t => !!t.due?.rec;
  if (/^(sem etiquetas?|no labels?)$/.test(n)) return t => !t.labels.length;
  if (/^(sem secao|no section)$/.test(n)) return t => !t.section;
  if (/^(subtarefas?|subtask)$/.test(n)) return t => !!t.parent;
  if (/^(com prazo|tem prazo)$/.test(n)) return t => !!t.deadline;
  if (/^(sem prazo|no deadline)$/.test(n)) return t => !t.deadline;
  if (/^(ver tudo|todas|tudo|view all|all)$/.test(n)) return () => true;
  if ((m = /^(?:proximos |next )?(\d+) (?:dias|days)$/.exec(n))) return vence(d => d <= mais(h, m[1] - 1) && d >= h);
  if ((m = /^(?:buscar|busca|contem|search)\s*:\s*(.+)$/.exec(n))) { const p = m[1].trim(); return t => norm(t.content + ' ' + (t.desc || '')).includes(p); }
  if ((m = /^(?:(vence|data|due|date|prazo|deadline|criad[ao]|created|adicionada|added)\s*)?(antes de|antes|before|depois de|depois|after)?\s*:\s*(.+)$/.exec(n))) {
    const k = m[1] || 'due', d = dataFiltro(m[3], h), op = /antes|before/.test(m[2] || '') ? (a => a < d) : m[2] ? (a => a > d) : (a => a === d);
    if (/prazo|deadline/.test(k)) return t => !!t.deadline && op(t.deadline); if (/criad|created|adicion|added/.test(k)) return t => op(diaDe(t.at)); return vence(op); }
  let d; try { d = dataFiltro(s, h); } catch { throw new ErroFiltro('Não entendi "' + s + '".'); } return vence(x => x === d);
}
const diaDe = ms => { const d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
/* devolve [{q, f}] — a vírgula separa listas */
function compilar(q, db, h = hoje()) {
  if (!String(q).trim()) throw new ErroFiltro('Escreva uma busca, como: hoje & p1');
  const tk = []; let b = '', dep = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; if (c === '\\' && i + 1 < q.length) { b += c + q[++i]; continue; } if ('&|(),'.includes(c) || (c === '!' && !b.trim())) { if (b.trim()) tk.push({ t: 'x', v: b }); b = ''; tk.push({ t: c }); } else b += c; } if (b.trim()) tk.push({ t: 'x', v: b });
  let p = 0; const ou = () => { let a = e(); while (tk[p]?.t === '|') { p++; const x = a, y = e(); a = t => x(t) || y(t); } return a; }, e = () => { let a = un(); while (tk[p]?.t === '&') { p++; const x = a, y = un(); a = t => x(t) && y(t); } return a; };
  const un = () => { const k = tk[p]; if (!k) throw new ErroFiltro('O filtro terminou antes da hora.'); if (k.t === '!') { p++; const a = un(); return t => !a(t); } if (k.t === '(') { p++; const a = ou(); if (tk[p]?.t !== ')') throw new ErroFiltro('Faltou fechar um parêntese.'); p++; return a; } if (k.t === 'x') { p++; return termo(k.v, h, db); } throw new ErroFiltro('Operador "' + k.t + '" fora do lugar.'); };
  const partes = [], nomes = []; let ac = '', d2 = 0; for (let i = 0; i < q.length; i++) { const c = q[i]; if (c === '\\') { ac += c + (q[++i] || ''); continue; } if (c === '(') d2++; if (c === ')') d2--; if (c === ',' && !d2) { nomes.push(ac.trim()); ac = ''; } else ac += c; } nomes.push(ac.trim());
  while (true) { partes.push(ou()); if (tk[p]?.t === ',') { p++; continue; } if (p < tk.length) throw new ErroFiltro('Não entendi perto de "' + (tk[p].v || tk[p].t) + '".'); break; }
  return partes.map((f, i) => ({ q: nomes[i] || q, f }));
}

/* ---------- mescla entre aparelhos ---------- */
const COL = ['projects', 'sections', 'tasks', 'labels', 'filters', 'comments', 'prefs'];
const vazio = () => ({ app: 'lista', v: 1, projects: { inbox: { id: 'inbox', name: 'Entrada', color: '#8fb4d6', o: 0, u: 1 } }, sections: {}, tasks: {}, labels: {}, filters: {}, comments: {}, prefs: {} });
const valido = x => !!x && x.app === 'lista' && x.v === 1 && COL.every(c => x[c] && typeof x[c] === 'object' && !Array.isArray(x[c]) && Object.entries(x[c]).every(([k, r]) => r && typeof r === 'object' && r.id === k && Number.isFinite(r.u))) && Object.values(x.tasks).every(t => t.x || (typeof t.content === 'string' && typeof t.project === 'string' && Array.isArray(t.labels) && (!t.due || okData(t.due.date))));
const chave = r => r.u + (r.x ? '~' : '') ;
function vence(a, b) { if (!a) return b; if (!b) return a; if (a.u !== b.u) return a.u > b.u ? a : b; if (!!a.x !== !!b.x) return a.x ? a : b; return JSON.stringify(a) >= JSON.stringify(b) ? a : b; }
/* devolve {db, mudou: o local ganhou algo, falta: o remoto está atrás} */
function mesclar(loc, rem) { const db = { app: 'lista', v: 1 }; let mudou = false, falta = false; for (const c of COL) { const o = db[c] = {}; for (const k of new Set([...Object.keys(loc[c]), ...Object.keys(rem[c])])) { const a = loc[c][k], b = rem[c][k], w = vence(a, b); o[k] = w; if (w !== a) mudou = mudou || !a || JSON.stringify(a) !== JSON.stringify(w); if (w !== b) falta = falta || !b || JSON.stringify(b) !== JSON.stringify(w); } } return { db, mudou, falta }; }
/* concluídas: mapa id → registro, um arquivo por mês */
function mesclarLog(a, b) { const o = {}; let mudou = false, falta = false; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const w = vence(a[k], b[k]); o[k] = w; if (w !== a[k] && JSON.stringify(w) !== JSON.stringify(a[k])) mudou = true; if (w !== b[k] && JSON.stringify(w) !== JSON.stringify(b[k])) falta = true; } return { log: o, mudou, falta }; }
const limpar = (db, corte) => { for (const c of COL) for (const k in db[c]) if (db[c][k].x && db[c][k].u < corte) delete db[c][k]; return db; };

/* ---------- lembretes ---------- */
/* {min} antes do horário, ou {at:'AAAA-MM-DDTHH:MM'} */
function disparos(t, padrao) { const L = (t.rem || []).slice(), o = []; if (t.due?.time && padrao !== null && padrao !== undefined && !t.semAviso && !L.some(r => r.min !== undefined)) L.push({ id: 'auto', min: padrao }); for (const r of L) { let ms = null; if (r.at) ms = new Date(r.at + ':00').getTime(); else if (t.due?.time) ms = new Date(t.due.date + 'T' + t.due.time + ':00').getTime() - r.min * 6e4; if (Number.isFinite(ms)) o.push({ id: t.id + ':' + r.id, ms }); } return o; }

/* ---------- importação do Todoist ---------- */
const CORES = { berry_red: '#d58aa6', red: '#dd8f86', orange: '#eeb087', yellow: '#ecd06d', olive_green: '#b9bd83', lime_green: '#bfd28f', green: '#a3c491', mint_green: '#a9d3c0', teal: '#8fbdb9', sky_blue: '#a9d0ea', light_blue: '#a9c8e6', blue: '#8fb4d6', grape: '#a994c9', violet: '#bda2d4', lavender: '#cfb6e0', magenta: '#dea0c4', salmon: '#f0b0a0', charcoal: '#8d8780', grey: '#b9b2a8', taupe: '#c9b39d' };
const cor = c => CORES[c] || CORES.charcoal;
function importarTodoist(j, h = hoje(), ag = agora(), agoraMs = Date.now()) {
  const db = vazio(), dúv = [], u = agoraMs, vivo = a => (a || []).filter(x => !x.is_deleted), pid = {}, tid = id => 'td' + id;
  db.projects = {}; const P = vivo(j.projects), ent = P.find(p => p.inbox_project || p.is_inbox_project);
  for (const p of P) pid[p.id] = p === ent ? 'inbox' : tid(p.id);
  for (const p of P) { if (p === ent) continue; const id = pid[p.id]; db.projects[id] = { id, u, name: String(p.name), color: cor(p.color), parent: p.parent_id && pid[p.parent_id] && pid[p.parent_id] !== 'inbox' ? pid[p.parent_id] : null, o: p.child_order || 0, fav: p.is_favorite ? 1 : 0, col: (p.collapsed ?? p.is_collapsed) ? 1 : 0, arq: p.is_archived ? 1 : 0, view: { list: 'lista', board: 'quadro', calendar: 'calendario' }[p.view_style] || 'lista', desc: p.description || '' }; }
  const sid = {}; for (const s of vivo(j.sections)) { if (!pid[s.project_id] || s.is_archived) continue; const id = sid[s.id] = tid(s.id); db.sections[id] = { id, u, name: String(s.name), project: pid[s.project_id], o: s.section_order ?? s.order ?? 0, col: (s.collapsed ?? s.is_collapsed) ? 1 : 0 }; }
  const I = vivo(j.items).filter(i => !i.checked && pid[i.project_id]), ok = new Set(I.map(i => i.id));
  for (const i of I) {
    const id = tid(i.id), t = db.tasks[id] = { id, u, content: String(i.content), project: pid[i.project_id], section: sid[i.section_id] || null, parent: ok.has(i.parent_id) ? tid(i.parent_id) : null, priority: 5 - (i.priority || 1), labels: (i.labels || []).map(String), o: i.child_order || 0, at: Date.parse(i.added_at) || agoraMs };
    if (i.description) t.desc = String(i.description); if (i.collapsed || i.is_collapsed) t.col = 1; if (i.day_order > 0) t.od = i.day_order;
    if (i.deadline?.date) t.deadline = String(i.deadline.date).slice(0, 10);
    if (i.due?.date) {
      let b = String(i.due.date), date = b.slice(0, 10), time = b.length > 10 ? b.slice(11, 16) : null;
      if (/Z$/.test(b)) { const d = new Date(b); date = diaDe(d.getTime()); time = pad(d.getHours()) + ':' + pad(d.getMinutes()); }
      t.due = { date }; if (time) t.due.time = time;
      if (i.due.is_recurring) { const x = lerQuando(i.due.string || '', h, true, ag); if (x.due?.rec) { t.due.rec = x.due.rec; if (x.due.rec.auto) t.due = comData(t.due, date); } else { t.due.txt = i.due.string || '?'; dúv.push({ id, content: t.content, txt: i.due.string || '?' }); } }
    }
    if (i.duration?.amount) { const d = i.duration.unit === 'day' ? 0 : i.duration.amount; if (d) t.dur = d; }
  }
  for (const r of vivo(j.reminders)) { const t = db.tasks[tid(r.item_id)]; if (!t) continue; if (r.type === 'relative' && Number.isFinite(r.minute_offset ?? r.mm_offset)) (t.rem ||= []).push({ id: String(r.id), min: r.minute_offset ?? r.mm_offset }); else if (r.type === 'absolute' && r.due?.date && !r.due.is_recurring && r.due.date.length > 10) { const d = new Date(r.due.date); if (d.getTime() > agoraMs) (t.rem ||= []).push({ id: String(r.id), at: diaDe(d.getTime()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) }); } }
  for (const l of vivo(j.labels)) { const id = tid(l.id); db.labels[id] = { id, u, name: String(l.name), color: cor(l.color), o: l.item_order || 0, fav: l.is_favorite ? 1 : 0 }; }
  const nomes = new Set(Object.values(db.labels).map(l => l.name)); let k = 900; for (const t of Object.values(db.tasks)) for (const n of t.labels) if (!nomes.has(n)) { nomes.add(n); const id = 'tdl' + k; db.labels[id] = { id, u, name: n, color: cor(), o: k++, fav: 0 }; }
  for (const f of vivo(j.filters)) { const id = tid(f.id); db.filters[id] = { id, u, name: String(f.name), q: String(f.query), color: cor(f.color), o: f.item_order || 0, fav: f.is_favorite ? 1 : 0 }; }
  const nota = (n, alvo) => { const id = tid(n.id), c = db.comments[id] = { id, u, text: String(n.content || ''), at: Date.parse(n.posted_at) || agoraMs, ...alvo }; const a = n.file_attachment; if (a?.file_url && /^https:\/\//.test(a.file_url)) c.file = { name: String(a.file_name || 'Anexo'), url: a.file_url, mime: a.file_type || '' }; };
  for (const n of vivo(j.notes)) if (db.tasks[tid(n.item_id)]) nota(n, { task: tid(n.item_id) });
  for (const n of vivo(j.project_notes)) if (pid[n.project_id]) nota(n, { project: pid[n.project_id] });
  return { db, duvidas: dúv, conta: { projetos: Object.keys(db.projects).length, secoes: Object.keys(db.sections).length, tarefas: Object.keys(db.tasks).length, etiquetas: Object.keys(db.labels).length, filtros: Object.keys(db.filters).length, comentarios: Object.keys(db.comments).length } };
}

raiz.N = { pad, hoje, agora, mais, dif, dds, maisMes, ultimoDia, segunda, inicioSemana, okData, okHora, min, hhmm, norm, lerQuando, lerCampo, rapida, comData, proxima, descreve, compilar, ErroFiltro, vazio, valido, mesclar, mesclarLog, limpar, COL, disparos, importarTodoist, CORES, NWD, NWDL, NMES, dm, diaDe };
if (typeof module !== 'undefined') module.exports = raiz.N;
})(typeof window !== 'undefined' ? window : globalThis);
