// A single global-frame MotionIR capability event owns two linked phrases.
// Phrase B consumes Phrase A's sampled output state; diagnostic modes only
// neutralize that input state or replace the transition with an actual cut.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const mul=(a,k)=>[a[0]*k,a[1]*k];
const length=a=>Math.hypot(a[0],a[1]);
const unit=a=>length(a)>1e-9?mul(a,1/length(a)):[1,0];
const hash=(seed,n)=>{let x=(seed+n*374761393)|0;x=(x^(x>>>13))*1274126177|0;return ((x^(x>>>16))>>>0)/4294967296};
const hermite=(a,b,va,vb,t,d)=>{t=clamp(t);const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*va*d+(-2*t3+3*t2)*b+(t3-t2)*vb*d};
const hDerivative=(a,b,va,vb,t,d)=>{t=clamp(t);return ((6*t*t-6*t)*a+(3*t*t-4*t+1)*va*d+(-6*t*t+6*t)*b+(3*t*t-2*t)*vb*d)/d};
const hVector=(a,b,va,vb,t,d)=>[0,1].map(i=>hermite(a[i],b[i],va[i],vb[i],t,d));
const hVelocity=(a,b,va,vb,t,d)=>[0,1].map(i=>hDerivative(a[i],b[i],va[i],vb[i],t,d));
const pixel=(p,{width,height})=>[p[0]*width,p[1]*height];

export function phraseAOutput(spec,frame,ctx){
 const step=spec.steps[0],a=pixel(step.fromPosition,ctx),b=pixel(step.toPosition,ctx);
 const begin=12,d=step.endFrame-begin,u=clamp((frame-begin)/d),e=u*u*(2-u),de=(4*u-3*u*u)/d;
 const center=add(a,mul(sub(b,a),e)),velocity=mul(sub(b,a),de);
 const radius=Math.min(ctx.width,ctx.height)*(.018+.32*e);
 const radiusVelocity=Math.min(ctx.width,ctx.height)*.32*de;
 return {position:center,velocity,radius,scale:radius/Math.min(ctx.width,ctx.height),scaleVelocity:radiusVelocity/Math.min(ctx.width,ctx.height),directionalMomentum:velocity,spatialOrigin:a,activeVisualRole:frame<22?'support':frame<46?'hero':'transitionCarrier',radiusVelocity};
}

export function phraseBInitialMotionState(spec,ctx,diagnostic='none'){
 const state=phraseAOutput(spec,spec.chainGate.link.atFrame,ctx);
 if(diagnostic!=='noInheritance')return state;
 return {...state,velocity:[0,0],scaleVelocity:0,radiusVelocity:0,directionalMomentum:[0,0]};
}

export function phraseBState(spec,frame,ctx,diagnostic='none'){
 const link=spec.chainGate.link,initial=phraseBInitialMotionState(spec,ctx,diagnostic);
 const end=spec.steps[1].endFrame,d=end-link.atFrame,t=clamp((frame-link.atFrame)/d);
 const destination=pixel(spec.steps[1].toPosition,ctx),zero=[0,0];
 const position=hVector(initial.position,destination,initial.velocity,zero,t,d);
 const velocity=hVelocity(initial.position,destination,initial.velocity,zero,t,d);
 const targetRadius=Math.min(ctx.width,ctx.height)*spec.chainGate.layout.ringFinalRadius;
 const radius=hermite(initial.radius,targetRadius,initial.radiusVelocity,0,t,d);
 const radiusVelocity=hDerivative(initial.radius,targetRadius,initial.radiusVelocity,0,t,d);
 return {position,velocity,radius,scale:radius/Math.min(ctx.width,ctx.height),scaleVelocity:radiusVelocity/Math.min(ctx.width,ctx.height),directionalMomentum:velocity,spatialOrigin:initial.spatialOrigin,activeVisualRole:frame<link.atFrame+13?initial.activeVisualRole:frame<end-20?'generator':'fieldAnchor',radiusVelocity};
}

function sourceField(spec,frame,ctx,motion,hardCut){
 const {width,height}=ctx,items=[];
 const yieldAmount=hardCut?1:smooth((frame-34)/66);
 for(let row=0;row<9;row++)for(let col=0;col<18;col++){
  const i=row*18+col,flow=spec.chainGate.layout.sourceFlow;
  const base=[((col+.5)*width/18+frame*flow[0]+row*11+width*3)%(width+80)-40,(row+.7)*height/10+frame*flow[1]];
  const delta=sub(base,motion.position),dist=length(delta),front=motion.radius+height*.11;
  const engagement=smooth((frame-18)/40),pressure=smooth((front-dist)/(height*.19));
  const pushed=add(base,mul(unit(delta),engagement*pressure*Math.max(0,front-dist)));
  items.push({id:`source-${i}`,text:spec.source.tokens[i%spec.source.tokens.length],x:pushed[0],y:pushed[1],opacity:hardCut?0:(.34+.18*hash(spec.seed,i))*(1-yieldAmount),scale:.78+.42*hash(spec.seed+5,i)});
 }
 return {items,yieldAmount};
}

function targetDestinations(spec,ctx){
 const layout=spec.chainGate.layout,word=[...layout.targetWord],center=pixel(spec.steps[1].toPosition,ctx);
 const titleOrigin=layout.titleAnchor?pixel(layout.titleAnchor,ctx):center;
 const finalRadius=Math.min(ctx.width,ctx.height)*layout.ringFinalRadius,aspect=layout.ringAspect??[1,1];
 const rx=finalRadius*aspect[0],ry=finalRadius*aspect[1],stroke=Math.max(2,finalRadius*.13);
 const titleSize=Math.min(ctx.height*.145,ry*.65);
 const verticalFraction=Math.min(.99,(Math.abs(titleOrigin[1]-center[1])+titleSize*.62)/Math.max(1,ry));
 const innerHalf=Math.max(titleSize*.38,rx*Math.sqrt(1-verticalFraction*verticalFraction)-stroke*1.25-titleSize*.58);
 const spacing=Math.min(layout.titleSpacing*ctx.width,word.length>1?2*innerHalf/(word.length-1):0);
 const preferredFirst=layout.titleAlign==='left'?titleOrigin[0]:titleOrigin[0]-(word.length-1)*spacing/2;
 const first=Math.max(center[0]-innerHalf,Math.min(center[0]+innerHalf-(word.length-1)*spacing,preferredFirst));
 const title=word.map((text,i)=>({id:`title-${i}`,text,position:[first+i*spacing,titleOrigin[1]],size:titleSize,alpha:1,large:true}));
 const field=[];
 const rowOffsets=[-2.15,-1.35,1.35,2.15];
 for(let i=0;i<72;i++){
  const col=i%18,row=Math.floor(i/18),text=spec.target.tokens[i%spec.target.tokens.length];
  field.push({id:`field-${i}`,text,position:[center[0]+(col-8.5)*ctx.width*(layout.fieldColumnSpacing??.037),center[1]+rowOffsets[row]*ctx.height*.087],size:ctx.height*(.019+.009*hash(spec.seed+71,i)),alpha:.35+.3*hash(spec.seed+81,i),large:false});
 }
 return [...title,...field];
}

function targetField(spec,frame,ctx,diagnostic,hardCut){
 const link=spec.chainGate.link,items=targetDestinations(spec,ctx),target=[];
 const bias=unit(spec.chainGate.layout.targetDirection);
 const aspect=spec.chainGate.layout.ringAspect??[1,1];
 for(let i=0;i<items.length;i++){
  const item=items[i],release=link.atFrame+(i<spec.chainGate.layout.targetWord.length?i*2:(i%9)*2);
  const emit=phraseBState(spec,release,ctx,diagnostic),angle=2*Math.PI*hash(spec.seed+17,i)+Math.atan2(bias[1],bias[0])*.35;
  const radial=[Math.cos(angle)*aspect[0],Math.sin(angle)*aspect[1]],origin=add(emit.position,mul(radial,emit.radius));
  const initialVelocity=diagnostic==='noInheritance'?[0,0]:add(emit.velocity,mul(radial,emit.radiusVelocity));
  const d=Math.max(1,spec.timing.durationFrames-1-release),t=clamp((frame-release)/d);
  const position=hardCut?item.position:hVector(origin,item.position,initialVelocity,[0,0],t,d);
  const velocity=hardCut?[0,0]:hVelocity(origin,item.position,initialVelocity,[0,0],t,d);
  const opacity=hardCut?item.alpha:frame<release?0:item.alpha*smooth((frame-release)/(item.large?11:14));
  target.push({id:item.id,text:item.text,x:position[0],y:position[1],opacity,size:item.size,large:item.large,velocity,origin,initialVelocity});
 }
 return target;
}

export function evaluateChainGate(spec,frame,ctx,diagnostic='none'){
 const link=spec.chainGate.link,hardCut=diagnostic==='hardCut'&&frame>=link.atFrame;
 const a=phraseAOutput(spec,Math.min(frame,link.atFrame),ctx);
 const state=hardCut?{...phraseBState(spec,spec.timing.durationFrames-1,ctx,'none'),velocity:[0,0],radiusVelocity:0,scaleVelocity:0,activeVisualRole:'fieldAnchor'}:frame<link.atFrame?phraseAOutput(spec,frame,ctx):phraseBState(spec,frame,ctx,diagnostic);
 const source=sourceField(spec,frame,ctx,state,hardCut),targetItems=targetField(spec,frame,ctx,diagnostic,hardCut);
 if(frame<link.atFrame)for(const item of targetItems)item.opacity=0;
 const ringOpacity=hardCut?1:smooth((frame-18)/18);
 const symbolOpacity=hardCut?0:1-smooth((frame-22)/39);
 const identity={id:spec.id,representation:frame<38?'punctuation':frame<100?'portal':'fieldAnchor',role:state.activeVisualRole,state:frame<link.atFrame?'source':frame<100?'intermediate':'target',ownership:spec.carrier.ownership,provenance:spec.carrier.provenance};
 const ring={id:'carrier-ring',targetPartId:'field-origin',x:state.position[0],y:state.position[1],radius:state.radius,...(spec.chainGate.layout.ringAspect?{radiusX:state.radius*spec.chainGate.layout.ringAspect[0],radiusY:state.radius*spec.chainGate.layout.ringAspect[1]}:{}),ringness:1,color:spec.appearance.carrier,brightness:1.05,opacity:ringOpacity};
 const carrierItems=[{id:'carrier-symbol',text:spec.carrier.symbol,x:state.position[0],y:state.position[1],opacity:symbolOpacity,size:ctx.height*.105}];
 const sourceOccupancy=source.items.filter(x=>x.opacity>.05&&x.x>=0&&x.x<ctx.width&&x.y>=0&&x.y<ctx.height).length;
 const targetOccupancy=targetItems.filter(x=>x.opacity>.05&&x.x>=0&&x.x<ctx.width&&x.y>=0&&x.y<ctx.height).length;
 const targetMeanVelocity=targetItems.reduce((sum,x)=>sum+(x.opacity>.05?length(x.velocity):0),0)/Math.max(1,targetOccupancy);
 return {identity,stepIndex:frame<link.atFrame?0:1,phase:frame/(spec.timing.durationFrames-1),center:state.position,velocity:state.velocity,scale:state.scale,scaleVelocity:state.scaleVelocity,expansionRate:state.radiusVelocity,spatialOrigin:state.spatialOrigin,sourceItems:source.items,carrierItems,components:[ring],targetItems,sourceYield:source.yieldAmount,targetEmergence:targetOccupancy/targetItems.length,diagnostic,render:{from:'punctuation',to:'fieldAnchor'},fromWeight:0,toWeight:0,phraseLink:{from:spec.steps[0].id,to:spec.steps[1].id,atFrame:link.atFrame,outputMotionState:a,initialMotionState:phraseBInitialMotionState(spec,ctx,diagnostic)},metrics:{sourceOccupancy,targetOccupancy,targetMeanVelocity,carrierSpeed:length(state.velocity),radius:state.radius,radiusVelocity:state.radiusVelocity}};
}
