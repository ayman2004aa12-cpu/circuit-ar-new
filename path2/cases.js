// «أين الخلل؟» — منطق الدائرة وقضايا المحقّق.
// وحدة نقية بلا DOM ولا Three.js حتى تُختبر في Node.

export const SKILLS = [
  {id: '1-2', name: 'وصول التيار إلى الجهاز', rule: 'يعمل الجهاز عندما يصل إليه التيار من مصدر مثل البطارية.'},
  {id: '2-2', name: 'قطبا البطارية (+) و(−)', rule: 'يخرج التيار من الطرف الموجب (+) ويعود إلى الطرف السالب (−).'},
  {id: '3-2', name: 'تتبّع السلك وتحديد موضع الانفصال', rule: 'أتتبّع السلك من بدايته إلى نهايته وأبحث عن أي فراغ فيه.'},
  {id: '4-2', name: 'وضعا المفتاح: مغلق ومفتوح', rule: 'في المفتاح المغلق تلمس القطعة المعدنية الطرفين، وفي المفتوح ترتفع عنهما.'},
  {id: '5-2', name: 'نقطتا توصيل المصباح', rule: 'تدخل الكهرباء المصباح من نقطة توصيل وتخرج من النقطة الأخرى.'},
];

export const PORTS = ['bat+', 'bat-', 'sw1', 'sw2', 'lampA', 'lampB'];
export const WIRE_NAMES = {w1: 'السلك الأحمر', w2: 'السلك الأصفر', w3: 'السلك الأزرق'};

export const clone = value => JSON.parse(JSON.stringify(value));

export function healthyState() {
  return {
    battery: true,
    switchClosed: true,
    wires: {
      w1: {a: 'bat+', b: 'sw1', gap: null},
      w2: {a: 'sw2', b: 'lampA', gap: null},
      w3: {a: 'lampB', b: 'bat-', gap: null},
    },
  };
}

// Physics for a single-loop circuit. The lamp lights only when current can
// leave the positive pole, pass through the lamp, and return to the negative
// pole, and no path bypasses the lamp (a bypassed lamp stays dark).
export function evaluate(state) {
  const edges = [];
  for (const [id, wire] of Object.entries(state?.wires || {})) {
    if (wire && PORTS.includes(wire.a) && PORTS.includes(wire.b) && wire.a !== wire.b && wire.gap == null) {
      edges.push({id, a: wire.a, b: wire.b});
    }
  }
  if (state?.switchClosed) edges.push({id: 'S', a: 'sw1', b: 'sw2'});
  edges.push({id: 'L', a: 'lampA', b: 'lampB'});
  const connected = (from, to, skip) => {
    const seen = new Set([from]);
    const queue = [from];
    while (queue.length) {
      const node = queue.shift();
      if (node === to) return true;
      for (const edge of edges) {
        if (edge.id === skip) continue;
        const next = edge.a === node ? edge.b : edge.b === node ? edge.a : null;
        if (next && !seen.has(next)) { seen.add(next); queue.push(next); }
      }
    }
    return false;
  };
  const source = !!state?.battery;
  const loop = connected('bat+', 'bat-', null);
  const bypass = connected('bat+', 'bat-', 'L');
  return {lit: source && loop && !bypass, source, loop, bypass, shortCircuit: source && bypass};
}

// ---------- Faults ----------
// kind: switch | gap | lamp | pole | source
export function applyFault(state, fault) {
  const s = clone(state);
  if (fault.kind === 'switch') s.switchClosed = false;
  if (fault.kind === 'gap') s.wires[fault.wire].gap = fault.t;
  if (fault.kind === 'lamp' || fault.kind === 'pole') s.wires[fault.wire][fault.end] = fault.wrong;
  if (fault.kind === 'source') s.battery = false;
  return s;
}

export function repairFault(state, fault) {
  const s = clone(state);
  if (fault.kind === 'switch') s.switchClosed = true;
  if (fault.kind === 'gap') s.wires[fault.wire].gap = null;
  if (fault.kind === 'lamp' || fault.kind === 'pole') s.wires[fault.wire][fault.end] = fault.right;
  if (fault.kind === 'source') s.battery = true;
  return s;
}

const FAULT_COPY = {
  switch: {
    skill: '4-2',
    found: 'أحسنت! المفتاح مفتوح: قطعته المعدنية مرفوعة ولا تلمس الطرف الآخر، فانقطع المسار.',
    fix: 'أصلح الخلل: المس المفتاح لتُغلقه.',
    label: 'المفتاح مفتوح',
    probe: 'توقّف التيار عند المفتاح المفتوح!',
  },
  gap: {
    skill: '3-2',
    found: 'أحسنت! في هذا السلك فراغ (موضع انفصال): طرفاه لا يتلامسان، فلا تعبره الكهرباء.',
    fix: 'أصلح الخلل: المس الفراغ لتصل طرفي السلك.',
    label: 'فراغ في السلك',
    probe: 'توقّف التيار عند الفراغ في السلك!',
  },
  lamp: {
    skill: '5-2',
    found: 'أحسنت! السلكان موصولان بنقطة التوصيل نفسها، والنقطة الثانية للمصباح فارغة.',
    fix: 'أصلح الخلل: المس طرف السلك المضيء، ثم المس نقطة التوصيل الفارغة في المصباح.',
    label: 'نقطة توصيل فارغة',
    probe: 'التيار لا يدخل المصباح: نقطة التوصيل الثانية فارغة!',
  },
  pole: {
    skill: '2-2',
    found: 'أحسنت! السلكان على طرف واحد من البطارية، والطرف الآخر فارغ.',
    fix: 'أصلح الخلل: المس طرف السلك المضيء، ثم المس طرف البطارية الفارغ.',
    label: 'طرف البطارية فارغ',
    probe: 'التيار لا يجد طريقه بين الطرفين (+) و(−)!',
  },
  source: {
    skill: '1-2',
    found: 'أحسنت! حامل البطارية فارغ: لا يوجد مصدر للكهرباء.',
    fix: 'أصلح الخلل: المس البطارية الموضوعة بجانب اللوح لتضعها في حاملها.',
    label: 'لا يوجد مصدر',
    probe: 'لا توجد بطارية… فلا يوجد تيار أصلًا!',
  },
};
export const faultCopy = kind => FAULT_COPY[kind];

// ---------- Cases ----------
const STORIES = {
  switch: [
    {title: 'كشّاف أحمد', story: 'أراد أحمد أن يقرأ قصة في خيمة الرحلة، لكن كشّافه لا يضيء! ساعده في كشف السبب.'},
    {title: 'مصباح الممر', story: 'مصباح الممر في بيت جدّتي لا يضيء. تفقّد الدائرة جيدًا وابحث عن الخلل.'},
  ],
  gap: [
    {title: 'مصباح مكتب مريم', story: 'انطفأ مصباح مكتب مريم وهي تكتب واجبها. تتبّع الأسلاك بإصبعك وابحث عن الخلل.'},
    {title: 'لعبة الروبوت', story: 'عينا روبوت حمد لا تضيئان. تتبّع كل سلك من بدايته إلى نهايته.'},
  ],
  lamp: [
    {title: 'منارة خالد', story: 'صنع خالد منارة صغيرة لمشروع العلوم، لكن ضوءها لا يعمل. انظر جيدًا حول المصباح.'},
    {title: 'شمعة نورة الكهربائية', story: 'ركّبت نورة شمعة كهربائية للحفل، لكنها لا تضيء. افحص نقطتي توصيل المصباح.'},
  ],
  pole: [
    {title: 'سيارة يوسف المضيئة', story: 'ركّب يوسف ضوءًا لسيارته اللعبة، لكنه لا يضيء. افحص طرفي البطارية.'},
    {title: 'بيت الدمى', story: 'مصباح بيت الدمى لا يضيء مع أن البطارية جديدة. تتبّع الأسلاك حتى البطارية.'},
  ],
  source: [
    {title: 'فانوس الرحلة', story: 'أخرجت سارة فانوس الرحلة من الخزانة، لكنه لا يضيء أبدًا. اكتشف ماذا ينقصه.'},
    {title: 'جهاز التحكّم', story: 'ضوء جهاز التحكّم لا يعمل. انظر إلى الدائرة كلها: ماذا ينقصها؟'},
  ],
  double: [
    {title: 'لغز المختبر الكبير', story: 'مصباح المختبر لا يضيء، ولم يكشف أحد السبب. انتبه أيها المحقّق: قد يختبئ أكثر من خلل!'},
    {title: 'لغز الدائرة العنيدة', story: 'دائرة عنيدة لا يضيء مصباحها. قد يكون فيها خللان، فلا تتوقّف عند أول خلل!'},
  ],
};

const WHY = {
  switch: {
    q: 'لماذا لا يضيء المصباح؟',
    options: [
      {t: 'لأن المفتاح مفتوح، فانقطع المسار ولم يصل التيار إلى المصباح.', ok: true},
      {t: 'لأن البطارية فارغة من الكهرباء.', fb: 'لا دليل على ذلك. انظر إلى قطعة المفتاح المعدنية: هل تلمس الطرفين؟'},
      {t: 'لأن المصباح مكسور.', fb: 'المصباح سليم. تتبّع المسار: أين ينقطع طريق الكهرباء؟'},
    ],
  },
  gap: {
    q: 'لماذا لا يضيء المصباح؟',
    options: [
      {t: 'لأن في السلك فراغًا، فلا تعبر الكهرباء من خلاله.', ok: true},
      {t: 'لأن لون السلك غير مناسب.', fb: 'لون غلاف السلك لا يغيّر عمله. الكهرباء تحتاج سلكًا متصلًا بلا فراغ.'},
      {t: 'لأن السلك طويل جدًا.', fb: 'طول السلك ليس المشكلة هنا. انظر إلى الفراغ بين طرفي السلك.'},
    ],
  },
  lamp: {
    q: 'لماذا لا يضيء المصباح؟',
    options: [
      {t: 'لأن الكهرباء لا تدخل المصباح من نقطة وتخرج من الأخرى.', ok: true},
      {t: 'لأن المصباح يكفيه سلك واحد في نقطة واحدة.', fb: 'للمصباح نقطتا توصيل، ويحتاج سلكًا في كل نقطة.'},
      {t: 'لأن المصباح بعيد عن البطارية.', fb: 'المسافة ليست المشكلة. انظر إلى نقطتي توصيل المصباح.'},
    ],
  },
  pole: {
    q: 'لماذا لا يضيء المصباح؟',
    options: [
      {t: 'لأن السلكين على طرف واحد، والتيار يحتاج أن يخرج من (+) ويعود إلى (−).', ok: true},
      {t: 'لأن البطارية صغيرة جدًا.', fb: 'البطارية تكفي. انظر إلى طرفيها: هل كل طرف موصول بسلك؟'},
      {t: 'لأن الأسلاك ملتوية.', fb: 'التواء السلك لا يقطع المسار. تتبّع السلكين حتى البطارية.'},
    ],
  },
  source: {
    q: 'لماذا لا يضيء المصباح؟',
    options: [
      {t: 'لأنه لا يوجد مصدر للكهرباء، فلا يصل التيار إلى المصباح.', ok: true},
      {t: 'لأن المفتاح مفتوح.', fb: 'انظر جيدًا: المفتاح مغلق. ما الذي ينقص الدائرة؟'},
      {t: 'لأن الأسلاك كثيرة.', fb: 'عدد الأسلاك مناسب. الدائرة تحتاج مصدرًا للكهرباء.'},
    ],
  },
  double: {
    q: 'لماذا لم يضئ المصباح بعد إصلاح الخلل الأول؟',
    options: [
      {t: 'لأن المسار كان مقطوعًا في موضع ثانٍ، والمصباح يحتاج مسارًا مغلقًا كاملًا.', ok: true},
      {t: 'لأن المصباح يحتاج وقتًا طويلًا ليضيء.', fb: 'المصباح يضيء فورًا عندما يكتمل المسار. ماذا وجدت بعد الخلل الأول؟'},
      {t: 'لأن البطارية ضعفت بعد الإصلاح الأول.', fb: 'البطارية سليمة. تذكّر: كم موضع انقطاع وجدت؟'},
    ],
  },
};

export function makeRng(seed = Date.now()) {
  let x = (seed >>> 0) || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length) % list.length];
const shuffle = (rng, list) => {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};

function makeFault(kind, rng, opts = {}) {
  const base = {kind, skill: FAULT_COPY[kind].skill};
  if (kind === 'switch') return {...base, hits: ['switch']};
  if (kind === 'gap') {
    const wire = opts.wire || pick(rng, ['w1', 'w2', 'w3']);
    const t = opts.t ?? (wire === 'w1' ? 0.5 : 0.36 + rng() * 0.28);
    return {...base, wire, t: Math.round(t * 100) / 100, hits: [`gap:${wire}`], near: [`wire:${wire}`]};
  }
  if (kind === 'lamp') {
    const variant = opts.variant ?? (rng() < 0.5 ? 'A' : 'B');
    return variant === 'A'
      ? {...base, variant, wire: 'w3', end: 'a', wrong: 'lampA', right: 'lampB', empty: 'lampB',
        hits: ['lampB', 'end:w3:a', 'lampA'], near: ['lamp', 'wire:w3']}
      : {...base, variant, wire: 'w2', end: 'b', wrong: 'lampB', right: 'lampA', empty: 'lampA',
        hits: ['lampA', 'end:w2:b', 'lampB'], near: ['lamp', 'wire:w2']};
  }
  if (kind === 'pole') {
    const variant = opts.variant ?? (rng() < 0.5 ? 'A' : 'B');
    return variant === 'A'
      ? {...base, variant, wire: 'w3', end: 'b', wrong: 'bat+', right: 'bat-', empty: 'bat-',
        hits: ['bat-', 'end:w3:b', 'bat+'], near: ['battery', 'wire:w3']}
      : {...base, variant, wire: 'w1', end: 'a', wrong: 'bat-', right: 'bat+', empty: 'bat+',
        hits: ['bat+', 'end:w1:a', 'bat-'], near: ['battery', 'wire:w1']};
  }
  if (kind === 'source') return {...base, hits: ['holder', 'battery', 'looseBattery']};
  throw new Error('unknown fault ' + kind);
}

export function buildCase(kind, {rng = makeRng(), practice = false, storyIndex} = {}) {
  const stories = STORIES[kind];
  const story = stories[storyIndex ?? (practice ? 1 : 0)] || stories[0];
  let faults;
  if (kind === 'double') {
    const second = pick(rng, ['gap', 'lamp']);
    faults = [makeFault('switch', rng), makeFault(second, rng, second === 'gap' ? {wire: pick(rng, ['w2', 'w3'])} : {})];
  } else {
    faults = [makeFault(kind, rng)];
  }
  faults.forEach((fault, index) => { fault.id = `f${index + 1}`; });
  let state = healthyState();
  for (const fault of faults) state = applyFault(state, fault);
  const why = WHY[kind];
  return {
    kind,
    practice,
    title: story.title,
    story: story.story,
    skills: [...new Set(faults.map(f => f.skill))],
    faults,
    state,
    why: {q: why.q, options: (shuffle(rng, why.options), fixedOrder(why.options))},
  };
}

// A fixed answer order per case kind (still mixed, so the right answer is not always first),
// so the recorded narration of the question always matches the buttons on screen.
function fixedOrder(options) {
  const mix = t => [...t].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return options.slice().sort((a, b) => mix(a.t) - mix(b.t));
}

export const MAIN_SEQUENCE = ['switch', 'gap', 'lamp', 'pole', 'source', 'double'];

// ---------- Judging taps ----------
const LAMP_TARGETS = ['lamp', 'lampA', 'lampB'];
const BATTERY_TARGETS = ['battery', 'bat+', 'bat-', 'holder'];

function wrongMessage(state, target) {
  if (target.startsWith('wire:') || target.startsWith('gap:')) {
    return 'تتبّعتَ هذا السلك: طرفاه موصولان ولا فراغ فيه. ابحث في جزء آخر من المسار.';
  }
  if (target.startsWith('end:')) return 'طرف هذا السلك مثبّت في نقطة توصيل صحيحة. ابحث في مكان آخر.';
  if (target === 'switch') {
    return state.switchClosed
      ? 'المفتاح مغلق: قطعته المعدنية تلمس الطرفين، فتعبره الكهرباء. الخلل في مكان آخر.'
      : 'المفتاح مفتوح فعلًا، لكنك أصلحته… ابحث عن خلل آخر.';
  }
  if (LAMP_TARGETS.includes(target)) return 'لكل نقطة توصيل في المصباح سلكها الخاص. الخلل في مكان آخر.';
  if (BATTERY_TARGETS.includes(target) || target === 'looseBattery') {
    return 'البطارية في حاملها، والسلك يخرج من طرفها (+) ويعود إلى طرفها (−). الخلل في مكان آخر.';
  }
  return 'المس جزءًا من الدائرة: سلكًا أو المفتاح أو المصباح أو البطارية.';
}

const NEAR_COPY = {
  gap: 'اقتربت! في هذا السلك مشكلة. تتبّعه بإصبعك ببطء: أين ينقطع؟',
  lamp: 'اقتربت! المشكلة قرب المصباح. انظر إلى نقطتي التوصيل أسفله: هل في كل نقطة سلك؟',
  pole: 'اقتربت! تتبّع هذا السلك حتى نهايته: بأيّ طرف من طرفي البطارية يتصل؟',
};

// Returns {result: 'correct'|'near'|'wrong'|'none', fault?, message}
export function judgeLocate(state, remainingFaults, target) {
  if (!target || target === 'board') return {result: 'none', message: wrongMessage(state, 'board')};
  for (const fault of remainingFaults) {
    if (fault.hits.includes(target)) return {result: 'correct', fault, message: FAULT_COPY[fault.kind].found};
  }
  for (const fault of remainingFaults) {
    if (fault.near?.includes(target)) return {result: 'near', fault, message: NEAR_COPY[fault.kind]};
  }
  return {result: 'wrong', message: wrongMessage(state, target)};
}

// Fix interaction. selection = currently lifted wire end, e.g. 'end:w3:a'.
// Returns {result: 'fixed'|'select'|'wrong'|'none', message, selection?}
export function judgeFix(state, fault, target, selection) {
  if (fault.kind === 'switch') {
    return target === 'switch'
      ? {result: 'fixed'}
      : {result: 'wrong', message: 'المس المفتاح نفسه لتُغلق قطعته المعدنية.'};
  }
  if (fault.kind === 'gap') {
    return target === `gap:${fault.wire}`
      ? {result: 'fixed'}
      : target === `wire:${fault.wire}`
        ? {result: 'wrong', message: 'اقتربت! المس موضع الفراغ نفسه في السلك.'}
        : {result: 'wrong', message: 'المس الفراغ في السلك لتصل طرفيه.'};
  }
  if (fault.kind === 'source') {
    return ['looseBattery', 'holder', 'battery'].includes(target)
      ? {result: 'fixed'}
      : {result: 'wrong', message: 'المس البطارية الموضوعة بجانب اللوح.'};
  }
  // lamp / pole: select the wrong end, then touch the empty port.
  const endId = `end:${fault.wire}:${fault.end}`;
  if (!selection) {
    if (target === endId || target === `wire:${fault.wire}` || target === fault.wrong) {
      return {result: 'select', selection: endId,
        message: fault.kind === 'lamp' ? 'رائع! الآن المس نقطة التوصيل الفارغة في المصباح.' :
          `رائع! الآن المس الطرف ${fault.right === 'bat-' ? 'السالب (−)' : 'الموجب (+)'} للبطارية.`};
    }
    if (target === fault.empty) {
      return {result: 'wrong', message: 'هذه هي النقطة الفارغة فعلًا! المس أولًا طرف السلك المضيء، ثم المسها.'};
    }
    return {result: 'wrong', message: 'ابدأ بلمس طرف السلك المضيء.'};
  }
  if (target === fault.empty) return {result: 'fixed'};
  if (target === endId) return {result: 'none', message: 'طرف السلك مرفوع. المس الآن النقطة الفارغة.'};
  if (target === fault.wrong) {
    return {result: 'wrong', message: 'هنا كان الخطأ: السلكان على النقطة نفسها. اختر النقطة الفارغة.'};
  }
  return {result: 'wrong', message: fault.kind === 'lamp'
    ? 'المس نقطة التوصيل الفارغة في المصباح.' : 'المس طرف البطارية الفارغ.'};
}

// ---------- Scoring and mastery ----------
export function caseStars(record) {
  const misses = (record.wrong || 0) + (record.whyWrong || 0) + (record.hints || 0);
  return Math.max(1, 3 - Math.min(2, misses));
}

export function caseQuality(record) {
  const misses = (record.wrong || 0) + (record.whyWrong || 0);
  return Math.max(0, Math.min(1, 1 - 0.3 * misses - 0.25 * (record.hints || 0)));
}

// records: [{skills:[...], wrong, whyWrong, hints}]
export function mastery(records) {
  const out = {};
  for (const skill of SKILLS) {
    const relevant = records.filter(r => r.skills.includes(skill.id));
    if (!relevant.length) { out[skill.id] = null; continue; }
    // The most recent attempt counts more: practice should be able to lift a skill.
    let weight = 0, total = 0;
    relevant.forEach((record, index) => {
      const w = 1 + index;
      weight += w; total += w * caseQuality(record);
    });
    out[skill.id] = Math.round((total / weight) * 100) / 100;
  }
  return out;
}

export const masteryLevel = value =>
  value == null ? 'none' : value >= 0.8 ? 'mastered' : value >= 0.5 ? 'developing' : 'review';

// Choose up to `limit` weak skills for adaptive practice, mapped back to a case kind.
const KIND_FOR_SKILL = {'1-2': 'source', '2-2': 'pole', '3-2': 'gap', '4-2': 'switch', '5-2': 'lamp'};
export function practicePlan(records, limit = 2) {
  const m = mastery(records);
  return Object.entries(m)
    .filter(([, value]) => value != null && value < 0.5)
    .sort((a, b) => a[1] - b[1])
    .slice(0, limit)
    .map(([skill]) => KIND_FOR_SKILL[skill]);
}
