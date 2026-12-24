import {modernIcon} from './modern-icons.js';
import * as Sound from './sound.js';
import {iconImg} from './icons.js';

const APPS = [
  ['about','About Me'],['contact','Contact Me'],['cmd','Command Prompt'],['games','Games'],['github','GitHub'],
  ['leetcode','LeetCode'],['projects','My Projects'],['resume','My Resume'],
  ['wallpaper','Background & sounds'],['notepad','Notepad'],['paint','Paint'],['recycle','Recycle Bin'],
  ['music','Soothing Music'],['update','Settings'],
];
const label = id => APPS.find(a=>a[0]===id)?.[1] || 'Kartik XP';
const isModern = () => ['10','11'].includes(document.documentElement.dataset.windows);
const element = (tag, className, text) => {
  const el = document.createElement(tag); el.className = className;
  if(text) el.textContent = text;
  return el;
};

export function installModernShell() {
  const css=document.createElement('link');css.rel='stylesheet';css.href='/modern-shell.css';document.head.append(css);
  let menuOpen = false, allApps = false, lastFocus = null, recent = [];
  try { recent = JSON.parse(localStorage.getItem('kartik.recent.apps') || '[]').filter(id=>APPS.some(a=>a[0]===id)).slice(0,6); } catch {}
  const menu = element('section','modern-start');
  menu.id='modern-start'; menu.hidden=true;
  menu.setAttribute('aria-label','Start'); menu.setAttribute('role','dialog');
  const search = element('input','modern-search'); search.type='search';
  search.placeholder='Type here to search'; search.setAttribute('aria-label','Search apps');
  const body = element('div','modern-start-body');
  const footer = element('footer','modern-start-footer');
  const account = element('button','modern-account','Kartik Sakhuja'); account.prepend(modernIcon('about',28));
  account.onclick=()=>openApp('about');
  const power = element('button','modern-power'); power.type='button';power.title='Power';
  power.setAttribute('aria-label','Power');power.setAttribute('aria-expanded','false');power.prepend(modernIcon('power',18));
  footer.append(account,power);
  const powerMenu = element('div','modern-power-menu');powerMenu.hidden=true;
  for(const [command,title] of [['off','Shut down'],['restart','Restart']]) {
    const b=element('button','',title);b.type='button';b.prepend(modernIcon('power',16));
    b.onclick=()=>requestPower(command);powerMenu.append(b);
  }
  power.onclick=()=>{powerMenu.hidden=!powerMenu.hidden;power.setAttribute('aria-expanded',String(!powerMenu.hidden));};
  menu.append(search,body,footer,powerMenu);document.body.append(menu);
  const clock = element('span','modern-clock');
  const date = element('span','modern-date');
  const tray = element('div','modern-tray');
  const volume = element('button','modern-tray-volume');
  volume.type='button'; volume.title='Volume';volume.setAttribute('aria-label','Website volume');volume.append(modernIcon('volume',17));
  const network=element('span','modern-network');network.title='Connected';network.append(modernIcon('network',17));
  const clockWrap=element('div','modern-clock-wrap');clockWrap.append(clock,date);
  const update=element('button','modern-tray-update');update.title='Windows Update';update.setAttribute('aria-label','Windows update available');update.append(modernIcon('update',18));update.onclick=()=>openApp('update');
  tray.append(update,network,volume,clockWrap);
  const volumePopup=element('div','modern-volume');volumePopup.hidden=true;
  const volumeLabel=element('label','','Website volume');
  const slider=element('input','');slider.type='range';slider.min='0';slider.max='100';slider.setAttribute('aria-label','Website volume');
  const mute=element('button','','Mute');
  mute.onclick=()=>Sound.setMuted(!Sound.isMuted());
  slider.oninput=()=>{const value=Number(slider.value)/100;Sound.setMuted(false);Sound.setVolume(value);};
  volumePopup.append(volumeLabel,slider,mute);document.body.append(volumePopup);
  Sound.onChange(syncVolume);syncVolume();
  volume.onclick=()=>{volumePopup.hidden=!volumePopup.hidden;syncVolume();};
  function syncVolume(){slider.value=Math.round(Sound.getVolume()*100);mute.textContent=Sound.isMuted()?'Unmute':'Mute';volume.setAttribute('aria-pressed',String(Sound.isMuted()));}
  function tick(){
    clock.textContent=new Date().toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
    date.textContent=new Date().toLocaleDateString();
  }
  tick();setInterval(tick,30000);
  const taskSearch=element('button','modern-task-search');
  taskSearch.type='button';taskSearch.setAttribute('aria-label','Search apps');taskSearch.append(modernIcon('search',19),element('span','','Type here to search'));
  taskSearch.onclick=()=>{showMenu();search.focus();};
  const pinned=element('div','modern-pinned-bar');pinned.setAttribute('aria-label','Pinned apps');
  for(const id of ['projects','github','music']) {
    const b=appButton(id,'modern-pin');b.title=label(id);b.setAttribute('aria-label',label(id));pinned.append(b);
  }
  function openApp(id) {
    Sound.play('click');closeMenu();
    recent=[id,...recent.filter(x=>x!==id)].slice(0,6);
    try{localStorage.setItem('kartik.recent.apps',JSON.stringify(recent));}catch{}
    window.postMessage({kz:'open',id},location.origin);
  }
  function appButton(id,cls,details) {
    const b=element('button',cls);b.type='button';b.dataset.app=id;
    b.append(modernIcon(id==='update'?'settings':id,32),element('span','modern-app-label',label(id)));
    if(details)b.append(element('small','',details));
    b.onclick=()=>openApp(id);return b;
  }
  function drawList(ids,target){
    let initial='';
    for(const id of ids) {
      const next=label(id)[0];
      if(next!==initial){initial=next;target.append(element('div','modern-letter',next));}
      target.append(appButton(id,'modern-list-app'));
    }
  }
  function renderMenu(){
    const version=document.documentElement.dataset.windows, term=search.value.trim().toLowerCase();
    body.replaceChildren();
    menu.dataset.view=allApps?'all':'pinned';
    if(term){
      body.append(element('h2','','Search results'));
      const list=element('div','modern-search-results');
      for(const [id,name] of APPS)if(name.toLowerCase().includes(term)||id.includes(term)||(id==='cmd'&&'terminal'.includes(term)))list.append(appButton(id,'modern-list-app'));
      if(!list.children.length)list.append(element('p','modern-empty','No apps found. Try “resume”, “projects”, or “music”.'));
      body.append(list);return;
    }
    if(version==='10'){
      const rail=element('aside','modern-rail');
      for(const id of ['about','resume','wallpaper','update']){const b=appButton(id,'modern-rail-app');b.title=label(id);rail.append(b);}
      const list=element('div','modern-all-list');
      list.append(element('h2','modern-list-title','Recently added'),appButton('cmd','modern-list-app'),appButton('github','modern-list-app'),appButton('leetcode','modern-list-app'));
      drawList(APPS.map(a=>a[0]).sort((a,b)=>label(a).localeCompare(label(b))),list);
      const tiles=element('div','modern-tiles');
      for(const [heading,ids]of [['Productivity',['resume','projects','notepad','contact']],['Explore',['github','leetcode','music','games']]]){
        tiles.append(element('h2','',heading));
        const group=element('div','modern-tile-group');
        for(const id of ids)group.append(appButton(id,'modern-tile modern-tile-'+id));
        tiles.append(group);
      }
      body.append(rail,list,tiles);
    }else{
      const heading=element('div','modern-section-heading');
      const toggle=element('button','modern-all-toggle',allApps?'‹ Back':'All apps ›');toggle.type='button';
      toggle.onclick=()=>{allApps=!allApps;renderMenu();};
      heading.append(element('h2','',allApps?'All apps':'Pinned'),toggle);body.append(heading);
      if(allApps){const list=element('div','modern-all-list');drawList(APPS.map(a=>a[0]).sort((a,b)=>label(a).localeCompare(label(b))),list);body.append(list);}
      else{
        const grid=element('div','modern-app-grid');
        for(const id of ['resume','projects','github','contact','about','leetcode','music','games','notepad','paint','recycle','update'])grid.append(appButton(id,'modern-grid-app'));
        grid.append(appButton('cmd','modern-grid-app'),appButton('wallpaper','modern-grid-app'));body.append(grid);
        const recommended=element('section','modern-recommended');
        recommended.append(element('h2','','Recommended'));
        const files=element('div','modern-recent-files');
        files.append(appButton('resume','modern-recent-file','Kartik_Sakhuja_Resume.pdf'),appButton('projects','modern-recent-file','Explore my work'));
        for(const id of recent.filter(id=>!['resume','projects'].includes(id)).slice(0,2))files.append(appButton(id,'modern-recent-file','Recently opened'));
        recommended.append(files);body.append(recommended);
      }
    }
  }
  search.oninput=renderMenu;
  function showMenu(){
    if(!isModern())return;
    if(menuOpen)return;
    lastFocus=document.activeElement;menuOpen=true;allApps=false;search.value='';powerMenu.hidden=true;
    renderMenu();menu.hidden=false;document.querySelector('#start')?.setAttribute('aria-expanded','true');
    if(!matchMedia('(pointer:coarse)').matches)search.focus({preventScroll:true});
  }
  function closeMenu(refocus=false){
    menuOpen=false;menu.hidden=true;powerMenu.hidden=true;document.querySelector('#start')?.setAttribute('aria-expanded','false');
    if(refocus&&lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    if(!isModern()||!e.target.closest('#start'))return;
    e.preventDefault();e.stopImmediatePropagation();Sound.play('click');menuOpen?closeMenu():showMenu();
  },true);
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('#modern-start,#start,.modern-task-search'))closeMenu();
    if(!e.target.closest('.modern-volume,.modern-tray-volume'))volumePopup.hidden=true;
  },{passive:true});
  window.addEventListener('keydown',e=>{
    if(!isModern())return;
    if(e.key==='Escape'&&(menuOpen||!volumePopup.hidden)){
      e.preventDefault();e.stopImmediatePropagation();closeMenu(true);volumePopup.hidden=true;
    }else if(e.ctrlKey&&e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();menuOpen?closeMenu():showMenu();
    }else if(menuOpen&&e.key==='Enter'&&e.target===search){
      body.querySelector('button[data-app]')?.click();
    }else if(menuOpen&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)&&e.target!==search){
      const buttons=[...body.querySelectorAll('button[data-app]')];
      const columns=document.documentElement.dataset.windows==='11'&&!allApps&&!search.value?6:1;
      const delta=e.key==='ArrowDown'?columns:e.key==='ArrowUp'?-columns:e.key==='ArrowRight'?1:-1;
      const i=buttons.indexOf(document.activeElement);
      buttons[(i+delta+buttons.length)%buttons.length]?.focus();e.preventDefault();
    }else if(menuOpen&&e.key==='ArrowDown'&&e.target===search){body.querySelector('button[data-app]')?.focus();e.preventDefault();}
  },true);
  function requestPower(command){
    closeMenu();
    if(parent!==window){parent.postMessage({kz:'power',command},location.origin);return;}
    dispatchEvent(new Event('kz-poweroff'));Sound.play('shutdown');
    const cover=element('div','modern-shutdown');
    cover.append(element('h1','',command==='restart'?'Restarting…':'Your portfolio laptop is off'));
    const wake=element('button','','Turn on');wake.type='button';wake.onclick=()=>location.reload();cover.append(wake);document.body.append(cover);
    if(command==='restart')setTimeout(()=>location.reload(),1400);
  }
  function decorate(){
    const bar=document.querySelector('#taskbar');
    if(!bar?.querySelector('.tray'))return;
    if(!bar.contains(tray)){
      const start=bar.querySelector('#start');
      start?.setAttribute('aria-label','Start');start?.setAttribute('aria-controls','modern-start');
      const center=element('div','modern-task-center');
      bar.prepend(center);
      center.append(start,taskSearch,pinned,bar.querySelector('.tasks'));
      bar.append(tray);
    }
    for(const source of document.querySelectorAll('.task[data-app]:not([data-modern]),.kz-win[data-app] .ticon:not([data-modern])')){
      const id=source.dataset.app||source.closest('.kz-win')?.dataset.app;
      source.dataset.modern='1';
      if(source.classList.contains('task'))source.setAttribute('aria-label',source.querySelector('.tt')?.textContent || label(id));
      (source.querySelector('.ticon16')||source).append(modernIcon(id,24));
    }
    for(const b of pinned.children)b.hidden=!!document.querySelector('.task[data-app="'+b.dataset.app+'"]');
  }
  const observer=new MutationObserver(records=>{
    if(records.some(r=>r.removedNodes.length||[...r.addedNodes].some(n=>n.nodeType===1&&!n.closest?.('.modern-glyph,#modern-start'))))decorate();
  });
  observer.observe(document.body,{childList:true,subtree:true});
  decorate();
  function refreshTheme(){
    closeMenu();volumePopup.hidden=true;
    for(const b of document.querySelectorAll('#version-shortcuts button')){
      const id=b.dataset.app||APPS.find(a=>a[1]===b.getAttribute('aria-label'))?.[0];
      if(id)b.replaceChildren(isModern()?modernIcon(id,48):iconImg(id,48),element('span','',id==='update'?'Windows Update':label(id)));
    }
  }
  addEventListener('kz-desktop-version',refreshTheme);
  addEventListener('kz-wallpaper',refreshTheme);
  return {closeMenu};
}
