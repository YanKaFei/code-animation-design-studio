import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {auditRenderedPreview} from './visual-quality-audit.mjs';

const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const round=n=>Math.round(n*10000)/10000;
const save=(file,data)=>writeFileSync(file,JSON.stringify(data,null,2)+'\n');
function command(bin,args,options={}){
 const r=spawnSync(bin,args,{encoding:null,maxBuffer:120*1024*1024,...options});
 if(r.error||r.status!==0)throw Error(`${bin} failed: ${String(r.stderr||r.error?.message)}`);
 return r.stdout;
}
function rectArea([x0,y0,x1,y1]){return Math.max(0,x1-x0)*Math.max(0,y1-y0);}
function intersection(a,b){return [Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];}

/** Stress the authored CoreText/OpenType ink, never advance boxes or CSS text boxes. */
export function glyphInkAspectStress(film,viewports=[[1920,1080],[1920,462],[1080,1080],[1080,1920]]){
 const entity=film?.motionIR?.entities?.find(e=>e.capability==='typography-material-field');
 const spec=entity?.spec,glyphs=spec?.geometry?.glyphs;
 if(!glyphs?.length)return {status:'NOT_APPLICABLE',reason:'No outlined typography material in MotionIR'};
 const {width:advanceWidth,fontPostScriptName}=spec.geometry,scale=spec.macro.scale,anchor=spec.macro.anchor;
 if(!Number.isFinite(advanceWidth)||!Number.isFinite(scale)||scale<=0||!Array.isArray(anchor)||anchor.length!==2||!anchor.every(Number.isFinite))throw Error('Invalid glyph geometry');
 return {status:'PROJECTED_INK_STRESS',entityId:entity.id,fontPostScriptName,glyphCount:glyphs.length,
  sourceFrame:[film.width,film.height],qualification:'Real font-outline ink boxes projected into alternate viewports with unchanged material scale and normalized anchor. This is a layout pressure test, not a rerender or proof of cross-aspect support.',
  viewports:viewports.map(([width,height])=>{
   const boxes=glyphs.map((glyph,index)=>{
    if(!glyph.path||!Array.isArray(glyph.inkBox)||glyph.inkBox.length!==4)throw Error('True glyph outline and inkBox required');
    const [ix,iy,iw,ih]=glyph.inkBox;
    if(![glyph.x,glyph.y,ix,iy,iw,ih].every(Number.isFinite)||iw<0||ih<0)throw Error('Invalid glyph inkBox');
    const x=width*anchor[0]+(glyph.x+ix-advanceWidth/2)*scale;
    const y=height*anchor[1]+(glyph.y+iy)*scale;
    return {id:glyph.id??`glyph-${index}`,rect:[x,y,x+iw*scale,y+ih*scale]};
   });
   let totalArea=0,visibleArea=0;const crop=[];const collision=[];
   for(const b of boxes){const area=rectArea(b.rect),visible=rectArea(intersection(b.rect,[0,0,width,height]));totalArea+=area;visibleArea+=visible;
    if(area&&visible/area<.95)crop.push({glyphId:b.id,visibleFraction:round(visible/area)});
   }
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
    const overlap=rectArea(intersection(boxes[i].rect,boxes[j].rect));
    const smaller=Math.min(rectArea(boxes[i].rect),rectArea(boxes[j].rect));
    if(smaller&&overlap/smaller>.08)collision.push({a:boxes[i].id,b:boxes[j].id,overlapOfSmaller:round(overlap/smaller)});
   }
   const left=Math.min(...boxes.map(b=>b.rect[0])),top=Math.min(...boxes.map(b=>b.rect[1]));
   const right=Math.max(...boxes.map(b=>b.rect[2])),bottom=Math.max(...boxes.map(b=>b.rect[3]));
   return {width,height,aspect:round(width/height),inkVisibleFraction:totalArea?round(visibleArea/totalArea):null,
    inkUnionBox:[left,top,right,bottom].map(round),widthShare:round((right-left)/width),heightShare:round((bottom-top)/height),
    minViewportMarginFraction:round(Math.min(left/width,top/height,(width-right)/width,(height-bottom)/height)),
    croppedGlyphs:crop,inkBoxOverlapCandidates:collision,
    note:'Overlap is a conservative ink-box candidate; exact path intersection and artistic cropping require review.'};
  })};
}

/** Pixel-frame difference is a review locator, never an aesthetic score. */
export function motionWindows(series,plan,{windowFrames=15,stride=6}={}){
 if(!Array.isArray(series)||series.length!==plan.durationFrames)throw Error('Decoded frame count must match DirectorPlan');
 const windows=[];
 for(const state of plan.visualStates){
  const first=state.startFrame,last=state.endFrame;
  for(let start=first;start<last;start+=stride){
   const end=Math.min(last,start+windowFrames),part=series.slice(start,end);
   if(part.length<Math.min(5,last-first))continue;
   const diffs=part.slice(1).map(x=>x.frameDifference);
   const gridChange=part.at(-1).grid.reduce((sum,v,i)=>sum+Math.abs(v-part[0].grid[i]),0)/part[0].grid.length;
   windows.push({stateId:state.id,startFrame:start,endFrameExclusive:end,
    meanFrameDifference:round(diffs.reduce((a,b)=>a+b,0)/Math.max(1,diffs.length)),
    peakFrameDifference:round(Math.max(0,...diffs)),foregroundStart:part[0].foregroundFraction,
    foregroundEnd:part.at(-1).foregroundFraction,occupancyMapChange:round(gridChange)});
  }
 }
 return windows;
}

function decodeSeries(ffmpeg,video,background,frames){
 const width=160,height=90,size=width*height*3;
 const raw=command(ffmpeg,['-hide_banner','-loglevel','error','-i',video,'-vf',`scale=${width}:${height}`,'-f','rawvideo','-pix_fmt','rgb24','pipe:1']);
 if(raw.length!==frames*size)throw Error(`Video frame count ${raw.length/size} differs from DirectorPlan ${frames}`);
 const bg=[1,3,5].map(i=>parseInt(background.slice(i,i+2),16));
 const out=[];let previous=null;
 for(let frame=0;frame<frames;frame++){
  const b=raw.subarray(frame*size,(frame+1)*size),grid=new Uint32Array(16*9),totals=new Uint32Array(16*9);
  let foreground=0,motion=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const i=(y*width+x)*3,cell=Math.floor(y/10)*16+Math.floor(x/10);
   totals[cell]++;
   if(Math.abs(b[i]-bg[0])+Math.abs(b[i+1]-bg[1])+Math.abs(b[i+2]-bg[2])>72){foreground++;grid[cell]++;}
   if(previous)motion+=(Math.abs(b[i]-previous[i])+Math.abs(b[i+1]-previous[i+1])+Math.abs(b[i+2]-previous[i+2]))/3;
  }
  out.push({frame,foregroundFraction:round(foreground/(width*height)),frameDifference:round(motion/(width*height)),
   grid:[...grid].map((v,i)=>round(v/totals[i]))});previous=b;
 }
 return out;
}

export function reviewLocations(windows,plan){
 const selected=[];
 for(const state of plan.visualStates){
  const set=windows.filter(w=>w.stateId===state.id);
  if(!set.length)continue;
  const high=[...set].sort((a,b)=>b.meanFrameDifference-a.meanFrameDifference)[0];
  const low=[...set].sort((a,b)=>a.meanFrameDifference-b.meanFrameDifference)[0];
  if(high.startFrame===low.startFrame)selected.push({kind:'uniform-motion-window',stateId:state.id,...high});
  else for(const [kind,w] of [['highest-motion',high],['lowest-motion',low]])selected.push({kind,stateId:state.id,...w});
 }
 for(const transition of plan.transitionGraph??[]){
  const frame=transition.atFrame,w=windows.find(x=>x.startFrame<=frame&&x.endFrameExclusive>frame);
  if(w)selected.push({kind:'state-transition',transitionId:transition.id,frame,...w});
 }
 return selected.map((x,i)=>({id:`review-${String(i+1).padStart(2,'0')}`,...x,
  timeSeconds:round(x.startFrame/plan.fps),durationSeconds:round((x.endFrameExclusive-x.startFrame)/plan.fps),
  level:'DIRECTOR_REVIEW_REQUIRED',reason:x.kind==='uniform-motion-window'?'This VisualState has no measurable motion variation; inspect whether the stillness is intentional.':
   x.kind==='lowest-motion'?'Check whether this quiet window has an intended compositional purpose.':
   x.kind==='highest-motion'?'Inspect movement and visual hierarchy at normal playback speed.':'Inspect continuity across the declared VisualState transition.'}));
}

export function runIsolatedVisualQA({video,filmFile,planFile,outDir,ffmpeg,ffprobe}){
 for(const f of [video,filmFile,planFile])if(!existsSync(f))throw Error('Missing input '+f);
 if(existsSync(outDir)&&readdirSync(outDir).length)throw Error('QA output directory must be empty; preserve earlier evidence');
 const film=JSON.parse(readFileSync(filmFile,'utf8')),plan=JSON.parse(readFileSync(planFile,'utf8'));
 if(plan.durationFrames!==film.motionIR?.durationFrames||plan.fps!==film.fps)throw Error('DirectorPlan/MotionIR clock mismatch');
 if(JSON.stringify(film.directorDiversityPlan)!==JSON.stringify(plan)||JSON.stringify(film.motionIR.directorDiversityPlan)!==JSON.stringify(plan))throw Error('Film/MotionIR DirectorPlan provenance mismatch');
 const probe=JSON.parse(command(ffprobe,['-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-of','json',video]).toString());
 const stream=probe.streams?.[0];if(!stream)throw Error('No video stream');
 const [num,den]=stream.r_frame_rate.split('/').map(Number);
 if(Math.abs(num/den-plan.fps)>.001)throw Error('Video fps differs from DirectorPlan');
 if(Math.abs(stream.width/stream.height-film.width/film.height)>.005)throw Error('Video aspect differs from MotionIR');
 mkdirSync(outDir,{recursive:true});
 const existing=auditRenderedPreview({video,film,plan,ffmpeg,outDir:path.join(outDir,'existing-render-audit')});
 const series=decodeSeries(ffmpeg,video,plan.palette.background,plan.durationFrames);
 const windows=motionWindows(series,plan),locations=reviewLocations(windows,plan),aspect=glyphInkAspectStress(film);
 if(aspect.status==='PROJECTED_INK_STRESS'){
  const entity=film.motionIR.entities.find(e=>e.id===aspect.entityId),spec=entity.spec;
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  for(const viewport of aspect.viewports){
   const {width,height}=viewport,baseX=width*spec.macro.anchor[0]-spec.geometry.width*spec.macro.scale/2,baseY=height*spec.macro.anchor[1];
   // The visible movie uses microglyph material. This SVG shows the real-font target outline only.
   const paths=spec.geometry.glyphs.map(g=>`<path d="${escape(g.path)}" transform="translate(${g.x},${g.y})"/>`).join('');
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${escape(plan.palette.background)}"/><g fill="${escape(plan.palette.ink)}" transform="translate(${baseX},${baseY}) scale(${spec.macro.scale})">${paths}</g></svg>`;
   const filename=path.join(outDir,`ink-outline-${width}x${height}.svg`);writeFileSync(filename,svg);
   viewport.outlineDiagnostic=filename;viewport.outlineDiagnosticSha256=sha(filename);
  }
 }
 const videoHash=sha(video),planHash=sha(planFile),irHash=createHash('sha256').update(JSON.stringify(film.motionIR)).digest('hex');
 const evidenceDir=path.join(outDir,'review-windows');mkdirSync(evidenceDir,{recursive:true});
 for(const item of locations){
  const still=path.join(evidenceDir,`${item.id}-F${item.startFrame}.png`),clip=path.join(evidenceDir,`${item.id}-F${item.startFrame}-${item.endFrameExclusive-1}.mp4`);
  command(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',video,'-vf',`select=eq(n\\,${item.startFrame}),scale=640:-2`,'-frames:v','1',still]);
  command(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',video,'-vf',`trim=start_frame=${item.startFrame}:end_frame=${item.endFrameExclusive},setpts=PTS-STARTPTS,scale=640:-2`,'-an','-c:v','libx264','-pix_fmt','yuv420p',clip]);
  item.evidence={still,stillSha256:sha(still),clip,clipSha256:sha(clip)};
  item.directorReview={classification:null,note:null,reviewedAt:null};
 }
 const record={schema:'HashedDirectorReviewLocations/v1',status:'PENDING_HUMAN_REVIEW',source:{video:path.resolve(video),videoSha256:videoHash,
  film:path.resolve(filmFile),filmSha256:sha(filmFile),directorPlan:path.resolve(planFile),directorPlanSha256:planHash,motionIRSha256:irHash},
  fps:plan.fps,videoSize:[stream.width,stream.height],frameCount:series.length,levels:['TECHNICAL_DEFECT','INTENT_CONFLICT','DIRECTOR_REVIEW_REQUIRED'],
  locations,qualification:'Measured review locations only. A human director must classify intended quiet, cropping, readability and composition quality.'};
 const frameReport={schema:'StateMotionWindowDiagnostics/v1',sourceVideoSha256:videoHash,states:plan.visualStates.map(s=>({id:s.id,
  startFrame:s.startFrame,endFrameExclusive:s.endFrame,declaredIntent:{mainVisual:s.mainVisual,firstReadingTarget:s.firstReadingTarget,
   readableWindow:s.readableWindow,motionIntensity:s.motionIntensity,negativeSpace:s.negativeSpace},
  windows:windows.filter(w=>w.stateId===s.id)})),limitations:['Frame difference conflates object motion, camera motion and reveal.','15-frame windows are diagnostic, not an aesthetic grade.']};
 save(path.join(outDir,'GLYPH_INK_ASPECT_STRESS.json'),aspect);
 save(path.join(outDir,'STATE_MOTION_WINDOWS.json'),frameReport);
 save(path.join(outDir,'HASHED_REVIEW_LOCATIONS.json'),record);
 return {record,aspect,frameReport,existingAudit:existing.contactSheet};
}

/** Refuse to reuse a review location after its video, plan, or extracted evidence changes. */
export function verifyHashedReviewRecord(recordFile){
 const record=JSON.parse(readFileSync(recordFile,'utf8'));
 if(record.schema!=='HashedDirectorReviewLocations/v1')throw Error('Unsupported review record schema');
 const checks=[['video',record.source.video,record.source.videoSha256],
  ['film',record.source.film,record.source.filmSha256],['DirectorPlan',record.source.directorPlan,record.source.directorPlanSha256],
  ...record.locations.flatMap(x=>[['still',x.evidence.still,x.evidence.stillSha256],['clip',x.evidence.clip,x.evidence.clipSha256]])];
 for(const [label,file,expected] of checks)if(!existsSync(file)||sha(file)!==expected)throw Error(`Stale ${label} hash: ${file}`);
 return {status:'HASHES_MATCH',videoSha256:record.source.videoSha256,checkedFiles:checks.length};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2),opt={};for(let i=0;i<args.length;i+=2)opt[args[i]]=args[i+1];
 if(opt['--verify-record']){console.log(JSON.stringify(verifyHashedReviewRecord(opt['--verify-record']),null,2));process.exit(0);}
 if(!opt['--video']||!opt['--film']||!opt['--plan']||!opt['--out'])throw Error('Usage: node scripts/visual-qa-isolated.mjs --video MP4 --film film.json --plan DirectorPlan.json --out DIR');
 const report=runIsolatedVisualQA({video:opt['--video'],filmFile:opt['--film'],planFile:opt['--plan'],outDir:opt['--out'],
  ffmpeg:opt['--ffmpeg']??'ffmpeg',ffprobe:opt['--ffprobe']??'ffprobe'});
 console.log(JSON.stringify({videoSha256:report.record.source.videoSha256,reviewLocations:report.record.locations.length,
  aspectStatus:report.aspect.status,out:opt['--out']},null,2));
}
