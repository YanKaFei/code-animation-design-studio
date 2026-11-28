import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const fileHash=file=>digest(readFileSync(file));
const binaryHash=bin=>{
 const located=bin.includes(path.sep)?bin:spawnSync('which',[bin],{encoding:'utf8'}).stdout?.trim();
 if(!located||!existsSync(located))throw Error('Decoder binary missing: '+bin);
 return fileHash(located);
};
const round=x=>Math.round(x*100000)/100000;
function run(bin,args,maxBuffer=64*1024*1024){
 const p=spawnSync(bin,args,{encoding:null,maxBuffer});
 if(p.error||p.status!==0)throw Error(`${bin}: ${String(p.stderr||p.error?.message)}`);
 return p.stdout;
}
function probe(video,ffprobe){
 const data=JSON.parse(run(ffprobe,['-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate,nb_frames','-of','json',video]).toString());
 const stream=data.streams?.[0];if(!stream)throw Error('Video stream missing');
 const [n,d]=stream.r_frame_rate.split('/').map(Number);
 return {width:stream.width,height:stream.height,fps:n/d,frameCount:Number(stream.nb_frames)};
}
function stillBytes(video,frame,ffmpeg){
 return run(ffmpeg,['-hide_banner','-loglevel','error','-i',video,'-vf',`select=eq(n\\,${frame})`,
  '-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1']);
}
function clipBytes(video,start,end,ffmpeg){
 return run(ffmpeg,['-hide_banner','-loglevel','error','-i',video,'-vf',
  `trim=start_frame=${start}:end_frame=${end},setpts=PTS-STARTPTS`,'-an','-c:v','libx264','-pix_fmt','yuv420p','-f','mp4',
  '-movflags','frag_keyframe+empty_moov','pipe:1']);
}
export function exactTimecode(frame,fps){
 if(!Number.isInteger(frame)||frame<0||!Number.isInteger(fps)||fps<=0)throw Error('Integer frame and fps required');
 const h=Math.floor(frame/(fps*3600)),m=Math.floor(frame/(fps*60))%60,s=Math.floor(frame/fps)%60,f=frame%fps;
 return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}:${String(f).padStart(2,'0')}`;
}
function manifest(files){
 const entries=files.map(file=>({path:path.resolve(file),sha256:fileHash(file)})).sort((a,b)=>a.path.localeCompare(b.path));
 return {entries,sha256:digest(Buffer.from(entries.map(x=>x.sha256).sort().join('\n')))};
}
function validRegion(region){
 if(!region||!['rect','polygon','full-frame'].includes(region.kind))throw Error('Affected region kind required');
 if(region.kind==='rect'&&(!Array.isArray(region.normalized)||region.normalized.length!==4||!region.normalized.every(v=>Number.isFinite(v)&&v>=0&&v<=1)))throw Error('Normalized rect required');
 if(region.kind==='polygon'&&(!Array.isArray(region.normalized)||region.normalized.length<3||!region.normalized.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))))throw Error('Normalized polygon required');
}

/** Creates a review bundle only from already rendered video and already authored files. */
export function createQaEvidence({projectId,video,filmFile,planFile=null,planKind,formalIntentContract=null,
 codeFiles=[],configFiles=[],findings,outDir,ffmpeg='ffmpeg',ffprobe='ffprobe'}){
 if(existsSync(outDir)&&readdirSync(outDir).length)throw Error('Evidence output must be empty');
 const inputs=[video,filmFile,...(planFile?[planFile]:[]),...codeFiles,...configFiles];
 for(const file of inputs)if(!existsSync(file))throw Error('Missing evidence source '+file);
 if(!projectId||!Array.isArray(findings)||!findings.length)throw Error('Project ID and findings required');
 const film=JSON.parse(readFileSync(filmFile,'utf8')),plan=planFile?JSON.parse(readFileSync(planFile,'utf8')):null;
 const media=probe(video,ffprobe),duration=film.motionIR?.durationFrames??film.durationFrames;
 if(media.fps!==film.fps||media.frameCount!==duration)throw Error('Video clock and MotionIR disagree');
 if(Math.abs(media.width/media.height-film.width/film.height)>.005)throw Error('Video and MotionIR aspect disagree');
 if(planKind==='DirectorPlan'&&(!plan||JSON.stringify(film.directorDiversityPlan)!==JSON.stringify(plan)))throw Error('DirectorPlan provenance mismatch');
 if(planKind==='VisualConstructionPlan'&&(!plan||film.projectModuleContract?.visualConstructionPlanId!==plan.id))throw Error('VisualConstructionPlan provenance mismatch');
 const sourceManifest=manifest(inputs),codeConfigManifest=manifest([...codeFiles,...configFiles]);
 mkdirSync(outDir,{recursive:true});const records=[];
 for(const [index,finding] of findings.entries()){
  if(!['TECHNICAL_DEFECT','INTENT_CONFLICT','DIRECTOR_REVIEW_REQUIRED'].includes(finding.level))throw Error('Invalid QA level');
  if(finding.applicability!=='APPLICABLE')throw Error('Only applicable validators may produce findings');
  if(!finding.validatorId||typeof finding.expectedIntent!=='string'||!finding.expectedIntent||!finding.observedMetric)throw Error('Incomplete validator evidence');
  if(!Number.isInteger(finding.frame)||finding.frame<0||finding.frame>=duration)throw Error('Finding frame outside video');
  validRegion(finding.affectedRegion);
  const start=Math.max(0,finding.clipStartFrame??finding.frame-15),end=Math.min(duration,finding.clipEndFrameExclusive??finding.frame+16);
  if(!Number.isInteger(start)||!Number.isInteger(end)||start>finding.frame||end<=finding.frame)throw Error('Evidence clip must contain finding frame');
  const id=`finding-${String(index+1).padStart(2,'0')}`,still=path.join(outDir,`${id}-F${finding.frame}.png`),clip=path.join(outDir,`${id}-F${start}-${end-1}.mp4`);
  writeFileSync(still,stillBytes(video,finding.frame,ffmpeg));writeFileSync(clip,clipBytes(video,start,end,ffmpeg));
  records.push({id,projectId,sourceVideoSha256:fileHash(video),codeConfigurationDigest:codeConfigManifest.sha256,
   planVersion:plan?{kind:planKind,id:plan.id??null,schema:plan.schema??null,sha256:fileHash(planFile)}:{status:'NOT_APPLICABLE'},
   visualIntentContract:formalIntentContract?{status:'AVAILABLE',schema:formalIntentContract.schema??'VisualIntentContract',
    sha256:digest(Buffer.from(JSON.stringify(formalIntentContract)))}:{status:'NOT_AVAILABLE',intentReference:planKind},
   frameIndex:finding.frame,fps:media.fps,timecode:exactTimecode(finding.frame,media.fps),timeSeconds:round(finding.frame/media.fps),
   affectedRegion:finding.affectedRegion,validatorId:finding.validatorId,applicability:finding.applicability,
   level:finding.level,observedMetric:finding.observedMetric,expectedIntent:finding.expectedIntent,
   evidenceFrame:{path:still,sha256:fileHash(still)},evidenceClip:{path:clip,sha256:fileHash(clip),startFrame:start,endFrameExclusive:end},
   reviewStatus:'PENDING_HUMAN_REVIEW',directorNote:null});
 }
 const bundle={schema:'VisualQaEvidence/v2',projectId,status:'PENDING_HUMAN_REVIEW',decoder:{ffmpegSha256:binaryHash(ffmpeg),qualification:'PNG byte verification requires the same ffmpeg binary; video and source hashes are checked independently.'},source:{video:path.resolve(video),videoSha256:fileHash(video),
  film:path.resolve(filmFile),filmSha256:fileHash(filmFile),plan:planFile?path.resolve(planFile):null,sourceManifest,codeConfigurationDigest:codeConfigManifest.sha256},
  video:{width:media.width,height:media.height,fps:media.fps,frameCount:media.frameCount},findings:records,
  interpretation:'Evidence locates actual rendered observations. Technical validity, intent conformance and director judgment remain separate.'};
 const recordFile=path.join(outDir,'HASHED_REVIEW_EVIDENCE.json');writeFileSync(recordFile,JSON.stringify(bundle,null,2)+'\n');
 return {recordFile,bundle};
}

/** Media facts, intent interpretation and validator results have independent validity. */
export function verifyQaEvidence(recordFile,{ffmpeg='ffmpeg',video=null,plan=null,intentContract=null,sourceOverrides={}}={}){
 const bundle=JSON.parse(readFileSync(recordFile,'utf8'));
 if(!['VisualQaEvidence/v1','VisualQaEvidence/v2'].includes(bundle.schema))throw Error('Unsupported QA evidence schema');
 const mediaReasons=[],intentReasons=[],validatorReasons=[];
 const resolveSource=p=>path.resolve(sourceOverrides[p]??(p===bundle.source.video&&video?video:p));
 const planPath=bundle.findings.find(f=>f.planVersion?.sha256)?.planVersion;
 const entries=bundle.source.sourceManifest.entries;
 const planEntry=entries.find(e=>bundle.source.plan?e.path===bundle.source.plan:e.sha256===planPath?.sha256&&e.path!==bundle.source.video);
 const actualVideo=path.resolve(video??sourceOverrides[bundle.source.video]??bundle.source.video);
 if(!existsSync(actualVideo)||fileHash(actualVideo)!==bundle.source.videoSha256)mediaReasons.push({kind:'MEDIA_BYTES_CHANGED',path:actualVideo});
 if(planEntry){
  const actualPlan=path.resolve(plan??sourceOverrides[planEntry.path]??planEntry.path);
  if(!existsSync(actualPlan)||fileHash(actualPlan)!==planEntry.sha256)intentReasons.push({kind:'INTENT_CHANGED',path:actualPlan});
 }
 for(const entry of entries){
  if(entry.path===bundle.source.video||entry===planEntry)continue;
  const actual=resolveSource(entry.path);
  if(!existsSync(actual)||fileHash(actual)!==entry.sha256)validatorReasons.push({kind:'VALIDATOR_INPUT_CHANGED',path:actual});
 }
 const contract=bundle.findings.find(f=>f.visualIntentContract?.status==='AVAILABLE')?.visualIntentContract;
 if(contract&&intentContract!==null&&digest(Buffer.from(JSON.stringify(intentContract)))!==contract.sha256)
  intentReasons.push({kind:'INTENT_CONTRACT_CHANGED'});
 if(contract&&intentContract===null)intentReasons.push({kind:'INTENT_CONTRACT_NOT_REVERIFIED'});
 let decoderValid=false;
 try{decoderValid=bundle.decoder?.ffmpegSha256===binaryHash(ffmpeg)}catch{}
 const decoderReason=decoderValid?null:{kind:'DECODER_CHANGED_OR_MISSING'};
 for(const finding of bundle.findings){
  for(const artifact of [finding.evidenceFrame,finding.evidenceClip])if(!existsSync(artifact.path)||fileHash(artifact.path)!==artifact.sha256)mediaReasons.push({kind:'EVIDENCE_CHANGED',path:artifact.path});
  if(decoderValid&&!mediaReasons.length&&digest(stillBytes(actualVideo,finding.frameIndex,ffmpeg))!==finding.evidenceFrame.sha256)mediaReasons.push({kind:'FRAME_MISMATCH',frame:finding.frameIndex});
  if(decoderValid&&!mediaReasons.length&&digest(clipBytes(actualVideo,finding.evidenceClip.startFrame,finding.evidenceClip.endFrameExclusive,ffmpeg))!==finding.evidenceClip.sha256)
   mediaReasons.push({kind:'CLIP_MISMATCH',frame:finding.frameIndex});
 }
 const mediaStatus=mediaReasons.length?'STALE':decoderValid?'CURRENT':'UNVERIFIABLE';
 const intentStatus=intentReasons.length?'STALE':'CURRENT';
 if(mediaStatus==='STALE'||intentReasons.length)validatorReasons.push({kind:'UPSTREAM_EVIDENCE_CHANGED'});
 const validatorStatus=validatorReasons.length?'STALE':mediaStatus==='UNVERIFIABLE'?'UNVERIFIABLE':'CURRENT';
 const status=[mediaStatus,intentStatus,validatorStatus].every(x=>x==='CURRENT')?'CURRENT':
  [mediaStatus,intentStatus,validatorStatus].some(x=>x==='STALE')?'STALE':'UNVERIFIABLE';
 return {status,mediaEvidenceValidity:{status:mediaStatus,reasons:[...mediaReasons,...(decoderReason?[decoderReason]:[])]},
  intentInterpretationValidity:{status:intentStatus,reasons:intentReasons},
  validatorResultValidity:{status:validatorStatus,reasons:validatorReasons},
  videoSha256:bundle.source.videoSha256,verifiedVideoPath:actualVideo,
  checkedSources:entries.length,reextractedFrames:mediaStatus==='CURRENT'?bundle.findings.length:0};
}
