import {validateHingedFoldSpec, MODULE_ID} from './hinged-fold/runtime.mjs';
import {compileMotionIR} from '../lib/motion-ir.mjs';
const keys=['VisualMetaphor','SourceStructure','TransformationRule','MaterialIdentity','SpatialRelations','TemporalRelations','TargetStructure','ObservableEvidence','RuntimeRequirements'];
export function validateVisualConstructionPlan(plan){
  if(plan?.schema!=='VisualConstructionPlan/v1'||typeof plan.id!=='string'||!plan.id||typeof plan.title!=='string'||!plan.title)throw Error('Invalid VisualConstructionPlan identity');
  for(const k of keys)if(!plan[k]||typeof plan[k]!=='object'||Array.isArray(plan[k]))throw Error('Missing construction decision '+k);
  if(plan.RuntimeRequirements.moduleId!==MODULE_ID||plan.RuntimeRequirements.runtime!=='remotion-svg-2.5d'||plan.TransformationRule.kind!=='hinged-segment-fold')throw Error('Construction requires an audited module');
  if(!Array.isArray(plan.ObservableEvidence.conditions)||plan.ObservableEvidence.conditions.length<3)throw Error('Observable evidence is required');
  validateHingedFoldSpec(plan.projectModuleSpec);
  if(plan.projectModuleSpec.id!==plan.MaterialIdentity.entityId)throw Error('Material identity must own project module');
  return plan;
}
export function compileVisualConstructionPlan(plan){
  validateVisualConstructionPlan(plan);
  const spec=structuredClone(plan.projectModuleSpec),n=spec.timing.durationFrames,id=spec.id,shotId='construction-shot';
  const film={version:2,title:plan.title,seed:String(plan.seed),fps:30,width:1920,height:1080,bpm:120,
    palette:{background:spec.palette.background,ink:spec.palette.ink,accent:spec.palette.accent,muted:spec.palette.muted},
    score:{events:[],camera:[]},shots:[{id:shotId,component:'ProjectConstructionScene',durationFrames:n,holdFrames:n-spec.timing.foldEnd-1,information:plan.VisualMetaphor.statement,action:plan.TransformationRule.description,handoff:plan.TargetStructure.description,transition:{type:'cut',frames:0},props:{projectModuleId:MODULE_ID}}],visualConstructionPlan:plan};
  const ir={version:1,frameSpace:'global',fps:30,width:1920,height:1080,durationFrames:n,shots:[{id:shotId,startFrame:0,durationFrames:n,scene:'ProjectConstructionScene'}],
    entities:[{id,kind:'project-module',moduleId:MODULE_ID,space:'world',shotIds:[shotId],spec}],
    events:[{id:'project-fold-phrase',entityId:id,timeSpace:'global',startFrame:0,endFrame:n-1,easing:'linear',action:{type:'projectConstruction',moduleId:MODULE_ID,rule:'hinged-segment-fold'}}],
    sharedElements:[],score:film.score,visualConstructionPlanId:plan.id};
  film.motionIR=ir;compileMotionIR(ir,film);return film;
}
