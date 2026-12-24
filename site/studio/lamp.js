const MODES = [
  { name: 'White', rgb: '225, 239, 255' },
  { name: 'Warm white', rgb: '255, 220, 170' },
  { name: 'Extra warm white', rgb: '255, 173, 91' },
  { name: 'Off', rgb: '255, 173, 91' },
];
const KEY = 'kartik.studio.lamp.v1';
const MIN = .12, MAX = 1, HOLD_MS = 450;

export function installLamp({ discover, onChange }) {
  const root = document.documentElement, body = document.body;
  const readout = document.getElementById('lamp-readout');
  const photo = document.querySelector('.room-photo');
  const decorations = [...document.querySelectorAll('#portrait-frame, #wall-clock, #trophy')];
  const lightSources = ['lamp-pool', 'lamp-emitter', 'screen'].map(id => document.getElementById(id));
  const colour = document.getElementById('lamp-colour');
  const level = document.getElementById('lamp-level');
  const switches = [];
  let mode = 0, brightness = .75, direction = 1;
  let press = null, holdTimer = 0, raf = 0, hideTimer = 0, ignoreClickUntil = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Number.isInteger(saved?.mode) && saved.mode >= 0 && saved.mode < 4) mode = saved.mode;
    if (Number.isFinite(saved?.brightness)) brightness = Math.max(MIN, Math.min(MAX, saved.brightness));
  } catch { /* keep a working lamp when browser storage is unavailable */ }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ mode, brightness })); } catch {} }
  function show() {
    clearTimeout(hideTimer); readout.hidden = false;
    if (!press?.held) hideTimer = setTimeout(() => { readout.hidden = true; }, 3000);
  }
  function paint() {
    const on = mode !== 3, pct = Math.round(brightness * 100);
    body.dataset.lampMode = String(mode);
    body.classList.toggle('dimmed', !on);
    root.style.setProperty('--lamp-rgb', MODES[mode].rgb);
    // Keep continuous brightness changes local to the elements that use them.
    for (const source of lightSources) source.style.setProperty('--lamp-level', on ? brightness : 0);
    photo.style.setProperty('--photo-light', on ? .66 + brightness * .38 : .58);
    for (const item of decorations) item.style.setProperty('--photo-light', on ? .66 + brightness * .38 : .58);
    readout.style.setProperty('--lamp-meter', `${on ? pct : 0}%`);
    if (press?.held && level.textContent === `${pct}%` && colour.textContent === MODES[mode].name) return;
    colour.textContent = MODES[mode].name;
    level.textContent = on ? `${pct}%` : 'OFF';
    for (const button of switches) {
      button.dataset.lampMode = String(mode);
      button.dataset.brightness = String(pct);
      button.setAttribute('aria-label', `Ring lamp: ${MODES[mode].name}${on ? ', ' + pct + '%' : ''}. Tap for colour, hold for brightness.`);
      button.setAttribute('data-hint', `Lamp · ${MODES[mode].name}${on ? ' · ' + pct + '%' : ''} · tap or hold`);
    }
    onChange?.();
  }
  function cycle() { mode = (mode + 1) % MODES.length; discover('lamp'); paint(); save(); show(); }
  function advance(ms) {
    let remaining = Math.max(0, ms) * (MAX - MIN) / 4300;
    while (remaining > 0) {
      const edge = direction > 0 ? MAX : MIN;
      const distance = Math.abs(edge - brightness);
      if (remaining < distance) { brightness += direction * remaining; break; }
      brightness = edge; remaining -= distance; direction *= -1;
    }
  }
  function tick(now) {
    if (!press?.held) return;
    advance(now - press.last); press.last = now;
    paint(); raf = requestAnimationFrame(tick);
  }
  function start(button, input) {
    cancel(false);
    press = { button, input, held: false, started: performance.now(), last: 0 };
    holdTimer = setTimeout(() => {
      if (!press) return;
      press.held = true; press.last = performance.now();
      if (mode === 3) mode = 0;
      discover('lamp'); body.classList.add('holding-lamp');
      clearTimeout(hideTimer); readout.hidden = false;
      advance(press.last - press.started - HOLD_MS);
      paint(); raf = requestAnimationFrame(tick);
    }, HOLD_MS);
  }
  function cancel(reverse = true) {
    clearTimeout(holdTimer); cancelAnimationFrame(raf);
    const held = !!press?.held;
    press = null; body.classList.remove('holding-lamp');
    if (held) {
      if (reverse) direction *= -1;
      save(); paint(); show(); ignoreClickUntil = performance.now() + 400;
    }
    return held;
  }
  function bind(button) {
    switches.push(button); paint();
    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault(); button.focus({ preventScroll: true });
      button.setPointerCapture(event.pointerId); start(button, 'pointer');
    });
    button.addEventListener('pointerup', () => {
      if (press?.button !== button) return;
      const held = cancel();
      ignoreClickUntil = performance.now() + 400;
      if (!held) cycle();
    });
    button.addEventListener('pointercancel', () => cancel());
    button.addEventListener('lostpointercapture', () => { if (press?.button === button) cancel(); });
    button.addEventListener('contextmenu', event => event.preventDefault());
    button.addEventListener('click', () => { if (performance.now() >= ignoreClickUntil) cycle(); });
    button.addEventListener('keydown', event => {
      if ([' ', 'Enter'].includes(event.key)) {
        event.preventDefault(); if (!event.repeat) start(button, 'keyboard');
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        if (mode === 3) mode = 0;
        brightness = event.key === 'Home' ? MIN : event.key === 'End' ? MAX
          : Math.max(MIN, Math.min(MAX, brightness + (['ArrowUp', 'ArrowRight'].includes(event.key) ? .05 : -.05)));
        discover('lamp'); paint(); save(); show();
      }
    });
    button.addEventListener('keyup', event => {
      if (![' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (press?.button !== button) return;
      const held = cancel();
      if (!held) cycle();
    });
    button.addEventListener('blur', () => { if (press?.button === button) cancel(); });
  }
  bind(document.getElementById('lamp'));
  bind(document.getElementById('lamp-head'));
  addEventListener('blur', () => cancel());
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });
  return { bind, cycle, cancel, hide() { cancel(); clearTimeout(hideTimer); readout.hidden = true; } };
}
