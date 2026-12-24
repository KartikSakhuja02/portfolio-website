// A photo-based workspace. The image, hotspots and live desktop share the same coordinates.
import { installObjects } from './objects.js';
import * as PowerSound from '../lib/sound.js';
import {installVisits} from './visits.js';
import {createPortrait} from '../lib/portrait.js';
const W = 1672, H = 941;
const GLASS = { x: 548, y: 244, w: 570, h: 309 };
const camera = document.getElementById('camera');
const portraitFrame = document.getElementById('portrait-frame');
const wallPortrait=createPortrait({size:360});
document.querySelector('#portrait-frame .portrait-mat').append(wallPortrait.element);
portraitFrame.addEventListener('focus',()=>wallPortrait.reveal());
const screen = document.getElementById('screen');
const launch = document.getElementById('enter-screen');
const controls = document.getElementById('desktop-controls');
const loading = document.getElementById('loading');
const dialog = document.getElementById('resume-dialog');
const mobile = () => innerWidth < 680;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let inside = false, frame = null, ready = false, pending = null;
let powered = true;
let startupSoundPending = false;
let firstEntry = true;
let fallbackTimer = 0, toastTimer = 0;
let objects = null;
let objectFocus = null, flight = 0;
let depth = null, depthPromise = null;
let cameraFlight = null;
let recruiterTarget = null, visits = null;
const softwareRenderer = document.documentElement.classList.contains('software-renderer');
let motionLayer = null;
if (softwareRenderer) {
  // Isolate the two blend modes from the moving desktop. Chrome can rasterize
  // the photograph and lighting together, then reuse them through the zoom.
  const lighting = document.createElement('div');
  lighting.className = 'room-lighting';
  lighting.append(camera.querySelector('.room-photo'), document.getElementById('lamp-pool'), document.getElementById('window-night'));
  camera.prepend(lighting);
  motionLayer = document.createElement('div');
  motionLayer.id = 'room-motion-layer';
  for (const id of ['coffee-steam', 'board-led', 'constellation']) motionLayer.append(document.getElementById(id));
  document.getElementById('room').append(motionLayer);
  const steam = document.getElementById('coffee-steam');
  const sprite = document.createElement('img');
  sprite.src = '/studio/coffee-steam.webp';
  sprite.alt = '';
  sprite.className = 'steam-animation';
  steam.replaceChildren(sprite);
}
function loadDepth() {
  return depthPromise ||= import('./desk-3d.js').then(async module => (depth = await module.createDesk3D())).catch(error => { depthPromise = null; throw error; });
}

function setPortraitView(active) {
  portraitFrame.setAttribute('aria-expanded', String(active));
  portraitFrame.setAttribute('aria-label', active ? 'Brush over the portrait to reveal colour' : "Zoom in on Kartik's portrait");
  // Leave only the portrait and Back control interactive during the close-up.
  for (const el of document.querySelectorAll('.object-hotspot, #screen, #laptop-power, #room-header, #room-footer, #room-discovery')) {
    el.inert = active;
  }
  if (active) document.getElementById('object-back').focus({ preventScroll: true });
}

async function focusObject(id) {
  const target = document.querySelector(`[data-object="${id}"]`);
  if (!target || inside) return false;
  const ticket = ++flight;
  // On a software renderer, move the actual room photograph along the same
  // upward camera arc. It keeps the room moving smoothly without WebGL stalls.
  if (softwareRenderer && ['board','books','notebook','coffee'].includes(id)) {
    const from = pose();
    objectFocus = { x: target.offsetLeft + target.offsetWidth / 2, y: target.offsetTop + target.offsetHeight / 2, w: target.offsetWidth, h: target.offsetHeight };
    const to = pose();
    const matrix = p => `matrix(${p.scale}, 0, 0, ${p.scale}, ${p.x}, ${p.y})`;
    const middle = { scale: from.scale * .45 + to.scale * .55, x: from.x * .45 + to.x * .55, y: from.y * .45 + to.y * .55 - innerHeight * .10 };
    document.body.classList.add('object-focused', 'camera-travelling');
    camera.style.transition = 'none';
    motionLayer.style.transition = 'none';
    camera.style.transform = matrix(to);
    motionLayer.style.transform = matrix(to);
    if (!reduced) {
      const frames = [
        { transform: matrix(from), offset: 0 },
        { transform: `perspective(1400px) rotateX(2deg) rotateY(${id === 'books' ? -2 : 2}deg) ${matrix(middle)}`, offset: .58 },
        { transform: matrix(to), offset: 1 }
      ];
      const options = { duration: 950, easing: 'cubic-bezier(.22,.55,.22,1)' };
      cameraFlight = [camera.animate(frames, options), motionLayer.animate(frames, options)];
      try { await Promise.all(cameraFlight.map(animation => animation.finished)); } catch { return false; }
      cameraFlight = null;
    }
    if (ticket !== flight) return false;
    camera.style.transition = '';
    motionLayer.style.transition = '';
    layout();
    document.body.classList.remove('camera-travelling');
    return true;
  }
  if (['board','books','notebook','coffee'].includes(id)) {
    document.body.classList.add('object-focused','camera-travelling');
    try {
      const scene = await loadDepth();
      if (ticket !== flight) return false;
      const arrived = await scene.approach(id);
      if (!arrived || ticket !== flight) return false;
    } catch {
      if (ticket !== flight) return false;
      depth?.stop(); toast('3D view is unavailable on this browser. Opening the object guide.');
    }
    document.body.classList.remove('camera-travelling');
    return true;
  }
  objectFocus = { id, x: target.offsetLeft + target.offsetWidth / 2, y: target.offsetTop + target.offsetHeight / 2, w: target.offsetWidth, h: target.offsetHeight };
  document.body.classList.add('object-focused', 'camera-travelling');
  if (id === 'portrait') setPortraitView(true);
  layout();
  if (!reduced) await new Promise(resolve => setTimeout(resolve, 850));
  if (ticket !== flight) return false;
  document.body.classList.remove('camera-travelling');
  return true;
}
function resetObjectFocus() {
  if (objectFocus?.id === 'portrait') setPortraitView(false);
  ++flight; cameraFlight?.forEach(animation => animation.cancel()); cameraFlight = null; camera.style.transition = ''; if (motionLayer) motionLayer.style.transition = ''; objectFocus = null;
  depth?.stop();
  document.body.classList.remove('object-focused', 'camera-travelling');
  layout();
}

function pose() {
  const vw = innerWidth, vh = innerHeight;
  if (inside) {
    const scale = Math.min(vw * (mobile() ? .97 : .88) / GLASS.w, vh * .80 / GLASS.h);
    return { scale, x: vw / 2 - (GLASS.x + GLASS.w / 2) * scale, y: vh / 2 - (GLASS.y + GLASS.h / 2) * scale };
  }
  if (objectFocus) {
    const base = Math.max(vw / W, vh / H);
    const scale = objectFocus.id === 'portrait'
      ? Math.min(3.4, vw * .78 / objectFocus.w, vh * .66 / objectFocus.h)
      : Math.min(base * 2.2, Math.max(base * 1.35, Math.min(vw * .7 / objectFocus.w, vh * .65 / objectFocus.h)));
    return { scale, x: vw / 2 - objectFocus.x * scale, y: vh / 2 - objectFocus.y * scale };
  }
  const scale = mobile()
    ? Math.max(vw / W, Math.min(vh / H, vw / (GLASS.w * 1.45)))
    : Math.max(vw / W, vh / H);
  return { scale, x: (vw - W * scale) / 2, y: (vh - H * scale) / 2 };
}
function layout(pointer = null) {
  const p = pose();
  const dx = pointer && !softwareRenderer && !inside && !objectFocus && !reduced && !mobile() ? (pointer.x / innerWidth - .5) * -7 : 0;
  const dy = pointer && !softwareRenderer && !inside && !objectFocus && !reduced && !mobile() ? (pointer.y / innerHeight - .5) * -5 : 0;
  camera.style.transform = `matrix(${p.scale}, 0, 0, ${p.scale}, ${p.x + dx}, ${p.y + dy})`;
  if (motionLayer) motionLayer.style.transform = camera.style.transform;
}
layout();
addEventListener('resize', () => { layout(); objects?.updateVisibility(); });
camera.addEventListener('transitionend', event => { if (event.propertyName === 'transform') objects?.updateVisibility(); });
if (!softwareRenderer && !reduced) {
  addEventListener('pointermove', event => {
    if (event.target === wallPortrait.element) return;
    if (!inside && !objectFocus && !mobile()) layout({ x: event.clientX, y: event.clientY });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { if (!inside) layout(); });
}

function sendTarget() {
  if (!powered || !pending || !frame || !ready) return;
  frame.contentWindow.postMessage({ kz: 'open', id: pending.id, args: pending.args || null }, location.origin);
  pending = null;
}
function tellDesktopRendering() {
  if (frame && powered) frame.contentWindow.postMessage({ kz: 'render-active', active: inside }, location.origin);
}
function markReady() {
  if (!powered || ready) return;
  ready = true;
  clearTimeout(fallbackTimer);
  document.body.classList.add('desktop-ready');
  document.body.classList.remove('laptop-booting');
  tellDesktopRendering();
  if(startupSoundPending){startupSoundPending=false;PowerSound.syncSettings();PowerSound.play('startup');}
  loading.hidden = true;
  try {
    frame.contentDocument.addEventListener('keydown', event => {
      if (event.key === 'Escape' && inside) leave();
    });
  } catch { /* same-origin desktop only */ }
  sendTarget();
}
function ensureDesktop(preload = false) {
  if (!powered) return;
  if (frame) {
    if (!preload && frame.hasAttribute('data-standby')) {
      frame.removeAttribute('data-standby');
      frame.contentWindow.dispatchEvent(new Event('kz-start'));
      waitForDesktop();
    }
    return;
  }
  frame = document.createElement('iframe');
  if (softwareRenderer) frame.dataset.renderer = 'software';
  if (preload) frame.dataset.standby = '';
  frame.src = '/?desktop=1&room=1';
  frame.title = "Kartik's interactive portfolio desktop";
  frame.allow = 'autoplay; encrypted-media; fullscreen; clipboard-write';
  frame.inert = !inside;
  frame.tabIndex = -1;
  screen.prepend(frame);
  if (!preload) waitForDesktop();
}
function waitForDesktop() {
  // Same-origin ready messages are the primary handshake; slow machines keep their preview until usable.
  fallbackTimer = setTimeout(() => {
    try { if (frame.contentWindow.__kzReady) markReady(); } catch { /* wait for ready message */ }
    if (!ready && inside) {
      loading.hidden = true;
      toast('The desktop is taking a moment. You can also use “Full screen” above.');
    }
  }, 18000);
}
function enter(target = null) {
  if (!powered) { toast('The laptop is off. Press its power button to start it.'); document.getElementById('laptop-power').focus({preventScroll:true}); return; }
  resetObjectFocus();
  target ||= recruiterTarget;
  recruiterTarget = null;
  if (target) pending = target;
  if (firstEntry) {
    firstEntry = false;
    startupSoundPending = true;
    if (ready) {
      startupSoundPending = false;
      PowerSound.syncSettings();PowerSound.play('startup');
    }
  }
  ensureDesktop();
  dialog.close();
  inside = true;
  visits?.entered();
  frame.inert = false;
  objects?.beforeEnter();
  document.body.classList.add('inside');
  controls.hidden = false;
  loading.hidden = ready;
  layout();
  tellDesktopRendering();
  sendTarget();
  setTimeout(() => { if (inside && ready) frame.focus(); }, reduced ? 0 : 1700);
}
function leave() {
  inside = false;
  if (frame) frame.inert = true;
  document.body.classList.remove('inside');
  controls.hidden = true;
  loading.hidden = true;
  layout();
  tellDesktopRendering();
  (powered ? launch : document.getElementById('laptop-power')).focus({ preventScroll: true });
  objects?.afterLeave();
}
function setLaptopPower(on) {
  if (powered === on) return;
  PowerSound.unlock();
  PowerSound.syncSettings();
  PowerSound.stop();
  powered = on;
  document.body.classList.toggle('laptop-off',!on);
  const button = document.getElementById('laptop-power');
  button.setAttribute('aria-pressed',String(on));
  button.setAttribute('aria-label',on ? 'Turn off laptop' : 'Turn on laptop');
  button.title = on ? 'Turn off laptop' : 'Turn on laptop';
  launch.disabled = !on;
  document.querySelector('.invitation-hint').textContent = on ? 'Click the laptop to explore' : 'Press the laptop power button to start';
  dispatchEvent(new CustomEvent('kz-laptop-power',{detail:on}));
  if (!on) {
    startupSoundPending = false;
    // Dispose players before removing their browsing context, including a
    // connected Spotify device. Normal Back to room still keeps music alive.
    try { frame?.contentWindow.dispatchEvent(new frame.contentWindow.Event('kz-poweroff')); } catch {}
    clearTimeout(fallbackTimer); pending = null; ready = false;
    frame?.remove(); frame = null;
    document.body.classList.remove('desktop-ready','laptop-booting');
    document.getElementById('room-music').hidden = true;
    leave();
    PowerSound.play('shutdown');
    toast('Laptop powered off. Press the power button to start it again.');
  } else {
    firstEntry = false;
    startupSoundPending = true;
    document.body.classList.add('laptop-booting');
    ensureDesktop();
    toast('Starting the laptop…');
  }
}
document.getElementById('laptop-power').addEventListener('click',()=>setLaptopPower(!powered));
document.getElementById('laptop-power-menu').addEventListener('click',()=>setLaptopPower(false));
function toast(message) {
  const el = document.getElementById('toast');
  clearTimeout(toastTimer); el.textContent = message; el.classList.add('on');
  toastTimer = setTimeout(() => el.classList.remove('on'), 4200);
}
objects = installObjects({ enter, toast, focusObject, resetObjectFocus, isInside: () => inside, resumeDialog: dialog });
document.getElementById('object-back').addEventListener('click', () => {
  const panel = document.getElementById('object-dialog');
  if (panel.open) panel.close();
  else resetObjectFocus();
});
launch.addEventListener('click', () => { objects.discover('laptop'); enter(); });
document.getElementById('back').addEventListener('click', leave);
document.getElementById('quick-resume').addEventListener('click', () => {
  const pdf = document.getElementById('resume-pdf'); pdf.src ||= pdf.dataset.src;
  dialog.showModal();
});
document.getElementById('close-resume').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (inside && !dialog.open) leave();
  else if (!document.getElementById('object-dialog').open) resetObjectFocus();
});
addEventListener('message', event => {
  if (!powered || event.origin !== location.origin || event.source !== frame?.contentWindow || !event.data) return;
  if (event.data.kz === 'ready') markReady();
  if (event.data.kz === 'power') {
    const restart = event.data.command === 'restart';
    setLaptopPower(false);
    if (restart) setTimeout(() => setLaptopPower(true), 1400);
  }
  if (event.data.kz === 'music-state') {
    const state = event.data, player = document.getElementById('room-music');
    player.hidden = !state.available;
    player.classList.toggle('playing',!!state.playing && !state.buffering && !state.muted);
    document.getElementById('room-music-title').textContent = state.title || 'Soothing Music';
    document.getElementById('room-music-status').textContent = state.muted ? 'Website muted' : state.buffering ? 'Buffering…' : state.playing ? (state.preview ? 'Playing · Spotify preview' : 'Playing in the background') : 'Paused';
    const toggle = document.getElementById('room-music-toggle');
    toggle.textContent = state.playing ? 'Ⅱ' : '▶'; toggle.setAttribute('aria-label',state.playing ? 'Pause background music' : 'Play background music');
    document.getElementById('room-music-mute').setAttribute('aria-label',state.muted ? 'Unmute website' : 'Mute website');
    document.getElementById('room-music-mute').setAttribute('aria-pressed',String(!!state.muted));
  }
});
document.getElementById('room-music-open').addEventListener('click',()=>enter({id:'music'}));
document.getElementById('room-music-toggle').addEventListener('click',()=>frame?.contentWindow.postMessage({kz:'music-control',command:'toggle'},location.origin));
document.getElementById('room-music-mute').addEventListener('click',()=>frame?.contentWindow.postMessage({kz:'music-control',command:'mute'},location.origin));

// Prewarm the desktop after the photo is visible; never autoplay music.
const photo = document.querySelector('.room-photo');
if (!softwareRenderer) {
  // Avoid compiling the laptop's shaders in the middle of a portrait stroke.
  function warmWhenIdle() {
    if (frame || !powered) return;
    if (wallPortrait.active) setTimeout(warmWhenIdle, 200);
    else ensureDesktop();
  }
  // Let the initial camera move settle and give the first hover priority.
  const warm = () => setTimeout(warmWhenIdle, 2600);
  if (photo.complete) warm(); else photo.addEventListener('load', warm, { once: true });
} else {
  // Load the actual frame once, keeping the preview, boot animation and sound
  // tied to entry. Avoid fetching a second copy of the video via prefetch.
  const warm = () => setTimeout(() => {
    if (!document.hidden && !navigator.connection?.saveData) ensureDesktop(true);
  }, 1700);
  if (photo.complete) warm(); else photo.addEventListener('load', warm, { once: true });
}
import { installHiring } from './hiring.js';
installHiring();
visits=installVisits({enter,setTarget(target){recruiterTarget=target;},isInside:()=>inside,desktopWindow:()=>frame?.contentWindow});
