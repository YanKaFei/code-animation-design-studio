import {surfacePoint,localToWorld,sourceToRegionNormalised,regionNormalisedToUv} from './surface-param.mjs';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const round=x=>Math.round(x*1000)/1000;

/** The source's real material bounds and column extrema become the initial surface footprint. */
export function deriveSourceConstruction(region,sourceVelocity,camera,surface,ctx,binding){
 const bounds=region.bounds,[x0,y0,x1,y1]=bounds;
 const elements=region.elements;
 const cx=(x0+x1)/2,cy=(y0+y1)/2;
 const dx=camera.target[0]-camera.position[0],dy=camera.target[1]-camera.position[1],dz=camera.target[2]-camera.position[2];
 const length=Math.hypot(dx,dy,dz)||1;
 const forward=[dx/length,dy/length,dz/length];
 const delta=surface.position.map((v,i)=>v-camera.position[i]);
 const depth=Math.max(camera.near,delta.reduce((n,v,i)=>n+v*forward[i],0));
 const worldPerPixel=2*depth*Math.tan(camera.fov*Math.PI/360)/ctx.height;
 const scale=[(x1-x0)*worldPerPixel/surface.geometry.width,(y1-y0)*worldPerPixel/surface.geometry.height,1];
 const bins=16,top=[],bottom=[];
 for(let i=0;i<bins;i++){
  const centerX=x0+(i+.5)*(x1-x0)/bins;
  const half=(x1-x0)/bins*.7;
  let members=elements.filter(e=>Math.abs(e.localPosition[0]-centerX)<=half);
  if(!members.length)members=[elements.reduce((best,e)=>Math.abs(e.localPosition[0]-centerX)<Math.abs(best.localPosition[0]-centerX)?e:best)];
  const hi=Math.min(...members.map(e=>e.localPosition[1])),lo=Math.max(...members.map(e=>e.localPosition[1]));
  const u=(i+.5)/bins;
  top.push(regionNormalisedToUv(binding,u,clamp(1-(hi-y0)/(y1-y0)+.035))[0]);
  const vTop=regionNormalisedToUv(binding,u,clamp(1-(hi-y0)/(y1-y0)+.035))[1];
  const vBottom=regionNormalisedToUv(binding,u,clamp(1-(lo-y0)/(y1-y0)-.035))[1];
  top[i]=[round(top[i]),round(vTop)];bottom.push([round(top[i][0]),round(vBottom)]);
 }
 const mx=elements.reduce((n,e)=>n+e.localPosition[0],0)/elements.length;
 const my=elements.reduce((n,e)=>n+e.localPosition[1],0)/elements.length;
 const cxx=elements.reduce((n,e)=>n+(e.localPosition[0]-mx)**2,0);
 const cyy=elements.reduce((n,e)=>n+(e.localPosition[1]-my)**2,0);
 const cxy=elements.reduce((n,e)=>n+(e.localPosition[0]-mx)*(e.localPosition[1]-my),0);
 const baselineAngle=.5*Math.atan2(2*cxy,cxx-cyy);
 const motionAngle=Math.atan2(sourceVelocity[1],sourceVelocity[0]);
 const grouped=new Map();
 for(const e of elements){const key=e.macroGlyphId??region.authoredIdentity;
  if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(e);}
 const glyphCells=[...grouped.entries()].map(([glyphId,members])=>{
  const gx0=Math.min(...members.map(e=>e.localPosition[0]));
  const gx1=Math.max(...members.map(e=>e.localPosition[0]));
  const gy0=Math.min(...members.map(e=>e.localPosition[1]));
  const gy1=Math.max(...members.map(e=>e.localPosition[1]));
  const left=regionNormalisedToUv(binding,(gx0-x0)/(x1-x0),1-(gy0-y0)/(y1-y0));
  const right=regionNormalisedToUv(binding,(gx1-x0)/(x1-x0),1-(gy1-y0)/(y1-y0));
  return {glyphId,materialIds:members.map(e=>e.elementId),uvCenter:[round((left[0]+right[0])/2),round((left[1]+right[1])/2)],
   uvBounds:[round(left[0]),round(right[1]),round(right[0]),round(left[1])]};
 }).sort((a,b)=>a.uvCenter[0]-b.uvCenter[0]);
 const glyphPartitions=glyphCells.slice(0,-1).map((c,i)=>round((c.uvCenter[0]+glyphCells[i+1].uvCenter[0])/2));
 return {sourceRegionId:region.regionId,sourceMaterialIds:elements.map(e=>e.elementId),sourceBounds:bounds,
  sourceCenter:[cx,cy],initialScale:scale.map(round),baselineAngle:round(baselineAngle),
  motionHeading:round(motionAngle),sourceVelocity:[...sourceVelocity],
  contourUv:[...top,...bottom.reverse()],contourMethod:'column extrema of persistent source glyph centers',
  glyphCells,glyphPartitions,structureMethod:'persistent macroGlyphId groups form surface partitions',
  initialRole:'readableTypography',transitionRole:'transitionCarrier',finalRole:'surfaceContent'};
}

export function projectSurfaceFootprint(surface,camera,ctx,projectWorldPoint){
 const corners=[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>{
  const local=surfacePoint(surface.geometry,u,v,{clamp:false});
  return projectWorldPoint(localToWorld(local,surface),camera,ctx);
 });
 if(corners.some(x=>!x))return null;
 const xs=corners.map(x=>x[0]),ys=corners.map(x=>x[1]);
 const rect=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 const visible=[clamp(rect[0],0,ctx.width),clamp(rect[1],0,ctx.height),clamp(rect[2],0,ctx.width),clamp(rect[3],0,ctx.height)];
 const width=Math.max(1,rect[2]-rect[0]),height=Math.max(1,rect[3]-rect[1]);
 const visibleUv=[clamp((visible[0]-rect[0])/width),clamp((visible[1]-rect[1])/height),
  clamp((visible[2]-rect[0])/width),clamp((visible[3]-rect[1])/height)];
 return {corners,rect:rect.map(round),visibleRect:visible.map(round),visibleUv:visibleUv.map(round),
  visibleAreaFraction:round(Math.max(0,visible[2]-visible[0])*Math.max(0,visible[3]-visible[1])/(width*height))};
}

/** Re-route existing field IDs into visible support lanes driven by this frame's surface pose. */
export function layoutFieldFromSurface(fieldElements,binding,stage,ctx,{feedback=true}={}){
 const {surface,camera,footprint,frame,fieldStartFrame,fieldEndFrame}=stage;
 const response=feedback?smooth((frame-fieldStartFrame)/(fieldEndFrame-fieldStartFrame)):0;
 const view=footprint?.visibleUv??[0,0,1,1];
 const center=footprint?.rect?[(footprint.rect[0]+footprint.rect[2])/2,(footprint.rect[1]+footprint.rect[3])/2]:[ctx.width/2,ctx.height/2];
 const poseBias=[clamp((center[0]-ctx.width/2)/ctx.width,-.5,.5)*.15+clamp(surface.rotation[1],-.7,.7)*.065,
  clamp((center[1]-ctx.height/2)/ctx.height,-.5,.5)*.08+clamp(surface.rotation[0],-.7,.7)*.06];
 const [u0,v0,u1,v1]=binding.targetUvBounds;
 const glyphs=fieldElements.map(g=>{
  const n=sourceToRegionNormalised({bounds:[0,0,ctx.width,ctx.height]},[g.x,g.y],{flipV:true,clamp:false});
  const base=regionNormalisedToUv(binding,n[0],n[1]);
  const lane=Number.parseInt(String(g.laneId??'lane-0').split('-')[1],10)||0;
  const track=((lane%4)+4)%4;
  const t=clamp(track<2?n[0]:n[1]);
  const margin=.055;
  const left=clamp(Math.max(margin,view[0]+margin),margin,.47),right=clamp(Math.min(1-margin,view[2]-margin),.53,1-margin);
  const bottom=clamp(Math.max(margin,1-view[3]+margin),margin,.47),top=clamp(Math.min(1-margin,1-view[1]-margin),.53,1-margin);
  const inset=(lane%3)*.024;
  const target=track===0?[mix(left,right,t),top-inset]:track===1?[mix(left,right,t),bottom+inset]:
   track===2?[left+inset,mix(bottom,top,t)]:[right-inset,mix(bottom,top,t)];
  target[0]=clamp(target[0]+poseBias[0],u0,u1);target[1]=clamp(target[1]+poseBias[1],v0,v1);
  const uv=[round(mix(base[0],target[0],response)),round(mix(base[1],target[1],response))];
  const local=surfacePoint(surface.geometry,uv[0],uv[1],{clamp:false});
  return {elementId:g.id,token:g.token,laneId:g.laneId,role:response>.5?'surfaceSupportLane':g.role,
   alpha:g.alpha,sourcePosition:[g.x,g.y],baseUv:base.map(round),uv,local,world:local?localToWorld(local,surface):null};
 });
 const moved=glyphs.filter(g=>Math.hypot(g.uv[0]-g.baseUv[0],g.uv[1]-g.baseUv[1])>.015).length;
 return {glyphs,state:{surfaceId:surface.id,cameraId:camera.id,feedbackActive:feedback,
  response:round(response),projectedFootprint:footprint,poseBias:poseBias.map(round),
  glyphCount:glyphs.length,relocatedGlyphCount:moved,layoutRole:'surfaceSupportLanes'}};
}
