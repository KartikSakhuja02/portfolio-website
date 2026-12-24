import { el } from './panels.js';

const BADGES = [
  ['hours', 'Time traveller', 'See the room in four different lights.', 'You saw all four lighting scenes.'],
  ['shelf', 'The archivist', 'A face, a prize and a few good books.', 'You found the photograph, trophy and bookshelf.'],
  ['pins', 'Circuit explorer', 'Find the two ends of the Pi header.', 'You inspected pins 1 and 40.'],
  ['sky', 'Stargazer', 'Trace every point of light in the sky.', 'You connected all five stars.'],
  ['coffee', 'Slow brew', 'Give yourself a full break.', 'You took a thirty-second coffee break.'],
  ['room', 'At home', 'Leave no corner unexplored.', 'You discovered every room object.'],
];

export function installAchievements(found, total) {
  const key = 'kartik.studio.achievements.v1';
  const list = document.getElementById('room-badges');
  const switcher = document.querySelector('.discovery-switch');
  const earned = new Set(), phases = new Set(), pins = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved?.badges)) saved.badges.forEach(id=>earned.add(id));
    if (Array.isArray(saved?.phases)) saved.phases.forEach(id=>phases.add(id));
    if (Array.isArray(saved?.pins)) saved.pins.forEach(id=>pins.add(id));
  } catch {}
  function save() {
    try { localStorage.setItem(key, JSON.stringify({badges:[...earned], phases:[...phases], pins:[...pins]})); } catch {}
  }
  function paint() {
    document.getElementById('badge-count').textContent = earned.size + '/' + BADGES.length;
    list.replaceChildren();
    for (const [id, name, hint, detail] of BADGES) {
      const won = earned.has(id);
      const row = el('div','room-object-item badge-row' + (won ? ' earned' : ''));
      const copy = el('span');
      copy.append(el('strong','',won ? name : 'Hidden achievement'), el('small','',won ? detail : hint));
      row.append(el('span','badge-medal',won ? '✦' : '?'),copy);
      list.append(row);
    }
  }
  for (const b of switcher.children) b.onclick = () => {
    for (const tab of switcher.children) {
      const active = tab === b;
      tab.setAttribute('aria-pressed',String(active));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
    switcher.parentElement.scrollTop = 0;
  };
  const note = el('div','badge-note');
  note.setAttribute('role','status');
  note.setAttribute('popover','manual');
  document.body.append(note);
  let timer;
  function award(id) {
    if (earned.has(id)) return;
    const badge = BADGES.find(item=>item[0]===id);
    if (!badge) return;
    earned.add(id);
    paint();
    save();
    note.textContent = '✦  Achievement unlocked · ' + badge[1];
    clearTimeout(timer);
    note.showPopover();
    timer = setTimeout(()=>note.hidePopover(),3800);
  }
  paint();
  return {
    award,
    light(phase) {
      if (!phases.has(phase)) { phases.add(phase); save(); }
      if (phases.size === 4) award('hours');
    },
    pin(n) {
      if (n!==1 && n!==40) return;
      pins.add(n); save();
      if (pins.size===2) award('pins');
    },
    objects() {
      if (['portrait','books','trophy'].every(id=>found.has(id))) award('shelf');
      if (found.size===total) award('room');
    },
  };
}
