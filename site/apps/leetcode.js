// Kartik's public LeetCode profile, presented as a native XP window.
const PROFILE = 'https://leetcode.com/u/kart11k/';
const dateLabel = value => new Date(`${value}T00:00:00Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const stat = n => Number(n || 0).toLocaleString();

function drawActivity(host, entries) {
  const counts = new Map((entries || []).map(entry => [entry.day, Number(entry.count) || 0]));
  const grid = document.createElement('div');
  grid.className = 'lc-activity-grid';
  grid.setAttribute('role', 'img');
  grid.setAttribute('aria-label', `Coding activity over the last 12 weeks: ${[...counts.values()].reduce((a, b) => a + b, 0)} submissions on recorded days`);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  for (let i = 83; i >= 0; i--) {
    const day = new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10);
    const count = counts.get(day) || 0;
    const cell = document.createElement('span');
    cell.className = `lc-cell lc-level-${count ? Math.min(4, Math.ceil(Math.log2(count + 1))) : 0}`;
    cell.title = `${dateLabel(day)} · ${count} ${count === 1 ? 'submission' : 'submissions'}`;
    grid.append(cell);
  }
  host.replaceChildren(grid);
}

function render(root, data, ctx) {
  root.querySelector('.lc-handle').textContent = `@${data.username}`;
  root.querySelector('.lc-name').textContent = data.name || 'Kartik Sakhuja';
  root.querySelector('.lc-rank').textContent = data.ranking ? `Global rank #${stat(data.ranking)}` : 'Public profile';
  root.querySelector('.lc-total').textContent = stat(data.solved.total);
  for (const level of ['easy', 'medium', 'hard']) {
    root.querySelector(`.lc-${level} .lc-count`).textContent = stat(data.solved[level]);
    root.querySelector(`.lc-${level} .lc-fill`).style.width = `${data.solved.total ? Math.min(100, data.solved[level] / data.solved.total * 100) : 0}%`;
  }
  root.querySelector('.lc-ring').style.background = `conic-gradient(#4fc6ab 0 ${data.solved.total ? data.solved.easy/data.solved.total*100 : 0}%, #f4be52 0 ${data.solved.total ? (data.solved.easy+data.solved.medium)/data.solved.total*100 : 0}%, #f07883 0 100%)`;
  root.querySelector('.lc-submissions').textContent = stat(data.acceptedSubmissions);
  root.querySelector('.lc-days').textContent = stat(data.activeDays);
  root.querySelector('.lc-streak').textContent = stat(data.streak);
  drawActivity(root.querySelector('.lc-activity'), data.activity);
  const recent = root.querySelector('.lc-recent');
  recent.replaceChildren();
  for (const item of data.recent || []) {
    const link = document.createElement('a');
    link.className = 'lc-problem';
    link.href = `https://leetcode.com/problems/${item.slug}/`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const title = document.createElement('span'); title.textContent = item.title;
    const date = document.createElement('time'); date.dateTime = item.date; date.textContent = dateLabel(item.date);
    link.append(title, date);
    recent.append(link);
  }
  if (!recent.children.length) recent.textContent = 'No public recent accepted submissions.';
  const updated = new Date(data.updatedAt);
  const when = Number.isNaN(updated.getTime()) ? '' : updated.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  root.querySelector('.lc-updated').textContent = data.source === 'snapshot'
    ? `Saved profile snapshot · ${when}` : `Last synced from LeetCode · ${when}`;
  ctx.setStatus?.(data.source === 'snapshot' ? 'Saved public profile snapshot' : 'Public LeetCode profile');
}

export default {
  id: 'leetcode', title: 'LeetCode · kart11k', icon: 'leetcode',
  size: [810, 690], minSize: [360, 330], single: true, resizable: true,
  mount(root, ctx) {
    const controller = new AbortController();
    root.innerHTML = `
      <div class="lc-top"><div class="lc-brand"><span class="lc-brand-icon"></span><strong>LeetCode</strong><span>profile</span></div><a href="${PROFILE}" target="_blank" rel="noopener noreferrer">View on LeetCode ↗</a></div>
      <div class="lc-scroll">
        <header class="lc-hero"><div class="lc-avatar">KS</div><div class="lc-identity"><h1 class="lc-name">Kartik Sakhuja</h1><span class="lc-handle">@kart11k</span><p class="lc-rank">Loading public profile…</p></div></header>
        <p class="lc-message" role="status">Loading live LeetCode results…</p>
        <div class="lc-content" hidden>
          <section class="lc-summary" aria-label="Problem solving statistics"><div class="lc-solved"><div class="lc-ring"><div class="lc-ring-inner"><strong class="lc-total">0</strong><span>problems solved</span></div></div></div>
            <div class="lc-difficulty">
              <div class="lc-difficulty-row lc-easy"><div><span>Easy</span><strong class="lc-count">0</strong></div><div class="lc-bar"><span class="lc-fill"></span></div></div>
              <div class="lc-difficulty-row lc-medium"><div><span>Medium</span><strong class="lc-count">0</strong></div><div class="lc-bar"><span class="lc-fill"></span></div></div>
              <div class="lc-difficulty-row lc-hard"><div><span>Hard</span><strong class="lc-count">0</strong></div><div class="lc-bar"><span class="lc-fill"></span></div></div>
            </div></section>
          <section class="lc-metrics" aria-label="Activity summary"><div><strong class="lc-submissions">0</strong><span>Accepted submissions</span></div><div><strong class="lc-days">0</strong><span>Active days</span></div><div><strong class="lc-streak">0</strong><span>Streak shown by LeetCode</span></div></section>
          <section class="lc-section"><div class="lc-heading"><h2>Submission activity</h2><span>Last 12 weeks</span></div><div class="lc-activity"></div><div class="lc-legend">Less <i class="lc-level-0"></i><i class="lc-level-1"></i><i class="lc-level-2"></i><i class="lc-level-3"></i><i class="lc-level-4"></i> More</div></section>
          <section class="lc-section"><div class="lc-heading"><h2>Recent accepted problems</h2><span>Opens the original problem</span></div><div class="lc-recent"></div></section>
        </div>
      </div><footer class="lc-footer"><span class="lc-updated">Public profile</span><a href="${PROFILE}" target="_blank" rel="noopener noreferrer">leetcode.com/u/kart11k/ ↗</a></footer>`;
    root.querySelector('.lc-brand-icon').append(ctx.icon('leetcode', 26));
    (async () => {
      try {
        let data;
        try {
          const response = await fetch('/api/leetcode', { signal: controller.signal, cache: 'no-store' });
          if (!response.ok) throw new Error('Live profile unavailable');
          data = await response.json();
        } catch (error) {
          if (controller.signal.aborted) return;
          const fallback = await fetch('/data/leetcode-snapshot.json', { signal: controller.signal });
          if (!fallback.ok) throw error;
          data = await fallback.json();
        }
        if (controller.signal.aborted) return;
        render(root, data, ctx);
        root.querySelector('.lc-message').hidden = true;
        root.querySelector('.lc-content').hidden = false;
      } catch (error) {
        if (controller.signal.aborted) return;
        root.querySelector('.lc-message').textContent = 'LeetCode results are temporarily unavailable. Open the original profile to see the latest activity.';
        ctx.setStatus?.('Could not load public LeetCode data');
      }
    })();
    return { unmount() { controller.abort(); } };
  },
};
