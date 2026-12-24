/* STAGE 1 — GREYHAVEN, THE LOST CITY */
'use strict';
const Kit = (() => {
  const { D } = Props;
  const touch = () => document.body.classList.contains('touch');
  const tip = (key, tap) => touch() ? tap : key;
  let shade = null;
  function silhouette(ctx, x, face, alpha, col = '#000') {
    const src = Game.pic('elliot'); if (!src) return;
    if (!shade || shade.col !== col) {
      shade = document.createElement('canvas'); shade.width = 48; shade.height = 48; shade.col = col;
      const g = shade.getContext('2d'); g.drawImage(src, 0, 0, 48, 48, 0, 0, 48, 48);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 48, 48);
    }
    ctx.save(); ctx.translate(Math.round(x), 180); ctx.scale(face, 1); ctx.globalAlpha = alpha; ctx.drawImage(shade, -24, -46); ctx.restore();
  }
  const npc = {
    luna: (x, face = -1, alpha = 1, t = 0) => Game.sprite('npc', Math.floor(t * 2) % 4, 0, x, 180, face, { alpha }),
    voss: (x, face = -1, alpha = 1, t = 0) => Game.sprite('npc', Math.floor(t * 2) % 4, 1, x, 180, face, { alpha }),
    listener: (x, face, t, alpha = 1) => Game.sprite('npc', Math.floor(t * 6) % 6, 0, x, 180, face, { alpha, h: 64, sy: 96 }),
    frozen: (x, face, t, alpha = 1) => Game.sprite('npc', Math.floor(t * 1.5) % 2, 0, x, 180, face, { alpha, sy: 160 }),
    e9: (x, face, t, alpha = 1) => Game.sprite('elliot09', Math.floor(t * 2.4) % 4, 0, x, 180, face, { alpha }),
  };
  /* an object that leads somewhere */
  const way = (id, x, label, to, tx, draw, extra) => ({ id, x, label, anim: 'door', draw, use: async G => { G.sfx('door'); await G.goto(to, tx); }, ...extra });
  const note = (id, x, doc, label, draw, extra) => ({ id, x, label, anim: 'pickup', draw, spark: true, use: async G => { await G.readDoc(doc); }, ...extra });
  return { D, touch, tip, silhouette, npc, way, note };
})();

(() => {
  const { D, tip, silhouette, npc, way, note } = Kit;
  const { areas, DOCS, ITEMS } = Game;

  Object.assign(ITEMS, {
    radio: { name: 'راديو قديم', desc: 'جهاز محمول بموجة FM. يلتقط إشارات لا يجب أن تكون موجودة.' },
    light: { name: 'مصباح يدوي', desc: 'يكشف المناطق المظلمة، وأحياناً أشياء لا تظهر إلا في ضوئه.' },
    idcard: { name: 'بطاقة هوية', desc: 'ELLIOT HAYES — العمر ٢٤. الصورة لك، لكنك لا تتذكر التقاطها.' },
    keycard: { name: 'بطاقة دخول Halden', desc: 'مستوى التصريح B. باسم الدكتور A. VOSS.' },
  });

  const portrait = (who) => g => {
    g.fillStyle = '#8c7b5c'; g.fillRect(0, 0, 120, 80); g.fillStyle = '#6e6048'; g.fillRect(0, 62, 120, 18);
    const draw = (sheet, sy, x) => { const i = Game.pic(sheet); i && g.drawImage(i, 0, sy, 48, 48, x, 20, 48, 48); };
    if (who === 'id') { g.fillStyle = '#c8c2b0'; g.fillRect(0, 0, 120, 80); g.fillStyle = '#41506a'; g.fillRect(8, 10, 44, 54); const i = Game.pic('elliot'); i && g.drawImage(i, 12, 8, 24, 24, 10, 14, 48, 48); g.fillStyle = '#2a241c'; g.font = 'bold 8px monospace'; g.fillText('HAYES, E.', 62, 24); g.fillText('AGE 24', 62, 38); for (let k = 0; k < 24; k++) g.fillRect(62 + k * 2, 50, 1 + (k * 7 % 3 ? 0 : 1), 14); }
    else { draw('npc', 48, 4); draw('elliot', 0, 34); draw('npc', 0, 64); g.fillStyle = 'rgba(150,110,50,.32)'; g.fillRect(0, 0, 120, 80); g.fillStyle = '#f0e6c8'; g.font = '7px monospace'; g.fillText('05.11.2078', 74, 76); }
  };

  Object.assign(DOCS, {
    idcard: { title: 'بطاقة الهوية', type: 'photo', photo: portrait('id'), body: ['الاسم: ELLIOT HAYES. العمر: ٢٤.', 'على ظهرها رقم مكتوب باليد: 09'] },
    clock: { title: 'الساعة المتوقفة', type: 'note', body: ['كل ساعات المحطة متوقفة عند اللحظة نفسها: 03:17.', 'الغبار على الزجاج سميك. لم يلمسها أحد منذ سنين.'] },
    warn: { title: 'الورقة المطوية', type: 'paper', en: "DON'T TRUST THE VOICE.", body: ['لا تثق بالصوت.', 'الخط… يشبه خطك تماماً.'] },
    n1: { title: 'مذكرة الصيانة', type: 'paper', body: ['من: قسم الصيانة', 'رمز باب الخدمة الجديد أربعة أرقام تخص القطار الأخير.', 'الرقم الأول: عدد عرباته.', 'الرقم الثاني: رقم الرصيف الذي غادر منه.'] },
    n2: { title: 'سجل قاطع التذاكر', type: 'paper', body: ['٠٥ / ١١ / ٢٠٧٨', 'الرحلة الأخيرة: سبع عربات، غادرت من الرصيف ٢.', 'لم تصل إلى أي محطة.'] },
    n3: { title: 'خربشة في الظلام', type: 'paper', body: ['لا تنسَ نهاية الرمز…', 'الرقمان الأخيران: دقائق الساعة حين توقف كل شيء.'] },
    news: { title: 'صحيفة Greyhaven', type: 'paper', en: 'A CITY GOES QUIET', body: ['مدينة تصمت — عدد ٨ تشرين الثاني ٢٠٧٨', 'خلال ليلة واحدة اختفى أكثر من أربعين ألف شخص من Greyhaven. الأبواب مقفلة من الداخل، والطعام على الموائد.', 'شركة Halden Cognition تنفي أي علاقة بين الاختفاء وأبحاثها على «حفظ الوعي».'] },
    photo: { title: 'صورة قديمة', type: 'photo', photo: portrait('group'), body: ['ثلاثة أشخاص يبتسمون: رجل بمعطف أبيض، وفتاة، وأنت.', 'التاريخ: ٢٠٧٨. يفترض أنك كنت في الحادية عشرة.', 'لكنك في الصورة… بعمرك الآن.'] },
    machine: { title: 'المجيب الآلي', type: 'audio', voice: 'luna', en: "It's me. If you forget again, count the eyes on the street.", body: ['«إنه أنا. إذا نسيتَ مرة أخرى… عُدَّ العيون في الشارع.»'] },
    diary: { title: 'دفتر الجارة', type: 'paper', body: ['٣ تشرين الثاني: الليلة سمعنا أصواتنا في الراديو.', 'كانت تقول أشياء لم نقلها بعد.', '٤ تشرين الثاني: زوجي ردَّ على الصوت. منذ ذلك الحين وهو لا يتذكر اسمي.'] },
    lunaTape: { title: 'تسجيل لونا — اليوم الثالث', type: 'audio', voice: 'luna', en: "Day three. Nobody answers. Elliot, I'm sorry I let you sign.", body: ['«اليوم الثالث. لا أحد يرد. إليوت… أنا آسفة لأنني تركتك توقّع.»'] },
    shopnote: { title: 'ورقة محل التصليح', type: 'paper', body: ['إلى المناوب الليلي:', 'بوابة Halden تُفتح بإرسال إشارة المناوبة على تردد الطوارئ.', 'التردد = ٩٥٫٠ زائد عدد العيون التي تراقب هذا الشارع.'] },
    memo1: { title: 'ملف: غاية المشروع', type: 'file', body: ['!PROJECT HOLLOW — CONFIDENTIAL', 'الهدف: نسخ الوعي البشري كاملاً إلى عوالم رقمية مستقلة.', 'النسخة تحتفظ بالذاكرة والصوت والخوف. لا تعرف أنها نسخة.'] },
    memo2: { title: 'ملف: الجدول الزمني', type: 'file', body: ['تأسس PROJECT HOLLOW في عام 2074 بإدارة د. A. VOSS.', '٢٠٧٦: أول نسخة تستيقظ. تسأل عن أمها.', '٢٠٧٨: المتطوع التاسع. بعدها لم يعد هناك متطوعون… لم يعد هناك أحد.'] },
    voss1: { title: 'تسجيل د. فوس — ١٤', type: 'audio', voice: 'voss', en: 'The copies are not the problem. Something in there is listening to them.', body: ['«النسخ ليست المشكلة. هناك شيء في الداخل… يُصغي إليها.»'] },
    copies: { title: 'ملف: نسخ مشوهة', type: 'file', body: ['العوالم الفرعية لم تُغلق بعد الفشل.', 'كل عالم يعيد بناء نفسه من ذكريات ناقصة، ويملأ الفراغات بما يشاء.', 'التوصية: عدم إيقاظ أي موضوع. !DO NOT WAKE'] },
    subject9: { title: 'ELLIOT HAYES — SUBJECT 09', type: 'file', body: ['!STATUS: ACTIVE', 'ELLIOT HAYES – SUBJECT 09', 'آخر تحديث: قبل أربع ساعات.', 'ملاحظة بخط اليد: «إذا استيقظ، لا تخبروه كم مرة استيقظ من قبل.»'] },
    vossFinal: { title: 'رسالة د. فوس', type: 'audio', voice: 'voss', en: 'Project Hollow was never designed to save the city. It was designed to preserve something that should never exist.', body: ['«لم يُصمَّم مشروع Hollow لإنقاذ المدينة. صُمِّم ليحفظ شيئاً ما كان يجب أن يوجد.»'] },
  });

  /* ============ 1A — the station ============ */
  areas.station = {
    stage: 1, title: 'محطة القطار المهجورة', bg: 'station', width: 1600, spawn: 120, surface: 'tile',
    music: 'station', amb: ['rainIn', 'hum'], weather: 'drip', fog: .18,
    solids: [
      { x: 708, y: 156, w: 30, h: 24, kind: 'crate' },
      { x: 746, y: 146, w: 26, h: 34, kind: 'crate' },
    ],
    platforms: [{ x: 952, y: 150, w: 40 }, { x: 984, y: 122, w: 82 }],
    gaps: [{ x: 838, w: 48 }],
    zones: [{ type: 'dark', x: 1130, w: 240, level: .95 }],
    lights: [{ x: 1480, y: 140, r: 46 }],
    objective: S => !S.flags.s_radio ? (S.items.includes('radio') ? 'شغّل الراديو' : 'ابحث حولك في المحطة')
      : !S.flags.s_door ? 'افتح باب الخدمة: اجمع ثلاث ملاحظات واستخرج الرمز (' + ['n1', 'n2', 'n3'].filter(d => S.docs.includes(d)).length + '/3)' : 'اخرج إلى المدينة',
    radio: [{ f: 94.0, name: 'تسجيل متكرر', en: "ELLIOT, YOU HAVE FOUR HOURS. THEY KNOW YOU'RE AWAKE.", text: 'إليوت، لديك أربع ساعات. إنهم يعرفون أنك استيقظت.' },
      { f: 101.2, name: 'إعلان المحطة', en: 'The last train has departed. Please do not wait.', text: 'غادر القطار الأخير. الرجاء عدم الانتظار.', voice: 'voice' }],
    onRadio(G) {
      if (G.flag('s_radio')) return false;
      (async () => {
        G.cine(true); G.sfx('static', { dur: 1.4 }); await G.wait(1.2);
        await G.say('؟؟؟', 'إليوت، لديك أربع ساعات. إنهم يعرفون أنك استيقظت.', { en: "ELLIOT, YOU HAVE FOUR HOURS. THEY KNOW YOU'RE AWAKE.", voice: 'radio', radio: true });
        G.flicker(2.4); await G.wait(1);
        this.shadow = { x: Math.min(1440, G.P.x + 330), a: 1 };
        await G.pan(this.shadow.x - 60, 1.6); G.sfx('sting'); await G.wait(1.6);
        await G.pan(G.P.x, 1.1); G.unpan();
        await G.me('هناك أحد… في آخر المحطة.');
        G.set('s_radio'); G.cine(false);
        UI.toast('نصيحة', tip('R للراديو — J لمراجعة الأدلة', 'أزرار الأسفل: الراديو والمصباح والحقيبة والأدلة'), 5);
      })();
      return true;
    },
    reset() { this.shadow = null; },
    enter(G) {
      if (G.flag('s_intro')) return;
      (async () => {
        G.cine(true); G.pose('wake'); G.P.poseT = 0;
        Sound.setAmbience(['rain']); G.sfx('whistle');
        await G.card('', '', 2.4, true);
        await G.card('GREYHAVEN – 2091', 'المدينة المفقودة', 3.4, true);
        Sound.setAmbience(this.amb); G.flicker(.6);
        await G.wait(1.4);
        for (let f = 1; f <= 5; f++) { G.P.poseT = f; await G.wait(f === 1 ? 1.2 : .55); }
        G.pose(null);
        await G.me('رأسي… أين أنا؟');
        await G.me('لا أتذكر كيف وصلت إلى هنا.');
        G.set('s_intro'); G.cine(false);
        UI.toast('الحركة', tip('الأسهم أو A/D للمشي — Shift للركض — مسافة للقفز — E للتفاعل', 'اسحب العصا للمشي، وحتى آخرها للركض. ▲ قفز و E تفاعل'), 7);
      })();
    },
    triggers: [
      { id: 'jump', x: 660, w: 30, run: () => UI.toast('القفز', tip('اضغط مسافة للقفز فوق الصناديق', 'اضغط ▲ للقفز فوق الصناديق')) },
      { id: 'run', x: 780, w: 40, run: () => UI.toast('فجوة!', tip('اضغط Shift مع الاتجاه ثم اقفز', 'ادفع العصا حتى آخرها ثم اضغط ▲'), 5) },
      { id: 'dark', x: 1100, w: 60, run: G => G.me(G.has('light') ? 'ظلام دامس. وقت المصباح.' : 'ظلام دامس. أحتاج إلى ضوء.') },
    ],
    objects: [
      { id: 'radio', x: 182, label: 'التقط الراديو', anim: 'pickup', spark: true, when: S => !S.items.includes('radio'), draw: D.radio,
        use: async G => { G.give('radio'); UI.$('#dock [data-act=radio]').classList.add('ping'); UI.toast('راديو قديم', tip('اضغط R لتشغيله', 'اضغط زر الراديو في الأسفل لتشغيله'), 6); } },
      { id: 'id', x: 262, label: 'التقط البطاقة', anim: 'pickup', spark: true, when: S => !S.items.includes('idcard'), draw: D.card, use: async G => { G.give('idcard'); await G.readDoc('idcard'); } },
      { id: 'board', x: 345, draw: D.board(['DEPARTURES', 'NO SERVICE']) },
      note('clock', 440, 'clock', 'افحص الساعة', D.clock, { anim: 'interact', spark: false }),
      note('warn', 552, 'warn', 'اقرأ الورقة', D.paper),
      note('n2', 670, 'n2', 'سجل قاطع التذاكر', D.paper),
      { id: 'locker', x: 915, label: 'افتح الخزانة', anim: 'door', draw: D.locker,
        use: async G => { if (G.has('light')) return G.me('خزانة فارغة.'); G.sfx('door'); G.give('light'); UI.toast('مصباح يدوي', tip('اضغط F لتشغيله', 'اضغط زر المصباح في الأسفل'), 5); } },
      note('n1', 1040, 'n1', 'مذكرة الصيانة', D.paper, { fy: 122 }),
      note('n3', 1245, 'n3', 'خربشة على الأرض', D.paper, { reveal: true }),
      { id: 'scrawl', x: 1245, reveal: true, draw: D.wallText(['THE MINUTES', 'REMEMBER'], '#d8d0b0', 108, 9) },
      { id: 'door', x: 1480, r: 22, label: S => S.flags.s_door ? 'اخرج إلى الشارع' : 'لوحة الرمز', draw: D.door({ open: S => S.flags.s_door, label: 'EXIT', col: '#3c4766' }),
        use: async G => {
          if (G.flag('s_door')) { G.sfx('door'); return G.goto('street', 70); }
          if (!G.has('radio') || !G.flag('s_radio')) return G.me('قبل أي شيء… ذلك الراديو. يجب أن أشغّله.');
          const ok = await G.keypad({ title: 'باب الخدمة الإلكتروني', hint: 'أربعة أرقام.', code: '7217' });
          if (!ok) return;
          G.set('s_door'); G.sfx('door'); G.cine(true); await G.wait(.9); G.flicker(1.2);
          await G.say('؟؟؟', 'كان عليك أن تبقى نائماً.', { en: 'YOU SHOULD HAVE STAYED ASLEEP.', voice: 'voice', radio: true });
          G.cine(false);
        } },
      { id: 'pad', x: 1502, draw: D.keypad },
    ],
    update(G, dt) {
      const s = this.shadow;
      if (s) {
        if (!s.gone && Math.abs(G.P.x - s.x) < 170) { s.gone = true; G.sfx('glitch'); G.flicker(.7); }
        if (s.gone) { s.a -= dt * 2.5; if (s.a <= 0) this.shadow = null; }
      }
    },
    drawMid(ctx) { const s = this.shadow; if (s) silhouette(ctx, s.x, -1, Math.max(0, s.a) * .92); },
  };

  /* ============ 1B — the streets ============ */
  const cam = x => ({ id: 'cam' + x, x, cy: 86, draw: D.camera });
  areas.street = {
    stage: 1, title: 'شوارع Greyhaven', bg: 'street', width: 2600, spawn: 70, surface: 'asphalt',
    music: 'street', amb: ['rain', 'wind'], weather: 'rain', fog: .3,
    zones: [{ type: 'water', x: 250, w: 70 }, { type: 'water', x: 1140, w: 90 }, { type: 'water', x: 1930, w: 80 }],
    solids: [
      { x: 455, y: 156, w: 80, h: 24, kind: 'car', col: '#5c3040' },
      { x: 1040, y: 156, w: 86, h: 24, kind: 'car', col: '#2c4a58' },
      { x: 1760, y: 156, w: 80, h: 24, kind: 'car', col: '#4a4660' },
      { x: 2090, y: 156, w: 78, h: 24, kind: 'car', col: '#5a4a2c' },
      { x: 2496, y: 108, w: 14, h: 72, kind: 'gate', electric: true, when: S => !S.flags.s_gate },
    ],
    steam: [610, 1390, 2250],
    objective: S => S.flags.s_gate ? 'ادخل مبنى الأبحاث' : S.docs.includes('shopnote') ? 'أرسل إشارة المناوبة من الراديو قرب بوابة المبنى' : 'استكشف المدينة وابحث عن طريقة لدخول مبنى الأبحاث',
    radio: [
      { f: 91.4, name: 'محطة أرقام', en: 'Nine. Nine. Nine. The ninth is awake.', text: 'تسعة. تسعة. تسعة. التاسع استيقظ.', voice: 'voice' },
      { f: 99.0, name: 'قناة المناوبة', en: 'Shift signal.', text: 'نغمة المناوبة تُرسَل…',
        onHear: (G, m) => {
          if (G.flag('s_gate')) return;
          if (G.P.x < 2300) return UI.toast('لا استجابة', 'الإشارة أضعف من أن تصل. اقترب من بوابة المبنى.');
          setTimeout(() => { m.close(); G.set('s_gate'); G.sfx('ok'); G.sfx('door'); UI.toast('البوابة فُتحت', 'مبنى Halden Cognition'); }, 900);
        } },
      { f: 103.7, name: 'همسٌ نسائي', en: "You don't remember me. That's all right. Don't believe everything you hear. Not even from me.", text: 'لا تتذكرني… لا بأس. لا تصدّق كل ما تسمعه، حتى مني.', voice: 'luna', when: S => !!S.flags.t_street_luna },
      { f: 106.2, name: 'بث طوارئ قديم — ٢٠٧٨', en: 'Residents must stay indoors. Do not answer your own voice.', text: 'على السكان البقاء في منازلهم. لا تردّوا على أصواتكم.', voice: 'voice' },
    ],
    triggers: [
      { id: 'out', x: 60, w: 80, run: async G => { G.cine(true); await G.wait(.8); await G.me('الشوارع… فارغة تماماً.'); await G.me('وكل تلك الأضواء ما زالت تعمل.'); G.cine(false); } },
      { id: 'cam', x: 290, w: 60, run: async G => { G.sfx('zap'); await G.me('تلك الكاميرا… استدارت نحوي.'); } },
      { id: 'screen', x: 940, w: 60, run: async G => { await G.me('الشاشات تعرض تاريخاً من عام ٢٠٧٨. ثلاث عشرة سنة.'); } },
      { id: 'luna', x: 1190, w: 80, run: async G => {
        G.cine(true); G.sfx('static', { dur: 1.6 }); G.flicker(.8); await G.wait(1);
        await G.anim('radio', .8); G.pose('radio'); G.P.act = null;
        await G.say('لونا', 'إليوت… إن كنت تسمعني، لا تذهب إلى البرج. الأمر ليس كما تظن.', { en: "Elliot... if you can hear me, don't go to the tower. It's not what you think.", voice: 'luna', radio: true });
        G.sfx('crack'); G.sfx('static', { dur: 1.2 }); await G.wait(1);
        G.pose(null); await G.me('من أنتِ؟ …ألو؟'); await G.me('انقطع الاتصال.'); G.cine(false);
      } },
      { id: 'watch', x: 1880, w: 60, run: async function (G) { const a = areas.street; a.figure = { x: G.P.x + 190, t: 0 }; G.sfx('sting'); await G.wait(1.3); a.figure = null; G.glitch(.4); await G.me('شيء طويل كان يقف هناك. أنا متأكد.'); } },
    ],
    objects: [
      way('back', 36, 'العودة إلى المحطة', 'station', 1470, D.door({ open: () => true, label: 'STATION' })),
      { id: 'scr1', x: 180, draw: D.screen('05.11.2078', 'STAY INDOORS') },
      cam(330), note('news', 405, 'news', 'اقرأ الصحيفة', D.news),
      way('apt', 660, 'ادخل شقق رقم ٧', 'apartment', 60, D.door({ label: 'APT 7', col: '#59404a', labelCol: '#ffcf9a' })),
      cam(880),
      { id: 'scr2', x: 985, draw: D.screen('05.11.2078', 'DO NOT ANSWER') },
      way('shop', 1500, 'ادخل محل تصليح الراديو', 'shop', 60, D.door({ label: 'REPAIRS', col: '#3d5058' })),
      cam(1690),
      { id: 'scr3', x: 1900, draw: D.screen('05.11.2078', 'WE ARE SAFE') },
      cam(2320),
      { id: 'intercom', x: 2462, label: 'اضغط جهاز الاتصال', when: S => !S.flags.s_gate, draw: D.keypad,
        use: async G => { G.sfx('beep'); await G.say('البوابة', 'بانتظار إشارة المناوبة على تردد الطوارئ.', { en: 'Awaiting shift signal.', voice: 'voice' }); } },
      way('lab', 2560, 'ادخل مبنى الأبحاث', 'lab', 60, D.door({ label: 'HALDEN', col: '#46566e' }), { when: S => S.flags.s_gate }),
    ],
    reset() { this.figure = null; },
    update(G, dt) { if (this.figure) this.figure.t += dt; },
    drawMid(ctx) { if (this.figure) npc.listener(this.figure.x, -1, 0, .85); },
  };

  areas.apartment = {
    stage: 1, title: 'الشقة رقم ٧', bg: 'apartment', width: 600, spawn: 60, surface: 'wood', music: 'home', amb: ['rainIn'], weather: 'dust',
    solids: [], objective: () => 'ابحث في الشقة',
    objects: [
      way('out', 34, 'اخرج إلى الشارع', 'street', 660, D.door({ open: () => true, col: '#59404a' })),
      { id: 'tbl', x: 190, draw: D.table(D.recorder) },
      note('machine', 190, 'machine', 'شغّل المجيب الآلي', null, { anim: 'interact', sparkY: 150 }),
      { id: 'tbl2', x: 336, draw: D.frame && ((c, o, G) => D.frame(c, { x: o.x, fy: 158 }, G)) },
      note('photo', 336, 'photo', 'انظر إلى الصورة', null, { anim: 'interact', sparkY: 144 }),
      note('diary', 505, 'diary', 'دفتر على الرف', (c, o) => { c.fillStyle = '#d8ceb0'; c.fillRect(o.x - 5, 138, 10, 4); }, { anim: 'interact', sparkY: 136 }),
    ],
  };

  areas.shop = {
    stage: 1, title: 'محل تصليح الراديو', bg: 'shop', width: 560, spawn: 60, surface: 'wood', music: 'home', amb: ['rainIn', 'hum'], weather: 'dust',
    solids: [], objective: () => 'ابحث في المحل',
    radio: [{ f: 96.3, name: 'جهاز تحت التصليح', en: 'Is anyone there? I can hear you breathing.', text: 'هل من أحد؟ أسمع أنفاسك.', voice: 'voice' }],
    objects: [
      way('out', 34, 'اخرج إلى الشارع', 'street', 1500, D.door({ open: () => true, col: '#3d5058' })),
      note('tape', 366, 'lunaTape', 'استمع إلى الشريط', (c, o, G) => D.recorder(c, { x: o.x, fy: 138 }, G), { anim: 'interact', sparkY: 122 }),
      note('note', 462, 'shopnote', 'ورقة على الرف', (c, o) => { c.fillStyle = '#e6dfc8'; c.fillRect(o.x - 5, 128, 10, 7); }, { anim: 'interact', sparkY: 124 }),
    ],
  };

  /* ============ 1C — Halden research building ============ */
  const units = S => ['s_u1', 's_u2', 's_u3'].filter(k => S.flags[k]).length;
  const unit = (n, x, fy, col) => ({
    id: 'u' + n, x, fy, r: 24, label: S => S.flags['s_u' + n] ? 'الوحدة تعمل' : 'شغّل وحدة الطاقة ' + n, draw: D.generator('PWR ' + n, col, S => S.flags['s_u' + n]),
    use: async G => {
      if (G.flag('s_u' + n)) return;
      G.sfx('generator'); G.shake(2, 1); G.set('s_u' + n); await G.wait(.6);
      UI.toast('وحدة الطاقة ' + n, 'الطاقة ' + units(G.S) + ' من ٣');
      if (units(G.S) === 3) await G.me('الوحدات الثلاث تعمل. المصعد في الخلف — عليّ العودة إليه.');
    },
  });
  areas.lab = {
    stage: 1, title: 'مبنى أبحاث Halden', bg: 'lab', width: 2200, spawn: 60, surface: 'metal', music: 'lab', amb: ['lab', 'hum'], weather: 'dust',
    solids: [
      { x: 130, y: 100, w: 76, h: 58, kind: 'beam' },
      { x: 300, y: 156, w: 28, h: 24, kind: 'crate' },
      { x: 862, y: 60, w: 12, h: 120, kind: 'gate', electric: true, when: S => !S.flags.s_lever },
      { x: 1152, y: 60, w: 12, h: 120, kind: 'gate', when: S => !S.flags.s_card },
      { x: 1620, y: 90, w: 84, h: 68, kind: 'beam' },
      { x: 1800, y: 154, w: 26, h: 26, kind: 'crate' },
    ],
    platforms: [{ x: 338, y: 134, w: 130 }, { x: 728, y: 150, w: 36 }, { x: 752, y: 122, w: 92 }],
    gaps: [{ x: 1318, w: 96 }],
    movers: [{ x: 1320, y: 170, w: 32, ax: 60, period: 4.2 }],
    zones: [{ type: 'dark', x: 930, w: 170, level: .93 }, { type: 'dark', x: 1780, w: 240, level: .9 }],
    steam: [560, 1500],
    objective: S => units(S) < 3 ? 'أعد الطاقة إلى المصعد: ' + units(S) + '/3 وحدات' : 'اصعد بالمصعد',
    radio: [{ f: 97.5, name: 'قناة داخلية', en: 'Third floor, the subject is moving again.', text: 'الطابق الثالث: الموضوع يتحرك من جديد.', voice: 'voss' },
      { f: 103.7, name: 'لونا', en: "I can't see you in there. Keep your light on.", text: 'لا أستطيع رؤيتك هناك. أبقِ مصباحك مضاءً.', voice: 'luna' }],
    triggers: [
      { id: 'in', x: 56, w: 50, run: async G => { await G.me('Halden Cognition… الشركة التي ذكرتها الصحيفة.'); } },
      { id: 'crouch', x: 90, w: 30, run: () => UI.toast('سقف منهار', tip('اضغط مطولاً على ↓ للانحناء والعبور', 'اضغط ▼ مطولاً مع العصا للزحف'), 5) },
      { id: 'cp1', x: 880, w: 60, run: G => G.checkpoint(900) },
      { id: 'cp2', x: 1200, w: 80, run: G => G.checkpoint(1220) },
      { id: 'cp3', x: 1450, w: 80, run: G => G.checkpoint(1470) },
      { id: 'see', x: 1500, w: 60, run: async G => { G.sfx('heart'); await G.wait(.5); await G.me('سمعت خطوات فوقي…'); G.sfx('heavy', { pan: .6 }); await G.wait(.5); G.sfx('heavy', { pan: .2 }); } },
    ],
    objects: [
      way('out', 34, 'العودة إلى الشارع', 'street', 2540, D.door({ open: () => true })),
      note('memo1', 254, 'memo1', 'ملف على المكتب', D.table(D.paper), { sparkY: 156 }),
      unit(1, 425, 134, '#ffb04a'),
      note('term', 545, 'copies', 'اقرأ شاشة الحاسوب', D.terminal(), { anim: 'interact' }),
      { id: 'elev', x: 676, r: 24, label: S => units(S) < 3 ? 'المصعد (بلا طاقة)' : 'استخدم المصعد', draw: D.elevator(units),
        use: async G => {
          if (units(G.S) < 3) { G.sfx('locked'); return G.me('المصعد ميت. يحتاج إلى ثلاث وحدات طاقة (' + units(G.S) + '/3).'); }
          G.cine(true); G.sfx('elevator'); G.shake(1.5, 3); await G.wait(3); G.cine(false); await G.goto('archive', 80);
        } },
      { id: 'lever', x: 808, fy: 122, label: 'ارفع العتلة', draw: D.lever(S => S.flags.s_lever), use: async G => { if (G.flag('s_lever')) return; G.set('s_lever'); G.sfx('zap'); G.sfx('door'); UI.toast('البوابة المكهربة', 'انقطع عنها التيار وفُتحت'); } },
      note('memo2', 968, 'memo2', 'ملف على الأرض', D.paper),
      { id: 'drawer', x: 1055, label: S => S.items.includes('keycard') ? 'درج فارغ' : 'درج د. فوس (مقفل)', draw: D.drawer,
        use: async G => {
          if (G.has('keycard')) return;
          const ok = await G.keypad({ title: 'درج د. فوس', hint: 'على الدرج ورقة لاصقة: «السنة التي بدأ فيها كل شيء».', code: '2074' });
          if (ok) G.give('keycard');
        } },
      { id: 'reader', x: 1136, label: 'قارئ البطاقات', when: S => !S.flags.s_card, draw: D.keypad,
        use: async G => { if (!G.has('keycard')) { G.sfx('locked'); return G.me('يحتاج إلى بطاقة دخول.'); } G.set('s_card'); G.sfx('ok'); G.sfx('door'); G.checkpoint(1136); } },
      unit(2, 1462, null, '#3fd0ff'),
      note('voss', 1555, 'voss1', 'مسجّل صوتي', D.table(D.recorder), { anim: 'interact', sparkY: 150 }),
      { id: 'cov', x: 1760, draw: D.cover },
      unit(3, 1958, null, '#ff6fae'),
      { id: 'writing', x: 2090, reveal: true, draw: D.wallText(['WHO WAKES YOU', 'EVERY TIME?'], '#ff8a9a', 80, 9) },
    ],
  };

  /* ============ the archive, where the Listener finds you ============ */
  areas.archive = {
    stage: 1, title: 'غرفة التحكم — الطابق الأعلى', bg: 'control', width: 800, spawn: 80, surface: 'metal', music: 'tension', amb: ['hum'],
    solids: [], lights: [],
    objective: S => S.docs.includes('subject9') ? 'اهرب! الباب في آخر الغرفة' : 'افحص غرفة التحكم',
    reset(G) { this.L = G.S.docs.includes('subject9') ? { x: -40, t: 0 } : null; if (this.L) Sound.setMood('chase'); },
    enter(G) { if (this.L) Sound.setMood('chase'); },
    objects: [
      { id: 'file', x: 420, label: 'افتح الملف', anim: 'pickup', spark: true, sparkY: 154, when: S => !S.docs.includes('subject9'), draw: D.table(D.paper),
        use: async G => {
          await G.readDoc('subject9');
          G.cine(true); await G.me('موضوع… رقم تسعة؟'); await G.me('هذا اسمي.');
          G.flicker(2); G.sfx('sting'); await G.wait(1.2);
          areas.archive.L = { x: Math.max(20, G.P.x - 270), t: 0 };
          await G.pan(areas.archive.L.x + 80, 1); G.sfx('heavy'); await G.wait(1.4); await G.pan(G.P.x, .7); G.unpan();
          Sound.setMood('chase'); G.cine(false); G.sync();
          UI.toast('اهرب!', 'لا يمكنك مواجهته. اركض إلى الباب.', 4);
        } },
      { id: 'door', x: 750, r: 26, label: S => S.docs.includes('subject9') ? 'اهرب عبر الباب' : 'باب مقفل', draw: D.door({ open: S => S.docs.includes('subject9') }),
        use: async G => { if (!G.S.docs.includes('subject9')) { G.sfx('locked'); return; } G.sfx('door'); await G.goto('corridor', 70); } },
    ],
    update(G, dt) {
      const L = this.L; if (!L || G.inCine) return;
      L.t += dt; L.x += 46 * dt; heartbeat(G, L, dt);
      if (Math.abs(L.x - G.P.x) < 16 && !G.isHidden()) G.die('أمسك بك المستمع');
    },
    drawMid(ctx) { if (this.L) npc.listener(this.L.x, 1, this.L.t); },
  };

  function heartbeat(G, L, dt) {
    const d = Math.abs(L.x - G.P.x);
    L.hb = (L.hb || 0) - dt; if (L.hb <= 0 && d < 300) { L.hb = .35 + d / 300; G.sfx('heart', { vol: 1.1 - d / 320 }); }
    L.st = (L.st || 0) - dt; if (L.st <= 0 && d < 420) { L.st = .52; G.sfx('heavy', { vol: Math.max(.1, 1 - d / 420), pan: (L.x - G.P.x) / 250 }); }
  }

  /* ============ 1D — the chase ============ */
  const hideSpot = (x) => ({ id: 'h' + x, x, label: 'اختبئ في الخزانة', anim: false, draw: D.locker, use: async G => G.hide(areas.corridor.objects.find(o => o.id === 'h' + x)) });
  const slam = (id, x, flag) => ({ id, x: x - 14, r: 18, label: 'افتح الباب', anim: 'door', when: S => !S.flags[flag], draw: null, use: async G => { G.sfx('door'); G.set(flag); } });
  areas.corridor = {
    stage: 1, title: 'ممرات المختبر', bg: 'corridor', width: 2600, spawn: 70, surface: 'concrete', music: 'chase', amb: ['hum'], dark: .22,
    lights: [180, 420, 660, 900, 1140, 1380, 1620, 1860, 2100, 2340, 2540].map(x => ({ x, y: 70, r: 80, a: .7 })),
    solids: [
      { x: 300, y: 156, w: 30, h: 24, kind: 'crate' },
      { x: 500, y: 96, w: 72, h: 62, kind: 'beam' },
      { x: 690, y: 152, w: 28, h: 28, kind: 'crate' },
      { x: 826, y: 60, w: 12, h: 120, kind: 'gate', when: S => !S.flags.c_d1 },
      { x: 1384, y: 60, w: 12, h: 120, kind: 'gate', when: S => !S.flags.c_p2 },
      { x: 1900, y: 96, w: 60, h: 62, kind: 'beam' },
      { x: 2110, y: 150, w: 30, h: 30, kind: 'crate' },
      { x: 2320, y: 60, w: 12, h: 120, kind: 'gate', when: S => !S.flags.c_d2 },
    ],
    gaps: [{ x: 1700, w: 52 }],
    covers: [{ x: 1244, w: 32 }],
    objective: S => S.flags.c_p2 ? 'اركض إلى غرفة التحكم الرئيسية' : 'اهرب من المستمع',
    reset(G) {
      this.L = null; this.wait = 0;
      const x = G.P.x, F = G.S.flags;
      if (x < 800) this.L = { x: x - 170, t: 0, mode: 'chase', v: 62, delay: 1.2 };
      else if (x >= 1400 && F.c_p3) this.L = { x: x - 260, t: 0, mode: 'chase', v: 72, delay: .8 };
      if (!F.c_p2) delete F.t_corridor_patrol;
    },
    triggers: [
      { id: 'cp1', x: 850, w: 80, run: async G => { areas.corridor.L = null; G.sfx('door'); G.shake(3, .5); G.checkpoint(866); await G.me('أغلقته خلفي… لكن ذلك لن يوقفه طويلاً.'); } },
      { id: 'patrol', x: 1000, w: 340, once: false, when: S => !S.flags.c_p2, run: async G => {
        G.flicker(1.6); G.sfx('sting');
        areas.corridor.L = { x: G.P.x + 390, t: 0, mode: 'patrol', v: 58, face: -1 };
        UI.toast('اختبئ!', 'خزانة (E) أو انحنِ خلف الصندوق المعدني', 4.5);
      } },
      { id: 'cp2', x: 1415, w: 80, run: async G => { G.checkpoint(1430); } },
      { id: 'first', x: 1520, w: 80, run: async G => {
        G.cine(true); G.flicker(1.5); await G.wait(.6);
        await G.say('؟؟؟', 'لستَ إليوت الأول.', { en: 'YOU ARE NOT THE FIRST ELLIOT.', voice: 'voice', radio: true });
        G.sfx('sting'); G.set('c_p3');
        areas.corridor.L = { x: G.P.x - 240, t: 0, mode: 'chase', v: 72, delay: .7 };
        G.cine(false);
      } },
    ],
    objects: [
      slam('d1', 826, 'c_d1'),
      hideSpot(1110), hideSpot(1190), { id: 'cov', x: 1260, draw: D.cover },
      hideSpot(2000),
      slam('d2', 2320, 'c_d2'),
      { id: 'core', x: 2545, r: 26, label: 'ادخل غرفة التحكم', anim: 'door', draw: D.door({ open: () => true, label: 'CONTROL', labelCol: '#ff9aa8' }), use: async G => { G.sfx('door'); await G.goto('core', 70); } },
    ],
    update(G, dt) {
      const L = this.L, P = G.P;
      if (G.inCine) return;
      if (!L) {
        // after hiding during a pursuit it circles back behind you
        if (this.wait > 0 && !P.hidden) { this.wait -= dt; if (this.wait <= 0) this.L = { x: P.x - 250, t: 0, mode: 'chase', v: 68, delay: .3 }; }
        return;
      }
      L.t += dt; heartbeat(G, L, dt);
      const hidden = G.isHidden(), d = P.x - L.x;
      if (L.mode === 'chase') {
        if (L.delay > 0) { L.delay -= dt; return; }
        L.face = 1;
        L.x += (d > 330 ? 120 : L.v) * dt;
        if (hidden && d < -210) { this.L = null; this.wait = 1.6; return; }
      } else if (L.mode === 'patrol') {
        L.x -= L.v * dt; L.face = -1;
        if (!hidden && d < 0 && d > -120) { L.mode = 'hunt'; G.sfx('sting'); G.glitch(.5); }
        if (d > 210 || L.x < 870) { this.L = null; G.set('c_p2'); G.sfx('door'); UI.toast('ابتعد', 'انفتح الباب أمامك'); return; }
      } else if (L.mode === 'hunt') { L.face = Math.sign(d) || 1; L.x += L.face * 150 * dt; }
      if (Math.abs(L.x - P.x) < 15 && !hidden) G.die('أمسك بك المستمع');
    },
    drawMid(ctx) { const L = this.L; if (L) npc.listener(L.x, L.face || 1, L.t); },
    overlay(ctx, G) { if (Math.sin(G.T * 3.1) + Math.sin(G.T * 7.7) > 1.55) { ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fillRect(0, 0, G.VW, 216); } ctx.fillStyle = `rgba(150,10,30,${.05 + .04 * Math.sin(G.T * 5)})`; ctx.fillRect(0, 0, G.VW, 216); },
  };

  /* ============ 1E — the main control room & the gate ============ */
  function drawMap(ctx, G, m) {
    const W = G.VW, x0 = W / 2 - 150, y0 = 24;
    ctx.fillStyle = 'rgba(2,8,20,.93)'; ctx.fillRect(x0, y0, 300, 150); ctx.strokeStyle = '#3fd0ff'; ctx.lineWidth = 1; ctx.strokeRect(x0 + .5, y0 + .5, 299, 149);
    if (m.phase === 1) {
      ctx.strokeStyle = '#1f6a90';
      for (let i = 0; i < 13; i++) { const n = Math.min(1, Math.max(0, m.t * 1.4 - i * .08)); ctx.beginPath(); ctx.moveTo(x0 + 12 + i * 23, y0 + 16); ctx.lineTo(x0 + 24 + i * 21, y0 + 16 + 120 * n); ctx.stroke(); }
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x0 + 8, y0 + 24 + i * 22); ctx.lineTo(x0 + 292, y0 + 18 + i * 23); ctx.stroke(); }
      ctx.fillStyle = '#ff5a7a'; const b = 3 + Math.sin(G.T * 6) * 1.5; ctx.fillRect(W / 2 - b / 2, y0 + 75 - b / 2, b, b);
      Props.text(ctx, 'GREYHAVEN', W / 2, y0 + 12, '#bfefff', 9);
    } else {
      const worlds = [['bg_street_main', 'GREYHAVEN', 300], ['bg_tunnel_main', 'BELOW ZERO', 260], ['bg_memory_main', '?????', 400], ['bg_glass_main', '?????', 240]];
      worlds.forEach(([n, label, sx], i) => {
        const x = x0 + 10 + (i % 2) * 146, y = y0 + 8 + (i / 2 | 0) * 71, k = Math.min(1, Math.max(0, m.t - i * .5));
        ctx.globalAlpha = k; const im = Game.pic(n); if (im) ctx.drawImage(im, sx, 40, 260, 140, x, y, 134, 60);
        if (i > 1) { ctx.fillStyle = 'rgba(0,10,40,.55)'; ctx.fillRect(x, y, 134, 60); }
        ctx.strokeStyle = '#6fd8ff'; ctx.strokeRect(x + .5, y + .5, 133, 59); Props.text(ctx, label, x + 67, y + 52, '#ffffff', 8); ctx.globalAlpha = 1;
      });
    }
  }
  areas.core = {
    stage: 1, title: 'غرفة التحكم الرئيسية', bg: 'control', width: 800, spawn: 70, surface: 'metal', music: 'tension', amb: ['hum', 'lab'],
    solids: [],
    objective: S => S.flags.s_portal ? 'اعبر البوابة' : 'شغّل الجهاز القديم',
    reset(G) { this.map = null; this.k = G.flag('s_portal') ? 1 : 0; },
    enter(G) { G.checkpoint(70); if (this.k) Sound.setMood('reveal'); },
    objects: [
      { id: 'console', x: 380, r: 36, label: 'شغّل الجهاز القديم', when: S => !S.flags.s_portal, spark: true, sparkY: 140, draw: D.console,
        use: async G => {
          const a = areas.core;
          G.cine(true); G.sfx('generator'); G.music('reveal'); await G.wait(1.2);
          a.map = { phase: 1, t: 0 }; G.sfx('beep'); await G.wait(3.2);
          await G.me('خريطة المدينة… وكل إشارة فيها تنتهي هنا.');
          a.map = { phase: 2, t: 0 }; G.sfx('glitch'); await G.wait(3);
          await G.me('هذه ليست أحياء. إنها… عوالم.');
          a.map = null;
          DOCS.vossFinal && G.addDoc('vossFinal', true);
          await G.say('د. فوس — تسجيل', 'لم يُصمَّم مشروع Hollow لإنقاذ المدينة. صُمِّم ليحفظ شيئاً ما كان يجب أن يوجد.', { en: 'Project Hollow was never designed to save the city. It was designed to preserve something that should never exist.', voice: 'voss', radio: true });
          await G.pan(640, 1.4); G.sfx('portal'); G.shake(3, 3.4);
          G.set('s_portal'); await G.wait(3.6); await G.pan(G.P.x, 1); G.unpan(); G.cine(false);
        } },
      { id: 'portal', x: 660, when: S => S.flags.s_portal, draw: (c, o, G) => D.portal('white')(c, { x: o.x, k: areas.core.k }, G) },
    ],
    triggers: [
      { id: 'enter', x: 634, w: 100, when: S => S.flags.s_portal, run: async G => {
        G.cine(true); G.P.walkTo = 660; G.sfx('portal'); await G.wait(1);
        G.glitch(1.5); G.unlockStage2(); await G.fade(true);
        await G.card('GREYHAVEN', 'انتهت المرحلة الأولى — المدينة المفقودة', 4.5, true);
        await G.goto('tunnel', 90);
      } },
    ],
    update(G, dt) { if (this.map) this.map.t += dt; if (G.flag('s_portal') && this.k < 1) this.k = Math.min(1, this.k + dt * .35); },
    overlay(ctx, G) { if (this.map) drawMap(ctx, G, this.map); },
  };
})();
