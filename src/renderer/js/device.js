// Aurora for PC: finds out what kind of computer this is (Windows version, CPU cores, memory, screen
// size, battery saver, reduced-motion setting) and fits the app to it. It sets classes on <body>
// (pc-low, pc-mid, pc-high, win-11, win-10, screen-small, screen-big, battery-saver, reduce-motion)
// and tells the Store what this PC can do.
const PcDevice = (() => {
  const info = { os: 'Windows', osName: 'Windows', build: 0, cores: 0, memGB: 0, width: 0, height: 0, dpr: 1, tier: 'high', saver: false, reduce: false, native: false };
  const sup = (a, b) => { try { return !!(window.CSS && CSS.supports(a, b)); } catch { return false; } };
  const can = () => ({ glass: sup('backdrop-filter', 'blur(2px)'), zoom: sup('zoom', '1.1'), motion: info.tier !== 'low' && !info.reduce, mix: sup('color', 'color-mix(in srgb, red 50%, blue)') });

  function read() {
    const ua = navigator.userAgent || '';
    info.cores = navigator.hardwareConcurrency || 0;
    info.memGB = navigator.deviceMemory || 0;           // Chromium reports at most 8
    info.width = window.innerWidth; info.height = window.innerHeight; info.dpr = window.devicePixelRatio || 1;
    info.reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    const m = ua.match(/Windows NT (\d+)\.(\d+)/);
    info.osName = /Windows/.test(ua) ? (m && m[1] === '10' ? 'Windows 10' : 'Windows') : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Your PC';
    const low = (info.cores && info.cores <= 2) || (info.memGB && info.memGB <= 2);
    const mid = (info.cores && info.cores <= 4) || (info.memGB && info.memGB <= 4);
    info.tier = low ? 'low' : mid ? 'mid' : 'high';
  }
  async function readAsync() {
    try {
      const uad = navigator.userAgentData;
      if (uad && uad.getHighEntropyValues) {
        const v = await uad.getHighEntropyValues(['platformVersion']);
        const major = parseInt(String(v.platformVersion || '0').split('.')[0], 10) || 0;
        if (uad.platform === 'Windows') { info.build = major; info.osName = major >= 13 ? 'Windows 11' : 'Windows 10'; }
      }
    } catch {}
    try {
      if (navigator.getBattery) {
        const b = await navigator.getBattery();
        const upd = () => { info.saver = !b.charging && b.level <= 0.2; apply(); };
        b.addEventListener('levelchange', upd); b.addEventListener('chargingchange', upd); upd();
      }
    } catch {}
  }
  function apply() {
    const b = document.body; if (!b) return;
    read();
    [...b.classList].filter((c) => /^(pc-(low|mid|high)|win-\d+|screen-|battery-saver|reduce-motion)/.test(c)).forEach((c) => b.classList.remove(c));
    b.classList.add('pc-' + info.tier);
    if (/Windows 11/.test(info.osName)) b.classList.add('win-11'); else if (/Windows 10/.test(info.osName)) b.classList.add('win-10');
    if (info.width < 1100) b.classList.add('screen-small');
    if (info.width >= 1900) b.classList.add('screen-big');
    if (info.saver) b.classList.add('battery-saver');
    if (info.reduce) b.classList.add('reduce-motion');
    try { window.dispatchEvent(new CustomEvent('aurora-device', { detail: info })); } catch {}
  }
  const describe = () => [info.osName, info.cores ? `${info.cores} cores` : '', info.memGB ? `${info.memGB}${info.memGB >= 8 ? '+' : ''} GB memory` : '', `${Math.round(info.width * info.dpr)}×${Math.round(info.height * info.dpr)}`].filter(Boolean).join(' • ');
  function install() {
    apply(); readAsync();
    window.addEventListener('resize', () => { clearTimeout(install.t); install.t = setTimeout(apply, 200); });
    try { matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', apply); } catch {}
  }
  return { install, info, can, describe, apply };
})();
