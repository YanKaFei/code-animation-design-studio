import {stableHash} from './content.mjs';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const round=x=>Math.round(x*1000)/1000;
const smoother=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10);};
// Velocity eases in/out over one fifth of a state interval while the middle
// travels at constant speed. Maximum derivative is 1.25, versus 1.875 for
// smootherstep; endpoint velocity and acceleration remain zero.
const transportEase=t=>{t=clamp(t);const r=.2,v=1/(1-r);if(t<r)return v*(t*.5-r*Math.sin(Math.PI*t/r)/(2*Math.PI));if(t>1-r)return 1-transportEase(1-t);return v*(t-r*.5);};

// These states correspond to carrier entry, early expansion, target-field
// emergence, takeover completion and the final hold. They are addressed by
// global MotionIR frames; no prior-frame cache is involved.
export function layoutStateFrames(startGlobalFrame,sourceDurationFrames,endGlobalFrame){
 const span=sourceDurationFrames-1;
 return [...new Set([startGlobalFrame-1,startGlobalFrame+Math.round(span*.26),startGlobalFrame+Math.round(span*.60),startGlobalFrame+span,endGlobalFrame])].sort((a,b)=>a-b);
}

function baseAt(id,spec,frame,{width:w,height:h,fps}){
 const match=/^lane-(\d+):slot-(-?\d+)$/.exec(id);
 if(!match)return null;
 const li=Number(match[1]),slot=Number(match[2]),lanes=spec.lanes;
 const step=w/(65/lanes.spacing),phase=stableHash(spec.seed,'lane',li)%1000/1000*step;
 const direction=li%2===0?1:-1,x=slot*step+phase+lanes.speed*direction*frame/fps;
 const slope=lanes.orientation==='horizontal'?0:lanes.orientation==='mixed'?(li%2===0?.13:-.11):(li%2===0?.15:-.15);
 const y=h*(.085+.83*li/Math.max(1,lanes.count-1))+slope*(x-w*.5)+Math.sin(x*.012+li*1.7+frame/fps*1.3)*h*.003;
 return [x,y];
}

function laneShape(lane,w,center){
 const seg=lane.pathSegments;
 if(seg?.length===2)return {left:seg[0].points.at(-1)[0],right:seg[1].points[0][0]};
 if(seg?.length===1){const p=seg[0].points;if(p[0][0]<w*.1)return {left:p.at(-1)[0],right:w};return {left:0,right:p[0][0]};}
 return {left:center,right:center};
}
function laneY(lane,x,w){
 const points=lane.pathPoints??lane.pathSegments?.[0]?.points;
 if(!points?.length)return lane.baseline;
 const a=points[0],b=points.at(-1);
 return a[1]+(b[1]-a[1])*(x-a[0])/Math.max(1,b[0]-a[0]);
}
function segmentOf(g,lane,w,center){
 if(!g)return null;
 const s=laneShape(lane,w,center);
 if(s.right-s.left<1)return 'continuous';
 return g.x<=s.left?'left':g.x>=s.right?'right':'inside';
}
function port(g,lane,w,center,glyphSize,kind){
 const s=laneShape(lane,w,center),direction=lane.velocity>=0?1:-1;
 const lo=g.x<=s.left?glyphSize:s.right,hi=g.x<=s.left?s.left:w-glyphSize;
 const sign=kind==='entry'?-direction:direction;
 const x=clamp(g.x+sign*glyphSize*2,Math.min(lo,hi),Math.max(lo,hi));
 return [x,laneY(lane,x,w)];
}
function protectVisibleGeometry(x,y,token,binding,glyphSize){
 if(!binding)return [x,y];
 const halfToken=[...token].length*glyphSize*.32;
 const ring=binding.carrierShape;
 const projectRing=()=>{if(ring?.opacity>.01){
  const strength=smoother(ring.opacity/.2),cx=binding.center[0],cy=binding.center[1];
  const minRadius=Math.max(1,Math.min(ring.radiusX,ring.radiusY));
  const inset=(ring.strokeWidth*.5+Math.hypot(halfToken,glyphSize*.56)+glyphSize*.5)/minRadius;
  const rx=ring.radiusX*(1+inset)*strength,ry=ring.radiusY*(1+inset)*strength;
  if(rx>1&&ry>1){
   const dx=x-cx,dy=y-cy,n=Math.hypot(dx/rx,dy/ry);
   if(n<1){
    const sign=dx===0?(stableHash(binding.carrierId,token)%2?1:-1):Math.sign(dx);
    const norm=Math.max(n,.04),ux=Math.abs(dx)<1?sign*.04:dx/rx,uy=dy/ry;
    x=cx+ux/norm*rx;y=cy+uy/norm*ry;
   }
  }
 }};
 projectRing();
 for(const title of binding.titleItems??[]){
  const strength=smoother((title.opacity-.02)/.18);if(strength<=0)continue;
  const rx=(title.size*.38+halfToken+glyphSize*.24)*strength;
  const ry=(title.size*.65+glyphSize*.56)*strength;
  const dx=x-title.x,dy=y-title.y;
  if(Math.abs(dx)<rx&&Math.abs(dy)<ry){
   const xExit=rx-Math.abs(dx),yExit=ry-Math.abs(dy);
   if(xExit<=yExit)x+=Math.sign(dx||1)*xExit;
   else y+=Math.sign(dy||1)*yExit;
  }
 }
 projectRing();
 return [x,y];
}

export function evaluateTemporalLayout({frame,startGlobalFrame,fieldStartGlobalFrame,sourceDurationFrames,endGlobalFrame,width,height,fps,spec,sample}){
 const states=layoutStateFrames(startGlobalFrame,sourceDurationFrames,endGlobalFrame);
 const hi=Math.min(states.length-1,Math.max(1,states.findIndex(v=>v>=frame)));
 const a=states[hi-1],b=states[hi],progress=clamp((frame-a)/(b-a)),ease=smoother(progress);
 const A=sample(a),B=sample(b),now=sample(frame);
 const oldGlyphs=new Map(A.field.glyphs.map(g=>[g.id,g])),newGlyphs=new Map(B.field.glyphs.map(g=>[g.id,g]));
 const oldLanes=new Map(A.field.lanes.map(l=>[l.id,l])),newLanes=new Map(B.field.lanes.map(l=>[l.id,l]));
 const exitingIds=[...oldGlyphs.keys()].filter(id=>!newGlyphs.has(id));
 const earlyTarget=sample(Math.min(b,a+Math.max(1,Math.round((b-a)*.18)))).field.glyphs.length;
 const earlyExitFraction=clamp((oldGlyphs.size-earlyTarget)/Math.max(1,exitingIds.length));
 const exitEndFor=id=>{const u=stableHash(spec.seed,id,'exit',a)/4294967296;return u<earlyExitFraction?.13+.09*u/Math.max(.0001,earlyExitFraction):.55+.25*(u-earlyExitFraction)/Math.max(.0001,1-earlyExitFraction);};
 const lateExits=exitingIds.filter(id=>exitEndFor(id)>.25).sort((x,y)=>stableHash(spec.seed,x)-stableHash(spec.seed,y));
 const earlyExits=exitingIds.filter(id=>exitEndFor(id)<=.25).sort((x,y)=>stableHash(spec.seed,x)-stableHash(spec.seed,y));
 const entryIds=[...newGlyphs.keys()].filter(id=>!oldGlyphs.has(id)).sort((x,y)=>stableHash(spec.seed,x)-stableHash(spec.seed,y));
 const pairOrder=[...lateExits,...earlyExits];
 const entryPartner=new Map(entryIds.map((id,index)=>[id,pairOrder[index]??null]));
 const glyphSize=Math.max(11,Math.min(height/Math.max(6,spec.lanes.count)*.49,width/(65/spec.lanes.spacing)*.9));
 const ids=[...new Set([...oldGlyphs.keys(),...newGlyphs.keys()])].sort();
 const glyphs=[];let entering=0,exiting=0,transferring=0;
 for(const id of ids){
  const old=oldGlyphs.get(id),next=newGlyphs.get(id),guide=old??next;
  const laneId=guide.laneId,oldLane=oldLanes.get(laneId),newLane=newLanes.get(laneId);
  const baseA=baseAt(id,spec,a-fieldStartGlobalFrame,{width,height,fps}),baseB=baseAt(id,spec,b-fieldStartGlobalFrame,{width,height,fps}),base=baseAt(id,spec,frame-fieldStartGlobalFrame,{width,height,fps});
  if(!base||!baseA||!baseB)continue;
  const centerA=A.binding?.center?.[0]??B.binding?.center?.[0]??width*.5;
  const centerB=B.binding?.center?.[0]??centerA;
  const fromSegment=segmentOf(old,oldLane,width,centerA),toSegment=segmentOf(next,newLane,width,centerB);
  const type=old&&next?'assignment-transition':old?'exit':'entry';
  if(type==='entry')entering++;if(type==='exit')exiting++;
  if(old&&next&&fromSegment!==toSegment)transferring++;
  const start=old?[old.x,old.y]:port(next,newLane,width,centerB,glyphSize,'entry');
  const end=next?[next.x,next.y]:port(old,oldLane,width,centerA,glyphSize,'exit');
  const offA=[start[0]-baseA[0],start[1]-baseA[1]],offB=[end[0]-baseB[0],end[1]-baseB[1]];
  const exitEnd=exitEndFor(id),partner=entryPartner.get(id),partnerEnd=partner?exitEndFor(partner):.72;
  const cross=partnerEnd*.76,entryStart=Math.max(0,cross-2/(b-a)),entryEnd=Math.min(1,cross+2/(b-a));
  const lifetimeEase=type==='exit'?smoother(progress/exitEnd):type==='entry'?smoother((progress-entryStart)/(entryEnd-entryStart)):type==='assignment-transition'?transportEase(progress):ease;
  let x=base[0]+mix(offA[0],offB[0],lifetimeEase),y=base[1]+mix(offA[1],offB[1],lifetimeEase);
  const segmentCross=old&&next&&fromSegment!==toSegment&&fromSegment!=='continuous'&&toSegment!=='continuous'&&fromSegment!=='inside'&&toSegment!=='inside';
  if(segmentCross){
   const carrier=B.binding?.carrierShape,cy=B.binding?.center?.[1]??height*.5;
   const side=(start[1]+end[1])*.5<cy?-1:1;
   const clearance=Math.max(0,(carrier?.radiusY??0)+glyphSize*2-Math.abs((start[1]+end[1])*.5-cy));
   y+=side*clearance*4*lifetimeEase*(1-lifetimeEase);
  }
  if(a<startGlobalFrame+sourceDurationFrames-1)[x,y]=protectVisibleGeometry(x,y,guide.token,now.binding,glyphSize);
  const halfWidth=[...guide.token].length*glyphSize*.32,halfHeight=glyphSize*.56;
  if(base[0]>=halfWidth&&base[0]<=width-halfWidth&&base[1]>=halfHeight&&base[1]<=height-halfHeight){
   x=clamp(x,halfWidth+.25,width-halfWidth-.25);y=clamp(y,halfHeight+.25,height-halfHeight-.25);
  }
  const alpha=old&&next?mix(old.alpha,next.alpha,ease):old?old.alpha*(1-lifetimeEase):next.alpha*lifetimeEase;
  if(alpha<=.04)continue;
  const distance=Math.hypot(x-base[0],y-base[1]);
  glyphs.push({...guide,x:round(x),y:round(y),baseX:round(base[0]),baseY:round(base[1]),alpha:round(alpha),displacement:round(distance),role:now.binding&&['transitionCarrier','generator','fieldAnchor'].includes(now.binding.role)?'supportStructure':'fieldMaterial',fontSize:glyphSize,laneId,transition:{type,fromStateFrame:a,toStateFrame:b,fromSegment,toSegment,assignmentProvenance:'sampled-v2-capacity-layout',carrierId:now.binding?.carrierId??null}});
 }
 const lanes=now.field.lanes.map(lane=>{
  const prior=oldLanes.get(lane.id),next=newLanes.get(lane.id);
  if(!prior||!next)return lane;
  const centerA=A.binding?.center?.[0]??B.binding?.center?.[0]??width*.5,centerB=B.binding?.center?.[0]??centerA;
  const p=laneShape(prior,width,centerA),q=laneShape(next,width,centerB);
  const left=mix(p.left,q.left,ease),right=mix(p.right,q.right,ease),margin=glyphSize*.62;
  const at=x=>round(mix(laneY(prior,x,width),laneY(next,x,width),ease));
  const segments=[];
  if(left>margin+glyphSize*1.5)segments.push({id:`${lane.id}:left`,points:[[round(margin),at(margin)],[round(left),at(left)]],role:'supportStructure'});
  if(right<width-margin-glyphSize*1.5)segments.push({id:`${lane.id}:right`,points:[[round(right),at(right)],[round(width-margin),at(width-margin)]],role:'supportStructure'});
  return {...lane,pathSegments:segments,pathPoints:segments.flatMap(s=>s.points),segmentCount:segments.length,excludedSpanPx:round(Math.max(0,right-left)),carrierWarp:round(mix(prior.carrierWarp??0,next.carrierWarp??0,ease)),transition:{fromStateFrame:a,toStateFrame:b}};
 });
 return {...now.field,lanes,glyphs,diagnostics:{...now.field.diagnostics,visibleGlyphCount:glyphs.length,layoutTransition:{fromStateFrame:a,toStateFrame:b,progress:round(progress),entering,exiting,earlyExitFraction:round(earlyExitFraction),segmentTransfers:transferring,persistentGlyphs:ids.length-entering-exiting}}};
}
