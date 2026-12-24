import {iconImg} from './icons.js';
import * as Sound from './sound.js';
import {installModernShell} from './modern-shell.js';
import {installBackground} from './background.js';
const KEY = 'kartik.desktop.version';
const VERSIONS = ['xp', '10', '11'];
export function getVersion() {
  return document.documentElement.dataset.windows || 'xp';
}
export function setVersion(version) {
  if (!VERSIONS.includes(version)) return;
  document.documentElement.dataset.windows = version;
  try { localStorage.setItem(KEY, version); } catch {}
  dispatchEvent(new CustomEvent('kz-desktop-version', {detail:version}));
}
export function installDesktopTheme() {
  if (document.getElementById('desktop-theme-css')) return;
  const css = document.createElement('link');
  css.id = 'desktop-theme-css'; css.rel = 'stylesheet'; css.href = '/desktop-theme.css'; document.head.append(css);
  const wallpaper = document.createElement('div');
  wallpaper.id = 'version-wallpaper'; wallpaper.setAttribute('aria-hidden','true'); document.body.prepend(wallpaper);
  const nav = document.createElement('nav');
  nav.id = 'version-shortcuts'; nav.setAttribute('aria-label','Desktop shortcuts');
  for (const [id, label] of [['resume','My Resume'],['projects','My Projects'],['about','About Me'],['contact','Contact Me'],['github','GitHub'],['leetcode','LeetCode'],['music','Soothing Music'],['games','Games'],['recycle','Recycle Bin'],['update','Windows Update'],['cmd','Command Prompt']]) {
    const button = document.createElement('button');
    button.dataset.app = id;
    button.type = 'button'; button.append(iconImg(id,48), document.createTextNode(label));
    button.setAttribute('aria-label',label);
    button.onclick = () => { Sound.play('click'); window.postMessage({kz:'open',id},location.origin); };
    nav.append(button);
  }
  document.body.append(nav);
  installBackground();
  installModernShell();
  const addUpdateNotice = () => {
    const tray = document.querySelector('#taskbar .tray');
    if (!tray) return false;
    const update = document.createElement('button');
    update.type = 'button'; update.className = 'desktop-update-notice';
    update.title = 'Windows update available — choose XP, 10 or 11';
    update.setAttribute('aria-label','Windows update available');
    update.append(iconImg('update',18));
    update.onclick = () => { Sound.play('click'); window.postMessage({kz:'open',id:'update'},location.origin); };
    tray.prepend(update);
    return true;
  };
  if (!addUpdateNotice()) {
    const observer = new MutationObserver(() => { if(addUpdateNotice())observer.disconnect(); });
    observer.observe(document.body,{childList:true,subtree:true});
  }
  let saved = 'xp';
  try { saved = localStorage.getItem(KEY) || saved; } catch {}
  setVersion(VERSIONS.includes(saved) ? saved : 'xp');
  addEventListener('storage', e => { if (e.key === KEY) setVersion(VERSIONS.includes(e.newValue) ? e.newValue : 'xp'); });
}
