import {readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync,lstatSync} from 'node:fs';
import {copyRemotionTemplate} from './remotion-template.mjs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {compileMotionIR} from '../templates/remotion/src/lib/motion-ir.mjs';
import {validateSpec as validateFieldSpec} from '../templates/remotion/src/capabilities/structured-information-field/schema.mjs';
import {evaluateStructuredField} from '../templates/remotion/src/capabilities/structured-information-field/runtime.mjs';
import {validateFilm} from '../templates/remotion/src/lib/timeline.mjs';
import {createDirectorWorkspace} from './director-workflow.mjs';
import {ffmpegPath} from '../runtime/render.mjs';
import {readRoutedProject} from './creative-workflow.mjs';
import {applyProjectMusicBinding,verifyProjectMusicAsset} from './project-music-binding.mjs';
import {projectMotionContext,validateConstructionPhases} from '../templates/remotion/src/project-module/phases.mjs';
import {acceptsProjectPrimitive,validateProjectOutput} from '../templates/remotion/src/project-module/primitives.mjs';
const root=path.resolve(import.meta.dirname,'..');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const write=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const dangerous=/\b(?:fetch|XMLHttpRequest|WebSocket|Worker|process|require|eval|Function|globalThis|window|document|navigator|localStorage|indexedDB|setTimeout|setInterval|Date|performance|crypto|constructor|prototype|__proto__|importScripts|Deno|Bun)\b|Math\s*\.\s*random/;
export function decideAuthoringMode(brief,requested='auto'){
 if(!['auto','fast','custom'].includes(requested))throw Error('mode must be auto|fast|custom');
 const unsupported=[
  ['topology-changing segmentation',/切开|切割|断开|分段|端点|reconnect|cutting|fracture/i],
  ['new endpoint relations',/端点|重新连接|重连|拓扑|endpoint|reconnect/i],
  ['new local geometry rule',/铰链|折叠|力场|涡流|形变|非线性|hinge|deformation/i]
 ].filter(([,p])=>p.test(brief)).map(([name])=>name);
 const mode=requested==='auto'?(unsupported.length?'custom':'fast'):requested;
 return {mode,requested,capabilityGap:unsupported,reason:mode==='custom'?'The registered four capabilities have no contract for the required geometric/topological operation. Codex must author a project-local module.': 'Registered grammar is the initial path; review previews for an unexpressed mechanism.',registryMutation:false};
}
export function createAuthoringProject(brief,project,{mode='auto',seed='41'}={}){
 if(existsSync(project)&&readdirSync(project).length)throw Error('authoring-create requires an empty new project');
 const decision=decideAuthoringMode(brief,mode);mkdirSync(project,{recursive:true});
 writeFileSync(path.join(project,'CREATIVE_BRIEF.txt'),brief);write(path.join(project,'AUTHORING_DECISION.json'),{...decision,at:new Date().toISOString(),briefSha256:createHash('sha256').update(brief).digest('hex')});
 if(decision.mode==='fast')return {...decision,workspace:createDirectorWorkspace(brief,path.join(project,'director'),{seed})};
 copyRemotionTemplate(path.join(root,'templates/remotion'),path.join(project,'remotion'));
 const task=`# Codex project module authoring task\n\nThis is the formal CUSTOM CODE MODE for the brief in CREATIVE_BRIEF.txt. First author VISUAL_CONSTRUCTION_PLAN.json with VisualMetaphor, SourceStructure, TransformationRule, MaterialIdentity, SpatialRelations, TemporalRelations, TargetStructure, ObservableEvidence, RuntimeRequirements, and projectModuleSpec. Then author PROJECT_MODULE_CONTRACT.json and remotion/src/project-module/runtime.ts. Do not edit the plugin CapabilityRegistry or renderer. The pure exported evaluate(spec, globalFrame, context) returns {primitives:[{id,kind,...}]}. Each visible material id persists; lifecycle and topology changes must be explicit in the plan. Allowed primitives: line,path,circle,text. Use only deterministic global-frame evaluation. No imports, filesystem, network, wall clock, random, DOM access or side effects. Run authoring-validate before render.\n`;
 writeFileSync(path.join(project,'NEXT_AGENT_TASK.md'),task);
 return {...decision,project,agentAction:'AUTHOR_VISUAL_CONSTRUCTION_PLAN_AND_RUNTIME',next:path.join(project,'NEXT_AGENT_TASK.md')};
}
function staticCheck(source,ts){
 const ast=ts.createSourceFile('runtime.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS),issues=[];
 if(ast.referencedFiles.length||ast.typeReferenceDirectives.length||ast.libReferenceDirectives.length||/@ts-(?:ignore|nocheck|expect-error)/.test(source))issues.push('external TS references and diagnostic suppression forbidden');
 if(dangerous.test(source))issues.push('forbidden global or dynamic capability');
 const visit=n=>{if(ts.isImportDeclaration(n)||ts.isImportEqualsDeclaration(n)||ts.isImportTypeNode(n)||ts.isExportDeclaration(n)||ts.isExportAssignment(n)||ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword)issues.push('imports/reexports/dynamic import forbidden');if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==='random')issues.push('random call forbidden');ts.forEachChild(n,visit)};visit(ast);
 if(!/export\s+function\s+evaluate\s*\(/.test(source))issues.push('export function evaluate required');
 if(ast.parseDiagnostics.length)issues.push(...ast.parseDiagnostics.map(x=>String(x.messageText)));
 if(issues.length)throw Error('Project module static gate: '+[...new Set(issues)].join('; '));
}
function checkTypedModule(runtime,ts){
 const definitions=path.join(root,'templates/remotion/src/project-module/contract.d.ts');
 const program=ts.createProgram([definitions,runtime],{target:ts.ScriptTarget.ES2022,strict:true,noEmit:true,types:[],lib:['lib.es2022.d.ts'],skipLibCheck:true,noResolve:true});
 const messages=ts.getPreEmitDiagnostics(program);
 if(messages.length)throw Error('Project module type check:\n'+ts.formatDiagnosticsWithColorAndContext(messages,{
  getCurrentDirectory:()=>path.dirname(runtime),getCanonicalFileName:x=>x,getNewLine:()=>'\n'
 }));
}
function createFrameEvaluator(source,ts){
 const transpiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const box=vm.createContext({exports:{}},{codeGeneration:{strings:false,wasm:false}});
 // Time limits are diagnostic safeguards, not an OS sandbox. Pass data, never host callbacks.
 vm.runInContext('delete Math.random;Object.freeze(Math);',box,{timeout:1000});
 vm.runInContext(transpiled,box,{timeout:1000});
 const frameScript=new vm.Script('JSON.stringify(exports.evaluate(...JSON.parse(frameInput)),(key,value)=>{if(typeof value==="number"&&!Number.isFinite(value))throw Error("Nonfinite value "+key);return value})');
 return (spec,frame,context)=>{
  box.frameInput=JSON.stringify([spec,frame,context]);
  try{return JSON.parse(frameScript.runInContext(box,{timeout:1000}));}
  finally{delete box.frameInput;}
 };
}
function enforceProjectBoundary(target,{allowRuntime=true}={}){
 const template=path.join(root,'templates/remotion');
 const runtime='src/project-module/runtime.ts';
 const check=rel=>{
  const a=path.join(template,rel),b=path.join(target,rel);
  const info=lstatSync(b);
  if(info.isSymbolicLink())throw Error('Symlink is not allowed in an owned project file: '+rel);
  if(lstatSync(a).isDirectory()){
   if(!info.isDirectory())throw Error('Missing owned source directory: '+rel);
   const expected=readdirSync(a).sort(),actual=readdirSync(b).sort();
   if(JSON.stringify(expected)!==JSON.stringify(actual))throw Error('Unreviewed or missing project source in '+rel);
   for(const name of expected)check(path.join(rel,name));
  }else if(!info.isFile()||((!allowRuntime||rel!==runtime)&&digest(a)!==digest(b)))throw Error('Project changed an owned template file: '+rel);
 };
 for(const rel of ['src','package.json','package-lock.json','tsconfig.json'])check(rel);
 if(readdirSync(target).some(name=>/^(?:remotion|webpack|babel|postcss)\.config\.|^\.pnp\.|^\.npmrc$/.test(name)))throw Error('Unreviewed project build configuration');
}
export {enforceProjectBoundary as verifyProjectTemplateBoundary};
export function assertAuthoringApproval(project){
 const film=read(path.join(project,'film.json'));
 if(!film.projectModuleContract)return;
 const approvalFile=path.join(project,'PROJECT_MODULE_APPROVAL.json');
 if(!existsSync(approvalFile))throw Error('Generated project code requires explicit director execution approval before rendering');
 const approval=read(approvalFile),runtime=path.join(project,'src/project-module/runtime.ts');
 if(approval.schema!=='ProjectModuleApproval/v1'||approval.moduleSha256!==digest(runtime)||approval.filmSha256!==digest(path.join(project,'film.json'))||approval.visualConstructionPlanId!==film.visualConstructionPlan?.id||approval.approvalText!=='DIRECTOR_APPROVED_GENERATED_CODE_EXECUTION')throw Error('Project module approval is absent or stale');
 const music=film.visualConstructionPlan?.projectModuleSpec?.musicBinding;
 if(music?.schema==='ProjectMusicBinding/v1')verifyProjectMusicAsset(project,music.audioAsset,music.audioAssetSha256,film.motionIR.durationFrames,film.fps);
}
export function approveAuthoringProject(project,approvalText){
 if(approvalText!=='DIRECTOR_APPROVED_GENERATED_CODE_EXECUTION')throw Error('Explicit director approval text required');
 const target=path.join(project,'remotion'),film=read(path.join(target,'film.json'));
 if(!film.projectModuleContract)throw Error('No project-local module to approve');
 enforceProjectBoundary(target);
 const validation=read(path.join(project,'AUTHORING_VALIDATION.json'));
 if(validation.staticGate!=='PASS'||validation.moduleSha256!==digest(path.join(target,'src/project-module/runtime.ts'))||validation.planId!==film.visualConstructionPlan.id||validation.motionIRSha256!==digest(path.join(target,'film.json')))throw Error('Static validation is missing or stale');
 const approval={schema:'ProjectModuleApproval/v1',approvalText,moduleSha256:digest(path.join(target,'src/project-module/runtime.ts')),filmSha256:digest(path.join(target,'film.json')),visualConstructionPlanId:film.visualConstructionPlan.id,approvedAt:new Date().toISOString()};
 write(path.join(target,'PROJECT_MODULE_APPROVAL.json'),approval);
 return approval;
}
function validateContract(c,p){
 if(c.schema!=='ProjectModuleContract/v1'||!/^project-[a-z0-9-]+$/.test(c.moduleId)||!c.entityId||c.visualConstructionPlanId!==p.id||c.entityId!==p.projectModuleSpec?.id||c.durationFrames!==p.projectModuleSpec?.timing?.durationFrames||!Number.isInteger(c.durationFrames)||c.durationFrames<2||!Array.isArray(c.outputPrimitives)||!c.outputPrimitives.length||!c.outputPrimitives.every(x=>acceptsProjectPrimitive(x,c.primitiveVersion===2)))throw Error('Invalid project module contract');
 if(c.primitiveVersion!==undefined&&c.primitiveVersion!==2)throw Error('Unsupported project primitive version');
 if(p.constructionPhases!==undefined)validateConstructionPhases(p.constructionPhases,c.durationFrames);
 for(const key of ['parameterSchema','materialIdentity','rendererRequirements','globalFrameEvaluation'])if(!c[key])throw Error('Missing contract '+key);
 for(const key of ['VisualMetaphor','SourceStructure','TransformationRule','MaterialIdentity','SpatialRelations','TemporalRelations','TargetStructure','ObservableEvidence','RuntimeRequirements'])if(!p[key])throw Error('Missing VisualConstructionPlan '+key);
 if(p.schema!=='VisualConstructionPlan/v1'||p.RuntimeRequirements.moduleId!==c.moduleId||p.MaterialIdentity.entityId!==c.entityId)throw Error('Plan/contract provenance mismatch');
 if(c.auditProfile){
  if(!['negative-space-deformation','structural-reconnection'].includes(c.auditProfile)||p.TransformationRule.auditProfile!==c.auditProfile)throw Error('Plan/contract QA profile mismatch');
 }
 if(c.hybrid||p.hybridFieldSpec){
  if(c.hybrid?.capabilityId!=='structured-information-field'||c.hybrid?.fieldEntityId!==p.hybridFieldSpec?.id||
    c.hybrid?.mode!=='project-relay-reflows-field'||p.hybridFieldSpec?.timing?.durationFrames!==c.durationFrames)
    throw Error('Hybrid field contract and duration mismatch');
  validateFieldSpec(p.hybridFieldSpec);
 }
}
function buildFilm(p,c,width,height,target){
 const n=c.durationFrames,shot='project-construction',spec=p.projectModuleSpec;
 const hybrid=Boolean(c.hybrid),scene=hybrid?'HybridProjectFieldScene':'ProjectModuleScene';
 const film={version:2,title:p.title,seed:String(spec.seed),fps:30,width,height,bpm:120,palette:spec.palette,score:{events:[],camera:[]},shots:[{id:shot,component:scene,durationFrames:n,holdFrames:15,information:p.VisualMetaphor.statement,action:p.TransformationRule.description,handoff:p.TargetStructure.description,transition:{type:'cut',frames:0},props:{moduleId:c.moduleId}}],visualConstructionPlan:p,projectModuleContract:c};
 const entities=[{id:c.entityId,kind:'project-module',moduleId:c.moduleId,space:'screen',shotIds:[shot],spec}];
 const events=[{id:`${c.entityId}:construction`,entityId:c.entityId,timeSpace:'global',startFrame:0,endFrame:n-1,easing:'linear',action:{type:'projectConstruction',moduleId:c.moduleId,rule:p.TransformationRule.kind,...(p.constructionPhases?{phases:p.constructionPhases}:{}),...(hybrid?{fieldEntityId:c.hybrid.fieldEntityId,couplingMode:c.hybrid.mode}:{}),...(c.auditProfile?{validationProfile:c.auditProfile}:{})}}];
 if(hybrid){
  entities.push({id:c.hybrid.fieldEntityId,kind:'capability',capability:'structured-information-field',space:'screen',shotIds:[shot],spec:p.hybridFieldSpec});
  events.push({id:`${c.hybrid.fieldEntityId}:field`,entityId:c.hybrid.fieldEntityId,timeSpace:'global',startFrame:0,endFrame:n-1,easing:'linear',action:{type:'motionPhrase',phraseId:'MAKE_ROOM_FOR_ANCHOR'}});
 }
 film.motionIR={version:1,frameSpace:'global',fps:30,width,height,durationFrames:n,shots:[{id:shot,startFrame:0,durationFrames:n,scene}],entities,events,sharedElements:[],score:film.score,visualConstructionPlanId:p.id};
 applyProjectMusicBinding(film,target);
 compileMotionIR(film.motionIR,film);validateFilm(film);return film;
}
function fieldSampleAt(p,c,frame,width,height){
 if(!c.hybrid)return undefined;
 const spec=p.hybridFieldSpec,event={entityId:spec.id,startGlobalFrame:0,endGlobalFrame:c.durationFrames-1,action:{type:'motionPhrase',phraseId:'MAKE_ROOM_FOR_ANCHOR'}};
 return evaluateStructuredField(spec,event,frame,{width,height,fps:30});
}
export function selectProjectModuleQA(film){
 const contract=film.projectModuleContract,event=film.motionIR?.events?.find(e=>e.entityId===contract?.entityId&&e.action?.type==='projectConstruction');
 if(!event)throw Error('Project module QA requires a matching MotionIR projectConstruction event');
 const declared=contract.auditProfile,eventProfile=event.action.validationProfile;
 if(declared&&declared!==eventProfile)throw Error('MotionIR/contract QA profile mismatch');
 if(!declared&&eventProfile)throw Error('Undeclared MotionIR QA profile');
 if(declared)return {profile:declared,selectionSource:'contract-and-MotionIR-event'};
 if(/cut|segment|reconnect|fracture/i.test(String(event.action.rule)))return {profile:'structural-reconnection',selectionSource:'legacy-MotionIR-rule'};
 return {profile:'generic-project-module',selectionSource:'MotionIR-projectConstruction-generic'};
}
export function validateRoutedExecutablePlan(project,p,c){
 const {plan,decision}=readRoutedProject(project),ref=p.routerPlanRef;
 if(ref?.id!==plan.id||ref?.sha256!==decision.visualConstructionPlanSha256||ref?.briefSha256!==plan.briefSha256)throw Error('Executable plan does not cite the routed construction plan');
 const custom=plan.requiredMechanisms.filter(x=>x.implementation==='project-module');
 if(p.constructionPhases!==undefined)validateConstructionPhases(p.constructionPhases,c.durationFrames,custom.map(m=>m.id));
 else if(custom.length!==1||p.TransformationRule?.mechanismId!==custom[0].id)throw Error('Executable plan needs a phase for each routed project mechanism');
 if(decision.RECOMMENDED_AUTHORING_MODE==='HYBRID'){
  if(JSON.stringify(decision.registeredCapabilities)!==JSON.stringify(['structured-information-field'])||
     c.hybrid?.capabilityId!=='structured-information-field')throw Error('This HYBRID renderer supports only the registered StructuredInformationField coupling');
 }else if(decision.RECOMMENDED_AUTHORING_MODE!=='CUSTOM_CODE'||c.hybrid)throw Error('Executable plan conflicts with the authoring route');
 return {route:decision.RECOMMENDED_AUTHORING_MODE,planId:plan.id};
}
export function validateAuthoringProject(project,{width=1280,height=720,execute=false}={}){
 const routed=existsSync(path.join(project,'AUTHORING_ROUTE_DECISION.json'));
 const p=read(path.join(project,routed?'EXECUTABLE_CONSTRUCTION_PLAN.json':'VISUAL_CONSTRUCTION_PLAN.json')),c=read(path.join(project,'PROJECT_MODULE_CONTRACT.json'));
 if(routed)validateRoutedExecutablePlan(project,p,c);
 validateContract(c,p);const target=path.join(project,'remotion'),runtime=path.join(target,'src/project-module/runtime.ts');
 enforceProjectBoundary(target);
 const film=buildFilm(p,c,width,height,target);
 if(execute){
  assertAuthoringApproval(target);
  if(readFileSync(path.join(target,'film.json'),'utf8')!==JSON.stringify(film,null,2)+'\n')throw Error('Compiled film changed after approval; revalidate statically and request fresh approval before evaluation');
 }
 const source=readFileSync(runtime,'utf8'),req=createRequire(path.join(target,'package.json')),ts=req('typescript');staticCheck(source,ts);
 if(c.primitiveVersion===2||p.constructionPhases)checkTypedModule(runtime,ts);
 let maxPrimitiveCount=null,samples=[];
 if(execute){
  const evaluate=createFrameEvaluator(source,ts),event=film.motionIR.events[0],seen=new Map();
  const last=c.durationFrames-1,middle=Math.floor(last/2);
  const order=[0,last,middle,1,...(event.action.phases??[]).flatMap(p=>[p.endFrame,p.startFrame]),Math.floor(last/4),Math.floor(last*.75),middle,0,last];
  maxPrimitiveCount=0;
  for(const frame of order){
   const fieldSample=fieldSampleAt(p,c,frame,width,height);
   const context=projectMotionContext({width,height,fps:film.fps,...(fieldSample?{fieldSample}:{})},event,frame);
   const result=validateProjectOutput(evaluate(p.projectModuleSpec,frame,context),c,fieldSample);
   const hash=createHash('sha256').update(JSON.stringify(result)).digest('hex');
   if(seen.has(frame)&&seen.get(frame)!==hash)throw Error('Nondeterministic random seek at '+frame);
   seen.set(frame,hash);maxPrimitiveCount=Math.max(maxPrimitiveCount,result.primitives.length);
   samples.push({frame,primitiveCount:result.primitives.length,sha256:hash});
  }
 }
 write(path.join(target,'film.json'),film);
 const report={schema:'ProjectModuleValidation/v1',contract:c,planId:p.id,moduleSha256:digest(runtime),motionIRSha256:digest(path.join(target,'film.json')),maxPrimitiveCount,samples,semanticTypecheck:c.primitiveVersion===2||p.constructionPhases?'PASS':'LEGACY_SYNTAX_ONLY',staticGate:'PASS',randomSeek:execute?'PASS':'PENDING_APPROVAL',executionIsolation:'Static validation does not isolate browser code; execution requires director approval unless environment sandbox is independently verified'};
 write(path.join(project,'AUTHORING_VALIDATION.json'),report);return report;
}
export function auditAuthoringProject(project,video){
 const target=path.join(project,'remotion');assertAuthoringApproval(target);
 const film=read(path.join(target,'film.json')),source=readFileSync(path.join(target,'src/project-module/runtime.ts'),'utf8');
 const req=createRequire(path.join(target,'package.json')),ts=req('typescript');staticCheck(source,ts);enforceProjectBoundary(target);
 const evaluate=createFrameEvaluator(source,ts),spec=film.motionIR.entities[0].spec,n=film.motionIR.durationFrames;
 const event=film.motionIR.events.find(e=>e.entityId===film.projectModuleContract.entityId&&e.action.type==='projectConstruction');
 const context={width:film.width,height:film.height,fps:film.fps},frames=[],errors=[],qa=selectProjectModuleQA(film);
 let initialIds=null,previous=null,maxStep=0,firstEndpoint=null,firstConnection=null;
 let movedFrameCount=0,maxBoundaryProgress=0,massRenderedFrameCount=0;
 for(let f=0;f<n;f++){
  const fieldSample=film.projectModuleContract?.hybrid?fieldSampleAt(film.visualConstructionPlan,film.projectModuleContract,f,film.width,film.height):undefined;
  const state=validateProjectOutput(evaluate(spec,f,projectMotionContext({...context,...(fieldSample?{fieldSample}:{})},event,f)),film.projectModuleContract,fieldSample),primitives=state.primitives,segments=primitives.filter(p=>p.id.startsWith('material:')&&p.kind==='line'&&!p.id.includes(':tick'));
  const endpoints=primitives.filter(p=>p.id.includes(':endpoint-')),links=primitives.filter(p=>p.id.startsWith('connection:'));
  const ids=segments.map(x=>x.id).sort().join('|');
  if(initialIds===null)initialIds=ids;else if(ids!==initialIds)errors.push({frame:f,kind:'material-identity-change'});
  if(firstEndpoint===null&&endpoints.length)firstEndpoint=f;
  if(firstConnection===null&&links.length)firstConnection=f;
  if((state.trace?.movedMaterialCount??0)>0)movedFrameCount++;
  maxBoundaryProgress=Math.max(maxBoundaryProgress,state.trace?.meanBoundaryProgress??0);
  if(state.trace?.massRendered===true)massRenderedFrameCount++;
  const map=new Map(segments.map(p=>[p.id,p]));
  if(previous)for(const p of segments){const q=previous.get(p.id),step=Math.hypot((p.x1+p.x2-q.x1-q.x2)/2,(p.y1+p.y2-q.y1-q.y2)/2);maxStep=Math.max(maxStep,step);}
  for(const link of links){
   const m=/^connection:(material:\d+:\d+):right->(material:\d+:\d+):left$/.exec(link.id),owner=m&&map.get(m[1]);
   if(!owner||Math.hypot(link.x1-owner.x2,link.y1-owner.y2)>1e-6)errors.push({frame:f,kind:'unanchored-connection',id:link.id});
  }
  const outside=segments.filter(p=>[p.x1,p.x2].some(x=>x<0||x>film.width)||[p.y1,p.y2].some(y=>y<0||y>film.height)).length;
  frames.push({frame:f,materialSegments:segments.length,visibleEndpoints:endpoints.length,activeConnections:links.length,viewportExitSegments:outside,cutProgress:state.trace?.cutProgress??null});
  previous=map;
 }
 const width=160,height=Math.max(2,Math.round(160*film.height/film.width/2)*2),size=width*height*3;
 const decode=spawnSync(ffmpegPath(root),['-hide_banner','-loglevel','error','-i',path.resolve(video),'-vf',`scale=${width}:${height}`,'-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:null,maxBuffer:size*(n+1)});
 if(decode.error||decode.status!==0||decode.stdout.length!==size*n)throw Error('Rendered video failed canonical frame decode: '+String(decode.stderr||decode.error?.message));
 const bg=[1,3,5].map(i=>parseInt(film.palette.background.slice(i,i+2),16));let old=null;
 const pixels=frames.map((item,f)=>{const frame=decode.stdout.subarray(f*size,(f+1)*size);let active=0,motion=0;
  for(let i=0;i<size;i+=3){if(Math.abs(frame[i]-bg[0])+Math.abs(frame[i+1]-bg[1])+Math.abs(frame[i+2]-bg[2])>72)active++;if(old)motion+=(Math.abs(frame[i]-old[i])+Math.abs(frame[i+1]-old[i+1])+Math.abs(frame[i+2]-old[i+2]))/3;}
  old=frame;return {...item,foregroundFraction:active/(width*height),frameDifference:motion/(width*height)};});
 const issues=[...errors.map(e=>({level:'TECHNICAL_DEFECT',...e}))];
 if(qa.profile==='structural-reconnection'){
  if(spec.reconnect&&firstConnection===null)issues.push({level:'INTENT_CONFLICT',kind:'missing-reconnection'});
  if(!spec.reconnect&&firstConnection!==null)issues.push({level:'TECHNICAL_DEFECT',kind:'ablation-leaked-reconnection'});
  if(firstEndpoint===null)issues.push({level:'INTENT_CONFLICT',kind:'missing-new-endpoints'});
 }else if(qa.profile==='negative-space-deformation'){
  if(movedFrameCount===0)issues.push({level:'INTENT_CONFLICT',kind:'no-material-response'});
  if(maxBoundaryProgress<0.8)issues.push({level:'INTENT_CONFLICT',kind:'negative-space-boundary-not-formed'});
  if(massRenderedFrameCount>0)issues.push({level:'TECHNICAL_DEFECT',kind:'mass-drawn-as-overlay',frames:massRenderedFrameCount});
 }
 issues.push({level:'DIRECTOR_REVIEW_REQUIRED',kind:'normal-speed-structure-readability',note:qa.profile==='negative-space-deformation'?'Rendered frames cannot decide whether material pressure, negative-space hierarchy and terminal tension read at normal speed.':'Quantitative traces cannot decide whether the final network reads as a designed spatial order.'});
 const structural=qa.profile==='structural-reconnection';
 const applicability={materialIdentity:{status:'APPLICABLE'},endpointEmergence:{status:structural?'APPLICABLE':'NOT_APPLICABLE',reason:structural?'Structural segmentation declares new endpoints.':'This MotionIR event and module declare no cutting or endpoint creation.'},connectionAnchoring:{status:structural?'APPLICABLE':'NOT_APPLICABLE',reason:structural?'Structural reconnection uses source endpoint links.':'Negative-space deformation redistributes existing line material without connection edges.'},negativeSpaceResponse:{status:qa.profile==='negative-space-deformation'?'APPLICABLE':'NOT_APPLICABLE',reason:qa.profile==='negative-space-deformation'?'The module declares an unrendered mass and material response.':'No negative-space deformation is declared.'}};
 const report={schema:'ProjectModuleVisualQA/v1',video:path.resolve(video),videoSha256:digest(video),moduleSha256:digest(path.join(target,'src/project-module/runtime.ts')),filmSha256:digest(path.join(target,'film.json')),planId:film.visualConstructionPlan.id,
  frameCount:n,materialCount:spec.rows*spec.segments,firstVisibleEndpointFrame:firstEndpoint,firstConnectionFrame:firstConnection,maxMaterialCenterStepPx:maxStep,qaProfile:qa.profile,qaSelectionSource:qa.selectionSource,applicability,negativeSpaceSignals:{movedFrameCount,maxBoundaryProgress,massRenderedFrameCount},
  frames:pixels,issues,levels:['TECHNICAL_DEFECT','INTENT_CONFLICT','DIRECTOR_REVIEW_REQUIRED'],qualification:'Rendered pixel occupancy and frame difference diagnose activity; they do not score artistic quality.'};
 write(path.join(project,'AUTHORING_QA_REPORT.json'),report);return report;
}
