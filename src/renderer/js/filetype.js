// File type filter (M4A, MP4, MP3...): one saved choice used by the Library and every playlist's Sort menu.
const FileType = (() => {
  const ext = (t) => (String(t.path || '').match(/\.([a-z0-9]{2,4})$/i) || [, t.kind === 'video' ? 'mp4' : 'm4a'])[1].toLowerCase();
  const pref = () => State.prefs().fileType || 'all';
  const ok = (t) => pref() === 'all' || ext(t) === pref();
  const suffix = () => (pref() === 'all' ? '' : ` · ${pref().toUpperCase()}`);
  const ORDER = ['m4a', 'mp4', 'mp3'];
  // menu rows to add to a Sort menu
  function menu(after) {
    const cnt = {};
    State.allTracks().forEach((t) => { const e = ext(t); cnt[e] = (cnt[e] || 0) + 1; });
    ORDER.forEach((e) => { cnt[e] = cnt[e] || 0; });
    const cur = pref();
    const set = (k) => { State.setPref('fileType', k); after(); };
    const kinds = Object.keys(cnt).sort((a, b) => ((ORDER.indexOf(a) + 1) || 9) - ((ORDER.indexOf(b) + 1) || 9) || a.localeCompare(b));
    return [
      { divider: true }, { header: 'Show file type' },
      { label: `All formats`, checked: cur === 'all', action: () => set('all') },
      ...kinds.map((e) => ({ label: `${e.toUpperCase()} only (${cnt[e]})`, checked: cur === e, action: () => set(e) })),
    ];
  }
  return { ext, pref, ok, menu, suffix };
})();
