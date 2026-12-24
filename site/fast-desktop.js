// Software-graphics path: frames recorded from the actual animated voxel world,
// with the original XP window styles, apps and sound engine.
import { iconImg, iconCanvas } from './lib/icons.js';
import { getSite } from './lib/site.js';
import * as Sound from './lib/sound.js';
import './lib/boot.js';
import {installDesktopTheme, getVersion} from './lib/desktop-theme.js';

const q = new URLSearchParams(location.search);
const mobile = innerWidth < 768 || innerWidth / innerHeight < .8;
const room = q.has('room');
const design = mobile ? {w:390,h:844,img:'mobile'} : room ? {w:1280,h:694,img:'room'} : {w:1920,h:1080,img:'wide'};
let timeOfDay = 'day';
try { const saved = localStorage.getItem('kz.tod'); if (['day','sunset','night'].includes(saved)) timeOfDay = saved; } catch {}
const suffix = timeOfDay === 'day' ? '' : `-${timeOfDay}`;
document.documentElement.className = 'kz-fast' + (mobile ? ' kz-mobile' : '');
document.documentElement.dataset.tod = timeOfDay;
document.title = 'Kartik XP · Portfolio';
const style = document.createElement('link'); style.rel='stylesheet'; style.href='/fast-desktop.css'; document.head.append(style);
document.body.insertAdjacentHTML('afterbegin', `<video id="fast-world" poster="/media/world-${design.img}${suffix}.jpg" autoplay muted loop playsinline preload="auto" aria-hidden="true"><source src="/media/world-${design.img}${suffix}.webm" type="video/webm"></video><nav id="fast-icons" aria-label="Desktop icons"></nav><div id="fast-windows"></div><div id="fast-start-menu" hidden><div class="fast-start-head">Kartik Sakhuja</div><div class="fast-start-items"></div></div><div id="fast-volume" hidden><label for="fast-volume-slider">Volume</label><input id="fast-volume-slider" type="range" min="0" max="100"></div><div id="fast-tod" hidden role="group" aria-label="Time of day"><strong>Time of day</strong><label><input type="radio" name="fast-tod" value="day"> Day</label><label><input type="radio" name="fast-tod" value="sunset"> Sunset</label><label><input type="radio" name="fast-tod" value="night"> Night</label></div>`);
const worldVideo = document.getElementById('fast-world');
let renderActive = true;
function syncWorldVideo(){
 if(renderActive && getVersion()==='xp' && document.documentElement.dataset.background!=='picture')worldVideo.play().catch(()=>{});
 else worldVideo.pause();
}
addEventListener('kz-wallpaper',syncWorldVideo);
const standby = window.frameElement?.hasAttribute('data-standby');
if (standby) {
  document.body.hidden = true;
  worldVideo.autoplay = false;
  worldVideo.pause();
}

const placements = mobile ? [
  ['music','Soothing Music',48,43,105,150], ['resume','My Resume',235,53,107,151],
  ['games','Games',51,232,101,140], ['contact','Contact Me',239,227,110,135],
  ['projects','My Projects',18,409,125,160], ['about','About Me',225,455,114,140],
  ['cmd','Command Prompt',141,640,75,105],
  ['leetcode','LeetCode',216,656,115,126],
  ['github','GitHub',138,230,92,120], ['update','Windows Update',141,420,94,125],
  ['recycle','Recycle Bin',12,603,128,135]
] : room ? [
  ['music','Soothing Music',255,76,124,128], ['resume','My Resume',820,0,137,177],
  ['games','Games',1060,0,151,161], ['contact','Contact Me',1103,173,148,120],
  ['projects','My Projects',172,278,148,152], ['about','About Me',957,405,155,159],
  ['cmd','Command Prompt',347,428,133,126],
  ['leetcode','LeetCode',596,420,130,136],
  ['github','GitHub',476,150,120,130], ['update','Windows Update',640,65,130,130],
  ['recycle','Recycle Bin',85,423,215,157]
] : [
  ['music','Soothing Music',348,166,156,166], ['resume','My Resume',1211,62,172,234],
  ['games','Games',1588,80,139,197], ['contact','Contact Me',1638,338,155,142],
  ['projects','My Projects',205,493,166,220], ['about','About Me',1406,675,154,235],
  ['cmd','Command Prompt',485,728,150,158],
  ['leetcode','LeetCode',756,750,154,182],
  ['github','GitHub',710,340,130,140], ['update','Windows Update',940,200,150,150],
  ['recycle','Recycle Bin',219,688,190,275]
];
const iconNav = document.getElementById('fast-icons');
const labels = new Map();
for (const [id,label,x,y,w,h] of placements) {
  const b=document.createElement('button'); b.className='fast-icon'+(id==='resume'?' selected':'')+(['leetcode','github','update','cmd'].includes(id)?' fast-icon-new':''); b.type='button';
  b.setAttribute('aria-label',label); b.title=label;
  Object.assign(b.style,{left:`${x/design.w*100}%`,top:`${y/design.h*100}%`,width:`${w/design.w*100}%`,height:`${h/design.h*100}%`});
  b.innerHTML=`<span class="fast-label"></span>`; b.querySelector('span').textContent=mobile&&id==='cmd'?'CMD':label;
  if(['leetcode','github','update','cmd'].includes(id)) b.prepend(iconImg(id, mobile?52:82));
  b.addEventListener('click',()=>{ Sound.play('click'); open(id); });
  b.addEventListener('dblclick',()=>{ Sound.play('open'); open(id); });
  iconNav.append(b); labels.set(id,b);
}
const layer=document.getElementById('fast-windows');
const windows=new Map(); let active=null, z=10, cascade=0;
const bar=document.getElementById('taskbar');
bar.innerHTML='<button id="start" type="button" aria-haspopup="menu" aria-expanded="false"><span class="sicon"></span><span>start</span></button><div class="tasks" role="list"></div><div class="tray"><button class="tico" type="button" data-t="tod" aria-label="Time of day"></button><span class="tico" data-t="fx"></span><span class="tico" data-t="net"></span><button class="tico" type="button" data-t="vol" aria-label="Volume"></button><span class="clock fast-clock"></span></div>';
bar.querySelector('.sicon').append(iconCanvas('sun',2,{shadow:true}));
for(const [slot,icon] of [['tod',timeOfDay==='night'?'moon':timeOfDay==='sunset'?'sunset':'sun'],['fx','fx'],['net','net']])bar.querySelector(`[data-t="${slot}"]`).append(iconCanvas(icon,2,{shadow:false}));
bar.querySelector('[data-t="vol"]').append(iconCanvas('speaker',2,{shadow:false}));
const tasks=bar.querySelector('.tasks'), start=bar.querySelector('#start'), menu=document.getElementById('fast-start-menu');
const names={welcome:'Welcome to Kartik XP',games:'Games',recycle:'Recycle Bin',wallpaper:'Background & sounds'};
const startIds=['resume','projects','leetcode','github','update','wallpaper','about','contact','music','games','cmd','notepad','paint','recycle'];
for(const id of startIds){const b=document.createElement('button');b.type='button';b.className='fast-start-item';b.append(iconImg(id,26),document.createTextNode(names[id]||labels.get(id)?.title||id));b.onclick=()=>{Sound.play('click');menu.hidden=true;open(id)};menu.querySelector('.fast-start-items').append(b)}
start.onclick=()=>{Sound.play('click');menu.hidden=!menu.hidden;start.setAttribute('aria-expanded',String(!menu.hidden))};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#fast-start-menu,#start')) menu.hidden=true;if(!e.target.closest('#fast-volume,.tray [data-t="vol"]')) document.getElementById('fast-volume').hidden=true;if(!e.target.closest('#fast-tod,.tray [data-t="tod"]'))document.getElementById('fast-tod').hidden=true});
const clock=bar.querySelector('.clock'); function tick(){clock.textContent=new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})} tick();setInterval(tick,30000);
const volume=document.getElementById('fast-volume'), slider=document.getElementById('fast-volume-slider');
function syncVolume(){slider.value=String(Math.round(Sound.getVolume()*100));bar.querySelector('[data-t="vol"]').classList.toggle('dim',Sound.isMuted())} Sound.onChange(syncVolume);syncVolume();
bar.querySelector('[data-t="vol"]').onclick=()=>{Sound.play('click');volume.hidden=!volume.hidden;syncVolume()};
slider.oninput=()=>{const value=Number(slider.value)/100;Sound.setMuted(false);Sound.setVolume(value)};
const todMenu=document.getElementById('fast-tod'), todButton=bar.querySelector('[data-t="tod"]');
todMenu.querySelector(`[value="${timeOfDay}"]`).checked=true;
todButton.onclick=()=>{Sound.play('click');todMenu.hidden=!todMenu.hidden};
todMenu.onchange=e=>{
  const next=e.target.value;if(!['day','sunset','night'].includes(next))return;
  Sound.play('click');timeOfDay=next;document.documentElement.dataset.tod=next;
  try{localStorage.setItem('kz.tod',next)}catch{}
  const tag=next==='day'?'':`-${next}`;
  worldVideo.poster=`/media/world-${design.img}${tag}.jpg`;
  worldVideo.querySelector('source').src=`/media/world-${design.img}${tag}.webm`;
  worldVideo.load();worldVideo.play().catch(()=>{});
  todButton.replaceChildren(iconCanvas(next==='night'?'moon':next==='sunset'?'sunset':'sun',2,{shadow:false}));
  todMenu.hidden=true;
};

function activate(win){
  if(active&&active!==win) active.el.classList.add('inactive');
  active=win;
  win.el.classList.remove('inactive');
  win.el.style.zIndex=String(++z);
  for(const w of windows.values())w.task?.classList.toggle('active',w===win&&w.visible);
  if(win.id==='cmd' && !win.root.contains(document.activeElement)) win.instance?.onFocus?.();
}
function modernMotion(win, closing, done) {
  win.motion?.cancel();
  if(getVersion()==='xp'||matchMedia('(prefers-reduced-motion: reduce)').matches){done?.();return;}
  const rect=win.el.getBoundingClientRect(),task=win.task?.getBoundingClientRect();
  const x=task?task.left+task.width/2-rect.left-rect.width/2:0;
  const y=task?task.top-rect.top:25;
  const frames=closing?[{opacity:1,transform:'none'},{opacity:0,transform:'translate('+x+'px,'+y+'px) scale(.15)'}]:[{opacity:0,transform:'translateY(14px) scale(.95)'},{opacity:1,transform:'none'}];
  const animation=win.el.animate(frames,{duration:closing?170:200,easing:'cubic-bezier(.2,.8,.2,1)'});
  win.motion=animation;
  animation.finished.then(()=>{if(win.motion===animation){win.motion=null;done?.();}}).catch(()=>{});
}
function minimize(win){
  Sound.play('minimize');win.visible=false;win.task?.classList.remove('active');
  modernMotion(win,true,()=>{win.el.hidden=true;});
}
function restore(win){
  win.motion?.cancel();win.visible=true;win.el.hidden=false;activate(win);modernMotion(win,false);
}
function close(win){
  Sound.play('close');
  if(win.id==='music'){win.visible=false;win.task?.classList.remove('active');modernMotion(win,true,()=>{win.el.hidden=true;});return;}
  modernMotion(win,true,()=>{win.instance?.unmount?.();win.el.remove();win.task?.remove();windows.delete(win.id);if(active===win)active=null;});
}
function makeTask(win){const b=document.createElement('button');b.type='button';b.className='task';b.dataset.app=win.id;b.setAttribute('role','listitem');const ico=document.createElement('span');ico.className='ticon16';ico.append(iconCanvas(win.def.icon||win.id,2,{shadow:true}));const title=document.createElement('span');title.className='tt';title.textContent=win.def.title||win.id;b.append(ico,title);b.onclick=()=>{if(!win.visible){Sound.play('restore');restore(win)}else if(active===win){minimize(win)}else{Sound.play('click');activate(win)}};tasks.append(b);win.task=b;}
function drag(win, tb) {
  tb.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('.caps') || mobile) return;
    activate(win);
    const el = win.el, rect = el.getBoundingClientRect();
    const dx = e.clientX - rect.left, dy = e.clientY - rect.top;
    const left = el.offsetLeft, top = el.offsetTop;
    let x = left, y = top;
    tb.setPointerCapture(e.pointerId);
    el.classList.add('dragging');
    const move = ev => {
      if (ev.pointerId !== e.pointerId) return;
      x = Math.max(0, Math.min(innerWidth - 80, ev.clientX - dx));
      y = Math.max(0, Math.min(innerHeight - 75, ev.clientY - dy));
      // Translate the window during the drag, laying out its contents only on drop.
      el.style.translate = `${x - left}px ${y - top}px`;
    };
    tb.addEventListener('pointermove', move);
    tb.addEventListener('lostpointercapture', () => {
      tb.removeEventListener('pointermove', move);
      el.style.translate = '';
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.classList.remove('dragging');
    }, { once: true });
  });
}
const loadedCSS=new Set();
function loadCSS(id){if(loadedCSS.has(id))return;loadedCSS.add(id);const l=document.createElement('link');l.rel='stylesheet';l.href=`/apps/${id}.css`;document.head.append(l)}
function welcomeDef(){return {id:'welcome',title:'Welcome to Kartik XP',icon:'about',size:[460,193],dialog:true,mount(root,ctx){root.innerHTML='<div class="body"><div class="msg"><span class="bigicon"></span><div class="msgtext"><p class="lead">Hi, I’m Kartik — I build AI, full-stack &amp; cloud projects.<br>Want to see my résumé?</p><p class="role"><b>Kartik Sakhuja</b> ("Kartik")<br>AI &amp; Computer Vision · Full-Stack Development · Cloud &amp; Data</p></div></div><div class="row"><label class="chk" role="checkbox" tabindex="0"><span class="box"></span>Show this at startup</label><div class="btns"><button class="xpbtn default">Open résumé</button><button class="xpbtn">Show me projects</button></div></div></div>';root.querySelector('.bigicon').append(iconCanvas('resume',3,{shadow:true,bevel:true}));const chk=root.querySelector('.chk');function sync(){chk.classList.toggle('off',localStorage.getItem('kz.welcome')==='0')}sync();chk.onclick=()=>{localStorage.setItem('kz.welcome',localStorage.getItem('kz.welcome')==='0'?'1':'0');sync()};const bs=root.querySelectorAll('.xpbtn');bs[0].onclick=()=>ctx.openApp('resume');bs[1].onclick=()=>ctx.openApp('projects');return {}}}}
function gamesDef(){return {id:'games',title:'Games',icon:'games',size:[470,350],mount(root,ctx){root.classList.add('kz-explorer');const ids=['mines','solitaire','pinball','snake','reversi','typer','inbox'];const names=['Mines','Solitaire','Pinball','Snake','Reversi','Type Racer','Inbox'];const view=document.createElement('div');view.className='kz-ex-view';ids.forEach((id,i)=>{const b=document.createElement('button');b.className='kz-ex-item';b.append(iconImg(id,40),document.createTextNode(names[i]));b.onclick=()=>ctx.openApp(id);view.append(b)});root.append(view);return {}}}}
async function open(id,args=null){
  if(id==='bin')id='recycle';
  if(parent!==window)parent.postMessage({kz:'app',id:id==='browser'&&args?.projectId?'project:'+args.projectId:id},location.origin);
  const old=windows.get(id);
  if(old){
    if(args?.projectId) old.instance?.onArgs?.(args);
    Sound.play('restore');restore(old);return old;
  }
  let def;
  try { def=id==='welcome'?welcomeDef():id==='games'?gamesDef():(await import(`./apps/${id}.js`)).default; if(!def||typeof def.mount!=='function')throw Error('Program unavailable'); if(id!=='welcome'&&id!=='games'&&def.css!==false)loadCSS(id); }
  catch(e){console.error(e);return null}
  if(id!=='welcome')Sound.play('open');
  const win={id,def,args,visible:true,instance:null,task:null};
  const el=document.createElement('div');el.className='fast-window kz-win'+(def.dialog?' dialog':'');el.dataset.app=id;el.setAttribute('role','dialog');el.setAttribute('aria-label',def.title||id);
  const [cw,ch]=def.size==='auto'?[460,160]:Array.isArray(def.size)?def.size:[480,360];
  const w=Math.min(cw+8,innerWidth-16),h=Math.min(ch+38,innerHeight-54),off=(cascade++%6)*23;
  Object.assign(el.style,{width:w+'px',height:h+'px',left:Math.max(4,Math.round((innerWidth-w)/2-30+off))+'px',top:Math.max(4,Math.round((innerHeight-40-h)/2-25+off))+'px'});
  el.innerHTML='<div class="xpwin kz-face"><div class="titlebar"><span class="ticon"></span><span class="title"></span><div class="caps"><button class="cap min" aria-label="Minimise" title="Minimise"></button><button class="cap max" aria-label="Maximise" title="Maximise"></button><button class="cap close" aria-label="Close" title="Close"></button></div></div><div class="kz-client"><div class="app-root"></div></div></div>';
  el.querySelector('.app-root').classList.add('app-'+id);
  el.querySelector('.ticon').append(iconImg(def.icon||id,18));const title=el.querySelector('.title');title.textContent=def.title||id;
  win.el=el;win.root=el.querySelector('.app-root');win.max=false;layer.append(el);windows.set(id,win);makeTask(win);activate(win);drag(win,el.querySelector('.titlebar'));
  el.addEventListener('pointerdown',()=>activate(win));
  el.querySelector('.cap.close').onclick=()=>close(win);
  el.querySelector('.cap.min').onclick=()=>minimize(win);
  function maximize(){if(!win.max){win.prev={left:el.style.left,top:el.style.top,width:el.style.width,height:el.style.height};Object.assign(el.style,{left:'4px',top:'4px',width:'calc(100vw - 8px)',height:'calc(100vh - 48px)'});win.max=true}else{Object.assign(el.style,win.prev);win.max=false}el.classList.toggle('max',win.max);win.instance?.onResize?.(el.clientWidth-8,el.clientHeight-38)}
  el.querySelector('.cap.max').onclick=maximize;el.querySelector('.titlebar').ondblclick=e=>{if(!e.target.closest('.caps'))maximize()};
  const ctx={args,openApp:(app,a)=>open(app,a),setTitle:t=>{title.textContent=t;win.task.querySelector('.tt').textContent=t},close:()=>close(win),toggleMaximize:maximize,isMaximized:()=>win.max,setStatus:s=>{if(!win.status){win.status=document.createElement('div');win.status.className='xp-statusbar kz-status';win.status.innerHTML='<span class="xp-status-cell"></span>';el.querySelector('.kz-face').append(win.status)}win.status.firstChild.textContent=s},site:getSite(),icon:(key,px=16)=>iconImg(key,px),sound:name=>Sound.play(name),isMobile:mobile,shield:()=>{},resize:(ww,hh)=>{if(!win.max&&!mobile){el.style.width=Math.min(innerWidth-16,ww+8)+'px';el.style.height=Math.min(innerHeight-54,hh+38)+'px'}}};
  try{win.instance=await def.mount(win.root,ctx)||{};el.classList.toggle('max',win.max);win.instance?.onResize?.(el.clientWidth-8,el.clientHeight-38)}catch(e){console.error(e);win.root.textContent='This program could not open.'}
  return win;
}
addEventListener('message', e => {
  if (e.origin !== location.origin || (e.source !== parent && e.source !== window) || !e.data) return;
  if (e.data.kz === 'open') open(e.data.id, e.data.args);
  if (e.data.kz === 'render-active') {
    renderActive=!!e.data.active;syncWorldVideo();
  }
  if (e.data.kz === 'music-control') {
    if (e.data.command === 'mute') Sound.setMuted(!Sound.isMuted());
    else window.dispatchEvent(new CustomEvent('kz-music-command', { detail: e.data.command }));
  }
});
addEventListener('kz-poweroff',()=>{worldVideo.pause();for(const w of windows.values()){w.instance?.unmount?.()}windows.clear()});
addEventListener('keydown',e=>{if(e.key==='Escape'){menu.hidden=true;volume.hidden=true;todMenu.hidden=true}});
// Build the icon canvases and Start menu during standby. Begin the visible
// sequence only when the visitor actually opens the laptop.
if (standby) {
  await new Promise(resolve => addEventListener('kz-start', resolve, { once: true }));
  document.body.hidden = false;
}
document.documentElement.classList.add('kz-fast-booting');
if (getVersion() === 'xp') worldVideo.play().catch(() => {});
setTimeout(() => document.documentElement.classList.remove('kz-fast-booting'), 850);
installDesktopTheme();
addEventListener('kz-desktop-version', syncWorldVideo);
if(getVersion()!=='xp')worldVideo.pause();
const initial=q.get('open');if(initial)open(initial);else if(localStorage.getItem('kz.welcome')!=='0')open('welcome');
window.__kzReady=true;
if(parent!==window)parent.postMessage({kz:'ready'},location.origin);
