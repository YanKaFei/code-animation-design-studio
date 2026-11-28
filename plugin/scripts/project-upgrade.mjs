import {createHash} from 'node:crypto';
import {copyRemotionTemplate} from './remotion-template.mjs';
import {cpSync,existsSync,lstatSync,mkdtempSync,readFileSync,realpathSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {inspectLegacySource,inventoryProjectFiles} from './legacy-adopt.mjs';
import {checkReferenceInputs,upgradeReferenceInputs} from './reference-library.mjs';
import {validateFilm} from '../templates/remotion/src/lib/timeline.mjs';

const root=path.resolve(import.meta.dirname,'..');
const template=path.join(root,'templates/remotion');
const runtime='src/project-module/runtime.ts';
const workspaceInputs=['CREATIVE_BRIEF.txt','VISUAL_CONSTRUCTION_PLAN.json','EXECUTABLE_CONSTRUCTION_PLAN.json',
 'AUTHORING_ROUTE_DECISION.json','AUTHORING_DECISION.json','PROJECT_MODULE_CONTRACT.json','NEXT_AGENT_TASK.md'];
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const json=name=>JSON.parse(readFileSync(name,'utf8'));
function regular(file){
 if(!lstatSync(file).isFile())throw Error('Expected a regular project file: '+file);
 return file;
}
const copy=(from,to)=>cpSync(from,to,{recursive:true,filter:p=>!['node_modules','.DS_Store'].includes(path.basename(p))});

export function upgradeAlphaProject(source,destination){
 const from=realpathSync(source),to=path.join(realpathSync(path.dirname(destination)),path.basename(destination));
 if(existsSync(to)||to.startsWith(from+path.sep))throw Error('Choose a new destination outside the original project');
 const workspace=existsSync(path.join(from,'remotion','film.json'));
 const project=workspace?path.join(from,'remotion'):from;
 if(!lstatSync(project).isDirectory()||realpathSync(project)!==project)throw Error('Project runtime directory must be local and may not be a symbolic link');
 const bytes=readFileSync(regular(path.join(project,'film.json'))),film=validateFilm(JSON.parse(bytes));
 const localModule=Boolean(film.projectModuleContract);
 if(localModule&&!workspace)throw Error('Provide the authoring workspace that contains remotion/ and its executable plan');
 const profiles=json(path.join(root,'schemas/alpha-project-templates.json')).profiles;
 const expected=profiles.map(p=>({profile:p,inspection:inspectLegacySource(project,p,{customRuntime:localModule?runtime:undefined})}));
 const match=expected.find(row=>row.inspection.compatible)?.profile;
 if(!match){
  const options=expected.map(({profile,inspection})=>({version:profile.version,files:[...inspection.changed,...inspection.added,...inspection.extraConfig]})).sort((a,b)=>a.files.length-b.files.length);
  throw Error('Template does not match an audited Alpha.4–6 source. Keep using its original bundle or port explicitly. Nearest mismatch: '+options[0].files.slice(0,12).join(', '));
 }
 const media=inventoryProjectFiles(project,'public');
 for(const asset of [film.audio,film.captions].filter(Boolean)){
  if(!media.includes('public/'+asset))throw Error('Missing public/'+asset);
 }
 const stage=mkdtempSync(path.join(path.dirname(to),'.alpha-upgrade-'));
 const target=workspace?path.join(stage,'remotion'):stage;
 try{
  copyRemotionTemplate(template,target);
  if(media.length)copy(path.join(project,'public'),path.join(target,'public'));
  if(workspace)for(const name of workspaceInputs){
   const file=path.join(from,name);
   if(existsSync(file))copy(regular(file),path.join(stage,name));
  }
  if(localModule)copy(regular(path.join(project,runtime)),path.join(target,runtime));
  writeFileSync(path.join(target,'film.json'),bytes);
  const preservedRecords=[];
  for(const [name,content] of [['DirectorPlan.json',film.directorDiversityPlan??film.directorPlan],['MotionIR.json',film.motionIR]]){
   const old=path.join(project,name);
   if(!existsSync(old))continue;
   const record=readFileSync(regular(old));
   if(content===undefined||JSON.stringify(JSON.parse(record))!==JSON.stringify(content))throw Error(name+' disagrees with film.json. Recompile the original plan before migrating.');
   writeFileSync(path.join(target,name),record);
   preservedRecords.push(name);
  }
  upgradeReferenceInputs(film,project,target,workspace?path.join(to,'remotion'):to);
  checkReferenceInputs(film,target);
  const report={schema:'AlphaProjectUpgrade/v1',source:from,project:to,fromVersion:match.version,sourceArchiveSha256:match.zipSha256,
   toVersion:json(path.join(root,'package.json')).version,filmSha256:hash(bytes),mediaFiles:media.length,preservedRecords,
   runtimeSha256:localModule?hash(readFileSync(path.join(target,runtime))):null,
   execution:localModule?'STATIC_VALIDATION_AND_FRESH_APPROVAL_REQUIRED':'PACKAGED_TEMPLATE',
   playbackReview:'REQUIRED_AFTER_FRESH_RENDER',previousApprovalCarried:false,dependencyCacheCarried:false};
  writeFileSync(path.join(stage,'PROJECT_UPGRADE.json'),JSON.stringify(report,null,2)+'\n');
  if(existsSync(to))throw Error('Destination appeared during migration; choose a fresh path');
  renameSync(stage,to);
  return report;
 }finally{rmSync(stage,{recursive:true,force:true});}
}
