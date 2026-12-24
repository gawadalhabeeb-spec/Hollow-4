/* DOM interface: dialogue, toasts, documents, puzzles, menus. */
'use strict';
const UI = (() => {
  const $ = s => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* ---------- toast ---------- */
  let toastT = 0;
  function toast(title, desc = '', secs = 3.6) {
    const t = $('#toast');
    t.querySelector('b').textContent = title;
    t.querySelector('span').textContent = desc;
    t.hidden = true; void t.offsetWidth; t.hidden = false;
    toastT = secs;
  }

  /* ---------- dialogue ---------- */
  const queue = [];
  let cur = null;
  function say(who, ar, opt = {}) {
    return new Promise(res => { queue.push({ who, ar, ...opt, res }); if (!cur) next(); });
  }
  function next() {
    cur = queue.shift() || null;
    const d = $('#dialog');
    if (!cur) { d.hidden = true; return; }
    d.hidden = false;
    d.querySelector('b').textContent = cur.who || '';
    d.querySelector('.en').textContent = '';
    d.querySelector('.ar').textContent = '';
    cur.t = 0; cur.n = 0;
    cur.len = Math.max((cur.en || '').length, (cur.ar || '').length);
    cur.hold = 2.4 + cur.len * .055;
    cur.spoken = false;
    if (cur.radio) Sound.play('static', { dur: .5 });
    if (cur.en && cur.voice) cur.spoken = Sound.speak(cur.en, cur.voice);
    d.dataset.who = cur.voice || '';
  }
  function advance() {
    if (!cur) return false;
    if (cur.n < cur.len) { cur.n = cur.len; paint(); return true; }
    const r = cur.res; next(); r(); return true;
  }
  function paint() {
    const d = $('#dialog'), n = Math.floor(cur.n);
    d.querySelector('.en').textContent = (cur.en || '').slice(0, n);
    d.querySelector('.ar').textContent = (cur.ar || '').slice(0, n);
  }
  function clearDialog() { queue.length = 0; cur = null; $('#dialog').hidden = true; Sound.hush(); }

  /* ---------- modal ---------- */
  let modal = null;
  function open(build, opt = {}) {
    close();
    const sheet = $('#sheet'); sheet.innerHTML = '';
    let resolve; const done = new Promise(r => resolve = r);
    const m = { done, result: undefined, resolve, tick: null, onClose: opt.onClose, sticky: opt.sticky, cls: opt.cls };
    m.close = v => { if (modal !== m) return; modal = null; $('#modal').hidden = true; Sound.staticLevel(0); m.onClose && m.onClose(); resolve(v); };
    modal = m;
    if (!opt.sticky) {
      const x = el('button', 'x', '✕'); x.setAttribute('aria-label', 'إغلاق'); x.onclick = () => m.close(false); sheet.append(x);
    }
    build(sheet, m);
    $('#modal').hidden = false; sheet.scrollTop = 0;
    return m;
  }
  function close() { if (modal) modal.close(false); }
  const btn = (label, fn, cls) => { const b = el('button', cls, label); b.onclick = () => { Sound.play('click'); fn(); }; return b; };
  const row = (parent, ...kids) => { const r = el('div', 'row'); r.append(...kids); parent.append(r); return r; };

  /* ---------- documents ---------- */
  function doc(d, back) {
    return open((s, m) => {
      s.append(el('h3', '', d.title));
      const body = el('div', d.type === 'paper' ? 'paper' : d.type === 'file' ? 'file' : '');
      if (d.photo) { const c = el('canvas', 'photo'); c.width = 120; c.height = 80; d.photo(c.getContext('2d')); body.append(c); }
      if (d.en) body.append(el('p', 'en', d.en));
      for (const line of d.body) {
        const p = el('p', '', line);
        if (line.startsWith('!')) { p.textContent = ''; p.append(el('span', 'stamp', line.slice(1))); }
        body.append(p);
      }
      s.append(body);
      if (d.type === 'audio') {
        const play = () => { Sound.play('static', { dur: 1 }); d.en && Sound.speak(d.en, d.voice); };
        row(s, btn('▶ تشغيل التسجيل', play, 'primary'));
      }
      if (back) row(s, btn('رجوع', back));
    });
  }

  function list(title, entries, empty) {
    return open(s => {
      s.append(el('h3', '', title));
      if (!entries.length) s.append(el('p', 'dim', empty));
      const l = el('div', 'list');
      for (const e of entries) {
        const b = btn('', e.fn); b.append(el('span', '', e.name)); if (e.tag) b.append(el('small', '', e.tag));
        l.append(b);
      }
      s.append(l);
    });
  }

  /* ---------- keypad ---------- */
  function keypad({ title, hint, code }) {
    const m = open((s, m) => {
      s.append(el('h3', '', title));
      if (hint) s.append(el('p', 'dim', hint));
      const out = el('div', 'code'); s.append(out);
      let v = '';
      const show = () => { out.classList.remove('bad'); out.textContent = v.padEnd(code.length, '·'); };
      const press = k => {
        if (m.solved) return;
        if (k === '⌫') v = v.slice(0, -1);
        else if (k === 'C') v = '';
        else if (v.length < code.length) { v += k; Sound.play('beep', { n: +k }); }
        show();
        if (v.length === code.length) {
          if (v === code) { m.solved = true; Sound.play('ok'); setTimeout(() => m.close(true), 500); }
          else { Sound.play('fail'); out.classList.add('bad'); v = ''; }
        }
      };
      const pad = el('div', 'pad');
      for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫']) pad.append(btn(k, () => press(k)));
      s.append(pad); show();
      m.key = k => { if (/^[0-9]$/.test(k)) press(k); else if (k === 'Backspace') press('⌫'); };
    });
    return m.done.then(v => v === true);
  }

  /* ---------- ordering puzzle ---------- */
  function orderPuzzle({ title, intro, items, solution }) {
    const state = items.slice();
    const m = open((s, m) => {
      s.append(el('h3', '', title), el('p', 'dim', intro));
      const box = el('div', 'order'); s.append(box);
      const msg = el('p', 'dim', ''); msg.style.textAlign = 'center';
      const draw = () => {
        box.innerHTML = '';
        state.forEach((it, i) => {
          const r = el('div');
          const up = btn('▲', () => { if (i) { [state[i - 1], state[i]] = [state[i], state[i - 1]]; draw(); } });
          const dn = btn('▼', () => { if (i < state.length - 1) { [state[i + 1], state[i]] = [state[i], state[i + 1]]; draw(); } });
          up.setAttribute('aria-label', 'أعلى'); dn.setAttribute('aria-label', 'أسفل');
          r.append(el('b', '', String(i + 1)), el('span', '', it.label), up, dn);
          box.append(r);
        });
      };
      draw(); s.append(msg);
      row(s, btn('تأكيد الترتيب', () => {
        if (state.every((it, i) => it.id === solution[i])) { Sound.play('ok'); m.close(true); }
        else {
          Sound.play('glitch');
          const right = state.filter((it, i) => it.id === solution[i]).length;
          msg.textContent = 'الذاكرة ترفض هذا التسلسل. (' + right + ' في مكانها الصحيح)';
        }
      }, 'primary'));
    });
    return m.done.then(v => v === true);
  }

  /* ---------- radio ---------- */
  function radio({ freq, stations, onFreq }) {
    return open((s, m) => {
      s.append(el('h3', '', 'الراديو'));
      const dial = el('div', 'dial'); const meter = el('div', 'meter');
      for (let i = 0; i < 12; i++) { const b = el('i'); b.style.height = (6 + i) + 'px'; meter.append(b); }
      const range = el('input'); range.type = 'range'; range.min = 880; range.max = 1080; range.step = 1; range.value = Math.round(freq * 10);
      range.setAttribute('aria-label', 'التردد');
      const who = el('p', 'dim', 'حرّك المؤشر للبحث عن إشارة…'); const en = el('p', 'en'); const ar = el('p');
      const step = d => { range.value = +range.value + d; range.oninput(); };
      let hold = 0, heard = null, f = freq;
      range.oninput = () => { f = range.value / 10; dial.textContent = f.toFixed(1) + ' FM'; hold = 0; onFreq(f); };
      s.append(dial, meter, range);
      row(s, btn('◀ 0.1', () => step(-1)), btn('0.1 ▶', () => step(1))); s.lastChild.dir = 'ltr';
      s.append(who, en, ar);
      range.oninput();
      m.tick = dt => {
        let best = null, q = 0;
        for (const st of stations) { const k = 1 - Math.min(1, Math.abs(st.f - f) / .9); if (k > q) { q = k; best = st; } }
        [...meter.children].forEach((b, i) => b.classList.toggle('on', i < Math.round(q * 12 + Math.random() * .8)));
        const locked = best && Math.abs(best.f - f) < .05;
        Sound.staticLevel(locked ? .015 : .09 - q * .05, f);
        if (locked) {
          hold += dt;
          if (hold > .5 && heard !== best) {
            heard = best; who.textContent = best.name; en.textContent = best.en || ''; ar.textContent = best.text;
            best.en && Sound.speak(best.en, best.voice || 'radio');
            best.onHear && best.onHear(m);
          }
        } else if (heard && Math.abs(heard.f - f) > .15) {
          heard = null; who.textContent = q > .3 ? 'إشارة ضعيفة…' : 'تشويش'; en.textContent = ''; ar.textContent = '';
        }
      };
    });
  }

  /* ---------- menus ---------- */
  function settings(prefs, save, back) {
    return open(s => {
      s.append(el('h3', '', 'الإعدادات'));
      const slider = (label, key, apply) => {
        const r = el('label', 'opt'); r.append(el('span', '', label));
        const i = el('input'); i.type = 'range'; i.min = 0; i.max = 100; i.value = prefs[key] * 100;
        i.oninput = () => { prefs[key] = i.value / 100; apply(); save(); };
        r.append(i); s.append(r);
      };
      const toggle = (label, key) => {
        const r = el('div', 'opt'); r.append(el('span', '', label));
        const b = btn(prefs[key] ? 'مفعّل' : 'متوقف', () => { prefs[key] = !prefs[key]; b.textContent = prefs[key] ? 'مفعّل' : 'متوقف'; Sound.vol.voice = prefs.voice; save(); }, 'big');
        r.append(b); s.append(r);
      };
      slider('صوت الموسيقى', 'music', () => { Sound.vol.music = prefs.music; Sound.apply(); });
      slider('المؤثرات', 'sfx', () => { Sound.vol.sfx = prefs.sfx; Sound.apply(); });
      toggle('الأصوات الناطقة', 'voice');
      toggle('اهتزاز الشاشة والوميض', 'shake');
      s.append(el('p', 'dim', 'لوحة المفاتيح: الأسهم أو A/D للحركة، Shift للركض، مسافة للقفز، ↓ للانحناء، E للتفاعل، F المصباح، R الراديو، I الحقيبة، J الأدلة، Esc الإيقاف.'));
      s.append(el('p', 'dim', 'اللمس: اسحب العصا قليلاً للمشي، وحتى آخرها للركض، ولأسفل للانحناء.'));
      const fs = btn('ملء الشاشة', () => Game.fullscreen(), 'big');
      row(s, fs, btn(back ? 'رجوع' : 'تم', () => { back ? back() : close(); }, 'big primary'));
    });
  }

  function menu(title, entries, opt) {
    return open(s => {
      s.append(el('h3', '', title));
      if (opt && opt.note) s.append(el('p', 'dim', opt.note));
      const l = el('div', 'list');
      for (const e of entries) l.append(btn(e.name, e.fn, e.cls));
      s.append(l);
    }, opt || {});
  }

  function update(dt) {
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('#toast').hidden = true; }
    if (modal && modal.tick) modal.tick(dt);
    if (cur && !modal) {
      if (cur.n < cur.len) {
        const before = Math.floor(cur.n / 3);
        cur.n = Math.min(cur.len, cur.n + dt * 34);
        if (Math.floor(cur.n / 3) !== before && !cur.spoken && cur.voice) Sound.play('blip', { pitch: { luna: 520, voss: 220, voice: 110, e9: 300, me: 340, listener: 80 }[cur.voice] || 300 });
        paint();
      } else {
        cur.t += dt;
        if (cur.t > cur.hold) advance();
      }
    }
  }

  return { $, el, btn, toast, say, advance, clearDialog, open, close, doc, list, keypad, orderPuzzle, radio, settings, menu, update,
    get modal() { return modal; }, get talking() { return !!cur; } };
})();
