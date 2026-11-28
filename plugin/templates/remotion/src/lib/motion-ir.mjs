import {resolveTimeline} from './timeline.mjs';
import {validateScore,scoreCameraAt,ease} from './motion-score.mjs';
import {globalFrame,globalToLocalFrame,localToGlobalFrame,localFrame,shotProgress} from './time-model.mjs';
import {getCapability} from '../capabilities/registry.mjs';
import {validateSpec} from '../capabilities/structured-information-field/schema.mjs';
import {validateSpec as validateTakeoverSpec} from '../capabilities/visual-carrier-takeover/schema.mjs';
import {validateSpec as validateTypographySpec} from '../capabilities/typography-transformation/grammar.mjs';
import {validateSpec as validateMaterialSpec} from '../capabilities/typography-material-field/grammar.mjs';
import {validateSpatialStageSpec} from '../capabilities/spatial-stage/grammar.mjs';
import {validateSpec as validateRadialSpec} from '../capabilities/procedural-glyph-radial-field/grammar.mjs';
import {evaluateMaterialField} from '../capabilities/typography-material-field/runtime.mjs';
import {extractSourceRegion} from '../capabilities/spatial-stage/source-region.mjs';
import {compileRegionBinding} from '../capabilities/spatial-stage/region-binding.mjs';
import {validateMotionDirectorPlan} from '../director/plan.mjs';
import {validateDiversityPlan} from '../director/diversity-plan.mjs';
import {validateConstructionPhases} from '../project-module/phases.mjs';
import {acceptsProjectPrimitive} from '../project-module/primitives.mjs';
import {validateHingedFoldSpec, MODULE_ID as HINGED_FOLD_ID} from '../project-modules/hinged-fold/runtime.mjs';
import {validateFieldSpec, MODULE_ID as DEFORMATION_FIELD_ID} from '../project-modules/deformation-field/runtime.mjs';
import {validateReferenceEffectsSpec,REFERENCE_EFFECTS_ID,REFERENCE_EFFECTS_SCENE} from '../project-modules/reference-effects/runtime.mjs';
import {validateHuashuSpec,validateReferenceRaster,HUASHU_MODULE,HUASHU_SCENE} from '../reference/huashu/film.mjs';
import {validateHuashuClipSpec,HUASHU_CLIP_MODULE,HUASHU_CLIP_SCENE} from '../reference/huashu/grammar-film.mjs';
import {validateLemoCrtSpec,LEMO_CRT_MODULE,LEMO_CRT_SCENE} from '../reference/lemo/crt-film.mjs';
export const CapabilitySpecValidators=Object.freeze({
 'structured-information-field':validateSpec,
 'visual-carrier-takeover':validateTakeoverSpec,
 'typography-transformation':validateTypographySpec,
 'typography-material-field':validateMaterialSpec,
 'spatial-stage':validateSpatialStageSpec,
 'procedural-glyph-radial-field':validateRadialSpec
});
const referenceScenes=new Map([
 [HUASHU_SCENE,HUASHU_MODULE],[HUASHU_CLIP_SCENE,HUASHU_CLIP_MODULE],[LEMO_CRT_SCENE,LEMO_CRT_MODULE],
 [REFERENCE_EFFECTS_SCENE,REFERENCE_EFFECTS_ID]
]);
export const isReferenceScene=scene=>referenceScenes.has(scene);

const properties=['x','y','scale','rotation','opacity','radius','strokeWidth'];
const fail=message=>{throw Error('MotionIR: '+message)};
const integer=(n,label)=>{if(!Number.isInteger(n))fail(label+' must be integer')};
const unique=(items,label)=>{const ids=new Set();for(const item of items){if(typeof item.id!=='string'||!item.id.trim()||ids.has(item.id))fail(label+' IDs must be nonempty and unique');ids.add(item.id)}return ids;};
function state(s){if(!s||typeof s!=='object')fail('visual state required');for(const key of properties){if(!Number.isFinite(s[key]))fail('invalid state '+key)}if(s.radius<=0||s.scale<=0||s.strokeWidth<0||s.opacity<0||s.opacity>1)fail('invalid visual state bounds');if(!/^#[0-9a-f]{6}$/i.test(s.color))fail('color must be hex');}
const bound=(key,n)=>Number.isFinite(n)&&(!['scale','radius'].includes(key)||n>0)&&(key!=='strokeWidth'||n>=0)&&(key!=='opacity'||n>=0&&n<=1);
function eventRange(event,shots){
 if(event.timeSpace==='global')return [event.startFrame,event.endFrame];
 if(event.timeSpace!=='local'||!shots.has(event.shotId))fail('explicit event timeSpace / local shotId required');
 const shot=shots.get(event.shotId);if(event.startFrame<0||event.endFrame>=shot.durationFrames)fail('local event outside shot');
 return [localToGlobalFrame(localFrame(event.startFrame),shot).value,localToGlobalFrame(localFrame(event.endFrame),shot).value];
}
export function compileMotionIR(ir,film){
 if(!ir||ir.version!==1||ir.frameSpace!=='global')fail('expected version1 and global project frameSpace');
 const timeline=resolveTimeline(film,{skipMotionIR:true});
 if(ir.fps!==film.fps||ir.width!==film.width||ir.height!==film.height||ir.durationFrames!==timeline.at(-1).end)fail('project / film dimensions or timing differ');
 for(const key of ['shots','entities','events','sharedElements'])if(!Array.isArray(ir[key]))fail(key+' must be an array');
 if(ir.capabilityLinks!==undefined&&!Array.isArray(ir.capabilityLinks))fail('capabilityLinks must be an array');
 if(ir.typographyLinks!==undefined&&!Array.isArray(ir.typographyLinks))fail('typographyLinks must be an array');
 if(ir.materialLinks!==undefined&&!Array.isArray(ir.materialLinks))fail('materialLinks must be an array');
 if(ir.spatialLinks!==undefined&&!Array.isArray(ir.spatialLinks))fail('spatialLinks must be an array');
 if(ir.directorPlan){
  validateMotionDirectorPlan(ir.directorPlan);
  if(JSON.stringify(ir.directorPlan)!==JSON.stringify(film.directorPlan)||ir.directorPlan.durationFrames!==ir.durationFrames||ir.shots.length!==1||ir.shots[0].scene!=='MotionDirectorScene')fail('DirectorPlan must own the MotionIR clock and scene');
 }
 if(ir.directorDiversityPlan){
  validateDiversityPlan(ir.directorDiversityPlan);
  if(JSON.stringify(ir.directorDiversityPlan)!==JSON.stringify(film.directorDiversityPlan)||ir.directorDiversityPlan.durationFrames!==ir.durationFrames||ir.shots.length!==1||ir.shots[0].scene!=='DirectorDiversityScene')fail('DirectorDiversityPlan must own the MotionIR clock and scene');
 }
 if(ir.visualConstructionPlanId!==undefined){
  const plan=film.visualConstructionPlan;
  if(!plan||ir.visualConstructionPlanId!==plan.id||JSON.stringify(ir.entities.find(e=>e.kind==='project-module')?.spec)!==JSON.stringify(plan.projectModuleSpec))fail('project construction plan and MotionIR provenance mismatch');
 }
 unique(ir.shots,'shot');const entityIds=unique(ir.entities,'entity'),eventIds=unique(ir.events,'event');unique(ir.sharedElements,'bridge');unique(ir.capabilityLinks??[],'capability link');unique(ir.typographyLinks??[],'typography link');unique(ir.materialLinks??[],'material link');unique(ir.spatialLinks??[],'spatial link');
 if(ir.shots.length!==timeline.length)fail('shot mapping must cover film');
 const shots=new Map(timeline.map(s=>[s.id,s]));
 for(const s of ir.shots){const target=shots.get(s.id);if(!target||s.startFrame!==target.from||s.durationFrames!==target.durationFrames||s.scene!==target.component)fail('shot mapping mismatch');}
 validateScore(ir.score,ir.durationFrames);
 if(JSON.stringify(ir.score)!==JSON.stringify(film.score))fail('IR score and film score must agree');
 for(const entity of ir.entities){
  if(entity.space!=='screen'&&!(entity.kind==='capability'&&entity.capability==='spatial-stage'&&entity.space==='world')&&!(entity.kind==='project-module'&&entity.space==='world'))fail('world coordinates require an owned spatial entity');
  if(entity.kind==='circle')state(entity.initial);
  else if(entity.kind==='project-module'){
   if(entity.spec?.id!==entity.id)fail('project module has mismatched identity');
   if(entity.moduleId===HINGED_FOLD_ID)validateHingedFoldSpec(entity.spec);
   else if(entity.moduleId===LEMO_CRT_MODULE)validateLemoCrtSpec(entity.spec);
   else if(entity.moduleId===HUASHU_CLIP_MODULE){validateHuashuClipSpec(entity.spec);if(entity.spec.clip.width!==ir.width||entity.spec.clip.height!==ir.height||entity.spec.clip.fps!==ir.fps)fail('reference clip clock or dimensions mismatch');}
   else if(entity.moduleId===HUASHU_MODULE)validateHuashuSpec(entity.spec);
   else if(entity.moduleId===REFERENCE_EFFECTS_ID)validateReferenceEffectsSpec(entity.spec);
   else if(entity.moduleId===DEFORMATION_FIELD_ID)validateFieldSpec(entity.spec);
   else if(film.projectModuleContract?.schema==='ProjectModuleContract/v1'&&film.projectModuleContract.moduleId===entity.moduleId){
    const c=film.projectModuleContract;
    if((c.primitiveVersion!==undefined&&c.primitiveVersion!==2)||c.entityId!==entity.id||c.durationFrames!==ir.durationFrames||c.visualConstructionPlanId!==ir.visualConstructionPlanId||!Array.isArray(c.outputPrimitives)||!c.outputPrimitives.length||!c.outputPrimitives.every(x=>acceptsProjectPrimitive(x,c.primitiveVersion===2)))fail('project-local module contract mismatch');
   }else fail('project module is not on the audited allowlist');
  }
  else if(entity.kind==='capability'){
   const registered=getCapability(entity.capability);
   if(entity.spec?.capability!==registered.id||entity.spec?.id!==entity.id)fail('capability identity mismatch');
   if(!Object.hasOwn(CapabilitySpecValidators,entity.capability))fail('capability has no MotionIR validator: '+entity.capability);
   CapabilitySpecValidators[entity.capability](entity.spec);
  }else fail('unsupported entity kind');
  if(!Array.isArray(entity.shotIds)||!entity.shotIds.length||new Set(entity.shotIds).size!==entity.shotIds.length||entity.shotIds.some(id=>!shots.has(id)))fail('entity shot references invalid');
  if(entity.kind==='project-module'){
   const scene=shots.get(entity.shotIds[0])?.component;
   const expected=entity.moduleId===LEMO_CRT_MODULE?LEMO_CRT_SCENE:entity.moduleId===HUASHU_CLIP_MODULE?HUASHU_CLIP_SCENE:entity.moduleId===HUASHU_MODULE?HUASHU_SCENE:entity.moduleId===REFERENCE_EFFECTS_ID?REFERENCE_EFFECTS_SCENE:entity.moduleId===DEFORMATION_FIELD_ID?'DeformationFieldScene':entity.moduleId===HINGED_FOLD_ID?'ProjectConstructionScene':film.projectModuleContract?.hybrid?.fieldEntityId?'HybridProjectFieldScene':'ProjectModuleScene';
   if(entity.shotIds.length!==1||scene!==expected)fail('project module requires its registered renderer scene');
  }
  if(entity.kind==='capability'&&entity.shotIds.some(id=>!([getCapability(entity.capability).sceneComponent,getCapability(entity.capability).composableScene,...(['typography-transformation','typography-material-field','spatial-stage'].includes(entity.capability)?[]:['TypographyCompositionScene']),...(ir.materialLinks?.length?['TypographyMaterialCompositionScene']:[]),...(ir.spatialLinks?.length?['SpatialStageCompositionScene']:[]),...(ir.directorPlan?['MotionDirectorScene']:[]),...(ir.directorDiversityPlan?['DirectorDiversityScene']:[]),...(entity.capability==='structured-information-field'&&film.projectModuleContract?.hybrid?.fieldEntityId===entity.id?['HybridProjectFieldScene']:[])].includes(shots.get(id).component))))fail('capability requires its registered renderer scene');
  if(entity.shotIds.some((id,i)=>i>0&&shots.get(id).index!==shots.get(entity.shotIds[i-1]).index+1))fail('entity shots must be ordered and contiguous');if(entity.shotIds.length>1&&entity.persistent!==true)fail('cross-shot entity must be persistent');}
 const entities=new Map(ir.entities.map(e=>[e.id,e]));
 const tracks=[];
 const events=ir.events.map(event=>{
  if(!entityIds.has(event.entityId))fail('invalid entity reference');
  integer(event.startFrame,'startFrame');integer(event.endFrame,'endFrame');
  const [start,end]=eventRange(event,shots);
  if(start<0||end>=ir.durationFrames||start>=end)fail('invalid event timing');
  const entity=entities.get(event.entityId);
  if(!entity.shotIds.some(id=>{const s=shots.get(id);return start>=s.from&&start<s.end})||!entity.shotIds.some(id=>{const s=shots.get(id);return end>=s.from&&end<s.end}))fail('event outside entity lifetime');
  if(!['linear','smooth'].includes(event.easing))fail('explicit linear / smooth easing required');
  if(event.cueId){const cue=ir.score?.events.find(e=>e.id===event.cueId);if(!cue||cue.peak!==start)fail('cue binding must start at global score peak');}
  if(event.action?.type==='motionPhrase'){
   if(entity.kind!=='capability'||!getCapability(entity.capability).supportedPhrases.includes(event.action.phraseId))fail('unsupported capability phrase');
   if(entity.capability==='typography-material-field'){
    const t=entity.spec.timing,expected=event.action.phraseId==='FIELD_TO_TYPE'?[0,t.holdEnd]:[t.holdEnd+1,t.durationFrames-1];
    if(start!==expected[0]||end!==expected[1])fail('material phrase must own its canonical global-frame interval');
   }else if(entity.capability==='spatial-stage'){
    if(start!==entity.spec.timing.startFrame||end!==start+entity.spec.timing.durationFrames-1)fail('spatial phrase must own canonical world-time interval');
   }else if(entity.spec.timing.durationFrames!==end-start+1)fail('phrase timing must match spec duration');
   if(entity.capability==='visual-carrier-takeover'&&entity.spec.chainGate&&JSON.stringify(event.action.phraseLinks)!==JSON.stringify([entity.spec.chainGate.link]))fail('takeover phrase link must match the compiled spec');
   if(event.musicEventRef&&event.musicEventRef.globalFrame-event.musicEventRef.clipOriginFrame!==start)fail('music reference frame mismatch');
   if(event.lyricAnchorRef&&!(event.lyricAnchorRef.globalFrame-event.lyricAnchorRef.clipOriginFrame>=start&&event.lyricAnchorRef.globalFrame-event.lyricAnchorRef.clipOriginFrame<=end))fail('lyric anchor outside phrase');
  }else if(event.action?.type==='projectConstruction'){
   if(entity.kind!=='project-module'||event.action.moduleId!==entity.moduleId||start!==0||end!==entity.spec.timing.durationFrames-1||end!==ir.durationFrames-1||event.easing!=='linear')fail('project construction must own its complete canonical frame interval');
   const declaredPhases=film.visualConstructionPlan?.constructionPhases;
   if(declaredPhases!==undefined||event.action.phases!==undefined){
    if(!film.projectModuleContract||JSON.stringify(declaredPhases)!==JSON.stringify(event.action.phases))fail('project phase plan and MotionIR differ');
    validateConstructionPhases(event.action.phases,ir.durationFrames);
   }
   if(film.projectModuleContract?.hybrid){
    const h=film.projectModuleContract.hybrid;
    if(event.action.fieldEntityId!==h.fieldEntityId||event.action.couplingMode!=='project-relay-reflows-field')fail('hybrid project event must bind the registered field');
   }else if(event.action.fieldEntityId!==undefined)fail('standalone project event cannot claim field ownership');
  }else{
   if(entity.kind!=='circle'||event.action?.type!=='transform'||!event.action.properties||!Object.keys(event.action.properties).length)fail('transform properties required');
   for(const [key,pair] of Object.entries(event.action.properties)){if(!properties.includes(key)||!Array.isArray(pair)||pair.length!==2||!pair.every(n=>bound(key,n)))fail('unsupported or invalid property '+key);tracks.push({id:event.id,entityId:event.entityId,key,start,end,pair,easing:event.easing});}
  }
  return {...event,startGlobalFrame:start,endGlobalFrame:end};
 });
 for(const shot of timeline.filter(s=>isReferenceScene(s.component))){
  const moduleId=referenceScenes.get(shot.component);
  const owners=ir.entities.filter(e=>e.kind==='project-module'&&e.moduleId===moduleId&&e.shotIds.includes(shot.id));
  if(owners.length!==1)fail('reference scene '+shot.id+' requires exactly one renderer owner');
  const owner=owners[0],owned=events.filter(e=>e.entityId===owner.id&&e.action.type==='projectConstruction');
  if(owned.length!==1||owned[0].startGlobalFrame!==shot.from||owned[0].endGlobalFrame!==shot.end-1)fail('reference scene '+shot.id+' requires exactly one full-window construction event');
  if(moduleId!==REFERENCE_EFFECTS_ID)validateReferenceRaster(ir.width,ir.height);
  if(moduleId!==HUASHU_CLIP_MODULE&&ir.fps!==30)fail('reference scene '+shot.id+' requires 30 fps');
 }
 const capabilityLinks=(ir.capabilityLinks??[]).map(link=>{
  const shot=shots.get(link.shotId),source=entities.get(link.sourceEntityId),target=entities.get(link.targetEntityId);
  if(!shot||!['CapabilityCompositionScene','TypographyCompositionScene','TypographyMaterialCompositionScene','SpatialStageCompositionScene',...(ir.directorPlan?['MotionDirectorScene']:[]),...(ir.directorDiversityPlan?['DirectorDiversityScene']:[])].includes(shot.component)||source?.capability!=='visual-carrier-takeover'||target?.capability!=='structured-information-field')fail('capability link requires a takeover and field in the composition scene');
  if(!source.shotIds.includes(shot.id)||!target.shotIds.includes(shot.id)||link.mode!=='carrier-drives-reading-space')fail('capability link scene or mode mismatch');
  if(link.coupling!==undefined){const c=link.coupling;if(typeof c?.enabled!=='boolean'||c.mode!=='directed-lane-reflow'||!Number.isFinite(c.strength)||c.strength<0||c.strength>2||!Number.isFinite(c.supportBand)||c.supportBand<0||c.supportBand>.3)fail('invalid capability coupling parameters');}
  if(!source.spec.chainGate||link.carrierId!==source.spec.carrier.id||!target.spec.anchors.some(anchor=>anchor.id===link.anchorId))fail('capability link carrier or anchor identity mismatch');
  const sourceEvent=events.find(event=>event.entityId===source.id&&event.action.phraseId==='TAKE_OVER_STATE');
  const targetEvent=events.find(event=>event.entityId===target.id&&event.action.phraseId==='MAKE_ROOM_FOR_ANCHOR');
  if(!sourceEvent||!targetEvent||link.startFrame!==sourceEvent.startGlobalFrame||link.endFrame!==targetEvent.endGlobalFrame||targetEvent.startGlobalFrame>link.startFrame||sourceEvent.endGlobalFrame>link.endFrame||link.startFrame<shot.from||link.endFrame>=shot.end||sourceEvent.endGlobalFrame>=shot.end||targetEvent.startGlobalFrame<shot.from)fail('capability link must use canonical event frames within one shot');
  return {...link,sourceEventId:sourceEvent.id,targetEventId:targetEvent.id};
 });
 for(const shot of timeline.filter(shot=>shot.component==='CapabilityCompositionScene')){
  const members=ir.entities.filter(entity=>entity.kind==='capability'&&entity.shotIds.includes(shot.id));
  const mode=film.shots.find(s=>s.id===shot.id)?.props?.gateMode;
  if(mode==='fieldOnly'||mode==='takeoverOnly'){
   if(members.length!==1||members[0].capability!==(mode==='fieldOnly'?'structured-information-field':'visual-carrier-takeover')||capabilityLinks.some(link=>link.shotId===shot.id))fail('solo composition requires exactly its selected capability');
  }else if(members.length!==2||capabilityLinks.filter(link=>link.shotId===shot.id).length!==1)fail('composition scene requires exactly two linked capabilities');
 }
 const typographyLinks=(ir.typographyLinks??[]).map(link=>{
  const shot=shots.get(link.shotId),type=entities.get(link.sourceEntityId),takeover=entities.get(link.targetEntityId);
  if(!shot||shot.component!=='TypographyCompositionScene'||type?.capability!=='typography-transformation'||takeover?.capability!=='visual-carrier-takeover')fail('typography handoff requires candidate, carrier, and composition scene');
  const typeEvent=events.find(e=>e.entityId===type.id),takeoverEvent=events.find(e=>e.entityId===takeover.id);
  if(!typeEvent||!takeoverEvent||link.glyphId!==`${type.id}:${type.spec.geometry.glyphs[type.spec.handoff?.glyphIndex]?.id}`||link.carrierId!==takeover.spec.carrier.id||link.atFrame!==takeoverEvent.startGlobalFrame||link.atFrame!==type.spec.handoff?.startFrame||link.mode!=='glyph-representation-to-carrier')fail('typography handoff identity/timing mismatch');
  const glyph=type.spec.geometry.glyphs[type.spec.handoff.glyphIndex],layout=type.spec.layout;
  const inkCenter=[ir.width*layout.anchor[0]+(glyph.x-type.spec.geometry.width*.5+glyph.inkBox[0]+glyph.inkBox[2]*.5)*layout.scale,ir.height*layout.anchor[1]+(glyph.y+glyph.inkBox[1]+glyph.inkBox[3]*.5)*layout.scale];
  const carrierOrigin=takeover.spec.steps[0].fromPosition.map((v,i)=>v*[ir.width,ir.height][i]);
  if(Math.hypot(inkCenter[0]-carrierOrigin[0],inkCenter[1]-carrierOrigin[1])>1)fail('typography glyph and carrier spatial origin mismatch');
  return {...link,typeEventId:typeEvent.id,takeoverEventId:takeoverEvent.id};
 });
 for(const shot of timeline.filter(shot=>shot.component==='TypographyCompositionScene')){
  const members=ir.entities.filter(e=>e.kind==='capability'&&e.shotIds.includes(shot.id));
  if(members.length!==3||typographyLinks.filter(l=>l.shotId===shot.id).length!==1||capabilityLinks.filter(l=>l.shotId===shot.id).length!==1)fail('typography composition requires three causally linked capabilities');
 }
 const materialLinks=(ir.materialLinks??[]).map(link=>{
  const shot=shots.get(link.shotId),material=entities.get(link.materialEntityId),carrier=entities.get(link.carrierEntityId),field=entities.get(link.fieldEntityId);
  if(!shot||!['TypographyMaterialCompositionScene','SpatialStageCompositionScene',...(ir.directorPlan?['MotionDirectorScene']:[])].includes(shot.component)||material?.capability!=='typography-material-field'||carrier?.capability!=='visual-carrier-takeover'||field?.capability!=='structured-information-field')fail('material link requires three typed capabilities in one scene');
  const handoff=material.spec.handoff,materialEvent=events.find(e=>e.entityId===material.id&&e.action.phraseId==='TYPE_TO_FIELD'),carrierEvent=events.find(e=>e.entityId===carrier.id),fieldEvent=events.find(e=>e.entityId===field.id);
  const expectedGlyphId=`${material.id}:${material.spec.geometry.glyphs[handoff?.selectedGlyphIndex]?.id}`;
  if(!materialEvent||!carrierEvent||!fieldEvent||link.atFrame!==materialEvent.startGlobalFrame||link.atFrame!==carrierEvent.startGlobalFrame||link.atFrame!==handoff?.startFrame||link.materialGlyphId!==expectedGlyphId||link.carrierId!==carrier.id||link.anchorId!==field.spec.anchors[0]?.id||handoff.carrierId!==carrier.id||carrier.spec.carrier.provenance.source!==expectedGlyphId)fail('material link identity, provenance or timing mismatch');
  const g=material.spec.geometry.glyphs[handoff.selectedGlyphIndex],box=g.inkBox;
  const center=[ir.width*material.spec.macro.anchor[0]+(g.x+box[0]+box[2]*.5-material.spec.geometry.width*.5)*material.spec.macro.scale+material.spec.macro.flow[0]*(link.atFrame-material.spec.timing.assemblyEnd),ir.height*material.spec.macro.anchor[1]+(g.y+box[1]+box[3]*.5)*material.spec.macro.scale+material.spec.macro.flow[1]*(link.atFrame-material.spec.timing.assemblyEnd)];
  const origin=carrier.spec.steps[0].fromPosition.map((v,i)=>v*[ir.width,ir.height][i]);
  if(Math.hypot(center[0]-origin[0],center[1]-origin[1])>1)fail('carrier must start at the live macro material glyph center');
  return {...link,materialEventId:materialEvent.id,carrierEventId:carrierEvent.id,fieldEventId:fieldEvent.id,origin};
 });
 for(const shot of timeline.filter(shot=>shot.component==='TypographyMaterialCompositionScene')){
  const members=ir.entities.filter(e=>e.kind==='capability'&&e.shotIds.includes(shot.id));
  if(members.length!==3||materialLinks.filter(l=>l.shotId===shot.id).length!==1||capabilityLinks.filter(l=>l.shotId===shot.id).length!==1)fail('material composition requires exactly three causally linked capabilities');
 }
 const spatialLinks=(ir.spatialLinks??[]).map(link=>{
  const shot=shots.get(link.shotId),spatial=entities.get(link.spatialEntityId),carrier=entities.get(link.carrierEntityId),material=entities.get(link.materialEntityId),field=entities.get(link.fieldEntityId);
  if(!shot||!['SpatialStageCompositionScene',...(ir.directorPlan?['MotionDirectorScene']:[])].includes(shot.component)||spatial?.capability!=='spatial-stage'||carrier?.capability!=='visual-carrier-takeover'||material?.capability!=='typography-material-field'||field?.capability!=='structured-information-field')fail('spatial link requires four capabilities in one composition shot');
  const spatialPhrase=events.find(e=>e.entityId===spatial.id),carrierPhrase=events.find(e=>e.entityId===carrier.id);
  if(link.mode!=='carrier-to-world-surface'||link.carrierId!==carrier.spec.carrier.id||link.surfaceId!==spatial.spec.takeover.surfaceId||link.atFrame!==spatialPhrase?.startGlobalFrame||link.atFrame!==carrierPhrase?.startGlobalFrame||spatial.spec.binding?.carrierId!==link.carrierId)fail('spatial takeover identity or global time mismatch');
  const m=materialLinks.find(x=>x.shotId===shot.id);if(!m||m.carrierId!==link.carrierId||m.materialEntityId!==material.id||m.fieldEntityId!==field.id)fail('spatial link must inherit the compiled material lineage');
  let surfaceHandoff=null;
  if(link.surfaceHandoff){
   const h=link.surfaceHandoff;
   if(h.sourceMaterialGlyphId!==m.materialGlyphId||h.targetSurfaceId!==link.surfaceId||h.handoffFrame!==link.atFrame)fail('surface handoff must inherit the compiled material and carrier identities');
   if(!Number.isInteger(h.targetFrame)||h.targetFrame<=h.handoffFrame||h.targetFrame>spatialPhrase.endGlobalFrame)fail('surface handoff targetFrame must be a canonical global frame inside the spatial phrase');
   if(h.trajectoryBounds){
    const b=h.trajectoryBounds;
    if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[0]>=b[2]||b[1]>=b[3])fail('surface handoff trajectoryBounds must be an ascending finite rectangle');
    if(!Number.isInteger(h.fitEndFrame)||h.fitEndFrame<=h.handoffFrame||h.fitEndFrame>h.targetFrame)fail('surface handoff fitEndFrame must be a canonical global frame inside the handoff');
   }
   if(h.causalCoupling){
    const c=h.causalCoupling;
    if(c.mode!=='source-footprint-to-surface-field'||
      !Number.isInteger(c.geometryEndFrame)||c.geometryEndFrame<=h.handoffFrame||c.geometryEndFrame>h.targetFrame||
      !Number.isInteger(c.fieldStartFrame)||!Number.isInteger(c.fieldEndFrame)||
      c.fieldStartFrame<h.handoffFrame||c.fieldEndFrame<=c.fieldStartFrame||c.fieldEndFrame>h.targetFrame)
      fail('surface causal coupling requires canonical geometry and field windows');
   }
   const materialPhrases=events.filter(e=>e.entityId===material.id).sort((a,b)=>a.startGlobalFrame-b.startGlobalFrame);
   const sample=evaluateMaterialField(material.spec,materialPhrases,link.atFrame-1,{width:ir.width,height:ir.height});
   const region=extractSourceRegion({material:sample,globalFrame:link.atFrame-1},m,{regionId:h.sourceRegionId,sourceId:material.id,scope:h.sourceRegionScope??'selected-glyph'});
   const binding=compileRegionBinding({bindingId:h.id,sourceRegionId:h.sourceRegionId,targetSurfaceId:h.targetSurfaceId,
    sourceBounds:region.bounds,targetUvBounds:h.targetUvBounds,orientationPolicy:h.orientationPolicy,targetFrame:h.targetFrame,
    transformPolicy:h.transformPolicy,motionPolicy:h.motionPolicy,handoffFrame:h.handoffFrame,
    trajectoryBounds:h.trajectoryBounds,fitEndFrame:h.fitEndFrame,causalCoupling:h.causalCoupling},
    {regionById:new Map([[region.regionId,region]]),surfaceById:new Map(spatial.spec.surfaces.map(s=>[s.id,s])),
     handoffFrames:new Set(events.map(e=>e.startGlobalFrame)),consumerAvailable:true});
   surfaceHandoff={binding,sourceRegion:region,sourceMaterialGlyphId:m.materialGlyphId,representation:'2d-material-to-surface-uv'};
  }
  return {...link,spatialEventId:spatialPhrase.id,materialLinkId:m.id,surfaceHandoff};
 });
 for(const shot of timeline.filter(shot=>shot.component==='SpatialStageCompositionScene')){
  const members=ir.entities.filter(e=>e.kind==='capability'&&e.shotIds.includes(shot.id));
  if(members.length!==4||spatialLinks.filter(l=>l.shotId===shot.id).length!==1)fail('spatial composition requires four causally linked capabilities');
 }
 for(const shot of timeline.filter(shot=>shot.component==='MotionDirectorScene')){
  const members=ir.entities.filter(entity=>entity.kind==='capability'&&entity.shotIds.includes(shot.id));
  if(!ir.directorPlan||members.length!==4||capabilityLinks.filter(l=>l.shotId===shot.id).length!==1||materialLinks.filter(l=>l.shotId===shot.id).length!==1||spatialLinks.filter(l=>l.shotId===shot.id).length!==1)fail('Director scene requires one compiled causal four-capability graph');
  const b2=ir.directorPlan.visualStates[2].startFrame;
  if(materialLinks[0].atFrame!==b2||spatialLinks[0].atFrame!==b2||capabilityLinks[0].startFrame!==b2)fail('Director handoff and visual-state boundary differ');
 }
 for(const shot of timeline.filter(shot=>shot.component==='DirectorDiversityScene')){
  const members=ir.entities.filter(e=>e.kind==='capability'&&e.shotIds.includes(shot.id));
  const selected=ir.directorDiversityPlan?.capabilityUsage;
  if(!selected||members.length!==selected.length||members.some(e=>!selected.includes(e.capability))||new Set(members.map(e=>e.capability)).size!==members.length)fail('Director diversity scene must contain exactly the selected capabilities');
  if(ir.events.length!==selected.length+(selected.includes('typography-material-field')?1:0))fail('Director diversity phrase ownership mismatch');
 }
 for(const shot of timeline.filter(shot=>['ProjectConstructionScene','DeformationFieldScene','ProjectModuleScene'].includes(shot.component))){
  const members=ir.entities.filter(e=>e.shotIds.includes(shot.id));
  if(members.length!==1||members[0].kind!=='project-module'||ir.events.filter(e=>e.entityId===members[0].id&&e.action?.type==='projectConstruction').length!==1)fail('project scene must have one allowed MotionIR module and one owned event');
 }
 for(const shot of timeline.filter(shot=>shot.component==='HybridProjectFieldScene')){
  const members=ir.entities.filter(entity=>entity.shotIds.includes(shot.id));
  const project=members.find(e=>e.kind==='project-module');
  const field=members.find(e=>e.kind==='capability'&&e.capability==='structured-information-field');
  const pEvent=events.find(e=>e.entityId===project?.id&&e.action?.type==='projectConstruction');
  const fEvent=events.find(e=>e.entityId===field?.id&&e.action?.phraseId==='MAKE_ROOM_FOR_ANCHOR');
  const hybrid=film.projectModuleContract?.hybrid;
  if(members.length!==2||!project||!field||!pEvent||!fEvent||hybrid?.fieldEntityId!==field.id||
    pEvent.action.fieldEntityId!==field.id||pEvent.action.couplingMode!=='project-relay-reflows-field'||
    pEvent.startGlobalFrame!==fEvent.startGlobalFrame||pEvent.endGlobalFrame!==fEvent.endGlobalFrame)
    fail('hybrid scene requires one owned project module and one registered field on the same global interval');
 }
 const bridges=ir.sharedElements.map(bridge=>{
  if(!entityIds.has(bridge.entityId))fail('invalid bridge entity');
  const a=shots.get(bridge.fromShotId),b=shots.get(bridge.toShotId),entity=entities.get(bridge.entityId);
  if(!a||!b||b.index!==a.index+1||entity.kind!=='circle'||!entity.persistent||!entity.shotIds.includes(a.id)||!entity.shotIds.includes(b.id))fail('bridge requires persistent circle entity and adjacent shots');
  integer(bridge.startFrame,'bridge start');integer(bridge.endFrame,'bridge end');
  if(bridge.startFrame<a.from||bridge.startFrame>=a.end||bridge.endFrame<b.from||bridge.endFrame>=b.end||bridge.startFrame>=bridge.endFrame)fail('bridge must span the shot boundary');
  if(bridge.fromRole!=='circle'||bridge.toRole!=='portal'||!['linear','smooth'].includes(bridge.easing))fail('only circle -> portal bridge supported');
  state(bridge.from);state(bridge.to);if(bridge.from.color!==bridge.to.color)fail('color interpolation unsupported');
  if(ir.sharedElements.filter(s=>s.entityId===entity.id).length!==1)fail('one bridge per entity supported');
  for(const key of properties)if(bridge.from[key]!==bridge.to[key])tracks.push({id:bridge.id,entityId:entity.id,key,start:bridge.startFrame,end:bridge.endFrame,pair:[bridge.from[key],bridge.to[key]],easing:bridge.easing});
  return {...bridge,sourceShot:a,destinationShot:b};
 });
 // Reject competing ownership of a channel and discontinuous handoff values.
 for(const entity of ir.entities.filter(e=>e.kind==='circle'))for(const key of properties){
  const channel=tracks.filter(t=>t.entityId===entity.id&&t.key===key).sort((a,b)=>a.start-b.start);
  let value=entity.initial[key],previousEnd=-1;
  for(const t of channel){if(t.start<previousEnd)fail('overlapping property ownership '+entity.id+'.'+key);if(Math.abs(t.pair[0]-value)>1e-9)fail('discontinuous property handoff '+entity.id+'.'+key);previousEnd=t.end;value=t.pair[1];}
 }
 // Constant bridge channels must also match the sampled state at bridge endpoints.
 for(const entity of ir.entities.filter(e=>e.kind==='capability')){
  const owned=events.filter(e=>e.entityId===entity.id).sort((a,b)=>a.startGlobalFrame-b.startGlobalFrame);
  for(let i=1;i<owned.length;i++)if(owned[i].startGlobalFrame<=owned[i-1].endGlobalFrame)fail('overlapping capability phrase ownership');
 }
 const compiled={ir,timeline,entities:ir.entities,events,capabilityLinks,typographyLinks,materialLinks,spatialLinks,bridges,tracks:tracks.sort((a,b)=>a.start-b.start)};
 for(const b of bridges)for(const [f,expected] of [[b.startFrame,b.from],[b.endFrame,b.to]]){const actual=entityStateAt(compiled,b.entityId,globalFrame(f));for(const key of properties)if(Math.abs(actual[key]-expected[key])>1e-9)fail('bridge endpoint mismatch '+key);}
 return compiled;
}
export function entityStateAt(compiled,id,frame){
 if(frame?.space!=='global'||!Number.isFinite(frame.value))fail('sampling requires explicit GlobalFrame');
 const entity=compiled.entities.find(e=>e.id===id);if(!entity||entity.kind!=='circle')fail('unknown circle entity');
 const visual={...entity.initial};
 for(const t of compiled.tracks.filter(t=>t.entityId===id))if(frame.value>=t.start){const p=ease(Math.max(0,Math.min(1,(frame.value-t.start)/(t.end-t.start))),t.easing);visual[t.key]=t.pair[0]+(t.pair[1]-t.pair[0])*p;}
 const first=compiled.timeline.find(s=>s.id===entity.shotIds[0]),last=compiled.timeline.find(s=>s.id===entity.shotIds.at(-1));
 const bridge=compiled.bridges.find(b=>b.entityId===id);
 return {entityId:id,...visual,visible:frame.value>=first.from&&frame.value<last.end,role:bridge&&frame.value>=bridge.startFrame?'portal':'circle'};
}
export function sampleMotionIR(compiled,frame){
 const activeShots=compiled.timeline.filter(s=>frame.value>=s.from&&frame.value<s.end).map(s=>({id:s.id,localFrame:globalToLocalFrame(frame,s).value,progress:shotProgress(frame,s)}));
 const entities=compiled.entities.filter(e=>e.kind==='circle').map(e=>entityStateAt(compiled,e.id,frame)).filter(e=>e.visible);
 const bridges=compiled.bridges.filter(b=>frame.value>=b.startFrame&&frame.value<=b.endFrame).map(b=>({id:b.id,entityId:b.entityId,sourceLocalFrame:globalToLocalFrame(frame,b.sourceShot).value,destinationLocalFrame:globalToLocalFrame(frame,b.destinationShot).value,sourceProgress:shotProgress(frame,b.sourceShot),destinationProgress:shotProgress(frame,b.destinationShot)}));
 return {globalFrame:frame.value,shot:activeShots.at(-1)?.id??null,localFrame:activeShots.at(-1)?.localFrame??null,activeShots,activeEntities:entities,activeCapabilities:compiled.events.filter(e=>e.action.type==='motionPhrase'&&frame.value>=e.startGlobalFrame&&frame.value<=e.endGlobalFrame).map(e=>({id:e.entityId,phraseId:e.action.phraseId,eventId:e.id,progress:(frame.value-e.startGlobalFrame)/(e.endGlobalFrame-e.startGlobalFrame)})),activeProjectModules:compiled.events.filter(e=>e.action.type==='projectConstruction'&&frame.value>=e.startGlobalFrame&&frame.value<=e.endGlobalFrame).map(e=>({id:e.entityId,moduleId:e.action.moduleId,eventId:e.id})),activeCapabilityLinks:compiled.capabilityLinks.filter(link=>frame.value>=link.startFrame&&frame.value<=link.endFrame).map(link=>({id:link.id,sourceEntityId:link.sourceEntityId,targetEntityId:link.targetEntityId,carrierId:link.carrierId,anchorId:link.anchorId,mode:link.mode,couplingEnabled:link.coupling?.enabled??true})),activeMotionEvents:compiled.events.filter(e=>frame.value>=e.startGlobalFrame&&frame.value<=e.endGlobalFrame).map(e=>e.id),sharedElements:bridges,scoreEvents:(compiled.ir.score?.events??[]).filter(e=>frame.value>=e.start&&frame.value<=e.end).map(e=>({id:e.id,peak:e.peak,isPeak:frame.value===e.peak})),camera:scoreCameraAt(frame,compiled.ir.score)};
}
