#!/usr/bin/env node
import {copyRemotionTemplate} from './remotion-template.mjs';
import {planRenderOutput,publishRender} from './render-output.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync,statSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {validateFilm,resolveTimeline,filmDuration} from '../templates/remotion/src/lib/timeline.mjs';
import {migrateLegacy} from '../runtime/framecode/migrate.mjs';
import {adoptLegacyRemotionProject} from './legacy-adopt.mjs';
import {upgradeAlphaProject} from './project-upgrade.mjs';
import {makeSound} from '../runtime/framecode/audio.mjs';
import {ffmpegPath} from '../runtime/render.mjs';
import {scoreProbes} from '../templates/remotion/src/lib/motion-score.mjs';
import {studyReference} from '../runtime/framecode/study.mjs';
import {planStructuredFieldIntent,createStructuredFieldFilm} from '../templates/remotion/src/capabilities/structured-information-field/planner.mjs';
import {planSpatialIntent,materialConfigForSpatialIntent,createSpatialCompositionFilm} from '../templates/remotion/src/capabilities/spatial-stage/authoring.mjs';
import {CapabilityRegistry} from '../templates/remotion/src/capabilities/registry.mjs';
import {createDirectorWorkspace,selectDirectorCandidate,renderDirectorWorkspace,auditDirectorWorkspace} from './director-workflow.mjs';
import {createAuthoringProject,validateAuthoringProject,approveAuthoringProject,assertAuthoringApproval,verifyProjectTemplateBoundary,auditAuthoringProject} from './authoring-workflow.mjs';
import {startCreativeProject,routeCreativeProject} from './creative-authoring-router.mjs';
import {scaffoldRoutedModule,compileRoutedDirector} from './creative-workflow.mjs';
import {inspectDirectorPreview,proposeDirectorRevision,materializeDirectorRevision,renderDirectorRevision,decideDirectorRevision,restoreDirectorPlan} from './visual-qa-workflow.mjs';
import {runIsolatedVisualQA,verifyHashedReviewRecord} from './visual-qa-isolated.mjs';
import {createQaEvidence,verifyQaEvidence} from './qa-evidence-protocol.mjs';
import {buildQaReviewIndex} from './qa-evidence-review.mjs';
import {makeStudioReview,writeStudioDesign,verifyStudioDecisionFiles} from './studio-direction.mjs';
import {referenceEffectsFilm} from './reference-effects-init.mjs';
import {importReferenceDesign} from './reference-design-notes.mjs';
import {writeReferenceScore} from './reference-score.mjs';
import {createPrintInput} from './reference-print-input.mjs';
import {referenceLibrary,exportReference,buildReferenceTransition,buildReferenceClip,buildReferenceCrt,checkReferenceInputs,referenceFontParserReady} from './reference-library.mjs';
const root=path.resolve(import.meta.dirname,'..'),args=process.argv.slice(2),command=args.shift()??'help',options={};
for(let i=0;i<args.length;i++){if(!args[i].startsWith('--'))throw Error('Use --key value');const key=args[i].slice(2);if(Object.hasOwn(options,key))throw Error('Duplicate option '+key);options[key]=args[i+1]&&!args[i+1].startsWith('--')?args[++i]:true;}
const read=p=>JSON.parse(readFileSync(p,'utf8')),save=(p,v)=>writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const sha=b=>createHash('sha256').update(b).digest('hex');
const project=options.project?path.resolve(String(options.project)):null;
const chrome=process.env.FRAMECODE_CHROME??process.env.KINETIC_CHROME??(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':undefined);
function renderGL(film){const gl=options.gl??(film.shots.some(s=>['Space','SpatialStageScene','SpatialStageCompositionScene','MotionDirectorScene','DirectorDiversityScene','LemoCrtReferenceScene'].includes(s.component))?'angle':'swiftshader');if(!['angle','egl','swiftshader','swangle','vulkan','angle-egl'].includes(gl))throw Error('Unsupported --gl renderer');return gl;}
function filmFile(){if(!project)throw Error('--project DIRECTORY required');return path.join(project,'film.json');}
function tree(p){return readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?tree(path.join(p,e.name)):[path.join(p,e.name)]);}
function preflight(film){
  validateFilm(film);const inputWarnings=checkReferenceInputs(film,project);
  for(const asset of [film.audio,film.captions].filter(Boolean))if(!existsSync(path.join(project,'public',asset)))throw Error('Missing public/'+asset);
  const bad=[];
  for(const file of tree(path.join(project,'src')).filter(f=>/\.(tsx?|jsx?|mjs|css)$/.test(f))){const text=readFileSync(file,'utf8');if(/Math\.random\s*\(|Date\.now\s*\(|performance\.now\s*\(|requestAnimationFrame\s*\(|\buseFrame\s*\(/.test(text)||(file.endsWith('.css')&&/\banimation\s*:|\btransition\s*:/.test(text)))bad.push(path.relative(project,file));}
  if(bad.length)throw Error('Non-frame animation detected in '+bad.join(', '));
  const warnings=[...inputWarnings,...film.shots.flatMap(s=>s.holdFrames<film.fps*.7?[s.id+': reading hold is under .7s']:[])];
  if(film.shots.some(s=>[s.information,s.action,s.handoff,...Object.values(s.props)].some(v=>typeof v==='string'&&/请填写|替换为|你的影片主题/.test(v))))warnings.push('Starter placeholders remain; author content before delivery');
  return {durationFrames:filmDuration(film),durationSeconds:filmDuration(film)/film.fps,warnings};
}
async function renderer(film,gl){
  const resolve=createRequire(path.join(project,'package.json'));
  const packages=['@remotion/bundler','@remotion/renderer'];
  let entries,version;
  try{
    entries=packages.map(name=>resolve.resolve(name));
    version=resolve('remotion/package.json').version;
    for(const name of packages)if(resolve(name+'/package.json').version!==version)throw Error('All Remotion packages must use the same exact version');
  }catch(error){
    if(error.code==='MODULE_NOT_FOUND')throw Error('Remotion dependencies are missing. Run npm ci --ignore-scripts in '+project);
    throw error;
  }
  const [bundler,renderer]=await Promise.all(entries.map(file=>import(pathToFileURL(file).href)));
  const serveUrl=await bundler.bundle({entryPoint:path.join(project,'src','index.tsx'),publicDir:path.join(project,'public'),outDir:path.join(project,'work','bundle')});
  const browserExecutable=chrome&&existsSync(chrome)?chrome:undefined;
  const inputProps={film};
  const composition=await renderer.selectComposition({serveUrl,id:'FrameCode',inputProps,browserExecutable,chromiumOptions:{gl}});
  return {renderer,serveUrl,inputProps,composition,browserExecutable,version,gl};
}
async function execute(){
  if(command==='project-upgrade'){
    if(!project||typeof options.from!=='string')throw Error('project-upgrade --from OLD_PROJECT --project NEW_DIR');
    console.log(JSON.stringify(upgradeAlphaProject(path.resolve(options.from),project),null,2));return;
  }
  if(command==='legacy-adopt'){
    if(!project||typeof options.from!=='string')throw Error('legacy-adopt requires --from ORIGINAL_2_1_PROJECT --project NEW_PATH');
    console.log(JSON.stringify(adoptLegacyRemotionProject(path.resolve(options.from),project),null,2));return;
  }

  if(command==='reference-library'){
    console.log(JSON.stringify(referenceLibrary({pack:options.pack,query:options.query,verify:options.verify===true}),null,2));return;
  }
  if(command==='reference-export'){
    console.log(JSON.stringify(exportReference({pack:options.pack,ref:options.ref,out:options.out}),null,2));return;
  }
  if(command==='reference-crt-init'){
    console.log(JSON.stringify(buildReferenceCrt({project,image:options.image,frames:options.frames===undefined?undefined:Number(options.frames),
      width:options.width===undefined?undefined:Number(options.width),height:options.height===undefined?undefined:Number(options.height),
      validateFilm,copyTemplate:copyRemotionTemplate}),null,2));return;
  }
  if(command==='reference-clip-init'){
    console.log(JSON.stringify(buildReferenceClip({project,specFile:options.spec,validateFilm,
      copyTemplate:copyRemotionTemplate}),null,2));return;
  }
  if(command==='reference-transition-init'){
    console.log(JSON.stringify(buildReferenceTransition({project,effect:options.effect,from:options.from,to:options.to,
      frames:options.frames===undefined?undefined:Number(options.frames),width:options.width===undefined?undefined:Number(options.width),height:options.height===undefined?undefined:Number(options.height),
      validateFilm,copyTemplate:copyRemotionTemplate}),null,2));return;
  }
  if(command==='reference-score'){
    if(typeof options.spec!=='string'||typeof options.out!=='string')throw Error('reference-score --spec AUTHORING_JSON --out NEW_WAV');
    console.log(JSON.stringify(writeReferenceScore(read(path.resolve(options.spec)),path.resolve(options.out)),null,2));return;
  }
  if(command==='reference-design-notes'){
    if(typeof options.input!=='string'||typeof options.out!=='string')throw Error('reference-design-notes --input LOCAL_MARKDOWN --out NEW_JSON');
    console.log(JSON.stringify(importReferenceDesign(path.resolve(options.input),path.resolve(options.out)),null,2));return;
  }
  if(command==='reference-print-input'){
    if(typeof options.image!=='string'||typeof options.out!=='string')throw Error('reference-print-input --image LOCAL_PNG_OR_JPEG --out NEW_JSON');
    console.log(JSON.stringify(createPrintInput({file:path.resolve(options.image),out:path.resolve(options.out),ffmpeg:ffmpegPath(root)}),null,2));return;
  }
  if(command==='studio-design'){
    if(typeof options.contract!=='string'||typeof options['plan-file']!=='string'||typeof options.out!=='string')throw Error('studio-design requires --contract JSON --plan-file JSON --out EMPTY_DIR');
    console.log(JSON.stringify(writeStudioDesign({contract:read(options.contract),planFile:options['plan-file'],outDir:path.resolve(options.out)}),null,2));return;
  }
  if(command==='studio-review'){
    if(typeof options.spec!=='string'||typeof options.out!=='string')throw Error('studio-review requires --spec JSON --out EMPTY_DIR');
    const ffmpeg=ffmpegPath(root),beside=path.join(path.dirname(ffmpeg),'ffprobe');
    const review=makeStudioReview({specFile:options.spec,outDir:path.resolve(options.out),ffmpeg,ffprobe:existsSync(beside)?beside:'ffprobe'});
    console.log(JSON.stringify({schema:review.schema,sessionId:review.sessionId,status:review.status,variants:review.variants.length,board:path.resolve(options.out,'index.html')},null,2));return;
  }
  if(command==='studio-review-verify'){
    if(typeof options.record!=='string'||typeof options.board!=='string')throw Error('studio-review-verify requires --record JSON --board STUDIO_REVIEW.json');
    console.log(JSON.stringify(verifyStudioDecisionFiles(options.record,options.board),null,2));return;
  }
  if(command==='help')console.log('project-upgrade --from OLD_PROJECT --project NEW_DIR | reference-library | reference-export | reference-crt-init | reference-clip-init | reference-transition-init | reference-print-input --image LOCAL_IMAGE --out NEW_JSON | reference-design-notes --input LOCAL_MARKDOWN --out NEW_JSON | reference-score --spec SCORE_JSON --out NEW_WAV | init --reference-effects --project NEW_DIR | studio-design --contract JSON --plan-file JSON --out EMPTY_DIR | studio-review --spec JSON --out EMPTY_DIR | studio-review-verify --record JSON --board STUDIO_REVIEW.json');
  if(command==='creative-start'){
    if(!project||!options['brief-file'])throw Error('creative-start requires --brief-file and --project EMPTY_DIR');
    console.log(JSON.stringify(startCreativeProject(readFileSync(path.resolve(String(options['brief-file'])),'utf8'),project),null,2));return;
  }
  if(command==='creative-route'){
    if(!project||!options['plan-file'])throw Error('creative-route requires --project and --plan-file');
    console.log(JSON.stringify(routeCreativeProject(project,read(path.resolve(String(options['plan-file']))),{requested:String(options.mode??'auto')}),null,2));return;
  }
  if(command==='creative-scaffold'){
    if(!project)throw Error('creative-scaffold requires --project ROUTED_DIR');
    console.log(JSON.stringify(scaffoldRoutedModule(project),null,2));return;
  }
  if(command==='creative-compile-director'){
    if(!project||!options['plan-file'])throw Error('creative-compile-director requires --project ROUTED_DIR --plan-file DirectorPlan.json');
    console.log(JSON.stringify(compileRoutedDirector(project,path.resolve(String(options['plan-file']))),null,2));return;
  }
  if(command==='help')console.log('creative-start --brief-file TEXT --project EMPTY_DIR | creative-route --project DIR --plan-file VISUAL_CONSTRUCTION_PLAN.json [--mode auto|fast|custom|hybrid] | creative-scaffold --project ROUTED_DIR | creative-compile-director --project ROUTED_DIR --plan-file DirectorPlan.json');
  if(command==='help')console.log('qa-evidence --spec REVIEW_SPEC.json --out EMPTY_DIR | qa-evidence-verify --record HASHED_REVIEW_EVIDENCE.json | qa-evidence-review --record HASHED_REVIEW_EVIDENCE.json [--intent-contract JSON]');
  if(command==='help'){console.log('authoring-create --brief-file TEXT --project EMPTY_DIR [--mode auto|fast|custom] | authoring-validate --project DIR [--width N --height N] [--execute after approval] | authoring-approve --project DIR --approval-text DIRECTOR_APPROVED_GENERATED_CODE_EXECUTION | authoring-audit --project DIR --video MP4 | capabilities | director-create --brief-file TEXT --project EMPTY_DIR [--seed N] | director-select --project DIR --candidate 1..4 | director-render --project DIR [--candidate 1..4] [--previews-only | --final-only] | director-quality-audit --project DIR [--candidate 1..4] | director-qa-probe --project CANDIDATE_DIR --video MP4 --out EMPTY_DIR | director-qa-probe-verify --record HASHED_REVIEW_LOCATIONS.json | director-qa-inspect --project DIR [--candidate N] [--video MP4] | director-qa-propose --project DIR [--candidate N] | director-qa-materialize --project DIR [--candidate N] | director-qa-render --project DIR [--candidate N] [--cache DIR] | director-qa-decide --project DIR --action accept|keep|modify|ignore [--candidate N] [--modified-plan JSON] [--issue ID] | director-qa-restore --project DIR --history-file JSON [--candidate N] | doctor | study --video FILE --out EMPTY_DIR | material --config CONFIG.json --out film.json | init --project DIR [--spec film.json | --intent TEXT | --spatial-intent TEXT | --demo | --motion-demo] | validate --project DIR | audio --project DIR [--no-voice] | review --project DIR | render --project DIR --out FILE [--scale 0.5] | studio --project DIR | migrate --legacy plan.json --out film.json | legacy-adopt --from ORIGINAL_2_1_PROJECT --project NEW_PATH');return;}
  if(command==='director-qa-probe'){
    if(!project||!options.video||!options.out)throw Error('director-qa-probe requires --project CANDIDATE_DIR --video MP4 --out EMPTY_DIR');
    const ffmpeg=ffmpegPath(root),ffprobe=path.join(path.dirname(ffmpeg),'ffprobe');
    const video=path.resolve(String(options.video)),outDir=path.resolve(String(options.out));
    const filmFile=path.join(project,'film.json'),planFile=path.join(project,'DirectorPlan.json');
    const result=runIsolatedVisualQA({video,filmFile,planFile,outDir,ffmpeg,ffprobe:existsSync(ffprobe)?ffprobe:'ffprobe'});
    const plan=read(planFile),auditFile=path.join(outDir,'existing-render-audit','quality-audit.json'),audit=read(auditFile);
    const evidence=createQaEvidence({projectId:plan.id,video,filmFile,planFile,planKind:'DirectorPlan',
      formalIntentContract:audit.visualIntentContract,
      codeFiles:[path.join(root,'scripts','framecode.mjs'),path.join(root,'scripts','visual-quality-audit.mjs'),path.join(root,'scripts','visual-qa-isolated.mjs'),path.join(root,'scripts','qa-evidence-protocol.mjs')],
      configFiles:[auditFile],outDir:path.join(outDir,'review-evidence'),ffmpeg,ffprobe:existsSync(ffprobe)?ffprobe:'ffprobe',
      findings:result.record.locations.map(location=>({frame:location.startFrame,
        validatorId:`director-state-${location.kind}`,applicability:'APPLICABLE',level:location.level,
        expectedIntent:`${plan.visualIntent}; VisualState ${location.stateId}. Review this declared motion window at normal speed.`,
        observedMetric:{stateId:location.stateId,meanFrameDifference:location.meanFrameDifference,
          peakFrameDifference:location.peakFrameDifference,foregroundStart:location.foregroundStart,
          foregroundEnd:location.foregroundEnd,occupancyMapChange:location.occupancyMapChange},
        affectedRegion:{kind:'full-frame'},clipStartFrame:location.startFrame,clipEndFrameExclusive:location.endFrameExclusive}))});
    console.log(JSON.stringify({status:result.record.status,videoSha256:result.record.source.videoSha256,
      reviewLocations:result.record.locations.length,inkStress:result.aspect.status,
      exactEvidenceRecord:evidence.recordFile,out:outDir},null,2));return;
  }
  if(command==='director-qa-probe-verify'){
    if(!options.record)throw Error('director-qa-probe-verify requires --record JSON');
    console.log(JSON.stringify(verifyHashedReviewRecord(path.resolve(String(options.record))),null,2));return;
  }
  if(command==='qa-evidence'){
    if(!options.spec||!options.out)throw Error('qa-evidence requires --spec JSON --out EMPTY_DIR');
    const spec=read(path.resolve(String(options.spec))),ffmpeg=ffmpegPath(root),ffprobe=path.join(path.dirname(ffmpeg),'ffprobe');
    const result=createQaEvidence({...spec,outDir:path.resolve(String(options.out)),ffmpeg,
      ffprobe:existsSync(ffprobe)?ffprobe:'ffprobe'});
    console.log(JSON.stringify({status:result.bundle.status,record:result.recordFile,
      videoSha256:result.bundle.source.videoSha256,findings:result.bundle.findings.length},null,2));return;
  }
  if(command==='qa-evidence-verify'||command==='qa-evidence-review'){
    if(!options.record)throw Error(`${command} requires --record JSON`);
    const handler=command==='qa-evidence-review'?buildQaReviewIndex:verifyQaEvidence;
    console.log(JSON.stringify(handler(path.resolve(String(options.record)),{ffmpeg:ffmpegPath(root),
      video:options.video?path.resolve(String(options.video)):null,
      plan:options.plan?path.resolve(String(options.plan)):null,
      intentContract:options['intent-contract']?read(path.resolve(String(options['intent-contract']))):null,
      sourceOverrides:options['source-map']?read(path.resolve(String(options['source-map']))):{}}),null,2));return;
  }
  if(command==='authoring-create'){
    if(!project||(!options['brief-file']&&!options.brief))throw Error('authoring-create requires --project and brief');
    const brief=options['brief-file']?readFileSync(path.resolve(String(options['brief-file'])),'utf8'):String(options.brief);
    console.log(JSON.stringify(createAuthoringProject(brief,project,{mode:String(options.mode??'auto'),seed:String(options.seed??'41')}),null,2));return;
  }
  if(command==='authoring-approve'){
    if(!project||!options['approval-text'])throw Error('authoring-approve requires --project and explicit --approval-text');
    console.log(JSON.stringify(approveAuthoringProject(project,String(options['approval-text'])),null,2));return;
  }
  if(command==='authoring-audit'){
    if(!project||!options.video)throw Error('authoring-audit requires --project and --video');
    const report=auditAuthoringProject(project,String(options.video));
    console.log(JSON.stringify({path:path.join(project,'AUTHORING_QA_REPORT.json'),frameCount:report.frameCount,firstVisibleEndpointFrame:report.firstVisibleEndpointFrame,firstConnectionFrame:report.firstConnectionFrame,issues:report.issues},null,2));return;
  }
  if(command==='authoring-validate'){
    if(!project)throw Error('authoring-validate requires --project');
    console.log(JSON.stringify(validateAuthoringProject(project,{width:Number(options.width??1280),height:Number(options.height??720),execute:options.execute===true}),null,2));return;
  }
  if(command==='capabilities'){
    if(Object.keys(options).length)throw Error('capabilities takes no options');
    const entries=Object.values(CapabilityRegistry).map(c=>({id:c.id,version:c.version,status:c.status,validation:c.validation??'NOT_VALIDATED',renderers:c.supportedRenderers,phrases:c.supportedPhrases??[]}));
    console.log(JSON.stringify({plugin:'code-animation-design-studio',integrated:entries.filter(c=>c.status==='INTEGRATED'),other:entries.filter(c=>c.status!=='INTEGRATED')},null,2));return;
  }
  if(command==='director-create'){
    if(!project||(!options['brief-file']&&!options.brief))throw Error('director-create requires --project EMPTY_DIR and --brief-file TEXT or --brief TEXT');
    if(options['brief-file']&&options.brief)throw Error('Choose one brief input');
    const brief=options['brief-file']?readFileSync(path.resolve(String(options['brief-file'])),'utf8'):String(options.brief);
    console.log(JSON.stringify(createDirectorWorkspace(brief,project,{seed:options.seed}),null,2));return;
  }
  if(command==='director-select'){
    if(!project||!options.candidate)throw Error('director-select requires --project DIR --candidate 1..4');
    console.log(JSON.stringify(selectDirectorCandidate(project,options.candidate),null,2));return;
  }
  if(command==='director-render'){
    if(!project||options['previews-only']&&options['final-only'])throw Error('director-render requires --project DIR and at most one of --previews-only / --final-only');
    console.log(JSON.stringify(renderDirectorWorkspace(project,{candidate:options.candidate,previews:!options['final-only'],final:!options['previews-only'],cache:options.cache}),null,2));return;
  }
  if(command==='director-quality-audit'){
    if(!project)throw Error('director-quality-audit requires --project DIR with rendered candidate previews');
    console.log(JSON.stringify(auditDirectorWorkspace(project,{candidate:options.candidate}),null,2));return;
  }
  if(command==='director-qa-inspect'){
    if(!project)throw Error('director-qa-inspect requires --project DIR');
    console.log(JSON.stringify(inspectDirectorPreview(project,{candidate:options.candidate,video:options.video}),null,2));return;
  }
  if(command==='director-qa-propose'){
    if(!project)throw Error('director-qa-propose requires --project DIR');
    console.log(JSON.stringify(proposeDirectorRevision(project,{candidate:options.candidate}),null,2));return;
  }
  if(command==='director-qa-materialize'){
    if(!project)throw Error('director-qa-materialize requires --project DIR');
    console.log(JSON.stringify(materializeDirectorRevision(project,{candidate:options.candidate}),null,2));return;
  }
  if(command==='director-qa-render'){
    if(!project)throw Error('director-qa-render requires --project DIR');
    console.log(JSON.stringify(renderDirectorRevision(project,{candidate:options.candidate,cache:options.cache}),null,2));return;
  }
  if(command==='director-qa-decide'){
    if(!project||!options.action)throw Error('director-qa-decide requires --project DIR --action');
    console.log(JSON.stringify(decideDirectorRevision(project,{candidate:options.candidate,action:options.action,modifiedPlan:options['modified-plan'],ignoreIssueId:options.issue}),null,2));return;
  }
  if(command==='director-qa-restore'){
    if(!project||!options['history-file'])throw Error('director-qa-restore requires --project DIR --history-file JSON');
    console.log(JSON.stringify(restoreDirectorPlan(project,{candidate:options.candidate,historyFile:options['history-file']}),null,2));return;
  }
  if(command==='material'){
    if(typeof options.config!=='string'||typeof options.out!=='string')throw Error('material requires --config CONFIG.json --out film.json');
    const result=spawnSync(process.execPath,[path.join(root,'scripts','material-film.mjs'),path.resolve(options.config),path.resolve(options.out)],{encoding:'utf8'});
    if(result.status!==0||result.error)throw Error(result.stderr||result.error?.message||'material authoring failed');
    console.log(result.stdout.trim());return;
  }
  if(command==='study'){
    if(typeof options.video!=='string'||typeof options.out!=='string')throw Error('study requires --video FILE --out EMPTY_DIR');
    const out=path.resolve(options.out);if(existsSync(out)&&readdirSync(out).length)throw Error('study output must be empty to preserve earlier reference evidence');
    const report=studyReference(ffmpegPath(root),path.resolve(options.video),out);console.log(JSON.stringify({out,samples:report.samples.length,sheets:report.sheets,width:report.width,height:report.height,durationSeconds:report.durationSeconds,fullDecode:report.fullDecode},null,2));return;
  }
  if(command==='doctor'){
    const ffmpeg=ffmpegPath(root),r=spawnSync(ffmpeg,['-version'],{encoding:'utf8'});
    console.log(JSON.stringify({node:process.version,platform:process.platform,architecture:process.arch,chrome:chrome??'Remotion-managed browser',chromeExists:chrome?existsSync(chrome):null,ffmpeg,ffmpegWorks:r.status===0,voiceProvider:process.platform==='darwin'?'macOS say; selected voice availability checked during synthesis':'provide recorded audio or --no-voice',referenceFontParserReady:referenceFontParserReady(),projectRemotionInstalled:project?existsSync(path.join(project,'node_modules','remotion')):null},null,2));return;
  }
  if(command==='init'){
    filmFile();if(existsSync(project)&&readdirSync(project).length)throw Error('init requires an empty or nonexistent directory');
    if([options.spec,options.intent,options['spatial-intent'],options.demo,options['motion-demo'],options['reference-effects']].filter(Boolean).length>1)throw Error('Choose one of --spec, --intent, --spatial-intent, --demo, --motion-demo or --reference-effects');
    const capabilitySpec=options.intent?planStructuredFieldIntent(String(options.intent),{preset:String(options.preset??'balanced'),seed:Number(options.seed??41),durationFrames:Number(options.frames??120)}):null;
    let spatialPlan=null,spatialFilm=null;
    if(options['spatial-intent']){
      spatialPlan=planSpatialIntent(String(options['spatial-intent']),{sourceText:options['source-text'],targetText:options['target-text'],font:options.font,
       direction:options.direction,layout:options.layout,palette:options.palette,seed:options.seed?Number(options.seed):undefined,
       microTokens:options['micro-tokens']?String(options['micro-tokens']).split(',').map(x=>x.trim()).filter(Boolean):undefined});
      const temp=mkdtempSync(path.join(tmpdir(),'spatial-intent-'));
      try{
       const config=path.join(temp,'material-config.json'),out=path.join(temp,'material-film.json');
       save(config,materialConfigForSpatialIntent(spatialPlan));
       const result=spawnSync(process.execPath,[path.join(root,'scripts','material-film.mjs'),config,out],{encoding:'utf8'});
       if(result.status!==0||result.error)throw Error(result.stderr||result.error?.message||'Spatial material geometry authoring failed');
       spatialFilm=createSpatialCompositionFilm(read(out),spatialPlan);
      }finally{rmSync(temp,{recursive:true,force:true});}
    }
    const film=options['reference-effects']?referenceEffectsFilm({width:Number(options.width??960),height:Number(options.height??540),frames:Number(options.frames??150),surface:String(options.surface??'knot')}):spatialFilm??(capabilitySpec?createStructuredFieldFilm(capabilitySpec,{title:String(options.title??'Structured Information Field')}):options.spec?read(path.resolve(String(options.spec))):read(path.join(root,'templates','remotion',options['motion-demo']?'film.motion.json':options.demo?'film.demo.json':'film.blank.json')));
    validateFilm(film);copyRemotionTemplate(path.join(root,'templates','remotion'),project);save(filmFile(),film);
    if(capabilitySpec)save(path.join(project,'capability-spec.json'),capabilitySpec);
    if(spatialPlan)save(path.join(project,'capability-intent.json'),spatialPlan);
    const ownerFiles=['templates/remotion/src/capabilities/registry.mjs','templates/remotion/src/lib/motion-ir.mjs','templates/remotion/src/capabilities/spatial-stage/authoring.mjs','templates/remotion/src/capabilities/spatial-stage/runtime.mjs','templates/remotion/src/capabilities/spatial-stage/renderer.tsx','templates/remotion/src/director/plan.mjs','templates/remotion/src/director/compile.mjs','templates/remotion/src/director/renderer.tsx'];
    const sourceSha256=sha(ownerFiles.map(file=>readFileSync(path.join(root,file))).reduce((chunks,b)=>Buffer.concat([chunks,b]),Buffer.alloc(0)));
    save(path.join(project,'source-snapshot.json'),{plugin:'code-animation-design-studio',displayName:'代码动画设计',version:read(path.join(root,'package.json')).version,sourceSha256,backend:'remotion',remotion:read(path.join(project,'package.json')).dependencies.remotion,seed:film.seed,contentStatus:spatialPlan?'planned-spatial-capability':capabilitySpec?'authored-input':options.demo||options['motion-demo']||options['reference-effects']?'plugin-demonstration':'starter-requires-authored-content',at:new Date().toISOString()});
    console.log(`Created ${project}\nRun npm ci in that project, then author film.json and src/registry.tsx.`);return;
  }
  if(command==='migrate'){
    if(typeof options.legacy!=='string'||typeof options.out!=='string')throw Error('--legacy plan.json and --out film.json required');
    const out=path.resolve(options.out);if(existsSync(out))throw Error('Migration will not overwrite existing files');
    const result=migrateLegacy(read(path.resolve(options.legacy)));mkdirSync(path.dirname(out),{recursive:true});save(out,result.film);save(out+'.migration.json',{warnings:result.warnings});console.log(result.warnings.join('\n'));return;
  }
  const filmBytes=readFileSync(filmFile()),film=JSON.parse(filmBytes);
  if(film.projectModuleContract&&['review','render','studio'].includes(command)){verifyProjectTemplateBoundary(project);assertAuthoringApproval(project);}
  if(command==='validate'){console.log(JSON.stringify(preflight(film),null,2));return;}
  if(command==='audio'){
    validateFilm(film);const report=makeSound(film,project,ffmpegPath(root),{voice:!options['no-voice'],voiceName:String(options.voice??'Tingting')});film.audio='soundtrack.wav';film.captions='captions.json';save(filmFile(),film);console.log(JSON.stringify(report,null,2));return;
  }
  if(command==='studio'){
    preflight(film);const cli=path.join(project,'node_modules','.bin',process.platform==='win32'?'remotion.cmd':'remotion');if(!existsSync(cli))throw Error('Run npm ci in the project');
    const r=spawnSync(cli,['studio','src/index.tsx'],{cwd:project,stdio:'inherit'});if(r.error||r.status!==0)throw Error(r.error?.message??'Studio exited '+r.status);return;
  }
  if(!['review','render'].includes(command))throw Error('Unknown command '+command);
  const checked=preflight(film);
  if(command==='render'&&options.final&&(checked.warnings.some(w=>w.includes('placeholders'))||!reviewState().startsWith('passed')))throw Error('Final delivery requires authored content and current-source playback, audio and score-peak review; render a draft first');
  const planned=command==='render'?planRenderOutput(film,project,options):null;
  const gl=renderGL(film);
  const filmSha256=sha(filmBytes),sourceSha256=sourceHash();
  const assertCurrentInputs=()=>{
    if(sha(readFileSync(filmFile()))!==filmSha256||sourceHash()!==sourceSha256)
      throw Error('Project inputs changed during rendering. Retry with the current project.');
  };
  const built=await renderer(film,gl),{renderer:r,serveUrl,inputProps,composition,browserExecutable}=built;
  const common={serveUrl,inputProps,composition,browserExecutable,chromiumOptions:{gl:built.gl},timeoutInMilliseconds:60000};
  if(command==='review'){
    const folder=path.join(project,'review');mkdirSync(folder,{recursive:true});const timeline=resolveTimeline(film),requested=[];
    for(const s of timeline){const clear=s.from+s.transition.frames,next=timeline[s.index+1]?.from??s.end;requested.push({id:s.id,role:'settled',frame:Math.max(clear,Math.min(next-1,Math.round((clear+next)/2)))});if(s.index)requested.push({id:s.id,role:'transition',frame:s.from+Math.floor(s.transition.frames/2)});}
    requested.push(...scoreProbes(film));
    requested.unshift({id:'opening',role:'first',frame:0});requested.push({id:'ending',role:'last',frame:composition.durationInFrames-1});
    const files=[];for(const [i,item] of requested.entries()){const filename=`${String(i).padStart(2,'0')}-${item.frame}.png`,out=path.join(folder,filename);await r.renderStill({...common,frame:item.frame,imageFormat:'png',output:out});files.push({...item,file:filename,sha256:sha(readFileSync(out))});console.log('review frame',item.frame);}
    // A real repeated seek, separated by other frame renders, proves pixel stability at this probe.
    const probes=[...files.filter(x=>x.role==='settled'&&[0,2,4].includes(timeline.find(s=>s.id===x.id)?.index)),...files.filter(x=>x.role==='motion-peak').filter((_,i)=>[1,3,4].includes(i))],randomSeekProbes=[];
    for(const probe of probes){const repeat=path.join(folder,`repeat-${probe.frame}.png`);await r.renderStill({...common,frame:probe.frame,imageFormat:'png',output:repeat});if(sha(readFileSync(repeat))!==probe.sha256)throw Error('Repeated frame pixels differ at '+probe.frame);randomSeekProbes.push({frame:probe.frame,sha256:probe.sha256,consistent:true});}
    assertCurrentInputs();
    const report={filmSha256,sourceSha256,backend:'remotion',gl:built.gl,version:built.version,frames:files,randomSeekProbes,visualReview:'pending: inspect these frames and playback; technical render is not aesthetic approval'};
    save(path.join(folder,'technical-review.json'),report);console.log(JSON.stringify(report,null,2));return;
  }
  const {out,scale,supersample,crf,outputWidth,outputHeight}=planned;
  if(composition.width!==film.width||composition.height!==film.height||composition.fps!==film.fps||composition.durationInFrames!==checked.durationFrames)
    throw Error('Remotion composition metadata disagrees with the checked Film');
  let last=-1;const onProgress=({progress})=>{const n=Math.floor(progress*10);if(n>last){last=n;console.log('render',n*10+'%');}};
  mkdirSync(path.dirname(out),{recursive:true});
  const stage=mkdtempSync(path.join(path.dirname(out),'.render-'));
  const delivery=path.join(stage,'delivery.mp4'),reportFile=path.join(stage,'report.json');
  try{
    if(supersample===1)await r.renderMedia({...common,codec:'h264',outputLocation:delivery,scale,crf,pixelFormat:'yuv420p',audioCodec:'aac',concurrency:2,onProgress});
    else {
      const master=path.join(stage,'oversampled.mov');
      await r.renderMedia({...common,codec:'prores',proResProfile:'4444',outputLocation:master,scale:scale*supersample,pixelFormat:'yuv444p10le',audioCodec:'pcm-16',imageFormat:'png',concurrency:2,onProgress});
      const ret=spawnSync(ffmpegPath(root),['-v','error','-nostdin','-i',master,'-vf',`scale=${outputWidth}:${outputHeight}:flags=lanczos+accurate_rnd`,'-map','0:v:0','-map','0:a:0?','-c:v','libx264','-crf',String(crf),'-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',delivery],{encoding:'utf8'});
      if(ret.error||ret.status!==0)throw Error('Supersample downscale failed: '+String(ret.error??ret.stderr));
    }
    assertCurrentInputs();
    const report={...checked,backend:'remotion',gl:built.gl,remotion:built.version,width:outputWidth,height:outputHeight,fps:composition.fps,durationFrames:composition.durationInFrames,seed:film.seed,filmSha256,sourceSha256,file:out,bytes:statSync(delivery).size,visualReview:reviewState(),encode:'success',sampling:supersample===2?{factor:2,sourceWidth:outputWidth*2,sourceHeight:outputHeight*2,intermediate:'ProRes 4444 10-bit',downsample:'Lanczos'}:{factor:1}};
    save(reportFile,report);
    publishRender(delivery,reportFile,planned);
    console.log(JSON.stringify(report,null,2));
  }finally{rmSync(stage,{recursive:true,force:true});}
}
function sourceHash(){const files=[...tree(path.join(project,'src')),...tree(path.join(project,'public')),path.join(project,'package.json')];const lock=path.join(project,'package-lock.json');if(existsSync(lock))files.push(lock);return sha(files.sort().map(f=>path.relative(project,f)+'\0'+sha(readFileSync(f))).join('\n'));}
function reviewState(){const p=path.join(project,'review','visual-review.json');if(!existsSync(p))return 'pending';const d=read(p),film=read(filmFile()),peaks=scoreProbes(film).filter(p=>p.role==='motion-peak').map(p=>p.frame);const complete=d.playbackReviewed===true&&(!film.audio||d.audioListened===true)&&Array.isArray(d.viewedFrames)&&peaks.every(f=>d.viewedFrames.includes(f))&&Array.isArray(d.issues)&&d.issues.length===0;return d.filmSha256===sha(readFileSync(filmFile()))&&d.sourceSha256===sourceHash()&&d.status==='passed'&&complete?'passed at current source and film':'stale, limited or pending';}
execute().then(()=>process.exit(0)).catch(e=>{console.error(e.stack??e.message);process.exit(1);});
