import { installLamp } from './lamp.js';
import { el, notebookPanel, piPanel, coffeePanel, booksPanel, trophyPanel } from './panels.js';
import { constellationPanel } from './constellation.js';
import { installRoomLife } from './room-life.js';
import { installAchievements } from './achievements.js';

const ITEMS = [
  { id: 'laptop', name: 'Laptop', detail: 'Your way into the portfolio' },
  { id: 'portrait', name: 'My photograph', detail: 'Zoom in and brush to reveal' },
  { id: 'lamp', name: 'Ring lamp', detail: 'Tap for colour · hold for brightness' },
  { id: 'clock', name: 'Wall clock', detail: 'Pune time, weather and lighting' },
  { id: 'trophy', name: 'Gold trophy', detail: 'First place · INNOVATEX 2026' },
  { id: 'coffee', name: 'Coffee cup', detail: 'A thirty-second pause' },
  { id: 'board', name: 'Raspberry Pi', detail: 'Forty pins, endless ideas' },
  { id: 'notebook', name: 'Rough book', detail: 'A page you can write on' },
  { id: 'books', name: 'Bookshelf', detail: 'Learning and milestones' },
  { id: 'plant', name: 'Plant', detail: 'Good things take time' },
  { id: 'window', name: 'Window', detail: 'Cycle through four times of day' },
  { id: 'lights', name: 'Fairy lights', detail: 'A little extra atmosphere' },
  { id: 'constellation', name: 'Idea constellation', detail: 'Follow the stars behind my work' },
];
const PANELS = {
  trophy: ['FIRST PLACE  /  SOLO ENTRY', 'INNOVATEX 2026', trophyPanel],
  notebook: ['A PLACE FOR UNFINISHED THOUGHTS', 'The rough book', notebookPanel],
  board: ['SMALL BOARD. BIG IDEAS.', 'My Raspberry Pi corner', piPanel],
  coffee: ['A LITTLE BREATHING ROOM', 'Coffee break?', coffeePanel],
  books: ['ALWAYS A WORK IN PROGRESS', 'The bookshelf', booksPanel],
  constellation: ['EVERY IDEA STARTS SOMEWHERE', 'A constellation of curiosity', constellationPanel],
};

export function installObjects({ enter, toast, focusObject, resetObjectFocus, isInside, resumeDialog }) {
  const body = document.body;
  const dialog = document.getElementById('object-dialog');
  const content = document.getElementById('object-content');
  const tooltip = document.getElementById('object-tooltip');
  const menu = document.getElementById('room-object-list');
  const discoverButton = document.getElementById('discover-room');
  const hotspots = [...document.querySelectorAll('[data-object]')];
  const found = new Set();
  try {
    const previous = JSON.parse(localStorage.getItem('kartik.studio.discovered.v1') || sessionStorage.getItem('kartik.studio.discovered.v1'));
    if (Array.isArray(previous)) previous.forEach(id => { if (ITEMS.some(item => item.id === id)) found.add(id); });
  } catch {}
  let cleanup = null, trigger = null, tooltipTarget = null, waterings = 0, opening = 0;
  const menuButtons = new Map();
  const achievements = installAchievements(found, ITEMS.length);
  const life = installRoomLife({toast, discover, checkLight:achievements.light});
  function paintDiscovery() {
    document.getElementById('discovery-count').textContent = `${found.size} / ${ITEMS.length}`;
    for (const item of ITEMS) {
      const b = menuButtons.get(item.id); if (b) b.classList.toggle('found', found.has(item.id));
    }
    hotspots.forEach(button => button.classList.toggle('discovered', found.has(button.dataset.object)));
  }
  function discover(id) {
    found.add(id); paintDiscovery();
    try { localStorage.setItem('kartik.studio.discovered.v1', JSON.stringify([...found])); } catch {}
    achievements.objects();
  }
  function hideTooltip() { tooltip.hidden = true; tooltipTarget = null; }
  function showTooltip(button, event = null) {
    if (isInside() || body.classList.contains('object-focused') || event?.pointerType === 'touch') return;
    // Keep the hint above the frame, clear of the moving brush.
    if (button.dataset.object === 'portrait' && event) {
      if (tooltipTarget === button) return;
      event = null;
    }
    if (tooltipTarget !== button) {
      tooltipTarget = button;
      tooltip.textContent = button.dataset.hint;
      tooltip.hidden = false;
    }
    const r = event ? null : button.getBoundingClientRect(), width = tooltip.offsetWidth;
    const x = event ? event.clientX + 14 : r.left + r.width / 2 - width / 2;
    const y = event ? event.clientY - 43 : r.top - 44;
    tooltip.style.left = Math.max(10, Math.min(innerWidth - width - 10, x)) + 'px';
    tooltip.style.top = Math.max(12, Math.min(innerHeight - 50, y)) + 'px';
  }
  function closeMenu() {
    menu.hidden = true; body.classList.remove('show-hotspots'); discoverButton.setAttribute('aria-expanded', 'false');
  }
  function disposePanel() { if (cleanup) { cleanup(); cleanup = null; } }
  async function openPanel(id, from = null) {
    const panel = PANELS[id]; if (!panel) return;
    const ticket = ++opening;
    closeMenu(); hideTooltip(); lamp.hide();
    if (resumeDialog.open) resumeDialog.close();
    disposePanel(); trigger = from || document.querySelector(`[data-object="${id}"]`);
    if (!await focusObject(id) || ticket !== opening) return;
    discover(id); content.replaceChildren(); dialog.dataset.object = id;
    document.getElementById('object-eyebrow').textContent = panel[0];
    document.getElementById('object-title').textContent = panel[1];
    cleanup = panel[2](content, { enter, achievements }) || null;
    if (!dialog.open) {
      if (body.classList.contains('depth-view')) { dialog.setAttribute('aria-modal','false'); dialog.show(); }
      else { dialog.setAttribute('aria-modal','true'); dialog.showModal(); }
      document.getElementById('close-object').focus({preventScroll:true});
    }
  }
  const lamp = installLamp({ discover, onChange() {
    if (tooltipTarget?.dataset.object === 'lamp') tooltip.textContent = tooltipTarget.dataset.hint;
  } });
  function activate(id, from) {
    if (id === 'laptop') { discover(id); closeMenu(); enter(); }
    else if (id === 'portrait') {
      if (body.classList.contains('object-focused')) return;
      discover(id); closeMenu(); hideTooltip(); lamp.hide();
      focusObject(id);
    }
    else if (id === 'lamp') lamp.cycle();
    else if (id === 'clock') {
      closeMenu(); hideTooltip(); lamp.hide(); discover(id);
      if (from.dataset.objectChoice) life.clock();
    }
    else if (PANELS[id]) openPanel(id, from);
    else if (id === 'plant') {
      discover(id); body.classList.remove('plant-watered');
      void document.getElementById('plant').offsetWidth;
      body.classList.add('plant-watered');
      const messages = ['A little water, a little patience. Good things grow.', 'Still growing. Just like the ideas on this desk.', 'That is plenty of water. How about giving the notebook an idea instead?'];
      toast(messages[Math.min(waterings++, messages.length - 1)]);
    } else if (id === 'window') {
      closeMenu(); hideTooltip(); life.cycle();
    } else if (id === 'lights') {
      const off = body.classList.toggle('fairies-off'); discover(id);
      const b = document.getElementById('fairy-lights'); b.setAttribute('aria-pressed', String(!off));
      b.setAttribute('aria-label', off ? 'Turn on the fairy lights' : 'Turn off the fairy lights');
      toast(off ? 'Just the desk lamp and the window for a while.' : 'A little extra sparkle.');
    }
  }
  for (const item of ITEMS) {
    const b = el('button', 'room-object-item'); b.type = 'button'; b.dataset.objectChoice = item.id;
    const copy = el('span'); copy.append(el('strong', '', item.name), el('small', '', item.detail));
    b.append(el('span', 'object-choice-dot'), copy); document.getElementById('room-items').append(b); menuButtons.set(item.id, b);
    if (item.id === 'lamp') lamp.bind(b);
    else b.addEventListener('click', () => activate(item.id, b));
  }
  for (const b of hotspots) {
    b.addEventListener('pointerenter', event => showTooltip(b, event));
    b.addEventListener('pointermove', event => showTooltip(b, event));
    b.addEventListener('pointerleave', hideTooltip);
    b.addEventListener('focus', () => showTooltip(b)); b.addEventListener('blur', hideTooltip);
    if (b.dataset.object !== 'lamp') b.addEventListener('click', () => activate(b.dataset.object, b));
  }
  discoverButton.addEventListener('click', () => {
    const opening = menu.hidden; menu.hidden = !opening; body.classList.toggle('show-hotspots', opening);
    discoverButton.setAttribute('aria-expanded', String(opening)); hideTooltip();
  });
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('#room-discovery') && !event.target.closest('.object-hotspot')) closeMenu();
  });
  document.getElementById('close-object').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    resetObjectFocus();
    disposePanel();
    if (!isInside() && !resumeDialog.open) {
      if (trigger?.isConnected && !trigger.closest('[hidden]')) trigger.focus({ preventScroll: true });
      else discoverButton.focus({ preventScroll: true });
    }
  });
  addEventListener('keydown', event => { if (event.key === 'Escape') { closeMenu(); hideTooltip(); if(dialog.open)dialog.close(); } });
  for (const [x, y] of [[714,80], [800,113], [879,149], [965,148], [1009,110], [1118,64], [1189,44]]) {
    const bulb = el('i', 'fairy-bulb'); bulb.style.left = x + 'px'; bulb.style.top = y + 'px';
    document.getElementById('fairy-glows').append(bulb);
  }
  function updateVisibility() {
    const inside = isInside();
    const visible = hotspots.map(b => {
      if (inside || b.id === 'lamp-head') return false;
      const r = b.getBoundingClientRect();
      return r.left + r.width / 2 >= 0 && r.left + r.width / 2 <= innerWidth && r.top + r.height / 2 >= 0 && r.top + r.height / 2 <= innerHeight;
    });
    hotspots.forEach((b, i) => {
      b.disabled = inside;
      b.tabIndex = visible[i] ? 0 : -1;
    });
    if (tooltipTarget && !isInside()) showTooltip(tooltipTarget);
  }
  paintDiscovery(); updateVisibility();
  return {
    discover, updateVisibility,
    beforeEnter() { ++opening; closeMenu(); hideTooltip(); lamp.hide(); if (dialog.open) dialog.close(); updateVisibility(); },
    afterLeave() { updateVisibility(); },
  };
}
