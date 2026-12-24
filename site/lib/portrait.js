// Cached halftone print with a soft, temporary colour brush. No WebGL required.
export function createPortrait({size=240}={}) {
  const canvas=document.createElement('canvas');
  canvas.className='portrait-reveal';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Photograph of Kartik Sakhuja. Move over the portrait to reveal its colours.');
  canvas.style.cssText='display:block;width:100%;height:100%;object-fit:contain;touch-action:pan-y';
  const n=Math.round(size*Math.min(devicePixelRatio||1,1.5));
  canvas.width=canvas.height=n;
  const g=canvas.getContext('2d');
  const layer=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c;};
  const print=layer(),photo=layer(),mask=layer(),colour=layer();
  const p=print.getContext('2d'),m=mask.getContext('2d'),c=colour.getContext('2d');
  const image=new Image();
  let ready=false,disposed=false,raf=0,previous=0,points=[],visible=true;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(now){
    raf=0;
    if(disposed||!ready||!visible||document.hidden)return;
    if(previous&&now-previous<30){raf=requestAnimationFrame(draw);return;}
    previous=now;
    points=points.filter(pt=>now-pt.t<1450);
    g.drawImage(print,0,0);
    if(points.length){
      m.clearRect(0,0,n,n);
      for(const pt of points){
        const age=now-pt.t,alpha=Math.min(1,(1450-age)/850),r=n*.29*Math.min(1,.6+age/350);
        const brush=m.createRadialGradient(pt.x,pt.y,r*.12,pt.x,pt.y,r);
        brush.addColorStop(0,`rgba(255,255,255,${alpha})`);brush.addColorStop(.6,`rgba(255,255,255,${alpha*.85})`);brush.addColorStop(1,'rgba(255,255,255,0)');
        m.fillStyle=brush;m.fillRect(pt.x-r,pt.y-r,r*2,r*2);
      }
      c.clearRect(0,0,n,n);c.globalCompositeOperation='source-over';c.drawImage(photo,0,0);
      c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);g.drawImage(colour,0,0);
      raf=requestAnimationFrame(draw);
    }
  }
  function schedule(){if(!raf&&!disposed&&visible&&!document.hidden)raf=requestAnimationFrame(draw);}
  function reveal(x=.5,y=.5){
    if(!ready||disposed)return;
    if(reduced.matches){g.drawImage(photo,0,0);return;}
    points.push({x:x*n,y:y*n,t:performance.now()});if(points.length>48)points.shift();schedule();
  }
  function move(e){const r=canvas.getBoundingClientRect();if(r.width&&r.height)reveal((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);}
  function leave(){if(reduced.matches&&ready)g.drawImage(print,0,0);}
  function visibility(){if(document.hidden){cancelAnimationFrame(raf);raf=0;points=[];}else schedule();}
  canvas.addEventListener('pointermove',move,{passive:true});canvas.addEventListener('pointerdown',move,{passive:true});canvas.addEventListener('pointerleave',leave);
  document.addEventListener('visibilitychange',visibility);
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();else{cancelAnimationFrame(raf);raf=0;points=[];}});observer.observe(canvas);
  image.onload=()=>{
    if(disposed)return;
    const q=photo.getContext('2d'),side=Math.min(image.width,image.height);
    q.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,n,n);
    const data=q.getImageData(0,0,n,n).data;
    p.fillStyle='#161514';p.fillRect(0,0,n,n);p.fillStyle='#eee8dd';
    const step=n/64;
    for(let y=step/2;y<n;y+=step)for(let x=step/2;x<n;x+=step){
      const i=(Math.floor(y)*n+Math.floor(x))*4;
      const light=(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)/255;
      p.beginPath();p.arc(x,y,step*.47*Math.sqrt(light),0,Math.PI*2);p.fill();
    }
    ready=true;g.drawImage(print,0,0);
  };
  image.onerror=()=>{canvas.setAttribute('aria-label','Kartik Sakhuja');g.fillStyle='#39332b';g.fillRect(0,0,n,n);g.fillStyle='#fff2d9';g.font=`${n*.3}px Georgia`;g.textAlign='center';g.fillText('KS',n/2,n*.6);};
  image.src='/media/profile/kartik.jpg';
  return {element:canvas,reveal,dispose(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();image.onload=image.onerror=null;canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerdown',move);canvas.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',visibility);points=[];}};
}
