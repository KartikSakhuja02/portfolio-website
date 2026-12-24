import resume from '../lib/resume-data.js';
import { PINS, PIN_NOTES, PI_SOURCE } from './pi-pins.js';

export function el(tag, cls = '', text = '') {
  const node = document.createElement(tag); if (cls) node.className = cls; if (text) node.textContent = text; return node;
}
function button(text, action, cls = 'object-button') {
  const node = el('button', cls, text); node.type = 'button'; node.addEventListener('click', action); return node;
}
function link(text, href) { const a = el('a', 'object-link', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
const NOTE_KEY = 'kartik.studio.roughbook.v1';
let scratch = '';
try { scratch = localStorage.getItem(NOTE_KEY) || ''; } catch {}

export function notebookPanel(host, { enter }) {
  host.append(el('p', 'object-intro', 'An unfinished thought, a tiny poem, your next big idea. This page is yours.'));
  const paper = el('textarea', 'roughbook-paper');
  paper.setAttribute('aria-label', 'Write anything in the rough book'); paper.spellcheck = true;
  paper.placeholder = 'Dear rough book,\n\nI had an idea…'; paper.value = scratch;
  const status = el('span', 'notebook-status'); status.setAttribute('role', 'status');
  const count = el('span', 'notebook-count');
  const footer = el('div', 'notebook-meta'); footer.append(status, count);
  function save() {
    scratch = paper.value;
    const words = scratch.trim() ? scratch.trim().split(/\s+/).length : 0;
    count.textContent = `${words} ${words === 1 ? 'word' : 'words'}`;
    try { localStorage.setItem(NOTE_KEY, scratch); status.textContent = 'Saved on this browser · only for you'; }
    catch { status.textContent = 'Browser saving unavailable · download to keep a copy'; }
  }
  paper.addEventListener('input', save); save();
  let confirmClear = false, clearTimer = 0;
  const clear = button('Clear page', () => {
    if (!confirmClear) {
      confirmClear = true; clear.textContent = 'Click again to clear';
      clearTimer = setTimeout(() => { confirmClear = false; clear.textContent = 'Clear page'; }, 4000); return;
    }
    clearTimeout(clearTimer); confirmClear = false; clear.textContent = 'Clear page';
    paper.value = ''; save(); paper.focus();
  }, 'object-button quiet');
  const download = button('Download this page ↓', () => {
    const url = URL.createObjectURL(new Blob([paper.value], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'Kartik-Roughbook.txt';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const actions = el('div', 'object-actions'); actions.append(download, clear);
  host.append(paper, footer, actions, button('Curious what I am building? Open my projects →', () => enter({ id: 'projects' }), 'object-text-button'));
  return () => { clearTimeout(clearTimer); save(); };
}

export function piPanel(host, { enter, achievements }) {
  host.append(el('p', 'pi-quote', '“I loved working with Raspberry Pi, so it earned a permanent spot on my desk.”'));
  const layout = el('div', 'pi-layout'), pcb = el('div', 'pi-pcb');
  pcb.append(el('div', 'pcb-label', 'GPIO / 40-PIN HEADER'), el('p', 'pcb-orientation', 'PIN 1 AT TOP LEFT · physical pin numbers'));
  const pins = el('div', 'pi-pin-grid'); pins.setAttribute('role', 'group'); pins.setAttribute('aria-label', 'All 40 Raspberry Pi header pins');
  const details = el('div', 'pi-details'); details.setAttribute('aria-live', 'polite');
  const heading = el('h2'), feature = el('p', 'pi-function'), description = el('p');
  details.append(el('span', 'pi-selected-label', 'SELECT A PIN'), heading, feature, description);
  const pinButtons = [];
  function select(pin) {
    const [number, name, type, fn] = pin;
    achievements.pin(number);
    heading.textContent = `Pin ${number} · ${name}`; feature.textContent = fn; description.textContent = PIN_NOTES[type];
    details.dataset.type = type;
    pinButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pin === String(number))));
  }
  for (const pin of PINS) {
    const [number, name, type, fn] = pin;
    const b = button('', () => select(pin), 'pi-pin'); b.dataset.pin = String(number); b.dataset.type = type;
    b.setAttribute('aria-label', `Physical pin ${number}, ${name}, ${fn}`); b.setAttribute('aria-pressed', 'false');
    b.append(el('span', 'pin-name', name), el('span', 'pin-dot', String(number)));
    pins.append(b); pinButtons.push(b);
  }
  pcb.append(pins);
  const story = el('div', 'pi-story');
  story.append(el('p', 'object-intro', 'A little computer that lets code meet the physical world: sensors, buttons, LEDs and things you can actually hold.'), details);
  const legend = el('div', 'pin-legend');
  for (const [type, name] of [['power','Power'], ['ground','Ground'], ['gpio','GPIO'], ['i2c','I²C'], ['spi','SPI'], ['uart','UART'], ['pwm','PWM / PCM'], ['id','HAT ID']]) {
    const item = el('span', '', name); item.dataset.type = type; legend.append(item);
  }
  story.append(legend, el('p', 'pi-numbering', 'Numbers in the circles are physical positions. GPIO labels use BCM numbering. GPIO uses 3.3 V logic; the 5 V pins are separate power rails.'), el('p', 'pi-numbering', 'Standard 40-pin header, with common alternate functions shown. Available alternate functions depend on the model and configuration.'));
  story.append(button('See my hardware & AI experience on the laptop ↗', () => enter({ id: 'about' }), 'object-button'), link('Raspberry Pi GPIO documentation ↗', PI_SOURCE));
  layout.append(pcb, story); host.append(layout); select(PINS[2]);
}

export function coffeePanel(host, { enter, achievements }) {
  document.body.classList.add('coffee-active');
  host.append(el('p', 'object-intro', 'Save your work. Stretch your fingers. The bugs can wait thirty seconds.'));
  const pause = el('div', 'coffee-pause');
  const orb = el('div', 'breath-orb'); orb.setAttribute('aria-hidden', 'true');
  const timer = el('span', 'coffee-timer', '30'); orb.append(timer);
  const phase = el('p', 'breath-phase', 'A tiny pause between big ideas.');
  const status = el('p', 'coffee-status', '30 seconds · breathe in, breathe out'); status.setAttribute('role', 'status');
  pause.append(orb, phase, status);
  let left = 30000, startTime = 0, running = false, interval = 0;
  function update() {
    const remaining = Math.max(0, left - (running ? performance.now() - startTime : 0));
    timer.textContent = String(Math.ceil(remaining / 1000));
    if (running) phase.textContent = (30000 - remaining) % 10000 < 4000 ? 'Breathe in…' : 'Breathe out…';
    if (!remaining && running) {
      achievements.award('coffee');
      clearInterval(interval); running = false; left = 0; pause.classList.remove('breathing');
      phase.textContent = 'A little lighter. Ready when you are.'; status.textContent = 'Coffee break complete.'; start.textContent = 'Take another pause';
    }
  }
  const start = button('Start a 30-second pause', () => {
    if (running) {
      left = Math.max(0, left - (performance.now() - startTime)); running = false; clearInterval(interval);
      pause.classList.add('paused'); phase.textContent = 'Paused. Take your time.'; start.textContent = 'Resume pause';
    } else {
      if (left <= 0) left = 30000;
      startTime = performance.now(); running = true; pause.classList.add('breathing'); pause.classList.remove('paused');
      status.textContent = 'Take a breath. This moment is yours.'; start.textContent = 'Pause';
      interval = setInterval(update, 100); update();
    }
  });
  const actions = el('div', 'object-actions');
  actions.append(start, button('Soothing music on the laptop ↗', () => enter({ id: 'music' }), 'object-button quiet'));
  host.append(pause, actions);
  return () => { clearInterval(interval); document.body.classList.remove('coffee-active'); };
}

export function trophyPanel(host, {enter}) {
  const award = resume.achievements.find(item=>item.title.includes('INNOVATEX'));
  const cup = el('img');
  cup.src = '/studio/innovatex.svg'; cup.alt = '';
  const card = el('div','trophy-story');
  const copy = el('div');
  copy.append(el('h2','','One entry, 100+ teams'),
    el('p','object-intro','I entered on my own. I analysed the use case, built a Tableau dashboard and presented my solution. I brought home first place.'),
    el('p','trophy-host',award.org));
  card.append(cup,copy);
  host.append(card, button('See my résumé',()=>enter({id:'resume'})));
}

export function booksPanel(host, { enter }) {
  host.append(el('p', 'object-intro', 'A few chapters from my journey so far.'));
  const shelf = el('div', 'learning-shelf');
  for (const entry of [...resume.education, ...resume.certifications]) {
    const card = el('article', 'learning-card');
    card.append(el('span', 'learning-date', entry.dates), el('h2', '', entry.title), el('p', '', entry.org));
    if (entry.note && !entry.note.startsWith('Credential ID')) card.append(el('p', 'learning-note', entry.note));
    shelf.append(card);
  }
  host.append(shelf, button('Read my full résumé on the laptop ↗', () => enter({ id: 'resume' })));
}
