import * as THREE from 'three';
import {applyCamera,clamp,smooth,mix} from './motion-core.mjs';
import {moves,retarget} from '../vendor/cameraMoves.mjs';
const plan=window.FILM_PLAN,W=plan.width,H=plan.height,S=W/1920,output=document.getElementById('film'),ctx=output.getContext('2d');output.width=W;output.height=H;
const gl=document.createElement('canvas'),renderer=new THREE.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true});renderer.setSize(W,H);renderer.setClearColor(plan.style.bg);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const camera=new THREE.PerspectiveCamera(48,W/H,.06,150),world=new THREE.Scene();world.add(new THREE.HemisphereLight(0xfaf6df,0x1e3344,2));const light=new THREE.DirectionalLight(0xffffff,3);light.position.set(-4,9,6);world.add(light);
const groups=[],maps=[],signals=[];const accent=plan.style.accent,paper=plan.style.paper,secondary=plan.style.secondary;
function material(color,opts={}){return new THREE.MeshStandardMaterial({color,roughness:.62,metalness:.04,...opts});}
function mesh(g,geom,mat,pos){const m=new THREE.Mesh(geom,mat);m.position.set(...pos);g.add(m);return m;}
function box(g,p,size,color){return mesh(g,new THREE.BoxGeometry(...size),material(color),p);}
function line(g,points,color=secondary){const geo=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Line(geo,new THREE.LineBasicMaterial({color}));g.add(m);return m;}
function card(g,p,w,h,index,role='panel'){const c=document.createElement('canvas');c.width=1024;c.height=640;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;const m=mesh(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}),p);const back=box(g,[p[0],p[1],p[2]-.08],[w+.12,h+.12,.13],plan.style.ink);return {canvas:c,tex,index,role,mesh:m,back};}
function screenCard(c,s,t){const g=c.canvas.getContext('2d'),w=1024,h=640,p=clamp((t-s.start)/1.2),active=c.index===Math.floor(clamp((t-s.start-.45)/1.9)*s.items.length);g.fillStyle=paper;g.fillRect(0,0,w,h);g.strokeStyle=plan.style.ink;g.lineWidth=2;g.strokeRect(28,28,w-56,h-56);g.fillStyle=plan.style.ink;g.font='24px Archivo, monospace';g.fillText(s.label,64,76);g.fillText(String(c.index+1).padStart(2,'0')+' / '+s.items.length,810,76);
 g.fillStyle=accent;g.fillRect(64,108,896*p,4);g.fillStyle=plan.style.ink;
 const item=s.kind==='cta'&&c.index===0?plan.topic:s.items[c.index%s.items.length];g.font='700 100px "PingFang SC", sans-serif';let fs=100;while(g.measureText(item).width>880&&fs>56)g.font=`700 ${--fs}px "PingFang SC", sans-serif`;g.fillText(item,64,245);
 if(c.role==='mirror'){g.strokeStyle=accent;g.lineWidth=7;g.beginPath();g.ellipse(512,382,112,128,0,0,7);g.stroke();g.beginPath();g.moveTo(430,542);g.quadraticCurveTo(512,490,594,542);g.stroke();g.beginPath();g.arc(476,354,5,0,7);g.arc(548,354,5,0,7);g.fillStyle=accent;g.fill();g.font='28px monospace';g.fillStyle=plan.style.ink;g.fillText(c.index===0?'SUBJECT':'IMAGE',64,582);}
 else if(c.role==='network'){g.strokeStyle=accent;g.lineWidth=4;for(let i=0;i<4;i++){const x=140+i*220,y=380+Math.sin(i*1.8)*45;g.beginPath();g.arc(x,y,15,0,7);g.stroke();if(i<3){g.beginPath();g.moveTo(x+18,y);g.lineTo(x+200,380+Math.sin((i+1)*1.8)*45);g.stroke();}}g.font='30px "PingFang SC", sans-serif';g.fillStyle=plan.style.ink;g.fillText(s.items.join(' / '),64,560);}
 else if(s.kind==='path'||s.kind==='timeline'){g.strokeStyle=accent;g.lineWidth=10;g.beginPath();g.moveTo(120,385);g.lineTo(875,385);g.lineTo(790,312);g.moveTo(875,385);g.lineTo(790,458);g.stroke();g.font='30px Archivo, monospace';g.fillStyle=plan.style.ink;g.fillText('PROGRESS / NEXT',64,558);}
 else if(s.kind==='layers'){g.fillStyle=accent;g.font='180px Archivo, monospace';g.fillText(['I','II','III'][c.index%3],64,478);g.fillStyle=plan.style.ink;g.font='28px Archivo, monospace';g.fillText('CONCEPT / READING',64,580);}
 else {const rows=c.role==='cta'?s.items:s.items.slice(0,3);for(let i=0;i<rows.length;i++){const y=340+i*79;g.fillStyle=plan.style.ink;g.font='34px "PingFang SC", sans-serif';g.fillText(rows[i],64,y);g.strokeStyle='#9a9e99';g.beginPath();g.moveTo(64,y+24);g.lineTo(960,y+24);g.stroke();g.fillStyle=i===c.index%rows.length?accent:'#989e9b';g.fillRect(864,y-26,70,18);}}
 if(active){g.strokeStyle=accent;g.lineWidth=8;g.strokeRect(32,32,960,576);}c.tex.needsUpdate=true;}
function curvePoint(points,u){const n=points.length-1,x=clamp(u)*n,i=Math.min(n-1,Math.floor(x)),v=smooth(x-i);return points[i].map((a,k)=>mix(a,points[i+1][k],v));}
for(const s of plan.scenes){const g=new THREE.Group();world.add(g);groups.push(g);const cards=[];maps.push(cards);
 const floor=mesh(g,new THREE.PlaneGeometry(48,40),material(plan.style.bg),[0,-.08,-1]);floor.rotation.x=-Math.PI/2;const grid=new THREE.GridHelper(40,40,0x545653,0x2c343b);g.add(grid);
 const sig=mesh(g,new THREE.SphereGeometry(.14,24,16),new THREE.MeshBasicMaterial({color:accent}),[0,1,0]);signals.push(sig);
 if(s.kind==='mirror'){cards.push(card(g,[-3,2.4,0],4,3.5,0,'mirror'),card(g,[3,2.4,-1.4],4,3.5,1,'mirror'));line(g,[[-3,.1,0],[-3,.1,-2],[3,.1,-2],[3,.1,-1.4]]);const frame=box(g,[0,2.5,-2.7],[.07,5,.09],secondary);const halo=mesh(g,new THREE.TorusGeometry(2.6,.04,12,100),material(accent),[0,2.5,-3]);halo.scale.x=.65;}
 else if(s.kind==='network'){const pts=[[-4,2,0],[-1.4,3,-3],[1.5,1.7,-2],[4,2,0]];s.items.forEach((v,i)=>{const p=pts[i%pts.length];cards.push(card(g,p,3.5,2.15,i,'network'));const orb=mesh(g,new THREE.IcosahedronGeometry(.4,1),material(accent,{metalness:.4}),[p[0],.4,p[2]]);line(g,[[p[0],.4,p[2]],p]);});g.userData.path=pts;line(g,pts,accent);line(g,[pts[0],pts[2],pts[1],pts[3]],secondary);}
 else if(s.kind==='path'||s.kind==='timeline'){const pts=[[-5,1,2],[-2,1,-1],[0,1,-4],[3,1,-4],[5,1,-1]];g.userData.path=pts;const tube=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));mesh(g,new THREE.TubeGeometry(tube,100,.045,8,false),material(accent),[0,0,0]);line(g,pts,accent);s.items.forEach((v,i)=>{const p=pts[Math.min(i,pts.length-1)];mesh(g,new THREE.TorusGeometry(1.2,.045,12,96),material(secondary),[p[0],p[1]+.45,p[2]-.7]);box(g,[p[0],-.04,p[2]],[2.6,.12,2.2],plan.style.ink);cards.push(card(g,[p[0],3.1,p[2]-1],2.7,1.6,i));});}
 else if(s.kind==='layers'){s.items.forEach((v,i)=>{const x=(i-(s.items.length-1)/2)*4.5,z=(i%2)*-2;cards.push(card(g,[x,2.25,z],4,2.7,i));line(g,[[x,.1,z],[x,.1,-5]]);});}
 else if(s.kind==='dashboard'){cards.push(card(g,[0,2.5,0],7,4.3,0),card(g,[-5.4,2,-2],3.4,2.2,1),card(g,[5.4,2,-2],3.4,2.2,2));}
 else {cards.push(card(g,[0,2.3,0],7,4.3,0,s.kind==='cta'?'cta':'panel'));s.items.slice(1).forEach((v,i)=>cards.push(card(g,[(i%2?1:-1)*5.4,2.3,-2.2],3.5,2.2,i+1)));}
 if(s.layout==='offset')cards.forEach((c,i)=>{const dy=Math.sin(i*1.4)*.42,dz=-.4*i;for(const m of [c.mesh,c.back]){m.position.y+=dy;m.position.z+=dz;m.rotation.y=(i%2?1:-1)*.07;}});
 if(s.layout==='rail')cards.forEach((c,i)=>{if(i){for(const m of [c.mesh,c.back])m.position.x*=1.08;}});
 if(s.camera==='truck'&&['mirror','dashboard'].includes(s.kind))box(g,[-4.4*s.side,2.8,4.3],[.65,6,.6],plan.style.ink);
 const ring=mesh(g,new THREE.TorusGeometry(1.1,.025,8,72),new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.5}),[0,.05,1]);ring.rotation.x=Math.PI/2;
}
function sceneAt(t){return plan.scenes.find(s=>t>=s.start&&t<s.end)||plan.scenes[t<0?0:plan.scenes.length-1];}
function poseAt(s,t){const lt=t-s.start,u=smooth(clamp((lt-.2)/Math.min(2.05,(s.end-s.start)*.58))),side=s.side,center=[0,2,0];const moving=['network','path','timeline'].includes(s.kind),path=groups[s.index].userData.path,actor=path?curvePoint(path,clamp((lt-.25)/2.25)):[0,1,0];let pos,target=center,roll=0,fov=48;
 switch(s.camera){case 'arc':{pos=moves.orbit360({radius:13,height:5.3,startAngle:-.35*side,arc:.75*side,target:center})(u).position;break;}
 case 'crane':pos=[0,mix(4,12,u),mix(15,10,u)];target=[0,mix(2,0,u),-1];fov=52;break;
 case 'truck':{const p=moves.truck({from:[-5*side,5,14],to:[5*side,5,14],target:[0,2,-.5]})(u);pos=p.position;target=p.target;break;}
 case 'handoff':{const p=retarget(()=>({position:[0,5,14],target:center,fov:48,roll:0}),{targets:[[-3*side,2,0],[3*side,2,-1.5]],easing:'linear'})(u);pos=p.position;target=p.target;break;}
 case 'follow':pos=[actor[0]-2.3*side,actor[1]+4,actor[2]+11];target=actor;fov=55;break;
 case 'flyby':pos=[mix(-6,6,u)*side,4.5,mix(15,11,u)];target=[mix(0,3,smooth(clamp((lt-1)/1.1))),2,-1];roll=-.05*Math.sin(Math.PI*u)**2;break;
 case 'push':pos=moves.pushIn({from:16,to:12.5,height:5,target:center})(u).position;break;
 default:pos=[0,5,14];}
 if(s.kind==='cta'){pos=[0,4.8,13.8];target=[0,2,0];}
 return {position:pos,target,fov,roll,up:[0,1,0],actor,moving};}
function title(g,s,t){const lt=t-s.start,head=s.headline,style=s.typography;let size=112;g.font=`700 ${size}px "PingFang SC", sans-serif`;while(g.measureText(head).width>1712&&size>52)g.font=`700 ${--size}px "PingFang SC", sans-serif`;g.fillStyle=paper;g.textBaseline='alphabetic';
 const reveal=clamp((lt-.1)/.85),y=210;
 if(style==='stagger'){let x=104;for(let i=0;i<head.length;i++){const q=smooth(clamp((lt-.12-i*.038)/.38));g.save();g.globalAlpha=q;g.fillText(head[i],x,y+(1-q)*28);g.restore();x+=g.measureText(head[i]).width;}}
 else if(style==='mask'){g.save();g.beginPath();g.rect(104,y-size-10,1712*smooth(reveal),size+28);g.clip();g.fillText(head,104,y);g.restore();}
 else if(style==='outline'){g.strokeStyle=accent;g.lineWidth=2;g.strokeText(head,104,y);g.save();g.beginPath();g.rect(104,y-size-10,g.measureText(head).width*smooth(reveal),size+28);g.clip();g.fillText(head,104,y);g.restore();}
 else if(style==='tracking'){const k=(1-smooth(reveal))*12;let x=104;g.globalAlpha=smooth(reveal);for(const ch of head){g.fillText(ch,x,y);x+=g.measureText(ch).width+k;}g.globalAlpha=1;}
 else if(style==='typewriter')g.fillText(head.slice(0,Math.ceil(head.length*reveal)),104,y);
 else {const age=lt%(60/plan.bpm),pulse=lt<1.8?Math.exp(-age*20)*.06:0;g.save();g.translate(104,y);g.scale(1+pulse,1);g.fillText(head,0,0);g.restore();}
 g.fillStyle=secondary;g.font='32px "PingFang SC", sans-serif';g.globalAlpha=smooth(clamp((lt-.35)/.4));g.fillText(s.subhead,108,273);g.globalAlpha=1;
}
const acc=document.createElement('canvas');acc.width=W;acc.height=H;const ag=acc.getContext('2d');
function renderWorld(t){const s=sceneAt(t);groups.forEach((g,i)=>g.visible=i===s.index);const p=poseAt(s,t);signals[s.index].position.set(...p.actor);for(const c of maps[s.index])screenCard(c,s,t);applyCamera(THREE,camera,p);renderer.render(world,camera);return s;}
function draw(t,samples=1,shutter=.2){t=clamp(t,0,plan.duration-1e-8);ag.clearRect(0,0,W,H);for(let i=0;i<samples;i++){const st=clamp(t+((i+.5)/samples-.5)*shutter/plan.fps,0,plan.duration-1e-8);renderWorld(st);ag.globalAlpha=1/(i+1);ag.drawImage(gl,0,0);}ag.globalAlpha=1;ctx.drawImage(acc,0,0);ctx.save();ctx.scale(S,S);const s=sceneAt(t);
 const gradient=ctx.createLinearGradient(0,0,0,420);gradient.addColorStop(0,plan.style.bg);gradient.addColorStop(1,'rgba(12,16,24,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,1920,440);
 const bottom=ctx.createLinearGradient(0,780,0,1080);bottom.addColorStop(0,'rgba(8,12,18,0)');bottom.addColorStop(1,'rgba(8,12,18,.94)');ctx.fillStyle=bottom;ctx.fillRect(0,780,1920,300);
 ctx.fillStyle=secondary;ctx.font='22px Archivo, monospace';ctx.fillText(s.label,104,74);ctx.textAlign='right';ctx.fillText(`${String(s.index+1).padStart(2,'0')} / ${String(plan.scenes.length).padStart(2,'0')}`,1816,74);ctx.textAlign='left';title(ctx,s,t);
 const c=plan.captions.find(c=>t>=c.startMs/1000&&t<c.endMs/1000);if(c){let size=44;ctx.font=`500 ${size}px "PingFang SC", sans-serif`;while(ctx.measureText(c.text).width>1660&&size>30)ctx.font=`500 ${--size}px "PingFang SC", sans-serif`;const w=ctx.measureText(c.text).width,x=(1920-w)/2;ctx.fillStyle=paper;ctx.fillText(c.text,x,984);const p=clamp((t-c.startMs/1000)/((c.endMs-c.startMs)/1000));ctx.save();ctx.beginPath();ctx.rect(x,930,w*p,70);ctx.clip();ctx.fillStyle=accent;ctx.fillText(c.text,x,984);ctx.restore();}
 ctx.strokeStyle=secondary;ctx.globalAlpha=.3;ctx.beginPath();ctx.moveTo(104,1024);ctx.lineTo(1816,1024);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(104,1024);ctx.lineTo(104+1712*t/plan.duration,1024);ctx.stroke();
 if(s.kind==='cta'&&t>s.start+.8){ctx.fillStyle=accent;ctx.font='600 34px "PingFang SC", sans-serif';ctx.fillText(plan.cta||'开始探索 →',104,863);}
 ctx.restore();return {t,scene:s.index,pose:poseAt(s,t)};
}
let playing=false,last=0,time=0;const audio=document.getElementById('soundtrack');document.getElementById('play').onclick=()=>{playing=!playing;if(time>=plan.duration){time=0;audio.currentTime=0;}playing?audio.play():audio.pause();document.getElementById('play').textContent=playing?'暂停':'播放';};document.getElementById('scrub').max=plan.duration;document.getElementById('scrub').oninput=e=>{playing=false;audio.pause();time=Number(e.target.value);audio.currentTime=time;draw(time);};function tick(){if(playing){time=audio.currentTime;if(time>=plan.duration){playing=false;audio.pause();}draw(time);document.getElementById('scrub').value=time;}requestAnimationFrame(tick);}document.fonts.ready.then(()=>{draw(0);requestAnimationFrame(tick);
window.movie={ready:true,draw,capture(t,samples=1){draw(t,samples);return output.toDataURL('image/jpeg',.97).split(',')[1];},audit(t){const s=sceneAt(t);return {scene:s.index,pose:poseAt(s,t),information:s.information};},plan};});
