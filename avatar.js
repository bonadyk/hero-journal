// Журнал героя: низькополігональний портрет героя (SVG), залежить від раси, класу й рівня.
(function () {
  'use strict';
  // ---------- кольори ----------
  const hex = c => { c = c.replace('#', ''); return [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16)); };
  const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const shade = (c, k) => { const a = hex(c); return toHex(a.map(v => k >= 0 ? v + (255 - v) * k : v * (1 + k))); };
  const mix = (c1, c2, t) => { const a = hex(c1), b = hex(c2); return toHex(a.map((v, i) => v + (b[i] - v) * t)); };
  const P = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const poly = (pts, fill, extra = '') => `<polygon points="${P(pts)}" fill="${fill}"${extra}/>`;
  // Грань: колір залежить від нахилу до світла (світло зліва згори).
  function facet(pts, base, extra) {
    let nx = 0, ny = 0;
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; nx += (a[1] - b[1]); ny += (b[0] - a[0]); }
    let cx = 0, cy = 0; pts.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length;
    const k = Math.max(-0.45, Math.min(0.35, ((100 - cx) * 0.006 + (100 - cy) * 0.003)));
    return poly(pts, shade(base, k), extra);
  }
  const fan = (center, ring, base) => ring.map((p, i) => facet([center, p, ring[(i + 1) % ring.length]], base)).join('');
  function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 7; return () => (s = s * 16807 % 2147483647) / 2147483647; }

  // ---------- раси й класи ----------
  const RACES = {
    human:   { skin: '#d9a27a', hair: '#5a3a22', w: 30, h: 38, jaw: 0.78, ears: 'round', beard: 'stubble', eye: '#3a5f8a' },
    elf:     { skin: '#f0c9a2', hair: '#f2d36b', w: 27, h: 39, jaw: 0.62, ears: 'long', beard: null, eye: '#3fd08a', glow: true },
    nelf:    { skin: '#9b86c9', hair: '#3c6fb0', w: 28, h: 40, jaw: 0.64, ears: 'long', beard: null, eye: '#e9f7ff', glow: true },
    dwarf:   { skin: '#e0a37f', hair: '#b4532a', w: 35, h: 34, jaw: 0.95, ears: 'round', beard: 'huge', eye: '#2b3c55' },
    gnome:   { skin: '#f2bc96', hair: '#e15aa9', w: 33, h: 33, jaw: 0.72, ears: 'gnome', beard: null, eye: '#4a7bd0', nose: 'big' },
    orc:     { skin: '#6f9a4a', hair: '#1d1a17', w: 35, h: 36, jaw: 1.0, ears: 'small', beard: null, eye: '#c9302c', tusks: 'short' },
    troll:   { skin: '#5e8fa8', hair: '#d9472b', w: 28, h: 42, jaw: 0.85, ears: 'long', beard: null, eye: '#f3d34a', tusks: 'long', mohawk: true },
    undead:  { skin: '#a9b5a0', hair: '#3b3b3b', w: 28, h: 38, jaw: 0.7, ears: 'round', beard: null, eye: '#ffd84a', glow: true, undead: true },
    goblin:  { skin: '#7fbf3f', hair: '#2a2a2a', w: 30, h: 31, jaw: 0.7, ears: 'goblin', beard: null, eye: '#f0d040', nose: 'long' },
    bull:    { skin: '#7a5236', hair: '#2b1d14', w: 36, h: 40, jaw: 0.9, ears: 'bull', beard: null, eye: '#1d1d1d', snout: true, horns: true },
  };
  const RACE_NAMES = [
    ['nelf', ['нічн', 'night']], ['elf', ['ельф', 'elf', 'ельфійк']], ['dwarf', ['дворф', 'dwarf', 'карлик']],
    ['gnome', ['гном', 'gnome']], ['orc', ['орк', 'orc']], ['troll', ['трол', 'troll']],
    ['undead', ['нежит', 'мерц', 'нежив', 'undead', 'зомб', 'скелет']], ['goblin', ['гоблін', 'goblin']],
    ['bull', ['мінотавр', 'бик', 'тавр', 'minotaur']], ['human', ['люд', 'human']],
  ];
  const CLASSES = {
    warrior: { bg: ['#7a2a1a', '#1c0d08'], armor: '#8d939a', trim: '#6b3a1e', mat: 'plate', head: 'helm', weapon: 'axe', fx: '#ff7a3c' },
    mage:    { bg: ['#2b4fb3', '#0b1233'], armor: '#3a56b5', trim: '#d9d9ff', mat: 'cloth', head: 'hat', weapon: 'staff', fx: '#8fd3ff' },
    paladin: { bg: ['#c99a2e', '#2a1a06'], armor: '#d8c27a', trim: '#f5e08a', mat: 'plate', head: 'wing', weapon: 'hammer', fx: '#ffe48a' },
    priest:  { bg: ['#e8e2c8', '#3a3428'], armor: '#efeadb', trim: '#d4aa3a', mat: 'cloth', head: 'hoodw', weapon: 'staff', fx: '#fff3b0' },
    hunter:  { bg: ['#3f6b2a', '#0f1a0b'], armor: '#7a5a34', trim: '#3f6b2a', mat: 'leather', head: 'hoodh', weapon: 'bow', fx: '#b6e36b' },
    rogue:   { bg: ['#3a3a44', '#0a0a0e'], armor: '#3b3440', trim: '#8a1f2b', mat: 'leather', head: 'mask', weapon: 'daggers', fx: '#d8d8e6' },
    warlock: { bg: ['#3d1a5c', '#0c0614'], armor: '#4a2465', trim: '#7cff4f', mat: 'cloth', head: 'cowl', weapon: 'fel', fx: '#7cff4f' },
    druid:   { bg: ['#2f6a3a', '#0b1a0e'], armor: '#5f7a3a', trim: '#c58a3a', mat: 'leather', head: 'antler', weapon: 'staff', fx: '#9be37a' },
    shaman:  { bg: ['#1f5f78', '#08161d'], armor: '#3a6e86', trim: '#d9a43a', mat: 'mail', head: 'feather', weapon: 'totem', fx: '#7fd6ff' },
    dk:      { bg: ['#29455e', '#05080c'], armor: '#4a5560', trim: '#8fe0ff', mat: 'plate', head: 'dkhelm', weapon: 'rune', fx: '#8fe0ff' },
  };
  const CLASS_NAMES = [
    ['dk', ['лицар смерт', 'death']], ['warrior', ['воїн', 'воін', 'warrior', 'варвар']], ['mage', ['маг', 'mage', 'чарів']],
    ['paladin', ['палад', 'paladin']], ['priest', ['жрец', 'жриц', 'priest', 'свящ']], ['hunter', ['мислив', 'hunter', 'лучн']],
    ['rogue', ['розбій', 'rogue', 'злодій', 'асасин']], ['warlock', ['чорнокниж', 'warlock', 'відьм']], ['druid', ['друїд', 'druid']],
    ['shaman', ['шаман', 'shaman']],
  ];
  const pick = (txt, table, dflt) => { const t = String(txt || '').toLowerCase(); for (const [k, keys] of table) if (keys.some(s => t.includes(s))) return k; return dflt; };
  const TIERS = [
    { ring: '#8a6a4a', ring2: '#4a3622', name: 'Новачок' },
    { ring: '#b9c2cc', ring2: '#5d6670', name: 'Досвідчений' },
    { ring: '#f0b93a', ring2: '#8a5a10', name: 'Ветеран' },
    { ring: '#b16cff', ring2: '#4b1d82', name: 'Епічний' },
    { ring: '#ff8a1c', ring2: '#8a3a00', name: 'Легендарний' },
  ];
  const tierOf = lvl => lvl >= 10 ? 4 : lvl >= 7 ? 3 : lvl >= 4 ? 2 : lvl >= 2 ? 1 : 0;

  // ---------- малювання ----------
  function heroAvatar(opts) {
    const rk = pick(opts.race, RACE_NAMES, 'human'), ck = pick(opts.cls, CLASS_NAMES, null);
    const R = RACES[rk], C = CLASSES[ck || 'warrior'];
    const lvl = Math.max(1, opts.level | 0), T = tierOf(lvl), TR = TIERS[T];
    const id = 'a' + Math.random().toString(36).slice(2, 7);
    const rnd = rng(rk + (ck || '') + T);
    const cx = 100, cy = 92 + (R.h < 35 ? 8 : 0);
    const { w, h } = R; const skin = R.skin;
    let s = '';
    // Фон: градієнт класу + низькополігональні уламки.
    s += `<defs><radialGradient id="${id}g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="${C.bg[0]}"/><stop offset="1" stop-color="${C.bg[1]}"/></radialGradient>
      <clipPath id="${id}c"><circle cx="100" cy="100" r="92"/></clipPath>
      <radialGradient id="${id}fx" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${C.fx}" stop-opacity=".55"/><stop offset="1" stop-color="${C.fx}" stop-opacity="0"/></radialGradient></defs>`;
    s += `<circle cx="100" cy="100" r="99" fill="${TR.ring2}"/>`;
    s += `<g clip-path="url(#${id}c)"><rect width="200" height="200" fill="url(#${id}g)"/>`;
    const G = 5, step = 200 / G;
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const x = i * step, y = j * step, a = [x, y], b = [x + step, y], c = [x + step, y + step], d = [x, y + step];
      const k1 = (rnd() - 0.5) * 0.25, k2 = (rnd() - 0.5) * 0.25;
      s += poly([a, b, d], shade(C.bg[0], k1 - 0.15 - j * 0.06), ' opacity=".35"') + poly([b, c, d], shade(C.bg[1], k2 + 0.1), ' opacity=".35"');
    }
    // Аура рівня.
    if (T >= 2) s += `<circle cx="${cx}" cy="${cy}" r="${70 + T * 6}" fill="url(#${id}fx)"/>`;
    // Зброя за плечем.
    s += weapon(C, T, cx, cy);
    // Тіло й плечі.
    s += body(C, R, T, cx, cy);
    // Вуха (за головою).
    s += ears(R, cx, cy, w, h);
    // Роги мінотавра.
    // Голова: 6 граней навколо переносся.
    const T0 = [cx, cy - h], UL = [cx - w, cy - h * 0.35], LL = [cx - w * R.jaw, cy + h * 0.5], CH = [cx, cy + h], LR = [cx + w * R.jaw, cy + h * 0.5], UR = [cx + w, cy - h * 0.35], M = [cx - 2, cy + 2];
    s += fan(M, [T0, UL, LL, CH, LR, UR], skin);
    if (R.undead) s += facet([[cx - w * 0.5, cy + h * 0.45], [cx + w * 0.35, cy + h * 0.5], [cx + 2, cy + h * 0.95]], '#6f6a5a') + `<path d="M${cx - 10} ${cy + h * 0.6}h20" stroke="#2b2a24" stroke-width="2"/>`;
    // Морда мінотавра.
    if (R.snout) s += fan([cx, cy + h * 0.55], [[cx - 16, cy + h * 0.25], [cx - 18, cy + h * 0.75], [cx, cy + h * 0.95], [cx + 18, cy + h * 0.75], [cx + 16, cy + h * 0.25]], '#a07a5a') + `<circle cx="${cx - 7}" cy="${cy + h * 0.68}" r="2.5" fill="#2a1a10"/><circle cx="${cx + 7}" cy="${cy + h * 0.68}" r="2.5" fill="#2a1a10"/><path d="M${cx - 6} ${cy + h * 0.82} q6 8 12 0" stroke="#f0c04a" stroke-width="2.5" fill="none"/>`;
    // Ніс.
    if (R.nose === 'big') s += fan([cx - 2, cy + h * 0.28], [[cx - 2, cy + h * 0.02], [cx - 12, cy + h * 0.32], [cx - 2, cy + h * 0.48], [cx + 9, cy + h * 0.32]], shade(skin, -0.05));
    else if (R.nose === 'long') s += facet([[cx - 2, cy], [cx - 22, cy + h * 0.42], [cx + 4, cy + h * 0.36]], shade(skin, -0.1));
    else if (!R.snout) s += facet([[cx - 1, cy - 2], [cx - 6, cy + h * 0.3], [cx + 3, cy + h * 0.32]], shade(skin, -0.15));
    // Брови й очі.
    const ex = w * 0.42, ey = cy - h * 0.06;
    [-1, 1].forEach(sg => {
      const x = cx + sg * ex;
      s += poly([[x - 7, ey + 1], [x + 7, ey + 1], [x + sg * 4, ey + 5], [x - sg * 4, ey + 5]].map(p => [p[0], p[1]]), R.glow || C.head === 'dkhelm' ? C.head === 'dkhelm' ? '#bff0ff' : R.eye : '#f4efe4');
      if (!(R.glow || C.head === 'dkhelm')) s += `<circle cx="${x}" cy="${ey + 3}" r="2.2" fill="${R.eye}"/>`;
      else s += `<circle cx="${x}" cy="${ey + 3}" r="7" fill="${C.head === 'dkhelm' ? '#8fe0ff' : R.eye}" opacity=".35"/>`;
      s += poly([[x - 9, ey - 5 + (R.tusks ? 2 : 0)], [x + 8, ey - 6 + (sg > 0 ? 3 : 0) * (R.tusks ? 1 : 0)], [x + 7, ey - 2], [x - 8, ey - 1]], shade(R.hair, -0.2));
    });
    // Рот, ікла.
    if (!R.snout) s += `<path d="M${cx - 8} ${cy + h * 0.6} q8 ${R.tusks ? -2 : 3} 16 0" stroke="${shade(skin, -0.5)}" stroke-width="2" fill="none"/>`;
    if (R.tusks) { const L = R.tusks === 'long' ? 18 : 9; s += poly([[cx - 11, cy + h * 0.62], [cx - 15, cy + h * 0.62 - L], [cx - 7, cy + h * 0.6]], '#f3ead2') + poly([[cx + 11, cy + h * 0.62], [cx + 15, cy + h * 0.62 - L], [cx + 7, cy + h * 0.6]], '#e3d8bc'); }
    // Борода.
    if (R.beard === 'huge') s += fan([cx, cy + h * 0.75], [[cx - w * 0.95, cy + h * 0.25], [cx - w * 0.9, cy + h * 1.2], [cx - 12, cy + h * 1.75], [cx, cy + h * 1.5], [cx + 12, cy + h * 1.75], [cx + w * 0.9, cy + h * 1.2], [cx + w * 0.95, cy + h * 0.25], [cx + 10, cy + h * 0.55], [cx - 10, cy + h * 0.55]], R.hair) + `<rect x="${cx - 15}" y="${cy + h * 1.35}" width="6" height="6" fill="${TR.ring}"/><rect x="${cx + 9}" y="${cy + h * 1.35}" width="6" height="6" fill="${TR.ring}"/>`;
    else if (R.beard === 'stubble') s += facet([[cx - w * 0.75, cy + h * 0.45], [cx + w * 0.75, cy + h * 0.45], [cx, cy + h]], shade(R.hair, 0.15), ' opacity=".35"');
    // Голова: зачіска або шолом класу.
    s += headgear(C, R, T, TR, cx, cy, w, h);
    if (R.horns) s += facet([[cx - w + 2, cy - h * 0.45], [cx - w - 30, cy - h * 1.05], [cx - w - 14, cy - h * 0.4]], '#efe4c8') + facet([[cx + w - 2, cy - h * 0.45], [cx + w + 30, cy - h * 1.05], [cx + w + 14, cy - h * 0.4]], '#e0d2b0');
    // Частинки високого рівня.
    if (T >= 3) for (let i = 0; i < 6 + T * 3; i++) { const x = 20 + rnd() * 160, y = 20 + rnd() * 150, r = 1 + rnd() * 2; s += poly([[x, y - r * 2], [x + r, y], [x, y + r * 2], [x - r, y]], C.fx, ' opacity=".85"'); }
    s += `</g>`;
    // Рамка рівня.
    s += `<circle cx="100" cy="100" r="94" fill="none" stroke="${TR.ring}" stroke-width="6"/><circle cx="100" cy="100" r="97.5" fill="none" stroke="${TR.ring2}" stroke-width="2"/>`;
    if (T >= 2) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = 100 + Math.cos(a) * 94, y = 100 + Math.sin(a) * 94; s += poly([[x, y - 7], [x + 6, y], [x, y + 7], [x - 6, y]], T >= 3 ? C.fx : TR.ring, ` stroke="${TR.ring2}" stroke-width="1"`); }
    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Портрет героя">${s}</svg>`;
  }

  function body(C, R, T, cx, cy) {
    const by = cy + R.h + 6, a = C.armor;
    let s = '';
    s += fan([cx, by + 30], [[cx - 70, 210], [cx - 62, by + 18], [cx - 20, by], [cx, by + 6], [cx + 20, by], [cx + 62, by + 18], [cx + 70, 210]], a);
    s += facet([[cx - 12, by - 8], [cx + 12, by - 8], [cx + 14, by + 6], [cx - 14, by + 6]], shade(R.skin, -0.2));
    // Комір, оздоблення.
    s += poly([[cx - 22, by + 2], [cx, by + 16], [cx + 22, by + 2], [cx + 18, by + 8], [cx, by + 22], [cx - 18, by + 8]], C.trim);
    if (C.mat === 'cloth') s += poly([[cx - 4, by + 18], [cx + 4, by + 18], [cx + 6, 210], [cx - 6, 210]], C.trim);
    if (C.mat === 'leather') s += `<path d="M${cx - 50} ${by + 36} L${cx + 40} ${by + 70}" stroke="${shade(a, -0.4)}" stroke-width="6"/>`;
    if (C.mat === 'mail') for (let i = 0; i < 5; i++) s += `<path d="M${cx - 55} ${by + 30 + i * 8} h110" stroke="${shade(a, -0.3)}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    // Наплічники: ростуть із рівнем.
    const sz = 16 + T * 4 + (C.mat === 'plate' ? 6 : 0);
    [-1, 1].forEach(sg => {
      const x = cx + sg * 56, y = by + 14;
      const ring = [[x - sz, y + 6], [x - sz * 0.6, y - sz * 0.6], [x + sz * 0.6, y - sz * 0.7], [x + sz, y + 6], [x, y + sz * 0.7]].map(p => [cx + (p[0] - cx) * 1, p[1]]);
      s += fan([x, y], ring, C.mat === 'cloth' ? shade(a, 0.1) : a);
      s += `<polyline points="${P([ring[0], ring[4], ring[3]])}" fill="none" stroke="${C.trim}" stroke-width="2.5"/>`;
      if (T >= 2) for (let k = 0; k < T - 1; k++) { const px = x + (k - (T - 2) / 2) * 10; s += facet([[px - 4, y - sz * 0.55], [px, y - sz * 0.55 - 10 - T * 2], [px + 4, y - sz * 0.6]], T >= 4 ? '#ffd27a' : '#cfd6dd'); }
    });
    if (T >= 1) s += fan([cx, by + 44], [[cx, by + 34], [cx - 9, by + 44], [cx, by + 54], [cx + 9, by + 44]], T >= 3 ? C.fx : TIERS[T].ring);
    return s;
  }

  function ears(R, cx, cy, w, h) {
    const y = cy - h * 0.05, sk = R.skin;
    const one = sg => {
      const x = cx + sg * (w - 2);
      if (R.ears === 'long') return facet([[x, y - 6], [x + sg * 30, y - 26], [x + sg * 4, y + 12]], sk);
      if (R.ears === 'gnome') return facet([[x, y - 8], [x + sg * 20, y - 14], [x + sg * 16, y + 8], [x, y + 10]], sk);
      if (R.ears === 'goblin') return facet([[x, y - 8], [x + sg * 34, y - 12], [x + sg * 10, y + 12]], sk);
      if (R.ears === 'small') return facet([[x, y - 6], [x + sg * 10, y - 10], [x + sg * 4, y + 8]], sk);
      if (R.ears === 'bull') return facet([[x, y - 8], [x + sg * 22, y - 2], [x + sg * 4, y + 8]], shade(sk, 0.1));
      return facet([[x, y - 8], [x + sg * 7, y - 4], [x + sg * 6, y + 8], [x, y + 10]], sk);
    };
    return one(-1) + one(1);
  }

  function hair(R, cx, cy, w, h) {
    const c = R.hair;
    if (R.undead) return fan([cx, cy - h * 0.7], [[cx - w - 2, cy - h * 0.2], [cx - w * 0.6, cy - h * 1.08], [cx + w * 0.4, cy - h * 1.05], [cx + w + 2, cy - h * 0.25], [cx + w * 0.3, cy - h * 0.6], [cx - w * 0.4, cy - h * 0.62]], c);
    if (R.mohawk) return fan([cx, cy - h * 0.85], [[cx - 8, cy - h * 0.7], [cx - 4, cy - h * 1.75], [cx + 6, cy - h * 1.6], [cx + 10, cy - h * 0.7]], c);
    if (R.horns || R.snout) return fan([cx, cy - h * 0.8], [[cx - 14, cy - h * 0.75], [cx - 6, cy - h * 1.2], [cx + 8, cy - h * 1.15], [cx + 14, cy - h * 0.75]], c);
    const long = ['elf', 'nelf'].includes(R._k);
    const ring = [[cx - w - 4, cy + (long ? h * 0.9 : -h * 0.1)], [cx - w - 2, cy - h * 0.7], [cx - w * 0.3, cy - h * 1.15], [cx + w * 0.5, cy - h * 1.1], [cx + w + 4, cy - h * 0.6], [cx + w + 4, cy + (long ? h * 0.9 : -h * 0.1)], [cx + w * 0.75, cy - h * 0.45], [cx, cy - h * 0.7], [cx - w * 0.75, cy - h * 0.4]];
    let s = fan([cx, cy - h * 0.75], ring, c);
    if (R.ears === 'gnome') s += fan([cx + 4, cy - h * 1.35], [[cx - 14, cy - h * 1.05], [cx - 4, cy - h * 1.6], [cx + 14, cy - h * 1.55], [cx + 18, cy - h * 1.05]], c);
    return s;
  }

  function headgear(C, R, T, TR, cx, cy, w, h) {
    const a = C.armor, t = C.trim, top = cy - h;
    switch (C.head) {
      case 'helm': {
        let s = fan([cx, top + 10], [[cx - w - 6, cy - h * 0.15], [cx - w * 0.8, top - 4], [cx, top - 12], [cx + w * 0.8, top - 4], [cx + w + 6, cy - h * 0.15], [cx + w * 0.5, cy - h * 0.35], [cx - w * 0.5, cy - h * 0.35]], a);
        s += poly([[cx - 3, cy - h * 0.35], [cx + 3, cy - h * 0.35], [cx + 3, cy + h * 0.15], [cx - 3, cy + h * 0.15]], shade(a, -0.2));
        if (T >= 1 || R.horns) { const L = 22 + T * 6; s += facet([[cx - w, cy - h * 0.6], [cx - w - L, top - L * 0.8], [cx - w + 8, cy - h * 0.85]], '#efe4c8') + facet([[cx + w, cy - h * 0.6], [cx + w + L, top - L * 0.8], [cx + w - 8, cy - h * 0.85]], '#e0d2b0'); }
        return s;
      }
      case 'hat': return hair(R, cx, cy, w, h) + fan([cx, top - 18], [[cx - w - 20, top + 14], [cx - 10, top - 4], [cx + 6, top - 60 - T * 4], [cx + 14, top - 4], [cx + w + 20, top + 14], [cx, top + 22]], a) + poly([[cx - w - 6, top + 12], [cx + w + 6, top + 12], [cx + w + 2, top + 18], [cx - w - 2, top + 18]], t) + `<circle cx="${cx + 6}" cy="${top - 60 - T * 4}" r="${3 + T}" fill="${C.fx}"/>`;
      case 'wing': {
        let s = fan([cx, top + 8], [[cx - w - 5, cy - h * 0.1], [cx - w * 0.8, top - 6], [cx, top - 14], [cx + w * 0.8, top - 6], [cx + w + 5, cy - h * 0.1], [cx + w * 0.4, cy - h * 0.3], [cx - w * 0.4, cy - h * 0.3]], a);
        const L = 26 + T * 5;
        [-1, 1].forEach(sg => { for (let i = 0; i < 3; i++) s += facet([[cx + sg * (w + 2), cy - h * 0.5 + i * 5], [cx + sg * (w + L - i * 6), top - 10 + i * 10], [cx + sg * (w - 2), cy - h * 0.3 + i * 6]], i ? shade('#f5e08a', -0.1 * i) : '#fff4c0'); });
        return s + poly([[cx - 4, top - 14], [cx + 4, top - 14], [cx, top - 4]], C.fx);
      }
      case 'hoodw': case 'hoodh': case 'mask': case 'cowl': {
        const col = C.head === 'hoodw' ? '#f3efe2' : C.head === 'hoodh' ? '#5c4428' : C.head === 'mask' ? '#26222b' : '#3a1b52';
        let s = fan([cx, top + 6], [[cx - w - 12, cy + h * 0.7], [cx - w - 10, cy - h * 0.6], [cx - w * 0.3, top - 14], [cx + w * 0.4, top - 12], [cx + w + 10, cy - h * 0.6], [cx + w + 12, cy + h * 0.7], [cx + w + 2, cy + h * 0.1], [cx + w * 0.6, cy - h * 0.55], [cx, cy - h * 0.72], [cx - w * 0.6, cy - h * 0.55], [cx - w - 2, cy + h * 0.1]], col);
        if (C.head === 'hoodh') s += facet([[cx + w + 4, top + 4], [cx + w + 26, top - 26], [cx + w + 10, top + 10]], '#c23a2a');
        if (C.head === 'mask') s += poly([[cx - w * 0.85, cy + h * 0.18], [cx + w * 0.85, cy + h * 0.18], [cx + w * 0.7, cy + h * 0.85], [cx, cy + h * 0.98], [cx - w * 0.7, cy + h * 0.85]], shade(col, 0.08));
        if (C.head === 'cowl') { const L = 18 + T * 5; s += facet([[cx - w * 0.5, top], [cx - w - L * 0.6, top - L], [cx - w * 0.1, top - 6]], '#2a2a2a') + facet([[cx + w * 0.5, top], [cx + w + L * 0.6, top - L], [cx + w * 0.1, top - 6]], '#1d1d1d'); }
        if (C.head === 'hoodw') s += `<ellipse cx="${cx}" cy="${top - 14}" rx="${w + 4}" ry="6" fill="none" stroke="${C.fx}" stroke-width="${2 + T * 0.6}" opacity=".9"/>`;
        return s;
      }
      case 'antler': {
        let s = hair(R, cx, cy, w, h);
        [-1, 1].forEach(sg => {
          const bx = cx + sg * w * 0.5, by = top + 4, L = 30 + T * 6;
          s += `<path d="M${bx} ${by} L${bx + sg * L * 0.5} ${by - L} M${bx + sg * L * 0.25} ${by - L * 0.5} L${bx + sg * L * 0.7} ${by - L * 0.55} M${bx + sg * L * 0.4} ${by - L * 0.8} L${bx + sg * L * 0.2} ${by - L * 1.05}" stroke="#c9a46a" stroke-width="5" stroke-linecap="round" fill="none"/>`;
        });
        for (let i = -2; i <= 2; i++) s += facet([[cx + i * 10 - 6, top + 8], [cx + i * 10, top - 4], [cx + i * 10 + 6, top + 8]], '#5fa04a');
        return s;
      }
      case 'feather': {
        let s = hair(R, cx, cy, w, h) + poly([[cx - w - 2, cy - h * 0.55], [cx + w + 2, cy - h * 0.55], [cx + w, cy - h * 0.42], [cx - w, cy - h * 0.42]], t);
        for (let i = 0; i < 2 + Math.min(T, 3); i++) s += facet([[cx - w + 2 - i * 3, cy - h * 0.5], [cx - w - 16 - i * 7, cy - h * 1.3 + i * 8], [cx - w + 7 - i * 3, cy - h * 0.55]], i % 2 ? '#e8e2d0' : '#2c2c2c');
        return s + `<circle cx="${cx}" cy="${cy - h * 0.49}" r="4" fill="${C.fx}"/>`;
      }
      case 'dkhelm': {
        let s = fan([cx, top + 12], [[cx - w - 8, cy + h * 0.2], [cx - w - 4, top + 4], [cx - w * 0.4, top - 16], [cx + w * 0.4, top - 16], [cx + w + 4, top + 4], [cx + w + 8, cy + h * 0.2], [cx + w * 0.7, cy - h * 0.2], [cx - w * 0.7, cy - h * 0.2]], a);
        for (let i = -1; i <= 1; i++) s += facet([[cx + i * 14 - 5, top - 12], [cx + i * 14, top - 30 - T * 4 - (i ? 0 : 8)], [cx + i * 14 + 5, top - 12]], '#2e353c');
        return s + poly([[cx - 2, top - 10], [cx + 2, top - 10], [cx + 2, top + 10], [cx - 2, top + 10]], C.fx);
      }
    }
    return hair(R, cx, cy, w, h);
  }

  function weapon(C, T, cx, cy) {
    const glow = T >= 3 ? ` <circle cx="0" cy="0" r="0"/>` : '';
    switch (C.weapon) {
      case 'axe': return `<g transform="translate(${cx + 52} ${cy - 10}) rotate(18)"><rect x="-3" y="-60" width="6" height="140" fill="#5a3a22"/>` + fan([18, -44], [[2, -64], [34, -70], [40, -40], [30, -18], [2, -26]], T >= 3 ? '#d8e4f0' : '#a9b2bb') + `</g>`;
      case 'staff': return `<g transform="translate(${cx - 58} ${cy - 20}) rotate(-8)"><rect x="-3" y="-50" width="6" height="150" fill="#6b4a2a"/><circle cx="0" cy="-58" r="${9 + T * 2}" fill="${C.fx}" opacity=".9"/><circle cx="0" cy="-58" r="${18 + T * 4}" fill="${C.fx}" opacity=".25"/></g>`;
      case 'hammer': return `<g transform="translate(${cx + 54} ${cy - 8}) rotate(14)"><rect x="-3" y="-50" width="6" height="140" fill="#6b4a2a"/>` + fan([0, -58], [[-20, -70], [20, -70], [22, -46], [-22, -46]], '#d8c27a') + `</g>`;
      case 'bow': return `<path d="M${cx - 70} ${cy - 60} Q${cx - 30} ${cy + 20} ${cx - 72} ${cy + 100}" stroke="#7a5a34" stroke-width="7" fill="none"/><path d="M${cx - 70} ${cy - 60} L${cx - 72} ${cy + 100}" stroke="#e8e2d0" stroke-width="1.5"/>`;
      case 'daggers': return [-1, 1].map(sg => `<g transform="translate(${cx + sg * 60} ${cy + 10}) rotate(${sg * 30})">` + facet([[-4, 0], [0, -48 - T * 3], [4, 0]], '#d8dde6') + `<rect x="-8" y="0" width="16" height="4" fill="#8a1f2b"/><rect x="-2.5" y="4" width="5" height="14" fill="#2a2228"/></g>`).join('');
      case 'fel': return `<circle cx="${cx - 60}" cy="${cy + 40}" r="${12 + T * 2}" fill="#7cff4f" opacity=".85"/><circle cx="${cx - 60}" cy="${cy + 40}" r="${24 + T * 4}" fill="#7cff4f" opacity=".2"/>` + fan([cx + 64, cy - 30], [[cx + 56, cy - 46], [cx + 74, cy - 40], [cx + 74, cy - 18], [cx + 56, cy - 14]], '#3a2a4a');
      case 'totem': return `<g transform="translate(${cx + 60} ${cy - 30})"><rect x="-8" y="-30" width="16" height="140" fill="#7a5233"/>` + fan([0, -30], [[-14, -44], [14, -44], [12, -16], [-12, -16]], '#c2522a') + `<circle cx="-5" cy="-34" r="2" fill="#ffe"/><circle cx="5" cy="-34" r="2" fill="#ffe"/></g><path d="M${cx - 66} ${cy - 70} l10 22 -8 0 10 26" stroke="${C.fx}" stroke-width="3" fill="none"/>`;
      case 'rune': return `<g transform="translate(${cx + 56} ${cy - 12}) rotate(20)"><rect x="-3" y="-10" width="6" height="120" fill="#2e353c"/>` + facet([[-8, -10], [0, -80 - T * 4], [8, -10]], '#c9e6f2') + `<path d="M-2 -60 l4 6 -4 6 4 6" stroke="${C.fx}" stroke-width="2" fill="none"/></g>`;
    }
    return glow;
  }

  heroAvatar.tierName = lvl => TIERS[tierOf(Math.max(1, lvl | 0))].name;
  heroAvatar.races = ['Людина', 'Ельф', 'Нічний ельф', 'Дворф', 'Гном', 'Орк', 'Троль', 'Нежить', 'Гоблін', 'Мінотавр'];
  heroAvatar.classes = ['Воїн', 'Маг', 'Паладин', 'Жрець', 'Мисливець', 'Розбійник', 'Чорнокнижник', 'Друїд', 'Шаман', 'Лицар смерті'];
  Object.keys(RACES).forEach(k => RACES[k]._k = k);
  window.heroAvatar = heroAvatar;
})();
