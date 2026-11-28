import {compileRenderAwareFilm,visualIntentContract} from './render-aware.mjs';
import {validateDiversityPlan} from './diversity-plan.mjs';

const clone=x=>structuredClone(x);

/** A constraint record, never reduced to an aesthetic score. */
export function revisionTradeoffModel(plan,{caseId,variant}){
 const contract=visualIntentContract(plan);
 const shared={schema:'RevisionTradeoffModel/v1',caseId,variant,planId:plan.id,
  intentContract:contract.schema,globalTime:'MotionIR globalFrame',
  decisionPolicy:'Check the defect and every invariant separately. Leave a conflict unresolved for human direction.'};
 if(caseId==='A')return {...shared,primaryIntent:'Monumental typography generated from visibly moving character material on the selected music phrase.',
  defect:'An early independent solid title can weaken the perceived material-to-title formation.',
  invariants:['Same title, micro-material identities, font, seven-second music clip and accent at F122','A clearly readable hero hold','No new glyph morph or independent material regeneration'],
  allowedTradeoffs:['A slightly later point of maximum solid ink if material causality reads better'],
  regressionRisks:['Less immediate impact at F135','Micro-glyph texture may still read as a separate layer']};
 if(caseId==='B')return {...shared,primaryIntent:'A legible, substantial spatial plane held in a precise field of negative space.',
  defect:'The safe-scale fix avoids clipping but diminishes the plane and attached text.',
  invariants:['Same surface identity, text, material, depth ordering and seven-second duration','Unintended viewport clipping remains absent','Camera/object relation remains spatial'],
  allowedTradeoffs:['Slightly less extreme side void to recover surface weight'],
  regressionRisks:['Camera reframe may crop a moving corner','Foreground plane may compete with rear depth cue']};
 if(caseId==='C')return {...shared,primaryIntent:'A persistent reading target with directional information continuing to reorganize around it.',
  defect:'Long static title hold leaves peripheral field with little visible structural development.',
  invariants:['Same title reading window, content, field entity and six-second duration','No arbitrary title disappearance','No random particles, flicker or camera shake'],
  allowedTradeoffs:['More peripheral field visibility while the title stays dominant'],
  regressionRisks:['Field may compete with title','Existing lane motion may lack a clear compositional destination']};
 throw Error(`Unknown tradeoff case ${caseId}`);
}

/** One controlled revision per case; the other candidate is the unmodified accepted R2 baseline. */
export function tradeoffCandidate(baselinePlan,caseId){
 const p=clone(baselinePlan);p.id=`${p.id}-tradeoff-${caseId.toLowerCase()}2`;
 const before=clone({visualStates:p.visualStates,compositionPlan:p.compositionPlan,musicDecision:p.musicDecision});
 const intent=visualIntentContract(p);
 const strategy=intent.style==='MONUMENTAL_TYPOGRAPHY'?'material-led-title-establishment':
  intent.style==='SPATIAL_MINIMALISM'?'camera-object-reframe':
  p.visualStates.at(-1)?.textRole==='hero'&&p.capabilityUsage.includes('structured-information-field')?
   'persistent-reading-with-field-development':null;
 if(strategy==='material-led-title-establishment'){
  const materialState=p.visualStates.find(s=>s.textRole==='material'),hero=p.visualStates.find(s=>s.textRole==='hero');
  if(!materialState||!hero||!p.capabilityUsage.includes('typography-material-field'))throw Error('A requires material and hero');
  p.compositionPlan.materialTitleHandoff={mode:'material-led',sourceEntityId:'material-main',
   startFrame:hero.startFrame+1,endFrame:Math.min(hero.endFrame,hero.startFrame+37),
   relation:'Aligned macro silhouette and moving micro-material persist through the solid-title representation handoff.'};
 }else if(strategy==='camera-object-reframe'){
  if(!p.capabilityUsage.includes('spatial-stage'))throw Error('B requires spatial-stage');
  p.compositionPlan.spatialReframe={middleScale:.84,terminalScale:.72,
   middleCameraPosition:[.85,.55,7.1],middleCameraTarget:[0,0,0],terminalCameraPosition:[.5,.28,6.2]};
 }else if(strategy==='persistent-reading-with-field-development'){
  const last=p.visualStates.at(-1);
  if(!p.capabilityUsage.includes('structured-information-field')||last.textRole!=='hero')throw Error('C requires field and persistent title');
  last.mainVisual='field-reflow';
  p.compositionPlan.supportFieldVisibility={glyphStride:1,opacity:.85,laneOpacity:.28};
 }else throw Error(`No applicable revision strategy for ${p.id}`);
 validateDiversityPlan(p);
 return {plan:p,decision:{caseId,strategy,fromPlanId:baselinePlan.id,toPlanId:p.id,before,
  after:{visualStates:p.visualStates,compositionPlan:p.compositionPlan,musicDecision:p.musicDecision},
  tradeoff:revisionTradeoffModel(p,{caseId,variant:`${caseId}2`})}};
}

export function compileTradeoffFilm(plan,options){return compileRenderAwareFilm(plan,options);}
