import { h } from './projects.kit.js';
const URL = 'https://github.com/KartikSakhuja02';
export default {
  id: 'github', title: 'GitHub · KartikSakhuja02', icon: 'github', size: [650, 540], minSize: [330, 300], single: true, resizable: true,
  mount(root, ctx) {
    const abort = new AbortController();
    root.classList.add('profile-github');
    const status = h('p', { class: 'gh-status', text: 'Loading public GitHub profile…' });
    const repos = h('div', { class: 'gh-repos' });
    const link = (text, href) => h('a', { href, target: '_blank', rel: 'noopener noreferrer', text });
    root.append(h('header', { class: 'gh-head' }, ctx.icon('github', 48), h('div', {}, h('h1', {text:'Kartik Sakhuja'}), h('p', {text:'@KartikSakhuja02'})), link('Open GitHub ↗', URL)),
      h('div', {class:'gh-body'}, status, h('h2', {text:'Public repositories'}), repos));
    (async () => {
      try {
        const [profile, projects] = await Promise.all([
          fetch('https://api.github.com/users/KartikSakhuja02', {signal:abort.signal}),
          fetch('https://api.github.com/users/KartikSakhuja02/repos?sort=updated&per_page=8', {signal:abort.signal}),
        ]);
        if (!profile.ok || !projects.ok) throw Error('GitHub unavailable');
        const [p, list] = await Promise.all([profile.json(), projects.json()]);
        if (abort.signal.aborted) return;
        status.textContent = `${p.public_repos} public repositories · ${p.followers} followers · ${p.following} following`;
        for (const repo of list) {
          if (!/^https:\/\/github\.com\/KartikSakhuja02\//i.test(repo.html_url)) continue;
          repos.append(h('article', {}, link(repo.name + ' ↗', repo.html_url),
            h('p', {text:repo.description || 'Explore the code on GitHub.'}),
            h('small', {text:[repo.language, '★ ' + repo.stargazers_count, repo.fork ? 'Fork' : 'Public'].filter(Boolean).join(' · ')})));
        }
        if (!list.length) repos.append(link('View the GitHub profile ↗', URL));
      } catch {
        if (!abort.signal.aborted) {
          status.textContent = 'GitHub could not load right now. You can open my original profile below.';
          repos.append(link('Visit KartikSakhuja02 on GitHub ↗', URL));
        }
      }
    })();
    return {unmount(){abort.abort();}};
  },
};
