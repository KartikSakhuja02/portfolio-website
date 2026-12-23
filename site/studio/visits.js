// Recruiter links and anonymous visitor events for the current studio entrance.
export function installVisits({enter, setTarget, isInside, desktopWindow}) {
  const params=new URLSearchParams(location.search);
  const slug=((location.pathname.match(/^\/hi\/([a-z0-9-]{1,40})\/?$/i)||[])[1]||params.get('for')||'').toLowerCase();
  const started=performance.now(),apps=new Set();
  const sid=Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  let zoomed=false,opened=false,lastEnd=-Infinity,hits=0;
  const track=!navigator.webdriver&&!params.has('notrack')&&!params.has('shot');
  function hit(ev){
    if(!track||hits>=8||(ev!=='open'&&!opened))return;
    if(ev==='open'){if(opened)return;opened=true;}
    if(ev==='end'){if(performance.now()-lastEnd<15000)return;lastEnd=performance.now();}
    hits++;
    const body=JSON.stringify({sid,ev,link:slug||undefined,dev:innerWidth<680?'phone':'desktop',w:innerWidth,h:innerHeight,ref:document.referrer||undefined,zoomed,secs:Math.round((performance.now()-started)/1000),apps:[...apps].slice(0,20)});
    try{
      if(ev==='end'&&navigator.sendBeacon)navigator.sendBeacon('/api/hit',body);
      else fetch('/api/hit',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true}).catch(()=>{});
    }catch{}
  }
  const photo=document.querySelector('.room-photo');
  if(photo.complete)hit('open');else photo.addEventListener('load',()=>hit('open'),{once:true});
  addEventListener('pagehide',()=>hit('end'));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hit('end');});
  addEventListener('message',e=>{
    if(e.origin===location.origin&&e.source===desktopWindow()&&e.data?.kz==='app'&&typeof e.data.id==='string')apps.add(e.data.id.slice(0,80));
  });
  if(slug)fetch('/api/link?s='+encodeURIComponent(slug)).then(r=>r.ok?r.json():null).then(link=>{
    if(!link?.ok)return;
    const hint=document.querySelector('.invitation-hint');
    hint.textContent=link.note||(link.company?'Hi '+link.company+'. Click the laptop to explore.':hint.textContent);
    if(link.open){
      const project=/^project:(.+)$/.exec(link.open);
      const target=project?{id:'browser',args:{projectId:project[1]}}:{id:link.open};
      setTarget(target);
      if(isInside())enter(target);
    }
  }).catch(()=>{});
  return {entered(){if(!zoomed){zoomed=true;hit('update');}}};
}
