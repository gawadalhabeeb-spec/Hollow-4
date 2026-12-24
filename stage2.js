/* STAGE 2 — BELOW ZERO, THE FROZEN WORLD */
'use strict';
(() => {
  const { D, tip, npc, way, note } = Kit;
  const { areas, DOCS, ITEMS } = Game;

  ITEMS.fuse = { name: 'منصهر كهربائي', desc: 'منصهر صناعي ثقيل، ما زال بارداً كالثلج.' };

  Object.assign(DOCS, {
    g1: { title: 'تعليمات المولدات ١', type: 'paper', body: ['ثلاثة مولدات: الأحمر والأزرق والأصفر.', 'تحذير: لا تبدأ أبداً بالمولد الأحمر.'] },
    g2: { title: 'تعليمات المولدات ٢', type: 'paper', body: ['الأصفر يحمّل الشبكة، ولا يصح أن يكون آخر ما تشغّله.'] },
    g3: { title: 'تعليمات المولدات ٣', type: 'paper', body: ['الأزرق يدفئ الوقود. شغّله قبل الأصفر، وإلا احترق القاطع.'] },
    cacheVoss: { title: 'تسجيل مخبّأ — د. فوس', type: 'audio', voice: 'voss', en: 'I hid this from them. Every world keeps one memory of you. Do not trust the warm ones.', body: ['«خبّأت هذا عنهم. كل عالم يحتفظ بذكرى واحدة عنك. لا تثق بالذكريات الدافئة.»'] },
    cacheNote: { title: 'ورقة بخط يدك', type: 'paper', body: ['«إذا وجدت هذا مرة أخرى فأنت تمشي في الدائرة نفسها.', 'المرة الماضية وصلتُ إلى الغرفة الزجاجية. لا تنظر إليه طويلاً.»', '— E.H.'] },
    conductor: { title: 'ملاحظة على الجليد', type: 'paper', body: ['الظلال البعيدة لا تؤذي. إنها تقف حيث تركنا أشياءنا.', 'اتبعها… ثم أضئ الأرض.'] },
    digital: { title: 'ملف: النسخ الرقمية', type: 'file', body: ['كل نسخة تبدأ بنسبة استرجاع للذاكرة: ٠٪.', 'عند ١٠٠٪ لا تعود قادرة على التمييز بين نفسها والأصل.', '!SUBJECT 09 — ITERATIONS: 9'] },
    subjects: { title: 'سجل المحاولات', type: 'file', body: ['09-A … 09-C: لم تستيقظ.', '09-D … 09-G: استيقظت وتوقفت عند 03:17.', '09-H: بقيت خلف الزجاج.', '09-I: … (الحقل فارغ)'] },
    tapeA: { title: 'شريط: تحذير', type: 'audio', voice: 'voss', en: 'I saw your signature, Elliot. It is not too late. Do not enter that room.', body: ['د. فوس: «رأيت توقيعك على الموافقة. لم يفت الأوان. لا تدخل تلك الغرفة.»'] },
    tapeB: { title: 'شريط: المقهى', type: 'audio', voice: 'luna', en: "Promise me you won't. — I haven't signed anything yet, Luna.", body: ['لونا: «عدني أنك لن تفعل.»', 'إليوت: «لم أوقّع على أي شيء بعد يا لونا.»'] },
    tapeC: { title: 'شريط: الجلسة', type: 'audio', voice: 'voss', en: 'Session nine. Seal the door. It is too late for warnings now.', body: ['«الجلسة التاسعة. أغلقوا الباب. فات أوان التحذيرات.»'] },
    tapeD: { title: 'شريط: بث الإخلاء', type: 'audio', voice: 'voice', en: 'Three days after session nine. Anyone still in Greyhaven, leave now.', body: ['«بعد ثلاثة أيام من الجلسة التاسعة: من بقي في Greyhaven فليغادر الآن.»'] },
    tapeE: { title: 'شريط: بلا تاريخ', type: 'audio', voice: 'luna', en: "I remember the water above you. I told you: don't let it remember you.", body: ['لونا: «أتذكر الماء فوق رأسك. قلتُ لك: لا تدعه يتذكرك.»', 'تاريخ الملف: غداً.'] },
    voss9: { title: 'تسجيل د. فوس الأخير', type: 'audio', voice: 'voss', en: 'There was never one Elliot. There were nine attempts. And the one walking through these worlds... may not be the first.', body: ['«لم يكن هناك إليوت واحد قط. كانت تسع محاولات. والذي يمشي عبر هذه العوالم… قد لا يكون الأول.»'] },
  });

  const paint = (lines, y, col = '#e8f6ff', size = 10) => D.wallText(lines, col, y, size);
  const frozenFigure = (x) => ({ x, a: 1, gone: false });
  function updateFigures(G, list, dt) {
    for (const f of list) {
      if (!f.gone && Math.abs(G.P.x - f.x) < 130 && G.camX < f.x) { f.gone = true; G.sfx('crack', { vol: .6 }); }
      if (f.gone && f.a > 0) f.a -= dt * 1.8;
    }
  }
  const drawFigures = (G, list) => { for (const f of list) if (f.a > 0) npc.frozen(f.x, f.x > G.P.x ? -1 : 1, G.T + f.x, f.a * .8); };

  /* ============ 2A — the ice tunnel ============ */
  const ORDER = 'BYR';
  const seq = S => S.flags.b_seq || '';
  const gen = (k, id, x, col, label) => ({
    id: 'gen' + k, x, r: 24, label: S => seq(S).includes(k) ? 'المولد يعمل' : 'شغّل المولد ' + label, draw: D.generator(id, col, S => seq(S).includes(k) || S.flags.b_power),
    use: async G => {
      if (G.flag('b_power') || seq(G.S).includes(k)) return;
      const s = seq(G.S) + k;
      G.sfx('generator'); G.shake(2, .8); G.set('b_seq', s); await G.wait(.8);
      if (s.length < 3) return UI.toast('المولد ' + label + ' يعمل', s.length + ' من ٣. الترتيب مهم.');
      if (s === ORDER) { G.set('b_power'); G.sfx('ok'); G.cine(true); await G.wait(.4); await G.pan(2660, 1.6); G.sfx('door'); G.shake(3, 1); await G.wait(1.4); await G.pan(G.P.x, 1); G.unpan(); G.cine(false); UI.toast('الشبكة تعمل', 'بوابة المنشأة الرئيسية فُتحت'); }
      else { G.sfx('zap'); G.flicker(1.4); G.set('b_seq', ''); UI.toast('انقطع القاطع!', 'ترتيب خاطئ. توقفت المولدات الثلاثة. راجع الملاحظات.', 4.5); }
    },
  });
  areas.tunnel = {
    stage: 2, title: 'النفق الجليدي', bg: 'tunnel', width: 2800, spawn: 90, surface: 'ice', music: 'ice', amb: ['wind'], weather: 'snow', fog: .16, cold: true, dark: .12,
    zones: [{ type: 'ice', x: 260, w: 2540 }, { type: 'snow', x: 0, w: 259 }, { type: 'dark', x: 1500, w: 420, level: .93 }],
    lights: [180, 430, 710, 990, 1270, 2110, 2390, 2670].map(x => ({ x, y: 66, r: 70, a: .5 })),
    solids: [
      { x: 420, y: 158, w: 30, h: 22, kind: 'ice' },
      { x: 1004, y: 70, w: 14, h: 110, kind: 'frozendoor', when: S => !S.flags.b_breaker },
      { x: 1580, y: 152, w: 30, h: 28, kind: 'ice' },
      { x: 1980, y: 96, w: 90, h: 62, kind: 'beam' },
      { x: 2660, y: 80, w: 16, h: 100, kind: 'gate', electric: true, when: S => !S.flags.b_power },
    ],
    platforms: [{ x: 858, y: 148, w: 36, kind: 'ice' }, { x: 876, y: 120, w: 92, kind: 'ice' }],
    gaps: [{ x: 600, w: 50 }, { x: 1112, w: 140 }, { x: 2150, w: 92 }],
    movers: [{ x: 1114, y: 170, w: 36, ax: 100, period: 5.4 }, { x: 2152, y: 170, w: 30, ax: 58, period: 4, phase: 1 }],
    wind: G => G.P.x > 1270 && G.P.x < 1500 && Math.sin(G.T * 1.1) > .5 ? -55 : 0,
    objective: S => S.flags.b_power ? 'ادخل المنشأة الرئيسية' : 'شغّل المولدات الثلاثة بالترتيب الصحيح (' + seq(S).length + '/3) — الملاحظات ' + ['g1', 'g2', 'g3'].filter(d => S.docs.includes(d)).length + '/3',
    radio: [{ f: 103.7, name: 'لونا — مشوشة', en: "Ell… the cold is… not real. But you can still… die in it.", text: 'إلـ… البرد… ليس حقيقياً. لكنك قد… تموت فيه.', voice: 'luna' },
      { f: 88.6, name: 'صدى', en: 'Where am I? Where am I? Where am I?', text: 'أين أنا؟ أين أنا؟ — الصوت صوتك.', voice: 'e9' }],
    enter(G) {
      if (G.flag('b_intro')) return;
      (async () => {
        G.cine(true); G.pose('wake'); G.P.poseT = 0;
        await G.card('BELOW ZERO', 'المرحلة الثانية — العالم المتجمد', 3.6, true);
        G.flicker(1); await G.wait(1);
        for (let f = 1; f <= 5; f++) { G.P.poseT = f; await G.wait(f === 1 ? 1 : .5); }
        G.pose(null);
        G.sfx('static', { dur: 2 }); await G.me('الراديو… كل ما فيه تشويش.');
        await G.say('ساعة اليد', '٠٣:١٧ — مرة أخرى.', { en: '03:17 – AGAIN' });
        G.P.walkTo = 200; await G.wait(2.2);
        G.sfx('sting'); await G.me('«أهلاً بعودتك، الموضوع ٠٩».');
        await G.me('عودتي؟');
        G.set('b_intro'); G.cine(false); G.checkpoint(200);
        UI.toast('أرضية جليدية', 'الانزلاق يطيل مسافة التوقف. ابدأ الفرملة مبكراً.', 5);
      })();
    },
    triggers: [
      { id: 'cp1', x: 690, w: 90, run: G => G.checkpoint(700) },
      { id: 'cp2', x: 1040, w: 70, run: G => G.checkpoint(1060) },
      { id: 'cp3', x: 1270, w: 90, run: G => G.checkpoint(1280) },
      { id: 'cp4', x: 2090, w: 50, run: G => G.checkpoint(2100) },
      { id: 'cp5', x: 2260, w: 90, run: G => G.checkpoint(2270) },
      { id: 'movers', x: 1060, w: 50, run: () => UI.toast('منصة متحركة', tip('انتظر اقترابها ثم اقفز عليها', 'انتظر اقترابها ثم ▲'), 4.5) },
      { id: 'wind', x: 1300, w: 80, run: async G => { await G.me('الريح تدفعني إلى الخلف…'); } },
      { id: 'dark', x: 1470, w: 50, run: G => G.me('مظلم. ولا أثق بما قد أدوس عليه.') },
    ],
    objects: [
      { id: 'clock', x: 122, draw: D.screen('03:17', 'AGAIN') },
      { id: 'welcome', x: 268, draw: paint(['WELCOME BACK,', 'SUBJECT 09.'], 82) },
      gen('R', 'RED', 530, '#ff4a5e', 'الأحمر'),
      note('g1', 742, 'g1', 'ملاحظة مثبتة', D.pinned, { anim: 'interact', sparkY: 140 }),
      { id: 'breaker', x: 936, fy: 120, label: 'أعد تشغيل طاقة الباب', draw: D.lever(S => S.flags.b_breaker), use: async G => { if (G.flag('b_breaker')) return; G.set('b_breaker'); G.sfx('generator'); G.sfx('crack'); G.shake(2, 1); UI.toast('الباب المتجمد', 'ذاب القفل وارتفع الباب'); } },
      gen('B', 'BLUE', 1350, '#3fa0ff', 'الأزرق'),
      note('g2', 1712, 'g2', 'ورقة مجمدة', D.paper, { reveal: true }),
      { id: 'crack', x: 1856, reveal: true, spark: true, sparkY: 148, label: 'شقّ في الجدار — ممر سري', anim: 'door',
        draw: (c, o) => { c.fillStyle = '#02060e'; c.beginPath(); c.moveTo(o.x - 9, 180); c.lineTo(o.x - 5, 150); c.lineTo(o.x + 1, 138); c.lineTo(o.x + 4, 156); c.lineTo(o.x + 11, 180); c.fill(); },
        use: async G => { G.sfx('crack'); await G.goto('cache', 70); } },
      gen('Y', 'YELLOW', 2330, '#ffd23f', 'الأصفر'),
      note('g3', 2450, 'g3', 'ملاحظة على العمود', D.pinned, { anim: 'interact', sparkY: 140 }),
      way('gate', 2730, 'ادخل المنشأة', 'frozen', 60, D.door({ open: S => S.flags.b_power, label: 'FACILITY' }), { when: S => S.flags.b_power }),
    ],
  };

  areas.cache = {
    stage: 2, title: 'الممر السري', bg: 'tunnel', width: 520, spawn: 70, surface: 'ice', music: 'memory', amb: ['wind'], weather: 'snow', cold: true, dark: .5, solids: [],
    zones: [{ type: 'ice', x: 0, w: 520 }], lights: [{ x: 300, y: 150, r: 90, a: .8 }],
    objective: () => 'مخبأ صغير',
    objects: [
      way('out', 36, 'العودة إلى النفق', 'tunnel', 1856, D.door({ open: () => true, col: '#3a5a80' })),
      { id: 'w', x: 250, draw: paint(['09 09 09 09', '09 09 09 09', '09'], 70, '#9fd0ee', 9) },
      note('voss', 300, 'cacheVoss', 'مسجّل مخبّأ', D.table(D.recorder), { anim: 'interact', sparkY: 150 }),
      note('mine', 420, 'cacheNote', 'ورقة على الأرض', D.paper),
    ],
  };

  /* ============ 2A (cont.) — frozen station ============ */
  areas.frozen = {
    stage: 2, title: 'المحطة المتجمدة', bg: 'frozen', width: 1400, spawn: 60, surface: 'ice', music: 'ice', amb: ['wind'], weather: 'snow', fog: .22, cold: true,
    zones: [{ type: 'ice', x: 140, w: 420 }, { type: 'snow', x: 561, w: 200 }, { type: 'ice', x: 762, w: 638 }],
    solids: [
      { x: 330, y: 156, w: 34, h: 24, kind: 'ice' },
      { x: 1270, y: 60, w: 14, h: 120, kind: 'frozendoor', when: S => !S.flags.b_fuse },
    ],
    platforms: [{ x: 610, y: 150, w: 44, kind: 'ice' }, { x: 640, y: 122, w: 68, kind: 'ice' }, { x: 690, y: 96, w: 102, kind: 'ice' }],
    objective: S => S.flags.b_fuse ? 'ادخل مختبر الذاكرة' : S.items.includes('fuse') ? 'ركّب المنصهر في اللوحة قرب الباب' : 'ابحث عن منصهر لتشغيل باب المختبر',
    reset() { this.fig = [frozenFigure(470), frozenFigure(762), frozenFigure(1120)]; },
    triggers: [
      { id: 'in', x: 80, w: 60, run: async G => { await G.me('قطارات مدفونة تحت الجليد… مثل محطة Greyhaven تماماً.'); } },
      { id: 'voice', x: 880, w: 60, run: async G => {
        G.cine(true); G.sfx('glitch');
        await G.say('صوتك', 'أنت تمشي من الطريق نفسه كل مرة.', { en: 'You take the same way every time.', voice: 'echo', radio: true });
        await G.me('هذا… صوتي أنا.'); G.cine(false);
      } },
    ],
    objects: [
      way('back', 30, 'العودة إلى النفق', 'tunnel', 2710, D.door({ open: () => true, col: '#3a5a80' })),
      note('cond', 250, 'conductor', 'ملاحظة على الجليد', D.paper),
      { id: 'fuse', x: 758, fy: 96, label: 'التقط المنصهر', anim: 'pickup', spark: true, when: S => !S.items.includes('fuse') && !S.flags.b_fuse,
        draw: c => { c.fillStyle = '#c9a24a'; c.fillRect(754, 90, 9, 6); c.fillStyle = '#e8eef8'; c.fillRect(752, 90, 2, 6); c.fillRect(763, 90, 2, 6); }, use: async G => G.give('fuse') },
      note('digital', 1120, 'digital', 'ملف تحت الثلج', D.paper, { reveal: true }),
      { id: 'box', x: 1232, label: S => S.flags.b_fuse ? 'اللوحة تعمل' : 'لوحة المنصهرات', draw: D.lever(S => S.flags.b_fuse),
        use: async G => { if (G.flag('b_fuse')) return; if (!G.has('fuse')) { G.sfx('locked'); return G.me('خانة المنصهر فارغة.'); } G.S.items.splice(G.S.items.indexOf('fuse'), 1); G.set('b_fuse'); G.sfx('zap'); G.sfx('door'); G.shake(2, .8); } },
      way('lab', 1350, 'ادخل مختبر الذاكرة', 'memory', 60, D.door({ open: () => true, label: 'MEMORY' }), { when: S => S.flags.b_fuse }),
    ],
    update(G, dt) { updateFigures(G, this.fig, dt); },
    drawMid(ctx, G) { drawFigures(G, this.fig); },
  };

  /* ============ 2B — memory laboratory ============ */
  const tapes = S => ['tapeA', 'tapeB', 'tapeC', 'tapeD', 'tapeE'].filter(t => S.docs.includes(t)).length;
  // short holographic scenes: who stands where
  const SCENES = {
    tapeB: [['luna', 26, -1], ['me', -26, 1]], tapeA: [['voss', 26, -1], ['me', -22, 1]],
    tapeC: [['me', -6, 1], ['voss', -40, 1]], tapeE: [['e9', 24, -1], ['me', -26, 1]], tapeD: [],
  };
  const LINES = {
    tapeB: [['لونا', 'عدني أنك لن تفعل.', 'luna', "Promise me you won't."], ['إليوت (ذكرى)', 'لم أوقّع على أي شيء بعد يا لونا.', 'me']],
    tapeA: [['د. فوس (ذكرى)', 'رأيت توقيعك على الموافقة. لم يفت الأوان. لا تدخل تلك الغرفة.', 'voss', 'I saw your signature. It is not too late.']],
    tapeC: [['د. فوس (ذكرى)', 'الجلسة التاسعة. أغلقوا الباب. فات أوان التحذيرات.', 'voss', 'Session nine. Seal the door.']],
    tapeE: [['لونا (ذكرى؟)', 'أتذكر الماء فوق رأسك. قلتُ لك: لا تدعه يتذكرك.', 'luna', "Don't let it remember you."], ['إليوت', '…هذا لم يحدث بعد.', 'me']],
    tapeD: [['بث إخلاء', 'بعد ثلاثة أيام من الجلسة التاسعة: من بقي في Greyhaven فليغادر الآن.', 'voice', 'Three days after session nine. Leave now.']],
  };
  async function scene(G, id, x, lines) {
    const a = areas.memory; G.cine(true); G.sfx('glitch'); G.music('memory');
    a.holo = { id, x, a: 0 };
    await G.pan(x, .8);
    for (const [who, ar, voice, en] of lines) await G.say(who, ar, { voice, en });
    a.holo = null; G.sfx('glitch'); await G.pan(G.P.x, .7); G.unpan(); G.cine(false);
  }
  const station = (id, x) => ({
    id: 'p' + id, x, r: 30, label: S => S.docs.includes(id) ? 'أعد عرض الذكرى' : 'شغّل جهاز الذاكرة', draw: D.projector, spark: true, sparkY: 156,
    use: async G => {
      let lines = LINES[id];
      // memories drift once enough of them have been recovered
      if (G.S.docs.includes(id) && id === 'tapeB' && (tapes(G.S) >= 3)) lines = [['لونا', 'عدني أنك لن تفعل… مرة أخرى.', 'luna', "Promise me you won't. Again."], ['إليوت (ذكرى)', 'وقّعتُ بالفعل. قبل أن أعرفكِ.', 'me']];
      if (G.S.docs.includes(id) && id === 'tapeA' && (tapes(G.S) >= 4)) lines = [['د. فوس (ذكرى)', 'رأيت توقيعك التاسع. لا تدخل تلك الغرفة… هذه المرة.', 'voss', 'I saw your ninth signature.']];
      await scene(G, id, x, lines);
      if (!G.S.docs.includes(id)) { G.addDoc(id); if (tapes(G.S) === 5) await G.me('خمسة أشرطة. جهاز التحرير في آخر المختبر قد يرتّبها.'); }
    },
  });
  areas.memory = {
    stage: 2, title: 'مختبر الذاكرة', bg: 'memory', width: 1700, spawn: 60, surface: 'metal', music: 'memory', amb: ['lab', 'hum'], weather: 'dust',
    solids: [{ x: 1600, y: 60, w: 12, h: 120, kind: 'gate', when: S => !S.flags.b_memory }],
    platforms: [{ x: 1118, y: 148, w: 40 }, { x: 1144, y: 122, w: 88 }],
    objective: S => S.flags.b_memory ? 'ادخل قطاع التجارب' : tapes(S) < 5 ? 'استرجع الأشرطة: ' + tapes(S) + '/5' : 'رتّب الأشرطة في جهاز التحرير',
    reset() { this.holo = null; this.flash = null; },
    triggers: [
      { id: 'in', x: 80, w: 60, run: async G => { await G.me('هذه الأجهزة… تعرض أشياء من رأسي.'); } },
      { id: 'f1', x: 470, w: 50, run: async () => { areas.memory.flash = { id: 'tapeB', x: 560, t: 1.6 }; Sound.play('glitch'); } },
      { id: 'f2', x: 830, w: 50, run: async () => { areas.memory.flash = { id: 'tapeC', x: 930, t: 1.4 }; Sound.play('glitch'); } },
      { id: 'f3', x: 1260, w: 50, run: async G => { areas.memory.flash = { id: 'tapeE', x: 1340, t: 1.8 }; Sound.play('sting'); await G.wait(2); await G.me('رجل يشبهني… كان واقفاً هناك.'); } },
    ],
    objects: [
      way('back', 30, 'العودة إلى المحطة المتجمدة', 'frozen', 1330, D.door({ open: () => true })),
      station('tapeC', 280), station('tapeB', 660), station('tapeA', 1010),
      { ...station('tapeE', 1200), fy: 122, draw: (c, o, G) => { c.save(); c.translate(0, -58); D.projector(c, o, G); c.restore(); }, sparkY: 98 },
      note('tapeD', 1405, 'tapeD', 'شريط على الأرض', D.tape),
      { id: 'editor', x: 1545, r: 24, label: S => S.flags.b_memory ? 'التسلسل محفوظ' : 'جهاز تحرير الذاكرة', draw: D.terminal('#7fb4ff'),
        use: async G => {
          if (G.flag('b_memory')) return G.me('«هذه الذاكرة معدَّلة».');
          if (tapes(G.S) < 5) { G.sfx('locked'); return G.me('ينقصني ' + (5 - tapes(G.S)) + ' من الأشرطة.'); }
          const L = { tapeA: 'د. فوس: «رأيت توقيعك… لا تدخل الغرفة»', tapeB: 'المقهى: «لم أوقّع بعد»', tapeC: '«الجلسة التاسعة. أغلقوا الباب»', tapeD: 'بث: «بعد ثلاثة أيام من الجلسة»', tapeE: 'لونا: «أتذكر الماء فوق رأسك»' };
          const ok = await G.order({ title: 'رتّب تسلسل الأحداث', intro: 'من الأقدم إلى الأحدث. بعض الأشرطة قد يعود إلى ما لم يحدث بعد.',
            items: ['tapeC', 'tapeE', 'tapeA', 'tapeD', 'tapeB'].map(id => ({ id, label: L[id] })), solution: ['tapeB', 'tapeA', 'tapeC', 'tapeD', 'tapeE'] });
          if (!ok) return;
          G.cine(true); G.flicker(1.5); await G.wait(1);
          await G.say('النظام', 'التسلسل مطابق. تنبيه: تم العثور على ٤٧ تعديلاً على ذاكرة المستخدم.', { en: 'MEMORY INTEGRITY: COMPROMISED', voice: 'voice' });
          await scene(G, 'tapeB', 1400, [['إليوت (ذكرى)', 'وقّعتُ منذ زمن. أنا فقط لا أتذكر أي واحد مني فعلها.', 'me']]);
          G.cine(true); await G.me('ذاكرتي ليست موثوقة. ولا حتى هذه.');
          G.set('b_memory'); G.sfx('door'); G.cine(false); G.checkpoint(1545);
        } },
      way('next', 1665, 'ادخل قطاع التجارب', 'sector', 60, D.door({ open: () => true, label: 'SECTOR' }), { when: S => S.flags.b_memory }),
    ],
    update(G, dt) {
      if (this.holo && this.holo.a < 1) this.holo.a = Math.min(1, this.holo.a + dt * 2);
      if (this.flash) { this.flash.t -= dt; if (this.flash.t <= 0) this.flash = null; }
    },
    drawMid(ctx, G) {
      const show = (s, alpha) => {
        const flick = .8 + Math.sin(G.T * 31) * .2;
        ctx.fillStyle = `rgba(80,150,255,${.13 * alpha})`; ctx.fillRect(s.x - 56, 112, 112, 68);
        for (const [who, dx, face] of SCENES[s.id]) {
          const a = alpha * flick * .7;
          if (who === 'me') Game.sprite('elliot', Math.floor(G.T * 2) % 4, 0, s.x + dx, 180, face, { alpha: a });
          else npc[who](s.x + dx, face, a, G.T);
        }
        for (let y = 112; y < 180; y += 4) { ctx.fillStyle = `rgba(150,200,255,${.12 * alpha})`; ctx.fillRect(s.x - 56, y + (G.T * 14 % 4 | 0), 112, 1); }
      };
      if (this.holo) show(this.holo, this.holo.a);
      if (this.flash) show(this.flash, Math.min(1, this.flash.t));
    },
  };

  /* ============ 2C — experiment sector ============ */
  const watcher = (x, range, sp, ph) => ({ x, range, sp, ph, at: T => x + Math.sin(T * sp + ph) * range });
  const WATCHERS = [watcher(430, 90, .9, 0), watcher(720, 110, 1.1, 2)];
  const sectorHide = x => ({ id: 'h' + x, x, label: 'اختبئ في الخزانة', anim: false, draw: D.locker, use: async G => G.hide(areas.sector.objects.find(o => o.id === 'h' + x)) });
  const echoDoor = (id, x, speaks) => ({
    id, x, label: speaks ? 'افتح الباب A-1' : 'افتح الباب A-2', when: S => !S.flags.b_echo, anim: 'door', draw: D.door({ label: speaks ? 'A-1' : 'A-2' }),
    use: async G => {
      if (speaks) { G.sfx('door'); G.sfx('sting'); G.glitch(1); await G.wait(.6); return G.die('لم تكن لونا. كان الصدى.'); }
      G.set('b_echo'); G.sfx('ok'); G.sfx('door'); await G.me('صمت. والقفل انفتح.'); G.checkpoint(1240);
    },
  });
  const both = S => S.flags.b_sw1 && S.flags.b_sw2;
  areas.sector = {
    stage: 2, title: 'قطاع التجارب', bg: 'sector', width: 2400, spawn: 60, surface: 'metal', music: 'tension', amb: ['lab', 'hum'], weather: 'dust', cold: true, dark: .3, fog: .12,
    lights: [120, 370, 620, 870, 1120, 1370, 1620, 1870, 2120, 2370].map(x => ({ x, y: 62, r: 76, a: .65 })),
    covers: [{ x: 544, w: 32 }, { x: 854, w: 32 }],
    solids: [
      { x: 1225, y: 60, w: 12, h: 120, kind: 'gate', when: S => !S.flags.b_echo },
      { x: 1960, y: 60, w: 12, h: 120, kind: 'gate', electric: true, when: S => !both(S) },
      { x: 1730, y: 156, w: 28, h: 24, kind: 'crate' },
    ],
    objective: S => !S.flags.b_echo ? 'اعبر دون أن تُرصد… ولا تثق بالأصوات' : !both(S) ? 'فعّل مفتاحي الأمان (' + ((S.flags.b_sw1 ? 1 : 0) + (S.flags.b_sw2 ? 1 : 0)) + '/2)' : 'تابع إلى الغرفة الزجاجية',
    radio: [{ f: 103.7, name: 'لونا — الإشارة الحقيقية', en: "I never speak through doors. If you hear me behind one, that's not me.", text: 'أنا لا أتكلم من خلف الأبواب أبداً. إن سمعتني خلف باب، فهذه ليست أنا.', voice: 'luna' }],
    reset() { this.fig = [frozenFigure(660), frozenFigure(1500), frozenFigure(2180)]; this.seen = 0; this.trail = []; this.echo = null; this.wait = 2.6; this.say = 0; },
    triggers: [
      { id: 'in', x: 90, w: 60, run: async G => { await G.me('شاشات بأرقام… أشخاص مرقّمون.'); G.checkpoint(130); UI.toast('THE WATCHER', tip('تجنّب بقعة الضوء الأحمر: انحنِ ↓ خلف الصناديق المعدنية', 'تجنّب بقعة الضوء الأحمر: ▼ خلف الصناديق المعدنية'), 6); } },
      { id: 'cp2', x: 910, w: 60, run: G => G.checkpoint(930) },
      { id: 'call', x: 1030, w: 60, when: S => !S.flags.b_echo, run: async G => { await G.say('لونا؟ (من خلف الباب A-1)', 'إليوت… لا تذهب إلى البرج. افتح الباب، أنا هنا.', { en: "Elliot... if you can hear me, don't go to the tower. Open the door.", voice: 'echo' }); await G.me('نفس الكلمات… بالحرف. هل هذه هي؟'); } },
      { id: 'trail', x: 1270, w: 60, run: async G => { G.cine(true); G.sfx('glitch'); await G.me('هناك من يعيد خطواتي…'); G.cine(false); areas.sector.wait = 2.6; areas.sector.trail = []; UI.toast('THE ECHO', 'يكرر طريقك بعد ثوانٍ. اقفز فوقه أو اختبئ — لا تلمسه.', 6); } },
      { id: 'cp4', x: 2000, w: 60, run: G => G.checkpoint(2020) },
    ],
    objects: [
      way('back', 30, 'العودة إلى مختبر الذاكرة', 'memory', 1650, D.door({ open: () => true })),
      { id: 's1', x: 250, draw: D.screen('SUBJECT 03', 'LOST') },
      { id: 'c1', x: 560, draw: D.cover }, { id: 'c2', x: 870, draw: D.cover },
      note('subjects', 940, 'subjects', 'سجل على المكتب', D.table(D.paper), { sparkY: 156 }),
      echoDoor('dA', 1080, true), echoDoor('dB', 1170, false),
      { id: 's2', x: 1345, draw: D.screen('SUBJECT 09', 'ACTIVE') },
      { id: 'sw1', x: 1420, label: 'مفتاح الأمان ١', draw: D.lever(S => S.flags.b_sw1), use: async G => { if (G.flag('b_sw1')) return; if (!G.flag('b_sw2')) { G.sfx('locked'); return G.me('بلا طاقة. يغذّيه المفتاح البعيد في آخر الممر.'); } G.set('b_sw1'); G.sfx('zap'); UI.toast('مفتاح الأمان ١', 'البوابة المكهربة في آخر الممر فُتحت'); } },
      sectorHide(1640),
      { id: 'sw2', x: 1890, label: 'مفتاح الأمان ٢', draw: D.lever(S => S.flags.b_sw2), use: async G => { if (G.flag('b_sw2')) return; G.set('b_sw2'); G.sfx('zap'); UI.toast('مفتاح الأمان ٢', 'وصلت الطاقة إلى المفتاح ١ في أول الممر. ارجع إليه.'); } },
      { id: 's3', x: 2090, draw: D.screen('SUBJECT 08', 'BEHIND GLASS') },
      way('next', 2350, 'ادخل الغرفة الزجاجية', 'glass', 70, D.door({ open: () => true, label: 'OBSERVE' })),
    ],
    update(G, dt) {
      updateFigures(G, this.fig, dt);
      if (G.inCine) return;
      const P = G.P, S = G.S;
      // THE WATCHER
      let spotted = false;
      for (const w of WATCHERS) if (Math.abs(P.x - w.at(G.T)) < 24 && !G.isHidden()) spotted = true;
      this.seen = Math.max(0, this.seen + (spotted ? dt : -dt * 1.5));
      if (spotted) { this.say -= dt; if (this.say <= 0) { G.sfx('beep', { n: 8 }); this.say = .12; } }
      if (this.seen > .5) { this.seen = 0; G.sfx('zap'); G.die('رصدك المراقب'); return; }
      // THE ECHO — replays your own path a few seconds late
      const inZone = P.x > 1260 && P.x < 1955 && !(both(S));
      if (!inZone) { this.echo = null; this.trail = []; this.wait = 2.6; return; }
      if (!P.hidden) this.trail.push({ x: P.x, y: P.y, face: P.face, moving: Math.abs(P.vx) > 8 });
      if (this.wait > 0) { if (!P.hidden) this.wait -= dt; return; }
      if (this.trail.length) this.echo = this.trail.shift();
      else if (P.hidden) { this.echo = null; this.wait = 2.6; return; }
      const e = this.echo;
      if (e && !P.hidden && Math.abs(e.x - P.x) < 9 && Math.abs(e.y - P.y) < 24) G.die('لمسك الصدى');
    },
    drawMid(ctx, G) {
      drawFigures(G, this.fig);
      const e = this.echo;
      if (e) {
        const col = e.moving ? Math.floor(G.T * 12) % 8 : Math.floor(G.T * 3) % 4, row = e.y < 178 ? 3 : e.moving ? 2 : 0;
        const j = Math.random() < .12 ? (Math.random() - .5) * 8 : 0;
        Game.sprite('elliot09', e.y < 178 ? 0 : col, row, e.x + j, e.y, e.face, { alpha: .55 });
      }
    },
    drawTop(ctx, G) {
      for (const w of WATCHERS) {
        const cx = w.at(G.T);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(0, 40, 0, 180); g.addColorStop(0, 'rgba(255,40,70,.05)'); g.addColorStop(1, 'rgba(255,40,70,.3)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(w.x - 3, 40); ctx.lineTo(cx + 24, 180); ctx.lineTo(cx - 24, 180); ctx.lineTo(w.x + 3, 40); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#3a4156'; ctx.fillRect(w.x - 9, 28, 18, 10); ctx.fillStyle = '#ff3048'; ctx.fillRect(Math.round(w.x + (cx - w.x) * .06) - 2, 34, 4, 4);
      }
    },
  };

  /* ============ 2D — the glass room ============ */
  areas.glass = {
    stage: 2, title: 'غرفة الزجاج', bg: 'glass', width: 900, spawn: 70, surface: 'metal', music: 'tension', amb: ['hum'], cold: true,
    solids: [],
    dark: G => areas.glass.black || .08,
    lights: [],
    objective: S => S.flags.b_end ? 'اعبر البوابة الزرقاء' : S.flags.b_glass ? 'ابحث عن تسجيل الدكتور فوس' : 'اقترب من الزجاج',
    reset(G) { this.black = 0; this.clone = G.flag('b_glass') ? null : { x: 500, face: -1 }; this.k = G.flag('b_end') ? 1 : 0; this.banner = 0; },
    enter(G) { G.checkpoint(70); },
    triggers: [
      { id: 'mirror', x: 370, w: 90, when: S => !S.flags.b_glass, run: async G => {
        const a = areas.glass;
        G.cine(true); G.P.walkTo = 402; await G.wait(1.2); G.P.face = 1;
        await G.pan(450, 1);
        await G.me('…من أنت؟');
        for (let i = 0; i < 24; i++) { a.clone.x -= 2.4; await G.wait(.07); }
        await G.say('ELLIOT-09', 'أتظن أنك أنت الأصل؟', { en: "YOU THINK YOU'RE THE ORIGINAL?", voice: 'e9' });
        G.sfx('zap'); a.black = .995; G.sfx('sting'); await G.wait(2.2);
        a.clone = null; a.black = 0; G.sfx('glitch'); await G.wait(1);
        a.banner = 6; G.sfx('beep'); await G.wait(3);
        await G.me('الغرفة فارغة…');
        G.set('b_glass'); G.unpan(); G.cine(false);
      } },
    ],
    objects: [
      way('back', 30, 'العودة إلى قطاع التجارب', 'sector', 2320, D.door({ open: () => true })),
      { id: 'wall', x: 450, draw: D.glassWall },
      { id: 'mon', x: 618, draw: (c, o, G) => { if (G.flag('b_glass')) D.screen('ELLIOT-09', '87%')(c, { x: o.x, sy: 70 }, G); else D.screen('OBSERVATION', '03:17')(c, { x: o.x, sy: 70 }, G); } },
      { id: 'rec', x: 660, label: 'شغّل التسجيل', when: S => S.flags.b_glass && !S.flags.b_end, spark: true, sparkY: 150, anim: 'interact', draw: D.table(D.recorder),
        use: async G => {
          const a = areas.glass;
          G.cine(true); G.music('reveal'); G.sfx('static', { dur: 1 }); await G.wait(.8);
          G.addDoc('voss9', true);
          await G.say('د. فوس — تسجيل', 'لم يكن هناك إليوت واحد قط. كانت تسع محاولات. والذي يمشي عبر هذه العوالم… قد لا يكون الأول.', { en: 'There was never one Elliot. There were nine attempts. And the one walking through these worlds... may not be the first.', voice: 'voss', radio: true });
          await G.wait(1); G.sfx('static', { dur: 1.4 }); await G.anim('radio', .8); G.pose('radio');
          await G.say('لونا', 'إليوت، اسمعني جيداً. العالم التالي تحت الماء. ومهما فعلت… لا تدعه يتذكرك.', { en: "Elliot, listen carefully. The next world is underwater. And whatever you do... don't let it remember you.", voice: 'luna', radio: true });
          G.pose(null);
          await G.pan(790, 1.4); G.sfx('portal'); Sound.setAmbience(['water']); G.sfx('splash'); G.shake(3, 3);
          G.set('b_end'); await G.wait(3.8); await G.pan(G.P.x, 1); G.unpan(); G.cine(false);
        } },
      { id: 'portal', x: 800, when: S => S.flags.b_end, draw: (c, o, G) => D.portal('blue')(c, { x: o.x, k: areas.glass.k }, G) },
    ],
    update(G, dt) {
      if (G.flag('b_end') && this.k < 1) this.k = Math.min(1, this.k + dt * .35);
      if (this.banner > 0) this.banner -= dt;
      if (G.flag('b_end') && !G.inCine && !this.done && G.P.x > 772) {
        this.done = true;
        (async () => {
          G.cine(true); G.P.walkTo = 800; G.sfx('splash'); G.sfx('portal'); await G.wait(1.2); G.glitch(1.5); await G.fade(true);
          await G.card('BELOW ZERO', 'انتهت المرحلة الثانية', 4.5, true);
          await G.card('THE HOLLOW SIGNAL', 'يتبع… في العالم الغارق. الأدلة التي جمعتها: ' + G.S.docs.length, 6, true);
          G.title();
        })();
      }
    },
    drawBack(ctx, G) { if (this.clone) npc.e9(this.clone.x, this.clone.face, G.T, .95); },
    overlay(ctx, G) {
      if (this.banner > 0 && Math.sin(G.T * 20) > -.7) { ctx.fillStyle = 'rgba(2,10,24,.9)'; ctx.fillRect(0, 52, G.VW, 30); Props.text(ctx, 'ELLIOT-09: MEMORY RESTORATION 87%', G.VW / 2, 67, '#7fe8ff', 11); }
    },
  };
})();
