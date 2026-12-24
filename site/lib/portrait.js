// A cached print and colour photo share a small, continuously fading reveal mask.
export function createPortrait({size = 240} = {}) {
  const n = Math.round(size * Math.min(devicePixelRatio || 1, 1.5));
  function layer(width = n) {
    const c = document.createElement('canvas');
    c.width = c.height = width;
    return c;
  }
  const canvas = layer(), photo = layer(), print = layer(), colour = layer();
  canvas.className = 'portrait-reveal';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Photograph of Kartik Sakhuja. Move over the portrait to reveal its colours.');
  canvas.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;touch-action:pan-y';
  const g = canvas.getContext('2d'), c = colour.getContext('2d');
  const image = new Image();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Only the soft mask needs to change. The photo and dots stay at full resolution.
  const width = 96, mask = layer(width), m = mask.getContext('2d');
  const pixels = m.createImageData(width, width);
  const ink = new Float32Array(width * width);
  let ready = false, visible = true, disposed = false, raf = 0;
  let x, y, targetX, targetY, lastFrame = 0, lastInput = -Infinity;
  let newStroke = true, radius = 0;

  function reset() {
    cancelAnimationFrame(raf);
    raf = 0;
    lastFrame = radius = 0;
    lastInput = -Infinity;
    newStroke = true;
    ink.fill(0);
    if (ready) g.drawImage(print, 0, 0);
  }

  function draw(now) {
    raf = 0;
    const dt = lastFrame ? Math.max(0, now - lastFrame) : 16;
    lastFrame = now;
    const age = Math.max(0, now - lastInput);
    if (age >= 1350) { reset(); return; }

    // Ease towards the latest sample, painting the whole segment between frames.
    // A quick swipe leaves a connected stroke even when pointer events are sparse.
    const follow = 1 - Math.exp(-dt / 36);
    const dx = (targetX - x) * follow, dy = (targetY - y) * follow;
    const length2 = dx * dx + dy * dy;
    radius += (width * .305 - radius) * (1 - Math.exp(-dt / 72));
    const invRadius2 = 1 / (radius * radius);
    const strength = Math.min(1, (1350 - age) / 850);
    const decay = dt / 735;
    let i = 0;
    for (let row = 0; row < width; row++) {
      const py = row + .5 - y;
      for (let col = 0; col < width; col++, i++) {
        const px = col + .5 - x;
        const t = length2 ? Math.min(1, Math.max(0, (px * dx + py * dy) / length2)) : 0;
        const u = px - t * dx, v = py - t * dy;
        const brush = strength * Math.min(1, (1 - (u * u + v * v) * invRadius2) * 1.33);
        // Overlapping strokes take the stronger value instead of stacking opacity.
        const a = ink[i] = Math.max(0, ink[i] - decay, brush);
        pixels.data[4 * i + 3] = 255 * a * a * (3 - 2 * a);
      }
    }
    x += dx;
    y += dy;
    m.putImageData(pixels, 0, 0);
    c.globalCompositeOperation = 'copy';
    c.drawImage(mask, 0, 0, n, n);
    c.globalCompositeOperation = 'source-in';
    c.drawImage(photo, 0, 0);
    g.drawImage(print, 0, 0);
    g.drawImage(colour, 0, 0);
    raf = requestAnimationFrame(draw);
  }

  function reveal(u = .5, v = .5) {
    if (!ready || disposed || !visible || document.hidden) return;
    if (reduced.matches) { g.drawImage(photo, 0, 0); return; }
    const now = performance.now();
    targetX = u * width;
    targetY = v * width;
    if (newStroke || now - lastInput > 450) {
      x = targetX;
      y = targetY;
      radius = width * .06;
      newStroke = false;
    }
    lastInput = now;
    if (!raf) raf = requestAnimationFrame(draw);
  }
  function move(event) {
    const r = canvas.getBoundingClientRect();
    if (r.width && r.height) reveal((event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height);
  }
  function leave() {
    newStroke = true;
    if (reduced.matches) reset();
    else lastInput = Math.min(lastInput, performance.now() - 500);
  }
  function visibility() { if (document.hidden) reset(); }
  const events = new AbortController();
  const options = {passive: true, signal: events.signal};
  canvas.addEventListener('pointermove', move, options);
  canvas.addEventListener('pointerdown', move, options);
  canvas.addEventListener('pointerleave', leave, options);
  canvas.addEventListener('pointercancel', leave, options);
  document.addEventListener('visibilitychange', visibility, options);
  reduced.addEventListener('change', reset, options);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) reset();
  });
  observer.observe(canvas);

  image.onload = () => {
    const q = photo.getContext('2d'), p = print.getContext('2d');
    const side = Math.min(image.width, image.height);
    q.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, n, n);
    const data = q.getImageData(0, 0, n, n).data;
    p.fillStyle = '#161514';
    p.fillRect(0, 0, n, n);
    p.fillStyle = '#eee8dd';
    const step = n / 64;
    for (let y = step / 2; y < n; y += step) for (let x = step / 2; x < n; x += step) {
      const i = (Math.floor(y) * n + Math.floor(x)) * 4;
      const light = (data[i] * .2126 + data[i+1] * .7152 + data[i+2] * .0722) / 255;
      p.beginPath();
      p.arc(x, y, step * .47 * Math.sqrt(light), 0, Math.PI * 2);
      p.fill();
    }
    ready = true;
    g.drawImage(print, 0, 0);
  };
  image.onerror = () => {
    canvas.setAttribute('aria-label', 'Kartik Sakhuja');
    g.fillStyle = '#39332b';
    g.fillRect(0, 0, n, n);
    g.fillStyle = '#fff2d9';
    g.font = n * .3 + 'px Georgia';
    g.textAlign = 'center';
    g.fillText('KS', n / 2, n * .6);
  };
  image.src = '/media/profile/kartik.jpg';
  return {
    element: canvas, reveal, get active() { return !!raf; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      events.abort();
      image.onload = image.onerror = null;
    }
  };
}
