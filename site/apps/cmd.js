import resume from '../lib/resume-data.js';
import { h, visibleProjects, openProject } from './projects.kit.js';

const prompt = 'C:\\Users\\Kartik>';
const commands = {
  whoami: 'Meet Kartik',
  projects: 'Browse projects and open one',
  skills: 'See my technical skills',
  experience: 'Read about my internships',
  certifications: 'View my AWS certifications',
  education: 'View my degree and coursework',
  achievements: 'See awards and leadership roles',
  'cloud-status': 'Check the portfolio API and response time',
  leetcode: 'Show solved problems',
  github: 'Open my GitHub profile',
  about: 'Open About Me',
  contact: 'Open Contact Me',
  resume: 'Read my original résumé',
  'hire-me': 'Get in touch',
  help: 'List all commands',
  history: 'Show this session’s commands',
  cls: 'Clear the screen',
  exit: 'Close Command Prompt',
};
const apps = new Map([
  ['resume', 'resume'], ['github', 'github'], ['contact', 'contact'],
  ['about', 'about'], ['leetcode', 'leetcode'], ['projects', 'projects'],
]);
const aliases = new Map([['?', 'help'], ['clear', 'cls'], ['dir', 'projects'], ['ls', 'projects'],
  ['cv', 'resume'], ['certs', 'certifications'], ['hire', 'hire-me'], ['quit', 'exit']]);

export default {
  id: 'cmd', title: 'Command Prompt', icon: 'cmd', size: [666, 400],
  minSize: [300, 220], single: true, resizable: true,
  mount(root, ctx) {
    const history = [];
    let index = 0, draft = '', timer = 0;
    let controller = new AbortController();
    const log = h('div', {class:'cmd-log', role:'log', 'aria-label':'Command output'});
    const input = h('input', {type:'text', 'aria-label':'Command', autocomplete:'off',
      spellcheck:'false', autocapitalize:'off', autocorrect:'off', maxlength:160, enterkeyhint:'go'});
    const form = h('form', {class:'cmd-prompt'}, h('span', {text:prompt}), input);
    const consoleView = h('div', {class:'cmd-console'}, log, form);
    root.append(consoleView);
    const bottom = () => { consoleView.scrollTop = consoleView.scrollHeight; };
    const focus = () => input.focus({preventScroll:true});
    const line = (text, cls='') => h('div', {class:cls, text});
    const link = (command, label=command) => h('button', {
      type:'button', text:label, title:'Run ' + command, onclick:()=>run(command),
    });
    function list(keys) {
      const table = h('div', {class:'cmd-list'});
      for (const key of keys) table.append(link(key), h('span', {text:commands[key]}));
      return table;
    }

    const logo = h('pre', {class:'cmd-logo', 'aria-hidden':'true', text:[
      '██  ██  █████', '██ ██  ██    ', '████    ████ ', '██ ██      ██', '██  ██ █████ ',
    ].join('\n')});
    const name = line(resume.name, 'cmd-name');
    const role = line(resume.tagline.replaceAll(' | ', ' · '));
    const city = line(resume.location, 'cmd-muted');
    log.append(h('div', {class:'cmd-intro'}, logo, h('div', {}, name, role, city)),
      h('div', {class:'cmd-guide'}, 'Type a command or click one below. Use ', link('help'), ' for the full list.'),
      list(['whoami','projects','skills','cloud-status','hire-me']));
    const site = ctx.site.then(data => {
      const s = data.settings || {};
      if (s.displayName) name.textContent = s.displayName;
      if (s.role) role.textContent = s.role;
      if (s.location) city.textContent = s.location;
      return data;
    });

    async function profile(signal) {
      for (const path of ['/api/leetcode', '/data/leetcode-snapshot.json']) {
        try {
          const response = await fetch(path, {cache:'no-store', signal:AbortSignal.any([signal, AbortSignal.timeout(7500)])});
          if (!response.ok) continue;
          const data = await response.json();
          if (data.solved) return data;
        } catch { if (signal.aborted) return; }
      }
    }

    async function execute(raw, out, signal) {
      const [word, ...words] = raw.toLowerCase().split(/\s+/);
      const action = aliases.get(word) || word, arg = words.join(' ');
      if (action === 'help') {
        out.append(list(Object.keys(commands)), line('open <app or project>   e.g. open github, open 1, open yoja'),
          line('↑ ↓  History    Tab  Complete    Ctrl+L  Clear', 'cmd-muted'));
      } else if (action === 'whoami') {
        const {settings:s} = await site;
        out.append(line(name.textContent + ' · ' + city.textContent,'cmd-success'), line(s?.about || resume.summary));
      } else if (action === 'skills') {
        for (const group of resume.skills) out.append(h('div',{},h('strong',{text:group.label}), '  ',group.items.join(', ')));
      } else if (['experience','education','certifications','achievements'].includes(action)) {
        for (const item of resume[action]) {
          out.append(line([item.title, item.dates].filter(Boolean).join('  ·  '),'cmd-success'));
          if (item.org) out.append(line(item.org));
          if (item.bullets?.length) out.append(line(item.bullets[0]));
          if (item.note && action !== 'certifications') out.append(line(item.note));
        }
      } else if (action === 'projects' && !arg) {
        const items = visibleProjects(await site);
        if (!items.length) { out.append(line('No projects available right now.')); return; }
        items.forEach((item,i) => {
          out.append(h('div', {}, link('open ' + item.id, (i+1) + '. ' + item.title)),
            line(item.description,'cmd-detail'));
        });
        out.append(h('div', {}, 'Click a title or type ', link('open 1'), '.  ', link('open projects','Open folder')));
      } else if (action === 'open' || action === 'projects') {
        if (apps.has(arg)) { ctx.openApp(apps.get(arg)); return; }
        const items = visibleProjects(await site);
        const match = items.find((p,i) => p.id.toLowerCase()===arg || String(i+1)===arg || p.title.toLowerCase()===arg);
        if (!match) out.append(h('div',{}, 'Choose a number from ', link('projects'), ' or open an app: '+[...apps.keys()].join(', ')));
        else if (!signal.aborted) { out.append(line('Opening ' + match.title + '…')); openProject(ctx, match); }
      } else if (action === 'cloud-status') {
        const status = line('Checking the portfolio API…');
        out.append(status);
        const start = performance.now();
        try {
          const response = await fetch('/api/site', {cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(6000)])});
          if (!response.ok || !(await response.json()).settings) throw Error();
          status.className='cmd-success';
          status.textContent='Online  ·  HTTP ' + response.status + '  ·  ' + Math.round(performance.now()-start) + ' ms from this browser';
        } catch { status.textContent='Could not reach the portfolio API. Try again later.'; }
        out.append(line(location.host + '  ·  /api/site','cmd-muted'));
        if (['ksakhuja.in','www.ksakhuja.in'].includes(location.hostname)) {
          out.append(line('AWS EC2  ·  Node.js  ·  Automatic deployments from GitHub'));
        }
      } else if (action === 'leetcode') {
        out.append(line('Loading LeetCode profile…'));
        const data = await profile(signal);
        out.replaceChildren();
        if (data) {
          const s = data.solved;
          out.append(line('@' + data.username + '  ·  ' + s.total + ' solved', 'cmd-success'),
            line('Easy ' + s.easy + '   Medium ' + s.medium + '   Hard ' + s.hard));
          if (data.source === 'snapshot') out.append(line('Saved results from ' + data.updatedAt.slice(0,10),'cmd-muted'));
        } else out.append(line('Stats unavailable right now.'));
        out.append(link('open leetcode','Open LeetCode profile'));
      } else if (action === 'hire-me') {
        clearTimeout(timer);
        const progress = h('span',{class:'cmd-progress','aria-hidden':'true'});
        const status = h('span',{text:' Opening Contact Me…'});
        out.append(h('div',{class:'cmd-success'},progress,status));
        timer = setTimeout(()=>{
          if (signal.aborted) return;
          ctx.openApp('contact');
          status.textContent=' Contact Me opened.';
        },matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
      } else if (apps.has(action)) {
        ctx.openApp(apps.get(action));
      } else if (action === 'history') {
        history.forEach((entry,i)=>out.append(line((i+1) + '  ' + entry)));
      } else if (action === 'cls') {
        cancel();
        log.replaceChildren();
      } else if (action === 'exit') {
        ctx.close();
      } else {
        out.append(h('div', {class:'cmd-error'}, 'Unknown command “'+word+'”. Try ',link('help'),'.'));
      }
    }
    function cancel() {
      clearTimeout(timer);
      controller.abort();
      controller = new AbortController();
    }
    function run(value) {
      const raw = value.trim();
      input.value = draft = '';
      focus();
      if (!raw) return;
      if (history.at(-1)!==raw) history.push(raw);
      if (history.length>100) history.shift();
      index = history.length;
      const out = h('div',{class:'cmd-result'});
      log.append(h('div',{class:'cmd-entry'},line(prompt + raw,'cmd-echo'),out));
      if (log.childElementCount > 103) log.firstElementChild.remove();
      const {signal} = controller;
      execute(raw,out,signal).catch(()=>{
        if (!signal.aborted) out.append(line('That command could not finish. Please try again.','cmd-error'));
      }).finally(()=>{if (!signal.aborted && out.parentElement===log.lastElementChild) bottom();});
      bottom();
    }
    form.onsubmit = e => { e.preventDefault(); run(input.value); };
    input.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key==='ArrowUp' || e.key==='ArrowDown') {
        if (index===history.length) draft=input.value;
        index = Math.max(0,Math.min(history.length,index+(e.key==='ArrowUp'?-1:1)));
        input.value=history[index] ?? draft;
      } else if (e.key==='Tab' && !e.shiftKey && input.value.trim()) {
        const prefix=input.value.trim().toLowerCase();
        const matches=Object.keys(commands).concat('open').filter(cmd=>cmd.startsWith(prefix));
        if (matches.length!==1 || matches[0]===prefix) return;
        input.value=matches[0]+(matches[0]==='open'?' ':'');
      } else if (e.ctrlKey && e.key.toLowerCase()==='l') run('cls');
      else if (e.ctrlKey && e.key.toLowerCase()==='c' && input.selectionStart===input.selectionEnd && !String(getSelection())) {
        cancel();log.append(line(prompt+input.value+'^C','cmd-echo'));input.value='';index=history.length;bottom();
      } else return;
      e.preventDefault();
    };
    consoleView.addEventListener('click',e=>{
      if (!e.target.closest('input,button') && !String(getSelection())) focus();
    });
    requestAnimationFrame(()=>{ if(root.isConnected && !root.closest('.inactive')) focus(); });
    return { onFocus:focus, unmount:cancel };
  },
};
