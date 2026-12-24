import * as T from 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';

// The same room photograph is projected onto a continuous, shallow depth surface.
// This supports a restrained perspective approach without inventing another room
// or claiming to reconstruct the surfaces hidden from the source camera.
const W=1672,H=941,C=1400;
const V=(x,y,z)=>new T.Vector3(x,y,z);
const smooth=(a,b,x)=>{const t=T.MathUtils.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
function depthAt(x,y) {
  const desk=smooth(485,720,y)*(45+Math.max(0,y-500)*.23);
  const bump=(cx,cy,rx,ry,height)=>height*Math.exp(-(((x-cx)/rx)**8)-(((y-cy)/ry)**8));
  return desk+bump(835,425,300,190,55)+bump(820,745,380,130,45)+bump(1290,582,80,35,14)+bump(1510,585,100,85,35)+bump(323,455,115,140,35);
}
function point(x,y,extra=0){const z=depthAt(x,y)+extra;return V((x-W/2)*(C-z)/C,(H/2-y)*(C-z)/C,z);}
const ITEMS={board:{x:1280,y:584,zoom:3.05,title:'Raspberry Pi'},books:{x:325,y:455,zoom:1.95,title:'The bookshelf'},notebook:{x:1430,y:745,zoom:2.65,title:'The rough book'},coffee:{x:1512,y:585,zoom:2.6,title:'Coffee break'}};
export async function createDesk3D() {
  const probe=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true,powerPreference:'high-performance'});
  const ext=probe?.getExtension('WEBGL_debug_renderer_info');
  const name=probe&&String(ext?probe.getParameter(ext.UNMASKED_RENDERER_WEBGL):probe.getParameter(probe.RENDERER));
  const software=!probe||/swiftshader|llvmpipe|softpipe|software rasterizer/i.test(name);
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  const renderer=new T.WebGLRenderer({antialias:!software,alpha:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,software?0.75:1.75));renderer.outputColorSpace=T.SRGBColorSpace;
  const loader=new T.TextureLoader();
  const [photo,desktop]=await Promise.all([loader.loadAsync('/studio/kartik-room.webp'),loader.loadAsync('/studio/desktop-preview.jpg')]);
  for(const t of [photo,desktop]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(40,1,1,5000);
  const geometry=new T.PlaneGeometry(W,H,software?80:280,software?45:160),positions=geometry.attributes.position,uv=geometry.attributes.uv;
  // Extend beyond the source bounds with clamped texture sampling, so a small
  // perspective change cannot reveal a floating rectangular photograph edge.
  for(let i=0;i<positions.count;i++){const u=(uv.getX(i)-.5)*1.5+.5,v=(uv.getY(i)-.5)*1.5+.5;uv.setXY(i,u,v);const p=point(u*W,(1-v)*H);positions.setXYZ(i,p.x,p.y,p.z);}
  geometry.computeVertexNormals();
  const material=new T.MeshBasicMaterial({map:photo,side:T.DoubleSide});
  const desktopPower={value:document.body.classList.contains('laptop-off')?0:1};
  addEventListener('kz-laptop-power',event=>{desktopPower.value=event.detail?1:0;});
  material.onBeforeCompile=shader=>{
    shader.uniforms.desktopPhoto={value:desktop};
    shader.uniforms.desktopPower=desktopPower;
    shader.fragmentShader='uniform sampler2D desktopPhoto;\nuniform float desktopPower;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      vec2 pixel = vec2(vMapUv.x * 1672.0, (1.0 - vMapUv.y) * 941.0);
      if(pixel.x > 548.0 && pixel.x < 1118.0 && pixel.y > 244.0 && pixel.y < 553.0) {
        diffuseColor *= vec4(1.0);
        diffuseColor.rgb = mix(vec3(.003,.005,.007),texture2D(desktopPhoto, vec2((pixel.x-548.0)/570.0, 1.0-(pixel.y-244.0)/309.0)).rgb,desktopPower);
      }
    `);
  };
  const surface=new T.Mesh(geometry,material);scene.add(surface);
  // Anchor the new decorations to the same coordinates as their room hotspots.
  function decorate(canvas,x,y,width,height,z) {
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
    mesh.position.copy(point(x+width/2,y+height/2,z));
    mesh.scale.setScalar(1-mesh.position.z/C);
    scene.add(mesh);
    return map;
  }
  const clock=document.getElementById('wall-clock');
  const dial=clock.querySelector('canvas');
  const clockMap=decorate(dial,clock.offsetLeft,clock.offsetTop,clock.offsetWidth,clock.offsetHeight,3);
  dial.addEventListener('tick',()=>{
    clockMap.needsUpdate=true;
    if(current==='books')requestRender();
  });
  const cup=document.querySelector('#trophy img');
  if(cup.complete && cup.naturalWidth){
    const plaque=document.createElement('canvas');
    plaque.width=264;plaque.height=212;
    const g=plaque.getContext('2d');g.scale(2,2);
    g.shadowColor='#2d130784';g.shadowBlur=6;g.shadowOffsetX=6;g.shadowOffsetY=8;
    g.drawImage(cup,27.5,0,75,89);
    const wood=g.createLinearGradient(0,88,0,99);
    wood.addColorStop(0,'#bb733a');wood.addColorStop(.3,'#482512');wood.addColorStop(1,'#683416');
    g.fillStyle=wood;g.fillRect(4,88,121,11);
    // Clear the 35-unit book spines even at the shelf's bottom edge.
    decorate(plaque,300,252,132,106,39);
  }
  // Carry the wall photograph into desk close-ups as part of the same room.
  const portrait=document.querySelector('#portrait-frame canvas');
  if(portrait){
    const frameCanvas=document.createElement('canvas');frameCanvas.width=302;frameCanvas.height=334;
    const g=frameCanvas.getContext('2d');g.scale(2,2);
    const wood=g.createLinearGradient(0,0,151,167);wood.addColorStop(0,'#ae7543');wood.addColorStop(.2,'#613d24');wood.addColorStop(.5,'#85512d');wood.addColorStop(1,'#3b2519');
    g.fillStyle=wood;g.fillRect(0,0,151,167);g.strokeStyle='#c18d5a';g.lineWidth=1;g.strokeRect(1,1,149,165);g.strokeStyle='#2b1a0d';g.strokeRect(5,5,141,157);
    g.fillStyle='#c2a880';g.fillRect(12,12,127,138);g.drawImage(portrait,19,20,113,113);
    const glaze=g.createLinearGradient(12,12,139,150);glaze.addColorStop(0,'#ffcf8712');glaze.addColorStop(1,'#29150420');g.fillStyle=glaze;g.fillRect(12,12,127,138);
    const texture=new T.CanvasTexture(frameCanvas);texture.colorSpace=T.SRGBColorSpace;
    const frameMesh=new T.Mesh(new T.PlaneGeometry(151,167),new T.MeshBasicMaterial({map:texture}));
    frameMesh.position.copy(point(1250.5,205.5,2));frameMesh.rotation.z=T.MathUtils.degToRad(1.2);scene.add(frameMesh);
  }
  const host=document.createElement('section');host.id='desk-3d';host.hidden=true;host.setAttribute('aria-label','A closer view of the same room');
  renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','Room perspective view. Drag gently or use arrow keys to shift the viewpoint.');host.append(renderer.domElement);
  const vignette=document.createElement('div');vignette.className='depth-vignette';host.append(vignette);
  const caption=document.createElement('div');caption.className='desk-caption';const title=document.createElement('strong'),hint=document.createElement('span');caption.append(title,hint);host.append(caption);document.body.append(host);
  const home=V(0,0,C),look=new T.Vector3(),homeLook=V(0,0,0);
  let active=false,raf=0,animation=null,current=null,offset=0,baseFov=40,token=0,drag=null,settled=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;
    const scale=innerWidth<680?Math.max(innerWidth/W,Math.min(innerHeight/H,innerWidth/(570*1.45))):Math.max(innerWidth/W,innerHeight/H);
    baseFov=T.MathUtils.radToDeg(2*Math.atan(innerHeight/scale/2/C));camera.fov=baseFov;camera.updateProjectionMatrix();}
  function viewOffset(){const mobile=innerWidth<680;camera.setViewOffset(innerWidth,innerHeight,mobile?0:innerWidth*.235*offset,mobile?innerHeight*.24*offset:0,innerWidth,innerHeight);}
  function light(){renderer.domElement.style.filter=getComputedStyle(document.querySelector('.room-photo')).filter;}
  function hide(){active=false;host.hidden=true;host.style.opacity='';cancelAnimationFrame(raf);raf=0;document.body.classList.remove('depth-view','depth-ready','depth-returning');}
  function requestRender(){if(active&&!raf)raf=requestAnimationFrame(animate);}
  function animate(now){raf=0;if(!active)return;
    if(animation){const a=animation,elapsed=now-a.start,t=Math.min(1,elapsed/a.duration),travel=Math.min(1,elapsed/(a.returning?a.duration:1550)),e=travel*travel*(3-2*travel);camera.position.lerpVectors(a.from,a.to,e);look.lerpVectors(a.fromLook,a.toLook,e);offset=T.MathUtils.lerp(a.fromOffset,a.toOffset,e);
      camera.position.y+=Math.sin(Math.PI*travel)*(a.returning?30:130);
      if(a.returning)host.style.opacity=String(1-smooth(.75,1,t));
      if(t===1){animation=null;if(a.returning){hide();a.done?.(true);return;}host.dataset.state='ready';settled={position:camera.position.clone(),look:look.clone()};a.done?.(true);}
    }
    viewOffset();camera.lookAt(look);renderer.render(scene,camera);if(animation)requestRender();
  }
  function stop(immediate=false){++token;const pending=animation?.done;animation=null;pending?.(false);drag=null;
    if(immediate||!active||reduced){hide();return;}
    document.body.classList.add('depth-returning');host.dataset.state='returning';
    animation={from:camera.position.clone(),to:home.clone(),fromLook:look.clone(),toLook:homeLook.clone(),fromOffset:offset,toOffset:0,start:performance.now(),duration:650,returning:true};
    requestRender();
  }
  async function approach(id){if(!ITEMS[id])return false;stop(true);const ticket=++token,item=ITEMS[id];current=id;active=true;settled=null;host.hidden=false;host.dataset.object=id;host.dataset.state='moving';
    clockMap.needsUpdate=true;
    document.body.classList.add('depth-view');title.textContent=item.title;hint.textContent='';light();size();camera.position.copy(home);look.copy(homeLook);offset=0;

    const target=point(item.x,item.y);const distance=C/item.zoom;
    const end=target.clone().add(V(id==='books'?35:-35,75,distance));
    const result=await new Promise(resolve=>{animation={from:home.clone(),to:end,fromLook:homeLook.clone(),toLook:target,fromOffset:0,toOffset:1,start:performance.now(),duration:reduced?1:1550,done:resolve};requestRender();});
    if(ticket!==token||result===false)return false;
    hint.textContent='Same room. A closer look.';document.body.classList.add('depth-ready');return true;
  }
  // Small offsets retain the photo's silhouettes; unlimited orbit would expose missing surfaces.
  function shift(dx,dy){if(!settled||animation)return;camera.position.x=T.MathUtils.clamp(camera.position.x+dx,settled.position.x-24,settled.position.x+24);camera.position.y=T.MathUtils.clamp(camera.position.y+dy,settled.position.y-18,settled.position.y+18);requestRender();}
  renderer.domElement.style.touchAction='none';
  renderer.domElement.addEventListener('pointerdown',e=>{if(animation)return;drag={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId);});
  renderer.domElement.addEventListener('pointermove',e=>{if(!drag)return;shift((e.clientX-drag.x)*.12,-(e.clientY-drag.y)*.1);drag={x:e.clientX,y:e.clientY};});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,()=>{drag=null;});
  renderer.domElement.addEventListener('keydown',e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();shift(e.key==='ArrowRight'?6:e.key==='ArrowLeft'?-6:0,e.key==='ArrowUp'?6:e.key==='ArrowDown'?-6:0);});
  addEventListener('resize',()=>{if(active){size();viewOffset();requestRender();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else if(active){if(animation)animation.start=performance.now();requestRender();}});
  return {approach,stop,supports:id=>!!ITEMS[id]};
}
