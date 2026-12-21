// Accessible, low-cost desktop for browsers using software WebGL.
// The room entrance and its objects still run normally; this replaces only the heavy 3D desktop.
import { resume } from './lib/resume-data.js';
import * as Sound from './lib/sound.js';

const css = document.createElement('link');
css.rel = 'stylesheet'; css.href = '/lite-desktop.css'; document.head.append(css);
document.documentElement.className = 'kz-lite-desktop';
document.title = 'Kartik XP · Portfolio';
document.body.innerHTML = `
  <main class="lite-scene" aria-label="Kartik XP lightweight desktop">
    <div class="lite-cloud cloud-one"></div><div class="lite-cloud cloud-two"></div>
    <p class="lite-mode">Lightweight desktop <span>· Graphics acceleration is off</span></p>
    <nav class="lite-icons" aria-label="Desktop icons">
      <button data-open="resume"><span aria-hidden="true">📄</span>My Résumé</button>
      <button data-open="projects"><span aria-hidden="true">📁</span>My Projects</button>
      <button data-open="about"><span aria-hidden="true">🖥️</span>About Me</button>
      <button data-open="contact"><span aria-hidden="true">✉️</span>Contact Me</button>
      <button data-open="music"><span aria-hidden="true">♫</span>Soothing Music</button>
      <button data-open="games"><span aria-hidden="true">🎮</span>Games</button>
    </nav>
    <section class="lite-window" id="lite-window" aria-labelledby="lite-title">
      <header class="lite-titlebar"><span id="lite-title">Welcome to Kartik XP</span><button id="lite-close" aria-label="Close window">×</button></header>
      <div class="lite-content" id="lite-content"></div>
    </section>
    <div class="lite-taskbar"><button id="lite-start">☀ start</button><span id="lite-task-title">Welcome to Kartik XP</span><span class="lite-clock" id="lite-clock"></span></div>
    <audio id="lite-audio" preload="none"></audio>
  </main>`;

const $ = selector => document.querySelector(selector);
const panel = $('#lite-window'), content = $('#lite-content'), title = $('#lite-title');
const audio = $('#lite-audio');
let current = 'welcome', site = null, tracks = [], trackIndex = -1;
let musicReady = false;
const sitePromise = fetch('/api/site').then(r => r.ok ? r.json() : Promise.reject()).catch(() => fetch('/data/site.json').then(r => r.json())).then(data => { site = data; return data; }).catch(() => ({ settings: {}, projects: [] }));

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function link(text, href, download = false) {
  const a = el('a', 'lite-action', text);
  a.href = href;
  if (download) a.download = 'Kartik_Sakhuja_Resume.pdf';
  else if (!href.startsWith('mailto:')) { a.target = '_blank'; a.rel = 'noopener'; }
  return a;
}
function action(text, onClick) {
  const button = el('button', 'lite-action', text);
  button.addEventListener('click', onClick);
  return button;
}
function row(...nodes) {
  const box = el('div', 'lite-actions');
  nodes.forEach(node => box.append(node));
  return box;
}
function clear() { content.replaceChildren(); panel.hidden = false; }
function setTitle(value) { title.textContent = value; $('#lite-task-title').textContent = value; }
function notifyMusic() {
  if (parent === window) return;
  const t = tracks[trackIndex];
  parent.postMessage({ kz: 'music-state', available: musicReady, playing: !audio.paused && !audio.ended, buffering: false, muted: Sound.isMuted(), preview: true, title: t?.title || 'Soothing Music', artist: t?.artists || '' }, location.origin);
}
function syncVolume() {
  audio.volume = Sound.isMuted() ? 0 : Sound.getVolume();
  const slider = $('#lite-volume');
  if (slider) slider.value = String(Math.round(Sound.getVolume() * 100));
  notifyMusic();
}
Sound.onChange(syncVolume); syncVolume();
for (const event of ['play','pause','ended','waiting','playing']) audio.addEventListener(event, notifyMusic);

async function loadMusic() {
  if (musicReady) return;
  try {
    const data = await fetch('/api/spotify?previews=1').then(r => r.ok ? r.json() : Promise.reject());
    tracks = (data.tracks || []).filter(t => typeof t.preview === 'string' && t.preview.startsWith('https://'));
  } catch { tracks = []; }
  musicReady = true; notifyMusic();
}
function playTrack(index) {
  if (!tracks[index]) return;
  trackIndex = index;
  audio.src = tracks[index].preview;
  audio.play().catch(() => {});
  const now = $('#lite-now');
  if (now) now.textContent = `${tracks[index].title} · ${tracks[index].artists}`;
  notifyMusic();
}
audio.addEventListener('ended', () => { if (tracks.length) playTrack((trackIndex + 1) % tracks.length); });

const views = {
  welcome() {
    setTitle('Welcome to Kartik XP');
    content.append(el('h1', '', 'Hi, I’m Kartik.'), el('p', '', 'I build AI, full stack and cloud projects. Explore my work or open my original résumé.'), row(action('Open résumé', () => open('resume')), action('Show my projects', () => open('projects'))));
  },
  about() {
    setTitle('About Me');
    content.append(el('h1', '', resume.name), el('p', 'lite-subtitle', resume.tagline), el('p', '', resume.summary));
    const grid = el('div', 'lite-stats');
    for (const stat of resume.stats) { const box = el('div'); box.append(el('strong', '', stat.n), el('small', '', stat.l)); grid.append(box); }
    content.append(grid, el('h2', '', 'Experience'));
    for (const job of resume.experience) content.append(el('p', 'lite-job', `${job.title} · ${job.org} (${job.dates})`));
    content.append(row(action('Projects', () => open('projects')), action('Résumé', () => open('resume'))));
  },
  resume() {
    setTitle('My Résumé');
    content.append(row(link('Open original PDF ↗', '/data/Kartik_Sakhuja_Resume.pdf'), link('Download PDF ↓', '/data/Kartik_Sakhuja_Resume.pdf', true)));
    const frame = el('iframe', 'lite-pdf'); frame.title = 'Kartik Sakhuja résumé PDF'; frame.src = '/data/Kartik_Sakhuja_Resume.pdf'; content.append(frame);
  },
  async projects() {
    setTitle('My Projects');
    content.append(el('h1', '', 'Selected projects'), el('p', '', 'Explore the work behind the desktop.'));
    const list = el('div', 'lite-projects'); content.append(list);
    const data = await sitePromise;
    if (current !== 'projects') return;
    for (const project of (data.projects || []).filter(p => p.visible !== false)) {
      const card = el('article');
      card.append(el('span', 'lite-category', project.category || 'Project'), el('h2', '', project.title), el('p', '', project.description));
      const url = new URL(project.url || '#', location.href);
      if (['http:','https:'].includes(url.protocol)) card.append(link('View project ↗', url.href));
      list.append(card);
    }
  },
  async contact() {
    setTitle('Contact Me');
    const data = await sitePromise;
    if (current !== 'contact') return;
    const settings = data.settings || {};
    content.append(el('h1', '', 'Let’s connect'), el('p', '', 'I’m interested in AI, computer vision, full stack and cloud opportunities.'), row(link('Send email ↗', `mailto:${settings.contactEmail || 'kartik.sakhuja2004@gmail.com'}`), link('LinkedIn ↗', settings.linkedin || 'https://www.linkedin.com/in/kartik-sakhuja/'), link('GitHub ↗', settings.github || 'https://github.com/KartikSakhuja02')));
  },
  async music() {
    setTitle('Soothing Music');
    content.append(el('h1', '', 'Soothing Music'), el('p', '', 'Spotify playlist previews. Music keeps playing when you close this window or return to the room.'));
    const now = el('p', 'lite-now', 'Choose a song'); now.id = 'lite-now'; content.append(now);
    const controls = row(action('◀', () => { if (tracks.length) playTrack((trackIndex + tracks.length - 1) % tracks.length); }), action('Play / pause', () => { if (!audio.src) playTrack(0); else if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }), action('▶', () => { if (tracks.length) playTrack((trackIndex + 1) % tracks.length); }), action(Sound.isMuted() ? 'Unmute' : 'Mute', () => { Sound.setMuted(!Sound.isMuted()); open('music'); }));
    const volume = el('input'); volume.id = 'lite-volume'; volume.type = 'range'; volume.min = '0'; volume.max = '100'; volume.value = String(Math.round(Sound.getVolume() * 100)); volume.setAttribute('aria-label', 'Song volume'); volume.addEventListener('input', () => Sound.setVolume(Number(volume.value) / 100));
    controls.append(volume); content.append(controls);
    const list = el('div', 'lite-tracks'); content.append(list);
    await loadMusic();
    if (current !== 'music') return;
    if (!tracks.length) list.append(el('p', '', 'Previews are unavailable right now. Open the playlist in Spotify instead.'));
    else tracks.forEach((track, index) => list.append(action(`${index + 1}. ${track.title} · ${track.artists}`, () => playTrack(index))));
    content.append(link('Open full playlist in Spotify ↗', 'https://open.spotify.com/playlist/2mzlU8dfi5qqdWahPvbQyE'));
    syncVolume();
  },
  games() {
    setTitle('Games');
    content.append(el('h1', '', 'The games live in the 3D desktop'), el('p', '', 'Turn on Chrome’s graphics acceleration for the full experience, then relaunch Chrome. You can also try the full desktop now.'), row(link('Try full 3D ↗', '/?desktop=1&force3d=1')));
  },
};
function open(id) {
  if (!views[id]) id = 'welcome';
  current = id; clear(); panel.dataset.view = id;
  views[id]();
}
document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => open(button.dataset.open)));
$('#lite-close').addEventListener('click', () => { panel.hidden = true; current = ''; $('#lite-task-title').textContent = 'Desktop'; });
$('#lite-start').addEventListener('click', () => open('welcome'));
$('#lite-task-title').addEventListener('click', () => open(current || 'welcome'));
function clock() { $('#lite-clock').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
clock(); setInterval(clock, 30000);
addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== parent || !event.data) return;
  if (event.data.kz === 'open') open(event.data.id === 'browser' ? 'projects' : event.data.id);
  if (event.data.kz === 'music-control') {
    if (event.data.command === 'mute') Sound.setMuted(!Sound.isMuted());
    if (event.data.command === 'toggle') { if (!audio.src) { open('music'); loadMusic().then(() => playTrack(0)); } else if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
  }
});
addEventListener('kz-poweroff', () => { audio.pause(); audio.removeAttribute('src'); notifyMusic(); });
open('welcome');
window.__kzReady = true;
if (parent !== window) parent.postMessage({ kz: 'ready' }, location.origin);
