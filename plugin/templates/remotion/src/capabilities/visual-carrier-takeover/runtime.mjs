import {validateSpec} from './schema.mjs';
import {carrierIdentityAt} from './roles.mjs';
import {takeoverPhase} from './phrases.mjs';
import {evaluateHandoff} from './handoff.mjs';
import {evaluateChainGate} from './chain-gate.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const hash=(seed,n)=>{let x=(seed+n*374761393)|0;x=(x^(x>>>13))*1274126177|0;return ((x^(x>>>16))>>>0)/4294967296};
const mix=(a,b,t)=>a+(b-a)*t;
const xy=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const polar=(angle,r)=>[Math.cos(angle)*r,Math.sin(angle)*r];

export function evaluateTakeover(spec,phrase,frame,{width,height},diagnostic='none'){
 validateSpec(spec);
 if(phrase?.action?.phraseId!=='TAKE_OVER_STATE'||phrase.entityId!==spec.id)throw Error('Compiled MotionIR takeover phrase required');
 if(spec.chainGate){
  if(JSON.stringify(phrase.action.phraseLinks)!==JSON.stringify([spec.chainGate.link]))throw Error('Compiled MotionIR phrase-to-phrase link required');
  return evaluateChainGate(spec,frame,{width,height},diagnostic);
 }
 if(spec.handoffMap)return evaluateHandoff(spec,frame,{width,height},diagnostic);
 const steps=spec.steps;
 let index=steps.findIndex(s=>frame<=s.endFrame);
 if(index<0)index=steps.length-1;
 const step=steps[index],p=clamp((frame-step.startFrame)/(step.endFrame-step.startFrame));
 const phase=takeoverPhase(p,{heldSource:(spec.design.case==='chain'&&index>0)||spec.carrier.provenance.kind==='identity-ablation-replacement',hardCut:diagnostic==='hardCut'});
 const effectiveYield=phase.sourceYield,emerge=phase.targetEmergence;
 const from=[step.fromPosition[0]*width,step.fromPosition[1]*height];
 const to=[step.toPosition[0]*width,step.toPosition[1]*height];
 const movement=spec.design.case==='chain'?p:smooth((p-.19)/.68);
 const center=xy(from,to,movement);
 const centerNext=xy(from,to,Math.min(1,spec.design.case==='chain'?p+.001:smooth((p+.001-.19)/.68)));
 const velocity=spec.design.case==='chain'?[(to[0]-from[0])/(step.endFrame-step.startFrame),(to[1]-from[1])/(step.endFrame-step.startFrame)]:[(centerNext[0]-center[0])*1000/(step.endFrame-step.startFrame),(centerNext[1]-center[1])*1000/(step.endFrame-step.startFrame)];
 const identity=carrierIdentityAt(spec,step,p);
 const sourceAlpha=diagnostic==='noSourceYield'?1:1-effectiveYield*.91;
 const sourceShift=diagnostic==='noSourceYield'?0:effectiveYield*width*.09;
 const sourceCompression=diagnostic==='noSourceYield'?1:1-effectiveYield*.22;
 const sourceItems=[];
 if(spec.source.type==='lanes'){
  for(let row=0;row<10;row++)for(let col=0;col<26;col++){
   const n=row*26+col;
   sourceItems.push({id:`source-${n}`,text:spec.source.tokens[n%spec.source.tokens.length],x:(col+.5)*width/26+(row%2)*9-sourceShift,y:(row+.6)*height/10,opacity:sourceAlpha*(.35+.3*hash(spec.seed,n)),scale:sourceCompression});
  }
 }else if(spec.source.type==='title'){
  spec.source.tokens.forEach((token,i)=>sourceItems.push({id:`source-${i}`,text:token,x:width*(.17+i*.115)-sourceShift,y:height*.49,opacity:sourceAlpha,scale:sourceCompression,large:true}));
 }else{
  for(let i=0;i<58;i++)sourceItems.push({id:`source-${i}`,text:spec.source.tokens[i%spec.source.tokens.length],x:width*(.1+.8*hash(spec.seed,i)),y:height*(.11+.78*hash(spec.seed+4,i)),opacity:sourceAlpha*.75,scale:sourceCompression});
 }
 const carrierItems=[];
 const glyphCount=spec.design.case==='reference'?230:72;
 if(step.fromRepresentation.type==='radialCluster'||step.toRepresentation.type==='distributedField'||step.fromRepresentation.type==='distributedField'){
  for(let i=0;i<glyphCount;i++){
   const petal=i%6,angle=2*Math.PI*(i/glyphCount*13+hash(spec.seed,i)*.05);
   const radial=18+Math.sqrt(hash(spec.seed+1,i))*Math.min(width,height)*.21;
   const a=polar(angle,radial);
   const origin=[from[0]+a[0]+(petal-2.5)*width*.035,from[1]+a[1]*.66];
   const target=[width*(.04+.92*hash(spec.seed+11,i)),height*(.04+.92*hash(spec.seed+17,i))];
   const scatter=smooth((p-.34)/.6);
   const drift=diagnostic==='noInheritance'?[0,0]:[(center[0]-from[0])*(1-scatter),(center[1]-from[1])*(1-scatter)];
   let itemX=mix(origin[0],target[0],scatter)+drift[0],itemY=mix(origin[1],target[1],scatter)+drift[1];
   if(diagnostic==='hardCut'&&p>=.5){itemX=target[0];itemY=target[1];}
   carrierItems.push({id:`matter-${i}`,text:spec.target.tokens[i%spec.target.tokens.length],x:itemX,y:itemY,opacity:Math.min(1,.45+scatter*.45),size:9+hash(spec.seed+8,i)*13});
  }
 }
 const targetItems=[];
 if(spec.target.type!=='glyphCloud'&&!(spec.design.case==='chain'&&index===0))for(let i=0;i<44;i++){
  const angle=2*Math.PI*hash(spec.seed+31,i),radius=(.08+.35*hash(spec.seed+37,i))*Math.min(width,height);
  const destination=[to[0]+Math.cos(angle)*radius,to[1]+Math.sin(angle)*radius*.68];
  const inheritedOrigin=diagnostic==='noInheritance'?to:center;
  const position=xy(inheritedOrigin,destination,emerge);
  targetItems.push({id:`target-${i}`,text:spec.target.tokens[i%spec.target.tokens.length],x:position[0],y:position[1],opacity:emerge*(.35+.6*hash(spec.seed+45,i)),size:12+9*hash(spec.seed+51,i)});
 }
 let fromWeight=phase.fromWeight,toWeight=phase.toWeight;
 if(diagnostic==='hardCut'){
  fromWeight=p<.5?1:0;toWeight=p<.5?0:1;
  for(const item of sourceItems)item.opacity=p<.5?item.opacity:0;
  for(const item of targetItems){item.opacity=p<.5?0:1;item.x=to[0]+(item.x-center[0]);item.y=to[1]+(item.y-center[1]);}
  for(const item of carrierItems)item.opacity=p<.5?item.opacity:.9;
 }
 return {identity,stepIndex:index,phase:p,center,velocity,fromWeight,toWeight,sourceItems,carrierItems,targetItems,sourceYield:diagnostic==='noSourceYield'?0:effectiveYield,targetEmergence:emerge,diagnostic,render:{from:step.fromRepresentation.type,to:step.toRepresentation.type},metrics:{identityContinuous:identity.id===spec.id,sourceYield:diagnostic==='noSourceYield'?0:effectiveYield,targetOriginDistance:diagnostic==='noInheritance'?Math.hypot(to[0]-center[0],to[1]-center[1]):0,carrierVelocity:Math.hypot(...velocity),targetInheritedVelocity:diagnostic==='noInheritance'?0:Math.hypot(...velocity)}};
}
