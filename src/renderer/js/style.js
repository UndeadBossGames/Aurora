// Aurora for PC: more for the Store. A Looks tab (one click changes colors, fonts, covers and effects together),
// a Style tab (cover shapes, filters, density, text size, headings, chips, play buttons, backgrounds, motion...)
// and a "This PC" card. The same settings idea as Aurora for iPhone, fitted to the PC layout.
// Everything is saved per profile in prefs.sx.
const StyleX = (() => {
  const SX_DEF = { cover: 'default', coverFx: 'none', density: 'cozy', textSize: '100', heads: 'normal', chips: 'pill', playBtn: 'round', corners: 'normal', bgStyle: 'solid', bgColor: '', player: 'default', bar: 'default', weight: 'normal', motion: 'full', adapt: true, dynAccent: false, hideRowArt: false, dividers: false, grain: false, shadow: false, outline: false, thinScroll: false, glowPlay: false };
  const SX = () => Object.assign({}, SX_DEF, State.prefs().sx || {});
  const setSX = (k, v) => { State.setPref('sx', { ...(State.prefs().sx || {}), [k]: v }); applySX(); };
  const dev = () => (typeof PcDevice !== 'undefined' ? PcDevice : null);
  const canDo = () => (dev() ? dev().can() : { glass: true, zoom: true, motion: true });

  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const FONTS = [
    ['default', 'Aurora', ''], ['segoe', 'Segoe UI', '"Segoe UI", system-ui, sans-serif'], ['calibri', 'Calibri', 'Calibri, "Segoe UI", sans-serif'], ['bahnschrift', 'Bahnschrift', 'Bahnschrift, "Segoe UI", sans-serif'],
    ['trebuchet', 'Trebuchet', '"Trebuchet MS", sans-serif'], ['verdana', 'Verdana', 'Verdana, sans-serif'], ['georgia', 'Georgia', 'Georgia, serif'], ['palatino', 'Palatino', '"Palatino Linotype", Palatino, serif'],
    ['cambria', 'Cambria', 'Cambria, serif'], ['consolas', 'Consolas', 'Consolas, "Cascadia Mono", monospace'], ['courier', 'Courier New', '"Courier New", monospace'], ['impact', 'Impact', 'Impact, "Arial Narrow Bold", sans-serif'],
    ['comic', 'Comic Sans', '"Comic Sans MS", cursive'], ['ink', 'Ink Free', '"Ink Free", cursive'], ['segoescript', 'Segoe Script', '"Segoe Script", cursive'], ['candara', 'Candara', 'Candara, sans-serif'],
  ];
  const COVER = { square: '0', rounded: '8px', soft: '16px', circle: '50%' };

  // what this PC can't do well is switched off (unless "Auto-adjust" is off)
  const effective = (x) => {
    const d = dev(), c = canDo(), y = { ...x };
    if (!c.zoom) y.textSize = '100';
    if (!c.glass && y.player === 'glass') y.player = 'default';
    if (x.adapt && d) {
      const i = d.info;
      if (i.tier === 'low' || i.saver || i.reduce) {
        if (y.motion === 'full') y.motion = 'calm';
        y.grain = false; if (y.bgStyle === 'aurora') y.bgStyle = 'glow';
        if (y.player === 'glass') y.player = 'default';
      }
    }
    return y;
  };

  function applySX() {
    const x = effective(SX());
    const f = FONTS.find((y) => y[0] === (State.prefs().sxFont || 'default'));
    const pad = { compact: 0, roomy: 10 }[x.density];
    const rowH = { compact: 40, roomy: 68 }[x.density];
    const corner = { sharp: '0px', soft: '22px' }[x.corners];
    const fx = { vivid: 'saturate(1.45) contrast(1.05)', mono: 'grayscale(1)', warm: 'sepia(.35) saturate(1.2)', cool: 'hue-rotate(-14deg) saturate(1.1)', fade: 'saturate(.7) brightness(1.06)' }[x.coverFx];
    const covers = '.card-cover, .lib-cover, .tl-cover, .coll-cover, .top-cover, .sc-cover, .np-card-img, .q-cover, .mc-thumb img';
    const css = [];
    if (x.bgColor) {
      const b = x.bgColor;
      css.push(`:root { --bg: ${b}; --bg-base: ${mix(b, '#ffffff', .05)}; --bg-elevated: ${mix(b, '#ffffff', .09)}; --bg-highlight: ${mix(b, '#ffffff', .15)}; --menu-bg: ${mix(b, '#ffffff', .08)}; }`);
    }
    if (f && f[2]) css.push(`:root { --font: ${f[2]}; --display: ${f[2]}; } body, button, input, textarea { font-family: ${f[2]}; }`);
    if (x.weight === 'bold') css.push('.shelf-title, h1, h2, .tl-name, .card-title { font-weight: 900 !important; }');
    if (x.weight === 'light') css.push('.shelf-title, h1, h2 { font-weight: 500 !important; }');
    if (x.cover !== 'default') css.push(`${covers.split(', ').map((s) => s + ':not(.round)').join(', ')}, .pb-cover-img { border-radius: ${COVER[x.cover]} !important; }`);
    if (fx) css.push(`${covers}, .pb-cover-img { filter: ${fx}; }`);
    if (pad !== undefined) css.push(`.tl-row { height: ${rowH}px; } .lib-item { padding-top: ${pad}px; padding-bottom: ${pad}px; }`);
    if (x.hideRowArt) css.push('.tl-row .tl-cover, .tl-row .cover { display: none !important; }');
    if (x.dividers) css.push('.tl-row { border-bottom: 1px solid rgba(255,255,255,.06); border-radius: 0; }');
    if (corner) css.push(`:root { --radius: ${corner}; } .card-cover, .panel, .modal, .menu, .card, .st-card, .playerbar { border-radius: ${corner} !important; }`);
    if (x.chips === 'square') css.push('.chip { border-radius: 6px !important; }');
    if (x.chips === 'outline') css.push('.chip:not(.active) { background: transparent !important; box-shadow: inset 0 0 0 1px #666; }');
    if (x.heads === 'caps') css.push('.shelf-title { text-transform: uppercase; font-size: 15px !important; letter-spacing: .12em !important; color: var(--text-sub); }');
    if (x.heads === 'accent') css.push('.shelf-title { color: var(--accent); }');
    if (x.heads === 'underline') css.push('.shelf-title { display: inline-block; padding-bottom: 3px; border-bottom: 3px solid var(--accent); }');
    if (x.playBtn === 'rounded') css.push('.fab, .big-fab, .play-btn { border-radius: 16px !important; }');
    if (x.playBtn === 'square') css.push('.fab, .big-fab, .play-btn { border-radius: 5px !important; }');
    if (x.player === 'glass') css.push('.playerbar { background: rgba(18,18,24,.55) !important; backdrop-filter: blur(22px) saturate(1.5); }');
    if (x.player === 'float') css.push('.playerbar { margin: 0 10px 8px !important; border-radius: 16px !important; box-shadow: 0 10px 30px rgba(0,0,0,.5); }');
    if (x.player === 'accent') css.push('.playerbar { background: color-mix(in srgb, var(--accent) 28%, var(--bg)) !important; }');
    if (x.shadow) css.push('.card-cover, .lib-cover, .tl-cover { box-shadow: 0 10px 24px rgba(0,0,0,.6); }');
    if (x.outline) css.push(`${covers} { outline: 2px solid color-mix(in srgb, var(--accent) 70%, transparent); outline-offset: -2px; }`);
    if (x.glowPlay) css.push('.tl-row.current .tl-cover, .tl-row.current .cover, .pb-cover-img { box-shadow: 0 0 18px color-mix(in srgb, var(--accent) 70%, transparent); }');
    if (x.bar === 'thin') css.push('.slider:not(.volume) .slider-track { height: 2px !important; }');
    if (x.bar === 'thick') css.push('.slider:not(.volume) .slider-track { height: 8px !important; border-radius: 4px; } .slider:not(.volume) .slider-fill { border-radius: 4px; }');
    if (x.bar === 'gradient') css.push('.slider:not(.volume) .slider-fill { background: linear-gradient(90deg, var(--accent), #fff) !important; }');
    if (x.bar === 'rainbow') css.push('.slider:not(.volume) .slider-fill { background: linear-gradient(90deg,#ff3b3b,#ffb23b,#f9ff3b,#3bff6b,#3bd8ff,#7b3bff,#ff3bd8) !important; }');
    if (x.textSize !== '100') css.push(`#view { zoom: ${Number(x.textSize) / 100}; }`);
    if (x.thinScroll) css.push('*::-webkit-scrollbar { width: 6px; height: 6px; } *::-webkit-scrollbar-thumb { background: rgba(255,255,255,.2); border-radius: 3px; }');
    if (x.grain) css.push('body::after { content: ""; position: fixed; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; z-index: 9999; opacity: .06; background-image: url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>"); }');
    if (x.bgStyle === 'aurora') css.push('body { background-image: radial-gradient(60% 40% at 15% 0%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 70%), radial-gradient(50% 35% at 90% 100%, color-mix(in srgb, var(--accent-2) 16%, transparent), transparent 70%) !important; background-attachment: fixed;' + (x.motion === 'full' ? ' animation: sxDrift 14s ease-in-out infinite alternate;' : '') + ' } @keyframes sxDrift { to { background-position: 60px 40px, -40px -30px; } }');
    if (x.bgStyle === 'glow') css.push('body { background-image: linear-gradient(to bottom, color-mix(in srgb, var(--accent) 22%, transparent), transparent 420px) !important; background-repeat: no-repeat; }');
    if (x.bgStyle === 'gradient') css.push('body { background-image: linear-gradient(160deg, color-mix(in srgb, var(--accent) 26%, var(--bg)) 0%, var(--bg) 55%, color-mix(in srgb, var(--accent-2) 12%, var(--bg)) 100%) !important; background-attachment: fixed; }');
    if (x.bgStyle === 'dots') css.push('body { background-image: radial-gradient(rgba(255,255,255,.07) 1px, transparent 1.5px) !important; background-size: 20px 20px; background-attachment: fixed; }');
    if (x.motion === 'off') css.push('*, *::before, *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }');
    if (x.motion === 'calm') css.push('body::before, .splash-sky { animation: none !important; }');
    let el = document.getElementById('sx-css');
    if (!el) { el = document.createElement('style'); el.id = 'sx-css'; document.head.insertBefore(el, document.getElementById('user-css')); }
    el.textContent = css.join('\n');
  }

  // ---- the accent follows the cover of the song that's playing ----
  let dynToken = 0, dynColor = '';
  const baseAccent = () => State.prefs().accent || null;
  async function trackAccent() {
    const my = ++dynToken;
    const root = document.documentElement;
    if (!SX().dynAccent) {
      if (root.dataset.sxAccent) { delete root.dataset.sxAccent; dynColor = ''; try { App.applyTheme(); } catch {} }
      return;
    }
    try {
      await Store.updateAlbumColor();
      if (my !== dynToken || !SX().dynAccent) return;
      let c = (root.style.getPropertyValue('--album') || '').trim();
      if (!/^#/.test(c)) return;
      const p = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
      const L = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
      if (L < .45) c = mix(c, '#ffffff', (.45 - L) / (1 - L));
      dynColor = c; root.dataset.sxAccent = '1';
      root.style.setProperty('--accent', c);
    } catch {}
  }

  // ---- UI helpers for the Store tabs ----
  const sec = (title, sub) => { const s = html(`<section class="st-section"><div class="shelf-head"><h2 class="shelf-title">${esc(title)}</h2></div>${sub ? `<div class="shelf-subtitle">${esc(sub)}</div>` : ''}<div class="st-sec-body"></div></section>`); return { s, b: $('.st-sec-body', s) }; };
  function choice(body, title, sub, key, opts) {
    const { s, b } = sec(title, sub);
    body.appendChild(s);
    b.className = 'ix-chips';
    opts.forEach(([v, label]) => {
      const el = html(`<button class="chip ${String(SX()[key]) === String(v) ? 'active' : ''}">${esc(label)}</button>`);
      el.onclick = () => { setSX(key, v); $$('.chip', b).forEach((x) => x.classList.toggle('active', x === el)); };
      b.appendChild(el);
    });
  }
  function toggles(body, title, list) {
    const { s, b } = sec(title);
    body.appendChild(s);
    b.className = 'pz-list';
    list.forEach(([k, name, sub]) => {
      const el = html(`<label class="pz-row"><span><b>${esc(name)}</b><small>${esc(sub)}</small></span><input type="checkbox" class="toggle" ${SX()[k] ? 'checked' : ''} /></label>`);
      $('input', el).onchange = (e) => { setSX(k, e.target.checked); if (k === 'dynAccent') trackAccent(); };
      b.appendChild(el);
    });
  }
  function deviceCard() {
    const d = dev(); if (!d) return null;
    const i = d.info, c = canDo();
    const light = SX().adapt && (i.tier === 'low' || i.saver || i.reduce);
    return html(`<div class="ix-dev"><span class="ix-dev-ic">${icon('browse', 22)}</span><span class="ix-dev-t"><b>This PC: ${esc(d.describe())}</b><small>${c.glass ? '✓' : '✕'} Frosted glass  ${c.zoom ? '✓' : '✕'} Text size  ${c.mix ? '✓' : '✕'} Color blending</small>${light ? `<small class="ix-dev-warn">${i.saver ? 'Battery saver: ' : i.reduce ? 'Reduce motion is on: ' : 'Lighter mode: '}moving backgrounds and film grain are paused.</small>` : ''}</span></div>`);
  }

  // ---- Looks ----
  const LOOKS = [
    { name: 'Midnight Glass', desc: 'Deep navy, frosted player, soft glow', accent: '#7aa2ff', bg: '#0b1020', sx: { player: 'glass', bgStyle: 'glow', cover: 'soft', corners: 'soft', bar: 'thin' } },
    { name: 'Neon Arcade', desc: 'Black, hot pink, rainbow progress', accent: '#ff4fd8', bg: '#05020a', sx: { bgStyle: 'aurora', bar: 'rainbow', glowPlay: true, cover: 'rounded' }, font: 'bahnschrift' },
    { name: 'Vinyl Room', desc: 'Warm and analog with round covers', accent: '#f2c14e', bg: '#150e09', sx: { grain: true, cover: 'circle', bgStyle: 'glow' }, font: 'georgia' },
    { name: 'Pastel Pop', desc: 'Soft, round and cheerful', accent: '#ff8fb8', bg: '#140d1c', sx: { cover: 'soft', corners: 'soft', player: 'float', bgStyle: 'gradient' }, font: 'candara' },
    { name: 'Terminal', desc: 'Green on black, monospace', accent: '#22ff66', bg: '#000300', sx: { corners: 'sharp', cover: 'square', dividers: true, bar: 'thin' }, font: 'consolas' },
    { name: 'Paper Minimal', desc: 'Clean, quiet, no effects', accent: '#e8e8e8', bg: '#121212', sx: { cover: 'rounded', bar: 'thin', weight: 'light', density: 'roomy' }, font: 'segoe' },
    { name: 'Sunset Drive', desc: 'Orange and magenta evening', accent: '#ff7a45', bg: '#0f0710', sx: { bgStyle: 'gradient', cover: 'rounded', player: 'accent' }, font: 'segoe' },
    { name: 'Concert Poster', desc: 'Big type and heavy weight', accent: '#ffe600', bg: '#0a0a0a', sx: { weight: 'bold', cover: 'square', outline: true }, font: 'impact' },
    { name: 'Ocean Calm', desc: 'Cool teal with a gentle glow', accent: '#2de2c9', bg: '#061a1a', sx: { bgStyle: 'aurora', cover: 'soft', player: 'glass' }, font: 'candara' },
    { name: 'OLED Black', desc: 'True black that saves power', accent: '#ffffff', bg: '#000000', sx: { bar: 'thin', heads: 'caps', chips: 'outline', cover: 'rounded' } },
    { name: 'Album Colors', desc: 'The app takes on the cover playing', accent: '#1ed760', bg: '#0e0e0e', sx: { dynAccent: true, glowPlay: true, bgStyle: 'glow', player: 'accent', bar: 'gradient' } },
    { name: 'Sakura', desc: 'Soft pink petals, round and gentle', accent: '#ffb3d1', bg: '#150a12', sx: { cover: 'soft', corners: 'soft', chips: 'outline', playBtn: 'rounded', bgStyle: 'glow', heads: 'accent' }, font: 'candara' },
    { name: 'Retro Tape', desc: 'Warm film look with a typewriter font', accent: '#ff9d3b', bg: '#120c07', sx: { coverFx: 'warm', grain: true, cover: 'square', dividers: true, heads: 'underline', playBtn: 'square' }, font: 'courier' },
    { name: 'Compact Pro', desc: 'Fit as much as possible', accent: '#1ed760', bg: '#000000', sx: { density: 'compact', textSize: '90', cover: 'rounded', dividers: true } },
  ];
  const KEEP = ['motion', 'adapt'];
  function applyLook(L) {
    const cur = State.prefs().sx || {};
    const keep = {}; KEEP.forEach((k) => { if (cur[k] !== undefined) keep[k] = cur[k]; });
    State.setPref('accent', L.accent);
    State.setPref('sxFont', L.font || 'default');
    State.setPref('sx', { ...L.sx, bgColor: L.bg, ...keep });
    try { App.applyTheme(); } catch {}
    applySX(); trackAccent();
    UI.toast(`${L.name} applied`);
  }
  function looksTab(body) {
    const draw = () => {
      body.innerHTML = '';
      const dc = deviceCard(); if (dc) body.appendChild(dc);
      const mine = State.prefs().myLooks || [];
      const { s, b } = sec('Looks', 'A whole style in one click: accent, background, fonts, covers and effects. Fine-tune after in Style.');
      body.appendChild(s); b.className = 'ix-looks';
      const card = (L, del) => {
        const el = html(`<div class="ix-look-w"><button class="ix-look" style="--a:${L.accent};--b:${L.bg}"><span class="ix-look-prev"><i></i><i></i><i></i></span><b>${esc(L.name)}</b><small>${esc(L.desc)}</small></button>${del ? `<button class="ix-look-x" aria-label="Delete">${icon('close', 14)}</button>` : ''}</div>`);
        $('.ix-look', el).onclick = () => applyLook(L);
        if (del) $('.ix-look-x', el).onclick = () => { State.setPref('myLooks', mine.filter((m) => m.id !== L.id)); draw(); };
        return el;
      };
      LOOKS.forEach((L) => b.appendChild(card(L, false)));
      const { s: s2, b: b2 } = sec('My Looks', 'Save what Aurora looks like right now and bring it back any time.');
      body.appendChild(s2); b2.className = 'ix-looks';
      mine.forEach((L) => b2.appendChild(card(L, true)));
      const add = html(`<button class="ix-look ix-look-add">${icon('plus', 26)}<b>Save current look</b><small>Colors + style</small></button>`);
      add.onclick = () => {
        const L = { id: 'ml' + Date.now().toString(36), name: `My Look ${mine.length + 1}`, desc: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), accent: State.prefs().accent || '#8b7bff', bg: (State.prefs().sx || {}).bgColor || '#10121a', font: State.prefs().sxFont || 'default', sx: { ...(State.prefs().sx || {}) } };
        State.setPref('myLooks', [...mine, L]); UI.toast(`${L.name} saved`); draw();
      };
      b2.appendChild(add);
    };
    draw();
  }

  // ---- Style tab ----
  function styleTab(body) {
    const dc = deviceCard(); if (dc) body.appendChild(dc);
    const c = canDo();
    const only = (list, key, ok) => list.filter((o) => ok || o[0] !== key);
    choice(body, 'Cover shape', 'Album and song art everywhere', 'cover', [['default', 'Default'], ['square', 'Square'], ['rounded', 'Rounded'], ['soft', 'Extra round'], ['circle', 'Circle']]);
    choice(body, 'Cover filter', 'A color effect on all artwork', 'coverFx', [['none', 'None'], ['vivid', 'Vivid'], ['warm', 'Warm'], ['cool', 'Cool'], ['fade', 'Faded'], ['mono', 'Black & white']]);
    choice(body, 'Density', 'How much fits on screen', 'density', [['compact', 'Compact'], ['cozy', 'Cozy'], ['roomy', 'Roomy']]);
    if (c.zoom) choice(body, 'Text size', 'Everything inside pages', 'textSize', [['90', 'Small'], ['100', 'Default'], ['110', 'Large'], ['120', 'Larger']]);
    choice(body, 'Headings', 'Section titles like "Made for you"', 'heads', [['normal', 'Normal'], ['caps', 'Small caps'], ['accent', 'Accent color'], ['underline', 'Underlined']]);
    choice(body, 'Filter chips', 'The chips on Home and in the Library', 'chips', [['pill', 'Pill'], ['square', 'Square'], ['outline', 'Outline']]);
    choice(body, 'Corners', 'Panels, menus, cards and the player', 'corners', [['sharp', 'Sharp'], ['normal', 'Normal'], ['soft', 'Soft']]);
    choice(body, 'Background', 'Behind everything', 'bgStyle', [['solid', 'Solid'], ['glow', 'Top glow'], ['gradient', 'Gradient'], ['aurora', 'Moving aurora'], ['dots', 'Dots']]);
    choice(body, 'Player bar', 'The bar at the bottom', 'player', only([['default', 'Default'], ['glass', 'Frosted glass'], ['accent', 'Accent color'], ['float', 'Floating']], 'glass', c.glass));
    choice(body, 'Play button', 'The big round button', 'playBtn', [['round', 'Round'], ['rounded', 'Rounded'], ['square', 'Square']]);
    choice(body, 'Progress bar', 'Under the player', 'bar', [['thin', 'Thin'], ['default', 'Default'], ['thick', 'Thick'], ['gradient', 'Gradient'], ['rainbow', 'Rainbow']]);
    choice(body, 'Text weight', 'Titles and headings', 'weight', [['light', 'Light'], ['normal', 'Normal'], ['bold', 'Heavy']]);
    choice(body, 'Motion', 'Animations in the app', 'motion', [['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']]);
    toggles(body, 'Color', [['dynAccent', 'Accent follows the album', 'Buttons and highlights take the color of the cover that is playing']]);
    toggles(body, 'Effects', [
      ['glowPlay', 'Glow on the playing song', 'The cover of what\'s playing gets an accent glow'], ['shadow', 'Cover shadows', 'Art floats above the page'], ['outline', 'Accent outline on covers', 'A thin colored ring around art'],
      ['grain', 'Film grain', 'A touch of texture over everything'], ['dividers', 'Row dividers', 'Thin lines between songs'], ['hideRowArt', 'Text-only song lists', 'Hide the small covers next to songs'], ['thinScroll', 'Thin scrollbars', 'Slimmer scrollbars everywhere'],
    ]);
    toggles(body, 'This PC', [['adapt', 'Auto-adjust for my PC', 'Pause heavy effects on slower PCs, on battery saver and when Windows has reduce motion on']]);
    const r = html('<button class="pz-reset">Reset Style to default</button>');
    r.onclick = () => { State.setPref('sx', undefined); State.setPref('sxFont', undefined); applySX(); trackAccent(); try { App.applyTheme(); } catch {} UI.toast('Style reset'); App.render(); };
    body.appendChild(r);
  }
  function fontsTab(body) {
    const { s, b } = sec('Fonts', `${FONTS.length} typefaces that come with Windows`);
    body.appendChild(s); b.className = 'ix-fonts';
    FONTS.forEach(([id, name, fam]) => {
      const on = (State.prefs().sxFont || 'default') === id;
      const el = html(`<button class="ix-font ${on ? 'on' : ''}" style="${fam ? `font-family:${fam}` : ''}"><span>Aa</span><b>${esc(name)}</b><small>The quick brown fox</small></button>`);
      el.onclick = () => { State.setPref('sxFont', id); applySX(); $$('.ix-font', b).forEach((x) => x.classList.toggle('on', x === el)); UI.toast(`${name} applied`); };
      b.appendChild(el);
    });
  }

  const TABS = [['ix-looks', '🎭 Looks'], ['ix-style', '✨ Style'], ['ix-fonts', 'Aa System fonts']];
  function install() {
    applySX();
    window.addEventListener('aurora-device', applySX);
    try { State.on('profile', () => { applySX(); trackAccent(); }); } catch {}
    try { Player.on('track', trackAccent); trackAccent(); } catch {}
    // theme files made here carry the PC style too (other versions ignore what they don't know)
    if (typeof Store !== 'undefined' && !Store.__sx) {
      Store.__sx = true;
      const ex = Store.exportTheme;
      Store.exportTheme = () => {
        const sx = State.prefs().sx;
        if (!sx || !Object.keys(sx).length) return ex();
        const sel = Store.sel(), t = Store.allThemes().find((x) => x.id === sel.theme) || Store.THEMES[0];
        const data = { aurora_theme: 1, ...t, id: undefined, font: sel.font, player: sel.player, effects: sel.effects, aurora_pc_style: { ...sx, font: State.prefs().sxFont || 'default' } };
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        a.download = `${String(t.name).replace(/[^\w -]/g, '')}.aurora-theme.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
      const im = Store.importTheme;
      Store.importTheme = (file) => file.text().then((txt) => {
        let st = null; try { const d = JSON.parse(txt); st = d.aurora_pc_style || d.aurora_ios_style; } catch {}
        return im(new File([txt], file.name || 'theme.json', { type: 'application/json' })).then((t) => {
          if (st && typeof st === 'object') {
            const clean = Object.fromEntries(Object.entries(st).filter(([k]) => k in SX_DEF));
            State.setPref('sx', clean);
            if (typeof st.font === 'string' && FONTS.some((f) => f[0] === st.font)) State.setPref('sxFont', st.font);
            applySX();
          }
          return t;
        });
      });
    }
    const st = Views.store;
    if (!st || st.__sx) return;
    const r = st.render;
    Views.store = Object.assign(Object.create(st), st, {
      __sx: true,
      render(root, tab, ...a) {
        const mine = typeof tab === 'string' && tab.startsWith('ix-');
        const out = r.call(this, root, mine ? 'bundles' : tab, ...a);
        const tabs = $('.st-tabs', root), body = $('.st-body', root);
        if (!tabs || !body) return out;
        TABS.slice().reverse().forEach(([k, l]) => {
          const bt = html(`<button class="chip ix-tab ${tab === k ? 'active' : ''}">${l}</button>`);
          bt.onclick = () => App.go('store', k, { replace: true });
          tabs.insertBefore(bt, tabs.children[1] || null);
        });
        if (mine) {
          $$('.chip', tabs).forEach((c) => c.classList.toggle('active', c.classList.contains('ix-tab') && c.textContent === (TABS.find((t) => t[0] === tab) || [])[1]));
          body.innerHTML = '';
          ({ 'ix-looks': looksTab, 'ix-style': styleTab, 'ix-fonts': fontsTab })[tab](body);
        } else if (!tab || tab === 'featured') {
          const lk = html(`<button class="ix-banner ix-banner2"><span class="ix-b-ic">🎭</span><span><b>Looks</b><small>14 one-click styles for the whole app</small></span>${icon('chevronRight', 18)}</button>`);
          lk.onclick = () => App.go('store', 'ix-looks');
          body.prepend(lk);
        }
        return out;
      },
    });
  }
  // called by App.applyTheme() after it sets the accent, so the style and the album accent survive a theme re-apply
  function afterTheme() { applySX(); if (SX().dynAccent && dynColor) document.documentElement.style.setProperty('--accent', dynColor); }
  return { install, applySX, trackAccent, afterTheme, LOOKS };
})();
