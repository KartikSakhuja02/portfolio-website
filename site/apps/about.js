// About Me: who Kartik is, at a glance, for recruiters.
import { h, setupRoot, iconSVG } from './projects.kit.js';
import resume from '../lib/resume-data.js';

import {createPortrait} from '../lib/portrait.js';

// small original badge icons for highlight cards
const BADGES = {
  community: `<svg viewBox="0 0 32 32" width="32" height="32"><defs><linearGradient id="kxab1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7db8ff"/><stop offset="1" stop-color="#1f5fd0"/></linearGradient></defs>
    <rect x="3" y="20" width="26" height="9" rx="1.5" fill="url(#kxab1)" stroke="#16449a"/><rect x="9" y="14" width="14" height="7" rx="1" fill="#e9eef8" stroke="#6d7a8f"/>
    <circle cx="16" cy="8" r="4.2" fill="#c58656" stroke="#7a4a26"/><path d="M11.6 7.2c.4-3 2.4-4 4.6-4s4 1.2 4.2 3.8c-2.4-1.2-5.6-1.2-8.8.2z" fill="#2a211c"/>
    <path d="M12 23.5h8" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  research: `<svg viewBox="0 0 32 32" width="32" height="32"><defs><linearGradient id="kxab3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e4e8ef"/></linearGradient></defs>
    <rect x="3" y="4" width="26" height="17" rx="1" fill="url(#kxab3)" stroke="#5b616c"/><rect x="2" y="3" width="28" height="2.4" rx="1" fill="#8a919e"/>
    <rect x="7" y="13" width="3.4" height="5" fill="#2f9be0"/><rect x="12.4" y="10" width="3.4" height="8" fill="#3caa3c"/><rect x="17.8" y="7.4" width="3.4" height="10.6" fill="#f7c21e"/>
    <path d="M16 21v6M11 29l5-2.4 5 2.4" stroke="#5b616c" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>`,
};

export default {
  id: 'about',
  title: 'About Me',
  icon: 'about',
  size: [660, 590],
  minSize: [360, 320],
  single: true,
  resizable: true,
  mount(root, ctx) {
    const bag = setupRoot(root);
    const nameEl = h('h1', { class: 'ab-name', text: resume.name });
    const nickEl = h('span', { class: 'ab-nick', text: `"${resume.nickname}"` });
    const roleEl = h('p', { class: 'ab-role', text: resume.tagline.replace(/\s*\|\s*/g, ' · ') });
    const locEl = h('p', { class: 'ab-loc' }, h('span', { class: 'ab-pin', 'aria-hidden': 'true' }), h('span', { text: resume.location }));
    const bioEl = h('p', { class: 'ab-bio', text: resume.summary });

    const cards = resume.highlights.map((hl) => h('article', { class: 'ab-card' },
      h('span', { class: 'ab-badge', html: BADGES[hl.key] || iconSVG(hl.key === 'cloud' ? 'globe' : 'info', 32) }),
      h('div', { class: 'ab-card-text' }, h('h3', { text: hl.title }), h('p', { text: hl.text }))));

    const chips = resume.chips.map((c) => h('li', { class: 'ab-chip', text: c }));

    const btnResume = h('button', { class: 'xp-btn default', type: 'button' }, h('span', { html: iconSVG('doc', 16) }), 'Open My Resume');
    const btnProjects = h('button', { class: 'xp-btn', type: 'button' }, h('span', { html: iconSVG('folder', 16) }), 'View My Projects');
    const btnContact = h('button', { class: 'xp-btn', type: 'button' }, h('span', { html: iconSVG('mail', 16) }), 'Contact Me');
    const btnGithub = h('button', { class: 'xp-btn', type: 'button', hidden: true }, h('span', { html: iconSVG('computer', 16) }), 'GitHub');
    const btnLinked = h('button', { class: 'xp-btn', type: 'button', hidden: true }, h('span', { html: iconSVG('linkedin', 16) }), 'LinkedIn');
    btnResume.addEventListener('click', () => ctx.openApp('resume'));
    btnProjects.addEventListener('click', () => ctx.openApp('projects'));
    btnContact.addEventListener('click', () => ctx.openApp('contact'));

    const avatar = h('div', { class: 'ab-avatar' });
    const portrait=createPortrait({size:240});
    avatar.append(portrait.element);
    avatar.tabIndex=0;
    avatar.addEventListener('focus',()=>portrait.reveal());

    root.append(
      h('div', { class: 'ab-scroll' },
        h('header', { class: 'ab-head' },
          avatar,
          h('div', { class: 'ab-id' }, h('div', { class: 'ab-nameline' }, nameEl, nickEl), roleEl, locEl)),
        h('div', { class: 'ab-body' },
          h('section', { class: 'ab-sec' }, h('h2', { text: 'About me' }), bioEl),
          h('section', { class: 'ab-sec' }, h('h2', { text: 'Highlights' }), h('div', { class: 'ab-cards' }, cards)),
          h('section', { class: 'ab-sec' }, h('h2', { text: 'Skills' }), h('ul', { class: 'ab-chips' }, chips)))),
      h('footer', { class: 'ab-actions' }, btnResume, btnProjects, btnContact, btnGithub, btnLinked));

    let alive = true;
    ctx.site.then((site) => {
      if (!alive) return;
      const s = (site && site.settings) || {};
      if (s.displayName) nameEl.textContent = s.displayName;
      if (s.nickname) nickEl.textContent = `"${s.nickname}"`;
      if (s.role) roleEl.textContent = s.role;
      if (s.location) locEl.lastChild.textContent = s.location;
      if (s.about) bioEl.textContent = s.about;
      if (s.github) {
        btnGithub.hidden = false;
        btnGithub.addEventListener('click', () => window.open(s.github, '_blank', 'noopener'));
      }
      if (s.linkedin) {
        btnLinked.hidden = false;
        btnLinked.addEventListener('click', () => window.open(s.linkedin, '_blank', 'noopener'));
      }
    }).catch(() => {});

    return {
      unmount() { alive = false; portrait.dispose(); bag.dispose(); },
      onFocus() {},
    };
  },
};
