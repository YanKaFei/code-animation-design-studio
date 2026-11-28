import {validateSpec,FIELD_TO_TYPE,TYPE_TO_FIELD} from './grammar.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const round=x=>Math.round(x*1000)/1000;
const hash=(seed,id)=>{let h=2166136261;for(const c of `${seed}:${id}`){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)/4294967296};
const hermite=(a,b,va,vb,t,d)=>{const u=clamp(t),u2=u*u,u3=u2*u;return (2*u3-3*u2+1)*a+(u3-2*u2+u)*va*d+(-2*u3+3*u2)*b+(u3-u2)*vb*d};
const vector=(a,b,va,vb,t,d)=>[0,1].map(i=>hermite(a[i],b[i],va[i],vb[i],t,d));
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const mul=(a,k)=>[a[0]*k,a[1]*k];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

export function assignedGlyph(spec,point){
 const hits=spec.geometry.glyphs.map((g,i)=>{const [bx,by,bw,bh]=g.inkBox;const minX=g.x+bx,maxX=minX+bw,minY=g.y+by,maxY=minY+bh;const dx=Math.max(minX-point.x,0,point.x-maxX),dy=Math.max(minY-point.y,0,point.y-maxY);return {i,d:Math.hypot(dx,dy)}}).sort((a,b)=>a.d-b.d||a.i-b.i);
 return hits[0].i;
}
export function materialAssignment(spec,index,ctx){
 const {width,height}=ctx,point=spec.geometry.materialPoints[index],n=spec.geometry.materialPoints.length,id=`${spec.id}:${point.id}`;
 const sourceRows=spec.source.rows,sourceCols=Math.ceil(n/sourceRows),sr=Math.floor(index/sourceCols),sc=index%sourceCols;
 const s=spec.source.region;
 const source=[width*(s[0]+s[2]*(sc+.5)/sourceCols),height*(s[1]+s[3]*(sr+.5)/sourceRows)];
 source[0]+=height*(sr/sourceRows-.5)*spec.source.direction[0]*.19;
 source[1]+=width*(sc/sourceCols-.5)*spec.source.direction[1]*.13;
 const target=[width*spec.macro.anchor[0]+(point.x-spec.geometry.width*.5)*spec.macro.scale,height*spec.macro.anchor[1]+point.y*spec.macro.scale];
 const finalRows=spec.final.rows,finalCols=Math.ceil(n/finalRows),fr=index%finalRows,fc=Math.floor(index/finalRows);
 const f=spec.final.region;
 const final=[width*(f[0]+f[2]*(fc+.5)/finalCols),height*(f[1]+f[3]*(fr+.5)/finalRows)];
 if(spec.final.topology==='diagonal-lanes')final[1]+=width*(fc/finalCols-.5)*spec.final.direction[1]*.22;
 const glyphIndex=assignedGlyph(spec,point);
 const densityX=Math.max(0,Math.min(31,Math.floor((point.x+24)/spec.geometry.maskSize[0]*32))),densityY=Math.max(0,Math.min(17,Math.floor((point.y+spec.geometry.maskBaseline)/spec.geometry.maskSize[1]*18))),densityCell=densityY*32+densityX;
 if(spec.targetDensity.cells[densityCell]<1||spec.negativeSpace.voidCells[densityCell])throw Error('Material target enters an explicitly excluded mask cell');
 return {id,index,token:spec.source.tokens[(index+Math.floor(hash(spec.seed,id)*spec.source.tokens.length))%spec.source.tokens.length],source,target,final,sourceLaneId:`source-lane-${sr}`,macroGlyphId:`${spec.id}:${spec.geometry.glyphs[glyphIndex].id}`,macroGlyphIndex:glyphIndex,finalLaneId:`final-lane-${fr}`,targetDensityCell:densityCell,outlinePoint:[point.x,point.y]};
}
export function macroGlyphCenter(spec,index,ctx){
 const g=spec.geometry.glyphs[index],box=g.inkBox;
 return [ctx.width*spec.macro.anchor[0]+(g.x+box[0]+box[2]*.5-spec.geometry.width*.5)*spec.macro.scale,ctx.height*spec.macro.anchor[1]+(g.y+box[1]+box[3]*.5)*spec.macro.scale];
}
export function evaluateMaterialField(spec,phrases,globalFrame,ctx,{carrier=null,fieldShift=[0,0],ablation='full'}={}){
 validateSpec(spec);
 if(!Number.isInteger(globalFrame)||globalFrame<0||globalFrame>=spec.timing.durationFrames||!Array.isArray(phrases)||phrases.length!==2||phrases[0].entityId!==spec.id||phrases[1].entityId!==spec.id||phrases[0].action.phraseId!==FIELD_TO_TYPE||phrases[1].action.phraseId!==TYPE_TO_FIELD)throw Error('TypographyMaterialField compiled global phrases required');
 const t=spec.timing,releaseStart=t.holdEnd+1,releaseEnd=t.durationFrames-1;
 const macroVelocity=spec.macro.flow,sourceVelocity=mul(spec.source.direction,spec.source.speed),finalVelocity=mul(spec.final.direction,spec.final.speed);
 const assignments=spec.geometry.materialPoints.map((_,i)=>materialAssignment(spec,i,ctx));
 const selectedCenter=spec.handoff?macroGlyphCenter(spec,spec.handoff.selectedGlyphIndex,ctx):null;
 const groupOrigin=selectedCenter?add(selectedCenter,mul(macroVelocity,releaseStart-t.assemblyEnd)):null;
 const materials=assignments.map(a=>{
  const sourceAtEnd=add(a.source,mul(sourceVelocity,t.sourceEnd));
  const macroAtEnd=add(a.target,mul(macroVelocity,releaseStart-t.assemblyEnd));
  const destination=add(a.final,fieldShift);
  let position,role;
  if(globalFrame<=t.sourceEnd){position=add(a.source,mul(sourceVelocity,globalFrame));role='informationMaterial';}
  else if(globalFrame<=t.assemblyEnd){position=vector(sourceAtEnd,a.target,sourceVelocity,macroVelocity,(globalFrame-t.sourceEnd)/(t.assemblyEnd-t.sourceEnd),t.assemblyEnd-t.sourceEnd);role='strokeMaterial';}
  else if(globalFrame<releaseStart){position=add(a.target,mul(macroVelocity,globalFrame-t.assemblyEnd));role='macroReadingStructure';}
  else {
   const p=(globalFrame-releaseStart)/(releaseEnd-releaseStart);
   position=vector(macroAtEnd,destination,macroVelocity,finalVelocity,p,releaseEnd-releaseStart);
   if(carrier&&spec.handoff&&a.macroGlyphIndex===spec.handoff.selectedGlyphIndex){
    const move=[carrier.center[0]-groupOrigin[0],carrier.center[1]-groupOrigin[1]];
    position=add(position,mul(move,Math.sin(Math.PI*clamp(p))));
   }
   role=spec.handoff&&a.macroGlyphIndex===spec.handoff.selectedGlyphIndex&&p<.6?'carrierMaterial':'fieldStructure';
  }
  let id=a.id,token=a.token,opacity=1;
  if(ablation==='crossfade'||ablation==='normalTitle'){
   const sourceVisible=globalFrame<t.sourceEnd+1?1:1-smooth((globalFrame-t.sourceEnd)/(t.assemblyEnd-t.sourceEnd));
   const finalVisible=globalFrame<releaseStart?0:smooth((globalFrame-releaseStart)/(releaseEnd-releaseStart));
   position=globalFrame<releaseStart?add(a.source,mul(sourceVelocity,Math.min(globalFrame,t.sourceEnd))):destination;
   opacity=globalFrame<releaseStart?sourceVisible:finalVisible;
  }
  return {...a,id,token,x:round(position[0]),y:round(position[1]),opacity:round(opacity),role,visible:position[0]>=0&&position[0]<ctx.width&&position[1]>=0&&position[1]<ctx.height};
 });
 const extraMaterials=[];
 if(ablation==='noIdentity'&&globalFrame>t.sourceEnd){
  if(globalFrame<releaseStart){
   const fade=smooth((globalFrame-t.sourceEnd)/(t.assemblyEnd-t.sourceEnd));
   for(const m of materials){
    const old=add(m.source,mul(sourceVelocity,globalFrame));
    extraMaterials.push({...m,id:`${spec.id}:old-source-${m.index}`,x:round(old[0]),y:round(old[1]),opacity:round(1-fade),role:'informationMaterial'});
    m.id=`${spec.id}:replacement-type-${m.index}`;m.token=spec.source.tokens[(m.index+3)%spec.source.tokens.length];
    m.x=round(m.target[0]+macroVelocity[0]*Math.max(0,globalFrame-t.assemblyEnd));
    m.y=round(m.target[1]+macroVelocity[1]*Math.max(0,globalFrame-t.assemblyEnd));
    m.opacity=round(fade);
   }
  }else{
   const fade=smooth((globalFrame-releaseStart)/(releaseEnd-releaseStart));
   for(const m of materials){
    const old=add(m.target,mul(macroVelocity,globalFrame-t.assemblyEnd));
    extraMaterials.push({...m,id:`${spec.id}:old-type-${m.index}`,x:round(old[0]),y:round(old[1]),opacity:round(1-fade),role:'macroReadingStructure'});
    m.id=`${spec.id}:replacement-field-${m.index}`;m.token=spec.source.tokens[(m.index+5)%spec.source.tokens.length];
    m.x=round(aFinalX(m,fieldShift));m.y=round(aFinalY(m,fieldShift));m.opacity=round(fade);
   }
  }
 }
 const phase=globalFrame<=t.sourceEnd?'SOURCE_FIELD':globalFrame<=t.assemblyEnd?'FIELD_TO_TYPE':globalFrame<releaseStart?'MACRO_TYPE':'TYPE_TO_FIELD';
 const activePhrase=globalFrame<=t.holdEnd?FIELD_TO_TYPE:TYPE_TO_FIELD;
 return {globalFrame,phase,activePhrase,materials,extraMaterials,selectedCenter,carrierId:spec.handoff?.carrierId??null,macroReadability:materials.filter(m=>distance([m.x,m.y],m.target)<ctx.height*.035).length/materials.length,materialCount:materials.length};
}
const aFinalX=(m,shift)=>m.final[0]+shift[0];
const aFinalY=(m,shift)=>m.final[1]+shift[1];
