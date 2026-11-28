// Pure global-frame representation handoff. All velocities are pixels per frame.
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const hash=(seed,n)=>{let x=(seed+n*374761393)|0;x=(x^(x>>>13))*1274126177|0;return ((x^(x>>>16))>>>0)/4294967296};
const vec=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const scale=(a,k)=>[a[0]*k,a[1]*k];
const norm=a=>Math.hypot(...a);
const rgba=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const blendColor=(a,b,t)=>'#'+rgba(a).map((v,i)=>Math.round(mix(v,rgba(b)[i],t)).toString(16).padStart(2,'0')).join('');
function hermite(a,b,va,vb,u,duration){
 const t=clamp(u),t2=t*t,t3=t2*t;
 const h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;
 return [0,1].map(i=>h00*a[i]+h10*va[i]*duration+h01*b[i]+h11*vb[i]*duration);
}
function firstMotion(step,frame,ctx){
 const d=step.endFrame-step.startFrame,t=clamp((frame-step.startFrame)/d);
 const settling=step.motionCurve==='settle';
 const e=settling?t*t*(3-2*t):t*t*(2-t),de=(settling?(6*t-6*t*t):(4*t-3*t*t))/d;
 const a=[step.fromPosition[0]*ctx.width,step.fromPosition[1]*ctx.height],b=[step.toPosition[0]*ctx.width,step.toPosition[1]*ctx.height];
 return {center:vec(a,b,e),velocity:scale(sub(b,a),de),scale:mix(.58,1.75,e),expansionRate:1.17*de,angularVelocity:.014,spatialOrigin:a};
}
export function motionAt(spec,frame,ctx,diagnostic='none'){
 const first=spec.steps[0],second=spec.steps[1];
 if(!second||frame<second.startFrame)return {...firstMotion(first,frame,ctx),stepIndex:0};
 const handoff=firstMotion(first,second.startFrame,ctx),d=second.endFrame-second.startFrame,t=clamp((frame-second.startFrame)/d);
 const target=[second.toPosition[0]*ctx.width,second.toPosition[1]*ctx.height];
 const initialVelocity=diagnostic==='noInheritance'?[0,0]:handoff.velocity;
 const center=hermite(handoff.center,target,initialVelocity,[0,0],t,d);
 const delta=.001,following=hermite(handoff.center,target,initialVelocity,[0,0],Math.min(1,t+delta),d);
 const velocity=scale(sub(following,center),1/(d*delta));
 const expansionStart=diagnostic==='noInheritance'?0:handoff.expansionRate;
 const scaleStart=handoff.scale;
 const visualScale=hermite([scaleStart,0],[2.55,0],[expansionStart,0],[0,0],t,d)[0];
 const nextScale=hermite([scaleStart,0],[2.55,0],[expansionStart,0],[0,0],Math.min(1,t+delta),d)[0];
 return {center,velocity,scale:visualScale,expansionRate:(nextScale-visualScale)/(d*delta),angularVelocity:diagnostic==='noInheritance'?0:handoff.angularVelocity*(1-t),spatialOrigin:handoff.spatialOrigin,stepIndex:1,handoffState:handoff};
}
function sourceItems(spec,frame,ctx,yieldAmount){
 const {width,height}=ctx,items=[];
 if(spec.source.type==='title'){
  const tokens=spec.source.tokens.filter((token,i)=>!(i===spec.source.tokens.length-1&&token===spec.carrier.symbol));
  tokens.forEach((text,i)=>items.push({id:`source-${i}`,text,x:width*(.17+i*.115)-yieldAmount*width*.07,y:height*.49,opacity:1-yieldAmount*.9,scale:1-yieldAmount*.16,large:true}));
 }else{
  for(let i=0;i<58;i++)items.push({id:`source-${i}`,text:spec.source.tokens[i%spec.source.tokens.length],x:width*(.1+.8*hash(spec.seed,i))-yieldAmount*width*.05,y:height*(.11+.78*hash(spec.seed+4,i)),opacity:(1-yieldAmount*.91)*.75,scale:1});
 }
 return items;
}
export function evaluateHandoff(spec,frame,ctx,diagnostic='none'){
 const {width,height}=ctx,steps=spec.steps,motion=motionAt(spec,frame,ctx,diagnostic),index=motion.stepIndex,step=steps[index];
 const p=clamp((frame-step.startFrame)/(step.endFrame-step.startFrame));
 const map=spec.handoffMap;
 const overlapSourceProgress=index===1?(step.startFrame-steps[0].startFrame)/(steps[0].endFrame-steps[0].startFrame):0;
 const inheritedShape=index===1?smooth((overlapSourceProgress-map.startProgress)/(map.endProgress-map.startProgress)):0;
 const h=index===1?mix(inheritedShape,1,smooth(p)):smooth((p-map.startProgress)/(map.endProgress-map.startProgress));
 const lead=steps.length>1?clamp((frame-steps[0].startFrame)/(steps[0].endFrame-steps[0].startFrame)):p;
 const yieldAmount=diagnostic==='noSourceYield'?0:smooth((lead-.18)/.54);
 const baseSize=Math.min(width,height)*.14*motion.scale;
 const components=map.components.map((part,i)=>{
  const source=[(part.sourceOffset[0]-.5)*baseSize,(part.sourceOffset[1]-.5)*baseSize];
  const target=[(part.targetOffset[0]-.5)*baseSize*1.8,(part.targetOffset[1]-.5)*baseSize*1.8];
  const local=vec(source,target,h),position=add(motion.center,local);
  return {id:part.sourcePartId,targetPartId:part.targetPartId,shape:part.targetShape,x:position[0],y:position[1],radius:mix(part.sourceSize,part.targetSize,h)*baseSize,ringness:part.targetShape==='core'||part.targetShape==='rim'?h:0,color:blendColor(spec.appearance.carrier,spec.appearance.target,h*.8),brightness:mix(1,1.22,h),opacity:1,sourceOffset:source,targetOffset:target};
 });
 // Targets are seeded from mapped components, not from an unrelated center.
 const emerge=smooth((p-.24)/.7),targetItems=[];
 const startFrame=step.startFrame+Math.round((step.endFrame-step.startFrame)*.24);
 const seedMotion=motionAt(spec,startFrame,ctx,diagnostic);
 const seedSize=Math.min(width,height)*.14*seedMotion.scale;
 const shapeAt=q=>index===1?mix(inheritedShape,1,smooth(q)):smooth((q-map.startProgress)/(map.endProgress-map.startProgress));
 const seedProgress=(startFrame-step.startFrame)/(step.endFrame-step.startFrame);
 const seedShape=shapeAt(seedProgress),nextShape=shapeAt(seedProgress+1/(step.endFrame-step.startFrame));
 for(let i=0;i<54;i++){
  const part=map.components[i%map.components.length];
  const sourceLocal=[(part.sourceOffset[0]-.5)*seedSize,(part.sourceOffset[1]-.5)*seedSize];
  const targetLocal=[(part.targetOffset[0]-.5)*seedSize*1.8,(part.targetOffset[1]-.5)*seedSize*1.8];
  const local=vec(sourceLocal,targetLocal,seedShape);
  const origin=add(seedMotion.center,local);
  const angle=2*Math.PI*hash(spec.seed+31,i),radial=(.07+.43*hash(spec.seed+37,i))*Math.min(width,height);
  const destination=[step.toPosition[0]*width+Math.cos(angle)*radial,step.toPosition[1]*height+Math.sin(angle)*radial*.67];
  const outward=[Math.cos(angle),Math.sin(angle)*.67];
  const mappedVelocity=sub(vec(sourceLocal,targetLocal,nextShape),local);
  const inherited=diagnostic==='noInheritance'?[0,0]:add(add(seedMotion.velocity,mappedVelocity),scale(outward,seedMotion.expansionRate*seedSize*2.2));
  const u=clamp((frame-startFrame)/(step.endFrame-startFrame));
  const position=hermite(origin,destination,inherited,[0,0],u,step.endFrame-startFrame);
  targetItems.push({id:`target-${i}`,text:spec.target.tokens[i%spec.target.tokens.length],x:position[0],y:position[1],opacity:emerge*(.36+.55*hash(spec.seed+45,i)),size:11+10*hash(spec.seed+51,i),origin,inheritedVelocity:inherited});
 }
 if(steps.length>1&&index===0)targetItems.length=0;
 if(diagnostic==='hardCut'){
  const visible=p>=.5;
  for(const item of targetItems)item.opacity=visible?item.opacity:0;
  for(const part of components)part.opacity=visible?0:1;
 }
 const role=index===1?(p<.72?'generator':'fieldAnchor'):(p<.16?step.roleTransition.from:p<.48?'hero':steps.length>1?'transitionCarrier':p<.82?'transitionCarrier':step.roleTransition.to);
 const representation=index===0?(h<.62?step.fromRepresentation.type:step.toRepresentation.type):(p<.62?step.fromRepresentation.type:step.toRepresentation.type);
 const identity={id:spec.id,role,representation,state:index===0?step.fromStateId:step.toStateId,ownership:spec.carrier.ownership,provenance:spec.carrier.provenance};
 return {identity,stepIndex:index,phase:p,center:motion.center,velocity:motion.velocity,scale:motion.scale,expansionRate:motion.expansionRate,angularVelocity:motion.angularVelocity,spatialOrigin:motion.spatialOrigin,components,sourceItems:sourceItems(spec,frame,ctx,yieldAmount),carrierItems:[],targetItems,sourceYield:yieldAmount,targetEmergence:emerge,diagnostic,render:{from:step.fromRepresentation.type,to:step.toRepresentation.type},fromWeight:0,toWeight:0,metrics:{identityContinuous:true,sourceYield:yieldAmount,carrierVelocity:norm(motion.velocity),targetInheritedVelocity:diagnostic==='noInheritance'?0:norm(targetItems[0]?.inheritedVelocity??[0,0]),targetOriginDistance:0},handoff:{mapping:map.components.map(c=>({sourcePartId:c.sourcePartId,targetPartId:c.targetPartId})),overlap:step.handoffWindow??null}};
}
