import {validateFieldSpec,MODULE_ID} from './runtime.mjs';
import {compileMotionIR} from '../../lib/motion-ir.mjs';
const required=['VisualMetaphor','SourceStructure','TransformationRule','MaterialIdentity','SpatialRelations','TemporalRelations','TargetStructure','ObservableEvidence','RuntimeRequirements'];
export function compileFieldConstructionPlan(plan){
 if(plan?.schema!=='VisualConstructionPlan/v1'||typeof plan.id!=='string'||!plan.id||typeof plan.title!=='string')throw Error('Invalid construction plan');
 for(const k of required)if(!plan[k]||typeof plan[k]!=='object'||Array.isArray(plan[k]))throw Error('Missing '+k);
 if(plan.RuntimeRequirements.moduleId!==MODULE_ID||plan.TransformationRule.kind!=='localized-propagating-vector-field')throw Error('Mechanism is outside reviewed project module');
 const spec=validateFieldSpec(structuredClone(plan.projectModuleSpec)),n=spec.timing.durationFrames,shotId='deformation-shot';
 if(plan.MaterialIdentity.entityId!==spec.id)throw Error('Material provenance mismatch');
 const film={version:2,title:plan.title,seed:String(spec.seed),fps:30,width:1280,height:720,bpm:120,palette:spec.palette,score:{events:[],camera:[]},
  shots:[{id:shotId,component:'DeformationFieldScene',durationFrames:n,holdFrames:n-spec.timing.releaseEnd-1,information:plan.VisualMetaphor.statement,action:plan.TransformationRule.description,handoff:plan.TargetStructure.description,transition:{type:'cut',frames:0},props:{projectModuleId:MODULE_ID}}],visualConstructionPlan:plan};
 const ir={version:1,frameSpace:'global',fps:30,width:1280,height:720,durationFrames:n,shots:[{id:shotId,startFrame:0,durationFrames:n,scene:'DeformationFieldScene'}],entities:[{id:spec.id,kind:'project-module',moduleId:MODULE_ID,space:'screen',shotIds:[shotId],spec}],events:[{id:`${spec.id}:deform`,entityId:spec.id,timeSpace:'global',startFrame:0,endFrame:n-1,easing:'linear',action:{type:'projectConstruction',moduleId:MODULE_ID,rule:'localized-propagating-vector-field'}}],sharedElements:[],score:film.score,visualConstructionPlanId:plan.id};
 film.motionIR=ir;compileMotionIR(ir,film);return film;
}
