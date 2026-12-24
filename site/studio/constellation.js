import { el } from './panels.js';

const STARS = [
  { x: 22, y: 29, name: 'Seeing', title: 'Teaching code to see', text: 'From detecting grapes in a vineyard to correcting yoga poses, I like turning images into something useful.', detail: 'Computer vision · YOLO · MediaPipe', href: '/projects/yoja.html', cta: 'Explore YoJa' },
  { x: 72, y: 20, name: 'Making', title: 'Code meets the physical world', text: 'Sensors, flight computers and small boards bring software off the screen. That is why a Raspberry Pi belongs on this desk.', detail: 'Embedded systems · IoT · UAVs', app: 'about', cta: 'Read my experience' },
  { x: 83, y: 66, name: 'Connecting', title: 'Tools that bring people together', text: 'AlignNova connects students with placement workflows. FACEIT Services brings matchmaking, subscriptions and staff tools into one platform.', detail: 'Full stack · FastAPI · React', href: '/projects/alignnova.html', cta: 'Explore AlignNova' },
  { x: 46, y: 81, name: 'Understanding', title: 'Finding the story in the data', text: 'A dashboard can turn a wall of measurements into a question worth asking. My air quality project explores pollutant patterns over time.', detail: 'Analytics · Tableau · Python · SQL', href: '/projects/air-quality.html', cta: 'Explore air quality' },
  { x: 43, y: 47, name: 'Curiosity', title: 'The thread through all of it', text: 'AI, hardware, cloud and the web are different ways to follow the same question: what could I build with this?', detail: 'Keep learning. Keep building.', app: 'projects', cta: 'See all projects' },
];

export function constellationPanel(host, { enter, achievements }) {
  host.append(el('p', 'object-intro', 'Follow a star. Discover a connection. These are the threads that run through my work.'));
  const layout = el('div', 'constellation-layout'), sky = el('div', 'constellation-sky');
  sky.setAttribute('role', 'group'); sky.setAttribute('aria-label', 'Five connected interests. Select each star to explore.');
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
  const edges = [];
  for (const [a, b] of [[0,4],[1,4],[2,4],[3,4],[0,1],[2,3]]) {
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', STARS[a].x); line.setAttribute('y1', STARS[a].y); line.setAttribute('x2', STARS[b].x); line.setAttribute('y2', STARS[b].y);
    svg.append(line); edges.push({ line, a, b });
  }
  sky.append(svg);
  const story = el('div', 'constellation-story'); story.setAttribute('aria-live', 'polite');
  const progress = el('p', 'constellation-progress', '0 / 5 connections explored'); progress.setAttribute('role', 'status');
  const seen = new Set(), buttons = [];
  function select(index) {
    const star = STARS[index]; seen.add(index);
    buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === index)); b.classList.toggle('visited', seen.has(i)); });
    edges.forEach(({ line, a, b }) => line.classList.toggle('connected', seen.has(a) && seen.has(b)));
    story.replaceChildren(el('span', 'constellation-kicker', star.detail), el('h2', '', star.title), el('p', '', star.text));
    const action = el(star.href ? 'a' : 'button', 'object-button', star.cta + ' ↗');
    if (star.href) action.href = star.href;
    else { action.type = 'button'; action.addEventListener('click', () => enter({ id: star.app })); }
    story.append(action);
    progress.textContent = seen.size === STARS.length ? '5 / 5 · Different interests. One curious mind. You connected the whole sky.' : `${seen.size} / 5 connections explored`;
    sky.classList.toggle('complete', seen.size === STARS.length);
    if (seen.size === STARS.length) achievements.award('sky');
  }
  STARS.forEach((star, index) => {
    const b = el('button', 'constellation-star'); b.type = 'button'; b.style.left = star.x + '%'; b.style.top = star.y + '%';
    b.setAttribute('aria-label', `Explore ${star.name}`); b.setAttribute('aria-pressed', 'false');
    b.append(el('span', 'star-spark', '✦'), el('span', 'star-name', star.name)); b.addEventListener('click', () => select(index));
    buttons.push(b); sky.append(b);
  });
  story.append(el('h2', '', 'Start with a little curiosity.'), el('p', '', 'Choose any star to trace a path through my projects and interests. The sky lights up as you explore.'));
  layout.append(sky, story); host.append(layout, progress);
}
