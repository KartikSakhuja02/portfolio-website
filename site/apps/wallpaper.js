import {wallpaperCatalog,wallpaperChoice,setWallpaper,wallpaperFit,setWallpaperFit} from '../lib/background.js';
import * as Sound from '../lib/sound.js';
export default {
  id:'wallpaper',title:'Personalization · Background & sounds',icon:'paint',size:[900,700],minSize:[350,360],single:true,resizable:true,
  mount(root){
    let alive=true,items=[],limit=24,busy=false;
    root.innerHTML='<div class="wp-scroll"><header><p>PERSONALIZATION</p><h1>Make this desktop yours.</h1><span>Choose a Windows wallpaper from any era. Each desktop version remembers your choice.</span></header><section class="wp-sound"><div><h2>Windows sounds</h2><p class="wp-sound-label"></p></div><div class="wp-sound-buttons"><button data-sound="startup">▶ Preview startup</button><button data-sound="shutdown">▶ Preview shutdown</button></div><label><input type="checkbox" class="wp-shutdown"> Play archived shutdown sound</label><small>Windows 10 and 11 do not play a shutdown sound by default. This option uses their archived sound file. Both versions share that file.</small></section><div class="wp-toolbar"><label>Windows version<select aria-label="Wallpaper Windows version"><option value="">All versions</option></select></label><label>Find a wallpaper<input type="search" placeholder="Bliss, Bloom, flowers…" aria-label="Find a wallpaper"></label><label class="wp-upload">Choose your own image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif"></label></div><div class="wp-actions"><button class="wp-default">Use this version’s default</button><button class="wp-animated">Original animated XP desktop</button></div><p class="wp-status" role="status">Loading wallpapers…</p><div class="wp-grid" role="group" aria-label="Wallpapers"></div><button class="wp-more" hidden>Show more wallpapers</button><p class="wp-credit">Original Windows artwork © Microsoft and its photographers. <a href="/media/windows/CREDITS.md" target="_blank" rel="noopener">Sources and collection details ↗</a></p></div>';
    const grid=root.querySelector('.wp-grid'),status=root.querySelector('.wp-status'),filter=root.querySelector('select'),search=root.querySelector('[type=search]'),more=root.querySelector('.wp-more');
    const checkbox=root.querySelector('.wp-shutdown');
    const fitLabel=document.createElement('label');fitLabel.textContent='Choose a fit';
    const fit=document.createElement('select');fit.setAttribute('aria-label','Wallpaper fit');
    for(const [value,title] of [['fill','Fill'],['fit','Fit'],['stretch','Stretch'],['tile','Tile'],['center','Center']]){
      const option=document.createElement('option');option.value=value;option.textContent=title;fit.append(option);
    }
    fit.value=wallpaperFit();fitLabel.append(fit);root.querySelector('.wp-toolbar').append(fitLabel);
    fit.onchange=()=>setWallpaperFit(fit.value).catch(()=>{status.textContent='This fit setting could not be saved.';});
    function syncSound(){
      const v=document.documentElement.dataset.windows||'xp';
      root.querySelector('.wp-sound-label').textContent=v==='xp'?'Windows XP · original startup and shutdown':v==='11'?'Windows 11 · original startup chime':'Windows 10 · original legacy startup chime';
      checkbox.checked=Sound.shutdownEnabled();
      root.querySelector('.wp-animated').hidden=v!=='xp';
    }
    syncSound();
    checkbox.onchange=()=>Sound.setShutdownEnabled(checkbox.checked);
    for(const b of root.querySelectorAll('[data-sound]'))b.onclick=()=>{Sound.unlock();Sound.stop();Sound.play(b.dataset.sound,{preview:true});};
    async function choose(id,data){
      if(busy)return;busy=true;
      status.textContent='Applying wallpaper…';
      try{await setWallpaper(id,data);if(!alive)return;render();status.textContent='Wallpaper applied and saved in this browser.';}
      catch{if(alive)status.textContent='Could not save this image. Try a smaller image or allow browser storage.';}
      finally{busy=false;}
    }
    function render(){
      if(!alive)return;
      const term=search.value.toLowerCase().trim();
      const matches=items.filter(w=>(!filter.value||w.version===filter.value)&&(!term||(w.name+' '+w.category+' '+w.version).toLowerCase().includes(term)));
      const selected=wallpaperChoice();
      grid.replaceChildren();
      for(const w of matches.slice(0,limit)){
        const button=document.createElement('button');button.type='button';button.className='wp-card';button.dataset.wallpaper=w.id;
        button.setAttribute('aria-pressed',String(selected===w.id));
        const img=document.createElement('img');img.src=w.thumb;img.alt='';img.loading='lazy';img.decoding='async';img.width=320;img.height=180;
        const name=document.createElement('strong');name.textContent=w.name;
        const detail=document.createElement('span');detail.textContent=w.version+' · '+w.category;
        button.append(img,name,detail);button.onclick=()=>choose(w.id);grid.append(button);
      }
      more.hidden=matches.length<=limit;
      status.textContent=matches.length+' wallpapers · showing '+Math.min(limit,matches.length);
      if(!matches.length)status.textContent='No wallpapers match your search.';
    }
    filter.onchange=search.oninput=()=>{limit=24;render();};
    more.onclick=()=>{limit+=24;render();};
    root.querySelector('.wp-default').onclick=()=>choose('default');
    root.querySelector('.wp-animated').onclick=()=>choose('animated');
    root.querySelector('[type=file]').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      if(file.size>20*1024*1024){status.textContent='Choose an image smaller than 20 MB.';return;}
      let bitmap;
      try{
        bitmap=await createImageBitmap(file);
        const scale=Math.min(1,1600/bitmap.width,1000/bitmap.height);
        const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
        await choose('custom',canvas.toDataURL('image/jpeg',.85));
      }catch{status.textContent='This image could not be read. Try JPG, PNG, or WebP.';}
      finally{bitmap?.close();e.target.value='';}
    };
    const change=()=>{syncSound();fit.value=wallpaperFit();render();};
    addEventListener('kz-desktop-version',change);
    wallpaperCatalog().then(data=>{
      if(!alive)return;items=data;
      for(const v of [...new Set(items.map(w=>w.version))]){
        const option=document.createElement('option');option.value=option.textContent=v;filter.append(option);
      }
      const activeVersion={xp:'Windows XP','10':'Windows 10','11':'Windows 11'}[document.documentElement.dataset.windows||'xp'];
      if(items.some(w=>w.version===activeVersion))filter.value=activeVersion;
      render();
    }).catch(()=>{if(alive)status.textContent='The wallpaper gallery could not load. You can still choose your own image.';});
    return {unmount(){alive=false;removeEventListener('kz-desktop-version',change);Sound.stop();}};
  },
};
