import {createUpstreamTransitions} from './upstream-transitions.mjs';
import {huashuTransitions} from './keys.mjs';
import {validateReferenceRaster} from './film.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,p)=>a+(b-a)*p;
const rng=(s)=>()=>{s=(s+0x6d2b79f5)|0;let q=Math.imul(s^(s>>>15),1|s);q=(q+Math.imul(q^(q>>>7),61|q))^q;return ((q^(q>>>14))>>>0)/4294967296;};
const ease={in:x=>x**3,out:x=>1-(1-x)**3,inOut:x=>x<.5?4*x**3:1-(-2*x+2)**3/2,outBack:x=>1+2.70158*(x-1)**3+1.70158*(x-1)**2};
const hash=(i,j=0)=>{let h=(i*374761393+j*668265263)|0;h=(h^(h>>>13))*1274126177;return ((h^(h>>>16))>>>0)/4294967296;};
const bezier=(x1,y1,x2,y2)=>x=>{x=clamp(x);let lo=0,hi=1;const b=(t,a,c)=>3*(1-t)**2*t*a+3*(1-t)*t*t*c+t**3;for(let j=0;j<24;j++){const t=(lo+hi)/2;if(b(t,x1,x2)<x)lo=t;else hi=t;}return b((lo+hi)/2,y1,y2);};
const MO={bezier,appleOut:bezier(.25,.1,.25,1),smooth:t=>(t=clamp(t),t**3*(10-15*t+6*t*t)),expoOut:x=>x>=1?1:1-2**(-10*x),
 expoInOut:x=>x<=0?0:x>=1?1:x<.5?2**(20*x-10)/2:(2-2**(-20*x+10))/2,
 springHz:(t,f=2.5,d=9)=>t<=0?0:1-Math.exp(-d*t)*Math.cos(2*Math.PI*f*t),
 spring:(t,{duration=.5})=>{const d=Math.max(0,t)*2*Math.PI/duration;return 1-Math.exp(-d)*(1+d);}};
const polygon=(Path,points)=>{const p=new Path();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;};
const noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,q=u*u*(3-2*u),r=v*v*(3-2*v);return 2*lerp(lerp(hash(a,b),hash(a+1,b),q),lerp(hash(a,b+1),hash(a+1,b+1),q),r)-1;};
const fbm=(x,y,n=4)=>{let r=0;for(let i=0;i<n;i++){const p=2**i;r+=noise(x*p,y*p)*.5/p;}return r;};

export function createHuashuRenderer({width:W,height:H,document:doc,Path=globalThis.Path2D,Matrix=globalThis.DOMMatrix}){
 validateReferenceRaster(W,H);
 if(!doc||!Path||!Matrix)throw Error('Huashu reference transition requires a Canvas 2D environment');
 const U={clamp,lerp,ease,rng,hash,onStage:call=>call(W,H)};
 const canvas=(width=W,height=H)=>{const c=doc.createElement('canvas');c.width=width;c.height=height;return c;};
 const temp=canvas(),scratch=new Map();
 const PAINT={fbm,scratch:key=>{if(!scratch.has(key))scratch.set(key,canvas());return scratch.get(key);},
  dotPattern:(ctx,key,pitch,r,ink,bg,angle)=>{
   let tile=scratch.get(key);
   if(!tile){tile=canvas(pitch,pitch);scratch.set(key,tile);const g=tile.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,pitch,pitch);}g.fillStyle=ink;
    for(const x of [0,pitch])for(const y of [0,pitch]){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}}
   const pat=ctx.createPattern(tile,'repeat');pat.setTransform(new Matrix().rotate(angle));return pat;
  }};
 const RIG={limb:(a,b,widthA,widthB)=>{
  const p=new Path(),n=Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2,x=Math.cos(n),y=Math.sin(n),r=widthA/2,s=widthB/2;
  p.moveTo(a[0]+x*r,a[1]+y*r);p.lineTo(b[0]+x*s,b[1]+y*s);p.arc(...b,s,n,n-Math.PI,true);
  p.lineTo(a[0]-x*r,a[1]-y*r);p.arc(...a,r,n-Math.PI,n-Math.PI*2,true);p.closePath();return p;
 }};
 const KIT={star:(x,y,a,b,n)=>polygon(Path,Array.from({length:2*n},(_,i)=>{const k=i*Math.PI/n-Math.PI/2,r=i%2?b:a;return [x+Math.cos(k)*r,y+Math.sin(k)*r];})),
  ribbon:(pts,profile)=>{const left=[],right=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],q=pts[i];const d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,r=profile(i/(pts.length-1),i)/d/2,x=(b[1]-a[1])*r,y=(b[0]-a[0])*r;left.push([q[0]-x,q[1]+y]);right.push([q[0]+x,q[1]-y]);}return polygon(Path,left.concat(right.reverse()));},
  warpRows:(dst,src,fn,band=6,margin=0)=>{for(let y=0;y<H;y+=band){const h=Math.min(H-y,band),dx=fn(y+h/2);dst.drawImage(src,0,y,W,h,dx-margin,y,W+margin*2,h);}}
 };
 const library=createUpstreamTransitions({U,MO,KIT,PAINT,RIG,document:doc,Path2D:Path});
 return (ctx,A,B,key,progress,seconds)=>{
  if(!huashuTransitions.includes(key)||!Number.isFinite(progress)||progress<0||progress>1||!Number.isFinite(seconds)||seconds<0||
   ![ctx.canvas,A,B].every(c=>c.width===W&&c.height===H))throw Error('Invalid Huashu reference transition frame');
  ctx.reset();const a=W*.5,b=H*.52,span=Math.hypot(Math.max(a,W-a),Math.max(b,H-b));
  if(progress===0||progress===1){ctx.drawImage(progress===0?A:B,0,0);return;}
  const lt=seconds*progress;
  library[key](ctx,A,B,progress,{id:key,W,H,lt,t:lt,dur:seconds,tmp:temp,cx:a,cy:b,
    lens:()=>({x:a,y:b,r:Math.max(1,span*ease.inOut(progress))}),rect:{x:W*.31,y:H*.26,w:W*.38,h:H*.48},
    r:Math.max(4,H*.035),focus:[W/2,H/2]});
 };
}
