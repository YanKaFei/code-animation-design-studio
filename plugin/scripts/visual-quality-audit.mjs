import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {visualIntentContract} from '../templates/remotion/src/director/render-aware.mjs';

const SAMPLE_WIDTH=320;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const sha=file=>createHash('sha256').update(readFileSync(file)).digest('hex');
const round=x=>Math.round(x*1000)/1000;

/** Five temporal positions plus the declared reading window in each VisualState. */
export function stateProbes(plan){
 if(!Array.isArray(plan?.visualStates)||!Number.isInteger(plan.durationFrames))throw Error('DirectorPlan with global-frame VisualStates required');
 return plan.visualStates.map(state=>{
  const start=state.startFrame,end=state.endFrame-1,span=end-start;
  if(!Number.isInteger(start)||!Number.isInteger(state.endFrame)||start<0||end<start||end>=plan.durationFrames)throw Error('Invalid VisualState frame interval');
  const points=[0,.25,.5,.75,1].map((p,i)=>({role:['start','25%','50%','75%','end'][i],frame:clamp(Math.round(start+span*p),start,end)}));
  const rw=state.readableWindow;
  points.push({role:'declared-reading-window',frame:rw?clamp(Math.round((rw.startFrame+rw.endFrame)/2),start,end):points[2].frame,declared:!!rw});
  return {stateId:state.id,startFrame:start,endFrame:end,probes:points};
 });
}

/** Geometry is the CoreText-authored outline data already owned by MotionIR. */
export function measureMaterialInk(film){
 const entity=film?.motionIR?.entities?.find(e=>e.capability==='typography-material-field');
 if(!entity)return {status:'NOT_AVAILABLE',reason:'No TypographyMaterialField outline entity in this film'};
 const spec=entity.spec,g=spec.geometry,items=g?.glyphs;
 if(!Array.isArray(items)||!items.length||!Number.isFinite(g.width))return {status:'NOT_AVAILABLE',reason:'No authored glyph ink geometry'};
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const item of items){
  const [x,y,w,h]=item.inkBox??[];
  if(![item.x,item.y,x,y,w,h].every(Number.isFinite))throw Error('Invalid authored glyph ink bounds');
  minX=Math.min(minX,item.x+x);minY=Math.min(minY,item.y+y);
  maxX=Math.max(maxX,item.x+x+w);maxY=Math.max(maxY,item.y+y+h);
 }
 const scale=spec.macro.scale,[ax,ay]=spec.macro.anchor;
 const box=[film.width*ax+(minX-g.width/2)*scale,film.height*ay+minY*scale,
  film.width*ax+(maxX-g.width/2)*scale,film.height*ay+maxY*scale];
 const area=Math.max(0,(box[2]-box[0])*(box[3]-box[1]));
 const visible=Math.max(0,Math.min(film.width,box[2])-Math.max(0,box[0]))*
  Math.max(0,Math.min(film.height,box[3])-Math.max(0,box[1]));
 return {status:'MEASURED_FROM_OUTLINES',entityId:entity.id,text:spec.text,fontPostScriptName:g.fontPostScriptName,
  glyphCount:items.length,fontSize:g.fontSize,ascent:g.ascent,descent:g.descent,advanceWidth:g.width,
  authoredInkBox:[minX,minY,maxX,maxY].map(round),projectedInkBox:box.map(round),
  projectedWidthShare:round((box[2]-box[0])/film.width),projectedHeightShare:round((box[3]-box[1])/film.height),
  boxVisibleFraction:area?round(visible/area):null,
  qualification:'Uses actual glyph ink boxes; viewport intersection is a box-level crop estimate, not a pixel/OCR readability verdict.'};
}

const rgb=hex=>[1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16));
const percentile=(values,p)=>values[Math.min(values.length-1,Math.floor((values.length-1)*p))];

/** Display-referred RGB diagnostics; no aesthetic aggregate or pass threshold. */
export function measureRgbFrame(buffer,width,height,background){
 if(buffer.length!==width*height*3)throw Error('Unexpected decoded RGB frame size');
 const bg=rgb(background),values=[],cells=new Uint32Array(16*9),cellTotals=new Uint32Array(16*9);
 let active=0,total=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*3,r=buffer[i],g=buffer[i+1],b=buffer[i+2];
  const l=.2126*r+.7152*g+.0722*b;values.push(l);total+=l;
  const cell=Math.min(8,Math.floor(y*9/height))*16+Math.min(15,Math.floor(x*16/width));cellTotals[cell]++;
  // Distance is for comparing occupancy across a film, not a universal foreground detector.
  if(Math.abs(r-bg[0])+Math.abs(g-bg[1])+Math.abs(b-bg[2])>72){active++;cells[cell]++;}
 }
 values.sort((a,b)=>a-b);
 return {lumaMean:round(total/values.length),lumaMedian:round(percentile(values,.5)),lumaP95:round(percentile(values,.95)),
  backgroundRgb:bg,foregroundDifferenceFraction:round(active/values.length),
  occupiedCells:[...cells].filter((v,i)=>v/cellTotals[i]>.08).length,
  occupancyGrid:[...cells].map((v,i)=>round(v/cellTotals[i])),
  qualification:'Luma is Rec.709 display-signal luma; foreground is colour distance from planned background. Both are comparative diagnostics.'};
}

function decodedFrame(ffmpeg,video,frame,fps,width,height){
 const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-i',video,'-vf',`select=eq(n\\,${frame}),scale=${width}:${height}`,
  '-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{encoding:null,maxBuffer:width*height*3+1024*1024});
 if(result.error||result.status!==0||result.stdout.length!==width*height*3)throw Error(`Frame F${frame} decode failed: ${String(result.stderr||result.error?.message||'missing RGB data')}`);
 return result.stdout;
}

function saveContactSheet(ffmpeg,filename,groups,frames,width,height){
 const columns=6,rows=groups.length,buffer=Buffer.alloc(columns*width*rows*height*3);
 for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
  const frame=frames.get(groups[row].probes[col].frame);
  for(let y=0;y<height;y++)frame.copy(buffer,((row*height+y)*columns*width+col*width)*3,y*width*3,(y+1)*width*3);
 }
 const result=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',`${columns*width}x${rows*height}`,
  '-i','pipe:0','-frames:v','1',filename],{input:buffer,encoding:null,maxBuffer:1024*1024});
 if(result.error||result.status!==0)throw Error('Contact sheet encoding failed: '+String(result.stderr||result.error?.message));
}

export function auditRenderedPreview({video,film,plan,ffmpeg,outDir}){
 if(!existsSync(video))throw Error('Rendered preview required: '+video);
 if(!/^#[0-9a-f]{6}$/iu.test(plan.palette?.background??''))throw Error('Planned background colour required');
 const groups=stateProbes(plan),sampleHeight=Math.max(2,Math.round(film.height*SAMPLE_WIDTH/film.width/2)*2);
 const frames=new Map();for(const group of groups)for(const item of group.probes)if(!frames.has(item.frame))frames.set(item.frame,decodedFrame(ffmpeg,video,item.frame,film.fps,SAMPLE_WIDTH,sampleHeight));
 const metrics=new Map([...frames].map(([frame,buffer])=>[frame,measureRgbFrame(buffer,SAMPLE_WIDTH,sampleHeight,plan.palette.background)]));
 const plannedBackground=rgb(plan.palette.background);
 const plannedBackgroundLuma=round(.2126*plannedBackground[0]+.7152*plannedBackground[1]+.0722*plannedBackground[2]);
 mkdirSync(outDir,{recursive:true});const sheet=path.join(outDir,'visual-state-sheet.png');
 saveContactSheet(ffmpeg,sheet,groups,frames,SAMPLE_WIDTH,sampleHeight);
 const report={schema:'RenderAwareQualityAudit/v1',video:path.resolve(video),videoSha256:sha(video),filmTitle:film.title,planId:plan.id,
  sampleSize:[SAMPLE_WIDTH,sampleHeight],sampledFrames:frames.size,plannedBackgroundLuma,
  visualIntentContract:visualIntentContract(plan),
  typography:measureMaterialInk(film),states:groups.map(group=>({stateId:group.stateId,startFrame:group.startFrame,endFrame:group.endFrame,
   probes:group.probes.map(item=>({...item,...metrics.get(item.frame),medianVsPlannedBackground:round(metrics.get(item.frame).lumaMedian-plannedBackgroundLuma)}))})),contactSheet:sheet,
  interpretation:'Compare these actual rendered frames against the selected Visual Intent Contract and normal-speed preview. No artistic pass/fail is inferred.',
  limitations:['Six sparse probes per VisualState can miss a short transient or collision.','Colour distance does not identify text and no OCR is performed.','Ink-box crop estimate is not actual rendered glyph visibility.','The sheet uses uniformly resized frames for diagnosis only.']};
 writeFileSync(path.join(outDir,'quality-audit.json'),JSON.stringify(report,null,2)+'\n');return report;
}
