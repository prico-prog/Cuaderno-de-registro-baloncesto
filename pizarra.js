// Pizarra de ejercicios: dibuja sobre un campo (coordenadas lógicas: ancho 1000).
(() => {
  // Medidas en metros: [ancho total, alto total, margen] y función que dibuja las líneas.
  const CAMPOS = {
    baloncesto: { nombre: 'Baloncesto', m: [30, 17], fondo: '#DDA466', exterior: '#C98B4E', linea: '#fff' },
    futsal: { nombre: 'Fútbol sala', m: [43, 23], fondo: '#3E8E5A', exterior: '#2F7347', linea: '#fff' },
    voleibol: { nombre: 'Voleibol', m: [24, 15], fondo: '#E2813F', exterior: '#2F6DB5', linea: '#fff' },
    liso: { nombre: 'Campo liso', m: [30, 16], fondo: '#EFEBE4', exterior: '#D9D2C6', linea: '#8C8174' },
    piscina: { nombre: 'Piscina', m: [27, 14.5], fondo: '#56B7DE', exterior: '#E4E9EC', linea: '#1F5F8B' }
  };
  const W = 1000;
  const H = k => Math.round(W * CAMPOS[k].m[1] / CAMPOS[k].m[0]);

  function lineas(g, k) {
    const c = CAMPOS[k], [mw, mh] = c.m, s = W / mw, h = H(k);
    g.fillStyle = c.exterior; g.fillRect(0, 0, W, h);
    const P = (x, y) => [x * s, y * s];
    const rect = (x, y, w, hh) => g.strokeRect(x * s, y * s, w * s, hh * s);
    const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1 * s, y1 * s); g.lineTo(x2 * s, y2 * s); g.stroke(); };
    const arc = (x, y, r, a1, a2, ccw) => { g.beginPath(); g.arc(x * s, y * s, r * s, a1, a2, ccw); g.stroke(); };
    g.strokeStyle = c.linea; g.lineWidth = 4; g.lineCap = 'butt';
    if (k === 'baloncesto') {
      const ox = 1, oy = 1, L = 28, A = 15;
      g.fillStyle = c.fondo; g.fillRect(ox * s, oy * s, L * s, A * s);
      rect(ox, oy, L, A); line(ox + L / 2, oy, ox + L / 2, oy + A); arc(ox + L / 2, oy + A / 2, 1.8, 0, 7);
      for (const side of [0, 1]) {
        const bx = side ? ox + L - 1.575 : ox + 1.575, dir = side ? -1 : 1, cy = oy + A / 2, base = side ? ox + L : ox;
        g.fillStyle = '#ffffff22'; g.fillRect(Math.min(base, base + dir * 5.8) * s, (cy - 2.45) * s, 5.8 * s, 4.9 * s);
        g.strokeRect(Math.min(base, base + dir * 5.8) * s, (cy - 2.45) * s, 5.8 * s, 4.9 * s);
        arc(base + dir * 5.8, cy, 1.8, side ? Math.PI / 2 : -Math.PI / 2, side ? 3 * Math.PI / 2 : Math.PI / 2, false);
        const dx = Math.sqrt(6.75 ** 2 - 6.6 ** 2), a = Math.asin(6.6 / 6.75);
        line(base, oy + 0.9, bx + dir * dx, oy + 0.9); line(base, oy + A - 0.9, bx + dir * dx, oy + A - 0.9);
        if (side) arc(bx, cy, 6.75, Math.PI + a, Math.PI - a, true); else arc(bx, cy, 6.75, -a, a, false);
        g.lineWidth = 6; line(base + dir * 1.2, cy - 0.9, base + dir * 1.2, cy + 0.9); g.lineWidth = 4;
        g.strokeStyle = '#E0461B'; arc(bx, cy, 0.3, 0, 7); g.strokeStyle = c.linea;
      }
    } else if (k === 'futsal') {
      const ox = 1.5, oy = 1.5, L = 40, A = 20, cy = oy + A / 2;
      g.fillStyle = c.fondo; g.fillRect(ox * s, oy * s, L * s, A * s);
      rect(ox, oy, L, A); line(ox + L / 2, oy, ox + L / 2, oy + A); arc(ox + L / 2, cy, 3, 0, 7);
      g.fillStyle = c.linea; for (const [x, y] of [[ox + L / 2, cy], [ox + 6, cy], [ox + 10, cy], [ox + L - 6, cy], [ox + L - 10, cy]]) { g.beginPath(); g.arc(x * s, y * s, 5, 0, 7); g.fill(); }
      for (const side of [0, 1]) {
        const base = side ? ox + L : ox, dir = side ? -1 : 1;
        g.beginPath();
        if (!side) { g.arc(base * s, (cy - 1.5) * s, 6 * s, -Math.PI / 2, 0); g.lineTo((base + 6) * s, (cy + 1.5) * s); g.arc(base * s, (cy + 1.5) * s, 6 * s, 0, Math.PI / 2); }
        else { g.arc(base * s, (cy - 1.5) * s, 6 * s, -Math.PI / 2, Math.PI, true); g.lineTo((base - 6) * s, (cy + 1.5) * s); g.arc(base * s, (cy + 1.5) * s, 6 * s, Math.PI, Math.PI / 2, true); }
        g.stroke();
        g.lineWidth = 5; g.strokeRect(Math.min(base, base - dir * 0.9) * s, (cy - 1.5) * s, 0.9 * s, 3 * s); g.lineWidth = 4;
      }
    } else if (k === 'voleibol') {
      const ox = 3, oy = 3, L = 18, A = 9;
      g.fillStyle = c.fondo; g.fillRect(ox * s, oy * s, L * s, A * s);
      rect(ox, oy, L, A); line(ox + 6, oy, ox + 6, oy + A); line(ox + 12, oy, ox + 12, oy + A);
      g.lineWidth = 9; g.strokeStyle = '#1d1712'; line(ox + 9, oy - 0.6, ox + 9, oy + A + 0.6);
      g.fillStyle = '#1d1712'; for (const y of [oy - 0.6, oy + A + 0.6]) { g.beginPath(); g.arc((ox + 9) * s, y * s, 9, 0, 7); g.fill(); }
      g.lineWidth = 4; g.strokeStyle = c.linea;
    } else if (k === 'liso') {
      const ox = 1, oy = 1, L = 28, A = 14;
      g.fillStyle = c.fondo; g.fillRect(ox * s, oy * s, L * s, A * s); rect(ox, oy, L, A);
    } else if (k === 'piscina') {
      const ox = 1, oy = 1, L = 25, A = 12.5, n = 5, lw = A / n;
      g.fillStyle = c.fondo; g.fillRect(ox * s, oy * s, L * s, A * s);
      g.strokeStyle = '#1F5F8B'; g.lineWidth = 6;
      for (let i = 0; i < n; i++) { const y = oy + lw * i + lw / 2; line(ox + 2, y, ox + L - 2, y); line(ox + 1, y - 0.5, ox + 1, y + 0.5); line(ox + L - 1, y - 0.5, ox + L - 1, y + 0.5); }
      g.lineWidth = 4; g.setLineDash([14, 14]);
      for (let i = 1; i < n; i++) { const y = oy + lw * i; g.strokeStyle = '#ffffff'; line(ox, y, ox + L, y); g.strokeStyle = '#D3362D'; g.lineDashOffset = 14; line(ox, y, ox + L, y); g.lineDashOffset = 0; }
      g.setLineDash([]); g.strokeStyle = '#8A9AA5'; g.lineWidth = 6; rect(ox, oy, L, A);
      g.fillStyle = '#1F5F8B'; g.font = `600 ${Math.round(0.9 * s)}px Barlow, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i < n; i++) g.fillText(String(i + 1), (ox - 0.5) * s, (oy + lw * i + lw / 2) * s);
    }
  }

  const COLORES = { A: '#D3362D', B: '#1E5FB4' };
  function flecha(g, pts, color, disc) {
    if (pts.length < 4) return;
    g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(disc ? [16, 12] : []);
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); g.setLineDash([]);
    const n = pts.length, x = pts[n - 2], y = pts[n - 1];
    let j = n - 4; while (j > 0 && Math.hypot(x - pts[j], y - pts[j + 1]) < 20) j -= 2;
    const a = Math.atan2(y - pts[j + 1], x - pts[j]), L = 22;
    g.fillStyle = color; g.beginPath(); g.moveTo(x, y); g.lineTo(x - L * Math.cos(a - 0.45), y - L * Math.sin(a - 0.45)); g.lineTo(x - L * Math.cos(a + 0.45), y - L * Math.sin(a + 0.45)); g.closePath(); g.fill();
  }
  function item(g, it) {
    if (it.t === 'p') { if (it.pts.length < 4) { g.fillStyle = it.c; g.beginPath(); g.arc(it.pts[0], it.pts[1], 3, 0, 7); g.fill(); return; }
      g.strokeStyle = it.c; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(it.pts[0], it.pts[1]); for (let i = 2; i < it.pts.length; i += 2) g.lineTo(it.pts[i], it.pts[i + 1]); g.stroke(); }
    else if (it.t === 'a' || it.t === 'b') flecha(g, it.pts, it.t === 'a' ? '#1d1712' : '#5B3FA0', it.t === 'b');
    else if (it.t === 'A' || it.t === 'B') {
      g.fillStyle = COLORES[it.t]; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(it.x, it.y, 20, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = '700 22px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(it.n || ''), it.x, it.y + 1);
    } else if (it.t === 'o') {
      g.fillStyle = '#FFD23F'; g.strokeStyle = '#1d1712'; g.lineWidth = 3; g.beginPath(); g.arc(it.x, it.y, 11, 0, 7); g.fill(); g.stroke();
    } else if (it.t === 'c') {
      g.fillStyle = '#F07A1A'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(it.x, it.y - 18); g.lineTo(it.x + 15, it.y + 12); g.lineTo(it.x - 15, it.y + 12); g.closePath(); g.fill(); g.stroke();
    }
  }
  function draw(cv, campo, items) {
    if (!CAMPOS[campo]) campo = 'liso';
    const h = H(campo), cw = cv.clientWidth || 300, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(cw * h / W * dpr);
    const g = cv.getContext('2d'); g.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
    lineas(g, campo); for (const it of items || []) item(g, it);
  }

  // ---------- editor a pantalla completa ----------
  const HERR = [['p', '✏️', 'Lápiz'], ['a', '➜', 'Desplazamiento'], ['b', '⇢', 'Pase'], ['A', '🔴', 'Equipo A'], ['B', '🔵', 'Equipo B'], ['o', '🟡', 'Balón'], ['c', '🔺', 'Cono'], ['m', '✋', 'Mover'], ['x', '🧽', 'Borrar']];
  const LAPIZ = ['#1d1712', '#D3362D', '#1E5FB4', '#ffffff'];
  function abrir({ campo, items, titulo, soloLectura, onGuardar, onBorrar }) {
    let st = { campo: CAMPOS[campo] ? campo : 'liso', items: JSON.parse(JSON.stringify(items || [])) }, hist = [], tool = 'p', color = LAPIZ[0], cambiado = false;
    const ov = document.createElement('div'); ov.className = 'piz';
    ov.innerHTML = `<div class="piz-top"><b>${titulo || 'Dibujo'}</b>
      ${soloLectura ? '' : `<select aria-label="Campo">${Object.entries(CAMPOS).map(([k, c]) => `<option value="${k}" ${k === st.campo ? 'selected' : ''}>${c.nombre}</option>`).join('')}</select>`}
      <button type="button" data-p="cerrar" class="pri">${soloLectura ? 'Cerrar' : 'Guardar'}</button></div>
      <div class="piz-area"><canvas></canvas></div>
      ${soloLectura ? '' : `<div class="piz-tools">${HERR.map(([k, e, n]) => `<button type="button" data-t="${k}" aria-label="${n}" title="${n}"><span>${e}</span><small>${n}</small></button>`).join('')}</div>
      <div class="piz-tools piz-sub"><span class="piz-col">${LAPIZ.map(c => `<button type="button" data-c="${c}" aria-label="Color" style="background:${c}"></button>`).join('')}</span>
      <button type="button" data-p="undo">↶ Deshacer</button><button type="button" data-p="vaciar">Vaciar</button>${onBorrar ? '<button type="button" data-p="borrar" class="del">Borrar dibujo</button>' : ''}</div>`}`;
    document.body.appendChild(ov); document.body.style.overflow = 'hidden';
    const cv = ov.querySelector('canvas'), area = ov.querySelector('.piz-area');
    const fit = () => { const h = H(st.campo), aw = area.clientWidth - 8, ah = area.clientHeight - 8, w = Math.max(200, Math.min(aw, ah * W / h)); cv.style.width = w + 'px'; cv.style.height = (w * h / W) + 'px'; draw(cv, st.campo, st.items); };
    const pintaUI = () => { ov.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tool)); ov.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === color)); const pc = ov.querySelector('.piz-col'); if (pc) pc.style.visibility = tool === 'p' ? 'visible' : 'hidden'; };
    const snap = () => { hist.push(JSON.stringify(st.items)); if (hist.length > 60) hist.shift(); cambiado = true; };
    const cerrar = () => { removeEventListener('resize', fit); ov.remove(); document.body.style.overflow = ''; };
    fit(); pintaUI(); addEventListener('resize', fit);
    const sel = ov.querySelector('select'); if (sel) sel.onchange = () => { snap(); st.campo = sel.value; fit(); };
    ov.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), p = e.target.closest('[data-p]');
      if (t) { tool = t.dataset.t; pintaUI(); }
      if (c) { color = c.dataset.c; pintaUI(); }
      if (!p) return;
      const a = p.dataset.p;
      if (a === 'cerrar') { if (!soloLectura && cambiado) onGuardar && onGuardar(st.campo, st.items); cerrar(); }
      else if (a === 'undo') { if (hist.length) { st.items = JSON.parse(hist.pop()); draw(cv, st.campo, st.items); } }
      else if (a === 'vaciar') { if (st.items.length) { snap(); st.items = []; draw(cv, st.campo, st.items); } }
      else if (a === 'borrar') { if (p.dataset.sure !== '1') { p.dataset.sure = '1'; p.textContent = '¿Seguro?'; return; } onBorrar(); cerrar(); }
    });
    if (soloLectura) return;
    const pos = e => { const r = cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * W / r.width), Math.round((e.clientY - r.top) * W / r.width)]; };
    const cerca = (x, y) => { for (let i = st.items.length - 1; i >= 0; i--) { const it = st.items[i];
      if ('x' in it) { if (Math.hypot(it.x - x, it.y - y) < 32) return i; }
      else for (let j = 0; j < it.pts.length; j += 2) if (Math.hypot(it.pts[j] - x, it.pts[j + 1] - y) < 22) return i; } return -1; };
    let cur = null, mov = -1, ult = null;
    cv.addEventListener('pointerdown', e => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e);
      if ('pab'.includes(tool)) { snap(); cur = { t: tool, pts: [x, y] }; if (tool === 'p') cur.c = color; st.items.push(cur); draw(cv, st.campo, st.items); }
      else if ('ABoc'.includes(tool)) { snap(); const it = { t: tool, x, y }; if (tool === 'A' || tool === 'B') it.n = st.items.filter(i => i.t === tool).length + 1; st.items.push(it); draw(cv, st.campo, st.items); }
      else if (tool === 'm') { mov = cerca(x, y); if (mov >= 0) { snap(); ult = [x, y]; } }
      else if (tool === 'x') { const i = cerca(x, y); if (i >= 0) { snap(); st.items.splice(i, 1); draw(cv, st.campo, st.items); } }
    });
    cv.addEventListener('pointermove', e => {
      if (cur) { const [x, y] = pos(e), n = cur.pts.length; if (Math.hypot(x - cur.pts[n - 2], y - cur.pts[n - 1]) >= 6) { cur.pts.push(x, y); draw(cv, st.campo, st.items); } }
      else if (mov >= 0) { const [x, y] = pos(e), it = st.items[mov], dx = x - ult[0], dy = y - ult[1]; ult = [x, y];
        if ('x' in it) { it.x += dx; it.y += dy; } else for (let j = 0; j < it.pts.length; j += 2) { it.pts[j] += dx; it.pts[j + 1] += dy; }
        draw(cv, st.campo, st.items); }
    });
    const fin = () => { if (cur && (cur.t === 'a' || cur.t === 'b') && cur.pts.length < 6) { st.items.pop(); hist.pop(); draw(cv, st.campo, st.items); } cur = null; mov = -1; };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  }
  window.Pizarra = { CAMPOS, draw, abrir };
})();
