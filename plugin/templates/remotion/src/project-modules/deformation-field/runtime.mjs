// Isolated project module authored for this brief. Pure global-frame evaluation.
export const MODULE_ID='deformation-field-v1';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const finite=x=>Number.isFinite(x);
export function validateFieldSpec(s){
 if(s?.moduleId!==MODULE_ID||typeof s.id!=='string'||!s.id)throw Error('Unknown deformation field identity');
 if(!Number.isInteger(s.columns)||s.columns<12||s.columns>36||!Number.isInteger(s.rows)||s.rows<7||s.rows>21)throw Error('Grid resolution outside reviewed bounds');
 if(!['horizontal','vertical'].includes(s.direction)||!['full','no-field','no-continuity'].includes(s.mode))throw Error('Unsupported field direction/mode');
 if(!Array.isArray(s.tokens)||s.tokens.length<4||s.tokens.length>32||s.tokens.some(x=>typeof x!=='string'||[...x].length!==1))throw Error('Use bounded single-glyph material tokens');
 for(const k of ['background','ink','accent','muted'])if(!/^#[0-9a-f]{6}$/i.test(s.palette?.[k]))throw Error('Invalid palette');
 for(const k of ['forceX0','forceY0','forceX1','forceY1','radius','swirl','compression','propagation','terminalBend','terminalShear'])if(!finite(s[k]))throw Error('Invalid '+k);
 if(s.radius<.18||s.radius>.75||Math.abs(s.swirl)>3||s.compression<0||s.compression>.5||s.propagation<.2||s.propagation>2||Math.abs(s.terminalBend)>.4||Math.abs(s.terminalShear)>.4)throw Error('Field parameters exceed reviewed bounds');
 if(!Number.isInteger(s.seed)||!s.timing||![s.timing.forceStart,s.timing.forcePeak,s.timing.releaseEnd,s.timing.durationFrames].every(Number.isInteger)||!(0<s.timing.forceStart&&s.timing.forceStart<s.timing.forcePeak&&s.timing.forcePeak<s.timing.releaseEnd&&s.timing.releaseEnd<s.timing.durationFrames)||s.timing.durationFrames>180)throw Error('Invalid global timing');
 return s;
}
function hash(i,j,seed){let h=Math.imul(i+17,73856093)^Math.imul(j+31,19349663)^Math.imul(seed+1,83492791);h^=h>>>16;return(h>>>0);}
function source(s,i,j){
 const u=-.86+1.72*i/(s.columns-1),v=-.62+1.24*j/(s.rows-1);
 return s.direction==='horizontal'?[u,v]:[v*.76,u*.82];
}
function mapPoint(s,x,y,frame){
 const t=s.timing;
 const forceIn=smooth((frame-t.forceStart)/(t.forcePeak-t.forceStart));
 const toTarget=smooth((frame-t.forcePeak)/(t.releaseEnd-t.forcePeak));
 const cx=mix(s.forceX0,s.forceX1,forceIn),cy=mix(s.forceY0,s.forceY1,forceIn);
 const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy),rn=r/s.radius;
 // A propagating front, not independent random glyph offsets. The moving
 // center, radial compression and tangential curl share one spatial map.
 const front=smooth((forceIn*s.propagation+0.28-rn)*4);
 const envelope=Math.exp(-rn*rn*1.25)*front;
 const angle=s.swirl*envelope*forceIn*(1-.36*toTarget);
 const shrink=1-s.compression*envelope*forceIn;
 const cs=Math.cos(angle),sn=Math.sin(angle);
 const warpedX=cx+(dx*cs-dy*sn)*shrink;
 const warpedY=cy+(dx*sn+dy*cs)*shrink;
 // The terminal arrangement is a coherent set of bowed/sheared lanes.
 const targetX=x+s.terminalShear*y+s.terminalBend*Math.sin((y+1)*Math.PI*1.35)*(1-.28*Math.abs(x));
 const targetY=y+.18*Math.sin((x+1)*Math.PI*1.6+y*1.8)*s.terminalBend/.4;
 const deform=s.mode==='no-field'?0:forceIn;
 return {x:mix(mix(x,warpedX,deform),targetX,toTarget),y:mix(mix(y,warpedY,deform),targetY,toTarget),energy:envelope*deform,forceIn,toTarget,center:{x:cx,y:cy}};
}
export function evaluateDeformationField(s,frame,viewport={width:1280,height:720}){
 validateFieldSpec(s);if(!Number.isInteger(frame)||frame<0||frame>=s.timing.durationFrames)throw Error('Frame outside module');
 const project=p=>({x:viewport.width*(.5+p.x*.48),y:viewport.height*(.5+p.y*.60)});
 const glyphs=[],lanes=[];
 for(let j=0;j<s.rows;j++){
  const points=[];
  for(let i=0;i<s.columns;i++){
   const [x,y]=source(s,i,j),m=mapPoint(s,x,y,frame),screen=project(m);
   const index=hash(i,j,s.seed)%s.tokens.length;
   const identity=s.mode==='no-continuity'&&frame>=s.timing.forcePeak?`reborn-${j}-${i}`:`${s.id}:glyph-${j}-${i}`;
   const tokenIndex=s.mode==='no-continuity'&&frame>=s.timing.forcePeak?hash(i+7,j+3,s.seed)%s.tokens.length:index;
   glyphs.push({id:identity,sourceId:`${s.id}:glyph-${j}-${i}`,laneId:`${s.id}:lane-${j}`,token:s.tokens[tokenIndex],x:screen.x,y:screen.y,energy:m.energy,role:m.toTarget>.85?'new-structure':m.forceIn>.15?'deforming-material':'ordered-material'});
   points.push(screen);
  }
  lanes.push({id:`${s.id}:lane-${j}`,points});
 }
 const center=project(mapPoint(s,0,0,frame).center);
 const state=frame<s.timing.forceStart?'ORDER':frame<s.timing.releaseEnd?'FORCE DEFORMATION':'NEW STRUCTURE';
 return {moduleId:MODULE_ID,globalFrame:frame,state,center,glyphs,lanes,sourceIdentity:glyphs.map(g=>g.sourceId),visibleIdentity:glyphs.map(g=>g.id)};
}
