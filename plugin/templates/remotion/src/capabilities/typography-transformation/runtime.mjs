import {validateSpec,PHRASE_ID} from './grammar.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const hash=(seed,id)=>{let h=2166136261;for(const c of `${seed}:${id}`){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)/4294967296};
const round=x=>Math.round(x*1000)/1000;

export function glyphTarget(spec,index,{width,height}){
 const g=spec.geometry.glyphs[index],scale=spec.layout.scale;
 return [width*spec.layout.anchor[0]+(g.x-spec.geometry.width*.5)*scale,height*spec.layout.anchor[1]+g.y*scale];
}
export function evaluateTypography(spec,phrase,frame,ctx){
 validateSpec(spec);
 if(phrase?.entityId!==spec.id||phrase.action?.phraseId!==PHRASE_ID||!Number.isInteger(frame)||frame<0)throw Error('TypographyTransformation compiled global phrase required');
 const {width,height}=ctx,scale=spec.layout.scale,timing=spec.timing,entry=spec.layout.entryVector;
 const glyphs=spec.geometry.glyphs.map((g,i)=>{
  const id=`${spec.id}:${g.id}`,u=hash(spec.seed,id),v=hash(spec.seed+71,id),final=glyphTarget(spec,i,ctx);
  const scatter=[final[0]+entry[0]*width*(.5+u*.8)+(v-.5)*width*.16,final[1]+entry[1]*height*(.5+v*.8)+(u-.5)*height*.32];
  const start=Math.floor(i*timing.assemblyEnd/Math.max(8,spec.geometry.glyphs.length*3));
  const p=smooth((frame-start)/Math.max(1,timing.assemblyEnd-start));
  const curve=4*p*(1-p),bend=(u-.5)*height*.13*curve;
  const x=mix(scatter[0],final[0],p)-entry[1]*bend,y=mix(scatter[1],final[1],p)+entry[0]*bend;
  const handoff=spec.handoff?.glyphIndex===i?smooth((frame-spec.handoff.startFrame)/10):0;
  const material=smooth((frame-timing.materialStart)/(timing.materialEnd-timing.materialStart));
  return {id,glyphCode:g.glyphCode,utf16Index:g.utf16Index,path:g.path,x:round(x),y:round(y),target:final,opacity:round((.22+.78*smooth((frame-start)/12))*(1-material*.93)*(1-handoff)),role:handoff>.5?'transitionCarrier':material>.5?'fieldMaterial':p>.98?'readingTarget':'dispersedGlyph',handoffProgress:handoff};
 });
 const material=smooth((frame-timing.materialStart)/(timing.materialEnd-timing.materialStart));
 const readingRegion=spec.layout.readingRegion?(()=>{const r=spec.layout.readingRegion;return {id:`${spec.id}:reading-region`,rect:[width*(r.center[0]-r.size[0]*.5),height*(r.center[1]-r.size[1]*.5),width*r.size[0],height*r.size[1]],progress:smooth((frame-8)/Math.max(1,timing.assemblyEnd-8))*(1-material),marginPx:r.marginPx};})():null;
 const points=spec.geometry.materialPoints.map((p,i)=>{
  const id=`${spec.id}:${p.id}`,u=hash(spec.seed,id),row=Math.floor(i/32),col=i%32;
  const start=[width*(.07+.86*col/31)+((row%2)*9),height*(.13+.73*(row%13)/12)];
  const source=[...start];
  if(readingRegion){const [x,y,w,h]=readingRegion.rect,m=readingRegion.marginPx;if(start[0]>=x-m&&start[0]<=x+w+m&&start[1]>=y-m&&start[1]<=y+h+m){const edge=start[1]<y+h*.5?y-m:y+h+m;source[1]=mix(start[1],edge,readingRegion.progress);}}
  const final=[width*spec.layout.anchor[0]+(p.x-spec.geometry.width*.5)*scale,height*spec.layout.anchor[1]+p.y*scale];
  const delay=(u-.5)*.18,k=smooth((material-delay)/Math.max(.1,1-delay));
  return {id,x:round(mix(source[0],final[0],k)),y:round(mix(source[1],final[1],k)),origin:start,target:final,opacity:round(.25+.7*k),token:spec.materialTokens[i%spec.materialTokens.length],role:k>.95?'glyphTexture':'informationFieldCell'};
 });
 return {frame,glyphs,points,readingRegion,assemblyProgress:smooth(frame/timing.assemblyEnd),materialProgress:material,carrierGlyphId:spec.handoff?`${spec.id}:${spec.geometry.glyphs[spec.handoff.glyphIndex].id}`:null,carrierId:spec.handoff?.carrierId??null,visualRole:material>.7?'fieldMaterial':frame>=timing.assemblyEnd?'readingTarget':'dispersedGlyph'};
}
