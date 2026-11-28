export const cloudBudget=24000;
const tau=2*Math.PI;
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,p)=>a.map(x=>x*p);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const numbers=(x,n,min,max)=>Array.isArray(x)&&x.length===n&&x.every(v=>Number.isFinite(v)&&v>=min&&v<=max);
const color=x=>typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x);
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const rot=(p,y,x)=>{const [u,v,w]=p,c=Math.cos(y),s=Math.sin(y),d=Math.cos(x),t=Math.sin(x),z=w*c-u*s;return [u*c+w*s,v*d-z*t,v*t+z*d];};
const signedPow=(x,p)=>Math.sign(x)*Math.abs(x)**p;
function shape(s,u,v){
 if(s.type==='mobius'){const p=(v/tau*2-1)*s.tube;return [(1+p*Math.cos(u/2))*Math.cos(u),p*Math.sin(u/2),(1+p*Math.cos(u/2))*Math.sin(u)];}
 if(s.type==='knot'){
  const q=s.q,p=s.p,r=1+.34*Math.cos(q*u);
  const center=[r*Math.cos(p*u),.34*Math.sin(q*u),r*Math.sin(p*u)];
  const tangent=[-.34*q*Math.sin(q*u)*Math.cos(p*u)-p*r*Math.sin(p*u),.34*q*Math.cos(q*u),-.34*q*Math.sin(q*u)*Math.sin(p*u)+p*r*Math.cos(p*u)];
  const n=unit(cross(tangent,[0,1,0])),b=unit(cross(n,tangent));
  return plus(center,plus(mul(n,s.tube*Math.cos(v)),mul(b,s.tube*Math.sin(v))));
 }
 if(s.type==='superellipsoid'){
  const phi=v/2-Math.PI/2,h=s.exponent;return [signedPow(Math.cos(phi),h)*signedPow(Math.cos(u),h),signedPow(Math.sin(phi),h),signedPow(Math.cos(phi),h)*signedPow(Math.sin(u),h)];
 }
 // A ribbon with finite thickness, swept along a rising helix.
 const angle=u*1.25,c=[Math.cos(angle),u/tau*2-1,Math.sin(angle)],n=[Math.cos(angle),0,Math.sin(angle)],b=[0,1,0];
 const twist=u*.5,wide=mul(plus(mul(n,Math.cos(twist)),mul(b,Math.sin(twist))),s.tube*Math.cos(v));
 const thin=mul(plus(mul(n,-Math.sin(twist)),mul(b,Math.cos(twist))),.035*Math.sin(v));
 return plus(c,plus(wide,thin));
}
export function validateCloud(o){
 if(!numbers(o.eye,3,-100,100)||!numbers(o.target,3,-100,100)||!numbers(o.rotation,2,-100,100)||!numbers([o.fov,o.radius],2,.6,100)||o.fov<15||o.fov>95||o.radius>5||
 !color(o.ink)||!numbers([o.x,o.y],2,-16384,16384)||!numbers([o.width,o.height],2,1,4096)||
 ![o.rasterWidth,o.rasterHeight].every(n=>Number.isInteger(n)&&n>=32&&n<=480)||o.rasterWidth*o.rasterHeight>130000||Math.hypot(...cross(sub(o.target,o.eye),[0,1,0]))<.00001)throw Error('Invalid point-cloud viewport or camera');
 let count;
 if(o.points!==undefined){
  count=o.points?.length;
  if(o.surface!==undefined||!Array.isArray(o.points)||!count||count>cloudBudget||o.points.some(p=>!numbers(p?.xyz,3,-100,100)||(p.ink!==undefined&&!color(p.ink))))throw Error('Invalid point-cloud coordinates or budget');
 }else{
  const s=o.surface;
  if(!s||!['mobius','knot','superellipsoid','ribbon'].includes(s.type)||![s.nu,s.nv].every(n=>Number.isInteger(n)&&n>=4&&n<=512)||s.nu*s.nv>cloudBudget||
   !numbers([s.tube??.2],1,.04,.8)||(s.type==='knot'&&![s.p,s.q].every(n=>Number.isInteger(n)&&n>=1&&n<=12))||(s.type==='superellipsoid'&&!numbers([s.exponent],1,.22,2.4)))throw Error('Invalid point-cloud surface or budget');
  count=s.nu*s.nv;
 }
 return count;
}
export function projectCloud(o){
 const count=validateCloud(o),w=o.rasterWidth,h=o.rasterHeight,depth=new Float32Array(w*h).fill(Infinity);
 const cells=new Int16Array(w*h).fill(-1),inks=[],colors=new Map();
 const zAxis=unit(sub(o.target,o.eye)),xAxis=unit(cross(zAxis,[0,1,0])),yAxis=cross(xAxis,zAxis);
 const f=h/(2*Math.tan(o.fov*Math.PI/360)),near=.15,light=unit([-.5,.65,-1]);
 const paletteSlot=(c,lightness)=>{
  const k=c+':'+lightness;if(colors.has(k))return colors.get(k);
  // Cap colour cardinality for bounded SVG output.
  const [r,g,b]=rgb(c).map(v=>Math.round(v*lightness/12/16)*16).map(v=>Math.min(v,255));
  const s='#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join('');
  const slot=inks.indexOf(s);if(slot>=0){if(colors.size<4096)colors.set(k,slot);return slot;}
  inks.push(s);if(colors.size<4096)colors.set(k,inks.length-1);return inks.length-1;
 };
 let visible=0,splatTests=0;const s={tube:.2,...o.surface};
 for(let i=0;i<count;i++){
  const p=o.points?.[i];let pos,n;
  if(p)pos=p.xyz;else{
   const u=(Math.floor(i/s.nv)+.5)*tau/s.nu,v=(i%s.nv+.5)*tau/s.nv;
   pos=shape(s,u,v);
   n=unit(cross(sub(shape(s,u+.001,v),shape(s,u-.001,v)),sub(shape(s,u,v+.001),shape(s,u,v-.001))));
  }
  const q=sub(rot(pos,...o.rotation),o.eye),z=dot(q,zAxis);if(z<=near)continue;
  const px=w/2+f*dot(q,xAxis)/z,py=h/2-f*dot(q,yAxis)/z,rr=Math.min(5,Math.max(.7,o.radius*4/z));
  if(px+rr<0||px-rr>=w||py+rr<0||py-rr>=h)continue;
  visible++;
  const rn=n?rot(n,...o.rotation):null,level=rn?Math.round(12*Math.min(1,.34+.48*Math.abs(dot(light,[dot(rn,xAxis),dot(rn,yAxis),dot(rn,zAxis)]))+.22*(1-Math.abs(dot(rn,zAxis)))**2)):12;
  const slot=paletteSlot(p?.ink??o.ink,level);
  for(let y=Math.max(0,Math.floor(py-rr));y<=Math.min(h-1,Math.ceil(py+rr));y++)for(let x=Math.max(0,Math.floor(px-rr));x<=Math.min(w-1,Math.ceil(px+rr));x++){
   splatTests++;
   const at=y*w+x;if((x+.5-px)**2+(y+.5-py)**2<=rr*rr&&z<depth[at]){depth[at]=z;cells[at]=slot;}
  }
 }
 const paths=inks.map(fill=>({fill,d:''}));
 for(let y=0;y<h;y++)for(let x=0;x<w;){const slot=cells[y*w+x],start=x++;while(x<w&&cells[y*w+x]===slot)x++;if(slot>=0){const span=x-start;paths[slot].d+=`M${start},${y}h${span}v1h-${span}Z`;}}
 return {width:w,height:h,paths:paths.filter(p=>p.d),depth,points:count,visible,splatTests};
}
