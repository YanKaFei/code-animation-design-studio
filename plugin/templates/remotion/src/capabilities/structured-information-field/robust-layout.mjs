import {stableHash,resolveFieldContent} from './content.mjs';
import {smooth} from './phrases.mjs';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const round=x=>Math.round(x*1000)/1000;
const widthEm=text=>[...text].reduce((n,c)=>n+(/[\u2e80-\u9fff]/u.test(c)?1:.61),0);
const roleGain={support:.12,hero:.52,transitionCarrier:.82,generator:1,fieldAnchor:1};

// Geometry constraints are derived from the renderer's actual field font size,
// carrier stroke, lane spacing and the sampled title bounds. There are no
// case-specific coordinates or arbitrary 'beauty' thresholds here.
function safeInterval(y,rect,binding,{width,height,glyphSize,maxHalfTokenWidth}){
 const shape=binding.carrierShape,gap=glyphSize*.72;
 const spans=[];
 if(y>=rect[1]-glyphSize*.6&&y<=rect[3]+glyphSize*.6)spans.push([rect[0]-gap,rect[2]+gap]);
 if(shape&&shape.opacity>.05){
  const cy=binding.center[1],rx=shape.radiusX,ry=shape.radiusY,reach=ry+shape.strokeWidth*.5+glyphSize*.6;
  if(Math.abs(y-cy)<reach){const xReach=rx+shape.strokeWidth*.5+maxHalfTokenWidth+glyphSize*.25;spans.push([binding.center[0]-xReach,binding.center[0]+xReach]);}
 }
 for(const title of binding.titleItems??[]){if(title.opacity<.35)continue;const halfH=title.size*.64+glyphSize*.55;if(Math.abs(y-title.y)<=halfH){const halfW=title.size*.38+glyphSize*.75;spans.push([title.x-halfW,title.x+halfW]);}}
 if(!spans.length)return null;
 return [Math.max(0,Math.min(...spans.map(s=>s[0]))),Math.min(width,Math.max(...spans.map(s=>s[1])))];
}

function pack(candidates,start,end,glyphSize,fromRight=false){
 const sequence=fromRight?[...candidates].reverse():candidates,placed=[];
 let cursor=fromRight?end:start;
 for(const item of sequence){const advance=Math.max(glyphSize*.98,widthEm(item.token)*glyphSize)+glyphSize*.32;
  const x=fromRight?cursor-advance/2:cursor+advance/2;
  if(fromRight?x-advance/2<start:x+advance/2>end)continue;
  placed.push({...item,targetX:x,segment:fromRight?'right':'left'});cursor+=fromRight?-advance:advance;
 }
 return placed;
}

export function layoutRobustCoupledField(spec,phase,{width:w,height:h,fps,relativeFrame,binding,rect,density,fieldAlpha}){
 const {lanes,seed}=spec,tokens=resolveFieldContent(spec.content.source),seconds=relativeFrame/fps;
 const glyphSize=Math.max(11,Math.min(h/Math.max(6,lanes.count)*.49,w/(65/lanes.spacing)*.9));
 const maxHalfTokenWidth=Math.max(...tokens.map(t=>widthEm(t)*glyphSize*.5));
 const laneGap=h*.83/Math.max(1,lanes.count-1),sourceStep=w/(65/lanes.spacing);
 const margin=glyphSize*.62,role=roleGain[binding.role]??.5;
 const supportRole=['transitionCarrier','generator','fieldAnchor'].includes(binding.role);
 const outLanes=[],glyphs=[];
 let displaced=0,capacityYielded=0,carrierRelocated=0,supportBandGlyphs=0,endpointRetreat=0;
 for(let li=0;li<lanes.count;li++){
  const baseline=h*(.085+.83*li/Math.max(1,lanes.count-1)),direction=li%2===0?1:-1,speed=lanes.speed*direction;
  const originalSlope=lanes.orientation==='horizontal'?0:lanes.orientation==='mixed'?(li%2===0?.13:-.11):(li%2===0?.15:-.15);
  const slope=originalSlope*.25;
  const lanePhase=stableHash(seed,'lane',li)%1000/1000*sourceStep;
  const laneDensity=spec.layout.constraints.includes('frame')&&(li===0||li===lanes.count-1)?Math.max(density,lanes.density*.72):density;
  const pushSign=baseline<=binding.center[1]?-1:1;
  const shift=pushSign*Math.min(laneGap*.28,glyphSize*1.4)*role;
  const safeY=clamp(baseline+shift,margin+Math.abs(slope)*w*.5,h-margin-Math.abs(slope)*w*.5);
  const at=x=>round(safeY+slope*(x-w*.5));
  const gap=safeInterval(safeY,rect,binding,{width:w,height:h,glyphSize,maxHalfTokenWidth});
  const leftEnd=gap?Math.max(margin,gap[0]):w-margin,rightStart=gap?Math.min(w-margin,gap[1]):w-margin;
  const segments=[];
  if(leftEnd-margin>=glyphSize*1.5)segments.push({id:`lane-${li}:left`,points:[[round(margin),at(margin)],[round(leftEnd),at(leftEnd)]],role:'supportStructure'});
  if(gap&&w-margin-rightStart>=glyphSize*1.5)segments.push({id:`lane-${li}:right`,points:[[round(rightStart),at(rightStart)],[round(w-margin),at(w-margin)]],role:'supportStructure'});
  const candidates=[];
  const minSlot=Math.floor(-w*.3/sourceStep-lanes.speed*spec.timing.durationFrames/fps/sourceStep)-3;
  const maxSlot=Math.ceil(w*1.3/sourceStep+lanes.speed*spec.timing.durationFrames/fps/sourceStep)+3;
  for(let slot=minSlot;slot<=maxSlot;slot++){
   if(stableHash(seed,li,slot)%10000/10000>=laneDensity)continue;
   const x=slot*sourceStep+lanePhase+speed*seconds;
   if(x<margin||x>w-margin)continue;
   const baseY=baseline+originalSlope*(x-w*.5)+Math.sin(x*.012+li*1.7+seconds*1.3)*h*.003;
   if(baseY<-15||baseY>h+15)continue;
   candidates.push({id:`lane-${li}:slot-${slot}`,laneId:`lane-${li}`,token:tokens[stableHash(seed,'content',li,slot)%tokens.length],baseX:x,baseY});
  }
  candidates.sort((a,b)=>a.baseX-b.baseX);
  let placed=[];
  if(!gap){
   placed=candidates.map(item=>({...item,targetX:item.baseX,segment:'continuous'}));
  }else{
   const leftSpace=Math.max(0,leftEnd-margin),rightSpace=Math.max(0,w-margin-rightStart);
   const primaryLeft=leftSpace>=rightSpace;
   const first=primaryLeft?pack(candidates,margin,leftEnd,glyphSize):pack(candidates,rightStart,w-margin,glyphSize,true);
   const used=new Set(first.map(item=>item.id));
   const remaining=candidates.filter(item=>!used.has(item.id));
   const second=primaryLeft?pack(remaining,rightStart,w-margin,glyphSize,true):pack(remaining,margin,leftEnd,glyphSize);
   placed=[...first,...second];capacityYielded+=candidates.length-placed.length;
  }
  for(const item of placed){
   const x=item.targetX,y=at(x),distance=Math.hypot(x-item.baseX,y-item.baseY);
   const isMoved=gap&&distance>glyphSize*.55;
   if(isMoved)carrierRelocated++;
   if(distance>.5)displaced++;
   if(item.segment!=='continuous'&&supportRole)supportBandGlyphs++;
   glyphs.push({id:item.id,laneId:item.laneId,token:item.token,x:round(x),y,baseX:round(item.baseX),baseY:round(item.baseY),alpha:round(fieldAlpha),displacement:round(distance),role:item.segment==='continuous'||!supportRole?'fieldMaterial':'supportStructure',fontSize:glyphSize});
  }
  const laneRetreat=gap?Math.max(0,gap[1]-gap[0]):0;endpointRetreat+=laneRetreat;
  outLanes.push({id:`lane-${li}`,orientation:slope?'diagonal':'horizontal',baseline:round(baseline),spacing:round(sourceStep),density:round(laneDensity),velocity:speed,phase:round(lanePhase),contentPattern:spec.content.source.type,role:gap&&supportRole?'supportStructure':'fieldMaterial',pathSegments:segments,pathPoints:segments.flatMap(seg=>seg.points),carrierWarp:round(Math.abs(safeY-baseline)),segmentCount:segments.length,excludedSpanPx:round(laneRetreat)});
 }
 return {lanes:outLanes,glyphs,diagnostics:{displacedGlyphCount:displaced,carrierRelocatedGlyphs:carrierRelocated,supportBandGlyphs,capacityYieldedGlyphs:capacityYielded,meanExcludedSpanPx:round(endpointRetreat/lanes.count),laneDisplacementMean:round(outLanes.reduce((n,l)=>n+l.carrierWarp,0)/lanes.count),laneWarpMean:round(endpointRetreat/lanes.count)}};
}
