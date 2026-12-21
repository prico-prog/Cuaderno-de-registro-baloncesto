import * as F from './firebase.js';
import { firebaseConfig, ADMINS, USE_EMULATORS } from './firebase-config.js';
{
const CONT = window.CUADERNOS;
const PARTIDO_GEN = { periodos: 2, per: ['1ª', '2ª'], cols: ['Puntos'], marcador: 'Marcador', jug: 'Juega en la parte', formato: 'Adapta el formato a lo que acordéis con el otro equipo.', nota: 'Acordar con el otro entrenador el formato, quién arbitra y si se lleva el marcador. Conviene que todos jueguen un tiempo similar y que prime el juego sobre el resultado.' };
const ALL = {}, SPORTS = {};
for (const d of window.DEPORTES) {
  SPORTS[d.id] = { nombre: d.nombre, icono: d.icono, color: d.color, img: d.img, fondo: d.fondo, cats: d.cats.map(c => c.id) };
  const base = CONT[d.partido];
  for (const c of d.cats) {
    const src = c.contenido && CONT[c.contenido];
    ALL[c.id] = Object.assign({ intro: '', progresion: '', leyendaEj: '', sesion: CONT.baloncesto.sesion, sesionNota: CONT.baloncesto.sesionNota, claves: [], mesos: [] }, src || {},
      { deporte: d.id, nombre: d.nombre, sub: c.nombre, color: d.color, icono: d.icono, img: d.img, fondo: d.fondo, partido: (src || base || {}).partido || d.partidoCfg || PARTIDO_GEN, sinPlan: !src });
  }
}
let SPORT = 'baloncesto';
let C = ALL[SPORT];
const KEY = 'cuaderno.v1.baloncesto';
let LIB = {}, leidos = {}, abierto = false, dirty = new Set();
const icoHTML = (img, icono) => img ? `<img src="${img}" alt="">` : `<svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[icono] || ICONS.basket}</svg>`;
function setLook(color, titulo, sub, icono, img, fondo) {
  const h = document.querySelector('header');
  document.documentElement.style.setProperty('--acc', color);
  h.style.background = fondo ? `linear-gradient(90deg, ${color}ee 0%, ${color}99 45%, ${color}00 85%) center/cover, url("${fondo}") center 30%/cover` : color;
  h.classList.toggle('foto', !!fondo);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', color);
  document.getElementById('sport').textContent = titulo;
  document.getElementById('sub').textContent = sub;
  document.getElementById('ico').innerHTML = icoHTML(img, icono);
}
function setSport(k) {
  SPORT = ALL[k] ? k : 'baloncesto'; C = ALL[SPORT];
  { const nl = document.querySelector('#nav [data-v=partidos]'); if (nl) nl.lastChild.textContent = C.partido.nav || 'Partidos'; }
  setLook(C.color, C.nombre, C.sub ? 'Cuaderno del entrenador · ' + C.sub : 'Cuaderno del entrenador', C.icono, C.img, C.fondo);
}
const ICONS = {
  basket: '<circle cx="24" cy="24" r="21" fill="#fff" stroke="#1d1712" stroke-width="2"/><path d="M3 24h42M24 3v42M9 9c8 6 8 24 0 30M39 9c-8 6-8 24 0 30" fill="none" stroke="#1d1712" stroke-width="2"/>',
  futbol: '<circle cx="24" cy="24" r="21" fill="#fff" stroke="#1d1712" stroke-width="2"/><path d="M24 15l8 6-3 10h-10l-3-10z" fill="#1d1712"/><path d="M24 15V4M32 21l10-4M29 31l6 9M19 31l-6 9M16 21L6 17" stroke="#1d1712" stroke-width="2"/>',
  home: '<path d="M8 24L24 10l16 14v16H30V30h-12v10H8z" fill="#fff"/>',
  pre: '<circle cx="24" cy="24" r="21" fill="#fff" stroke="#1d1712" stroke-width="2"/><path d="M24 9l4.4 9 9.9 1.4-7.2 7 1.7 9.8L24 31.6l-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z" fill="#1d1712"/>',
  voley: '<circle cx="24" cy="24" r="21" fill="#fff" stroke="#1d1712" stroke-width="2"/><path d="M24 3c-4 10-2 18 6 23M45 24c-10-3-18 0-21 0M10 39c6-9 14-13 14-13M24 26c-2 9 2 15 8 17M24 26c-9-2-17 1-21 6" fill="none" stroke="#1d1712" stroke-width="2"/>'
};
const PARTS = ['Calentamiento', 'Parte principal', 'Juego', 'Vuelta a la calma'];
const RATES = [['objetivo', 'Objetivo conseguido'], ['implicacion', 'Implicación del grupo'], ['intensidad', 'Intensidad']];
const ADM = ADMINS.map(e => e.trim().toLowerCase());

// ---------- Firebase ----------
const fbApp = F.initializeApp(firebaseConfig);
const auth = F.getAuth(fbApp);
let db;
try { db = F.initializeFirestore(fbApp, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
catch (e) { db = F.initializeFirestore(fbApp, {}); }
if (USE_EMULATORS) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }

const blank = () => ({ equipo: [], sesiones: [], partidos: [], lesiones: [], mesos: (C.mesos.length ? C.mesos : [0]).map(() => ({ fechas: '', notas: '', hechos: {} })) });
let S = blank(), ME = null, isAdmin = false, perfil = {}, viewing = null, mine = null, avisos = [], authView = 'login';
let saveT = null;
const flush = () => {
  clearTimeout(saveT); saveT = null;
  if (viewing || !ME) return Promise.resolve();
  if (!dirty.size) return Promise.resolve();
  const upd = { actualizado: F.serverTimestamp(), ultimo: SPORT };
  dirty.forEach(k => { if (LIB[k]) upd['libros.' + k] = LIB[k]; }); dirty.clear();
  return F.updateDoc(F.doc(db, 'cuadernos', ME.uid), upd)
    .catch(e => { console.error(e); toast('No se pudo guardar: revisa la conexión'); });
};
const save = () => { if (viewing || !ME || !abierto) return; LIB[SPORT] = S; dirty.add(SPORT); clearTimeout(saveT); saveT = setTimeout(flush, 1200); };
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && dirty.size) flush(); });

const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fdate = s => s ? s.split('-').reverse().join('/') : 'sin fecha';
const toast = m => { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 1800); };
const allEj = C.mesos.flatMap((m, i) => m.ej.map(e => ({ code: e[0], name: e[1], m: i })));

// campos genéricos: data-f="campo" escribe en el objeto actual (cur)
let cur = null;
const inp = (f, lab, type = 'text', extra = '') => `<div><label for="f-${f}">${lab}</label><input id="f-${f}" data-f="${f}" type="${type}" value="${esc(cur[f])}" ${extra}></div>`;
const area = (f, lab) => `<div><label for="f-${f}">${lab}</label><textarea id="f-${f}" data-f="${f}">${esc(cur[f])}</textarea></div>`;
const seg = (f, n, start = 1, labels) => `<div class="seg" role="group">${Array.from({ length: n }, (_, i) => { const v = i + start; return `<button type="button" data-seg="${f}" data-v="${v}" class="${cur[f] == v ? 'on' : ''}" aria-pressed="${cur[f] == v}" ${labels ? `title="${labels[i]}"` : ''}>${v}</button>`; }).join('')}</div>`;

app.addEventListener('input', e => {
  const el = e.target, f = el.dataset.f;
  if (f && cur) { cur[f] = el.type === 'checkbox' ? el.checked : el.value; save(); }
  if (el.dataset.mf) { const [i, k] = el.dataset.mf.split('.'); S.mesos[i][k] = el.value; save(); }
  if (el.dataset.hecho) { const [i, c] = el.dataset.hecho.split('|'); S.mesos[i].hechos[c] = el.checked; save(); }
  if (el.dataset.pf) { const [pid, k] = el.dataset.pf.split('.'); (cur.jug[pid] = cur.jug[pid] || {})[k] = el.value; save(); }
  if (el.dataset.per) { const [pid, p] = el.dataset.per.split('.'); const j = (cur.jug[pid] = cur.jug[pid] || {}); j.per = j.per || {}; j.per[p] = el.checked; save(); }
  if (el.dataset.sc) { const [side, p] = el.dataset.sc.split('.'); cur[side][p] = el.value; save(); updTotals(); }
  if (el.dataset.eq) { const [id, k] = el.dataset.eq.split('.'); const p = S.equipo.find(x => x.id === id); if (p) { p[k] = el.value; save(); } }
});
app.addEventListener('click', e => {
  const b = e.target.closest('button,[data-go]');
  if (!b) return;
  if (b.dataset.seg && cur) {
    const f = b.dataset.seg, v = +b.dataset.v; cur[f] = cur[f] === v ? null : v; save();
    b.parentNode.querySelectorAll('button').forEach(x => { const on = cur[f] == x.dataset.v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    if (b.dataset.after) render();
  }
  const act = b.dataset.act;
  if (act && ACTS[act]) ACTS[act](b);
});

// ---------- pizarra (dibujos de la parte principal) ----------
const CAMPO_DEF = { baloncesto: 'baloncesto', futbol: 'futsal', voleibol: 'voleibol', predeporte: 'liso', natacion: 'piscina' };
const DIB = {};
const dibRef = id => F.doc(db, 'cuadernos', viewing ? viewing.uid : ME.uid, 'dibujos', id);
function dibsHTML(s) {
  const l = s.dib || [];
  return `<label>Dibujos de las actividades</label><div class="dibs">${l.map((d, j) => `<button type="button" class="dib" data-keep data-act="openDib" data-id="${esc(d)}" aria-label="Abrir dibujo ${j + 1}"><canvas data-dib="${esc(d)}"></canvas></button>`).join('')}
    ${viewing ? (l.length ? '' : '<p class="mute">Sin dibujos.</p>') : `<button type="button" class="dibnew" data-act="newDib" data-keep>＋ Dibujo</button>`}</div>`;
}
async function pintaDibs() {
  for (const cv of app.querySelectorAll('canvas[data-dib]')) {
    const id = cv.dataset.dib;
    if (!DIB[id]) { try { const d = await F.getDoc(dibRef(id)); DIB[id] = d.exists() ? { campo: d.data().campo, items: JSON.parse(d.data().items || '[]') } : { campo: CAMPO_DEF[C.deporte] || 'liso', items: [] }; } catch (e) { console.warn(e); continue; } }
    if (cv.isConnected) window.Pizarra.draw(cv, DIB[id].campo, DIB[id].items);
  }
}
function editaDib(s, id) {
  const d = DIB[id] || { campo: CAMPO_DEF[C.deporte] || 'liso', items: [] };
  window.Pizarra.abrir({ campo: d.campo, items: d.items, titulo: 'Sesión ' + s.n, soloLectura: !!viewing,
    onGuardar: (campo, items) => {
      DIB[id] = { campo, items };
      if (!(s.dib || []).includes(id)) { s.dib = (s.dib || []).concat(id); save(); }
      F.setDoc(dibRef(id), { k: SPORT, ses: s.id, campo, items: JSON.stringify(items), act: F.serverTimestamp() }).catch(e => { console.warn(e); toast('No se pudo guardar el dibujo'); });
      render();
    },
    onBorrar: (s.dib || []).includes(id) ? () => { s.dib = s.dib.filter(x => x !== id); delete DIB[id]; save(); F.deleteDoc(dibRef(id)).catch(() => {}); render(); } : null });
}
// ---------- calendario de sesiones y partidos ----------
let calMes = null, calDia = null;
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function calHTML() {
  const hoy = today(); if (!calDia) calDia = hoy; if (!calMes) calMes = calDia.slice(0, 7);
  const [y, m] = calMes.split('-').map(Number), first = new Date(y, m - 1, 1), off = (first.getDay() + 6) % 7, dias = new Date(y, m, 0).getDate();
  const ses = {}, par = {}; S.sesiones.forEach(s => s.fecha && (ses[s.fecha] = (ses[s.fecha] || []).concat(s))); S.partidos.forEach(p => p.fecha && (par[p.fecha] = (par[p.fecha] || []).concat(p)));
  const nat = !!C.partido.natacion, parN = nat ? 'Prueba' : 'Partido';
  let cells = '<span></span>'.repeat(off);
  for (let d = 1; d <= dias; d++) { const f = `${calMes}-${String(d).padStart(2, '0')}`, ns = (ses[f] || []).length, np = (par[f] || []).length;
    cells += `<button type="button" class="cd${f === hoy ? ' hoy' : ''}${f === calDia ? ' sel' : ''}" data-act="calDia" data-d="${f}" data-keep aria-label="${d} de ${MESES[m - 1]}${ns ? ', ' + ns + ' sesión' : ''}${np ? ', ' + np + ' ' + parN.toLowerCase() : ''}"><span>${d}</span><i>${ns ? '<b class="ds"></b>' : ''}${np ? '<b class="dp"></b>' : ''}</i></button>`; }
  const ls = ses[calDia] || [], lp = par[calDia] || [];
  const [cy, cm, cdd] = calDia.split('-').map(Number), wd = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][new Date(cy, cm - 1, cdd).getDay()];
  return `<div class="card cal"><div class="calh"><button type="button" data-act="calMov" data-n="-1" data-keep aria-label="Mes anterior">‹</button><b>${MESES[m - 1]} ${y}</b><button type="button" data-act="calMov" data-n="1" data-keep aria-label="Mes siguiente">›</button><button type="button" data-act="calHoy" data-keep>Hoy</button></div>
  <div class="calg">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<small>${x}</small>`).join('')}${cells}</div>
  <p class="mute calley"><b class="ds"></b> Sesión <b class="dp"></b> ${parN}</p>
  <div class="caldia"><b>${wd[0].toUpperCase() + wd.slice(1)} ${fdate(calDia)}</b>
  ${ls.map(s => `<a href="#sesion-${s.id}" class="cit"><b class="ds"></b> Sesión ${esc(s.n)}${s.obj ? ' · ' + esc(s.obj) : ''}</a>`).join('')}
  ${lp.map(p => `<a href="#partido-${p.id}" class="cit"><b class="dp"></b> ${nat ? (p.lv === 'V' ? 'Control' : 'Competición') : 'Partido'} ${esc(p.n)}${p.rival ? ' · ' + esc(p.rival) : ''}</a>`).join('')}
  ${viewing ? (ls.length || lp.length ? '' : '<p class="mute">Nada este día.</p>') : `<div class="row" style="margin-top:6px"><button class="pri" data-act="newSes" data-d="${calDia}">+ Sesión este día</button><button data-act="newPar" data-d="${calDia}">+ ${nat ? 'Prueba' : 'Partido'} este día</button></div>`}</div></div>`;
}
const ACTS = {
  calDia(b) { calDia = b.dataset.d; render(); },
  calMov(b) { const [y, m] = calMes.split('-').map(Number), d = new Date(y, m - 1 + +b.dataset.n, 1); calMes = ymd(d).slice(0, 7); render(); },
  calHoy() { calDia = today(); calMes = calDia.slice(0, 7); render(); },
  newDib() { if (cur && cur.partes) editaDib(cur, uid()); },
  openDib(b) { if (cur && cur.partes) editaDib(cur, b.dataset.id); },
  newSes(b) { const f = (b && b.dataset.d) || today(); const n = S.sesiones.reduce((a, s) => Math.max(a, +s.n || 0), 0) + 1; const s = { id: uid(), n, fecha: f, meso: guessMeso(f), partes: PARTS.map(() => ({ ej: '', min: '', org: '' })) }; S.sesiones.push(s); save(); location.hash = 'sesion-' + s.id; },
  newPar(b) { const p = { id: uid(), n: S.partidos.length + 1, fecha: (b && b.dataset.d) || today(), lv: 'L', nos: {}, riv: {}, jug: {} }; S.partidos.push(p); save(); location.hash = 'partido-' + p.id; },
  newLes() { S.lesiones.unshift({ id: uid(), fecha: today() }); save(); render(); },
  newJug() { S.equipo.push({ id: uid(), dorsal: '', nombre: '', obs: '' }); save(); render(); setTimeout(() => { const l = app.querySelectorAll('[data-eq$=".nombre"]'); l[l.length - 1]?.focus(); }, 0); },
  del(b) { const [list, id] = b.dataset.id.split(':'); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; setTimeout(() => { b.dataset.sure = ''; b.textContent = b.dataset.lab || 'Borrar'; }, 3000); return; } if (list === 'sesiones') { const s = S.sesiones.find(x => x.id === id); (s && s.dib || []).forEach(d => F.deleteDoc(dibRef(d)).catch(() => {})); } S[list] = S[list].filter(x => x.id !== id); save(); toast('Borrado'); if (list === 'sesiones') location.hash = 'sesiones'; else if (list === 'partidos') location.hash = 'partidos'; else render(); },
  exp() { const blob = new Blob([JSON.stringify({ app: 'cuaderno', sport: SPORT, v: 1, fecha: new Date().toISOString(), datos: S }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `cuaderno-${SPORT}-${today()}.json`; document.body.appendChild(a); a.click(); a.remove(); toast('Copia descargada'); },
  copy() { navigator.clipboard.writeText(JSON.stringify({ app: 'cuaderno', sport: SPORT, v: 1, datos: S })).then(() => toast('Copiado'), () => toast('No se pudo copiar')); },
  imp() { document.getElementById('impfile').click(); }
};
app.addEventListener('change', e => {
  if (e.target.id !== 'impfile' || !e.target.files[0]) return;
  e.target.files[0].text().then(t => { const j = JSON.parse(t); if (j.app !== 'cuaderno' || !j.datos) throw 0; S = Object.assign(blank(), j.datos); save(); toast('Copia restaurada'); render(); }).catch(() => toast('Ese archivo no es una copia válida'));
});

function guessMeso(f) { const m = f ? +f.slice(5, 7) - 1 : new Date().getMonth(); return [3, 3, 4, 5, 5, 0, 0, 0, 0, 1, 1, 1][m] + 1; }

// ---------- vistas ----------
const V = {};
V.plan = () => {
  if (C.sinPlan) return `<h2>Planificación de la temporada</h2><div class="card meso"><p><b>${esc(C.nombre)} · ${esc(C.sub)}</b> todavía no tiene planificación de mesociclos.</p><p>Ya puedes usar este cuaderno para registrar sesiones, partidos amistosos, el equipo y las lesiones.</p></div>
    <label for="mn0">Notas de planificación</label><textarea id="mn0" data-mf="0.notas">${esc(S.mesos[0]?.notas)}</textarea>`;
  const tot = C.mesos.reduce((a, m) => a + m.sem, 0);
  return `<h2>Planificación de la temporada</h2>
  <p>Curso de septiembre a junio, 2 sesiones por semana. Unas ${tot} semanas de entrenamiento (cifra orientativa).</p>
  <div class="bars">${C.mesos.map((m, i) => `<div class="bar"><b>M${i + 1}</b><span style="width:${Math.max(35, m.sem / 7 * 100)}%">${esc(m.t)} · ${m.sem} sem</span></div>`).join('')}</div>
  <p class="mute">${esc(C.progresion)}</p>
  ${C.mesos.map((m, i) => {
    const h = S.mesos[i].hechos, done = m.ej.filter(e => h[e[0]]).length;
    return `<details class="card meso" id="m${i + 1}"><summary><span class="num ${done === m.ej.length ? 'done' : ''}">M${i + 1}</span><span class="grow"><b>${esc(m.t)}</b><br><span class="mute">${esc(m.meses)} · ${m.sem} semanas · ${m.ses} sesiones · ${done}/${m.ej.length} ejercicios trabajados</span></span></summary>
    <h3>Objetivos</h3><ul>${m.obj.map(o => `<li>${esc(o)}</li>`).join('')}</ul>
    <h3>Contenidos</h3>${m.con.map(c => `<p><span class="tag">${esc(c[0])}</span>${esc(c[1])}</p>`).join('')}
    <h3>Ejercicios propuestos</h3><p class="mute">${esc(C.leyendaEj || '')} Marca los que ya has trabajado.</p>
    ${m.ej.map(e => `<div class="ej row"><input type="checkbox" style="width:24px;height:24px" id="h${i}${e[0]}" data-hecho="${i}|${esc(e[0])}" ${h[e[0]] ? 'checked' : ''} aria-label="Trabajado"><div class="grow"><b>${esc(e[0])}</b> · <strong>${esc(e[1])}</strong><br>${esc(e[2])}<br><span class="mute">Variante: ${esc(e[3])}</span></div></div>`).join('')}
    <h3>Microciclo tipo</h3><p><span class="tag">A</span>${esc(m.micro[0])}</p><p><span class="tag">B</span>${esc(m.micro[1])}</p>
    <h3>¿Lo hemos conseguido?</h3><p>${esc(m.check)}</p>
    <label for="mf${i}">Fechas reales</label><input id="mf${i}" data-mf="${i}.fechas" value="${esc(S.mesos[i].fechas)}" placeholder="p. ej. 10/11 – 20/12">
    <label for="mn${i}">Notas y ajustes del mesociclo</label><textarea id="mn${i}" data-mf="${i}.notas">${esc(S.mesos[i].notas)}</textarea>
    </details>`;
  }).join('')}`;
};

V.sesiones = () => {
  const l = [...S.sesiones].sort((a, b) => b.n - a.n);
  return `<div class="row"><h2 class="grow">Sesiones</h2><button class="pri" data-act="newSes">+ Nueva sesión</button></div>
  ${calHTML()}<h3>Todas las sesiones</h3>
  ${l.length ? `<div class="card list" style="padding:0">${l.map(s => `<a href="#sesion-${s.id}"><span class="num ${s.objetivo_ok || s.objetivo ? 'done' : ''}">${esc(s.n)}</span><span class="grow"><b>${esc(s.obj || 'Sin objetivo')}</b><br><span class="mute">${fdate(s.fecha)}${C.sinPlan ? "" : " · M" + esc(s.meso)}${s.asist ? ' · ' + esc(s.asist) + ' asistentes' : ''}</span></span></a>`).join('')}</div>` : `<div class="empty">Aún no hay sesiones. Toca «Nueva sesión» para registrar la primera.</div>`}`;
};

V.sesion = id => {
  const s = S.sesiones.find(x => x.id === id); if (!s) return V.sesiones();
  cur = s; const m = C.mesos[(s.meso || 1) - 1];
  const opts = allEj.map(e => `<option value="${esc(e.code + ' · ' + e.name)}">`).join('');
  return `<p><a href="#sesiones">← Sesiones</a></p><h2>Sesión ${esc(s.n)}</h2>
  <div class="card"><div class="g3">${inp('fecha', 'Fecha', 'date')}${inp('semana', 'Semana', 'number', 'inputmode="numeric"')}${inp('duracion', 'Duración (min)', 'number', 'inputmode="numeric"')}${inp('asist', 'Asistentes', 'number', 'inputmode="numeric"')}</div>
  ${C.sinPlan ? '' : `<label>Mesociclo</label>${seg('meso', 6, 1)}`}
  ${m ? `<p class="mute" style="margin-top:6px">M${s.meso}: ${esc(m.t)}</p>` : ''}
  ${inp('material', 'Material')}${area('obj', 'Objetivo de la sesión')}</div>
  <div class="card"><h3 style="margin-top:0">Desarrollo</h3><datalist id="ejl">${opts}</datalist>
  ${PARTS.map((p, i) => { const pt = s.partes[i] || (s.partes[i] = {}); return `<div class="part"><b>${p}</b>
    <div class="row"><div class="grow"><label for="p${i}e">Ejercicio (nº o código / nombre)</label><input id="p${i}e" list="ejl" data-part="${i}.ej" value="${esc(pt.ej)}"></div><div style="width:80px"><label for="p${i}m">Min</label><input id="p${i}m" type="number" inputmode="numeric" data-part="${i}.min" value="${esc(pt.min)}"></div></div>
    <label for="p${i}o">Organización y consignas</label><textarea id="p${i}o" data-part="${i}.org">${esc(pt.org)}</textarea>
    ${i === 1 ? dibsHTML(s) : ''}</div>`; }).join('')}
  </div>
  <div class="card"><h3 style="margin-top:0">Valoración</h3><div class="g2">${area('bien', 'Qué funcionó')}${area('cambiar', 'Qué cambiar')}</div>
  ${RATES.map(r => `<label>${r[1]}</label>${seg(r[0], 5, 1)}`).join('')}
  ${area('incid', 'Incidencias (lesiones, ausencias, comportamiento)')}${area('notas', 'Notas y correcciones individuales')}</div>
  <button class="del" data-act="del" data-id="sesiones:${s.id}" data-lab="Borrar sesión">Borrar sesión</button>`;
};
app.addEventListener('input', e => { const p = e.target.dataset.part; if (p && cur && cur.partes) { const [i, k] = p.split('.'); cur.partes[i][k] = e.target.value; save(); } });

V.partidos = () => C.partido.natacion ? V.pruebas() : `<div class="row"><h2 class="grow">Partidos amistosos</h2><button class="pri" data-act="newPar">+ Nuevo partido</button></div>
  ${calHTML()}<h3>Todos los partidos</h3>
  ${S.partidos.length ? `<div class="card list" style="padding:0">${S.partidos.map(p => { const t = tot(p); return `<a href="#partido-${p.id}"><span class="num">${esc(p.n)}</span><span class="grow"><b>${esc(p.rival || 'Rival sin nombre')}</b><br><span class="mute">${fdate(p.fecha)} · ${p.lv === 'V' ? 'Visitante' : 'Local'}</span></span><span class="big" style="font-size:24px">${t[0]}–${t[1]}</span></a>`; }).join('')}</div>` : `<div class="empty">Sin partidos todavía.</div>`}
  <div class="note">${esc(C.partido.nota)}</div>`;
const tot = p => {
  if (C.partido.sets) { let a = 0, b = 0; for (let i = 0; i < C.partido.periodos; i++) { const x = +(p.nos || {})[i], y = +(p.riv || {})[i]; if (x || y) { if (x > y) a++; else if (y > x) b++; } } return [a, b]; }
  return [p.nos, p.riv].map(o => Object.values(o || {}).reduce((a, v) => a + (+v || 0), 0));
};
function updTotals() { const t = tot(cur); const a = document.getElementById('tn'), b = document.getElementById('tr'); if (a) { a.textContent = t[0]; b.textContent = t[1]; } }

V.pruebas = () => `<div class="row"><h2 class="grow">${esc(C.partido.titulo)}</h2><button class="pri" data-act="newPar">+ Nueva</button></div>
  ${calHTML()}<h3>Todas</h3>
  ${S.partidos.length ? `<div class="card list" style="padding:0">${S.partidos.map(p => `<a href="#partido-${p.id}"><span class="num">${esc(p.n)}</span><span class="grow"><b>${esc(p.rival || 'Sin nombre')}</b><br><span class="mute">${fdate(p.fecha)} · ${p.lv === 'V' ? 'Control' : 'Competición'}${p.lugar ? ' · ' + esc(p.lugar) : ''}</span></span></a>`).join('')}</div>` : `<div class="empty">Todavía no hay competiciones ni controles.</div>`}
  <div class="note">${esc(C.partido.nota)}</div>`;
V.prueba = p => {
  const CP = C.partido;
  return `<p><a href="#partidos">← ${esc(CP.titulo)}</a></p><h2>${p.lv === 'V' ? 'Control' : 'Competición'} ${esc(p.n)}</h2>
  <div class="card">${inp('rival', 'Nombre (trofeo, liga, control…)')}<div class="g3">${inp('fecha', 'Fecha', 'date')}${inp('hora', 'Hora', 'time')}${inp('lugar', 'Piscina')}</div>
  <label>Tipo</label><div class="seg"><button type="button" data-lv="L" class="${p.lv !== 'V' ? 'on' : ''}">Competición</button><button type="button" data-lv="V" class="${p.lv === 'V' ? 'on' : ''}">Control</button></div></div>
  <div class="card"><h3 style="margin-top:0">Nadadores</h3>
  ${S.equipo.length ? S.equipo.map(j => { const d = p.jug[j.id] || {}; return `<div class="pl"><b>${esc(j.nombre || 'Sin nombre')}</b>
    <div class="g3">${CP.cols.map(c => `<div><label for="pc${j.id}${c}">${c}</label><input id="pc${j.id}${c}" data-pf="${j.id}.${c}" value="${esc(d[c])}"></div>`).join('')}</div>
    <label for="po${j.id}">Observaciones (salida, virajes, mejor marca…)</label><input id="po${j.id}" data-pf="${j.id}.obs" value="${esc(d.obs)}"></div>`; }).join('') : `<p class="mute">Añade a tus nadadores en Más → Equipo para anotar sus tiempos.</p>`}</div>
  <div class="card">${area('objetivo', 'Objetivo')}<div class="g2">${area('bien', 'Lo que salió bien')}${area('mejorar', 'A mejorar')}</div>${area('entrenar', 'Para entrenar la próxima semana')}${area('notas', 'Notas')}</div>
  <button class="del" data-act="del" data-id="partidos:${p.id}" data-lab="Borrar">Borrar</button>`;
};
V.partido = id => {
  const p = S.partidos.find(x => x.id === id); if (!p) return V.partidos();
  if (C.partido.natacion) { cur = p; return V.prueba(p); }
  cur = p; const CP = C.partido, P = CP.periodos, t = tot(p); p.fal = p.fal || {}; p.far = p.far || {};
  const grid = `style="grid-template-columns:70px repeat(${P},minmax(0,1fr)) 56px"`;
  return `<p><a href="#partidos">← Partidos</a></p><h2>Amistoso ${esc(p.n)}</h2>
  <div class="card">${inp('rival', 'Rival')}<div class="g3">${inp('fecha', 'Fecha', 'date')}${inp('hora', 'Hora', 'time')}${inp('lugar', 'Lugar')}${inp('arbitro', 'Árbitro')}</div>
  <label>Local / visitante</label><div class="seg"><button type="button" data-lv="L" class="${p.lv !== 'V' ? 'on' : ''}">Local</button><button type="button" data-lv="V" class="${p.lv === 'V' ? 'on' : ''}">Visitante</button></div></div>
  <div class="card"><h3 style="margin-top:0">${esc(CP.marcador || 'Marcador')}</h3>
  <div class="score" ${grid}><span></span>${CP.per.map(x => `<b style="text-align:center">${esc(x)}</b>`).join('')}<b style="text-align:center">${CP.sets ? 'Sets' : 'Total'}</b>
  ${[['nos', 'Nosotros', 'tn'], ['riv', 'Rival', 'tr']].map(r => `<span>${r[1]}</span>${Array.from({ length: P }, (_, i) => `<input type="number" inputmode="numeric" aria-label="${r[1]} ${CP.per[i]}" data-sc="${r[0]}.${i}" value="${esc(p[r[0]][i])}">`).join('')}<b class="big" style="font-size:24px;text-align:center" id="${r[2]}">${t[r[0] === 'nos' ? 0 : 1]}</b>`).join('')}</div>
  ${CP.faltas ? `<h3>Faltas acumuladas</h3><div class="score" ${grid}><span></span>${CP.per.map(x => `<b style="text-align:center">${esc(x)}</b>`).join('')}<span></span>${[['fal', 'Nosotros'], ['far', 'Rival']].map(r => `<span>${r[1]}</span>${CP.per.map((x, i) => `<input type="number" inputmode="numeric" aria-label="Faltas ${r[1]} ${x}" data-sc="${r[0]}.${i}" value="${esc(p[r[0]][i])}">`).join('')}<span></span>`).join('')}</div>` : ''}
  <p class="mute" style="margin-top:6px">${esc(CP.formato || '')}</p></div>
  <div class="card"><h3 style="margin-top:0">Jugadores</h3>
  ${S.equipo.length ? S.equipo.map(j => { const d = p.jug[j.id] || {}; return `<div class="pl"><b>${esc(j.dorsal ? j.dorsal + ' · ' : '')}${esc(j.nombre || 'Sin nombre')}</b>
    <label>${esc(CP.jug)}</label><div class="chk">${CP.per.map((x, i) => `<label style="width:auto;padding:0 10px"><input type="checkbox" data-per="${j.id}.${i}" ${d.per && d.per[i] ? 'checked' : ''}>${esc(x.replace(/^Set /, ''))}</label>`).join('')}</div>
    <div class="g3">${CP.cols.map(c => `<div><label for="pc${j.id}${c}">${c}</label><input id="pc${j.id}${c}" data-pf="${j.id}.${c}" value="${esc(d[c])}"></div>`).join('')}</div>
    <label for="po${j.id}">Observaciones</label><input id="po${j.id}" data-pf="${j.id}.obs" value="${esc(d.obs)}"></div>`; }).join('') : `<p class="mute">Añade a tus jugadores en Más → Equipo para anotar su participación en el partido.</p>`}</div>
  <div class="card">${area('objetivo', 'Objetivo para el partido')}<div class="g2">${area('bien', 'Lo que salió bien')}${area('mejorar', 'A mejorar')}</div>${area('entrenar', 'Para entrenar la próxima semana')}${area('notas', 'Notas del partido')}</div>
  <button class="del" data-act="del" data-id="partidos:${p.id}" data-lab="Borrar partido">Borrar partido</button>`;
};
app.addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b && cur) { cur.lv = b.dataset.lv; save(); render(); } });


V.mas = () => `<h2>Más</h2>
  <div class="card"><b>${esc(perfil.nombre || ME.email)}</b><br><span class="mute">${esc(ME.email)}${isAdmin ? ' · administrador' : ''}</span>
  <p style="margin-top:10px"><button data-act="logout" data-keep>Cerrar sesión</button></p></div>
  <div class="card list" style="padding:0">
  ${isAdmin ? `<a href="#admin"><span class="num done">★</span><span class="grow"><b>Panel de administración</b><br><span class="mute">Profesores, cuadernos y avisos</span></span></a>` : ''}
  <a href="#inicio"><span class="num">⇄</span><span class="grow"><b>Mis cuadernos</b><br><span class="mute">${abierto ? 'Ahora: ' + esc(C.nombre) + ' · ' + esc(C.sub || '') : 'Elegir deporte y categoría'}</span></span></a>
  ${abierto || viewing ? `<a href="#equipo"><span class="num">${S.equipo.length}</span><span class="grow"><b>Equipo</b><br><span class="mute">Jugadores del grupo</span></span></a>
  <a href="#lesiones"><span class="num">${S.lesiones.length}</span><span class="grow"><b>Lesiones e incidencias</b></span></a>
  <a href="#referencia"><span class="num">i</span><span class="grow"><b>Estructura de sesión y claves</b></span></a>
  <a href="#copia"><span class="num">⇅</span><span class="grow"><b>Copia de seguridad</b><br><span class="mute">Descargar o restaurar este cuaderno</span></span></a>` : ''}</div>
  <div class="note">Tu cuaderno se guarda en tu cuenta y lo puedes abrir desde cualquier dispositivo. El administrador del centro puede consultarlo. Usa nombres de pila o iniciales para los jugadores.</div>
  <p class="mute">${esc(C.intro)}</p>`;

V.equipo = () => `<p><a href="#mas">← Más</a></p><div class="row"><h2 class="grow">Equipo</h2><button class="pri" data-act="newJug">+ Jugador</button></div>
  <p class="mute">Recomendado: nombre de pila o iniciales.</p>
  ${S.equipo.map(j => `<div class="card"><div class="row"><div style="width:80px"><label for="d${j.id}">Dorsal</label><input id="d${j.id}" inputmode="numeric" data-eq="${j.id}.dorsal" value="${esc(j.dorsal)}"></div><div class="grow"><label for="n${j.id}">Nombre</label><input id="n${j.id}" data-eq="${j.id}.nombre" value="${esc(j.nombre)}"></div></div>
  <label for="o${j.id}">Observaciones</label><input id="o${j.id}" data-eq="${j.id}.obs" value="${esc(j.obs)}">
  <p style="margin-top:8px"><button class="del" data-act="del" data-id="equipo:${j.id}">Borrar</button></p></div>`).join('') || `<div class="empty">Sin jugadores todavía.</div>`}`;

V.lesiones = () => `<p><a href="#mas">← Más</a></p><div class="row"><h2 class="grow">Lesiones e incidencias</h2><button class="pri" data-act="newLes">+ Añadir</button></div>
  ${S.lesiones.map(l => { cur = l; return `<div class="card" data-les="${l.id}"><div class="g2"><div><label>Jugador/a</label><select data-lf="${l.id}.jug"><option value="">—</option>${S.equipo.map(j => `<option value="${j.id}" ${l.jug === j.id ? 'selected' : ''}>${esc(j.nombre || j.dorsal)}</option>`).join('')}</select></div><div><label>Fecha</label><input type="date" data-lf="${l.id}.fecha" value="${esc(l.fecha)}"></div></div>
  <label>Qué ocurrió</label><textarea data-lf="${l.id}.que">${esc(l.que)}</textarea>
  <div class="g2"><div><label>Dónde / actividad</label><input data-lf="${l.id}.donde" value="${esc(l.donde)}"></div><div><label>Vuelta prevista</label><input type="date" data-lf="${l.id}.vuelta" value="${esc(l.vuelta)}"></div></div>
  <label class="row" style="color:var(--ink)"><input type="checkbox" style="width:24px;height:24px" data-lf="${l.id}.aviso" ${l.aviso ? 'checked' : ''}> Atención / aviso a la familia hecho</label>
  <button class="del" data-act="del" data-id="lesiones:${l.id}">Borrar</button></div>`; }).join('') || `<div class="empty">Sin incidencias registradas.</div>`}`;
app.addEventListener('input', e => { const f = e.target.dataset.lf; if (f) { const [id, k] = f.split('.'); const l = S.lesiones.find(x => x.id === id); if (l) { l[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; save(); } } });

V.referencia = () => `<p><a href="#mas">← Más</a></p><h2>Estructura de sesión</h2>
  ${C.sesion.map(s => `<div class="card"><div class="row"><b class="grow">${esc(s[0])}</b><span class="tag">${esc(s[1])}</span></div><p style="margin-top:6px">${esc(s[2])}</p></div>`).join('')}
  <p class="mute">${esc(C.sesionNota || '')}</p>
  <h3>Claves para la iniciación</h3><ul>${C.claves.map(c => `<li>${esc(c)}</li>`).join('')}</ul>`;

V.copia = () => `<p><a href="#mas">← Más</a></p><h2>Copia de seguridad</h2>
  <p>Tu cuaderno se guarda en tu cuenta. Además, puedes descargar una copia en un archivo por si acaso. Restaurar una copia sustituye todo el cuaderno actual.</p>
  <div class="row"><button class="pri" data-act="exp">Descargar copia</button><button data-act="imp">Restaurar copia</button><button data-act="copy">Copiar datos</button></div>
  <input type="file" id="impfile" accept="application/json,.json" hidden>
  <p class="mute" style="margin-top:12px">${S.sesiones.length} sesiones · ${S.partidos.length} partidos · ${S.equipo.length} jugadores · ${S.lesiones.length} incidencias</p>`;

// ---------- avisos ----------
const fts = t => t && t.toDate ? t.toDate().toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const unread = () => avisos.filter(a => !leidos[a.id]).length;
V.avisos = () => {
  const L = leidos;
  const html = `<h2>Avisos</h2>${avisos.length ? avisos.map(a => `<div class="card ${L[a.id] ? '' : 'meso'}"><div class="row"><b class="grow">${esc(a.titulo)}</b><span class="mute">${fts(a.fecha)}</span></div><p style="margin-top:6px;white-space:pre-wrap">${esc(a.texto)}</p>${a.para !== 'todos' ? '<span class="tag">Solo para ti</span>' : ''}</div>`).join('') : '<div class="empty">No tienes avisos.</div>'}`;
  const nuevos = avisos.filter(a => !L[a.id]);
  if (nuevos.length && !viewing) {
    const upd = {}; nuevos.forEach(a => { L[a.id] = true; upd['leidos.' + a.id] = true; });
    F.updateDoc(F.doc(db, 'cuadernos', ME.uid), upd).catch(e => console.warn(e)); setTimeout(badge, 0);
  }
  return html;
};
function badge() { const b = document.getElementById('badge'); if (!b) return; const n = unread(); b.textContent = n; b.hidden = !n; }
let unsubs = [];
function listenAvisos() {
  unsubs.forEach(u => u()); unsubs = [];
  const got = {};
  const merge = () => { avisos = Object.values(got).flat().sort((a, b) => (b.fecha?.seconds || 9e9) - (a.fecha?.seconds || 9e9)); badge(); if ((location.hash || '').startsWith('#avisos')) render(); };
  const sub = (k, q) => unsubs.push(F.onSnapshot(q, snap => { got[k] = snap.docs.map(d => ({ id: d.id, ...d.data() })); merge(); }, e => console.warn('avisos', e.code)));
  const col = F.collection(db, 'avisos');
  sub('todos', F.query(col, F.where('para', '==', 'todos')));
  sub('mio', F.query(col, F.where('para', '==', ME.email)));
}

// ---------- administración ----------
let adm = { permitidos: [], cuadernos: [], enviados: [] };
async function loadAdmin() {
  const [p, c, a] = await Promise.all(['permitidos', 'cuadernos', 'avisos'].map(n => F.getDocs(F.collection(db, n))));
  adm.permitidos = p.docs.map(d => ({ email: d.id, ...d.data() })).sort((x, y) => x.email.localeCompare(y.email));
  adm.cuadernos = c.docs.map(d => ({ uid: d.id, ...d.data() }));
  adm.enviados = a.docs.map(d => ({ id: d.id, ...d.data() })).sort((x, y) => (y.fecha?.seconds || 9e9) - (x.fecha?.seconds || 9e9));
  adm.loaded = true;
}
V.admin = () => {
  if (!isAdmin) return V.plan();
  if (!adm.loaded) { loadAdmin().then(render, e => { console.error(e); toast('No se pudieron cargar los datos'); }); return '<p class="empty">Cargando…</p>'; }
  const byMail = Object.fromEntries(adm.cuadernos.map(c => [c.email, c]));
  return `<p><a href="#mas">← Más</a></p><h2>Panel de administración</h2>
  <div class="card"><h3 style="margin-top:0">Profesores autorizados</h3>
  <p class="mute">Solo pueden entrar los correos de esta lista. Cada profesor se registra con su correo y su contraseña.</p>
  <div class="g2"><div><label for="ad-email">Correo</label><input id="ad-email" type="email" autocomplete="off"></div><div><label for="ad-nom">Nombre</label><input id="ad-nom" autocomplete="off"></div></div>
  <details class="pdet"><summary>Elegir los cuadernos a los que tendrá acceso</summary>${permChecks('new', [])}</details>
  <p style="margin-top:10px"><button class="pri" data-act="addPerm">Autorizar</button></p>
  ${adm.permitidos.map(p => { const c = byMail[p.email], libs = c ? librosDe(c) : {}, ks = Object.keys(libs).filter(k => ALL[k]);
    const nc = (p.cuadernos || []).filter(k => ALL[k]);
    return `<details class="ej pdet" id="pd-${esc(p.email)}"><summary><b>${esc(p.nombre || p.email)}</b> <span class="mute">· ${esc(p.email)} · ${nc.length ? nc.length + (nc.length === 1 ? ' cuaderno' : ' cuadernos') : 'sin cuadernos'}${c ? '' : ' · aún no ha entrado'}</span></summary>
    <p class="mute" style="margin:6px 0 0">${nc.map(k => esc(ALL[k].nombre + ' · ' + ALL[k].sub)).join(' · ') || 'Todavía no tiene acceso a ningún cuaderno.'}</p>
    <label>Acceso a cuadernos</label>${permChecks(p.email, p.cuadernos || [])}
    ${ks.length ? `<label>Ver sus cuadernos (solo lectura)</label><div class="row">${ks.map(k => `<button data-act="verU" data-uid="${esc(c.uid)}" data-k="${k}">${esc(ALL[k].nombre)} · ${esc(ALL[k].sub)} (${(libs[k].sesiones || []).length} ses.)</button>`).join('')}</div>` : ''}
    <p style="margin-top:10px"><button class="del" data-act="delPerm" data-email="${esc(p.email)}">Quitar acceso a la app</button></p></details>`; }).join('') || '<p class="mute">Todavía no hay profesores autorizados.</p>'}
  </div>
  <div class="card"><h3 style="margin-top:0">Enviar un aviso</h3>
  <label for="av-para">Para</label><select id="av-para"><option value="todos">Todos los profesores</option>${adm.permitidos.map(p => `<option value="${esc(p.email)}">${esc(p.nombre || p.email)}</option>`).join('')}</select>
  <label for="av-tit">Título</label><input id="av-tit" autocomplete="off">
  <label for="av-txt">Mensaje</label><textarea id="av-txt"></textarea>
  <p style="margin-top:10px"><button class="pri" data-act="sendAviso">Enviar aviso</button></p>
  <h3>Avisos enviados</h3>
  ${adm.enviados.map(a => `<div class="ej row"><div class="grow"><b>${esc(a.titulo)}</b> <span class="mute">· ${a.para === 'todos' ? 'Todos' : esc(a.para)} · ${fts(a.fecha)}</span><br>${esc(a.texto)}</div><button class="del" data-act="delAviso" data-id="${esc(a.id)}">Borrar</button></div>`).join('') || '<p class="mute">Ninguno todavía.</p>'}
  </div>
  <p><button data-act="reloadAdmin">Actualizar datos</button></p>`;
};
const val = id => (document.getElementById(id)?.value || '').trim();
const librosDe = c => c.libros || (c.datos ? Object.assign({}, c.otros || {}, { [c.sport || 'baloncesto']: c.datos }) : {});
const permChecks = (who, sel) => `<div class="perm">${Object.entries(SPORTS).map(([d, s]) => `<div><b style="color:${s.color}">${esc(s.nombre)}</b>${s.cats.map(k => `<label class="pchk"><input type="checkbox" data-perm="${esc(who)}" value="${k}" ${sel.includes(k) ? 'checked' : ''}> ${esc(ALL[k].sub)}</label>`).join('')}</div>`).join('')}</div>`;
const permSel = who => [...app.querySelectorAll('input[data-perm]')].filter(i => i.dataset.perm === who && i.checked).map(i => i.value);
app.addEventListener('change', async e => {
  const w = e.target.dataset?.perm; if (!w || w === 'new' || !isAdmin) return;
  const cuadernos = permSel(w);
  try { await F.updateDoc(F.doc(db, 'permitidos', w), { cuadernos }); const p = adm.permitidos.find(x => x.email === w); if (p) p.cuadernos = cuadernos; toast('Acceso actualizado'); }
  catch (err) { console.error(err); toast('No se pudo guardar el acceso'); e.target.checked = !e.target.checked; }
});
Object.assign(ACTS, {
  async addPerm() { const email = val('ad-email').toLowerCase(), nombre = val('ad-nom'); if (!/^\S+@\S+\.\S+$/.test(email)) return toast('Escribe un correo válido'); await F.setDoc(F.doc(db, 'permitidos', email), { nombre, cuadernos: permSel('new'), alta: F.serverTimestamp() }); toast('Autorizado'); adm.loaded = false; render(); },
  async delPerm(b) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; return; } await F.deleteDoc(F.doc(db, 'permitidos', b.dataset.email)); toast('Acceso retirado. Su cuaderno se conserva.'); adm.loaded = false; render(); },
  async sendAviso() { const para = val('av-para'), titulo = val('av-tit'), texto = val('av-txt'); if (!titulo) return toast('Pon un título'); await F.addDoc(F.collection(db, 'avisos'), { para, titulo, texto, fecha: F.serverTimestamp(), de: ME.email }); toast('Aviso enviado'); adm.loaded = false; render(); },
  async delAviso(b) { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; return; } await F.deleteDoc(F.doc(db, 'avisos', b.dataset.id)); adm.loaded = false; render(); },
  reloadAdmin() { adm.loaded = false; render(); },
  verU(b) { const c = adm.cuadernos.find(x => x.uid === b.dataset.uid), k = b.dataset.k; if (!c || !ALL[k]) return; if (dirty.size) flush(); mine = S; viewing = c; viewing.miSport = SPORT; setSport(k); S = Object.assign(blank(), librosDe(c)[k] || {}); location.hash = 'sesiones'; render(); },
  salirVista() { setSport(viewing.miSport); S = mine; mine = null; viewing = null; location.hash = 'admin'; render(); },
  async logout() { if (saveT) await flush(); authView = 'login'; location.hash = ''; F.signOut(auth); },
  // acceso
  async login() { const e = val('lg-email').toLowerCase(), p = val('lg-pass'); if (!e || !p) return toast('Escribe correo y contraseña'); try { await F.signInWithEmailAndPassword(auth, e, p); } catch (err) { toast(errMsg(err)); } },
  async registro() { const e = val('lg-email').toLowerCase(), p = val('lg-pass'), n = val('lg-nom'); if (!e || p.length < 8) return toast('Escribe tu correo y una contraseña de al menos 8 caracteres'); try { const r = await F.createUserWithEmailAndPassword(auth, e, p); if (n) await F.updateProfile(r.user, { displayName: n }); await F.sendEmailVerification(r.user); toast('Te hemos enviado un correo de verificación'); } catch (err) { toast(errMsg(err)); } },
  async reset() { const e = val('lg-email').toLowerCase(); if (!e) return toast('Escribe tu correo arriba'); try { await F.sendPasswordResetEmail(auth, e); } catch (err) {} toast('Si el correo existe, recibirás un enlace para cambiar la contraseña'); },
  async reenviar() { try { await F.sendEmailVerification(auth.currentUser); toast('Correo reenviado'); } catch (err) { toast(errMsg(err)); } },
  async yaVerificado() { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); boot(auth.currentUser); },
  modo(b) { authView = b.dataset.m; showAuth(); }
});
const errMsg = e => ({ 'auth/invalid-credential': 'Correo o contraseña incorrectos', 'auth/wrong-password': 'Correo o contraseña incorrectos', 'auth/user-not-found': 'Correo o contraseña incorrectos', 'auth/email-already-in-use': 'Ese correo ya tiene cuenta: entra con tu contraseña', 'auth/invalid-email': 'El correo no es válido', 'auth/weak-password': 'La contraseña es demasiado corta', 'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos', 'auth/network-request-failed': 'Sin conexión' }[e.code] || 'Algo ha fallado (' + (e.code || e.message) + ')');

// ---------- pantallas de acceso ----------
const nav = document.getElementById('nav');
function shell(html) { homeLook(); nav.hidden = true; document.body.style.paddingBottom = '0'; app.innerHTML = html; }
function showAuth() {
  const reg = authView === 'registro';
  shell(`<h2>${reg ? 'Crear cuenta' : 'Entrar'}</h2>
  <div class="card"><form id="lg" novalidate>
  ${reg ? '<label for="lg-nom">Nombre</label><input id="lg-nom" autocomplete="name">' : ''}
  <label for="lg-email">Correo electrónico</label><input id="lg-email" type="email" autocomplete="email" inputmode="email">
  <label for="lg-pass">Contraseña${reg ? ' (mínimo 8 caracteres)' : ''}</label><input id="lg-pass" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}">
  <p style="margin-top:14px" class="row"><button class="pri" type="submit">${reg ? 'Crear cuenta' : 'Entrar'}</button>${reg ? '' : '<button type="button" data-act="reset">He olvidado la contraseña</button>'}</p>
  </form></div>
  <p>${reg ? '¿Ya tienes cuenta? <button data-act="modo" data-m="login">Entrar</button>' : '¿Primera vez? <button data-act="modo" data-m="registro">Crear cuenta</button>'}</p>
  <p class="mute">Solo pueden usar la app los correos que el administrador haya autorizado.</p>`);
  document.getElementById('lg').addEventListener('submit', e => { e.preventDefault(); reg ? ACTS.registro() : ACTS.login(); });
}
function showVerify(u) { shell(`<h2>Verifica tu correo</h2><div class="card"><p>Te hemos enviado un enlace a <b>${esc(u.email)}</b>. Ábrelo (mira también en spam) y después vuelve aquí.</p><p class="row"><button class="pri" data-act="yaVerificado">Ya lo he verificado</button><button data-act="reenviar">Reenviar correo</button><button data-act="logout">Salir</button></p></div>`); }
function showBlocked(u) { shell(`<h2>Acceso pendiente</h2><div class="card"><p>Tu correo <b>${esc(u.email)}</b> todavía no está autorizado. Pide al administrador que te dé de alta y vuelve a entrar.</p><p class="row"><button class="pri" data-act="yaVerificado">Volver a comprobar</button><button data-act="logout">Salir</button></p></div>`); }

async function boot(u) {
  unsubs.forEach(x => x()); unsubs = []; viewing = null; mine = null; adm = { permitidos: [], cuadernos: [], enviados: [] };
  if (!u) { ME = null; LIB = {}; leidos = {}; abierto = false; homeLook(); S = blank(); return showAuth(); }
  if (!u.emailVerified) return showVerify(u);
  ME = { uid: u.uid, email: (u.email || '').toLowerCase() }; isAdmin = ADM.includes(ME.email);
  shell('<p class="empty">Cargando tu cuaderno…</p>');
  try {
    if (!isAdmin) { const p = await F.getDoc(F.doc(db, 'permitidos', ME.email)); if (!p.exists()) return showBlocked(u); perfil = p.data(); }
    perfil.nombre = perfil.nombre || u.displayName || '';
    const d = await F.getDoc(F.doc(db, 'cuadernos', ME.uid));
    const ref = F.doc(db, 'cuadernos', ME.uid);
    if (d.exists()) {
      const dd = d.data(); LIB = dd.libros || {}; leidos = dd.leidos || {};
      if (dd.datos && !dd.libros) { // formato anterior: un cuaderno en "datos" y el resto en "otros"
        LIB = Object.assign({}, dd.otros || {}, { [dd.sport || 'baloncesto']: dd.datos });
        Object.values(LIB).forEach(x => { if (x.leidos) { Object.assign(leidos, x.leidos); delete x.leidos; } });
        await F.updateDoc(ref, { libros: LIB, leidos, datos: F.deleteField(), otros: F.deleteField(), sport: F.deleteField() });
      }
    } else {
      LIB = {}; leidos = {};
      try { const loc = JSON.parse(localStorage.getItem(KEY) || 'null'); if (loc) { LIB.baloncesto = loc; toast('Hemos pasado a tu cuenta lo que tenías en este móvil'); } } catch (e) {}
      await F.setDoc(ref, { email: ME.email, nombre: perfil.nombre || '', libros: LIB, leidos, actualizado: F.serverTimestamp() });
    }
    abierto = false;
  } catch (e) {
    console.error(e);
    if (e.code === 'permission-denied') return showBlocked(u);
    return shell(`<h2>Sin conexión</h2><div class="card"><p>No se pudo cargar tu cuaderno. Revisa la conexión y vuelve a intentarlo.</p><p><button class="pri" data-act="yaVerificado">Reintentar</button></p></div>`);
  }
  listenAvisos();
  if (!isAdmin) unsubs.push(F.onSnapshot(F.doc(db, 'permitidos', ME.email), snap => {
    if (!snap.exists()) { if (dirty.size) flush(); return showBlocked(u); }
    perfil = Object.assign({ nombre: perfil.nombre }, snap.data());
    if (abierto && !permitidosMios().includes(SPORT)) { if (dirty.size) flush(); abierto = false; toast('Ya no tienes acceso a ese cuaderno'); location.hash = 'inicio'; }
    if (['#inicio', ''].includes(location.hash) || location.hash.startsWith('#categorias')) render();
  }, e => console.warn('permisos', e.code)));
  nav.hidden = false; document.body.style.paddingBottom = '';
  location.hash = 'inicio'; render();
}

// ---------- inicio: deportes y categorías ----------
const permitidosMios = () => isAdmin ? Object.keys(ALL) : (perfil.cuadernos || []).filter(k => ALL[k]);
function homeLook() { setLook('#92153D', 'Mis cuadernos', 'Cuaderno del entrenador', 'home', 'logo.png'); }
const tile = (s, titulo, sub, attrs) => `<button class="tile" style="--c:${s.color}" ${attrs} data-keep><span class="tim">${icoHTML(s.img, s.icono)}</span><span class="tbd"><b>${esc(titulo)}</b><span>${esc(sub)}</span></span></button>`;
const ctile = (s, titulo, sub, attrs) => `<button class="ctile" style="--c:${s.color}" ${attrs} data-keep><b>${esc(titulo)}</b><span>${esc(sub)}</span></button>`;
V.inicio = () => {
  homeLook();
  const mios = permitidosMios();
  if (!mios.length) return `<h2>Mis cuadernos</h2><div class="empty">El administrador todavía no te ha dado acceso a ningún cuaderno. Cuando lo haga, aparecerán aquí.</div>`;
  const deps = Object.entries(SPORTS).filter(([, s]) => s.cats.some(k => mios.includes(k)));
  return `<h2>Mis cuadernos</h2><p>Elige el deporte.</p><div class="tiles">${deps.map(([d, s]) => { const n = s.cats.filter(k => mios.includes(k)).length; return tile(s, s.nombre, n === 1 ? ALL[s.cats.find(k => mios.includes(k))].sub : n + ' categorías', `data-act="dep" data-d="${d}"`); }).join('')}</div>`;
};
V.categorias = d => {
  const s = SPORTS[d]; if (!s) return V.inicio();
  setLook(s.color, s.nombre, 'Elige la categoría', s.icono, s.img, s.fondo);
  const mios = permitidosMios();
  return `<p><a href="#inicio">← Mis cuadernos</a></p><h2>Elige la categoría</h2><div class="ctiles">${s.cats.filter(k => mios.includes(k)).map(k => { const n = (LIB[k]?.sesiones || []).length; return ctile(s, ALL[k].sub, n ? n + ' sesiones registradas' : 'Sin sesiones todavía', `data-act="abrir" data-k="${k}"`); }).join('')}</div>`;
};
function abrir(k) {
  if (!permitidosMios().includes(k)) return toast('No tienes acceso a ese cuaderno');
  if (dirty.size) flush();
  setSport(k); S = LIB[k] = Object.assign(blank(), LIB[k] || {}); abierto = true;
  location.hash = 'plan';
}
Object.assign(ACTS, {
  dep(b) { const s = SPORTS[b.dataset.d], mios = permitidosMios(), cats = s.cats.filter(k => mios.includes(k)); if (cats.length === 1) abrir(cats[0]); else location.hash = 'categorias-' + b.dataset.d; },
  abrir(b) { abrir(b.dataset.k); }
});

// ---------- router ----------
function render() {
  if (!ME) return;
  const h = location.hash.slice(1) || 'plan';
  const [v, id] = h.includes('-') ? [h.slice(0, h.indexOf('-')), h.slice(h.indexOf('-') + 1)] : [h, null];
  cur = null;
  const libre = ['inicio', 'categorias', 'avisos', 'mas', 'admin'];
  if (!abierto && !viewing && !libre.includes(v)) { location.hash = 'inicio'; return; }
  if (!['inicio', 'categorias'].includes(v) && abierto && !viewing) setSport(SPORT); else if (!['inicio', 'categorias'].includes(v) && !viewing) homeLook();
  const fn = V[v] || V.plan;
  const keep = window.scrollY, same = render.last === h;
  const open = [...app.querySelectorAll('details[open]')].map(d => d.id);
  app.innerHTML = (viewing ? `<div class="note row" style="margin-top:0"><span class="grow">Estás viendo el cuaderno de <b>${esc(viewing.nombre || viewing.email)}</b> (solo lectura).</span><button data-act="salirVista" data-keep>Salir</button></div>` : '') + fn(id);
  open.forEach(i => { const d = document.getElementById(i); if (d) d.open = true; });
  if (v === 'sesion' || v === 'partido') cur = (v === 'sesion' ? S.sesiones : S.partidos).find(x => x.id === id) || null;
  if (viewing) app.querySelectorAll('input,textarea,select,button:not([data-keep])').forEach(e => { e.disabled = true; });
  const tab = { sesion: 'sesiones', partido: 'partidos', equipo: 'mas', lesiones: 'mas', referencia: 'mas', copia: 'mas', admin: 'mas', categorias: 'inicio' }[v] || v;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === tab));
  badge(); hbtnSync();
  if (v === 'sesion') pintaDibs();
  window.scrollTo(0, same ? keep : 0);
  render.last = h;
}
addEventListener('hashchange', render);
homeLook();
document.querySelector('header').addEventListener('click', () => { if (ME && !viewing && location.hash !== '#inicio') location.hash = 'inicio'; });
const hbtnSync = () => { const b = document.getElementById('hbtn'); if (b) b.hidden = !ME || !!viewing || !abierto || location.hash === '#inicio'; };
F.onAuthStateChanged(auth, boot);
}
if ('serviceWorker' in navigator) { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} }
