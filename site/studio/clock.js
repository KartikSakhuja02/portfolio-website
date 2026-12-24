// Draw the same dial for the wall and the moving 3D camera. The backing
// texture only changes once per second, regardless of the desktop frame rate.
export function paintClock(canvas, hours, minutes, seconds) {
  const g = canvas.getContext('2d');
  g.setTransform(canvas.width/100,0,0,canvas.height/100,canvas.width/2,canvas.height/2);
  g.clearRect(-50,-50,100,100);
  function circle(r,fill) {
    g.beginPath(); g.arc(0,0,r,0,2*Math.PI); g.fillStyle=fill; g.fill();
  }
  function metal(x,y,colors) {
    const grad=g.createLinearGradient(-x,-y,x,y);
    colors.forEach((color,i)=>grad.addColorStop(i/(colors.length-1),color));
    return grad;
  }
  circle(50,metal(31,37,['#d9a367','#57301b','#2c170c','#824927','#321608']));
  circle(45,'#291404');
  circle(44,metal(36,30,['#ffcf7c','#79421f','#c48342']));
  const face=g.createRadialGradient(2,3,29,0,0,42);
  face.addColorStop(0,'#e9ca93'); face.addColorStop(.8,'#d9b074'); face.addColorStop(1,'#885330');
  circle(42,face);
  g.fillStyle='#412308'; g.font='bold 10px Georgia, serif'; g.textAlign='center'; g.textBaseline='middle';
  for (let i=0;i<60;i++) {
    const angle=i*Math.PI/30;
    g.save(); g.rotate(angle); g.fillRect(-.35,-40,.7,i%5===0?4:2); g.restore();
    if (i%5===0) g.fillText(String(i/5||12),Math.sin(angle)*30,-Math.cos(angle)*30+.6);
  }
  function hand(angle,length,width,ink) {
    g.save(); g.rotate(angle); g.fillStyle=ink;
    g.beginPath(); g.moveTo(0,-length); g.lineTo(width,-length*.78); g.lineTo(width*.65,3);
    g.lineTo(-width*.65,3); g.lineTo(-width,-length*.78); g.closePath(); g.fill(); g.restore();
  }
  hand((hours%12+minutes/60)*Math.PI/6,21,2,'#32170a');
  hand((minutes+seconds/60)*Math.PI/30,29,1.3,'#32170a');
  hand(seconds*Math.PI/30,34,.7,'#a43917');
  circle(3,'#5d2b0e'); circle(1.5,'#f6c36e');
  circle(42,metal(29,30,['#fff1ce6b','#ffffff00','#74310035']));
}
