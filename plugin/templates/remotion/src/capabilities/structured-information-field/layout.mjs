import {stableHash,resolveFieldContent} from './content.mjs';
import {smooth} from './phrases.mjs';
import {couplingActive,laneWarpAt,relocateToSupportBand,directionalDrift} from './directed-reflow.mjs';
import {layoutRobustCoupledField} from './robust-layout.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const round=x=>Math.round(x*1000)/1000;
const em=s=>[...s].reduce((n,c)=>n+(/[\u2e80-\u9fff]/u.test(c)?1:.58),0);
export function layoutField(spec,phase,{width,height,fps,relativeFrame,binding}){
 const {lanes,layout,motion,appearance,seed}=spec,tokens=resolveFieldContent(spec.content.source),region=spec.readingRegions[0],w=width,h=height;
 const initialWidth=.035,open=phase.readingSpaceGrowth,redistribution=phase.redistribution;
 let rw=lerp(initialWidth,region.size[0],open)*w,rh=lerp(region.size[1]*.5,region.size[1],open)*h;
 if(motion.ending==='redistribute'){rw*=1-.1*redistribution;rh*=1-.03*redistribution;}
 if(motion.ending==='close'){rw=lerp(rw,initialWidth*w,redistribution);rh=lerp(rh,region.size[1]*.5*h,redistribution);}
 if(binding){rw=Math.max(rw,Math.min(w*.58,binding.radius*1.7));rh=Math.max(rh,Math.min(h*.70,binding.radius*1.35));}
 const constraints=new Set(layout.constraints),fontSize=appearance.anchorScale*h;
 const coupled=couplingActive(binding),activeRole=binding?.role??null;
 const target=spec.anchors[0].at;
 const cx=binding?binding.center[0]:(constraints.has('anchorTo')?target[0]:region.center[0])*w,cy=binding?binding.center[1]:(constraints.has('anchorTo')?target[1]:region.center[1])*h,rect=[cx-rw/2,cy-rh/2,cx+rw/2,cy+rh/2];
 const anchors=spec.anchors.map((a,i)=>{
  const alpha=smooth((phase.anchorEntrance-i*motion.stagger)/Math.max(.08,1-i*motion.stagger))*(motion.ending==='close'?1-redistribution:1);
  const follows=binding?.anchorId===a.id,ax=follows?binding.center[0]:a.at[0]*w,ay=(follows?binding.center[1]:a.at[1]*h)+(i-(spec.anchors.length-1)/2)*fontSize*1.34;
  const bw=Math.min(w*.76,em(a.text)*fontSize*.82),bh=fontSize*1.15;
  const x=constraints.has('align')?clamp(ax,rect[0]+Math.min(bw/2,rw/2),rect[2]-Math.min(bw/2,rw/2)):ax;
  const y=constraints.has('align')?clamp(ay,rect[1]+Math.min(bh/2,rh/2),rect[3]-Math.min(bh/2,rh/2)):ay;
  const distance=(1-alpha)*w*.27,offset={left:[-distance,0],right:[distance,0],top:[0,-distance*.56],bottom:[0,distance*.56]}[motion.entryDirection];
  return {id:a.id,text:a.text,x:round(x+offset[0]),y:round(y+offset[1]),targetX:round(x),targetY:round(y),width:round(bw),height:round(bh),fontSize:round(fontSize*(.82+.18*alpha)),alpha:round(alpha),role:alpha>=.75?'readingTarget':'anchor',relations:['align','avoid','makeRoomFor']};
 });
 const density=lanes.density*(1-layout.densityFalloff*phase.laneReorganization),fieldAlpha=1-.31*phase.anchorEntrance;
 const step=w/(65/lanes.spacing),seconds=relativeFrame/fps,outLanes=[],glyphs=[];let displaced=0,culled=0,wordHits=0,carrierRelocated=0,supportBandGlyphs=0,laneWarpTotal=0,robustMetrics={};
 if(coupled){
  const robust=layoutRobustCoupledField(spec,phase,{width:w,height:h,fps,relativeFrame,binding,rect,density,fieldAlpha});
  outLanes.push(...robust.lanes);glyphs.push(...robust.glyphs);robustMetrics=robust.diagnostics;
 }else for(let li=0;li<lanes.count;li++){
  const baseline=h*(.085+.83*li/Math.max(1,lanes.count-1)),direction=li%2===0?1:-1,speed=lanes.speed*direction;
  const slope=lanes.orientation==='horizontal'?0:lanes.orientation==='mixed'?(li%2===0?.13:-.11):(li%2===0?.15:-.15);
  const lanePhase=stableHash(seed,'lane',li)%1000/1000*step;
  const laneDensity=constraints.has('frame')&&(li===0||li===lanes.count-1)?Math.max(density,lanes.density*.72):density;
  const pathPoints=coupled?Array.from({length:21},(_,index)=>{const px=w*index/20;return [round(px),round(baseline+slope*(px-w/2)+laneWarpAt(px,baseline,binding,{width:w,height:h}))]}):null;
  const laneWarp=Math.abs(laneWarpAt(binding?.center?.[0]??w/2,baseline,binding,{width:w,height:h}));laneWarpTotal+=laneWarp;
  outLanes.push({id:`lane-${li}`,orientation:slope?'diagonal':'horizontal',baseline:round(baseline),spacing:round(step),density:round(laneDensity),velocity:speed,phase:round(lanePhase),contentPattern:spec.content.source.type,role:coupled&&['generator','fieldAnchor'].includes(activeRole)&&laneWarp>3?'supportStructure':phase.anchorEntrance>=.45?'support':'carrier',pathPoints,carrierWarp:round(laneWarp)});
  const items=[];
  const minSlot=Math.floor(-w*.3/step-lanes.speed*spec.timing.durationFrames/fps/step)-3;
  const maxSlot=Math.ceil(w*1.3/step+lanes.speed*spec.timing.durationFrames/fps/step)+3;
  for(let slot=minSlot;slot<=maxSlot;slot++){
   if(stableHash(seed,li,slot)%10000/10000>=laneDensity)continue;
   let x=slot*step+lanePhase+speed*seconds;if(x<-w*.2||x>w*1.2)continue;
   let y=baseline+slope*(x-w/2)+Math.sin(x*.012+li*1.7+seconds*1.3)*h*.003;
   if(y<-15||y>h+15)continue;
   const bx=x,by=y,[x0,y0,x1,y1]=rect;
   if(!coupled&&constraints.has('makeRoomFor')&&open>.1&&x>x0&&x<x1&&y>y0&&y<y1){const depth=Math.min(x-x0,x1-x)/Math.max(1,rw/2);if(stableHash(seed,'yield',li,slot)%10000/10000<open*(.52+.43*depth)){culled++;continue;}}
   let movedToBand=false;
   if(coupled){
    y+=laneWarpAt(x,baseline,binding,{width:w,height:h});
    if(open>.12&&bx>x0&&bx<x1&&by>y0&&by<y1){x=relocateToSupportBand(bx,rect,binding,w);movedToBand=true;carrierRelocated++;}
    else x+=directionalDrift(bx,baseline,binding,{width:w,height:h});
   }
   if(constraints.has('avoid'))for(const a of anchors){if(a.alpha<=0)continue;const halfW=a.width/2+a.fontSize*.4,halfH=a.height/2+a.fontSize*.4,dx=x-a.x,dy=y-a.y;if(Math.abs(dx)>=halfW||Math.abs(dy)>=halfH)continue;const amount=clamp(a.alpha*layout.responseStrength*.7);if(Math.abs(dx)/halfW>=Math.abs(dy)/halfH)x=lerp(x,a.x+(dx<=0?-halfW:halfW),amount);else y=lerp(y,a.y+(dy<=0?-halfH:halfH),amount);wordHits++;}
   if(!coupled&&constraints.has('makeRoomFor')&&x>=x0-24&&x<=x1+24&&y>=y0-24&&y<=y1+24){const pad=24,mid=(x0+x1)/2,spill=Math.min(rw*.24,120);let target;if(x<x0)target=x-(pad-(x0-x))*.32;else if(x<=mid)target=x0-8-spill*(1-(x-x0)/Math.max(1,mid-x0));else if(x<=x1)target=x1+8+spill*(x-mid)/Math.max(1,x1-mid);else target=x+(pad-(x-x1))*.32;x=lerp(x,target,clamp(layout.responseStrength*open)*smooth(Math.min(y-y0+pad,y1+pad-y)/pad));}
   const distance=Math.hypot(x-bx,y-by);displaced+=distance>.5?1:0;
   if(x<-30||x>w+30||y<-30||y>h+30)continue;
   items.push({id:`lane-${li}:slot-${slot}`,laneId:`lane-${li}`,token:tokens[stableHash(seed,'content',li,slot)%tokens.length],x:round(x),y:round(y),baseX:round(bx),baseY:round(by),alpha:round(fieldAlpha),displacement:round(distance),role:movedToBand?'supportStructure':'fieldMaterial'});
  }
  items.sort((a,b)=>a.x-b.x);let last=-Infinity;for(const item of items){if(item.x-last<step*.67){culled++;continue;}glyphs.push(item);if(item.role==='supportStructure')supportBandGlyphs++;last=item.x;}
 }
 const clusterAlpha=1-smooth((phase.progress-(phase.entryStart-.12))/.22);
 const clusters=spec.clusters.map(c=>{let x=c.at[0]*w,y=c.at[1]*h;if(constraints.has('surround')&&x>rect[0]&&x<rect[2]&&y>rect[1]&&y<rect[3]){const sides=[{d:x-rect[0],x:rect[0]-18,y},{d:rect[2]-x,x:rect[2]+18,y},{d:y-rect[1],x,y:rect[1]-18},{d:rect[3]-y,x,y:rect[3]+18}].sort((a,b)=>a.d-b.d);x=sides[0].x;y=sides[0].y;}return {id:c.id,text:c.text,x:round(x),y:round(y),alpha:round(clusterAlpha),role:clusterAlpha>.5?'anchor':'support'};});
 const fieldRole=coupled?(['generator','fieldAnchor'].includes(activeRole)?'supportStructure':'fieldMaterial'):phase.anchorEntrance>=.45?'support':'carrier';
 const dominant=coupled&&['generator','fieldAnchor'].includes(activeRole)?'targetTypography':coupled&&activeRole==='transitionCarrier'?'carrier':phase.anchorEntrance>=.45?'anchor':'field';
 return {id:spec.id,phraseId:phase.id,frame:relativeFrame,phase,region:{id:region.id,rect:rect.map(round),role:coupled&&activeRole==='fieldAnchor'?'layoutAnchor':phase.anchorEntrance>=.45?'readingTarget':'boundary',priority:10,relatedEntity:anchors.map(a=>a.id),drivenByCarrierId:binding?.carrierId??null},lanes:outLanes,glyphs,clusters,anchors,roles:{field:fieldRole,anchors:anchors.map(a=>a.role)},hierarchy:{dominant,secondary:dominant==='targetTypography'?'supportStructure':'field'},diagnostics:{visibleGlyphCount:glyphs.length,displacedGlyphCount:displaced,culledForReadingSpaceOrSpacing:culled,wordConstraintHits:wordHits,regionWidth:round(rw),regionHeight:round(rh),fieldDensity:round(density),carrierRelocatedGlyphs:carrierRelocated,supportBandGlyphs,laneWarpMean:round(laneWarpTotal/lanes.count),...robustMetrics}};
}
