// Tanks: a small playable cut of the Tanks game, drawn on a canvas (runs in a sandboxed frame of the project page).
// Esc asks the page to stop the demo.
(function(){
var EN=new URLSearchParams(location.search).get('lang')==='en',c=document.getElementById('c'),g=c.getContext('2d'),W=960,H=540;
// the canvas is scaled by CSS (object-fit: contain): map the pointer back to game units
function pos(e){var r=c.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H)||1;return{x:(e.clientX-r.left-(r.width-W*s)/2)/s,y:(e.clientY-r.top-(r.height-H*s)/2)/s}}
var keys={},mouse={x:W/2,y:H/2},down=false;
addEventListener('keydown',function(e){keys[e.key.toLowerCase()]=1;if(e.key==='Escape')parent.postMessage('demo-quit','*');if(e.key.indexOf('Arrow')===0||e.key===' ')e.preventDefault()});
addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=0});
addEventListener('blur',function(){keys={};down=false});
c.addEventListener('mousemove',function(e){mouse=pos(e)});
c.addEventListener('mousedown',function(){if(over&&t-over>30){reset();return}down=true});
addEventListener('mouseup',function(){down=false});
var walls=[[200,120,40,160],[420,60,120,36],[720,150,40,170],[300,380,160,36],[560,300,40,150],[110,400,36,80],[820,400,90,36]];
var P,E,B,parts,score,over,t=0,best=0;
function tank(x,y,col,ai){return{x:x,y:y,a:0,ta:ai?Math.PI:0,col:col,ai:ai,cd:ai?60+Math.random()*60:0,hp:ai?1:3,r:17,dir:Math.random()*6.28,think:0}}
function hit(px,py,r){if(px<r||py<r||px>W-r||py>H-r)return true;for(var i=0;i<walls.length;i++){var w=walls[i];if(px>w[0]-r&&px<w[0]+w[2]+r&&py>w[1]-r&&py<w[1]+w[3]+r)return true}return false}
function spot(){for(var i=0;i<80;i++){var px=520+Math.random()*400,py=50+Math.random()*440;if(!hit(px,py,26))return[px,py]}return[900,270]}
function wave(){var n=Math.min(2+Math.floor(score/3),5);for(var i=0;i<n;i++){var s=spot();E.push(tank(s[0],s[1],i%2?'#ba8cff':'#f472b6',1))}}
function reset(){P=tank(90,270,'#2dd4bf',0);E=[];B=[];parts=[];score=0;over=0;wave()}
function move(o,dx,dy){if(!hit(o.x+dx,o.y,o.r))o.x+=dx;if(!hit(o.x,o.y+dy,o.r))o.y+=dy}
function shoot(o){if(o.cd>0)return;o.cd=o.ai?95:15;var v=o.ai?4:8.5;B.push({x:o.x+Math.cos(o.ta)*27,y:o.y+Math.sin(o.ta)*27,vx:Math.cos(o.ta)*v,vy:Math.sin(o.ta)*v,own:o.ai,b:1,col:o.col})}
function boom(px,py,col,n){for(var i=0;i<n;i++){var a=Math.random()*6.28,s=1+Math.random()*4;parts.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:26+Math.random()*10,col:col})}}
function step(){t++;
 if(!over){
  var dx=(keys.d||keys.arrowright?1:0)-(keys.q||keys.a||keys.arrowleft?1:0),dy=(keys.s||keys.arrowdown?1:0)-(keys.z||keys.w||keys.arrowup?1:0);
  if(dx||dy){var l=Math.hypot(dx,dy);move(P,dx/l*3.2,dy/l*3.2);P.a=Math.atan2(dy,dx)}
  P.ta=Math.atan2(mouse.y-P.y,mouse.x-P.x);if(P.cd>0)P.cd--;if(down||keys[' '])shoot(P);
  E.forEach(function(e){if(e.cd>0)e.cd--;
   if(--e.think<0){e.think=40+Math.random()*70;e.dir=Math.random()<.55?Math.atan2(P.y-e.y,P.x-e.x)+(Math.random()-.5)*1.4:Math.random()*6.28}
   var ox=e.x,oy=e.y;move(e,Math.cos(e.dir)*1.25,Math.sin(e.dir)*1.25);if(ox===e.x&&oy===e.y)e.think=0;e.a=e.dir;
   var want=Math.atan2(P.y-e.y,P.x-e.x),d=Math.atan2(Math.sin(want-e.ta),Math.cos(want-e.ta));e.ta+=Math.max(-.035,Math.min(.035,d));
   if(Math.abs(d)<.1)shoot(e)});
 }
 B=B.filter(function(b){b.x+=b.vx;b.y+=b.vy;
  if(hit(b.x,b.y,3)){if(b.b-->0){if(!hit(b.x-b.vx,b.y,3)){b.x-=b.vx;b.vx=-b.vx}else{b.y-=b.vy;b.vy=-b.vy}}else{boom(b.x,b.y,b.col,5);return false}}
  if(over)return true;
  if(b.own){if(Math.hypot(b.x-P.x,b.y-P.y)<P.r+3){boom(P.x,P.y,P.col,14);if(--P.hp<=0){over=t;best=Math.max(best,score);boom(P.x,P.y,'#ffffff',40)}return false}}
  else for(var i=0;i<E.length;i++){var e=E[i];if(Math.hypot(b.x-e.x,b.y-e.y)<e.r+3){boom(e.x,e.y,e.col,26);E.splice(i,1);score++;if(!E.length)wave();return false}}
  return true});
 parts=parts.filter(function(p){p.x+=p.vx;p.y+=p.vy;p.vx*=.93;p.vy*=.93;return --p.l>0});
}
function drawTank(o){g.save();g.translate(o.x,o.y);g.shadowColor=o.col;g.shadowBlur=18;g.save();g.rotate(o.a);g.fillStyle='#0b1424';g.strokeStyle=o.col;g.lineWidth=2.5;g.beginPath();g.roundRect(-17,-13,34,26,5);g.fill();g.stroke();g.fillStyle=o.col;g.fillRect(-17,-16,34,4);g.fillRect(-17,12,34,4);g.restore();
 g.rotate(o.ta);g.strokeStyle=o.col;g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(0,0);g.lineTo(26,0);g.stroke();g.fillStyle=o.col;g.beginPath();g.arc(0,0,7,0,6.3);g.fill();g.restore()}
function draw(){g.fillStyle='#070d1a';g.fillRect(0,0,W,H);
 g.strokeStyle='rgba(45,212,191,.07)';g.lineWidth=1;g.beginPath();for(var i=0;i<=W;i+=40){g.moveTo(i,0);g.lineTo(i,H)}for(i=0;i<=H;i+=40){g.moveTo(0,i);g.lineTo(W,i)}g.stroke();
 g.shadowColor='#2dd4bf';g.shadowBlur=14;g.fillStyle='#0f1d33';g.strokeStyle='rgba(45,212,191,.75)';g.lineWidth=2;walls.forEach(function(w){g.beginPath();g.roundRect(w[0],w[1],w[2],w[3],5);g.fill();g.stroke()});
 g.strokeRect(1,1,W-2,H-2);g.shadowBlur=0;
 if(!over)drawTank(P);E.forEach(drawTank);
 B.forEach(function(b){g.shadowColor=b.col;g.shadowBlur=12;g.fillStyle='#fff';g.beginPath();g.arc(b.x,b.y,4,0,6.3);g.fill()});
 parts.forEach(function(p){g.globalAlpha=Math.min(1,p.l/18);g.fillStyle=p.col;g.fillRect(p.x-2,p.y-2,4,4)});g.globalAlpha=1;g.shadowBlur=0;
 g.font='600 18px system-ui,sans-serif';g.textBaseline='top';g.fillStyle='#e8edf3';g.textAlign='left';g.fillText('Score '+score,18,14);
 g.textAlign='right';g.fillStyle='#2dd4bf';g.fillText(new Array(Math.max(0,P.hp)+1).join('♥ '),W-14,14);
 if(over){g.fillStyle='rgba(4,8,18,.72)';g.fillRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font='600 44px system-ui,sans-serif';g.fillText(EN?'Destroyed':'Détruit',W/2,H/2-34);
  g.font='18px system-ui,sans-serif';g.fillStyle='#b8c4d4';g.fillText('Score '+score+(best?'  ·  '+(EN?'best ':'record ')+best:''),W/2,H/2+10);g.fillStyle='#2dd4bf';g.fillText(EN?'Click to play again':'Cliquer pour rejouer',W/2,H/2+46)}
}
reset();(function loop(){step();draw();requestAnimationFrame(loop)})();
})();
