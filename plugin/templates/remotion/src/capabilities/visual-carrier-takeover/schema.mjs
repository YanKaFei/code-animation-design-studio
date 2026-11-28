import {CAPABILITY_ID,PHRASE_ID,REPRESENTATIONS,VISUAL_ROLES,RELATIONS} from './grammar.mjs';
const fail=s=>{throw Error('VisualCarrierTakeover: '+s)};
const unit=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1;
const point=v=>Array.isArray(v)&&v.length===2&&v.every(unit);
const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
export const INPUT_SCHEMA={title:'VisualCarrierTakeoverSpec',type:'object',required:['capability','id','seed','carrier','states','steps','source','target','appearance','timing'],properties:{capability:{const:CAPABILITY_ID},id:{type:'string'},seed:{type:'integer'},carrier:{type:'object',required:['id','ownership','provenance']},states:{type:'array'},steps:{type:'array'},source:{type:'object'},target:{type:'object'},appearance:{type:'object'},timing:{type:'object'}}};
export function validateSpec(s){
 if(!s||s.capability!==CAPABILITY_ID||!s.id||!Number.isInteger(s.seed))fail('capability id and seed required');
 if(!s.carrier||s.carrier.id!==s.id||!s.carrier.ownership?.sourceStateId||!s.carrier.ownership?.targetStateId||!s.carrier.provenance?.kind||!s.carrier.provenance?.source)fail('stable CarrierIdentity, ownership and provenance required');
 if(!Number.isInteger(s.timing?.durationFrames)||s.timing.durationFrames<48)fail('durationFrames must be >=48');
 if(!Array.isArray(s.states)||s.states.length<2||new Set(s.states.map(x=>x.id)).size!==s.states.length)fail('unique source and target states required');
 if(!s.states.some(x=>x.id===s.carrier.ownership.sourceStateId)||!s.states.some(x=>x.id===s.carrier.ownership.targetStateId))fail('ownership refers to unknown states');
 if(!Array.isArray(s.steps)||s.steps.length<1||s.steps.length>2)fail('one or two takeover steps required');
 for(const [i,step] of s.steps.entries()){
  if(step.phraseId!==PHRASE_ID||step.carrierId!==s.id)fail('phrase must own stable carrier');
  if(!s.states.some(x=>x.id===step.fromStateId)||!s.states.some(x=>x.id===step.toStateId)||step.fromStateId===step.toStateId)fail('explicit state takeover required');
  if(!REPRESENTATIONS.includes(step.fromRepresentation?.type)||!REPRESENTATIONS.includes(step.toRepresentation?.type))fail('unsupported representation');
  if(!VISUAL_ROLES.includes(step.roleTransition?.from)||!VISUAL_ROLES.includes(step.roleTransition?.to)||step.roleTransition.from===step.roleTransition.to)fail('explicit role transition required');
  if(!RELATIONS.includes(step.targetRelation)||!point(step.fromPosition)||!point(step.toPosition))fail('spatial inheritance relation and positions required');
  if(!Number.isInteger(step.startFrame)||!Number.isInteger(step.endFrame)||step.startFrame<0||step.endFrame>=s.timing.durationFrames||step.endFrame-step.startFrame<20)fail('step frame range invalid');
  if(i&&step.startFrame<s.steps[i-1].endFrame){
   const window=step.handoffWindow;
   if((!s.handoffMap&&!s.chainGate)||!window||window.startFrame!==step.startFrame||window.endFrame!==s.steps[i-1].endFrame||window.endFrame>=step.endFrame)fail('overlap requires an explicit TakeoverHandoffWindow');
  }
  if(i&&step.fromRepresentation.type!==s.steps[i-1].toRepresentation.type)fail('chained representation must inherit');
  if(i&&step.fromStateId!==s.steps[i-1].toStateId)fail('chained state must inherit');
  if(step.motionInheritance?.velocity!==true||step.motionInheritance?.origin!==true||step.motionInheritance?.direction!==true)fail('velocity, origin and direction inheritance required');
  if(!step.sourceYield||!['recede','compress','fadeSelectively'].includes(step.sourceYield.mode))fail('source state must actively yield');
 }
 if(s.handoffMap){
  if(!Array.isArray(s.handoffMap.components)||s.handoffMap.components.length<2)fail('RepresentationHandoffMap needs at least two components');
  const ids=new Set();
  for(const c of s.handoffMap.components){
   if(!c.sourcePartId||!c.targetPartId||ids.has(c.sourcePartId)||!point(c.sourceOffset)||!point(c.targetOffset)||!unit(c.sourceSize)||!unit(c.targetSize)||!['core','orbitSeed','rim','node'].includes(c.targetShape))fail('invalid structural correspondence');
   ids.add(c.sourcePartId);
  }
  if(!unit(s.handoffMap.startProgress)||!unit(s.handoffMap.endProgress)||s.handoffMap.endProgress<=s.handoffMap.startProgress)fail('invalid handoff interval');
  for(const key of ['position','geometry','material','motion'])if(s.handoffMap.inherit?.[key]!==true)fail('handoff inheritance missing '+key);
 }
 if(s.chainGate){
  const gate=s.chainGate,link=gate.link,layout=gate.layout;
  if(s.steps.length!==2||s.timing.durationFrames!==120||!s.steps.every(x=>typeof x.id==='string'&&x.id.length))fail('chain gate requires two named phrases over 120 frames');
  if(!link||link.fromPhraseId!==s.steps[0].id||link.toPhraseId!==s.steps[1].id||link.atFrame!==s.steps[1].startFrame||link.atFrame>=s.steps[0].endFrame)fail('invalid executable phrase link');
  const channels=['position','velocity','scale','scaleVelocity','directionalMomentum','spatialOrigin','activeVisualRole'];
  if(!Array.isArray(link.channels)||channels.some(x=>!link.channels.includes(x))||new Set(link.channels).size!==link.channels.length)fail('phrase link must transfer full motion state');
  if(!layout||typeof layout.targetWord!=='string'||layout.targetWord.length<2||layout.targetWord.length>8||!Number.isFinite(layout.titleSpacing)||layout.titleSpacing<=0||layout.titleSpacing>.2||!Number.isFinite(layout.ringFinalRadius)||layout.ringFinalRadius<=.1||layout.ringFinalRadius>.6)fail('invalid chain layout');
  if(layout.ringAspect!==undefined&&(!Array.isArray(layout.ringAspect)||layout.ringAspect.length!==2||layout.ringAspect.some(v=>!Number.isFinite(v)||v<.4||v>1.8)))fail('invalid carrier aspect');
  if(layout.titleAlign!==undefined&&!['center','left'].includes(layout.titleAlign))fail('invalid title alignment');
  if(layout.titleAnchor!==undefined&&(!Array.isArray(layout.titleAnchor)||layout.titleAnchor.length!==2||layout.titleAnchor.some(v=>!Number.isFinite(v)||v<0||v>1)))fail('invalid title anchor');
  if(layout.fieldColumnSpacing!==undefined&&(!Number.isFinite(layout.fieldColumnSpacing)||layout.fieldColumnSpacing<.015||layout.fieldColumnSpacing>.06))fail('invalid target field spacing');
  if(!Array.isArray(layout.sourceFlow)||layout.sourceFlow.length!==2||!layout.sourceFlow.every(Number.isFinite)||!Array.isArray(layout.targetDirection)||layout.targetDirection.length!==2||!layout.targetDirection.every(Number.isFinite)||Math.hypot(...layout.targetDirection)<.1)fail('chain motion direction required');
 }
 if(!['lanes','title','nodes'].includes(s.source?.type)||!Array.isArray(s.source.tokens)||!s.source.tokens.length)fail('source state content invalid');
 if(!['glyphCloud','network','informationField'].includes(s.target?.type)||!Array.isArray(s.target.tokens)||!s.target.tokens.length)fail('target state content invalid');
 if(!['reference','novel','crossDomain','chain'].includes(s.design?.case))fail('case label required');
 for(const k of ['background','source','carrier','target','secondary'])if(!color(s.appearance?.[k]))fail('appearance color invalid '+k);
 return s;
}
