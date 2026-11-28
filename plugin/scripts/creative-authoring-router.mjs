import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {CapabilityRegistry} from '../templates/remotion/src/capabilities/registry.mjs';

const sha=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const save=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const owns=(value,key)=>Object.hasOwn(value,key);
// These are bounded claims of currently integrated behaviour, not a universal semantic matcher.
export const EXISTING_MECHANISMS=Object.freeze({
 'lane-redistribution':'structured-information-field',
 'glyph-outline-assembly':'typography-material-field',
 'two-phrase-carrier-handoff':'visual-carrier-takeover',
 'planar-depth-projection':'spatial-stage',
 'surface-attached-typography':'spatial-stage'
});
export function validateVisualConstructionPlan(plan){
 if(!plan||plan.schema!=='VisualConstructionPlan/v2'||!plan.id||!plan.briefSha256)throw Error('VisualConstructionPlan/v2 identity and brief provenance required');
 for(const key of ['VisualMetaphor','SourceStructure','TransformationRule','MaterialIdentity','SpatialRelations','TemporalRelations','TargetStructure','ObservableEvidence','RuntimeRequirements']){
  if(typeof plan[key]!=='string'||plan[key].trim().length<12)throw Error(`${key} requires a concrete construction description`);
 }
 if(!Array.isArray(plan.requiredMechanisms)||!plan.requiredMechanisms.length)throw Error('At least one required motion mechanism is necessary');
 const ids=new Set();
 for(const m of plan.requiredMechanisms){
  if(!m.id||ids.has(m.id)||!['existing','project-module'].includes(m.implementation)||typeof m.causalRole!=='string'||m.causalRole.length<12)throw Error('Invalid mechanism identity, implementation or causal role');
  ids.add(m.id);
  if(m.implementation==='existing'&&EXISTING_MECHANISMS[m.id]!==m.capabilityId)throw Error(`Unverified existing mechanism claim: ${m.id}`);
  if(m.implementation==='project-module'&&m.capabilityId)throw Error('Project module mechanism must not masquerade as a registered capability');
 }
 if(!plan.music||!['BACKGROUND_ONLY','VERIFIED_TIMELINE','NO_MUSIC'].includes(plan.music.role))throw Error('Explicit music role required');
 if(plan.music.role==='VERIFIED_TIMELINE'){
  const t=plan.music.timeline;if(!t||t.fps!==30||!t.sourceSha256||!Array.isArray(t.events)||!Array.isArray(plan.music.phraseBindings))throw Error('Verified music requires source digest, events and phrase bindings');
  const eventIds=new Set(t.events.filter(e=>e.verified===true&&Number.isInteger(e.globalFrame)).map(e=>e.id));
  if(plan.music.phraseBindings.some(b=>!eventIds.has(b.musicEventRef)||!b.motionPhraseId))throw Error('Unverified MusicEventRef in MotionPhrasePlan');
 }else if(plan.music.timeline||plan.music.phraseBindings?.length)throw Error('Background/no music cannot claim music event bindings');
 return plan;
}
export function decideCreativeRoute(plan,{requested='auto'}={}){
 validateVisualConstructionPlan(plan);
 if(!['auto','fast','custom','hybrid'].includes(requested))throw Error('requested mode must be auto|fast|custom|hybrid');
 const existing=plan.requiredMechanisms.filter(x=>x.implementation==='existing');
 const missing=plan.requiredMechanisms.filter(x=>x.implementation==='project-module');
 for(const m of existing)if(CapabilityRegistry[m.capabilityId]?.status!=='INTEGRATED')throw Error(`Existing mechanism is not integrated: ${m.capabilityId}`);
 const inferred=missing.length?(existing.length?'HYBRID':'CUSTOM_CODE'):'FAST';
 const mode=requested==='auto'?inferred:{fast:'FAST',custom:'CUSTOM_CODE',hybrid:'HYBRID'}[requested];
 if(mode==='FAST'&&missing.length)throw Error('FAST would silently drop a required visual mechanism');
 if(mode==='HYBRID'&&(!existing.length||!missing.length))throw Error('HYBRID requires both a registered and project-level mechanism');
 if(mode==='CUSTOM_CODE'&&existing.length)throw Error('CUSTOM_CODE would drop a required registered mechanism; choose HYBRID or revise the construction plan');
 return {schema:'CreativeAuthoringRouteDecision/v1',visualConstructionPlanId:plan.id,visualConstructionPlanSha256:sha(plan),briefSha256:plan.briefSha256,
  CAPABILITY_GAP:missing.map(m=>({mechanismId:m.id,causalRole:m.causalRole,neededPrimitive:m.neededPrimitive??null})),
  RECOMMENDED_AUTHORING_MODE:mode,REASONING_SUMMARY:missing.length?`${missing.length} core mechanism(s) require project-level code; ${existing.length} verified integrated mechanism(s) can be retained.`:'Every declared core mechanism maps to a bounded integrated capability contract.',
  UNSUPPORTED_MECHANISMS:missing.map(m=>m.id),registeredCapabilities:[...new Set(existing.map(m=>m.capabilityId))],
  musicRole:plan.music.role,musicEventRefs:plan.music.role==='VERIFIED_TIMELINE'?plan.music.phraseBindings:[],
  next:mode==='FAST'?'DIRECTOR_PLAN_MUST_PRESERVE_CONSTRUCTION_PLAN':mode==='HYBRID'?'AUTHOR_PROJECT_MODULE_AND_COMPOSE_WITH_REGISTERED_CAPABILITIES':'AUTHOR_PROJECT_MODULE',
  executionStatus:'NOT_AUTHORIZED',fixedGrammarFallbackAllowed:false};
}
export function startCreativeProject(brief,project){
 if(typeof brief!=='string'||brief.trim().length<20)throw Error('A substantive Creative Brief is required');
 if(existsSync(project)&&readdirSync(project).length)throw Error('Creative project must be empty');
 mkdirSync(project,{recursive:true});writeFileSync(path.join(project,'CREATIVE_BRIEF.txt'),brief);
 const digest=sha(brief),task=`# Formal Creative Authoring task\n\nRead CREATIVE_BRIEF.txt. Before selecting any fixed Grammar or Capability, author VISUAL_CONSTRUCTION_PLAN.json using VisualConstructionPlan/v2. Explain source and target structures, transformation, stable material identity, spatial and temporal relations, observable evidence, required mechanisms and music role. For each mechanism, mark existing only if covered by the bounded integrated mechanism catalog in scripts/creative-authoring-router.mjs; otherwise use project-module. Do not execute generated code. Run creative-route to check the route and stop for director review. Brief SHA-256: ${digest}\n`;
 writeFileSync(path.join(project,'NEXT_AGENT_TASK.md'),task);
 return {project,briefSha256:digest,next:'AUTHOR_VISUAL_CONSTRUCTION_PLAN_BEFORE_GRAMMAR',executionStatus:'NOT_AUTHORIZED'};
}
export function routeCreativeProject(project,plan,{requested='auto'}={}){
 const brief=readFileSync(path.join(project,'CREATIVE_BRIEF.txt'),'utf8');
 if(sha(brief)!==plan.briefSha256)throw Error('VisualConstructionPlan does not belong to this Creative Brief');
 const decision=decideCreativeRoute(plan,{requested});
 const existing=path.join(project,'AUTHORING_ROUTE_DECISION.json');
 if(existsSync(existing)&&readFileSync(existing,'utf8')!==JSON.stringify(decision,null,2)+'\n')throw Error('Existing route decision differs; use a new isolated project for a revised plan');
 save(path.join(project,'VISUAL_CONSTRUCTION_PLAN.json'),plan);
 save(path.join(project,'AUTHORING_ROUTE_DECISION.json'),decision);
 return decision;
}
export function mechanismSignature(x){
 const m=x?.mechanismFingerprint??x;
 for(const k of ['dominantMaterial','geometryTopology','transformationRule','spatialMotionRelation','scaleEvolution','terminalStructure'])if(typeof m?.[k]!=='string'||!m[k].trim())throw Error('Mechanism fingerprint missing '+k);
 return Object.fromEntries(['dominantMaterial','geometryTopology','transformationRule','spatialMotionRelation','scaleEvolution','terminalStructure'].map(k=>[k,m[k].trim().toLowerCase()]));
}
export function compareCandidateMechanisms(a,b){
 const x=mechanismSignature(a),y=mechanismSignature(b),same=Object.keys(x).filter(k=>x[k]===y[k]);
 const core=['dominantMaterial','geometryTopology','transformationRule','spatialMotionRelation','terminalStructure'];
 return {status:core.every(k=>same.includes(k))?'VISUAL_MECHANISM_DUPLICATE':'DISTINCT_OR_REVIEW_REQUIRED',sameRelations:same,differentRelations:Object.keys(x).filter(k=>!same.includes(k)),evidenceBasis:'declared mechanism fingerprint; rendered motion review remains required'};
}
export function fingerprintDirectorMotionIR(ir){
 const material=ir.entities?.find(e=>e.capability==='typography-material-field');
 if(material){
  const s=material.spec;
  return {dominantMaterial:'persistent micro glyph tokens',geometryTopology:`font-outline macro / ${s.final?.topology??'unknown'} terminal field`,
   transformationRule:'field-to-type-to-field',spatialMotionRelation:'micro material converges to macro outline then releases',
   scaleEvolution:'micro-to-macro-to-field',terminalStructure:'readable macro text with supporting glyph field',
   provenance:{entityId:material.id,capability:material.capability,materialTiming:s.timing}};
 }
 const caps=(ir.entities??[]).map(e=>e.capability).filter(Boolean).sort().join('+');
 return {dominantMaterial:caps||'unknown',geometryTopology:caps||'unknown',transformationRule:(ir.events??[]).map(e=>e.action?.phraseId).filter(Boolean).sort().join('+')||'unknown',
  spatialMotionRelation:caps||'unknown',scaleEvolution:caps||'unknown',terminalStructure:caps||'unknown',provenance:{entityIds:(ir.entities??[]).map(e=>e.id)}};
}
