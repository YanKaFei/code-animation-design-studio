import {createHash} from 'node:crypto';
import {copyRemotionTemplate} from './remotion-template.mjs';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateVisualConstructionPlan,decideCreativeRoute} from './creative-authoring-router.mjs';
import {compileDirectorPlan} from './director-workflow.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const save=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

export function readRoutedProject(project){
 const brief=readFileSync(path.join(project,'CREATIVE_BRIEF.txt'),'utf8');
 const plan=validateVisualConstructionPlan(read(path.join(project,'VISUAL_CONSTRUCTION_PLAN.json')));
 const decision=read(path.join(project,'AUTHORING_ROUTE_DECISION.json'));
 if(createHash('sha256').update(brief).digest('hex')!==plan.briefSha256||
    decision.visualConstructionPlanId!==plan.id||decision.visualConstructionPlanSha256!==sha(plan)||
    decision.briefSha256!==plan.briefSha256)throw Error('Creative route provenance is missing or stale');
 const current=decideCreativeRoute(plan,{requested:decision.RECOMMENDED_AUTHORING_MODE==='CUSTOM_CODE'?'custom':decision.RECOMMENDED_AUTHORING_MODE.toLowerCase()});
 if(current.RECOMMENDED_AUTHORING_MODE!==decision.RECOMMENDED_AUTHORING_MODE||
    JSON.stringify(current.registeredCapabilities)!==JSON.stringify(decision.registeredCapabilities)||
    JSON.stringify(current.UNSUPPORTED_MECHANISMS)!==JSON.stringify(decision.UNSUPPORTED_MECHANISMS))throw Error('Creative route decision is stale');
 return {brief,plan,decision};
}

export function scaffoldRoutedModule(project){
 const {plan,decision}=readRoutedProject(project);
 if(!['CUSTOM_CODE','HYBRID'].includes(decision.RECOMMENDED_AUTHORING_MODE))throw Error('Project module scaffold requires CUSTOM_CODE or HYBRID route');
 if(decision.RECOMMENDED_AUTHORING_MODE==='HYBRID'&&JSON.stringify(decision.registeredCapabilities)!==JSON.stringify(['structured-information-field']))throw Error('Current HYBRID renderer supports only StructuredInformationField coupling');
 const target=path.join(project,'remotion');
 if(existsSync(target))throw Error('Routed module project already exists');
 copyRemotionTemplate(path.join(root,'templates/remotion'),target);
 const task=`# Routed project-level code authoring\n\nRead CREATIVE_BRIEF.txt, VISUAL_CONSTRUCTION_PLAN.json and AUTHORING_ROUTE_DECISION.json. Author EXECUTABLE_CONSTRUCTION_PLAN.json (VisualConstructionPlan/v1), PROJECT_MODULE_CONTRACT.json, and remotion/src/project-module/runtime.ts. The executable plan must include routerPlanRef {id,sha256,briefSha256}, use TransformationRule.mechanismId for a single legacy mechanism, or constructionPhases for all routed custom mechanisms. Each phase defines id (mechanism ID), inclusive startFrame/endFrame, linear/smooth easing, and after (predecessor IDs). Use ProjectMotionContext.phases to compose them in one evaluator. See docs/PROJECT_CODE_WORKBENCH.md. Preserve the source/target/material relations of v2. For HYBRID, use only the registered StructuredInformationField hybrid contract currently supported by this renderer. Do not execute generated code. Run authoring-validate for static checks; obtain a separate user approval tied to a frozen execution manifest before any module evaluation or browser render.\n\nRouted plan: ${plan.id}\nMode: ${decision.RECOMMENDED_AUTHORING_MODE}\n`;
 writeFileSync(path.join(project,'NEXT_AGENT_TASK.md'),task);
 return {mode:decision.RECOMMENDED_AUTHORING_MODE,project,template:target,next:'CODEX_AUTHORS_EXECUTABLE_PLAN_CONTRACT_AND_RUNTIME',executionStatus:'NOT_AUTHORIZED'};
}

export function compileRoutedDirector(project,directorPlanFile){
 const {plan,decision}=readRoutedProject(project);
 if(decision.RECOMMENDED_AUTHORING_MODE!=='FAST')throw Error('Routed DirectorPlan compilation requires FAST route');
 const authored=read(directorPlanFile);
 if(authored.constructionPlanRef?.id!==plan.id||authored.constructionPlanRef?.sha256!==sha(plan)||
    authored.constructionPlanRef?.briefSha256!==plan.briefSha256)throw Error('DirectorPlan does not cite the routed VisualConstructionPlan');
 const required=[...new Set(decision.registeredCapabilities)].sort();
 if(JSON.stringify([...new Set(authored.capabilityUsage??[])].sort())!==JSON.stringify(required))throw Error('DirectorPlan capability selection differs from the routed mechanisms');
 const links=authored.constructionEvidence;
 if(!Array.isArray(links)||links.length!==plan.requiredMechanisms.length)throw Error('DirectorPlan needs construction evidence for every required mechanism');
 const stateIds=new Set((authored.visualStates??[]).map(s=>s.id));
 const transitionIds=new Set((authored.transitionGraph??[]).map(t=>t.id));
 for(const mechanism of plan.requiredMechanisms){
  const matches=links.filter(x=>x.mechanismId===mechanism.id);
  if(matches.length!==1||!matches[0].visibleEvidence||
     !(stateIds.has(matches[0].visualStateId)||transitionIds.has(matches[0].transitionId)))throw Error(`DirectorPlan has no traceable visual construction for ${mechanism.id}`);
 }
 const film=compileDirectorPlan(authored);
 const out=path.join(project,'director');
 if(existsSync(out)&&readdirSync(out).length)throw Error('Routed Director workspace already exists');
 mkdirSync(out,{recursive:true});
 const candidate='candidate-01',candidateDir=path.join(out,candidate);
 copyRemotionTemplate(path.join(root,'templates/remotion'),candidateDir);
 save(path.join(candidateDir,'film.json'),film);
 save(path.join(candidateDir,'DirectorPlan.json'),authored);
 save(path.join(candidateDir,'MotionIR.json'),film.motionIR);
 const manifest={schema:'CodeAnimationDirectorWorkspace/v1',briefSha256:plan.briefSha256,pluginRoot:root,
  pluginVersion:read(path.join(root,'package.json')).version,candidateCount:1,
  candidates:[{id:candidate,project:candidateDir,planId:authored.id,structuralSignature:'authored-from-visual-construction-plan',
   capabilities:authored.capabilityUsage,topology:authored.topology,states:authored.visualStates.map(s=>s.id)}],
  selectedCandidate:candidate,selectionReason:'Authored DirectorPlan bound to an approved VisualConstructionPlan; visual quality remains subject to moving preview and human review.'};
 save(path.join(out,'DIRECTOR_CANDIDATES.json'),manifest);
 return {mode:'FAST',project:out,directorPlanId:authored.id,visualConstructionPlanId:plan.id,motionIR:path.join(candidateDir,'MotionIR.json'),executionStatus:'BUILT_IN_CAPABILITIES_ONLY'};
}
