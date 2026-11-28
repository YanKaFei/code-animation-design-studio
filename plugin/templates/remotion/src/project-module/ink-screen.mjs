/** Bounded deterministic vector ink screens. Angle is in degrees, pitch/offsets in design pixels. */
const clamp=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const hex=x=>typeof x==='string'&&/^#[\da-f]{6}$/i.test(x);
const hexPaper=x=>x===undefined||hex(x);
const fixed=n=>Math.round(n*10000)/10000;
const noise=(seed,x,y)=>{
 const k=Math.imul(seed^Math.imul(x,0x45d9f3b)^Math.imul(y,0x12bd1af),0x45d9f3b);
 return ((k^k>>>16)>>>0)/2147483648-1;
};
const texture=t=>{
 if(!t||!Number.isInteger(t.seed)||t.seed<-2147483648||t.seed>2147483647||!['tooth','mottle','fibre','inkVariation'].every(k=>clamp(t[k],0,1)))throw Error('Invalid paper or ink texture');
};
const paperColor=(base,amount)=>'#'+[1,3,5].map(i=>Math.round(Math.max(0,Math.min(255,parseInt(base.slice(i,i+2),16)+amount))).toString(16).padStart(2,'0')).join('');
/** @returns {{fill:string,d:string}[]} */
export function inkPaperPaths(screen){
 if(!screen.texture||!screen.paper)return [];
 const {seed,tooth,mottle,fibre}=screen.texture,groups=new Map(),nx=48,ny=30,w=screen.width/nx,h=screen.height/ny;
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const delta=2*Math.round(2.5*tooth*noise(seed,x,y)+4*mottle*noise(seed^21,Math.floor(x/8),Math.floor(y/6))+2.5*fibre*noise(seed^53,Math.floor(x/16),y));
  if(!delta)continue;const color=paperColor(screen.paper,delta);
  groups.set(color,(groups.get(color)??'')+`M${fixed(x*w)},${fixed(y*h)}h${fixed(w+.03)}v${fixed(h+.03)}h-${fixed(w+.03)}Z`);
 }
 return [...groups].map(([fill,d])=>({fill,d}));
}
function plateGrid(w,h,p){
 const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 // Inverse-rotate all four corners around the plate origin to bound the lattice.
 const corners=[[0,0],[w,0],[0,h],[w,h]].map(([x,y])=>[c*(x-p.offsetX)+s*(y-p.offsetY),-s*(x-p.offsetX)+c*(y-p.offsetY)]);
 const bounds=i=>[Math.floor(Math.min(...corners.map(t=>t[i]))/p.pitch)-1,Math.ceil(Math.max(...corners.map(t=>t[i]))/p.pitch)+1];
 const [loX,hiX]=bounds(0),[loY,hiY]=bounds(1);
 return {c,s,loX,hiX,loY,hiY,iterations:p.coverage>0?(hiX-loX+1)*(hiY-loY+1):0};
}
export const inkScreenBudget=4500;
export function validateInkScreen(screen){
 if(!screen||!clamp(screen.x,-16384,16384)||!clamp(screen.y,-16384,16384)||!clamp(screen.width,1,8192)||!clamp(screen.height,1,8192)||!hexPaper(screen.paper)||!Array.isArray(screen.plates)||!screen.plates.length||screen.plates.length>4)throw Error('Invalid ink screen area, substrate or plates');
 if(screen.texture!==undefined)texture(screen.texture);
 const ids=new Set(); let cost=screen.texture&&screen.paper?1440:0;
 for(const p of screen.plates){
  if(!p||typeof p.id!=='string'||!/^[a-z][a-z\d-]{0,48}$/i.test(p.id)||ids.has(p.id)||!hex(p.ink)||!clamp(p.coverage,0,1)||!clamp(p.opacity,0,1)||!clamp(p.pitch,3,256)||!clamp(p.angle,-180,180)||!clamp(p.offsetX,-256,256)||!clamp(p.offsetY,-256,256))throw Error('Invalid or duplicate ink plate');
  if(p.coverageMap!==undefined){const m=p.coverageMap;if(!m||![m.width,m.height].every(n=>Number.isInteger(n)&&n>=1&&n<=128)||!Array.isArray(m.values)||m.values.length!==m.width*m.height||m.values.some(n=>!Number.isInteger(n)||n<0||n>255))throw Error('Invalid ink coverage map');}
  ids.add(p.id);cost+=plateGrid(screen.width,screen.height,p).iterations;
 }
 if(cost>inkScreenBudget)throw Error('Ink screen exceeds vector dot budget; increase pitch or reduce area');
 return cost;
}
/** @returns {{id:string,ink:string,opacity:number,d:string,dots:number}[]} */
export function makeInkPlatePaths(screen){
 validateInkScreen(screen);
 return screen.plates.map(p=>{
  const {c,s,loX,hiX,loY,hiY}=plateGrid(screen.width,screen.height,p);
  // Nominal dot area per cell, not a color-separation or physical printing model.
  const d=[];
  if(p.coverage>0){for(let iy=loY;iy<=hiY;iy++)for(let ix=loX;ix<=hiX;ix++){
   const u=ix*p.pitch,v=iy*p.pitch, x=c*u-s*v+p.offsetX,y=s*u+c*v+p.offsetY;
   const map=p.coverageMap;
   // Sample in plate space so the tint data and the dots move together when a plate misregisters.
   const a=(x-p.offsetX)/screen.width,b=(y-p.offsetY)/screen.height;
   if(map&&(a<0||b<0||a>=1||b>=1))continue;
   const inkGain=screen.texture?1-screen.texture.inkVariation*(.5+.5*noise(screen.texture.seed^37,Math.floor(ix/3),Math.floor(iy/3))):1;
   const coverage=p.coverage*inkGain*(map?map.values[Math.floor(b*map.height)*map.width+Math.floor(a*map.width)]/255:1);
   const r=fixed(p.pitch*Math.sqrt(coverage/Math.PI));
   if(r<=0||x+r<=0||y+r<=0||x-r>=screen.width||y-r>=screen.height)continue;
   const left=fixed(x-r),row=fixed(y),dia=fixed(r*2);
   d.push(`M${left},${row}a${r},${r} 0 1 0 ${dia},0a${r},${r} 0 1 0 -${dia},0Z`);
  }}
  return {id:p.id,ink:p.ink,opacity:p.opacity,d:d.join(''),dots:d.length};
 });
}
