'use strict';
/* Lista · dados: login, cópia no aparelho (IndexedDB), Google Drive, lembretes e importação */
const SB_URL = 'https://xnqhbicvmjzqxzqnatqp.supabase.co', SB_KEY = 'sb_publishable_mVvI7bFqNltSEXdX_qjPGw_zyK8v6Q4';
const sb = window.supabase?.createClient(SB_URL, SB_KEY, { auth: { storageKey: 'lista-auth-v1' } });
const uid = () => crypto.randomUUID().replace(/-/g, '').slice(0, 20);
const mesDe = ms => N.diaDe(ms).slice(0, 7);

/* ---------- cópia no aparelho ---------- */
const kv = (() => {
  let p; const abrir = () => p ||= new Promise((ok, no) => { const r = indexedDB.open('lista', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const op = (modo, f) => abrir().then(d => new Promise((ok, no) => { const t = d.transaction('kv', modo), q = f(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }));
  return { get: k => op('readonly', s => s.get(k)), set: (k, v) => op('readwrite', s => s.put(v, k)), limpa: () => op('readwrite', s => s.clear()) };
})();

const D = {
  user: null, db: N.vazio(), logs: {}, meta: { md5: {}, ids: {}, sujo: false, logSujo: [], backup: '' }, ver: 0, estado: 'ok', msg: '', erroCod: '', ultima: 0,
  aoMudar: () => {}, aoEstado: () => {},
};
const cfg = () => ({ padraoLembrete: 0, metaDia: 80, metaSemana: 400, iniSemana: 1, push: 0, ...(D.db.prefs.config || {}) });
const setEstado = (e, msg = '', cod = '') => { D.estado = e; D.msg = msg; D.erroCod = cod; D.aoEstado(); };

let gravT = 0;
const chv = k => D.user.id + ':' + k;
async function gravarLocal() { clearTimeout(gravT); gravT = 0; if (!D.user) return; try { await kv.set(chv('db'), D.db); await kv.set(chv('logs'), D.logs); await kv.set(chv('meta'), D.meta); } catch (e) { console.warn('local', e); } }
const agendarLocal = () => { if (!gravT) gravT = setTimeout(gravarLocal, 200); };

/* grava registros: put('tasks', {...}) — sempre com carimbo novo */
let trilha = null; /* quando ligada, anota o valor anterior de cada registro (para o Desfazer) */
const carimbo = r => Math.max(Date.now(), (r?.u || 0) + 1);
function put(c, r) { trilha?.push([c, r.id, D.db[c][r.id]]); D.db[c][r.id] = { ...r, u: carimbo(D.db[c][r.id]) }; tocou(); return D.db[c][r.id]; }
function del(c, id) { if (D.db[c][id] && !D.db[c][id].x) { trilha?.push([c, id, D.db[c][id]]); D.db[c][id] = { id, u: carimbo(D.db[c][id]), x: 1 }; tocou(); } }
function putLog(r) { const m = mesDe(r.at); trilha?.push(['log', r]); (D.logs[m] ||= {})[r.id] = { ...r, u: carimbo(D.logs[m][r.id]) }; if (!D.meta.logSujo.includes(m)) D.meta.logSujo.push(m); tocou(); }
function delLog(r) { const m = mesDe(r.at); trilha?.push(['dlog', r]); D.logs[m][r.id] = { id: r.id, at: r.at, u: carimbo(D.logs[m][r.id]), x: 1 }; if (!D.meta.logSujo.includes(m)) D.meta.logSujo.push(m); tocou(); }
let pushT = 0;
function tocou() { D.ver++; D.meta.sujo = true; agendarLocal(); clearTimeout(pushT); pushT = setTimeout(sincronizar, 1800); if (D.estado !== 'erro' && D.estado !== 'offline') setEstado('salvando'); }
const vivos = c => Object.values(D.db[c]).filter(r => !r.x);
const pega = (c, id) => { const r = D.db[c][id]; return r && !r.x ? r : null; };

/* ---------- Google Drive (mesma conexão do Postal e do Pauta) ---------- */
const G = { token: null, exp: 0, email: '' }, DV = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files', PASTA = 'application/vnd.google-apps.folder';
class ErroRede extends Error {}
async function funcao(nome, corpo) {
  const { data: { session } } = await sb.auth.getSession(); if (!session) throw Object.assign(Error('Sua sessão terminou. Entre de novo.'), { code: 'sessao' });
  let r; try { r = await fetch(SB_URL + '/functions/v1/' + nome, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(corpo) }); } catch { throw new ErroRede('Sem conexão.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error((j.error || 'O servidor não respondeu.').replace(/no Pauta/g, 'no Lista')), { code: j.code }); return j;
}
async function gToken() { if (G.token && Date.now() < G.exp) return G.token; const j = await funcao('pauta-drive', { action: 'token' }); if (!j.access_token) throw Error('O Google Drive não respondeu.'); G.token = j.access_token; G.exp = Date.now() + Math.max(60, (j.expires_in || 3600) - 120) * 1e3; G.email = j.email || ''; return G.token; }
async function g(url, opt = {}, de = true) {
  const t = await gToken(); let r; try { r = await fetch(url, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + t } }); } catch { throw new ErroRede('Sem conexão com o Google Drive.'); }
  if (r.status === 401 && de) { G.token = null; return g(url, opt, false); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw Object.assign(Error('Google Drive: ' + (j.error?.message || 'erro ' + r.status)), { status: r.status }); } return r;
}
const gj = async (u, o) => (await g(u, o)).json();
const jh = { 'Content-Type': 'application/json' };
const lista = (q, campos = 'id,name,md5Checksum,createdTime,mimeType') => gj(DV + '?pageSize=1000&orderBy=createdTime&fields=files(' + campos + ')&q=' + encodeURIComponent(q)).then(j => j.files || []);
/* A pasta é achada por uma marca invisível, então pode ser movida ou renomeada no Drive à vontade. */
async function pasta(papel, nome, pai) {
  const k = 'p_' + papel; if (D.meta.ids[k]) return D.meta.ids[k];
  let f = (await lista(`mimeType='${PASTA}' and trashed=false and appProperties has { key='lista' and value='${papel}' }`, 'id'))[0]?.id;
  if (!f) f = (await gj(DV + '?fields=id', { method: 'POST', headers: jh, body: JSON.stringify({ name: nome, mimeType: PASTA, appProperties: { lista: papel }, ...(pai ? { parents: [pai] } : {}) }) })).id;
  if (!f) throw Error('O Google não devolveu a pasta ' + nome + '.'); return D.meta.ids[k] = f;
}
async function subir({ id, nome, pai, corpo, mime = 'application/json' }) {
  const m = id ? {} : { name: nome, parents: [pai] }, tam = corpo.size, campos = 'fields=id,name,md5Checksum,size,mimeType';
  if (tam > 4.5e6) { const i = await g(UP + (id ? '/' + id : '') + '?uploadType=resumable&' + campos, { method: id ? 'PATCH' : 'POST', headers: { ...jh, 'X-Upload-Content-Type': mime }, body: JSON.stringify(m) }), u = i.headers.get('Location'); if (!/^https:\/\/www\.googleapis\.com\//.test(u || '')) throw Error('O Google não abriu o envio.'); return gj(u, { method: 'PUT', headers: { 'Content-Type': mime }, body: corpo }); }
  const b = 'lista' + uid(), body = new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(m) + '\r\n--' + b + '\r\nContent-Type: ' + mime + '\r\n\r\n', corpo, '\r\n--' + b + '--']);
  return gj(UP + (id ? '/' + id : '') + '?uploadType=multipart&' + campos, { method: id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body });
}
const baixar = id => g(DV + '/' + id + '?alt=media');
const arquivoJson = o => new Blob([JSON.stringify(o)], { type: 'application/json' });
const LOGN = m => 'concluidas-' + m + '.json';
const logOk = x => !!x && x.app === 'lista-concluidas' && x.itens && typeof x.itens === 'object' && Object.entries(x.itens).every(([k, r]) => r && r.id === k && Number.isFinite(r.u) && Number.isFinite(r.at));

/* ---------- sincronização ---------- */
let rodando = null, denovo = false;
function sincronizar() {
  if (!D.user) return Promise.resolve(); if (rodando) { denovo = true; return rodando; } clearTimeout(pushT);
  rodando = rodar().catch(tratar).finally(() => { rodando = null; if (denovo) { denovo = false; clearTimeout(pushT); pushT = setTimeout(sincronizar, 800); } }); return rodando;
}
function tratar(e) { if (e instanceof ErroRede || !navigator.onLine) return setEstado('offline', D.meta.sujo ? 'Sem internet. Está salvo neste aparelho e vai para o Drive quando voltar.' : 'Sem internet.'); console.warn(e); setEstado('erro', e.message || 'Não consegui salvar no Drive.', e.code); }
/* tarefas ditadas ao Claude: chegam pela tabela lista_entrada, viram tarefas na Entrada e só saem de lá depois de salvas no Drive */
async function receber() {
  const { data, error } = await sb.from('lista_entrada').select('id,content,descricao,v,due,created_at').order('created_at'); if (error) throw error;
  let n = 0, o = Math.max(0, ...vivos('tasks').filter(t => t.project === 'inbox' && !t.parent).map(t => t.o || 0));
  for (const e of data || []) { if (D.db.tasks[e.id]) continue; D.db.tasks[e.id] = { id: e.id, content: e.content, project: 'inbox', section: null, parent: null, priority: 4, labels: [], o: ++o, at: Date.parse(e.created_at) || Date.now(), v: e.v, ...(e.descricao ? { desc: e.descricao } : {}), ...(N.okData(e.due) ? { due: { date: e.due } } : {}), u: Date.now() }; n++; }
  return { ids: (data || []).map(e => e.id), n };
}
async function rodar() {
  if (!navigator.onLine) throw new ErroRede();
  const dono = D.user.id, meu = () => D.user?.id === dono; if (D.meta.sujo) setEstado('salvando'); else if (!D.ultima) setEstado('lendo');
  let raiz = await pasta('raiz', 'Lista'), arqs = await lista(`'${raiz}' in parents and trashed=false`).catch(e => { if (e.status === 404) return []; throw e; });
  if (!arqs.length && (D.meta.md5.main || D.meta.ids.p_backups)) { /* a pasta guardada pode ter ido para a lixeira: procura de novo */ D.meta.ids = {}; D.meta.md5 = {}; raiz = await pasta('raiz', 'Lista'); arqs = await lista(`'${raiz}' in parents and trashed=false`); }
  if (!meu()) return; const de = n => arqs.find(a => a.name === n), main = de('lista.json'); let mudou = false;
  if (main && main.md5Checksum !== D.meta.md5.main) {
    const r = await (await baixar(main.id)).json().catch(e => { if (e instanceof SyntaxError) return null; throw e; }); if (!meu()) return;
    if (!N.valido(r)) throw Object.assign(Error('O arquivo lista.json no Drive está com um formato que não reconheço. Não mexi nele: restaure uma versão da pasta Backups.'), { code: 'formato' });
    const m = N.mesclar(D.db, r); D.db = m.db; mudou = m.mudou; D.meta.md5.main = main.md5Checksum; if (m.falta) D.meta.sujo = true; else if (!D.meta.logSujo.length && !m.falta) D.meta.sujo = false;
  }
  if (!main) D.meta.sujo = true;
  const ent = await receber().catch(e => { console.warn('entrada', e); return { ids: [], n: 0 }; }); if (!meu()) return;
  if (ent.n) { D.meta.sujo = true; mudou = true; }
  const hj = N.hoje(), meses = new Set([hj.slice(0, 7), N.maisMes(hj, -1, 1).slice(0, 7), ...Object.keys(D.logs)]);
  for (const m of meses) { const a = de(LOGN(m)); if (a && a.md5Checksum !== D.meta.md5[m]) { const r = await (await baixar(a.id)).json().catch(() => null); if (!meu()) return; if (!logOk(r)) throw Error('O arquivo ' + LOGN(m) + ' no Drive está com formato inválido. Não mexi nele.'); const x = N.mesclarLog(D.logs[m] || {}, r.itens); D.logs[m] = x.log; mudou ||= x.mudou; D.meta.md5[m] = a.md5Checksum; if (x.falta && !D.meta.logSujo.includes(m)) D.meta.logSujo.push(m); } }
  D.mesesNoDrive = arqs.map(a => /^concluidas-(\d{4}-\d{2})\.json$/.exec(a.name)?.[1]).filter(Boolean).sort().reverse();
  if (mudou) { D.ver++; D.aoMudar(); }
  for (const m of [...D.meta.logSujo]) { const antes = D.ver, a = de(LOGN(m)), s = await subir({ id: a?.id, nome: LOGN(m), pai: raiz, corpo: arquivoJson({ app: 'lista-concluidas', mes: m, itens: D.logs[m] || {} }) }); if (!meu()) return; D.meta.md5[m] = s.md5Checksum; if (antes === D.ver) D.meta.logSujo = D.meta.logSujo.filter(x => x !== m); }
  if (D.meta.sujo) {
    if (main && D.meta.backup !== hj) { try { await copiar(main.id, hj); } catch (e) { if (e instanceof ErroRede) throw e; console.warn('backup', e); } D.meta.backup = hj; }
    if (!meu()) return; N.limpar(D.db, Date.now() - 90 * 864e5); const antes = D.ver, s = await subir({ id: main?.id, nome: 'lista.json', pai: raiz, corpo: arquivoJson(D.db) }); if (!meu()) return; D.meta.md5.main = s.md5Checksum; if (antes === D.ver) D.meta.sujo = false;
  }
  if (ent.ids.length) { const { error } = await sb.from('lista_entrada').delete().in('id', ent.ids); if (error) console.warn('entrada', error); }
  D.ultima = D.meta.ultima = Date.now(); await gravarLocal(); setEstado(D.meta.sujo ? 'salvando' : 'ok'); if (D.meta.sujo) denovo = true;
  await lembretes().catch(e => { if (!(e instanceof ErroRede)) console.warn('lembretes', e); });
}
async function copiar(id, dia) { const p = await pasta('backups', 'Backups', D.meta.ids.p_raiz), L = await lista(`'${p}' in parents and trashed=false`, 'id,name'); const nome = 'lista-' + dia + '.json'; if (L.some(x => x.name === nome)) return; await gj(DV + '/' + id + '/copy?fields=id', { method: 'POST', headers: jh, body: JSON.stringify({ name: nome, parents: [p] }) }); const velhos = L.filter(x => /^lista-\d{4}-\d{2}-\d{2}\.json$/.test(x.name)).sort((a, b) => a.name < b.name ? 1 : -1).slice(29); for (const v of velhos) await g(DV + '/' + v.id, { method: 'DELETE' }); }
async function carregarMes(m) { if (D.logs[m] && D.meta.md5[m]) return; D.logs[m] ||= {}; await sincronizar(); }
async function enviarAnexo(f) { const raiz = await pasta('raiz', 'Lista'), p = await pasta('anexos', 'Anexos', raiz), s = await subir({ nome: f.name || 'anexo', pai: p, corpo: f, mime: f.type || 'application/octet-stream' }); return { id: s.id, name: f.name || 'anexo', mime: f.type || '', size: f.size }; }

async function enviarFoto(b, nome, papel = 'perfis', dir = 'Perfis') { const raiz = await pasta('raiz', 'Lista'), p = await pasta(papel, dir, raiz), s = await subir({ nome, pai: p, corpo: b, mime: 'image/jpeg' }); if (!s?.id) throw Error('o Google não confirmou o envio.'); return s.id; }

/* ---------- lembretes no celular ---------- */
let assinatura = null;
async function lembretes() {
  const c = cfg(), agora = Date.now(), quero = new Map(), validos = new Set();
  if (c.push) for (const t of vivos('tasks')) for (const x of N.disparos(t, c.padraoLembrete)) { validos.add(x.id); if (x.ms > agora && x.ms < agora + 90 * 864e5) quero.set(x.id, { id: x.id, fire_at: new Date(x.ms).toISOString(), title: textoPuro(t.content).slice(0, 200) || 'Tarefa', body: (t.due?.time ? (t.due.date === N.diaDe(x.ms) ? 'Hoje' : N.dm(t.due.date)) + ' às ' + t.due.time : 'Lembrete').slice(0, 200) }); }
  const h = JSON.stringify([...quero.values()]); if (h === assinatura) return;
  const tem = new Map(); for (let i = 0; ; i += 1000) { const { data, error } = await sb.from('lista_reminders').select('id,fire_at,title,body').is('sent_at', null).order('id').range(i, i + 999); if (error) throw error; data.forEach(r => tem.set(r.id, r)); if (data.length < 1000) break; }
  const novos = [...quero.values()].filter(r => { const t = tem.get(r.id); return !t || Date.parse(t.fire_at) !== Date.parse(r.fire_at) || t.title !== r.title || t.body !== r.body; }).map(r => ({ ...r, user_id: D.user.id, sent_at: null })), fora = [...tem.keys()].filter(id => !quero.has(id) && !(validos.has(id) && Date.parse(tem.get(id).fire_at) <= agora));
  for (let i = 0; i < novos.length; i += 300) { const { error } = await sb.from('lista_reminders').upsert(novos.slice(i, i + 300)); if (error) throw error; }
  for (let i = 0; i < fora.length; i += 80) { const { error } = await sb.from('lista_reminders').delete().in('id', fora.slice(i, i + 80)); if (error) throw error; }
  assinatura = h;
}
const podePush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
async function assinar() {
  if (!podePush()) throw Error(/iPhone|iPad/.test(navigator.userAgent) ? 'No iPhone, instale o app na tela inicial primeiro e ative por lá.' : 'Este navegador não aceita notificações.');
  if (await Notification.requestPermission() !== 'granted') throw Error('As notificações estão bloqueadas para o Lista. Libere nas configurações do navegador.');
  const reg = await navigator.serviceWorker.ready, { key } = await funcao('lista-push', { action: 'key' }), b = atob(key.replace(/-/g, '+').replace(/_/g, '/')), chave = Uint8Array.from(b, c => c.charCodeAt(0));
  let s = await reg.pushManager.getSubscription(); if (s && s.options.applicationServerKey && String(new Uint8Array(s.options.applicationServerKey)) !== String(chave)) { await s.unsubscribe(); s = null; }
  s ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave }); await funcao('lista-push', { action: 'subscribe', subscription: s.toJSON() });
  put('prefs', { ...cfg(), id: 'config', push: 1 }); return true;
}
async function desassinar() { const reg = await navigator.serviceWorker?.ready, s = await reg?.pushManager.getSubscription(); if (s) { await funcao('lista-push', { action: 'unsubscribe', endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe(); } }
const assinado = async () => { if (!podePush() || Notification.permission !== 'granted') return false; const r = await navigator.serviceWorker.getRegistration(); return !!(await r?.pushManager.getSubscription()); };

/* ---------- importar do Todoist: só acrescenta, nunca sobrescreve ---------- */
async function lerTodoist() { return N.importarTodoist(await funcao('lista-todoist', { action: 'export' })); }
function juntarImportacao(im) {
  let n = 0; const nomes = new Map(vivos('labels').map(l => [l.name, 1]));
  for (const c of N.COL) for (const r of Object.values(im.db[c])) { if (D.db[c][r.id] || (c === 'labels' && nomes.has(r.name))) continue; if (c === 'tasks' && r.parent && D.db.tasks[r.parent]?.x) r.parent = null; D.db[c][r.id] = r; n++; }
  if (n) { tocou(); D.aoMudar(); } return n;
}
const textoPuro = s => String(s || '').replace(/^\*\s+/, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/(\*\*|__|`|~~)/g, '');

/* ---------- entrar e sair ---------- */
async function abrirUsuario(u) {
  D.user = { id: u.id, email: u.email || '' }; D.ultima = 0; assinatura = null; try { localStorage.setItem('lista-user', JSON.stringify(D.user)); } catch {}
  const [db, logs, meta] = await Promise.all(['db', 'logs', 'meta'].map(k => kv.get(chv(k)).catch(() => null)));
  if (db && N.valido(db)) { D.db = db; D.logs = logs || {}; D.meta = { md5: {}, ids: {}, sujo: false, logSujo: [], backup: '', ...(meta || {}) }; } else { D.db = N.vazio(); D.logs = {}; D.meta = { md5: {}, ids: {}, sujo: false, logSujo: [], backup: '' }; }
  D.temLocal = !!db;
}
async function sair() {
  if (D.meta.sujo || D.meta.logSujo.length) { await sincronizar(); if ((D.meta.sujo || D.meta.logSujo.length) && !confirm('Ainda há alterações que não chegaram ao Drive. Se você sair agora, elas se perdem. Sair mesmo assim?')) return false; }
  await desassinar().catch(() => {}); await sb.auth.signOut().catch(() => {}); clearTimeout(gravT); gravT = 0; clearTimeout(pushT); D.user = null; D.db = N.vazio(); D.logs = {}; G.token = null; try { localStorage.removeItem('lista-user'); } catch {} await kv.limpa().catch(() => {}); return true;
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (D.user) { gravarLocal(); if (D.meta.sujo) sincronizar(); } } else if (D.user && Date.now() - D.ultima > 8000) sincronizar(); });
addEventListener('online', () => { if (!sb) return gravarLocal().then(() => location.reload()); if (D.user) sincronizar(); }); addEventListener('offline', () => D.user && setEstado('offline', 'Sem internet. O que você fizer fica salvo neste aparelho.'));
setInterval(() => { if (D.user && !document.hidden && navigator.onLine && Date.now() - D.ultima > 55000) sincronizar(); }, 60000);
