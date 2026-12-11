// Aurora for PC: Aurora Wrapped. Pick a time span, tap Generate, and get a full-screen story of
// what you listened to and what your taste says about you: minutes, top songs and artists, your
// biggest day, your music month by month, top genres, the time of day you listen and a listening
// personality. Shareable as a picture. Built from your own play history on this PC.
const Wrapped = (() => {
  const SpotUI = { haptic() {} };
  const SpotViews = { artistCover: (name) => { const t = State.allTracks().find((x) => x.artist === name && x.cover); return t ? native.fileUrl(t.cover) : ''; } };
  const PERIODS = [['year', String(new Date().getFullYear()), 'This year so far'], ['180', 'Last 6 months', 'Half a year of music'], ['30', 'Last 30 days', 'What you\'ve played lately'], ['all', 'All time', 'Everything on this phone']];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const PAL = [
    { bg: '#f50057', a: '#ff1744', b: '#ff80ab', ink: '#fff' }, { bg: '#ffe600', a: '#ffb300', b: '#fff176', ink: '#111' }, { bg: '#e8161a', a: '#ff5252', b: '#2de26b', ink: '#fff' },
    { bg: '#2aa7e6', a: '#1565c0', b: '#80d8ff', ink: '#111' }, { bg: '#8b5cff', a: '#5b2bd6', b: '#ff7ac8', ink: '#fff' }, { bg: '#13c27a', a: '#0a8f5a', b: '#d4ff59', ink: '#111' },
    { bg: '#ff8a3d', a: '#ff5a1f', b: '#ffd23d', ink: '#111' }, { bg: '#0b0b12', a: '#7a5cff', b: '#2de2c9', ink: '#fff' },
  ];
  const tracks = () => State.allTracks();
  const fmt = (n) => Math.round(n).toLocaleString();
  const esc2 = (s) => esc(String(s == null ? '' : s));

  // ---------- numbers ----------
  function compute(period) {
    const now = Date.now(), y = new Date().getFullYear();
    const start = period === 'year' ? new Date(y, 0, 1).getTime() : period === '30' ? now - 30 * 864e5 : period === '180' ? now - 180 * 864e5 : 0;
    let h = (State.prefs().spHistory || []).filter((x) => x.at >= start && State.track(x.id));
    let timed = true;
    if (h.length < 5) {   // not enough dated plays yet: use the play counts
      timed = false; h = [];
      for (const t of tracks()) { const n = Math.min(((State.S.p.plays || {})[t.id]) || 0, 400); for (let i = 0; i < n; i++) h.push({ id: t.id, at: 0 }); }
    }
    const R = { period, timed, plays: h.length, songs: 0, videos: 0, explicit: 0 };
    const songMap = new Map(), artMap = new Map(), artSong = new Map(), dayMap = new Map(), monthArt = {}, hours = new Array(24).fill(0), dow = new Array(7).fill(0), monthMin = new Array(12).fill(0);
    let minutes = 0;
    for (const x of h) {
      const t = State.track(x.id), dur = (t.duration || 200) / 60;
      minutes += dur;
      songMap.set(t.id, (songMap.get(t.id) || 0) + 1);
      const a = (t.artist || 'Unknown artist').split(/,|&| feat\.? /i)[0].trim() || 'Unknown artist';
      const am = artMap.get(a) || { name: a, n: 0, min: 0 }; am.n++; am.min += dur; artMap.set(a, am);
      if (t.kind === 'video') R.videos++; else R.songs++;
      if (t.explicit) R.explicit++;
      if (x.at) {
        const d = new Date(x.at), dk = d.toDateString();
        const dm = dayMap.get(dk) || { min: 0, at: x.at }; dm.min += dur; dayMap.set(dk, dm);
        hours[d.getHours()]++; dow[d.getDay()]++; monthMin[d.getMonth()] += dur;
        const mk = d.getFullYear() + '-' + d.getMonth();
        (monthArt[mk] = monthArt[mk] || { m: d.getMonth(), y: d.getFullYear(), map: new Map() }).map.set(a, (monthArt[mk].map.get(a) || 0) + 1);
      }
    }
    R.minutes = Math.round(minutes);
    R.topSongs = [...songMap.entries()].map(([id, n]) => ({ t: State.track(id), n })).sort((a, b) => b.n - a.n);
    R.topArtists = [...artMap.values()].sort((a, b) => b.n - a.n);
    R.uniqueSongs = songMap.size; R.uniqueArtists = artMap.size;
    const bd = [...dayMap.values()].sort((a, b) => b.min - a.min)[0];
    R.bigDay = bd ? { at: bd.at, min: Math.round(bd.min) } : null;
    R.hours = hours; R.dow = dow;
    const peakH = hours.indexOf(Math.max(...hours));
    R.peakHour = timed ? peakH : null;
    const pm = monthMin.indexOf(Math.max(...monthMin));
    R.peakMonth = timed && monthMin[pm] > 0 ? pm : null;
    R.months = Object.values(monthArt).sort((a, b) => a.y - b.y || a.m - b.m).map((m) => ({ m: m.m, y: m.y, top: [...m.map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map((e) => e[0]) }));
    R.night = timed ? hours.reduce((s, v, i) => s + (i >= 22 || i < 4 ? v : 0), 0) / Math.max(1, h.length) : 0;
    R.morning = timed ? hours.reduce((s, v, i) => s + (i >= 5 && i < 9 ? v : 0), 0) / Math.max(1, h.length) : 0;
    R.weekend = timed ? (dow[0] + dow[6]) / Math.max(1, h.length) : 0;
    R.topShare = R.topArtists[0] ? R.topArtists[0].n / Math.max(1, h.length) : 0;
    R.songShare = R.topSongs[0] ? R.topSongs[0].n / Math.max(1, h.length) : 0;
    R.variety = R.uniqueArtists / Math.max(1, h.length);
    R.personality = personality(R);
    return R;
  }
  function personality(R) {
    const changes = R.months.filter((m, i) => i && m.top[0] !== R.months[i - 1].top[0]).length;
    const list = [
      [R.night >= 0.33 && R.timed, 'The Night Owl', 'Your best listening happens after dark. While everyone sleeps, you\'re deep in a playlist.', 7],
      [R.morning >= 0.28 && R.timed, 'The Early Bird', 'You start the day with music. Headphones on before the coffee is ready.', 6],
      [R.songShare >= 0.08 && R.plays >= 20, 'On Repeat', 'When you love a song, you really love it. One track kept coming back all season.', 2],
      [R.topShare >= 0.35 && R.plays >= 20, 'The Loyalist', 'One artist owns your heart. You don\'t just listen, you commit.', 0],
      [R.weekend >= 0.45 && R.timed, 'The Weekend Warrior', 'Saturday and Sunday are your stage. The weekend soundtrack is your thing.', 1],
      [changes >= 3, 'The Shapeshifter', 'One moment you\'re head over heels for an artist. The next, you\'ve moved on. Some say erratic. We say eclectic.', 4],
      [R.variety >= 0.4 && R.uniqueArtists >= 12, 'The Explorer', 'You keep finding new artists. Your library is a map with lots of pins.', 5],
    ];
    const hit = list.find((x) => x[0]);
    return hit ? { name: hit[1], blurb: hit[2], pal: hit[3] } : { name: 'The Groove Keeper', blurb: 'Steady, balanced and always in the pocket. You know what you like and you play it.', pal: 3 };
  }

  // ---------- genres (looked up online once, then remembered) ----------
  async function getJson(url) {
    return (await fetch(url)).json();
  }
  async function genres(R) {
    const cache = State.prefs().wrappedGenres || {};
    const out = new Map();
    const top = R.topArtists.slice(0, 8);
    await Promise.all(top.map(async (a) => {
      let g = cache[a.name];
      if (g === undefined) {
        try { const r = await Promise.race([getJson(`https://itunes.apple.com/search?media=music&entity=musicArtist&limit=1&term=${encodeURIComponent(a.name)}`), new Promise((_, rej) => setTimeout(() => rej(new Error('t')), 4000))]); g = ((r.results || [])[0] || {}).primaryGenreName || ''; cache[a.name] = g; } catch { g = undefined; }
      }
      if (g) out.set(g, (out.get(g) || 0) + a.n);
    }));
    try { State.setPref('wrappedGenres', cache); } catch {}
    return [...out.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n }));
  }

  // ---------- slides ----------
  const squares = (pal, seed) => {
    const out = []; for (let i = 0; i < 9; i++) { const s = 340 - i * 34; out.push(`<i style="width:${s}px;height:${s}px;background:linear-gradient(135deg,${pal.a},${pal.b});opacity:${(1 - i * 0.08).toFixed(2)};transform:translate(-50%,-50%) rotate(${i * 7 + seed * 11}deg)"></i>`); }
    return out.join('');
  };
  const frame = (pal, inner, o = {}) => ({ pal, inner, share: o.share !== false, dark: !!o.dark });
  const cover = (t, round) => `<div class="wr-cover ${round ? 'round' : ''}"><img src="${esc2(t.cover ? native.fileUrl(t.cover) : UI.coverSrc(t))}" onerror="this.style.display='none'" /></div>`;
  const list = (rows) => `<ol class="wr-list">${rows.map(([img, t, s], i) => `<li><b>${i + 1}</b><span class="wr-li-img">${img ? `<img src="${esc2(img)}" onerror="this.style.display='none'" />` : ''}</span><span class="wr-li-t"><b>${esc2(t)}</b>${s ? `<small>${esc2(s)}</small>` : ''}</span></li>`).join('')}</ol>`;

  async function slides(R, name) {
    const S = [];
    const first = (!R.timed ? 'so far' : R.period === 'year' ? 'this year' : R.period === 'all' ? 'so far' : R.period === '30' ? 'this month' : 'these six months');
    S.push(frame(PAL[0], `<div class="wr-t"><h1>Hi ${esc2(name)}</h1><p>Your Aurora Wrapped is ready. Are you?</p></div>`, { share: false }));
    S.push(frame(PAL[1], `<div class="wr-t"><h2>You listened for ${fmt(R.minutes)} minutes ${first}</h2><p>${R.minutes >= 120 ? `That's about ${fmt(R.minutes / 110)} movies back to back.` : 'Just getting started.'}</p></div>`));
    if (R.bigDay) S.push(frame(PAL[7], `<div class="wr-t"><h2>Your biggest listening day was ${new Date(R.bigDay.at).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })} with ${fmt(R.bigDay.min)} minutes</h2><p>Where do you find the time?</p></div>`));
    S.push(frame(PAL[3], `<div class="wr-t"><h2>You played ${fmt(R.plays)} songs ${first}</h2><p>${fmt(R.uniqueSongs)} different ones${R.topSongs[0] && R.topSongs[0].n > 2 ? '. And one song again, and again, and again...' : '.'}</p></div>`));
    const ts = R.topSongs[0];
    if (ts) S.push(frame(PAL[1], `${cover(ts.t)}<div class="wr-t low"><h2>Your top song was ${esc2(ts.t.title)} by ${esc2(ts.t.artist)}</h2><p>You played it ${fmt(ts.n)} time${ts.n === 1 ? '' : 's'}.</p></div>`));
    if (R.topSongs.length >= 2) S.push(frame(PAL[1], `<div class="wr-t top"><h2>Your top songs</h2></div>${list(R.topSongs.slice(0, 5).map((x) => [x.t.cover ? native.fileUrl(x.t.cover) : '', x.t.title, x.t.artist]))}`));
    const ta = R.topArtists[0];
    if (ta) {
      const art = typeof SpotViews !== 'undefined' ? SpotViews.artistCover(ta.name) : '';
      S.push(frame(PAL[2], `<div class="wr-cover round"><img src="${esc2(art)}" onerror="this.style.display='none'" /></div><div class="wr-t low"><h2>You're a top fan of ${esc2(ta.name)}</h2><p>You spent ${fmt(ta.min)} minutes together.</p></div>`));
    }
    if (R.topArtists.length >= 2) S.push(frame(PAL[2], `<div class="wr-t top"><h2>Your top artists</h2></div>${list(R.topArtists.slice(0, 5).map((a) => [typeof SpotViews !== 'undefined' ? SpotViews.artistCover(a.name) : '', a.name, `${fmt(a.min)} min`]))}`));
    if (R.peakMonth !== null && ta) S.push(frame(PAL[4], `<div class="wr-ring">${MONTHS.map((m, i) => `<span class="${i === R.peakMonth ? 'on' : ''}" style="--a:${i * 30}deg">${m.slice(0, 3).toUpperCase()}</span>`).join('')}<div class="wr-ring-c"><b>${MONTHS[R.peakMonth]}</b></div></div><div class="wr-t low"><p>Peak listening month</p><h2>${MONTHS[R.peakMonth]}</h2></div>`));
    if (R.months.length >= 2) {
      S.push(frame(PAL[7], `<div class="wr-t"><h2>You've changed. And so has your listening.</h2><p>Let's look at your music evolution.</p></div>`, { dark: true }));
      R.months.slice(-4).forEach((m, i) => S.push(frame(PAL[(i + 5) % 8], `<div class="wr-t"><p>${MONTHS[m.m]}</p><h2>was your ${esc2(m.top[0])} moment</h2><p>${m.top.length > 1 ? `You were really into artists like ${esc2(m.top.slice(0, 3).join(', '))}.` : ''}</p></div>`)));
    }
    const g = await genres(R);
    if (g.length >= 2) S.push(frame(PAL[4], `<div class="wr-t top"><h2>Your top genres</h2><p>Delicious.</p></div><div class="wr-genres">${g.slice(0, 5).map((x, i) => `<div style="--w:${Math.max(38, 100 - i * 14)}%;--c:${['#ffe600', '#2aa7e6', '#13c27a', '#ff8a3d', '#f50057'][i % 5]}"><b>${esc2(x.name)}</b></div>`).join('')}</div>`));
    if (R.peakHour !== null) {
      const hr = R.peakHour, label = new Date(2000, 0, 1, hr).toLocaleTimeString(undefined, { hour: 'numeric' });
      S.push(frame(PAL[7], `<div class="wr-clock">${R.hours.map((v, i) => `<i style="--a:${i * 15}deg;--h:${6 + (v / Math.max(...R.hours)) * 34}px" class="${i === hr ? 'on' : ''}"></i>`).join('')}<b>${label}</b></div><div class="wr-t low"><h2>You listen most around ${label}</h2><p>${hr >= 22 || hr < 4 ? 'A true night owl.' : hr < 9 ? 'Morning person, huh?' : hr < 17 ? 'Daytime tunes keep you going.' : 'Evening is your prime time.'}</p></div>`));
    }
    const P = R.personality;
    S.push(frame(PAL[P.pal], `<div class="wr-pers"><small>Your listening personality</small><h1>${esc2(P.name)}</h1><p>${esc2(P.blurb)}</p><div class="wr-traits"><span><b>${fmt(R.uniqueArtists)}</b>artists</span><span><b>${Math.round(R.variety * 100)}%</b>variety</span>${R.timed ? `<span><b>${Math.round(R.weekend * 100)}%</b>on weekends</span>` : ''}${R.explicit ? `<span><b>${Math.round(R.explicit / Math.max(1, R.plays) * 100)}%</b>explicit</span>` : ''}</div></div>`));
    S.push(frame(PAL[7], `<div class="wr-t"><h2>Thanks for coming along for the ride</h2><p>Here's your Wrapped card.</p></div>`, { dark: true, share: false }));
    S.R = R; S.genres = g;
    return S;
  }

  // ---------- the story player ----------
  let timer = null;
  async function play(period) {
    const R = compute(period);
    if (R.plays < 3) { UI.toast('Play a few songs first, then your Wrapped appears'); return; }
    const ov = html(`<div class="wr-ov"><div class="wr-load"><span class="fl-spin"></span><b>Wrapping up your music…</b></div></div>`);
    document.body.appendChild(ov);
    document.body.classList.add('wr-open');
    const name = (State.activeProfile() || {}).name || 'there';
    const S = await slides(R, name);
    let i = 0, paused = false, t0 = 0, left = 6000, raf = 0;
    const DUR = 6500;
    ov.innerHTML = `<div class="wr-bars">${S.map(() => '<i><u></u></i>').join('')}</div>
      <div class="wr-top"><span class="wr-logo">${icon('aurora', 22)}</span><button class="wr-pause">${icon('pause', 18)}</button><button class="wr-x">${icon('close', 18)}</button></div>
      <div class="wr-stage"></div><div class="wr-hit"><a class="l"></a><a class="r"></a></div>
      <button class="wr-share">${icon('external', 18)}<span>Share this story</span></button>`;
    const stage = $('.wr-stage', ov), bars = $$('.wr-bars i u', ov);
    const close = () => { cancelAnimationFrame(raf); ov.remove(); document.body.classList.remove('wr-open'); };
    $('.wr-x', ov).onclick = close;
    const show = (n) => {
      i = Math.max(0, Math.min(S.length - 1, n));
      const s = S[i];
      bars.forEach((b, k) => (b.style.width = k < i ? '100%' : '0%'));
      stage.className = 'wr-stage';
      stage.style.cssText = `--bg:${s.pal.bg};--ink:${s.pal.ink};background:${s.dark ? '#050507' : s.pal.bg}`;
      stage.innerHTML = `<div class="wr-art">${squares(s.pal, i)}</div><div class="wr-in">${s.inner}</div>`;
      if (i === S.length - 1) stage.querySelector('.wr-in').insertAdjacentHTML('beforeend', `<div class="wr-final"><button class="wr-card-btn">Share my card</button><button class="wr-replay">${icon('refresh', 16)} Replay</button></div>`);
      $('.wr-share', ov).style.display = s.share ? '' : 'none';
      const fb = $('.wr-card-btn', ov); if (fb) fb.onclick = () => shareCard(R, S.genres);
      const rp = $('.wr-replay', ov); if (rp) rp.onclick = () => show(0);
      left = DUR; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      SpotUI.haptic('light');
    };
    const tick = (now) => {
      if (!ov.isConnected) return;
      if (!paused) {
        const el = now - t0, p = Math.min(1, el / left);
        bars[i].style.width = p * 100 + '%';
        if (p >= 1) { if (i < S.length - 1) return show(i + 1); return; }
      } else t0 = now - (bars[i].style.width ? parseFloat(bars[i].style.width) / 100 * left : 0);
      raf = requestAnimationFrame(tick);
    };
    $('.wr-hit .l', ov).onclick = () => show(i - 1);
    $('.wr-hit .r', ov).onclick = () => show(i + 1);
    let hold = null;
    $('.wr-hit', ov).addEventListener('pointerdown', () => { hold = setTimeout(() => { paused = true; ov.classList.add('paused'); }, 220); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((e) => $('.wr-hit', ov).addEventListener(e, () => { clearTimeout(hold); if (paused) { paused = false; ov.classList.remove('paused'); } }));
    $('.wr-pause', ov).onclick = () => { paused = !paused; ov.classList.toggle('paused', paused); $('.wr-pause', ov).innerHTML = icon(paused ? 'play' : 'pause', 18); };
    $('.wr-share', ov).onclick = () => shareCard(R, S.genres);
    show(0);
  }

  // ---------- the share card (a picture) ----------
  async function shareCard(R, g) {
    const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const P = PAL[R.personality.pal];
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0b0b12'); gr.addColorStop(1, '#171230'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const s = 900 - i * 90; x.save(); x.translate(W - 60, 140); x.rotate((i * 7 + 20) * Math.PI / 180); const g2 = x.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2); g2.addColorStop(0, P.a); g2.addColorStop(1, P.b); x.globalAlpha = 0.9 - i * 0.07; x.fillStyle = g2; x.fillRect(-s / 2, -s / 2, s, s); x.restore(); }
    x.fillStyle = 'rgba(8,8,14,.78)'; x.fillRect(0, 520, W, H - 520);
    x.fillStyle = '#fff'; x.font = '900 120px -apple-system, Helvetica, Arial'; x.fillText('Aurora', 70, 170); x.font = '900 120px -apple-system, Helvetica, Arial'; x.fillStyle = P.b; x.fillText('Wrapped', 70, 290);
    x.fillStyle = '#fff'; x.font = '700 44px -apple-system, Helvetica, Arial'; x.fillText(R.period === 'year' ? String(new Date().getFullYear()) : PERIODS.find((p) => p[0] === R.period)[1], 70, 360);
    x.font = '900 76px -apple-system, Helvetica, Arial'; x.fillText(R.personality.name, 70, 640);
    const col = (title, rows, px) => { x.fillStyle = P.b; x.font = '700 36px -apple-system, Helvetica, Arial'; x.fillText(title, px, 760); x.fillStyle = '#fff'; x.font = '600 42px -apple-system, Helvetica, Arial'; rows.forEach((r, i) => { let s = `${i + 1}  ${r}`; while (x.measureText(s).width > 440 && s.length > 4) s = s.slice(0, -2); x.fillText(s.length < `${i + 1}  ${r}`.length ? s + '…' : s, px, 830 + i * 68); }); };
    col('Top Artists', R.topArtists.slice(0, 5).map((a) => a.name), 70);
    col('Top Songs', R.topSongs.slice(0, 5).map((s) => s.t.title), 570);
    x.fillStyle = P.b; x.font = '700 36px -apple-system, Helvetica, Arial'; x.fillText('Minutes listened', 70, 1280); x.fillText(g && g[0] ? 'Top genre' : 'Songs played', 570, 1280);
    x.fillStyle = '#fff'; x.font = '900 120px -apple-system, Helvetica, Arial'; x.fillText(fmt(R.minutes), 70, 1410); x.font = '900 84px -apple-system, Helvetica, Arial'; x.fillText(g && g[0] ? g[0].name : fmt(R.plays), 570, 1400);
    x.fillStyle = 'rgba(255,255,255,.6)'; x.font = '700 40px -apple-system, Helvetica, Arial'; x.fillText('Made with Aurora', 70, 1800);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
    const file = new File([blob], 'Aurora-Wrapped.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'My Aurora Wrapped' }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Aurora-Wrapped.png'; document.body.appendChild(a); a.click(); a.remove();
    UI.toast('Saved your Wrapped card');
  }

  // ---------- the page ----------
  const view = {
    live: false,
    render(root) {
      const sel = State.prefs().wrappedPeriod || 'year';
      const el = html(`<div class="wr-page">
        <div class="wr-hero"><div class="wr-art">${squares(PAL[0], 3)}</div><div><small>Aurora</small><h1>Wrapped</h1><p>Your music, your taste, as a story. Generate it any time.</p></div></div>
        <h2 class="sp-h2">Pick a time span</h2>
        <div class="wr-periods"></div>
        <button class="wr-go">${icon('sparkle', 20)}<span>Generate my Wrapped</span></button>
        <div class="wr-peek"></div>
      </div>`);
      root.appendChild(el);
      let cur = sel;
      const pb = $('.wr-periods', el);
      PERIODS.forEach(([k, name, sub]) => {
        const b = html(`<button class="${k === cur ? 'on' : ''}" data-k="${k}"><b>${esc2(name)}</b><small>${esc2(sub)}</small></button>`);
        b.onclick = () => { cur = k; State.setPref('wrappedPeriod', k); $$('button', pb).forEach((x) => x.classList.toggle('on', x === b)); peek(); SpotUI.haptic('select'); };
        pb.appendChild(b);
      });
      const peek = () => {
        const R = compute(cur);
        $('.wr-peek', el).innerHTML = R.plays < 3 ? '<p class="wr-note">Play a few songs and your Wrapped will be ready.</p>' : `<div class="sp-stat-cards"><div><b>${fmt(R.minutes)}</b><span>minutes</span></div><div><b>${fmt(R.plays)}</b><span>plays</span></div><div><b>${fmt(R.uniqueArtists)}</b><span>artists</span></div></div>${R.timed ? '' : '<p class="wr-note">Showing all-time play counts. Time-based slides appear once Aurora has dated plays.</p>'}`;
      };
      peek();
      $('.wr-go', el).onclick = () => { SpotUI.haptic('medium'); play(cur); };
    },
  };

  function homeCard() {
    const c = html(`<button class="wr-home"><div class="wr-art">${squares(PAL[0], 5)}</div><span><small>New</small><b>Aurora Wrapped</b><em>See what your listening says about you</em></span>${icon('chevronRight', 20)}</button>`);
    c.onclick = () => App.go('wrapped');
    return c;
  }
  function install() {
    Views.wrapped = view;
    // every play is dated, so Wrapped can say when you listened (kept per profile)
    if (!State.__wrHist) {
      State.__wrHist = true;
      const cp = State.countPlay;
      State.countPlay = (id) => {
        cp(id);
        const h = (State.prefs().spHistory || []).slice(-11999);
        h.push({ id, at: Date.now() });
        State.S.p.prefs.spHistory = h;
      };
    }
    const home = Views.home;
    if (home && !home.__wr) {
      const r = home.render;
      Views.home = Object.assign(Object.create(home), home, {
        __wr: true,
        render(root, ...a) {
          const out = r.call(this, root, ...a);
          const chips = root.querySelector('.home-chips');
          const card = homeCard();
          if (chips) chips.after(card); else root.prepend(card);
          return out;
        },
      });
    }
  }
  return { install, play, compute };
})();
