'use strict';
/* Lista · cenas: o céu no topo de Hoje (segue o relógio) e a água atrás das tarefas. Tudo em cor chapada, sem degradê. */
const Cena = (() => {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)'); let ligado = true; const anima = () => ligado && !calmo.matches;
  /* superfície de água: uma fileira de molas; empurrar uma coluna espalha para as vizinhas */
  class Onda {
    constructor() { this.y = new Float32Array(2); this.v = new Float32Array(2); }
    larg(w) { const n = Math.max(8, Math.ceil(w / 9) + 1); if (n !== this.y.length) { this.y = new Float32Array(n); this.v = new Float32Array(n); } this.p = w / (n - 1); }
    empurra(x, f, r = 5) { const c = Math.round(x / this.p); for (let k = -r; k <= r; k++) { const j = c + k; if (j >= 0 && j < this.v.length) this.v[j] += f * (.5 + .5 * Math.cos(Math.PI * k / (r + 1))); } }
    passo() { const { y, v } = this, n = y.length; for (let i = 0; i < n; i++) { const e = i ? y[i - 1] : y[i], d = i < n - 1 ? y[i + 1] : y[i]; v[i] += (e + d - 2 * y[i]) * .19 - y[i] * .011; v[i] *= .978; } let m = 0; for (let i = 0; i < n; i++) { y[i] = Math.max(-46, Math.min(46, y[i] + v[i])); m = Math.max(m, Math.abs(y[i])); } return m; }
    traca(g, base, h, t, amp, vel, fase, peso) { const { y, p } = this, n = y.length, f = i => base + Math.sin(i * p * .011 + t * vel + fase) * amp + Math.sin(i * p * .023 - t * vel * .7 + fase * 2) * amp * .45 + y[i] * peso; g.beginPath(); g.moveTo(0, h + 2); g.lineTo(0, f(0)); for (let i = 1; i < n; i++) { const a = f(i - 1), b = f(i); g.quadraticCurveTo((i - 1) * p, a, (i - .5) * p, (a + b) / 2); } g.lineTo((n - 1) * p, f(n - 1)); g.lineTo((n - 1) * p + 2, h + 2); g.closePath(); g.fill(); }
  }
  const ajusta = c => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, r.width, r.height]; };

  /* ---------- céu ---------- */
  const CORES = {
    aurora: { ceu: '#3a3f6b', faixa: '#8a6f93', nuvem: '#5a5a86', longe: '#2a3158', mar: ['#33436f', '#28365f'], terra: '#222a4a', muro: '#c9c3d6', texto: '#fff' },
    manha: { ceu: '#b9dff0', faixa: '#d6ecf1', nuvem: '#ffffff', longe: '#9cc7b0', mar: ['#7cc0d6', '#58a5c4'], terra: '#7fae6b', muro: '#fffaf1', texto: '#1e3441' },
    tarde: { ceu: '#9fd2ea', faixa: '#fbe3b0', nuvem: '#fffaf1', longe: '#8fbf9a', mar: ['#5fb0c9', '#3f93b3'], terra: '#7aa65c', muro: '#fffaf1', texto: '#1e3441' },
    poente: { ceu: '#f6b27a', faixa: '#f28c4a', nuvem: '#fbd3a8', longe: '#b5654f', mar: ['#c9694f', '#9c4a55'], terra: '#6b3a48', muro: '#fbe3cf', texto: '#3a1c22' },
    noite: { ceu: '#1b2447', faixa: '#25305a', nuvem: '#2d3966', longe: '#141b38', mar: ['#1f2c55', '#182244'], terra: '#121932', muro: '#cfd3e3', texto: '#fff' },
  };
  const hora = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const fase = h => h < 3 ? 'noite' : h < 5.2 ? 'aurora' : h < 12 ? 'manha' : h < 16.6 ? 'tarde' : h < 18 ? 'poente' : 'noite', periodo = h => h >= 3 && h < 12 ? ['Manhã', 'Bom dia'] : h >= 12 && h < 18 ? ['Tarde', 'Boa tarde'] : ['Noite', 'Boa noite'];
  const C = { on: false, raf: 0, mx: .5, my: .4, ax: .5, ay: .4, dentro: 0, barco: .3, mar: new Onda(), cad: [], aves: [], estr: Array.from({ length: 70 }, (_, i) => [((i * 73.13) % 100) / 100, ((i * 37.71) % 62) / 100, .7 + (i % 5) * .28, i]), t0: 0 };
  const farolXY = (w, h) => { const e = Math.min(1, h / 250) * (w < 560 ? .82 : 1); return { x: w * (w < 560 ? .84 : .82), y: h * .7, e }; };
  /* texto do cabeçalho; o app usa ao desenhar Hoje, e aqui ele se atualiza com o relógio */
  function saud() { const d = new Date(), [p, s] = periodo(hora()), dia = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return `<small>${p} · ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</small><h1>${s}</h1><span>${dia.charAt(0).toUpperCase() + dia.slice(1)}</span>`; }
  function saudar() { const e = document.getElementById('saud'), f = document.querySelector('.ceuf'); if (!e) return; const t = saud(); if (e.innerHTML !== t) e.innerHTML = t; const c = CORES[fase(hora())]; f.style.setProperty('--tx', c.texto); f.style.setProperty('--faixa', c.ceu); }
  function nuvem(g, x, y, s) { g.beginPath(); g.arc(x, y, 15 * s, 0, 7); g.arc(x + 19 * s, y - 9 * s, 19 * s, 0, 7); g.arc(x + 42 * s, y - 1 * s, 14 * s, 0, 7); g.rect(x - 2 * s, y - 1 * s, 46 * s, 14.500 * s); g.fill(); }
  function pintaCeu(t) {
    const cv = document.getElementById('ceu'); if (!cv) return; const [g, w, h] = ajusta(cv); if (!w) return; const H = hora(), f = fase(H), c = CORES[f], escuro = f === 'noite' || f === 'aurora', px = (C.ax - .5), py = (C.ay - .5), hz = h * .7;
    g.fillStyle = c.ceu; g.fillRect(0, 0, w, h); g.fillStyle = c.faixa; g.fillRect(0, hz - h * .15, w, h * .2);
    if (escuro) for (const [x, y, r, i] of C.estr) { const X = x * w - px * 10 * r, Y = y * h - py * 6 * r, d = C.dentro ? Math.hypot(X - C.mx * w, Y - C.my * h) : 999, b = d < 90 ? 1 + (90 - d) / 45 : 1; g.globalAlpha = Math.min(1, (.45 + .35 * Math.sin(t * 1.4 + i)) * b); g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(X, Y, r * b, 0, 7); g.fill(); } g.globalAlpha = 1;
    /* sol das 5h às 18h; lua das 18h às 5h */
    const sol = H >= 5 && H < 18, u = sol ? (H - 5) / 13 : ((H + 24 - 18) % 24) / 11, ini = w < 560 ? .72 : .44, sx = w * (ini + (.96 - ini) * u) - px * 16, sy = hz + 8 - Math.sin(Math.PI * u) * h * .5 - py * 10, r = Math.min(34, h * .125);
    if (sol) { const v = C.dentro && Math.hypot(sx - C.mx * w, sy - C.my * h) < r * 2.4 ? 1.16 : 1; g.fillStyle = f === 'poente' ? '#f9c48f' : '#fbe8ae'; g.beginPath(); g.arc(sx, sy, r * 1.45 * v + Math.sin(t * 1.6) * 1.5, 0, 7); g.fill(); g.fillStyle = f === 'poente' ? '#e5532f' : '#f7c948'; g.beginPath(); g.arc(sx, sy, r * v, 0, 7); g.fill(); }
    else { g.fillStyle = '#f5edd3'; g.beginPath(); g.arc(sx, sy, r * .86, 0, 7); g.fill(); g.fillStyle = '#e2d7b4'; for (const [a, b, q] of [[-.3, -.2, .17], [.25, .15, .22], [-.1, .42, .12]]) { g.beginPath(); g.arc(sx + a * r, sy + b * r, q * r, 0, 7); g.fill(); } }
    g.fillStyle = c.nuvem; for (const [x, y, s, v] of [[.3, .3, 1.05, 5], [.46, .11, .7, 3.500], [.7, .27, .9, 6.500], [.93, .13, .6, 4]]) { const L = w + 140; nuvem(g, ((x * w + t * v) % L + L) % L - 80 - px * 30 * s, y * h - py * 12 * s, s * Math.min(1, h / 230)); }
    /* pássaros de dia: fogem do ponteiro */
    if (!escuro) { if (!C.aves.length) C.aves = [0, 1, 2, 3, 4].map(i => ({ x: .2 + i * .045, y: .5 + (i % 2) * .05, f: i, vx: 0, vy: 0 })); g.strokeStyle = c.texto; g.lineWidth = 2; g.lineCap = 'round'; for (const a of C.aves) { const X = a.x * w, Y = a.y * h, dx = X - C.mx * w, dy = Y - C.my * h, d = Math.hypot(dx, dy) || 1; if (C.dentro && d < 80) { a.vx += dx / d * .00022 * (80 - d) / 10; a.vy += dy / d * .0005 * (80 - d) / 10; } a.vx *= .96; a.vy *= .95; a.x += .0003 + a.vx; a.y += a.vy + (.5 + (a.f % 2) * .05 - a.y) * .008; if (a.x > 1.06) a.x = -.06; if (a.x < -.08) a.x = 1.05; const b = Math.sin(t * 7 + a.f) * 3.500; g.beginPath(); g.moveTo(X - 7, Y - b); g.quadraticCurveTo(X - 3, Y - 3, X, Y); g.quadraticCurveTo(X + 3, Y - 3, X + 7, Y - b); g.stroke(); } }
    g.lineCap = 'round'; C.cad = C.cad.filter(k => k.v < 1); for (const k of C.cad) { k.v += .022; g.globalAlpha = 1 - k.v; g.strokeStyle = '#fff6dc'; g.lineWidth = 2.500; const X = k.x + k.v * 190, Y = k.y + k.v * 80; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - 46, Y - 19); g.stroke(); } g.globalAlpha = 1;
    g.fillStyle = c.longe; g.beginPath(); g.moveTo(0, hz + 6); g.quadraticCurveTo(w * .1, hz - h * .11, w * .24, hz - 2); g.quadraticCurveTo(w * .33, hz - h * .05, w * .42, hz + 6); g.fill();
    /* farol: de noite o facho segue o ponteiro */
    const F = farolXY(w, h), e = F.e, X = F.x - px * 8, topo = F.y - 118 * e; if (escuro) { const a = C.dentro ? Math.atan2(C.ay * h - topo, C.ax * w - X) : Math.PI + Math.sin(t * .5) * .5, R = w * 1.1; g.fillStyle = '#ffe9a3'; g.globalAlpha = .2; g.beginPath(); g.moveTo(X, topo); g.lineTo(X + Math.cos(a - .1) * R, topo + Math.sin(a - .1) * R); g.lineTo(X + Math.cos(a + .1) * R, topo + Math.sin(a + .1) * R); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = c.terra; g.beginPath(); g.moveTo(X - 150 * e, hz + 14); g.quadraticCurveTo(X - 70 * e, hz - 26 * e, X, hz - 25 * e); g.quadraticCurveTo(X + 110 * e, hz - 24 * e, X + 190 * e, hz + 14); g.fill();
    g.fillStyle = escuro ? '#3a4470' : '#8f7765'; g.fillRect(X - 62 * e, F.y - 40 * e, 128 * e, 20 * e); g.fillStyle = c.muro; g.fillRect(X - 50 * e, F.y - 56 * e, 104 * e, 17 * e); g.fillStyle = escuro ? '#6d4a55' : '#c8694a'; g.beginPath(); g.moveTo(X - 56 * e, F.y - 55 * e); g.lineTo(X - 46 * e, F.y - 63 * e); g.lineTo(X + 50 * e, F.y - 63 * e); g.lineTo(X + 60 * e, F.y - 55 * e); g.fill();
    const torre = (y0, y1, cor) => { const l = y => (8 + (118 * e - (F.y - y)) / (118 * e) * 5) * e; g.fillStyle = cor; g.beginPath(); g.moveTo(X - l(y0), y0); g.lineTo(X + l(y0), y0); g.lineTo(X + l(y1), y1); g.lineTo(X - l(y1), y1); g.fill(); }; torre(F.y - 108 * e, F.y - 56 * e, c.muro); torre(F.y - 94 * e, F.y - 76 * e, '#22252f');
    g.fillStyle = '#22252f'; g.fillRect(X - 12 * e, F.y - 111 * e, 24 * e, 4 * e); g.fillStyle = escuro ? '#ffd76a' : '#e9eef0'; g.fillRect(X - 6 * e, F.y - 123 * e, 12 * e, 12 * e); g.fillStyle = '#22252f'; g.beginPath(); g.arc(X, F.y - 123 * e, 8 * e, Math.PI, 0); g.fill();
    for (const a of (C.janelas ||= [-34, -18, 24, 40])) { g.fillStyle = escuro ? '#ffd76a' : '#7a8f99'; g.fillRect(X + a * e, F.y - 52 * e, 6 * e, 8 * e); }
    /* mar e saveiro, que navega até o ponteiro */
    C.mar.larg(w); C.mar.passo(); g.fillStyle = c.mar[0]; C.mar.traca(g, hz + 6, h, t, 3, .8, 0, .45);
    const bx = C.barco * w, by = hz + h * .075 + Math.sin(t * 1.3) * 2.500, q = Math.min(1, h / 240), dir = C.dir || 1; g.save(); g.translate(bx, by); g.rotate(Math.sin(t * 1.1) * .045); g.scale(dir * q, q); g.fillStyle = escuro ? '#d8d3c4' : '#fffaf1'; g.beginPath(); g.moveTo(3, -44); g.quadraticCurveTo(31, -22, 25, -7); g.lineTo(3, -7); g.fill(); g.fillStyle = '#d63b3b'; g.beginPath(); g.moveTo(-3, -36); g.lineTo(-3, -7); g.lineTo(-20, -7); g.fill(); g.fillStyle = escuro ? '#4a3440' : '#7a4632'; g.fillRect(-1.500, -48, 3, 44); g.beginPath(); g.moveTo(-28, -4); g.lineTo(32, -4); g.lineTo(22, 9); g.lineTo(-19, 9); g.fill(); g.restore();
    g.fillStyle = c.mar[1]; C.mar.traca(g, hz + h * .13, h, t, 4, 1.05, 2, .8);
  }
  function giraCeu(ms) { C.raf = 0; if (!C.on || pausado || document.hidden) return; C.ax += (C.mx - C.ax) * .06; C.ay += (C.my - C.ay) * .06; const alvo = C.dentro ? Math.min(.95, Math.max(.05, C.mx)) : .3 + Math.sin(ms / 9000) * .1, dv = (alvo - C.barco) * .006; if (Math.abs(dv) > .0004) C.dir = dv > 0 ? 1 : -1; C.barco += dv; pintaCeu(ms / 1000); if (anima()) C.raf = requestAnimationFrame(giraCeu); }
  let pausado = false;
  function ceu(on) { C.on = on; if (on) { saudar(); if (!C.raf && !pausado) C.raf = requestAnimationFrame(giraCeu); } else C.dentro = 0; }
  /* a tela de perfis cobre tudo: enquanto ela está aberta, nada anima atrás */
  function pausa(p) { pausado = p; if (!p) { if (C.on) ceu(true); aguaVai(); } }

  /* ---------- água atrás das tarefas ---------- */
  const A = { on: false, raf: 0, ult: 0, o: new Onda(), niv: .16, alvo: .16, cor: '#7fc3dd', gotas: [], lx: null, ly: 0, lt: 0, mexe: 0 };
  function pintaAgua(t) {
    const cv = document.getElementById('agua'); if (!cv) return 0; const [g, w, h] = ajusta(cv); g.clearRect(0, 0, w, h); if (!w || !h) return 0; A.o.larg(w); const m = anima() ? A.o.passo() : 0; A.niv += (A.alvo - A.niv) * (anima() ? .035 : 1); A.w = w; A.h = h; const topo = A.topo = h * (1 - A.niv); g.fillStyle = A.cor;
    g.globalAlpha = .26; A.o.traca(g, topo - 9, h, t, 7, .55, 0, .7); g.globalAlpha = .26; A.o.traca(g, topo + 7, h, t, 6, .8, 2.400, 1); g.globalAlpha = .24; A.o.traca(g, topo + 28, h, t, 5, .65, 4.600, .6);
    g.globalAlpha = .75; A.gotas = A.gotas.filter(p => { p.vy += .32; p.x += p.vx; p.y += p.vy; if (p.vy > 0 && p.y > topo) { A.o.empurra(p.x, p.r * .35, 2); return false; } g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); return p.y < h; }); g.globalAlpha = 1; return m;
  }
  function giraAgua(ms) { A.raf = 0; if (!A.on || pausado || document.hidden) return; /* parada, desenha a ~30 quadros por segundo para poupar bateria */ if (ms - A.mexe < 2500 || A.gotas.length || ms - A.ult > 30) { A.ult = ms; pintaAgua(ms / 1000); } if (anima()) A.raf = requestAnimationFrame(giraAgua); }
  const aguaVai = () => { if (A.on && !A.raf && !pausado) A.raf = requestAnimationFrame(giraAgua); };
  function agua(niv, on = true) { ligado = on; A.on = true; A.alvo = Math.max(.1, Math.min(.62, niv)); aguaVai(); }
  function mexer(x, y, tipo) { if (!anima() || !A.w) return; const n = performance.now(), dx = A.lx === null ? 0 : x - A.lx, dy = A.lx === null ? 0 : y - A.ly, dt = Math.max(8, n - A.lt); A.lx = x; A.ly = y; A.lt = n; if (dt > 180) return; const v = Math.min(3.2, Math.hypot(dx, dy) / dt), perto = y > A.topo - 30 ? 1 : .5; A.o.empurra(x, (dy < -Math.abs(dx) ? -1 : 1) * v * 3 * perto * (tipo === 'touch' ? 1.4 : 1), 4); A.mexe = n; aguaVai(); }
  function pingo(x = (A.w || 300) / 2, forca = 9) { if (!anima() || !A.w) return; A.mexe = performance.now(); A.o.empurra(x, forca, 6); for (let k = 0; k < 9; k++) A.gotas.push({ x: x + (k - 4) * 5, y: A.topo, vx: (k - 4) * .55, vy: -4 - ((k * 37) % 9) * .55, r: 2 + (k * 13 % 5) * .7 }); aguaVai(); }

  document.addEventListener('DOMContentLoaded', () => {
    const meio = document.getElementById('meio');
    const pos = e => { const cv = document.getElementById('ceu'); if (!cv) return false; const r = cv.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height; C.dentro = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1 ? 1 : 0; if (!C.dentro) return false; if (ny > .55) C.mar.empurra(nx * r.width, Math.min(2.500, Math.abs(nx - C.mx) * 60), 3); C.mx = nx; C.my = ny; return r; };
    meio.addEventListener('pointermove', pos); meio.addEventListener('pointerleave', () => C.dentro = 0);
    meio.addEventListener('pointerdown', e => { if (!e.target.closest('.ceuf') || e.target.closest('button')) return; const r = pos(e); if (!r || !anima()) return; const x = e.clientX - r.left, y = e.clientY - r.top; if (y > r.height * .7) C.mar.empurra(x, 9, 5); else if (['noite', 'aurora'].includes(fase(hora()))) C.cad.push({ x, y, v: 0 }); else C.aves.forEach(a => { a.vx += (a.f - 2) * .004; a.vy -= .012; }); });
    const rel = f => e => { const r = document.getElementById('agua').getBoundingClientRect(); f(e, r); };
    meio.addEventListener('pointermove', rel((e, r) => { if (e.pointerType !== 'touch') mexer(e.clientX - r.left, e.clientY - r.top); })); meio.addEventListener('pointerleave', () => A.lx = null);
    meio.addEventListener('touchmove', rel((e, r) => { const t = e.touches[0]; if (t) mexer(t.clientX - r.left, t.clientY - r.top, 'touch'); }), { passive: true }); meio.addEventListener('touchend', () => A.lx = null, { passive: true });
    meio.addEventListener('pointerdown', rel((e, r) => { if (e.clientY - r.top > (A.topo || 1e9)) pingo(e.clientX - r.left, 5); }));
    addEventListener('resize', () => { if (C.on && !C.raf) C.raf = requestAnimationFrame(giraCeu); aguaVai(); });
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (C.on) ceu(true); aguaVai(); } });
  setInterval(() => { if (C.on && !pausado && !document.hidden) { saudar(); if (!C.raf) C.raf = requestAnimationFrame(giraCeu); } }, 15000);
  return { ceu, saud, pausa, agua, pingo, _: { A, C } };
})();
