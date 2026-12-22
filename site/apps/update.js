import {getVersion, setVersion} from '../lib/desktop-theme.js';
export default {
  id:'update', title:'Windows Update · Choose your desktop', icon:'update', size:[690,560], minSize:[330,340], single:true, resizable:true,
  mount(root,ctx) {
    root.innerHTML = '<div class="wu-scroll"><header><span class="wu-symbol">↻</span><p>WINDOWS UPDATE AVAILABLE</p><h1>A different era. Your desktop.</h1><p>Choose the Windows look you feel at home in.</p></header><div class="wu-options"></div><p class="wu-status" role="status"></p><p class="wu-note">These are interactive portfolio themes. You can switch back at any time. Your open apps and music stay with you.</p></div>';
    const status = root.querySelector('.wu-status');
    const personalize=document.createElement('button');
    personalize.className='wu-personalize';personalize.type='button';
    personalize.textContent='Choose wallpapers & Windows sounds →';
    personalize.onclick=()=>ctx.openApp('wallpaper');
    root.querySelector('.wu-note').before(personalize);
    let timer = 0;
    for (const [id,name,copy] of [['xp','Windows XP','The original grassy desktop and blue Luna windows.'],['10','Windows 10','Blue light, a dark taskbar, and clean square windows.'],['11','Windows 11','Soft blue curves, a centered taskbar, and rounded windows.']]) {
      const button = document.createElement('button');
      button.type='button'; button.className='wu-choice'; button.dataset.version=id;
      button.innerHTML = '<span class="wu-preview wu-preview-'+id+'"><i></i><b></b></span><span class="wu-copy"><strong></strong><span></span><em></em></span>';
      button.querySelector('strong').textContent=name;
      button.querySelector('.wu-copy > span').textContent=copy;
      button.onclick=()=>{
        if (getVersion()===id) return;
        ctx.sound('open');
        setVersion(id);
        status.textContent=name+' is ready. Your desktop has been updated.';
        root.classList.add('wu-applied'); clearTimeout(timer);
        timer=setTimeout(()=>root.classList.remove('wu-applied'),600);
      };
      root.querySelector('.wu-options').append(button);
    }
    function sync(){
      for(const b of root.querySelectorAll('.wu-choice')) {
        const active=b.dataset.version===getVersion();
        b.setAttribute('aria-pressed',String(active));
        b.querySelector('em').textContent=active?'Current desktop ✓':'Switch to this version →';
      }
    }
    sync(); addEventListener('kz-desktop-version',sync);
    return {unmount(){clearTimeout(timer);removeEventListener('kz-desktop-version',sync);}};
  },
};
