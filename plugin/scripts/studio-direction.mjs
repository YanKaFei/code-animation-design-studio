import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {copyFileSync,existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {createQaEvidence,exactTimecode} from './qa-evidence-protocol.mjs';
import {buildQaReviewIndex} from './qa-evidence-review.mjs';
import {reviewPage} from './studio-review-page.mjs';
import {glyphInkAspectStress} from './visual-qa-isolated.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const fileHash=f=>hash(readFileSync(f));
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const write=(f,x)=>writeFileSync(f,JSON.stringify(x,null,2)+'\n',{flag:'wx'});
const text=(s,max=600)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u001f\u007f]/u.test(s);
const name=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9-]{0,63}$/.test(s);
const color=s=>typeof s==='string'&&/^#[\da-f]{6}$/i.test(s);
const normalized=s=>Array.isArray(s)&&s.length===4&&s.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&s[0]<s[2]&&s[1]<s[3];
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const round=n=>Math.round(n*100000)/100000;
const escapeMd=s=>s.replace(/[\\`*_[\]<>|#!]/g,'\\$&');
function requireEmpty(dir){if(existsSync(dir)&&(!lstatSync(dir).isDirectory()||readdirSync(dir).length))throw Error('Output directory must be empty: '+dir);}
function range(v,frames){return Array.isArray(v)&&v.length===2&&v.every(Number.isSafeInteger)&&v[0]>=0&&v[0]<v[1]&&v[1]<=frames;}
export function contrast(c,d){
 if(!color(c)||!color(d))throw Error('Contrast requires hex colours');
 const l=s=>rgb(s).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
 const a=l(c),b=l(d);return round((Math.max(a,b)+.05)/(Math.min(a,b)+.05));
}

/** A project-specific appearance brief attached to an authored plan; this is not a renderer input or an art grade. */
export function validateStudioDesign(contract,plan){
 const fail=why=>{throw Error('Invalid StudioDesign/v1: '+why);};
 if(!contract||contract.schema!=='StudioDesign/v1'||!name(contract.id)||!text(contract.title)||!text(contract.treatment)||!text(contract.referenceLearn)||!text(contract.referenceAvoid)||!text(contract.mediumMove))fail('missing identity or treatment');
 if(!plan||!text(plan.id,180)||contract.planId!==plan.id)fail('construction plan ID mismatch');
 const clock=contract.clock;
 if(!clock||!Number.isSafeInteger(clock.frames)||clock.frames<2||clock.frames>216000||!Number.isSafeInteger(clock.fps)||clock.fps<1||clock.fps>120)fail('invalid global frame clock');
 const authoredFrames=plan.durationFrames??plan.projectModuleSpec?.timing?.durationFrames;
 const authoredFps=plan.fps??plan.projectModuleSpec?.timing?.fps;
 if((authoredFrames!==undefined&&authoredFrames!==clock.frames)||(authoredFps!==undefined&&authoredFps!==clock.fps))fail('authored plan clock mismatch');
 const palette=contract.palette;
 if(!palette||!['paper','hero','support','accent'].every(k=>color(palette[k]))||!text(palette.accentRule))fail('missing per-role colour or accent rule');
 const typography=contract.typography;
 if(!typography||!['none','legible','texture'].includes(typography.role)||!text(typography.rule))fail('missing typography intent');
 if(typography.role==='legible'&&(!text(typography.primaryFamily,100)||!text(typography.fallbackFamily,100)||!range(typography.readingWindow,clock.frames)))fail('legible text requires a family, fallback and global reading window');
 const seen=new Set();
 if(!Array.isArray(contract.events)||!contract.events.length||contract.events.length>12)fail('one to twelve observable motion events required');
 for(const e of contract.events){
  if(!e||!name(e.id)||seen.has(e.id)||!text(e.label)||!text(e.subject)||!text(e.before)||!text(e.change)||!text(e.after)||!text(e.miss)||!text(e.negativeSpace)||!range(e.window,clock.frames)||!Number.isInteger(e.frame)||e.frame<e.window[0]||e.frame>=e.window[1]||!normalized(e.region))fail('invalid or duplicate event '+e?.id);
  seen.add(e.id);
 }
 if(!seen.has(contract.signatureEvent))fail('signature event must point to an observable window');
 return {schema:'StudioDesignCheck/v1',planId:plan.id,declaredRoleContrast:{heroToPaper:contrast(palette.hero,palette.paper),supportToPaper:contrast(palette.support,palette.paper),accentToPaper:contrast(palette.accent,palette.paper)},
  typographyApplicability:typography.role==='legible'?'DIRECTOR_REVIEW_REQUIRED':'NOT_APPLICABLE',interpretation:'Declared colours only. Contrast, a planned reading hold and pixel motion are not proof of glyph legibility or artistic quality.'};
}
// A CSS export from explicit project roles; no themes or copied external tokens.
export function studioDesignCss(contract){
 const asString=value=>'"'+value.replaceAll('\\','\\\\').replaceAll('"','\\"')+'"';
 const roles=['paper','hero','support','accent'].map(k=>`  --studio-${k}: ${contract.palette[k]};`);
 if(contract.typography.role==='legible')roles.push(`  --studio-reading-font: ${asString(contract.typography.primaryFamily)}, ${asString(contract.typography.fallbackFamily)}, sans-serif;`);
 return `/* Project-owned StudioDesign/v1 tokens. No external style or fonts. */\n:root {\n${roles.join('\n')}\n}\n`;
}

export function writeStudioDesign({contract,planFile,outDir}){
 requireEmpty(outDir);const plan=read(planFile),check=validateStudioDesign(contract,plan);mkdirSync(outDir,{recursive:true});
 write(path.join(outDir,'STUDIO_DESIGN.json'),contract);write(path.join(outDir,'STUDIO_DESIGN_CHECK.json'),{...check,planSha256:fileHash(planFile)});
 writeFileSync(path.join(outDir,'STUDIO_DESIGN.css'),studioDesignCss(contract),{flag:'wx'});
 const lit=escapeMd,roles=Object.entries(contract.palette).map(([k,v])=>`- **${k}**: ${lit(v)}`).join('\n');
 const lines=contract.events.map(e=>`### ${lit(e.label)} · F${e.window[0]}–F${e.window[1]-1}\n\n- 主体：${lit(e.subject)}\n- 初态：${lit(e.before)}\n- 变化：${lit(e.change)}\n- 终态：${lit(e.after)}\n- 留白：${lit(e.negativeSpace)}\n- 退回条件：${lit(e.miss)}`).join('\n\n');
 writeFileSync(path.join(outDir,'DESIGN.md'),`# ${lit(contract.title)}\n\n${lit(contract.treatment)}\n\n- 学习：${lit(contract.referenceLearn)}\n- 避免：${lit(contract.referenceAvoid)}\n- 核心动作：${lit(contract.mediumMove)}\n- 审片重点：${contract.signatureEvent}\n\n## 视觉角色\n\n${roles}\n\n排版（${contract.typography.role}）：${lit(contract.typography.rule)}\n\n${lines}\n`,{flag:'wx'});
 return check;
}

/** Compare all decoded frames within an explicit window, in a region and outside it. No inference of causality. */
export function measureWindow(raw,width,height,{region,paper,firstFrame=0}){
 const plane=width*height*3,count=raw.length/plane;
 if(!normalized(region)||!color(paper)||!Number.isInteger(count)||count<2||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)throw Error('Invalid decoded window');
 const bg=rgb(paper),rect=[Math.floor(region[0]*width),Math.floor(region[1]*height),Math.ceil(region[2]*width),Math.ceil(region[3]*height)];
 const px=(rect[2]-rect[0])*(rect[3]-rect[1]),outside=width*height-px,series=[];
 for(let f=0;f<count;f++){
  let motion=0,other=0,occupancy=0,luma=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=f*plane+(y*width+x)*3,inRegion=x>=rect[0]&&x<rect[2]&&y>=rect[1]&&y<rect[3];
   if(inRegion){if((Math.abs(raw[i]-bg[0])+Math.abs(raw[i+1]-bg[1])+Math.abs(raw[i+2]-bg[2]))/3>=24)occupancy++;luma+=.2126*raw[i]+.7152*raw[i+1]+.0722*raw[i+2];}
   if(f){const j=i-plane,d=(Math.abs(raw[i]-raw[j])+Math.abs(raw[i+1]-raw[j+1])+Math.abs(raw[i+2]-raw[j+2]))/(255*3);if(inRegion)motion+=d;else other+=d;}
  }
  series.push({frame:firstFrame+f,regionFrameDifference:f?round(motion/px):null,outsideFrameDifference:f&&outside?round(other/outside):null,regionForeground:round(occupancy/px),regionMeanLuma:round(luma/(255*px))});
 }
 const peak=series.slice(1).reduce((a,b)=>b.regionFrameDifference>a.regionFrameDifference?b:a);
 return {decodedFrames:count,peakFrame:peak.frame,peakRegionDifference:peak.regionFrameDifference,foregroundStart:series[0].regionForeground,foregroundEnd:series.at(-1).regionForeground,paperDistanceThreshold:24/255,series};
}

function run(bin,args,maxBuffer=64*1024*1024){
 const r=spawnSync(bin,args,{encoding:null,maxBuffer});if(r.error||r.status!==0)throw Error(`${bin}: ${String(r.stderr||r.error?.message)}`);return r.stdout;
}
function existingFile(base,p){if(typeof p!=='string'||!p)throw Error('An input file path is missing');const resolved=path.resolve(base,p);if(!lstatSync(resolved).isFile())throw Error('Input must be a regular file: '+resolved);return resolved;}
function mediaDetails(ffprobe,video){
 const probed=JSON.parse(run(ffprobe,['-v','error','-select_streams','v:0','-show_streams','-show_frames','-show_entries','stream=width,height,codec_name,avg_frame_rate,r_frame_rate,nb_frames,time_base:frame=best_effort_timestamp','-of','json',video],32*1024*1024).toString());
 const m=probed.streams?.[0];
 if(!m)throw Error('No video stream: '+video);
 const ratio=s=>{const [a,b]=s.split('/').map(Number);return a/b;};
 const fps=ratio(m.r_frame_rate??''),tick=ratio(m.time_base??''),frames=Number(m.nb_frames),pts=probed.frames?.map(f=>Number(f.best_effort_timestamp));
 if(!Number.isInteger(fps)||ratio(m.avg_frame_rate??'')!==fps||!(tick>0&&tick<.5/fps)||!pts||pts.length!==frames||pts[0]!==0||pts.some((p,i)=>!Number.isSafeInteger(p)||(i>0&&p<=pts[i-1])||Math.abs((p-pts[0])*tick-i/fps)>tick*1.01))throw Error('Review requires a constant integer frame clock starting at zero');
 return {width:m.width,height:m.height,fps,frames,codec:m.codec_name};
}
const findingId=e=>'studio-motion-window-'+e.id;
export function makeStudioReview({specFile,outDir,ffmpeg='ffmpeg',ffprobe='ffprobe'}){
 requireEmpty(outDir);const base=path.dirname(path.resolve(specFile)),spec=read(specFile);
 if(spec.schema!=='StudioReviewSpec/v1'||!Array.isArray(spec.variants)||!spec.variants.length||spec.variants.length>4)throw Error('One to four StudioReviewSpec variants required');
 const contractFile=existingFile(base,spec.design),planFile=existingFile(base,spec.plan),plan=read(planFile),design=read(contractFile);
 const check=validateStudioDesign(design,plan),seen=new Set(),originals=new Set(),reports=[];
 if(!['DirectorPlan','VisualConstructionPlan'].includes(spec.planKind))throw Error('An owned formal plan kind is required');
 const fileList=list=>{if(list===undefined)return [];if(!Array.isArray(list)||list.length>64)throw Error('Invalid provenance file list');return list.map(f=>existingFile(base,f));};
 const codeFiles=fileList(spec.codeFiles),configFiles=[...fileList(spec.configFiles),contractFile];
 const inputs=spec.variants.map(v=>{
  if(!v||!name(v.id)||seen.has(v.id)||!text(v.label,120)||!['primary','variant'].includes(v.role))throw Error('Invalid or duplicate preview variant');seen.add(v.id);
  const video=existingFile(base,v.video),film=existingFile(base,v.film),media=mediaDetails(ffprobe,video),srcHash=fileHash(video),f=read(film);
  if(originals.has(srcHash))throw Error('A byte-identical copy cannot count as a distinct preview');originals.add(srcHash);
  if(![media.width,media.height,f.width,f.height].every(n=>Number.isSafeInteger(n)&&n>0)||media.fps!==design.clock.fps||media.frames!==design.clock.frames||Math.abs(media.width/media.height-f.width/f.height)>.005)throw Error('Preview clock/aspect does not match its film: '+v.id);
  if(v.role==='variant'&&!text(v.layoutIntent))throw Error('Each variant needs a declared layout intent');
  if(v.eventRegions!==undefined&&(!v.eventRegions||typeof v.eventRegions!=='object'||Array.isArray(v.eventRegions)||Object.entries(v.eventRegions).some(([key,value])=>!design.events.some(e=>e.id===key)||!normalized(value))))throw Error('Invalid variant event region override');
  return {...v,video,film,media,srcHash,filmData:f};
 });
 if(inputs.filter(v=>v.role==='primary').length!==1)throw Error('Exactly one primary preview required');
 const viewports=[[1920,1080],[1920,462],[1080,1080],[1080,1920]];
 const primary=inputs.find(v=>v.role==='primary');
 mkdirSync(outDir,{recursive:true});
 for(const v of inputs){
  const dir=path.join(outDir,v.id);mkdirSync(dir);const localVideo=path.join(dir,'preview.mp4');copyFileSync(v.video,localVideo);
  if(fileHash(localVideo)!==v.srcHash)throw Error('Preview changed during copy: '+v.id);
  const events=design.events.map(event=>{
   const e={...event,region:v.eventRegions?.[event.id]??event.region};
   const [start,end]=e.window,width=96,height=Math.max(16,Math.min(160,Math.round(96*v.media.height/v.media.width)));
   if(end-start<2||end-start>360)throw Error('Motion proof windows require 2–360 frames: '+e.id);
   const raw=run(ffmpeg,['-hide_banner','-loglevel','error','-i',localVideo,'-vf',`trim=start_frame=${start}:end_frame=${end},scale=${width}:${height}`, '-an','-sn','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1']);
   const metrics=measureWindow(raw,width,height,{region:e.region,paper:design.palette.paper,firstFrame:start});
   if(metrics.decodedFrames!==end-start)throw Error('Incomplete motion proof window '+e.id);
   return {...e,timecode:exactTimecode(e.frame,v.media.fps),metrics};
  });
  const evidenceDir=path.join(dir,'evidence');
  const findings=events.map(e=>({frame:e.frame,validatorId:findingId(e),applicability:'APPLICABLE',level:'DIRECTOR_REVIEW_REQUIRED',expectedIntent:`${e.before} → ${e.change} → ${e.after}`,observedMetric:{decodedFrames:e.metrics.decodedFrames,peakFrame:e.metrics.peakFrame,peakRegionDifference:e.metrics.peakRegionDifference,foregroundStart:e.metrics.foregroundStart,foregroundEnd:e.metrics.foregroundEnd},affectedRegion:{kind:'rect',normalized:e.region},clipStartFrame:e.window[0],clipEndFrameExclusive:e.window[1]}));
  createQaEvidence({projectId:design.id+'-'+v.id,video:localVideo,filmFile:v.film,planFile,planKind:spec.planKind,formalIntentContract:design,codeFiles:[...codeFiles,import.meta.filename],configFiles,findings,outDir:evidenceDir,ffmpeg,ffprobe});
  const index=buildQaReviewIndex(path.join(evidenceDir,'HASHED_REVIEW_EVIDENCE.json'),{ffmpeg,ffprobe,intentContract:design});
  if(index.validity.mediaEvidenceValidity.status!=='CURRENT')throw Error('New preview could not be reverified: '+v.id);
  const glyphProjection=glyphInkAspectStress(v.filmData,viewports);
  const assets=f=>path.relative(outDir,f).split(path.sep).map(encodeURIComponent).join('/');
  const playableDir=path.join(dir,'windows');mkdirSync(playableDir);
  function playback(e,found){
   // The V4.1 verification clip can begin with a B-frame composition offset. Remux for a frame-zero player.
   const clip=path.join(playableDir,e.id+'.mp4');
   run(ffmpeg,['-v','error','-i',found.clip,'-map','0:v:0','-c','copy','-movflags','+faststart',clip]);
   const m=mediaDetails(ffprobe,clip),decoded=f=>run(ffmpeg,['-v','error','-i',f,'-map','0:v:0','-f','hash','-hash','sha256','pipe:1']).toString();
   if(m.frames!==e.window[1]-e.window[0]||m.fps!==v.media.fps||decoded(found.clip)!==decoded(clip))throw Error('Playback copy does not match V4.1 decoded evidence: '+e.id);
   return {clip:assets(clip),clipSha256:fileHash(clip),still:assets(found.still),stillSha256:fileHash(found.still)};
  }
  const sameAspect=Math.abs((v.media.width/v.media.height)/(primary.media.width/primary.media.height)-1)<.005;
  reports.push({id:v.id,label:v.label,role:v.role,media:v.media,video:assets(localVideo),videoSha256:v.srcHash,filmSha256:fileHash(v.film),layoutIntent:v.layoutIntent??null,
   aspectEvidence:v.role==='primary'?'PRIMARY_RENDER':sameAspect?'SAME_ASPECT_DISTINCT_PREVIEW':'DISTINCT_ASPECT_RENDER_REFLOW_UNVERIFIED',
   evidence:assets(path.join(evidenceDir,'HASHED_REVIEW_EVIDENCE.json')),evidenceSha256:fileHash(path.join(evidenceDir,'HASHED_REVIEW_EVIDENCE.json')),glyphProjection,
   events:events.map(e=>{const found=index.windows.find(w=>w.validator.id===findingId(e));if(!found)throw Error('Verified window missing: '+e.id);return {...e,...playback(e,found)};})});
 }
 const planSha256=fileHash(planFile),designSha256=fileHash(contractFile),sessionId=hash(JSON.stringify({planSha256,designSha256,videos:reports.map(v=>[v.id,v.videoSha256,v.filmSha256,v.role,v.layoutIntent,v.events.map(e=>e.region)]),inputs:[...codeFiles,...configFiles].map(fileHash),reviewers:[import.meta.filename,new URL('./studio-review-page.mjs',import.meta.url)].map(fileHash)}));
 const board={schema:'StudioDirectorReview/v1',sessionId,planId:plan.id,planSha256,designSha256,title:design.title,treatment:design.treatment,check,signatureEvent:design.signatureEvent,variants:reports,
  status:'HUMAN_REVIEW_REQUIRED',limitations:['Pixel change and colour occupancy locate visible variation. They cannot infer cause, text readability, reflow or aesthetics.','Still/clip evidence is verified at export. Re-run QA evidence verification if source, intent or decoder changes.','Review choices do not authorize source execution, select a project plan or approve a final render.']};
 write(path.join(outDir,'STUDIO_REVIEW.json'),board);writeFileSync(path.join(outDir,'index.html'),reviewPage(board),{flag:'wx'});return board;
}

export function validateStudioDecision(record,board){
 if(!record||record.schema!=='StudioDirectorDecision/v1'||board.schema!=='StudioDirectorReview/v1'||record.sessionId!==board.sessionId||record.planSha256!==board.planSha256||record.designSha256!==board.designSha256)throw Error('Decision is stale or belongs to a different review');
 if(!Array.isArray(record.decisions)||!record.decisions.length||record.decisions.length>48)throw Error('At least one director choice required');
 const seen=new Set();for(const d of record.decisions){
  const v=board.variants.find(v=>v.id===d?.variantId),key=`${d?.variantId}/${d?.eventId}`;
  if(!v||!v.events.some(e=>e.id===d.eventId)||d.videoSha256!==v.videoSha256||seen.has(key))throw Error('Decision has invalid or stale event/video binding');seen.add(key);
  if(!['ACCEPT','REVISE','REJECT','KEEP_ORIGINAL'].includes(d.action)||typeof d.note!=='string'||d.note.length>1200||(['REVISE','REJECT'].includes(d.action)&&!d.note.trim()))throw Error('Director action or explanation invalid');
 }
 return {schema:'StudioDirectorDecisionCheck/v1',status:'REVIEW_NOTE_VALID_NOT_APPROVAL',sessionId:record.sessionId,decisionCount:record.decisions.length};
}

export function verifyStudioDecisionFiles(recordFile,boardFile){
 const record=read(recordFile),board=read(boardFile),result=validateStudioDecision(record,board),dir=path.dirname(path.resolve(boardFile));
 const mediaSeen=new Set();
 for(const {variantId:id,eventId} of record.decisions){
  const variant=board.variants.find(v=>v.id===id);
  if(!mediaSeen.has(id)&&(!name(id)||variant.video!==id+'/preview.mp4'||fileHash(existingFile(dir,variant.video))!==variant.videoSha256||variant.evidence!==id+'/evidence/HASHED_REVIEW_EVIDENCE.json'||fileHash(existingFile(dir,variant.evidence))!==variant.evidenceSha256))throw Error('Review media is missing, relocated outside the bundle, or stale: '+id);
  mediaSeen.add(id);
  const e=variant.events.find(x=>x.id===eventId);
  if(!name(eventId)||e.clip!==`${id}/windows/${eventId}.mp4`||!new RegExp(`^${id}/evidence/finding-[0-9]+-F[0-9]+\\.png$`).test(e.still)||fileHash(existingFile(dir,e.clip))!==e.clipSha256||fileHash(existingFile(dir,e.still))!==e.stillSha256)throw Error('Review window media is stale: '+eventId);
 }
 return {...result,bundledMedia:'CURRENT'};
}
