/* THE HOLLOW SIGNAL — engine: loop, input, physics, rendering, saving. */
'use strict';
const Game = (() => {
  const H = 216, FLOOR = 180, FR = 48;
  const areas = {}, DOCS = {}, ITEMS = {};
  const SAVE = 'hollow_signal_save', PREF = 'hollow_signal_prefs', DONE = 'hollow_signal_unlocked';
  const ROWS = { idle: 0, walk: 1, run: 2, jump: 3, fall: 4, land: 5, interact: 6, door: 7, pickup: 8, flash_idle: 9, flash_walk: 10, radio: 11, hide: 12, crouch: 13, slide: 14, wake: 15 };
  const COUNT = { idle: 4, walk: 8, run: 8, jump: 2, fall: 2, land: 2, interact: 3, door: 4, pickup: 4, flash_idle: 2, flash_walk: 8, radio: 4, hide: 2, crouch: 4, slide: 2, wake: 6 };

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const prefs = Object.assign({ music: .7, sfx: .8, voice: true, shake: true }, store.get(PREF));
  const savePrefs = () => store.set(PREF, prefs);

  let cv, ctx, maskCv, maskCx, fogCv, VW = 384;
  const img = {};
  let S = null, A = null, mode = 'boot', paused = false, T = 0;
  let cine = 0, dying = false, busy = false, camX = 0, camPan = null, fx = { flicker: 0, shake: 0, shakeAmt: 0, glitch: 0 };
  let timers = [], particles = [], drops = [], ghosts = [], anims = [], running = new Set(), token = 0;
  const P = { x: 100, y: FLOOR, vx: 0, vy: 0, face: 1, ground: true, crouch: false, hidden: null, act: null, land: 0, coyote: 0, buffer: 0, dist: 0, step: -1, breath: 0, pose: null };

  /* ---------- input ---------- */
  const keys = {}; const stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 }; let touchJump = false, touchCrouch = false;
  const inp = () => {
    const l = keys.ArrowLeft || keys.KeyA || stick.x < -.22, r = keys.ArrowRight || keys.KeyD || stick.x > .22;
    return {
      dir: (r ? 1 : 0) - (l ? 1 : 0),
      run: keys.ShiftLeft || keys.ShiftRight || Math.abs(stick.x) > .82,
      down: keys.ArrowDown || keys.KeyS || touchCrouch || stick.y > .7,
      jumpHeld: keys.Space || keys.KeyW || keys.ArrowUp || touchJump,
    };
  };
  function pressJump() { P.buffer = .13; }
  function pressUse() {
    if (UI.modal) return;
    if (cine) { UI.advance(); return; }
    if (mode !== 'play' || paused || dying) return;
    if (P.hidden) { unhide(); return; }
    const o = target();
    if (o) use(o); else UI.advance();
  }
  function onKey(e) {
    if (e.type === 'keyup') { keys[e.code] = false; return; }
    Sound.init();
    if (UI.modal) {
      if (e.code === 'Escape' && !UI.modal.sticky) UI.close();
      else if (UI.modal.key) UI.modal.key(e.key);
      return;
    }
    if (mode !== 'play') return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (['Space', 'KeyW', 'ArrowUp'].includes(e.code)) { if (cine) UI.advance(); else pressJump(); }
    else if (e.code === 'KeyE' || e.code === 'Enter') pressUse();
    else if (e.code === 'Escape' || e.code === 'KeyP') pauseMenu();
    else if (e.code === 'KeyF') dockAct('light');
    else if (e.code === 'KeyR') dockAct('radio');
    else if (e.code === 'KeyI') dockAct('bag');
    else if (e.code === 'KeyJ') dockAct('docs');
  }
  function bindTouch() {
    const st = UI.$('#stick'), knob = st.firstElementChild;
    const move = e => {
      const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2 - 14;
      let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R; const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      stick.x = dx; stick.y = dy; knob.style.transform = `translate(${dx * R}px,${dy * R}px)`;
      st.classList.toggle('run', Math.abs(dx) > .82);
    };
    const end = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; st.classList.remove('run'); };
    st.addEventListener('pointerdown', e => { Sound.init(); stick.id = e.pointerId; st.setPointerCapture(e.pointerId); move(e); e.preventDefault(); });
    st.addEventListener('pointermove', e => { if (e.pointerId === stick.id) move(e); });
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    const hold = (id, down, up) => {
      const b = UI.$(id);
      b.addEventListener('pointerdown', e => { e.preventDefault(); Sound.init(); b.setPointerCapture(e.pointerId); b.classList.add('down'); down(); });
      const off = () => { b.classList.remove('down'); up && up(); };
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    };
    hold('#padJump', () => { touchJump = true; pressJump(); }, () => touchJump = false);
    hold('#padCrouch', () => touchCrouch = true, () => touchCrouch = false);
    hold('#padUse', () => pressUse());
  }

  /* ---------- boot & assets ---------- */
  const loadImg = name => img[name] || (img[name] = new Promise(res => {
    const i = new Image(); i.onload = () => { img[name].el = i; res(i); }; i.onerror = () => res(null);
    i.src = (window.ASSETS && window.ASSETS[name]) || name + '.png';
  }));
  const pic = name => img[name] && img[name].el;
  const loadArea = a => Promise.all(['far', 'back', 'main', 'front'].map(l => loadImg(`bg_${a.bg}_${l}`)));

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const aspect = w / Math.max(1, h);
    VW = Math.round(Math.max(320, Math.min(480, H * aspect)));
    cv.width = VW; cv.height = H; maskCv.width = VW; maskCv.height = H;
    const k = Math.min(w / VW, h / H);
    cv.style.width = Math.round(VW * k) + 'px'; cv.style.height = Math.round(H * k) + 'px';
    ctx.imageSmoothingEnabled = false;
  }

  function makeFog() {
    fogCv = document.createElement('canvas'); fogCv.width = 512; fogCv.height = 120;
    const g = fogCv.getContext('2d');
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 512, y = 30 + rnd() * 70, r = 20 + rnd() * 40;
      for (const ox of [-512, 0, 512]) {
        const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
        gr.addColorStop(0, 'rgba(190,205,240,0.10)'); gr.addColorStop(1, 'rgba(190,205,240,0)');
        g.fillStyle = gr; g.fillRect(x + ox - r, y - r, r * 2, r * 2);
      }
    }
  }

  async function boot() {
    cv = UI.$('#screen'); ctx = cv.getContext('2d');
    maskCv = document.createElement('canvas'); maskCx = maskCv.getContext('2d');
    Object.assign(Sound.vol, { music: prefs.music, sfx: prefs.sfx, voice: prefs.voice });
    resize(); makeFog();
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; stick.x = stick.y = 0; touchJump = touchCrouch = false; });
    window.addEventListener('pointerdown', () => Sound.init(), { capture: true });
    if (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) document.body.classList.add('touch');
    bindTouch();
    UI.$('#dialog').addEventListener('click', () => UI.advance());
    cv.addEventListener('pointerdown', () => { if (cine) UI.advance(); });
    UI.$('#btnPause').onclick = () => pauseMenu();
    document.querySelectorAll('#dock button').forEach(b => b.onclick = () => dockAct(b.dataset.act));
    UI.$('#btnFull').onclick = () => fullscreen();
    UI.$('#btnAnyway').onclick = () => document.body.classList.add('anyway');
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !UI.modal && !cine) pauseMenu(); });
    await Promise.all(['elliot', 'elliot09', 'npc', ...['far', 'back', 'main', 'front'].map(l => 'bg_street_' + l)].map(loadImg));
    for (const k in areas) loadArea(areas[k]);
    if ('serviceWorker' in navigator && !window.ASSETS && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
    showTitle();
    let last = performance.now(), acc = 0;
    const frame = now => {
      acc += Math.min(.1, (now - last) / 1000); last = now;
      while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; }
      render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function fullscreen() {
    const d = document.documentElement;
    const p = d.requestFullscreen ? d.requestFullscreen() : null;
    if (p) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
  }
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
  function install() {
    if (installEvt) { installEvt.prompt(); installEvt = null; return; }
    UI.open(s => {
      s.append(UI.el('h3', '', 'تثبيت اللعبة كتطبيق'));
      s.append(UI.el('p', '', 'أندرويد (Chrome): افتح قائمة ⋮ ثم اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'));
      s.append(UI.el('p', '', 'آيفون (Safari): زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».'));
      s.append(UI.el('p', 'dim', 'التثبيت يعمل بعد رفع الملفات على GitHub Pages (رابط https). بعد أول فتح تعمل اللعبة بدون إنترنت.'));
    });
  }

  /* ---------- menus ---------- */
  function showTitle() {
    mode = 'title';
    A = null;
    const t = UI.$('#title'); t.innerHTML = ''; t.hidden = false; UI.$('#hud').hidden = true;
    const save = store.get(SAVE), unlocked = store.get(DONE);
    t.append(UI.el('h1', '', 'THE HOLLOW SIGNAL'), UI.el('p', '', 'غريهيفن ٢٠٩١ — مغامرة غموض وخيال علمي'));
    const nav = UI.el('nav');
    const go = fn => () => { Sound.init(); Sound.play('click'); fn(); };
    if (save) nav.append(UI.btn('متابعة', go(() => start(save)), 'primary'));
    nav.append(UI.btn('بداية جديدة', go(() => {
      if (!save) return start(fresh(1));
      UI.menu('بدء لعبة جديدة؟', [{ name: 'نعم، امسح الحفظ الحالي', fn: () => { UI.close(); start(fresh(1)); } }, { name: 'إلغاء', fn: () => UI.close() }]);
    }), save ? '' : 'primary'));
    if (unlocked) nav.append(UI.btn('المرحلة الثانية', go(() => start(fresh(2)))));
    nav.append(UI.btn('الإعدادات', go(() => UI.settings(prefs, savePrefs))));
    if (!window.ASSETS && !matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches)
      nav.append(UI.btn('تثبيت كتطبيق', go(install)));
    t.append(nav);
    Sound.setMood('title');
    t.addEventListener('pointerdown', () => { Sound.init(); Sound.setAmbience(['rain']); }, { once: true });
  }

  function fresh(stage) {
    const s = { v: 1, stage: 1, area: 'station', cx: 120, flags: {}, items: [], docs: [], freq: 94.0, light: false, time: 0 };
    if (stage === 2) Object.assign(s, { stage: 2, area: 'tunnel', cx: 90, items: ['radio', 'light', 'idcard'], docs: ['idcard'] });
    return s;
  }

  async function start(state) {
    UI.close();
    UI.$('#title').hidden = true; UI.$('#hud').hidden = false;
    S = JSON.parse(JSON.stringify(state));
    if (!areas[S.area]) S = fresh(S.stage || 1);
    mode = 'play'; paused = false;
    await goto(S.area, S.cx, { instant: true });
  }

  function pauseMenu() {
    if (mode !== 'play' || UI.modal || dying) return;
    const back = () => pauseMenu();
    UI.menu('إيقاف مؤقت', [
      { name: 'متابعة اللعب', cls: 'primary', fn: () => UI.close() },
      { name: 'العودة إلى آخر نقطة حفظ', fn: () => { UI.close(); reload(); } },
      { name: 'الإعدادات', fn: () => UI.settings(prefs, savePrefs, () => { UI.close(); back(); }) },
      { name: 'إعادة المرحلة من البداية', fn: () => UI.menu('إعادة المرحلة؟', [
        { name: 'نعم، أعد المرحلة', fn: () => { store.set(SAVE, fresh(S.stage)); try { sessionStorage.setItem('hs_resume', '1'); } catch (e) {} location.reload(); } },
        { name: 'إلغاء', fn: () => { UI.close(); back(); } }]) },
      { name: 'القائمة الرئيسية', fn: () => location.reload() },
    ], { note: areas[S.area].title });
  }
  function reload() { const s = store.get(SAVE); store.set(SAVE, s || S); try { sessionStorage.setItem('hs_resume', '1'); } catch (e) {} location.reload(); }

  function dockAct(act) {
    if (mode !== 'play' || cine || dying || UI.modal || P.hidden) return;
    const has = i => S.items.includes(i);
    if (act === 'radio') {
      if (!has('radio')) return UI.toast('لا تملك راديو بعد');
      UI.$('#dock [data-act=radio]').classList.remove('ping');
      playAct('radio', .7).then(() => { if (A.onRadio && A.onRadio(G)) return; openRadio(); });
    } else if (act === 'light') {
      if (!has('light')) return UI.toast('لا تملك مصباحاً بعد');
      S.light = !S.light; Sound.play('click'); syncHud();
    } else if (act === 'bag') {
      UI.list('الحقيبة', S.items.map(i => ({ name: ITEMS[i].name, tag: '', fn: () => UI.doc({ title: ITEMS[i].name, body: [ITEMS[i].desc] }, () => dockAct('bag')) })), 'الحقيبة فارغة.');
    } else if (act === 'docs') {
      const T_ = { paper: 'ورقة', audio: 'تسجيل', file: 'ملف', photo: 'صورة', note: 'ملاحظة' };
      UI.list('الأدلة والملفات (' + S.docs.length + ')', S.docs.slice().reverse().map(d => ({ name: DOCS[d].title, tag: T_[DOCS[d].type] || '', fn: () => UI.doc(DOCS[d], () => dockAct('docs')) })), 'لم تجمع أي دليل بعد.');
    }
  }
  function openRadio() {
    UI.radio({
      freq: S.freq,
      stations: (A.radio || []).filter(st => !st.when || st.when(S)).map(st => ({ ...st, onHear: m => st.onHear && st.onHear(G, m) })),
      onFreq: f => { S.freq = f; },
    });
  }
  function syncHud() {
    const q = a => UI.$(`#dock [data-act=${a}]`);
    q('radio').classList.toggle('off', !S.items.includes('radio'));
    q('light').classList.toggle('off', !S.items.includes('light'));
    q('light').classList.toggle('lit', !!S.light);
    UI.$('#docCount').textContent = S.docs.length || '';
    UI.$('#objective').textContent = (A && A.objective && A.objective(S)) || '';
  }

  /* ---------- world helpers ---------- */
  const active = o => !o.when || o.when(S);
  const solidsNow = () => A.solids.filter(s => !s.when || s.when(S)).concat(ghosts);
  const moverPos = m => { const k = (1 - Math.cos((T + (m.phase || 0)) / m.period * Math.PI * 2)) / 2; return { x: m.x + (m.ax || 0) * k, y: m.y + (m.ay || 0) * k }; };
  const inGap = x => (A.gaps || []).some(g => (!g.when || g.when(S)) && x > g.x && x < g.x + g.w);
  const zoneAt = (x, type) => (A.zones || []).find(z => z.type === type && x >= z.x && x <= z.x + z.w && (!z.when || z.when(S)));
  const surfaceAt = x => zoneAt(x, 'water') ? 'water' : zoneAt(x, 'ice') ? 'ice' : zoneAt(x, 'snow') ? 'snow' : A.surface;
  const lit = x => S.light && (x - P.x) * P.face > -12 && Math.abs(x - P.x) < 125;

  function target() {
    if (!A || !P.ground) return null;
    let best = null, bd = 1e9;
    for (const o of A.objects) {
      if (!o.use || !active(o) || (o.reveal && !lit(o.x))) continue;
      const d = Math.abs(o.x - P.x), dy = Math.abs((o.fy == null ? FLOOR : o.fy) - P.y);
      if (d <= (o.r || 18) && dy < 22 && d < bd) { best = o; bd = d; }
    }
    return best;
  }
  async function use(o) {
    if (busy || P.act) return;
    busy = true; const tk = token;
    try {
      if (Math.abs(o.x - P.x) > 3) P.face = o.x > P.x ? 1 : -1;
      P.vx = 0;
      if (o.anim !== false) await playAct(o.anim || 'interact', o.anim === 'door' ? .65 : .38);
      if (tk !== token) return;
      await o.use(G, o);
      if (tk === token) { syncHud(); save(); }
    } finally { if (tk === token) busy = false; }
  }
  function playAct(name, dur) {
    if (dur == null) dur = .5;
    return new Promise(res => { P.act = { name, t: 0, dur, res }; });
  }
  function hide(o) { P.hidden = o; P.x = o.x; P.vx = 0; Sound.play('door'); }
  function unhide() { P.hidden = null; Sound.play('click'); }
  const isHidden = () => !!P.hidden || (P.crouch && (A.covers || []).some(c => P.x > c.x - 4 && P.x < c.x + c.w + 4));

  /* ---------- scripting API ---------- */
  const G = {
    get S() { return S; }, get P() { return P; }, get A() { return A; }, get T() { return T; }, get VW() { return VW; }, get camX() { return camX; },
    DOCS, ITEMS, FLOOR, fx,
    flag: k => !!S.flags[k],
    set(k, v = true) { S.flags[k] = v; syncHud(); save(); },
    has: i => S.items.includes(i),
    wait: s => new Promise(res => timers.push({ t: s, res })),
    say: (who, ar, opt) => UI.say(who, ar, opt),
    me: ar => UI.say('إليوت', ar, { voice: 'me' }),
    sfx: (n, o) => Sound.play(n, o),
    music: m => Sound.setMood(m),
    give(id, quiet) {
      if (!S.items.includes(id)) S.items.push(id);
      if (!quiet) { Sound.play('pickup'); UI.toast(ITEMS[id].name, ITEMS[id].desc); }
      syncHud(); save();
    },
    addDoc(id, quiet) {
      if (S.docs.includes(id)) return;
      S.docs.push(id);
      if (!quiet) { Sound.play('paper'); UI.toast('دليل جديد: ' + DOCS[id].title, 'أضيف إلى الأدلة (J)'); }
      syncHud(); save();
    },
    async readDoc(id) { const first = !S.docs.includes(id); Sound.play(DOCS[id].type === 'audio' ? 'static' : 'paper'); const m = UI.doc(DOCS[id]); await m.done; if (first) G.addDoc(id); },
    keypad: o => UI.keypad(o),
    order: o => UI.orderPuzzle(o),
    get inCine() { return !!cine; },
    cine(on) { cine = on ? 1 : 0; document.body.classList.toggle('cine', !!on); if (on) { P.vx = 0; keys.ShiftLeft = false; } },
    pan(x, dur = 1.4) { return new Promise(res => { camPan = { from: camX, to: Math.max(0, Math.min(A.width - VW, x - VW / 2)), t: 0, dur, res, hold: true }; }); },
    unpan() { camPan = null; },
    flicker(d = 1.2) { if (prefs.shake) fx.flicker = d; Sound.play('zap'); },
    shake(amt = 3, d = .6) { if (prefs.shake) { fx.shake = d; fx.shakeAmt = amt; } },
    glitch(d = .5) { if (prefs.shake) fx.glitch = d; Sound.play('glitch'); },
    anim: playAct,
    pose(name) { P.pose = name; },
    async goto(area, x, o) { await goto(area, x, o); },
    checkpoint(x) { if (S.cx === x) return; S.cx = x; save(); UI.toast('تم الحفظ', 'نقطة حفظ جديدة', 1.8); },
    hide, unhide, isHidden, save: () => save(), sync: () => syncHud(),
    die: why => die(why),
    async card(title, sub, secs = 3, black) {
      const c = UI.$('#card'); c.innerHTML = ''; c.style.background = black ? '#000' : ''; c.append(UI.el('h2', '', title)); if (sub) c.append(UI.el('p', '', sub));
      c.hidden = false; await G.wait(secs); c.hidden = true;
    },
    fade: on => { UI.$('#fade').classList.toggle('on', on); return G.wait(.65); },
    unlockStage2() { store.set(DONE, true); },
    title: () => location.reload(),
  };

  function save() { if (S) store.set(SAVE, S); }

  async function goto(name, x, o = {}) {
    token++; const tk = token; busy = true; dying = false;
    if (!o.instant) { UI.$('#fade').classList.add('on'); await new Promise(r => setTimeout(r, 620)); }
    else UI.$('#fade').classList.add('on');
    if (tk !== token) return;
    timers = []; particles = []; camPan = null; P.act = null; P.hidden = null; P.pose = null; running = new Set();
    UI.clearDialog(); G.cine(false); UI.$('#card').hidden = true;
    const next = areas[name];
    await loadArea(next);
    A = next; S.area = name; S.stage = A.stage;
    if (x == null) x = A.spawn;
    S.cx = x; save();
    resetPlayer(x, o.face);
    initWeather();
    A.reset && A.reset(G);
    Sound.setMood(A.music); Sound.setAmbience(A.amb || []);
    camX = Math.max(0, Math.min(A.width - VW, P.x - VW / 2));
    syncHud();
    UI.$('#fade').classList.remove('on');
    busy = false;
    A.enter && A.enter(G);
  }
  function resetPlayer(x, face) {
    Object.assign(P, { x, y: FLOOR, vx: 0, vy: 0, face: face || 1, ground: true, crouch: false, hidden: null, act: null, land: 0, buffer: 0, pose: null });
  }
  async function die(why) {
    if (dying) return;
    dying = true;
    debug.deaths.push(S.area + ':' + Math.round(P.x) + ' ' + why);
    Sound.play('sting'); G.glitch(.8);
    UI.$('#fade').classList.add('on');
    await new Promise(r => setTimeout(r, 800));
    UI.clearDialog(); timers = []; G.cine(false); camPan = null; running = new Set(); busy = false; token++;
    resetPlayer(S.cx);
    A.reset && A.reset(G);
    camX = Math.max(0, Math.min(A.width - VW, P.x - VW / 2));
    Sound.setMood(A.music);
    await new Promise(r => setTimeout(r, 300));
    UI.$('#fade').classList.remove('on');
    if (why) UI.toast(why, 'أعدناك إلى آخر نقطة حفظ', 2.8);
    dying = false;
  }

  /* ---------- update ---------- */
  function update(dt) {
    UI.update(dt);
    if (mode !== 'play' || !A) { T += dt; return; }
    paused = !!UI.modal;
    if (paused) return;
    T += dt; S.time += dt;
    for (const tm of timers.slice()) { tm.t -= dt; if (tm.t <= 0) { const i = timers.indexOf(tm); if (i >= 0) timers.splice(i, 1); tm.res(); } }
    if (fx.flicker > 0) fx.flicker -= dt;
    if (fx.shake > 0) fx.shake -= dt;
    if (fx.glitch > 0) fx.glitch -= dt;
    if (dying) return;
    updatePlayer(dt);
    A.update && A.update(G, dt);
    // triggers
    if (!cine && !dying) for (const tr of A.triggers || []) {
      const key = 't_' + S.area + '_' + tr.id;
      if (S.flags[key] || running.has(key) || (tr.when && !tr.when(S))) continue;
      if (P.x >= tr.x && P.x <= tr.x + (tr.w || 30)) {
        running.add(key); const tk = token;
        Promise.resolve(tr.run(G)).then(() => { if (tk !== token) return; if (tr.once !== false) { S.flags[key] = true; save(); running.delete(key); } syncHud(); });
      }
    }
    // camera
    if (camPan) {
      camPan.t += dt; const k = Math.min(1, camPan.t / camPan.dur), e = k * k * (3 - 2 * k);
      camX = camPan.from + (camPan.to - camPan.from) * e;
      if (k >= 1 && camPan.res) { camPan.res(); camPan.res = null; }
    } else {
      const look = P.x - VW / 2 + P.face * 34 + (A.camBias || 0);
      const goal = Math.max(0, Math.min(A.width - VW, look));
      camX += (goal - camX) * Math.min(1, dt * 3.6);
    }
    updateWeather(dt);
    const o = target(), pr = UI.$('#prompt');
    const show = (o && !cine && !busy) || P.hidden;
    pr.hidden = !show;
    if (show) pr.lastElementChild.textContent = P.hidden ? 'اخرج من المخبأ' : (typeof o.label === 'function' ? o.label(S) : o.label);
    UI.$('#padUse').classList.toggle('hot', !!show);
  }

  function updatePlayer(dt) {
    const i = inp(), locked = cine || P.act || P.hidden || dying;
    if (P.act) {
      P.act.t += dt;
      if (P.act.t >= P.act.dur) { const r = P.act.res; P.act = null; r(); }
    }
    let dir = locked ? 0 : i.dir;
    if (cine && P.walkTo != null) { dir = Math.abs(P.walkTo - P.x) < 2 ? (P.walkTo = null, 0) : Math.sign(P.walkTo - P.x); }
    if (dir) P.face = dir;
    const raised = P.ground && P.y < FLOOR - 1;
    const surf = raised ? (A.surface === 'ice' ? 'tile' : A.surface) : surfaceAt(P.x), solids = solidsNow();
    // crouch
    const wantCrouch = !locked && i.down && P.ground;
    if (wantCrouch) P.crouch = true;
    else if (P.crouch) {
      const blocked = solids.some(s => P.x + 5 > s.x && P.x - 5 < s.x + s.w && s.y + s.h > P.y - 34 && s.y < P.y - 20);
      if (!blocked) P.crouch = false;
    }
    const run = i.run && !P.crouch && !cine;
    let speed = P.crouch ? 34 : run ? 112 : 58;
    if (surf === 'water') speed *= .65; else if (surf === 'snow') speed *= .8;
    const ice = surf === 'ice' && P.ground;
    const accel = ice ? 130 : P.ground ? 700 : 420, fric = ice ? 55 : P.ground ? 900 : 180;
    const want = dir * speed;
    if (dir) P.vx += Math.max(-accel * dt, Math.min(accel * dt, want - P.vx));
    else P.vx -= Math.sign(P.vx) * Math.min(Math.abs(P.vx), fric * dt);
    if (A.wind && !locked) P.vx += A.wind(G) * dt;
    // jump
    P.buffer -= dt; P.coyote = P.ground ? .1 : P.coyote - dt;
    if (!locked && P.buffer > 0 && P.coyote > 0 && !P.crouch) {
      P.vy = -236; P.ground = false; P.coyote = 0; P.buffer = 0; Sound.play('jump');
    }
    if (!i.jumpHeld && P.vy < -168 && !cine) P.vy = -168;
    P.vy = Math.min(420, P.vy + 720 * dt);
    const h = P.crouch ? 20 : 34;
    // horizontal
    let nx = P.x + P.vx * dt;
    for (const s of solids) {
      if (nx + 5 > s.x && nx - 5 < s.x + s.w && P.y > s.y + .5 && P.y - h < s.y + s.h - .5) {
        nx = P.x < s.x + s.w / 2 ? s.x - 5 : s.x + s.w + 5; P.vx = 0;
      }
    }
    P.x = Math.max(8, Math.min(A.width - 8, nx));
    // vertical
    const prevY = P.y; let ny = P.y + P.vy * dt, ground = false, rideM = null;
    if (P.vy >= 0) {
      const supports = [];
      if (!inGap(P.x) && prevY <= FLOOR + 1) supports.push(FLOOR);
      for (const p of A.platforms || []) if ((!p.when || p.when(S)) && P.x + 4 > p.x && P.x - 4 < p.x + p.w) supports.push(p.y);
      for (const s of solids) if (P.x + 4 > s.x && P.x - 4 < s.x + s.w) supports.push(s.y);
      for (const m of A.movers || []) {
        const c = moverPos(m), old = m.last || c;
        if (P.x + 4 > c.x && P.x - 4 < c.x + m.w && prevY <= old.y + 3 && ny >= c.y - 3) { ny = c.y; ground = true; rideM = { m, dx: c.x - old.x }; }
      }
      for (const sy of supports.sort((a, b) => a - b)) if (prevY <= sy + 1 && ny >= sy) { ny = sy; ground = true; break; }
    } else {
      for (const s of solids) if (P.x + 4 > s.x && P.x - 4 < s.x + s.w && prevY - h >= s.y + s.h - 1 && ny - h < s.y + s.h) { ny = s.y + s.h + h; P.vy = 0; }
    }
    for (const m of A.movers || []) m.last = moverPos(m);
    if (rideM) P.x += rideM.dx;
    if (ground) {
      if (!P.ground && P.vy > 190) { P.land = .16; Sound.play('land'); burst(P.x, ny, surf === 'water' ? '#8fc8ff' : surf === 'ice' || surf === 'snow' ? '#e8f6ff' : '#8a8f9f', 8); }
      P.vy = 0;
    }
    P.y = ny; P.ground = ground;
    if (P.y > FLOOR + 44) die('سقطت في الظلام');
    P.land -= dt;
    // footsteps
    if (P.ground && Math.abs(P.vx) > 8) {
      const stride = Math.abs(P.vx) > 80 ? 9 : 6.4;
      P.dist += Math.abs(P.vx) * dt / stride;
      const half = Math.floor(P.dist / 4);
      if (half !== P.step) {
        P.step = half;
        if (!P.crouch) Sound.play('step', { surface: surf, vol: run ? 1 : .6 });
        if (surf === 'water') burst(P.x, P.y, '#8fc8ff', 4);
        if (run && (surf === 'ice' || surf === 'snow' || surf === 'asphalt')) burst(P.x - P.face * 5, P.y, surf === 'asphalt' ? '#9aa4d0' : '#e8f6ff', 3);
      }
    }
    if (A.cold) { P.breath -= dt; if (P.breath <= 0) { P.breath = Math.abs(P.vx) > 80 ? .8 : 2.2; for (let k = 0; k < 5; k++) particles.push({ x: P.x + P.face * (5 + k), y: P.y - 28 - (P.crouch ? -12 : 0), vx: P.face * (6 + k * 2), vy: -4 - Math.random() * 5, t: .9, c: '#cfe6ff', s: 2, a: .45 }); } }
    for (const p of particles.slice()) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.t <= 0) particles.splice(particles.indexOf(p), 1); }
  }
  function burst(x, y, c, n) { for (let i = 0; i < n; i++) particles.push({ x: x + Math.random() * 8 - 4, y: y - 1, vx: Math.random() * 50 - 25, vy: -20 - Math.random() * 45, g: 220, t: .25 + Math.random() * .2, c, s: 1 }); }

  /* ---------- weather ---------- */
  function initWeather() {
    drops = [];
    const n = { rain: 170, snow: 110, drip: 9, dust: 34 }[A.weather] || 0;
    for (let i = 0; i < n; i++) drops.push({ x: Math.random() * 520, y: Math.random() * H, z: .4 + Math.random() * .8, p: Math.random() * 6 });
  }
  function updateWeather(dt) {
    for (const d of drops) {
      if (A.weather === 'rain') { d.y += 330 * d.z * dt; d.x -= 55 * d.z * dt; if (d.y > FLOOR + 30 * (d.z - .4)) { if (Math.random() < .5) particles.push({ x: d.x + camX, y: d.y, vx: Math.random() * 20 - 10, vy: -18, g: 160, t: .12, c: '#9fb4e8', s: 1, a: .7 }); d.y = -10; d.x = Math.random() * 540; } }
      else if (A.weather === 'snow') { d.y += 20 * d.z * dt; d.x += (Math.sin(T + d.p) * 9 - 8) * dt; if (d.y > H) d.y = -4; if (d.x < -4) d.x = 500; }
      else if (A.weather === 'drip') { d.y += 190 * d.z * dt; if (d.y > FLOOR) { d.y = 26; d.x = Math.random() * 500; if (Math.random() < .25) Sound.play('drip'); } }
      else if (A.weather === 'dust') { d.y += Math.sin(T * .6 + d.p) * 4 * dt; d.x += (3 * d.z) * dt; if (d.x > 500) d.x = 0; }
    }
  }

  /* ---------- render ---------- */
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function layer(name, p, cam) { const i = pic(name); if (i) ctx.drawImage(i, -Math.round(cam * p), 0); }

  function renderTitle() {
    const cam = (Math.sin(T * .025) * .5 + .5) * 1600;
    for (const [l, p] of [['far', .2], ['back', .5], ['main', 1], ['front', 1.3]]) layer('bg_street_' + l, p, cam);
    ctx.fillStyle = 'rgba(170,190,240,.35)';
    for (let i = 0; i < 130; i++) { const x = ((i * 97.3 - T * 60) % 500 + 500) % 500, y = (i * 53.7 + T * (260 + i % 5 * 30)) % H; ctx.fillRect(x | 0, y | 0, 1, 5); }
    fog(.5, cam);
  }
  function fog(a, cam) {
    if (!fogCv) return;
    ctx.globalAlpha = a;
    for (const [sp, y, p] of [[5, 82, .4], [-9, 110, .8]]) {
      const off = -(((cam * p + T * sp) % 512) + 512) % 512;
      ctx.drawImage(fogCv, off, y); ctx.drawImage(fogCv, off + 512, y);
    }
    ctx.globalAlpha = 1;
  }

  function sprite(sheet, col, row, x, y, face, opt = {}) {
    const i = pic(sheet); if (!i) return;
    const fh = opt.h || FR, sy = opt.sy != null ? opt.sy : row * FR;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (face < 0) ctx.scale(-1, 1);
    if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
    ctx.drawImage(i, col * FR, sy, FR, fh, -24, -(fh - 2), FR, fh);
    ctx.restore();
  }
  function playerFrame() {
    const sp = Math.abs(P.vx);
    if (P.pose) return [P.pose, P.pose === 'wake' ? Math.min(5, Math.floor(P.poseT || 0)) : 0];
    if (P.act) { const n = P.act.name; return [n, Math.min(COUNT[n] - 1, Math.floor(P.act.t / P.act.dur * COUNT[n]))]; }
    if (P.hidden) return ['hide', Math.floor(T * 1.5) % 2];
    if (!P.ground) return P.vy < 0 ? ['jump', P.vy < -90 ? 0 : 1] : ['fall', Math.floor(T * 8) % 2];
    if (P.land > 0) return ['land', P.land > .08 ? 0 : 1];
    if (P.crouch) return ['crouch', sp > 4 ? Math.floor(P.dist * .8) % 4 : 0];
    if (P.y >= FLOOR - 1 && surfaceAt(P.x) === 'ice' && !inp().dir && sp > 18) return ['slide', Math.floor(T * 6) % 2];
    if (sp > 80) return ['run', Math.floor(P.dist) % 8];
    if (sp > 6) return [S.light ? 'flash_walk' : 'walk', Math.floor(P.dist) % 8];
    return S.light ? ['flash_idle', Math.floor(T * 1.4) % 2] : ['idle', Math.floor(T * 2.6) % 4];
  }

  function render() {
    if (!ctx) return;
    ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, VW, H);
    if (mode === 'title') return renderTitle();
    if (mode !== 'play' || !A) return;
    let cam = Math.round(camX), sy = 0;
    if (fx.shake > 0) { cam += Math.round((Math.random() - .5) * fx.shakeAmt * 2); sy = Math.round((Math.random() - .5) * fx.shakeAmt); }
    ctx.save(); ctx.translate(0, sy);
    layer('bg_' + A.bg + '_far', .2, cam); layer('bg_' + A.bg + '_back', .5, cam); layer('bg_' + A.bg + '_main', 1, cam);
    ctx.save(); ctx.translate(-cam, 0);
    A.drawBack && A.drawBack(ctx, G);
    for (const g of A.gaps || []) if (!g.when || g.when(S)) {
      const gr = ctx.createLinearGradient(0, FLOOR, 0, H); gr.addColorStop(0, A.cold ? '#0b2442' : '#0a0912'); gr.addColorStop(1, '#000');
      ctx.fillStyle = gr; ctx.fillRect(g.x, FLOOR, g.w, H - FLOOR);
      R(g.x - 3, FLOOR, 3, 12, '#6b748c'); R(g.x + g.w, FLOOR, 3, 12, '#6b748c');
    }
    for (const s of solidsNow()) if (s.kind) Props.solid(ctx, s, G);
    for (const p of A.platforms || []) if (!p.when || p.when(S)) Props.platform(ctx, p, G);
    for (const m of A.movers || []) { const c = moverPos(m); Props.platform(ctx, { x: c.x, y: c.y, w: m.w, kind: 'mover' }, G); }
    for (const o of A.objects) {
      if (!active(o)) continue;
      if (o.reveal && !lit(o.x)) continue;
      o.draw && o.draw(ctx, o, G);
    }
    A.drawMid && A.drawMid(ctx, G);
    // player
    if (!P.hidden) {
      const [name, col] = playerFrame();
      ctx.fillStyle = 'rgba(0,0,0,.35)'; if (P.ground) ctx.fillRect(Math.round(P.x) - 7, Math.round(P.y) - 1, 14, 2);
      sprite('elliot', col, ROWS[name], P.x, P.y, P.face);
    }
    for (const o of A.objects) if (active(o) && o.front) o.front(ctx, o, G);
    for (const p of particles) { ctx.globalAlpha = p.a != null ? p.a * Math.min(1, p.t * 3) : 1; R(p.x, p.y, p.s, p.s, p.c); }
    ctx.globalAlpha = 1;
    ctx.restore();
    // weather
    if (A.weather === 'rain') { ctx.fillStyle = 'rgba(160,185,240,.36)'; for (const d of drops) { ctx.fillRect(d.x | 0, d.y | 0, 1, (6 * d.z) | 0); ctx.fillRect((d.x - 1) | 0, (d.y + 6 * d.z) | 0, 1, 2); } }
    else if (A.weather === 'snow') { ctx.fillStyle = 'rgba(232,244,255,.8)'; for (const d of drops) ctx.fillRect(((d.x - cam * .15 * d.z) % 500 + 500) % 500 | 0, d.y | 0, d.z > .9 ? 2 : 1, d.z > .9 ? 2 : 1); }
    else if (A.weather === 'drip') { ctx.fillStyle = 'rgba(160,200,240,.55)'; for (const d of drops) ctx.fillRect(((d.x - cam) % 500 + 500) % 500 | 0, d.y | 0, 1, 3); }
    else if (A.weather === 'dust') { ctx.fillStyle = 'rgba(210,220,240,.3)'; for (const d of drops) ctx.fillRect(((d.x - cam * d.z) % 500 + 500) % 500 | 0, d.y | 0, 1, 1); }
    if (A.fog) fog(A.fog, cam);
    for (const s of A.steam || []) {
      const x = s - cam; if (x < -30 || x > VW + 30) continue;
      for (let k = 0; k < 7; k++) { const t = (T * .55 + k / 7) % 1; ctx.globalAlpha = .22 * (1 - t); R(x + Math.sin(k * 3 + T * 2) * 4 * t - t * 5, FLOOR - 4 - t * 42, 3 + t * 9 | 0, 3 + t * 6 | 0, '#cdd6ea'); }
      ctx.globalAlpha = 1;
    }
    ctx.save(); ctx.translate(-Math.round(cam * 1.3), 0); const fr = pic('bg_' + A.bg + '_front'); if (fr) { ctx.globalAlpha = .93; ctx.drawImage(fr, 0, 0); ctx.globalAlpha = 1; } ctx.restore();
    darkness(cam);
    ctx.save(); ctx.translate(-cam, 0);
    for (const o of A.objects) {
      if (!active(o) || !o.spark || (o.reveal && !lit(o.x))) continue;
      const k = (T * 1.3 + o.x * .01) % 2;
      if (k < .5) { const y = (o.sparkY || (o.fy == null ? FLOOR : o.fy) - 14) - 3; R(o.x, y - 2, 1, 5, '#fff6c8'); R(o.x - 2, y, 5, 1, '#fff6c8'); }
    }
    A.drawTop && A.drawTop(ctx, G);
    ctx.restore();
    ctx.restore();
    // screen effects
    if (fx.flicker > 0 && Math.sin(T * 47) + Math.sin(T * 23) > .3) { ctx.fillStyle = 'rgba(0,0,4,.72)'; ctx.fillRect(0, 0, VW, H); }
    if (fx.glitch > 0) for (let k = 0; k < 7; k++) { const y = Math.random() * H | 0, h = 2 + Math.random() * 9 | 0; ctx.drawImage(cv, 0, y, VW, h, (Math.random() - .5) * 26, y, VW, h); R(0, y, VW, 1, k % 2 ? 'rgba(111,216,255,.5)' : 'rgba(255,90,122,.5)'); }
    A.overlay && A.overlay(ctx, G);
    const vg = ctx.createRadialGradient(VW / 2, H / 2, H * .45, VW / 2, H / 2, VW * .66);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,5,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, H);
  }

  function darkness(cam) {
    const base = A.dark ? (typeof A.dark === 'function' ? A.dark(G) : A.dark) : 0;
    const zones = (A.zones || []).filter(z => z.type === 'dark' && (!z.when || z.when(S)) && z.x + z.w > cam - 40 && z.x < cam + VW + 40);
    const px = P.x - cam, py = P.y - (P.crouch ? 12 : 22);
    if (base > .02 || zones.length) {
      const m = maskCx;
      m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, VW, H);
      if (base) { m.fillStyle = `rgba(1,2,8,${base})`; m.fillRect(0, 0, VW, H); }
      for (const z of zones) {
        const x = z.x - cam, f = 36, g = m.createLinearGradient(x - f, 0, x + z.w + f, 0), a = `rgba(1,2,8,${z.level || .9})`, k = f * 2 / (z.w + f * 2);
        g.addColorStop(0, 'rgba(1,2,8,0)'); g.addColorStop(Math.min(.49, k), a); g.addColorStop(Math.max(.51, 1 - k), a); g.addColorStop(1, 'rgba(1,2,8,0)');
        m.fillStyle = g; m.fillRect(x - f, 0, z.w + f * 2, H);
      }
      m.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r, a) => { const g = m.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(x - r, y - r, r * 2, r * 2); };
      hole(px, py, 36, .7);
      for (const l of A.lights || []) if (!l.when || l.when(S)) hole(l.x - cam, l.y, l.r, l.a || .8);
      if (S.light) {
        const ox = px + P.face * 14, L = 138;
        for (const [spread, a] of [[44, .45], [30, .6], [17, .8]]) {
          const g = m.createLinearGradient(ox, 0, ox + P.face * L, 0);
          g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.7, `rgba(0,0,0,${a * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)');
          m.fillStyle = g; m.beginPath(); m.moveTo(ox - P.face * 4, py - 2); m.lineTo(ox + P.face * L, py - spread); m.lineTo(ox + P.face * L, py + spread); m.lineTo(ox - P.face * 4, py + 3); m.fill();
        }
      }
      ctx.drawImage(maskCv, 0, 0);
    }
    if (S.light && !P.hidden) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const ox = px + P.face * 18, g = ctx.createLinearGradient(ox, 0, ox + P.face * 120, 0);
      g.addColorStop(0, 'rgba(255,230,170,.17)'); g.addColorStop(1, 'rgba(255,230,170,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, py); ctx.lineTo(ox + P.face * 120, py - 28); ctx.lineTo(ox + P.face * 120, py + 26); ctx.fill();
      ctx.restore();
    }
  }

  // dev/test hook
  const debug = { deaths: [], get S() { return S; }, P, get A() { return A; }, get cine() { return cine; }, get busy() { return busy || dying; }, areas, start, fresh, goto, target, use, keys, update, render, moverPos, store, SAVE };

  window.addEventListener('load', () => {
    let r = null; try { r = sessionStorage.getItem('hs_resume'); sessionStorage.removeItem('hs_resume'); } catch (e) {}
    if (r) { const tryStart = () => { if (mode === 'title') { const s = store.get(SAVE); s && start(s); } else setTimeout(tryStart, 100); }; tryStart(); }
  });

  return { boot, areas, DOCS, ITEMS, H, FLOOR, G, sprite, pic, ROWS, debug, fullscreen };
})();
