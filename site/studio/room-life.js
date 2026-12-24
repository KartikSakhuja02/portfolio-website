import { paintClock } from './clock.js';

const phases = ['sunrise', 'afternoon', 'sunset', 'midnight'];
const zone = 'Asia/Kolkata';
const time = new Intl.DateTimeFormat('en-GB', {timeZone:zone, hourCycle:'h23', hour:'2-digit', minute:'2-digit', second:'2-digit'});
const calendar = new Intl.DateTimeFormat('en-IN', {timeZone:zone, weekday:'long', day:'numeric', month:'long'});
const minutes = value => Number(value.slice(0,2)) * 60 + Number(value.slice(3,5));

export function puneLight(now, weather) {
  const dawn = minutes(weather?.sunrise || '06:30');
  const dusk = minutes(weather?.sunset || '18:30');
  if (now < dawn - 40 || now >= dusk + 60) return 'midnight';
  if (now < dawn + 150) return 'sunrise';
  return now < dusk - 90 ? 'afternoon' : 'sunset';
}

function buildRain(glass) {
  // Only the small moving beads animate. The fine mist stays on the glass.
  const film = document.createElement('div');
  film.className = 'rain-film';
  for (let i=0; i<95; i++) {
    const bead = document.createElement('i');
    const size = 1 + Math.random() * 3;
    bead.style.cssText = 'left:' + Math.random()*100 + '%;top:' + Math.random()*97 + '%;width:' + size + 'px';
    if (i < 12) {
      bead.className = 'runner';
      bead.style.top = Math.random()*62 + '%';
      bead.style.animationDuration = 6 + Math.random()*9 + 's';
      bead.style.animationDelay = -Math.random()*15 + 's';
    }
    film.append(bead);
  }
  glass.append(film);
}

function projectAlerts() {
  const key = 'kartik.studio.github.v1';
  const box = document.getElementById('project-news');
  const link = box.querySelector('a');
  let known, pending = [], timer;
  try {
    const ids = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(ids)) known = new Set(ids);
  } catch {}
  function dismiss() {
    clearTimeout(timer);
    box.hidden = true;
    showNext();
  }
  function showNext() {
    if (!box.hidden || !pending.length || document.hidden ||
        document.body.matches('.inside,.object-focused,:has(dialog[open]),:has(#pune-panel:popover-open)')) return;
    const repo = pending.shift();
    link.href = 'https://github.com/KartikSakhuja02/' + encodeURIComponent(repo.name);
    link.querySelector('strong').textContent = repo.name;
    box.hidden = false;
    known.add(repo.id);
    try { localStorage.setItem(key, JSON.stringify([...known].slice(-500))); } catch {}
    timer = setTimeout(dismiss, 14000);
  }
  box.querySelector('button').onclick = dismiss;
  link.addEventListener('click', () => setTimeout(dismiss, 0));
  box.addEventListener('pointerenter', () => clearTimeout(timer));
  box.addEventListener('focusin', () => clearTimeout(timer));
  function resume() { clearTimeout(timer); if (!box.hidden) timer = setTimeout(dismiss, 6000); }
  box.addEventListener('pointerleave', resume);
  box.addEventListener('focusout', resume);
  document.addEventListener('visibilitychange',showNext);
  document.addEventListener('close',()=>setTimeout(showNext,400),true);
  document.getElementById('pune-panel').addEventListener('toggle',showNext);
  new MutationObserver(showNext).observe(document.body, {attributes:true,attributeFilter:['class']});
  return repos => {
    if (!Array.isArray(repos)) return;
    // On a first visit only introduce the newest project from the last week.
    // Later, compare IDs, so renames and ordinary pushes never look like launches.
    if (!known) {
      known = new Set(repos.map(repo=>repo.id));
      const recent = repos.find(repo => Date.now()-repo.created < 7*86400000);
      if (recent) known.delete(recent.id);
      try { localStorage.setItem(key, JSON.stringify([...known])); } catch {}
    }
    pending = repos.filter(repo => !known.has(repo.id));
    showNext();
  };
}

export function installRoomLife({toast, discover, checkLight}) {
  const clock = document.getElementById('wall-clock');
  const face = clock.querySelector('.clock-face');
  const panel = document.getElementById('pune-panel');
  const pane = document.getElementById('window');
  const weatherLabel = document.getElementById('pune-weather');
  const choices = [...panel.querySelectorAll('[data-light]')];
  const notify = projectAlerts();
  let weather, mode = 'auto', current, live, nextRefresh = 0, busy = false;
  function tick(force = false) {
    if (document.hidden) return;
    const now = new Date(), label = time.format(now);
    const [h,m,s] = label.split(':').map(Number);
    paintClock(face,h,m,s);
    if (document.body.classList.contains('depth-view')) face.dispatchEvent(new Event('tick'));
    const hint = label.slice(0,5)+' IST · Pune time and lighting';
    const minuteChanged = clock.dataset.hint !== hint;
    if (minuteChanged) {
      clock.dataset.hint = hint;
      clock.setAttribute('aria-label', hint);
    }
    if (panel.matches(':popover-open')) {
      document.getElementById('pune-time').textContent = label;
      document.getElementById('pune-date').textContent = calendar.format(now);
    }
    if (!minuteChanged && !force) return;
    live = puneLight(h*60+m,weather);
    const phase = mode === 'auto' ? live : mode;
    if (current !== phase) {
      current = phase;
      document.body.dataset.phase = phase;
      checkLight(phase);
    }
    for (const b of choices) {
      const state = String(b.dataset.light === mode);
      if (b.getAttribute('aria-pressed') !== state) b.setAttribute('aria-pressed',state);
      b.classList.toggle('current', b.dataset.light === phase);
    }
    const windowHint = 'Window · ' + phase + (mode === 'auto' ? ' in Pune' : ' preview') + ' · tap to change';
    if (pane.dataset.hint !== windowHint) {
      pane.dataset.hint = windowHint;
      pane.setAttribute('aria-label', windowHint);
    }
  }
  function select(value) {
    mode = value;
    tick(true);
    discover('window');
  }
  for (const b of choices) b.onclick = () => select(b.dataset.light);
  panel.addEventListener('toggle', () => tick());
  async function refresh() {
    if (busy || document.hidden || Date.now() < nextRefresh) return;
    busy = true;
    nextRefresh = Date.now() + 295000;
    try {
      const response = await fetch('/api/room',{signal:AbortSignal.timeout(8000)});
      if (!response.ok) throw Error();
      const data = await response.json();
      weather = data.weather;
      notify(data.projects);
    } catch { weather = null; }
    finally { busy = false; }
    weatherLabel.textContent = weather ? weather.temperature + '°C · ' + (weather.raining ? 'Raining' : 'Dry') +
      '  ·  Sunrise ' + weather.sunrise + '  ·  Sunset ' + weather.sunset : 'Weather unavailable';
    for (const glass of document.querySelectorAll('.window-glass')) {
      if (weather?.raining && !glass.childElementCount) buildRain(glass);
      if (!weather?.raining) glass.replaceChildren();
    }
    tick(true);
  }
  weatherLabel.textContent = 'Checking Pune weather…';
  tick();
  refresh();
  setInterval(tick,1000);
  setInterval(refresh,300000);
  document.addEventListener('visibilitychange',()=>{tick();refresh();});
  return {
    clock() { panel.showPopover(); },
    cycle() {
      const next = phases[(phases.indexOf(current)+1)%phases.length];
      select(next===live ? 'auto' : next);
      toast(mode==='auto' ? 'Following the light in Pune again.' : 'Previewing ' + current + '. Choose Live on the clock to reset.');
    },
  };
}
