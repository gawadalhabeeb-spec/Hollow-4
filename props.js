/* In-world objects, drawn in code on the pixel grid. */
'use strict';
const Props = (() => {
  const F = 180;
  let c;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const box = (x, y, w, h, col, hi = '#ffffff22', lo = '#00000066') => { R(x, y, w, h, col); R(x, y, w, 1, hi); R(x, y, 1, h, hi); R(x, y + h - 1, w, 1, lo); R(x + w - 1, y, 1, h, lo); };
  const glow = (x, y, r, col) => { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const text = (str, x, y, col, size = 8, align = 'center') => { c.fillStyle = col; c.font = `bold ${size}px ui-monospace,Menlo,monospace`; c.textAlign = align; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillText(str, Math.round(x), Math.round(y)); };
  const stripes = (x, y, w, h) => { R(x, y, w, h, '#c99b2e'); for (let i = 0; i < w; i += 8) R(x + i + 4, y, 4, h, '#1d1a14'); };

  function solid(ctx, s, G) {
    c = ctx;
    const { x, y, w, h } = s;
    switch (s.kind) {
      case 'crate': box(x, y, w, h, '#6b4d34'); box(x + 2, y + 2, w - 4, h - 4, '#7d5b3d'); for (let i = 3; i < Math.min(w, h) - 3; i++) { R(x + i, y + i, 2, 1, '#54391f'); } break;
      case 'ice': box(x, y, w, h, '#6fb4e0', '#eafaff', '#2a5f8a'); R(x + 3, y + 3, 2, h - 8, '#bfe6ff'); R(x + 7, y + 5, 1, h - 12, '#bfe6ff'); R(x, y - 2, w, 3, '#eef9ff'); break;
      case 'car': {
        const b = y + h, col = s.col || '#5a2f3c';
        c.fillStyle = col; c.beginPath(); c.moveTo(x, b - 6); c.lineTo(x + 2, y + 11); c.lineTo(x + 15, y + 9); c.lineTo(x + 24, y); c.lineTo(x + w - 20, y); c.lineTo(x + w - 9, y + 9); c.lineTo(x + w - 1, y + 12); c.lineTo(x + w, b - 6); c.fill();
        R(x + 26, y + 3, (w - 50) / 2, 8, '#152038'); R(x + 29 + (w - 50) / 2, y + 3, (w - 50) / 2, 8, '#152038'); R(x + 30, y + 4, 2, 6, '#5a7aa8');
        R(x, b - 9, w, 4, '#201b26'); R(x + 1, y + 13, 4, 3, '#e8d6a0'); R(x + w - 5, y + 14, 4, 3, '#a8323c');
        for (const wx of [x + 14, x + w - 14]) { c.fillStyle = '#0b0a10'; c.beginPath(); c.arc(wx, b - 6, 6.5, 0, 7); c.fill(); R(wx - 2, b - 8, 4, 4, '#454a58'); }
        break;
      }
      case 'gate': {
        box(x - 3, y - 6, w + 6, 7, '#39415a'); stripes(x - 3, y - 4, w + 6, 3);
        for (let i = 1; i < w - 1; i += 5) box(x + i, y, 3, h, '#4c566f');
        R(x, y + h * .5, w, 3, '#39415a');
        if (s.electric) for (let i = 0; i < 4; i++) { const yy = y + ((G.T * 90 + i * 37) % h); R(x + (Math.random() * w | 0), yy, 3, 1, '#9fe8ff'); }
        break;
      }
      case 'frozendoor': box(x, y, w, h, '#4a7aa6', '#cfeeff'); for (let j = 8; j < h; j += 14) R(x + 2, y + j, w - 4, 2, '#2f5a86'); R(x - 2, y - 5, w + 4, 6, '#dff2ff'); for (let i = 1; i < w; i += 4) R(x + i, y + 1, 1, 3 + (i * 7) % 9, '#eafaff'); break;
      case 'beam': {
        // hanging obstruction: crouch underneath
        for (const dx of [8, w - 12]) { R(x + dx, 22, 4, y - 22, '#1a1f2e'); R(x + dx, 22, 1, y - 22, '#3a4560'); for (let j = 30; j < y; j += 14) R(x + dx - 1, j, 6, 2, '#2b3143'); }
        box(x, y, w, h, '#2b3143');
        for (let i = 4; i < w - 4; i += 12) box(x + i, y + 8, 8, h - 20, '#232838');
        stripes(x, y + h - 6, w, 6);
        break;
      }
      case 'block': box(x, y, w, h, '#343b50'); box(x + 3, y + 3, w - 6, h - 6, '#2a3044'); R(x, y, w, 2, '#6d7894'); break;
    }
  }

  function platform(ctx, p, G) {
    c = ctx;
    const { x, y, w } = p;
    if (p.kind === 'ice') { box(x, y, w, 7, '#74b8e4', '#f0fbff', '#2a5f8a'); for (let i = 2; i < w; i += 7) R(x + i, y + 7, 2, 2 + (i * 5) % 6, '#bfe6ff'); return; }
    if (p.kind === 'mover') { box(x, y, w, 7, '#4a5572', '#aab8d8'); stripes(x + 2, y + 3, w - 4, 2); R(x + 4, y + 7, 3, 3, '#202638'); R(x + w - 7, y + 7, 3, 3, '#202638'); glow(x + w / 2, y + 9, 10, 'rgba(111,216,255,.35)'); return; }
    box(x, y, w, 5, '#505a74', '#9aa6c4');
    for (let i = 3; i < w - 2; i += 6) R(x + i, y + 2, 3, 2, '#1b2030');
    for (const sx of [x + 3, x + w - 5]) R(sx, y - 34 < 26 ? 26 : y - 34, 1, y - 34 < 26 ? y - 26 : 34, '#2b3246');
  }

  /* ---------- object drawers: (ctx, obj, G) ---------- */
  const D = {
    radio: (ctx, o) => { c = ctx; box(o.x - 7, F - 8, 14, 8, '#7a5a3c'); R(o.x - 5, F - 6, 6, 4, '#2a2018'); R(o.x + 3, F - 6, 2, 2, '#ffcc66'); R(o.x + 4, F - 16, 1, 8, '#b8c0c8'); },
    card: (ctx, o) => { c = ctx; const y = o.fy != null ? o.fy : F; R(o.x - 4, y - 3, 8, 3, '#d8dde8'); R(o.x - 3, y - 2, 2, 2, '#c98a5a'); R(o.x, y - 2, 3, 1, '#39496a'); },
    paper: (ctx, o) => { c = ctx; const y = o.fy != null ? o.fy : F; R(o.x - 4, y - 2, 8, 2, '#e6dfc8'); R(o.x - 2, y - 3, 5, 1, '#cfc7ac'); },
    pinned: (ctx, o) => { c = ctx; const y = o.sparkY || F - 40; R(o.x - 5, y - 6, 10, 12, '#e0d8bc'); R(o.x - 1, y - 7, 2, 2, '#c0404a'); for (let i = -3; i < 5; i += 2) R(o.x - 3, y + i, 6, 1, '#8a8270'); },
    clock: (ctx, o) => { c = ctx; const x = o.x, y = 92; c.fillStyle = '#20252f'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.fillStyle = '#d8d2bc'; c.beginPath(); c.arc(x, y, 11.5, 0, 7); c.fill(); for (let k = 0; k < 12; k++) R(x + Math.sin(k / 6 * Math.PI) * 9.5, y - Math.cos(k / 6 * Math.PI) * 9.5, 1, 1, '#333'); c.strokeStyle = '#15151c'; c.lineWidth = 1.5; const h = (3 + 17 / 60) / 12 * Math.PI * 2, m = 17 / 60 * Math.PI * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(h) * 6, y - Math.cos(h) * 6); c.moveTo(x, y); c.lineTo(x + Math.sin(m) * 9, y - Math.cos(m) * 9); c.stroke(); R(x, y - 30, 1, 17, '#20252f'); },
    board: (lines) => (ctx, o) => { c = ctx; const x = o.x; box(x - 42, 70, 84, 34, '#0d1017'); R(x - 30, 40, 1, 30, '#222836'); R(x + 30, 40, 1, 30, '#222836'); lines.forEach((l, i) => text(l, x, 78 + i * 10, '#ffb04a', 8)); },
    flashlight: (ctx, o) => { c = ctx; const y = o.fy != null ? o.fy : F; R(o.x - 5, y - 4, 8, 4, '#c9ced8'); R(o.x + 3, y - 5, 3, 6, '#8a93a6'); },
    locker: (ctx, o, G) => { c = ctx; const x = o.x; box(x - 11, F - 46, 22, 46, '#46526c'); R(x - 1, F - 44, 1, 42, '#232a3c'); for (let j = 0; j < 4; j++) { R(x - 8, F - 41 + j * 3, 5, 1, '#1a2030'); R(x + 3, F - 41 + j * 3, 5, 1, '#1a2030'); } R(x - 4, F - 22, 2, 4, '#aab4c8'); R(x + 2, F - 22, 2, 4, '#aab4c8'); if (G.P.hidden === o) { R(x - 6, F - 36, 12, 3, '#05070c'); const b = Math.sin(G.T * 2) > -.9; if (b) { R(x - 4, F - 35, 2, 1, '#e8f0ff'); R(x + 2, F - 35, 2, 1, '#e8f0ff'); } } },
    cover: (ctx, o) => { c = ctx; box(o.x - 16, F - 24, 32, 24, '#39425a'); box(o.x - 13, F - 21, 26, 8, '#2b3348'); box(o.x - 13, F - 11, 26, 8, '#2b3348'); R(o.x - 3, F - 18, 6, 2, '#98a4bc'); R(o.x - 3, F - 8, 6, 2, '#98a4bc'); R(o.x - 16, F - 25, 32, 1, '#cfe2ff55'); },
    door: (opts = {}) => (ctx, o, G) => {
      c = ctx; const x = o.x, col = opts.col || '#3b4360', open = opts.open && opts.open(G.S);
      box(x - 17, F - 52, 34, 52, '#22283a');
      if (open) { R(x - 13, F - 48, 26, 48, '#04060b'); R(x - 13, F - 48, 4, 48, col); }
      else { box(x - 13, F - 48, 26, 48, col); box(x - 9, F - 43, 18, 14, '#151b2c'); R(x + 6, F - 24, 3, 5, '#c8d0e0'); }
      R(x - 4, F - 57, 8, 3, open ? '#4dffb0' : '#ff4a5e'); glow(x, F - 56, 10, open ? 'rgba(60,255,170,.45)' : 'rgba(255,60,80,.4)');
      if (opts.label) { box(x - 24, F - 70, 48, 11, '#0c0f18'); text(opts.label, x, F - 64, opts.labelCol || '#9fd8ff', 7); }
    },
    keypad: (ctx, o) => { c = ctx; box(o.x - 5, F - 34, 10, 13, '#1c2234'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) R(o.x - 3 + i * 3, F - 29 + j * 3, 2, 2, '#8c98b4'); R(o.x - 3, F - 32, 6, 2, '#ff5a6a'); },
    terminal: (col = '#58e0c0') => (ctx, o, G) => { c = ctx; const x = o.x, y = o.fy != null ? o.fy : F; box(x - 11, y - 34, 22, 17, '#1a2030'); R(x - 8, y - 31, 16, 11, '#07131a'); for (let j = 0; j < 4; j++) R(x - 6, y - 29 + j * 2.5, 4 + ((j * 7 + (G.T * 3 | 0)) % 9), 1, col); box(x - 3, y - 17, 6, 17, '#2a3246'); R(x - 9, y - 2, 18, 2, '#39435c'); glow(x, y - 26, 20, 'rgba(70,220,200,.18)'); },
    recorder: (ctx, o, G) => { c = ctx; const y = o.fy != null ? o.fy : F; box(o.x - 9, y - 11, 18, 11, '#3a3f4e'); for (const dx of [-4, 4]) { c.fillStyle = '#c9ced8'; c.beginPath(); c.arc(o.x + dx, y - 7, 2.6, 0, 7); c.fill(); R(o.x + dx, y - 8, 1, 2, '#333'); } R(o.x - 2, y - 2, 4, 1, (G.T * 2 | 0) % 2 ? '#ff4a5e' : '#5a1a22'); },
    table: (item) => (ctx, o, G) => { c = ctx; R(o.x - 14, F - 20, 28, 3, '#7a5a3e'); R(o.x - 12, F - 17, 2, 17, '#523a28'); R(o.x + 10, F - 17, 2, 17, '#523a28'); item && item(ctx, { ...o, fy: F - 20 }, G); },
    tape: (ctx, o) => { c = ctx; const y = o.fy != null ? o.fy : F; box(o.x - 5, y - 6, 10, 6, '#20242f'); R(o.x - 3, y - 5, 6, 2, '#d8c890'); R(o.x - 3, y - 2, 2, 1, '#888'); R(o.x + 1, y - 2, 2, 1, '#888'); },
    frame: (ctx, o) => { c = ctx; const y = o.fy != null ? o.fy : F; box(o.x - 6, y - 11, 12, 11, '#9a7a48'); R(o.x - 4, y - 9, 8, 7, '#b9a98a'); for (const d of [-3, 0, 2]) { R(o.x + d, y - 7, 2, 2, '#4a3a30'); R(o.x + d, y - 5, 2, 3, '#4a3a30'); } },
    news: (ctx, o) => { c = ctx; R(o.x - 7, F - 4, 14, 4, '#cfc8b4'); R(o.x - 5, F - 3, 10, 1, '#444'); R(o.x - 5, F - 1, 7, 1, '#888'); R(o.x + 8, F - 2, 5, 2, '#b8b19e'); },
    drawer: (ctx, o) => { c = ctx; box(o.x - 14, F - 28, 28, 28, '#5a4636'); for (let j = 0; j < 2; j++) { box(o.x - 11, F - 25 + j * 12, 22, 10, '#4a3829'); R(o.x - 3, F - 21 + j * 12, 6, 2, '#c8b080'); } },
    lever: (on) => (ctx, o, G) => { c = ctx; const y = o.fy != null ? o.fy : F, up = on(G.S); box(o.x - 7, y - 22, 14, 18, '#2c3448'); R(o.x - 1, y - (up ? 28 : 14), 2, 14, '#c8d0e0'); R(o.x - 3, y - (up ? 30 : 4), 6, 5, up ? '#4dffb0' : '#ff5a5a'); },
    generator: (name, col, on) => (ctx, o, G) => {
      c = ctx; const x = o.x, y = o.fy != null ? o.fy : F, run = on(G.S), j = run ? Math.round(Math.sin(G.T * 40)) : 0;
      box(x - 19, y - 30 + j, 38, 28 - j, '#39435a'); box(x - 15, y - 26 + j, 17, 19, '#1a2030');
      for (let i = 0; i < 4; i++) R(x - 13 + i * 4, y - 24 + j, 2, 15, run ? '#6a7694' : '#343d55');
      R(x + 5, y - 26 + j, 10, 6, col); R(x + 6, y - 16 + j, 8, 8, '#10141f'); R(x + 8, y - 14 + j, 4, 4, run ? '#4dffb0' : '#ff4a5e');
      R(x - 21, y - 2, 42, 2, '#20263a');
      if (run) glow(x + 10, y - 12, 18, 'rgba(80,255,180,.35)');
      if (name) { box(x - 16, y - 44, 32, 11, '#0c0f18'); text(name, x, y - 38, col, 7); }
    },
    elevator: (on) => (ctx, o, G) => { c = ctx; const x = o.x, p = on(G.S); box(x - 24, F - 62, 48, 62, '#465069'); box(x - 19, F - 56, 18, 56, '#2a3145'); box(x + 1, F - 56, 18, 56, '#2a3145'); R(x - 1, F - 56, 2, 56, p ? '#ffd27a' : '#0a0c14'); box(x - 10, F - 72, 20, 8, '#0c0f18'); for (let i = 0; i < 3; i++) R(x - 7 + i * 6, F - 69, 3, 3, i < p ? '#4dffb0' : '#4a1c24'); if (p >= 3) glow(x, F - 30, 30, 'rgba(255,200,120,.2)'); },
    camera: (ctx, o, G) => { c = ctx; const x = o.x, y = o.cy || 88, a = Math.atan2((G.P.y - 24) - y, G.P.x - x); const near = Math.abs(G.P.x - x) < 150; const ang = near ? a : Math.PI / 2 + Math.sin(G.T * .7 + x) * .9; R(x - 1, y - 14, 2, 12, '#3a4156'); c.save(); c.translate(x, y); c.rotate(ang); box(-6, -4, 13, 8, '#6a738c'); R(7, -2, 3, 4, '#14161f'); c.restore(); R(x - 1, y - 6, 2, 2, near ? '#ff3048' : '#661420'); if (near) glow(x, y - 5, 9, 'rgba(255,40,70,.6)'); },
    screen: (l1, l2) => (ctx, o, G) => { c = ctx; const x = o.x, y = o.sy || 78, f = Math.sin(G.T * 13 + x) > .92; box(x - 30, y - 18, 60, 34, '#171b28'); R(x - 27, y - 15, 54, 28, f ? '#1a4a60' : '#0b2a3c'); for (let j = 0; j < 7; j++) R(x - 27, y - 15 + j * 4, 54, 1, '#ffffff0d'); text(l1, x + (f ? 2 : 0), y - 6, '#7fe8ff', 8); text(l2, x - (f ? 2 : 0), y + 6, '#cfefff', 9); glow(x, y, 40, 'rgba(60,170,230,.14)'); R(x - 1, y + 16, 2, F - y - 16, '#1c2130'); },
    wallText: (lines, col, y = 96, size = 9) => (ctx, o) => { c = ctx; lines.forEach((l, i) => { text(l, o.x + 1, y + i * 13 + 1, '#00000088', size); text(l, o.x, y + i * 13, col, size); R(o.x - 30 + i * 17, y + i * 13 + 4, 1, 3 + i * 2, col); }); },
    portal: (col) => (ctx, o, G) => {
      c = ctx; const x = o.x, y = 112, k = o.k == null ? 1 : o.k; if (k <= 0) return;
      glow(x, y, 110 * k, col === 'blue' ? 'rgba(40,140,255,.55)' : 'rgba(140,220,255,.5)');
      for (let i = 0; i < 6; i++) { c.strokeStyle = ['#e8fbff', '#9fe0ff', '#5ab8ff', '#3a7ae0', '#2a50b0', '#1a2f70'][i]; c.lineWidth = 2; c.beginPath(); const rx = (40 - i * 5) * k, ry = (66 - i * 9) * k; for (let a = 0; a <= 6.3; a += .2) { const w = 1 + Math.sin(a * 5 + G.T * (3 + i)) * .07; const px = x + Math.cos(a) * rx * w, py = y + Math.sin(a) * ry * w; a ? c.lineTo(Math.round(px), Math.round(py)) : c.moveTo(Math.round(px), Math.round(py)); } c.stroke(); }
      for (let i = 0; i < 24; i++) { const t = (G.T * .5 + i / 24) % 1, a = i * 2.4 + G.T; R(x + Math.cos(a) * 58 * (1 - t) * k, y + Math.sin(a) * 76 * (1 - t) * k, 2, 2, '#dff6ff'); }
    },
    console: (ctx, o, G) => { c = ctx; const x = o.x; box(x - 34, F - 30, 68, 30, '#323a54'); c.fillStyle = '#424c6c'; c.beginPath(); c.moveTo(x - 34, F - 30); c.lineTo(x - 26, F - 42); c.lineTo(x + 26, F - 42); c.lineTo(x + 34, F - 30); c.fill(); for (let i = 0; i < 18; i++) R(x - 25 + (i % 9) * 6, F - 39 + (i / 9 | 0) * 5, 3, 2, ['#ff5470', '#3fd0ff', '#ffd060', '#4dffb0'][(i + (G.T * 4 | 0)) % 4]); box(x - 18, F - 66, 36, 22, '#141a2a'); R(x - 15, F - 63, 30, 16, '#0a2a3c'); for (let j = 0; j < 4; j++) R(x - 12, F - 60 + j * 4, 8 + (j * 11 + (G.T * 2 | 0)) % 14, 1, '#6fd8ff'); },
    projector: (ctx, o, G) => { c = ctx; const x = o.x; box(x - 12, F - 14, 24, 14, '#2c4270'); box(x - 7, F - 19, 14, 5, '#41609a'); R(x - 4, F - 20, 8, 2, '#bfe4ff'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .12 + .05 * Math.sin(G.T * 9 + x); c.fillStyle = '#4a90ff'; c.beginPath(); c.moveTo(x - 4, F - 20); c.lineTo(x - 24, F - 74); c.lineTo(x + 24, F - 74); c.lineTo(x + 4, F - 20); c.fill(); c.restore(); },
    glassWall: (ctx, o) => { c = ctx; const x = o.x; c.fillStyle = 'rgba(150,200,255,.10)'; c.fillRect(x - 80, 40, 160, 140); for (const dx of [-80, -27, 26, 78]) box(x + dx, 40, 3, 140, '#5a82bc'); box(x - 82, 36, 165, 5, '#6a92cc'); c.strokeStyle = 'rgba(220,240,255,.28)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 66, 120); c.lineTo(x - 40, 52); c.moveTo(x + 40, 160); c.lineTo(x + 70, 82); c.stroke(); },
    exitArrow: (ctx, o, G) => { c = ctx; const a = .5 + .5 * Math.sin(G.T * 4); c.globalAlpha = .4 + a * .5; for (let i = 0; i < 4; i++) { R(o.x + i * 2 * (o.dir || 1), F - 30 - (3 - i), 2, (3 - i) * 2 + 2, '#9fe8ff'); } c.globalAlpha = 1; },
  };

  return { solid, platform, D, text: (ctx, ...a) => { c = ctx; text(...a); }, glow: (ctx, ...a) => { c = ctx; glow(...a); } };
})();
