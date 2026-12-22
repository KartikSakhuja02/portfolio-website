const PREFIX='kartik.wallpaper.';
let catalogPromise, installed=false, generation=0;
const version=()=>document.documentElement.dataset.windows||'xp';
export function wallpaperCatalog(){
  return catalogPromise ||= fetch('/data/windows-wallpapers.json').then(r=>{if(!r.ok)throw Error('Wallpaper gallery unavailable');return r.json();}).then(d=>d.items);
}
export function wallpaperChoice(){
  try{return localStorage.getItem(PREFIX+version())||'default';}catch{return 'default';}
}
export function wallpaperFit(){
  try{return localStorage.getItem(PREFIX+'fit.'+version())||'fill';}catch{return 'fill';}
}
export async function setWallpaperFit(fit){
  if(!['fill','fit','stretch','tile','center'].includes(fit))return;
  localStorage.setItem(PREFIX+'fit.'+version(),fit);await applyWallpaper();
}
export async function setWallpaper(id,customData){
  if(customData)localStorage.setItem(PREFIX+'custom.'+version(),customData);
  localStorage.setItem(PREFIX+version(),id);
  await applyWallpaper();
}
export async function applyWallpaper(){
  const token=++generation, v=version(), choice=wallpaperChoice();
  const el=document.getElementById('version-wallpaper');
  if(!el)return;
  let url='';
  if(choice==='custom'){
    try{url=localStorage.getItem(PREFIX+'custom.'+v)||'';}catch{}
  }else if(choice!=='animated'&&!(choice==='default'&&v==='xp')){
    try{
      const catalog=await wallpaperCatalog();
      const defaultPath=v==='11'?'Wallpapers/Windows 11/Desktop/Windows/img0.jpg':'Wallpapers/Windows 10/Desktop/Windows/img0.jpg';
      url=catalog.find(w=>choice==='default'?w.sourcePath===defaultPath:w.id===choice)?.url||'';
    }catch{}
  }
  if(token!==generation)return;
  if(url){
    const image=new Image();image.src=url;
    try{await image.decode();}catch{return;}
    if(token!==generation)return;
  }
  el.style.backgroundImage=url?'url('+JSON.stringify(url)+')':'';
  const fit=wallpaperFit();
  el.style.backgroundSize=({fill:'cover',fit:'contain',stretch:'100% 100%',tile:'auto',center:'auto'})[fit]||'cover';
  el.style.backgroundRepeat=fit==='tile'?'repeat':'no-repeat';
  el.style.backgroundPosition=fit==='tile'?'top left':'center';
  document.documentElement.dataset.background=url?'picture':'animated';
  dispatchEvent(new CustomEvent('kz-wallpaper',{detail:{picture:!!url,choice}}));
}
export function installBackground(){
  if(installed)return;installed=true;
  const css=document.createElement('link');css.rel='stylesheet';css.href='/background.css';document.head.append(css);
  const menu=document.createElement('div');menu.className='background-context';menu.hidden=true;menu.setAttribute('role','menu');
  const button=document.createElement('button');button.type='button';button.textContent='Personalize background & sounds';button.setAttribute('role','menuitem');
  button.onclick=()=>{menu.hidden=true;window.postMessage({kz:'open',id:'wallpaper'},location.origin);};
  menu.append(button);document.body.append(menu);
  addEventListener('contextmenu',e=>{
    if(!e.target.matches('#version-wallpaper,#version-shortcuts,#fast-world,#fast-icons,#gl,body'))return;
    e.preventDefault();e.stopImmediatePropagation();menu.hidden=false;
    menu.style.left=Math.max(5,Math.min(innerWidth-275,e.clientX))+'px';
    menu.style.top=Math.max(5,Math.min(innerHeight-100,e.clientY))+'px';
    button.focus({preventScroll:true});
  },true);
  addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true;},{passive:true});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){menu.hidden=true;e.stopImmediatePropagation();}},true);
  addEventListener('kz-desktop-version',applyWallpaper);
  addEventListener('storage',e=>{if(e.key?.startsWith(PREFIX))applyWallpaper();});
  applyWallpaper();
}
