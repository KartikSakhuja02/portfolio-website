// Scalable artwork for the modern desktop. XP keeps its voxel sprites.
let serial = 0;
export function modernIcon(key, size = 32) {
  const id = 'mi' + serial++;
  const art = {
    projects: '<path fill="#d79520" d="M3 9a3 3 0 0 1 3-3h7l4 4h9a3 3 0 0 1 3 3v12H3z"/><path fill="url(#G)" d="M2 13h28l-3 14H4z"/><path fill="#ffe7a3" d="M3 13h27v3H3z"/>',
    resume: '<path fill="#fff" stroke="#b5c9df" d="M7 2h13l7 7v21H7z"/><path fill="#90bce8" d="M20 2v8h7"/><rect fill="#287ac8" x="3" y="9" width="17" height="17" rx="2"/><path stroke="white" stroke-width="2" d="m6 14 2 8 3-6 3 6 2-8"/><path stroke="#83acd4" d="M22 15h3m-3 4h3m-3 4h3"/>',
    about: '<circle fill="#97c6f6" cx="16" cy="16" r="15"/><circle fill="#2876ca" cx="16" cy="11" r="6"/><path fill="#2876ca" d="M5 28c0-13 22-13 22 0z"/>',
    contact: '<rect x="2" y="7" width="28" height="22" rx="3" fill="#1067b8"/><path fill="#52bcf2" d="m2 9 14 11L30 9v17H2z"/><path fill="#9bdefc" d="m2 8 14 12L30 8z"/><rect x="1" y="12" width="13" height="15" rx="2" fill="#0875ce"/><text x="7.5" y="23" text-anchor="middle" font-size="11" font-family="Segoe UI,sans-serif" fill="white">✉</text>',
    github: '<circle cx="16" cy="16" r="15" fill="#24292f"/><path fill="white" d="M16 6a10 10 0 0 0-3 19.5v-2c-3 .6-3.6-1.4-3.6-1.4-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 1.6 2.3 1.1 3 .9.1-.7.4-1.2.7-1.5-2.4-.3-4.9-1.2-4.9-5.4 0-1.2.4-2.1 1.1-2.9-.1-.3-.5-1.4.1-2.9 0 0 .9-.3 3.1 1.1a10 10 0 0 1 5.6 0c2.1-1.4 3-1.1 3-1.1.7 1.5.3 2.6.2 2.9.7.8 1.1 1.7 1.1 2.9 0 4.2-2.5 5.1-4.9 5.4.4.3.7 1 .7 2v3.2A10 10 0 0 0 16 6z"/>',
    leetcode: '<path d="m20 3-7 7m9 2-8-5L4 17c-2 2-2 4 0 6l7 6c2 2 5 2 7 0l5-4" fill="none" stroke="#e99b27" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 19h16" stroke="#586577" stroke-width="4" stroke-linecap="round"/>',
    music: '<rect x="2" y="2" width="28" height="28" rx="7" fill="#a14ed0"/><path d="M13 23V10l12-3v13" fill="none" stroke="white" stroke-width="2.5"/><ellipse cx="9" cy="23" rx="4" ry="3" fill="white"/><ellipse cx="21" cy="20" rx="4" ry="3" fill="white"/>',
    games: '<path fill="#8262d9" d="M10 8h12c6 0 9 17 6 20-3 2-7-6-9-6h-6c-3 0-7 8-10 5C0 23 4 8 10 8z"/><path stroke="white" stroke-width="2" d="M7 16h8m-4-4v8"/><circle cx="23" cy="14" r="2" fill="#bdf5ff"/><circle cx="26" cy="18" r="2" fill="#e2c7ff"/>',
    recycle: '<path fill="#e4edf7" stroke="#93b1cb" d="m7 7 2 23h14l2-23z"/><path fill="#b4cee3" d="M5 5h22v3H5zM12 2h8v3h-8z"/><path stroke="#4ba5bd" fill="none" stroke-width="2" d="m12 13 3-3 3 3m-3-3v7m5 0 3 3-3 3m3-3h-7m-2 5-4-1 1-4m-1 4 5-4"/>',
    update: '<circle cx="16" cy="16" r="15" fill="#3488df"/><path d="M23 11a9 9 0 0 0-15 3m0-6v6h6m-5 7a9 9 0 0 0 15-3m0 6v-6h-6" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    cmd: '<rect x="1" y="4" width="30" height="24" rx="3" fill="#2b384b" stroke="#aab9cf"/><path fill="#111825" d="M3 10h26v15H3z"/><path stroke="#f2f6ff" stroke-width="2" d="m7 13 5 4-5 4m8 0h8"/><path stroke="#b6cff4" stroke-width="1.5" d="M5 7h9m10 0h3"/>',
    notepad: '<path fill="#f6fafc" stroke="#a2bccf" d="M7 3h19v27H7z"/><path fill="#46b8de" d="M4 3h6v27H4z"/><path stroke="#73b7d8" d="M13 9h9m-9 5h9m-9 5h9m-9 5h7"/>',
    paint: '<path fill="#e8b68b" d="M16 2C-1 2-2 29 13 30c8 1 0-8 5-9 6-2 15 1 13-8C30 6 23 2 16 2"/><circle cx="10" cy="10" r="3" fill="#389ae0"/><circle cx="19" cy="7" r="3" fill="#7fc957"/><circle cx="25" cy="13" r="3" fill="#f4d54b"/><circle cx="7" cy="20" r="3" fill="#dc6977"/>',
    search: '<circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="m19 19 9 9" stroke="currentColor" stroke-width="2"/>',
    power: '<path d="M16 2v14m-8-10a12 12 0 1 0 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    settings: '<path fill="#8599ac" d="m13 1 6 0 1 5 4 2 5-1 3 6-4 3v4l3 4-4 5-5-2-4 2-1 4h-6l-1-5-4-2-5 1-3-6 4-3v-4l-3-4 4-5 5 2 4-2z"/><circle cx="16" cy="17" r="6" fill="#dbe6f1"/>',
    windows: '<path fill="currentColor" d="M2 2h12v12H2zm16 0h12v12H18zM2 18h12v12H2zm16 0h12v12H18z"/>',
    network: '<path d="M2 11q14-13 28 0M7 17q9-9 18 0m-13 6q4-4 8 0" stroke="currentColor" fill="none" stroke-width="2"/><circle cx="16" cy="28" r="2" fill="currentColor"/>',
    volume: '<path d="M2 12h6l8-7v22l-8-7H2z" fill="currentColor"/><path d="M21 10q6 6 0 12m5-17q11 11 0 22" stroke="currentColor" stroke-width="2" fill="none"/>',
  };
  const span = document.createElement('span');
  span.className = 'modern-glyph'; span.setAttribute('aria-hidden','true');
  span.style.width = span.style.height = size + 'px';
  span.innerHTML = '<svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="#ffe18a"/><stop offset="1" stop-color="#f6b53f"/></linearGradient></defs>'+(art[key==='wallpaper'?'paint':key] || art.games).replaceAll('#G','#'+id)+'</svg>';
  return span;
}
