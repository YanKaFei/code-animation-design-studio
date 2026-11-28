import {createHash} from 'node:crypto';
import {defaultPreviewScale} from './render-output.mjs';
import {spawnSync} from 'node:child_process';
import {cpSync,existsSync,mkdirSync,readFileSync,renameSync,symlinkSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {auditRenderedPreview} from './visual-quality-audit.mjs';
import {compileDirectorPlan} from './director-workflow.mjs';
import {validateDiversityPlan} from '../templates/remotion/src/director/diversity-plan.mjs';
import {reviseDirectorPlan} from '../templates/remotion/src/director/render-aware.mjs';
import {ffmpegPath} from '../runtime/render.mjs';

const root=path.resolve(import.meta.dirname,'..');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const save=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const hash=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const round=x=>Math.round(x*10000)/10000;
function paths(workspace,candidate){
 const base=path.resolve(workspace),manifest=read(path.join(base,'DIRECTOR_CANDIDATES.json'));
 const id=candidate?(/^\d+$/.test(String(candidate))?`candidate-${String(candidate).padStart(2,'0')}`:String(candidate)):manifest.selectedCandidate;
 if(!manifest.candidates.some(c=>c.id===id))throw Error('Unknown candidate '+id);
 const project=path.join(base,id),review=path.join(project,'review','visual-qa');
 mkdirSync(review,{recursive:true});return {base,id,project,review,manifest};
}
function archiveRenderAssets(p,planHash){
 const archived=[];
 for(const suffix of ['preview','final']){
  const file=path.join(p.base,`${p.id}-${suffix}.mp4`);
  if(!existsSync(file))continue;
  const target=path.join(p.base,`${p.id}-${suffix}.before-${planHash.slice(0,12)}.mp4`);
  if(existsSync(target))throw Error('Preserved render already exists: '+target);
  renameSync(file,target);archived.push(target);
  if(existsSync(file+'.report.json'))renameSync(file+'.report.json',target+'.report.json');
 }
 return archived;
}
function decodedSeries(video,ffmpeg,background){
 const width=160,height=90,size=width*height*3;
 const p=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',video,'-vf',`scale=${width}:${height}`,'-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:null,maxBuffer:size*1200});
 if(p.error||p.status!==0||p.stdout.length%size)throw Error('Full-frame preview decode failed: '+String(p.stderr||p.error?.message));
 const bg=[1,3,5].map(i=>parseInt(background.slice(i,i+2),16));
 const series=[];let previous=null;
 for(let f=0;f<p.stdout.length/size;f++){
  const b=p.stdout.subarray(f*size,(f+1)*size);let fg=0,lum=0,motion=0;
  for(let i=0;i<size;i+=3){const r=b[i],g=b[i+1],bl=b[i+2];
   if(Math.abs(r-bg[0])+Math.abs(g-bg[1])+Math.abs(bl-bg[2])>72)fg++;
   lum+=.2126*r+.7152*g+.0722*bl;
   if(previous)motion+=(Math.abs(r-previous[i])+Math.abs(g-previous[i+1])+Math.abs(bl-previous[i+2]))/3;
  }
  series.push({frame:f,foregroundFraction:round(fg/(width*height)),lumaMean:round(lum/(width*height)),frameDifference:round(motion/(width*height))});previous=b;
 }
 return series;
}
function holdAtEnd(series){const last=series.at(-1);if(!last)return 0;let frames=1;
 for(let i=series.length-2;i>=0;i--){if(series[i+1].frameDifference>.9)break;frames++;}
 return frames;
}
export function inspectDirectorPreview(workspace,{candidate,video}={}){
 const p=paths(workspace,candidate),film=read(path.join(p.project,'film.json')),plan=read(path.join(p.project,'DirectorPlan.json'));
 const preview=path.resolve(video??path.join(p.base,`${p.id}-preview.mp4`));
 if(!existsSync(preview))throw Error('Moving preview required: '+preview);
 if(hash(film.directorDiversityPlan)!==hash(plan)||hash(film.motionIR.directorDiversityPlan)!==hash(plan))throw Error('Preview film and DirectorPlan provenance disagree');
 const qa=auditRenderedPreview({video:preview,film,plan,ffmpeg:ffmpegPath(root),outDir:path.join(p.review,'render-quality')});
 const series=decodedSeries(preview,ffmpegPath(root),plan.palette.background);
 if(series.length!==plan.durationFrames)throw Error(`Preview duration mismatch: ${series.length} vs ${plan.durationFrames}`);
 const contract=qa.visualIntentContract,readingWindow=contract.intendedReadingWindow;
 const active=series.find(x=>x.foregroundFraction>.025)?.frame??null;
 const terminalHold=holdAtEnd(series);
 const issue=[];
 if(qa.typography.status==='MEASURED_FROM_OUTLINES'&&qa.typography.boxVisibleFraction<.92){
  issue.push({id:'INK_BOX_CROP_REVIEW',level:'DIRECTOR_REVIEW_REQUIRED',stateId:plan.visualStates.find(s=>s.textRole==='hero')?.id??null,
   frame:readingWindow?.startFrame??0,observed:{boxVisibleFraction:qa.typography.boxVisibleFraction},intent:'Check whether large-scale cropping is declared and readable; a box estimate is not a rendering defect.'});
 }
 if(contract.style==='MONUMENTAL_TYPOGRAPHY'&&active!==null&&active>contract.openingActiveByFrame){
  issue.push({id:'OPENING_ACTIVITY_CONFLICT',level:'INTENT_CONFLICT',stateId:plan.visualStates[0].id,frame:active,
   observed:{firstForegroundFrame:active,targetByFrame:contract.openingActiveByFrame},intent:'Monumental strategy requests early visual activation; occupancy is only a proxy.'});
 }
 if(qa.typography.status==='MEASURED_FROM_OUTLINES'&&contract.style==='MONUMENTAL_TYPOGRAPHY'){
  const material=film.motionIR.entities.find(e=>e.capability==='typography-material-field')?.spec;
  if(material?.timing.assemblyEnd>contract.firstStrongTargetFrame){
   issue.push({id:'HERO_TIMING_CONFLICT',level:'INTENT_CONFLICT',stateId:plan.visualStates.find(s=>s.textRole==='hero')?.id??null,
    frame:material.timing.assemblyEnd,observed:{assemblyEnd:material.timing.assemblyEnd,targetFrame:contract.firstStrongTargetFrame},
    intent:'Authored macro-assembly ends after the contract target; decoded readability still requires director review.'});
  }
 }
 if(terminalHold<12){
  issue.push({id:'SHORT_TERMINAL_HOLD',level:'DIRECTOR_REVIEW_REQUIRED',stateId:plan.visualStates.at(-1).id,frame:plan.durationFrames-terminalHold,
   observed:{stableFrames:terminalHold},intent:readingWindow?'Reading-oriented ending may need exposure; punctuation ending can remain brief.':'Terminal hold depends on intended punctuation.'});
 }
 if(readingWindow){const span=series.slice(readingWindow.startFrame,readingWindow.endFrame+1),mean=span.reduce((a,b)=>a+b.foregroundFraction,0)/Math.max(1,span.length);
  if(mean<.025)issue.push({id:'READING_WINDOW_LOW_VISIBILITY',level:'INTENT_CONFLICT',stateId:plan.visualStates.find(s=>s.readableWindow?.startFrame===readingWindow.startFrame)?.id??null,
   frame:readingWindow.startFrame,observed:{meanForegroundFraction:round(mean)},intent:'Reading window foreground is weak relative to planned background; no OCR has been performed.'});
 }
 const report={schema:'DirectorVisualQA/v1',candidateId:p.id,provenance:{briefSha256:p.manifest.briefSha256,planSha256:hash(plan),motionIRSha256:hash(film.motionIR),previewSha256:qa.videoSha256,
  visualIntentContractSha256:hash(contract)},visualIntentContract:contract,
  temporal:{firstEffectiveForegroundFrame:active,terminalStableFrames:terminalHold,materialTiming:film.motionIR.entities.find(e=>e.capability==='typography-material-field')?.spec?.timing??null,
   spatialContentFrame:film.motionIR.entities.find(e=>e.capability==='spatial-stage')?.spec?.surfaces?.[0]?.contentFrame??null,
   visualStateTransitions:plan.transitionGraph.map(t=>({id:t.id,frame:t.atFrame,nearbyMotion:series.slice(Math.max(0,t.atFrame-4),Math.min(series.length,t.atFrame+5)).map(x=>x.frameDifference)})),
   frameSeries:series},issues:issue,levels:['TECHNICAL_DEFECT','INTENT_CONFLICT','DIRECTOR_REVIEW_REQUIRED'],
  music:'NOT_AVAILABLE: no verified MusicTimeline linked to this natural-language project',
  interpretation:'Proxies do not certify readability or artistic merit; inspect the contact sheet and normal-speed moving preview.',
  contactSheet:qa.contactSheet};
 save(path.join(p.review,'QA_REPORT.json'),report);return {report,path:path.join(p.review,'QA_REPORT.json')};
}
export function proposeDirectorRevision(workspace,{candidate}={}){
 const p=paths(workspace,candidate),plan=read(path.join(p.project,'DirectorPlan.json'));
 const qa=read(path.join(p.review,'QA_REPORT.json'));
 if(qa.provenance.planSha256!==hash(plan))throw Error('QA report is stale for this DirectorPlan');
 let proposed=structuredClone(plan);const changes=[];
 if(plan.capabilityUsage.includes('typography-material-field')){
  const current=qa.temporal.materialTiming;if(!current)throw Error('Material timing missing from MotionIR');
  const opening=qa.issues.find(x=>x.id==='OPENING_ACTIVITY_CONFLICT');
  if(opening){
   const before=plan.visualStates[1].startFrame;
   proposed=reviseDirectorPlan(plan,{summary:{firstMotionFrame:opening.frame}},qa.visualIntentContract,1).plan;
   changes.push({path:'/visualStates/0/endFrame + /visualStates/1/startFrame + /transitionGraph/0/atFrame',before,after:proposed.visualStates[1].startFrame,
    reason:'Expose the already authored micro-character material sooner by shortening the initial nearly empty VisualState.',
    risk:'The intentional opening void is shorter; the unchanged material formation and identity should remain visible.'});
  }else{
   const next={sourceEnd:Math.max(5,Math.round(current.sourceEnd*.86)),assemblyEnd:Math.max(current.sourceEnd+8,Math.round(current.assemblyEnd*.91)),holdEnd:current.holdEnd};
   proposed.qaAuthoring={...(proposed.qaAuthoring??{}),materialTiming:next};
   changes.push({path:'/qaAuthoring/materialTiming',before:current,after:next,
    reason:'Offer earlier material-led reading without creating a second title layer.',risk:'Shorter micro-material evolution may weaken the causal buildup; director must compare both previews.'});
  }
 }else if(plan.capabilityUsage.includes('spatial-stage')){
  const old=qa.temporal.spatialContentFrame;if(!Number.isInteger(old))throw Error('Spatial content frame missing from MotionIR');
  const next=Math.max(0,old-Math.max(4,Math.round(plan.durationFrames*.05)));
  proposed.qaAuthoring={...(proposed.qaAuthoring??{}),spatialContentFrame:next};
  changes.push({path:'/qaAuthoring/spatialContentFrame',before:old,after:next,
   reason:'Offer a longer surface-attached reading interval while keeping the camera and plane path.',risk:'Earlier inscription may reduce the purposeful spatial void.'});
 }else throw Error('No supported director-level revision for selected plan');
 proposed.id=`${plan.id}-qa-proposed-${hash(changes).slice(0,6)}`;
 proposed.revisionOf={id:plan.id,sha256:hash(plan),qaReportSha256:hash(qa)};
 validateDiversityPlan(proposed);
 const film=compileDirectorPlan(proposed);
 const result={schema:'DirectorRevisionProposal/v1',candidateId:p.id,sourcePlanSha256:hash(plan),sourcePreviewSha256:qa.provenance.previewSha256,
  qaReportSha256:hash(qa),proposedPlanSha256:hash(proposed),proposedMotionIRSha256:hash(film.motionIR),changes,
  issueIds:qa.issues.map(x=>x.id),status:'PENDING_DIRECTOR_DECISION',choices:['accept','keep','modify','ignore'],
  noAutomaticAcceptance:true};
 save(path.join(p.review,'DirectorPlan.proposed.json'),proposed);save(path.join(p.review,'MotionIR.proposed.json'),film.motionIR);
 save(path.join(p.review,'REVISION_PROPOSAL.json'),result);return result;
}
/** Create a separate renderable preview project; the active plan remains untouched. */
export function materializeDirectorRevision(workspace,{candidate}={}){
 const p=paths(workspace,candidate),proposal=read(path.join(p.review,'REVISION_PROPOSAL.json'));
 const plan=read(path.join(p.review,'DirectorPlan.proposed.json'));
 const active=read(path.join(p.project,'DirectorPlan.json'));
 if(hash(active)!==proposal.sourcePlanSha256||hash(plan)!==proposal.proposedPlanSha256)throw Error('Revision proposal is stale');
 const target=path.join(p.base,`${p.id}-revision-preview-project`);
 if(existsSync(target))throw Error('Revision preview project already exists: '+target);
 cpSync(p.project,target,{recursive:true,filter:source=>!source.split(path.sep).includes('node_modules')&&!source.split(path.sep).includes('work')});
 const film=compileDirectorPlan(plan);
 save(path.join(target,'DirectorPlan.json'),plan);save(path.join(target,'film.json'),film);save(path.join(target,'MotionIR.json'),film.motionIR);
 return {project:target,sourcePlanSha256:hash(active),proposedPlanSha256:hash(plan),motionIRSha256:hash(film.motionIR),status:'PREVIEW_ONLY_AWAITING_DIRECTOR_DECISION'};
}
/** Render the proposal from the isolated project, installing its declared dependencies if needed. */
export function renderDirectorRevision(workspace,{candidate,cache}={}){
 const p=paths(workspace,candidate),target=path.join(p.base,`${p.id}-revision-preview-project`);
 if(!existsSync(path.join(target,'film.json')))throw Error('Materialize the proposal before rendering');
 const video=path.join(p.base,`${p.id}-revision-preview.mp4`);
 if(existsSync(video))throw Error('Revision preview already exists; preserve it before making another proposal');
 const dependencies=path.join(target,'node_modules'),sourceDependencies=path.join(p.project,'node_modules');
 if(!existsSync(dependencies)){
  if(existsSync(sourceDependencies))symlinkSync(sourceDependencies,dependencies,'dir');
  else{const args=['ci','--ignore-scripts',...(cache?['--cache',path.resolve(cache)]:[])];const npm=spawnSync('npm',args,{cwd:target,encoding:'utf8',maxBuffer:4*1024*1024});
   if(npm.error||npm.status!==0)throw Error('Revision preview dependency install failed: '+String(npm.stderr||npm.error?.message));}
 }
 const scale=defaultPreviewScale(read(path.join(target,'film.json')));
 const args=[path.join(root,'scripts','framecode.mjs'),'render','--project',target,'--out',video,'--scale',String(scale),'--crf','25'];
 const render=spawnSync(process.execPath,args,{cwd:p.base,encoding:'utf8',maxBuffer:8*1024*1024});
 if(render.error||render.status!==0)throw Error('Revision Remotion render failed: '+String(render.stderr||render.error?.message));
 return {video,report:video+'.report.json',planSha256:hash(read(path.join(target,'DirectorPlan.json'))),status:'PREVIEW_ONLY_AWAITING_DIRECTOR_DECISION'};
}
export function decideDirectorRevision(workspace,{candidate,action,modifiedPlan,ignoreIssueId}={}){
 if(!['accept','keep','modify','ignore'].includes(action))throw Error('Use accept, keep, modify or ignore');
 const p=paths(workspace,candidate),sourceFile=path.join(p.project,'DirectorPlan.json'),source=read(sourceFile),proposal=read(path.join(p.review,'REVISION_PROPOSAL.json'));
 if(hash(source)!==proposal.sourcePlanSha256)throw Error('Source DirectorPlan changed since proposal');
 if(action==='ignore'&&(!ignoreIssueId||!read(path.join(p.review,'QA_REPORT.json')).issues.some(x=>x.id===ignoreIssueId)))throw Error('Ignore requires a current warning ID');
 let next=null,archivedRenders=[];if(action==='accept')next=read(path.join(p.review,'DirectorPlan.proposed.json'));
 if(action==='modify'){if(!modifiedPlan)throw Error('Modify requires a JSON DirectorPlan file');next=read(path.resolve(modifiedPlan));}
 if(next){validateDiversityPlan(next);if(next.durationFrames!==source.durationFrames||next.seed!==source.seed||next.briefId!==source.briefId||JSON.stringify(next.capabilityUsage)!==JSON.stringify(source.capabilityUsage))throw Error('Revision cannot change clock, seed, brief or capabilities');
  next.revisionOf={id:source.id,sha256:hash(source),qaReportSha256:proposal.qaReportSha256};
  const film=compileDirectorPlan(next);const history=path.join(p.review,`DirectorPlan.before-${hash(source).slice(0,12)}.json`);
  save(history,source);archivedRenders=archiveRenderAssets(p,hash(source));
  save(sourceFile,next);save(path.join(p.project,'film.json'),film);save(path.join(p.project,'MotionIR.json'),film.motionIR);
 }
 const result={schema:'DirectorRevisionDecision/v1',candidateId:p.id,action,at:new Date().toISOString(),sourcePlanSha256:hash(source),
  resultingPlanSha256:hash(next??source),restorablePlanFile:next?path.join(p.review,`DirectorPlan.before-${hash(source).slice(0,12)}.json`):null,archivedRenders,
  ignoredIssueId:action==='ignore'?ignoreIssueId??null:null,proposalSha256:hash(proposal)};
 const logFile=path.join(p.review,'DIRECTOR_PLAN_REVISION_TRACE.json'),log=existsSync(logFile)?read(logFile):[];log.push(result);save(logFile,log);return result;
}
export function restoreDirectorPlan(workspace,{candidate,historyFile}={}){
 const p=paths(workspace,candidate),history=path.resolve(historyFile);
 if(!history.startsWith(p.review+path.sep)||!/^DirectorPlan\.before-[a-f0-9]{12}\.json$/.test(path.basename(history)))throw Error('Restore requires a saved plan from this review directory');
 const original=read(history);validateDiversityPlan(original);const film=compileDirectorPlan(original);
 const current=read(path.join(p.project,'DirectorPlan.json')),archivedRenders=archiveRenderAssets(p,hash(current));
 save(path.join(p.project,'DirectorPlan.json'),original);save(path.join(p.project,'film.json'),film);save(path.join(p.project,'MotionIR.json'),film.motionIR);
 const result={action:'restore',restoredPlanSha256:hash(original),historyFile:history,archivedRenders,at:new Date().toISOString()};
 const file=path.join(p.review,'DIRECTOR_PLAN_REVISION_TRACE.json'),log=existsSync(file)?read(file):[];log.push(result);save(file,log);return result;
}
