import {createHash} from 'node:crypto';
import {copyRemotionTemplate} from './remotion-template.mjs';
import {defaultPreviewScale} from './render-output.mjs';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {generateDirectorCandidates,structuralSignature} from '../templates/remotion/src/director/diversity-plan.mjs';
import {materialConfigForDiversity,compileDiversityFilm} from '../templates/remotion/src/director/diversity-compile.mjs';
import {compileMotionIR} from '../templates/remotion/src/lib/motion-ir.mjs';
import {validateDiversityPlan} from '../templates/remotion/src/director/diversity-plan.mjs';
import {validateFilm} from '../templates/remotion/src/lib/timeline.mjs';
import {ffmpegPath} from '../runtime/render.mjs';
import {auditRenderedPreview} from './visual-quality-audit.mjs';

const pluginRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const save=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const has=(text,re)=>re.test(text);
const digest=text=>createHash('sha256').update(text).digest('hex');

/** Bounded, transparent text-to-brief adapter. It does not pretend to be an LLM. */
export function parseCreativeBrief(text,{seed}={}){
 if(typeof text!=='string'||text.trim().length<20)throw Error('A substantive natural-language brief is required');
 const theme=(text.match(/(?:主题|theme)\s*[:：]\s*([^\n。]+)/iu)?.[1]??text.match(/(?:关于|围绕)\s*([^，。\n]{2,16})/u)?.[1]??'视觉结构').trim();
 const title=theme.replace(/[《》“”"']/gu,'').slice(0,12);
 const seconds=Number(text.match(/(\d{1,2})\s*秒/u)?.[1]??8);
 if(!Number.isInteger(seconds)||seconds<5||seconds>30)throw Error('Director preview supports 5–30 seconds at 30 fps');
 if(has(text,/\b(?:24|25|60)\s*fps\b/iu))throw Error('Director candidate grammar currently supports 30 fps only');
 const low=has(text,/极简|克制|留白|沉默|安静|minimal|restrained|quiet/iu);
 const light=has(text,/浅色|白色背景|亮色背景|light background|pale background/iu);
 const blackWhite=has(text,/黑白|monochrome|black.?white/iu);
 const red=has(text,/红色|red accent/iu);
 const type=has(text,/字形|字体|排版|文字|typography|glyph|letter/iu);
 const field=has(text,/信息场|字符场|轨道|网络|field|network|code/iu);
 const space=has(text,/空间|透视|深度|镜头|surface|spatial|perspective|camera/iu);
 const impact=has(text,/强烈|冲击|大尺度|快速|high contrast|bold|impact/iu);
 const change=has(text,/形成|生成|变化|变形|连续|forming|transform|change/iu);
 const palette=light?{background:'#f2f0e9',ink:'#242b2d',accent:red?'#ae352c':'#8d6254',muted:'#798589',secondary:'#c9d0cf'}:
   blackWhite?{background:'#0b0b0d',ink:'#f1eee8',accent:red?'#d32d32':'#c5c5c5',muted:'#8c9194',secondary:'#3e4347'}:
   {background:'#101820',ink:'#f2efe7',accent:'#d08a55',muted:'#899aa4',secondary:'#344a54'};
 const visualGoals={impact:impact?.9:low?.12:.4,typography:type?.92:low?.22:.42,field:field?.9:low?.12:.38,
  space:space?low?.98:.67:.2,quiet:low?.98:.15,change:change?.85:low?.32:.45};
 const baseSeed=Number.parseInt(digest(text).slice(0,7),16);
 const resolvedSeed=seed===undefined?baseSeed:Number(seed);
 if(!Number.isInteger(resolvedSeed)||resolvedSeed<0)throw Error('Seed must be a nonnegative integer');
 const brief={id:`brief-${digest(text).slice(0,8)}`,theme,title,sourceText:title,seed:resolvedSeed,durationFrames:seconds*30,fps:30,
  width:1920,height:1080,font:/[\u2e80-\u9fff]/u.test(title)?'PingFangSC-Semibold':'Arial-BoldMT',palette,visualGoals,
  visualPriority:{heroShare:impact?[.4,.7]:low?[.23,.43]:[.32,.56],readingFrames:low?55:42,minContrast:4.5},
  preferredCapabilityCount:low?1:2,source:'bounded-natural-language-parser',sourceTextSha256:digest(text)};
 return brief;
}

function materialFilm(plan){
 const temp=mkdtempSync(path.join(tmpdir(),'code-animation-material-'));
 try{
  const config=path.join(temp,'config.json'),out=path.join(temp,'material-film.json');
  save(config,materialConfigForDiversity(plan));
  const result=spawnSync(process.execPath,[path.join(pluginRoot,'scripts','material-film.mjs'),config,out],{encoding:'utf8',maxBuffer:8*1024*1024});
  if(result.error||result.status!==0)throw Error(`Material authoring failed: ${result.stderr||result.stdout||result.error?.message}`);
  return JSON.parse(readFileSync(out,'utf8'));
 }finally{rmSync(temp,{recursive:true,force:true});}
}

/** Recompile an authored DirectorPlan through the same production path as initial creation. */
export function compileDirectorPlan(plan){
 validateDiversityPlan(plan);
 const material=plan.capabilityUsage.includes('typography-material-field')?materialFilm(plan):null;
 const film=compileDiversityFilm(plan,{materialFilm:material});
 validateFilm(film);compileMotionIR(film.motionIR,film);
 return film;
}

export function createDirectorWorkspace(text,project,{seed}={}){
 const out=path.resolve(project);
 if(existsSync(out)&&readdirSync(out).length)throw Error('Director project must be empty or nonexistent');
 const brief=parseCreativeBrief(text,{seed}),plans=generateDirectorCandidates(brief),signatures=plans.map(structuralSignature);
 if(new Set(signatures).size!==plans.length)throw Error('DIRECTOR_DIVERSITY_FAIL: duplicate state graph');
 mkdirSync(out,{recursive:true});writeFileSync(path.join(out,'CREATIVE_BRIEF.txt'),text.trim()+'\n');save(path.join(out,'CREATIVE_BRIEF.json'),brief);
 const candidates=[];
 for(const [index,plan] of plans.entries()){
  const candidate=`candidate-${String(index+1).padStart(2,'0')}`,dir=path.join(out,candidate);
  const film=compileDirectorPlan(plan);
  copyRemotionTemplate(path.join(pluginRoot,'templates','remotion'),dir);
  save(path.join(dir,'film.json'),film);save(path.join(dir,'DirectorPlan.json'),plan);save(path.join(dir,'MotionIR.json'),film.motionIR);
  candidates.push({id:candidate,project:dir,planId:plan.id,structuralSignature:signatures[index],capabilities:plan.capabilityUsage,
   topology:plan.topology,states:plan.visualStates.map(s=>s.id),score:plan.structuralScore});
 }
 const manifest={schema:'CodeAnimationDirectorWorkspace/v1',briefSha256:digest(text),pluginRoot,pluginVersion:JSON.parse(readFileSync(path.join(pluginRoot,'package.json'),'utf8')).version,
  candidateCount:candidates.length,candidates,selectedCandidate:candidates[0].id,selectionReason:'Highest brief-fit structural proposal; preview and human review remain required for visual quality.'};
 save(path.join(out,'DIRECTOR_CANDIDATES.json'),manifest);
 return manifest;
}

export function selectDirectorCandidate(project,candidate){
 const file=path.join(path.resolve(project),'DIRECTOR_CANDIDATES.json'),manifest=JSON.parse(readFileSync(file,'utf8'));
 const id=/^\d+$/u.test(String(candidate))?`candidate-${String(candidate).padStart(2,'0')}`:String(candidate);
 if(!manifest.candidates.some(x=>x.id===id))throw Error('Unknown Director candidate '+candidate);
 manifest.selectedCandidate=id;manifest.selectionReason='Explicit user/director selection after reviewing moving previews';save(file,manifest);
 return {selectedCandidate:id,project:path.join(path.resolve(project),id)};
}

function run(bin,args,cwd){const p=spawnSync(bin,args,{cwd,encoding:'utf8',maxBuffer:16*1024*1024});if(p.error||p.status!==0)throw Error(`${bin} ${args.join(' ')} failed: ${p.stderr||p.stdout||p.error?.message}`);return p.stdout;}

/** Review existing moving previews without regenerating scenes or selecting an aesthetic winner. */
export function auditDirectorWorkspace(project,{candidate=null}={}){
 const out=path.resolve(project),manifest=JSON.parse(readFileSync(path.join(out,'DIRECTOR_CANDIDATES.json'),'utf8'));
 const targets=candidate?manifest.candidates.filter(c=>c.id===candidate||c.id===`candidate-${String(candidate).padStart(2,'0')}`):manifest.candidates;
 if(!targets.length)throw Error('Unknown Director candidate '+candidate);
 const reports=[];for(const c of targets){
  const video=path.join(out,`${c.id}-preview.mp4`);
  const film=JSON.parse(readFileSync(path.join(c.project,'film.json'),'utf8'));
  const plan=JSON.parse(readFileSync(path.join(c.project,'DirectorPlan.json'),'utf8'));
  const report=auditRenderedPreview({video,film,plan,ffmpeg:ffmpegPath(pluginRoot),outDir:path.join(c.project,'review','render-quality')});
  reports.push({candidateId:c.id,report:path.join(c.project,'review','render-quality','quality-audit.json'),contactSheet:report.contactSheet,
   typography:report.typography.status,sampledFrames:report.sampledFrames});
 }
 const summary={schema:'DirectorPreviewQualityMatrix/v1',reports,qualification:'Actual frame diagnostics; no automatic artistic winner or pass.'};
 save(path.join(out,'DIRECTOR_PREVIEW_QUALITY.json'),summary);return summary;
}

export function renderDirectorWorkspace(project,{previews=true,final=true,candidate=null,cache=null}={}){
 const out=path.resolve(project),file=path.join(out,'DIRECTOR_CANDIDATES.json'),manifest=JSON.parse(readFileSync(file,'utf8'));
 if(candidate)selectDirectorCandidate(out,candidate);
 const selected=JSON.parse(readFileSync(file,'utf8')).selectedCandidate;
 const first=path.join(out,manifest.candidates[0].id),deps=path.join(first,'node_modules');
 if(!existsSync(deps))run('npm',['ci','--ignore-scripts',...(cache?['--cache',cache]:[])],first);
 for(const c of manifest.candidates.slice(1)){
  const link=path.join(out,c.id,'node_modules');if(!existsSync(link))symlinkSync(deps,link,'dir');
 }
 const videos=[];
 if(previews)for(const c of (candidate?manifest.candidates.filter(c=>c.id===selected):manifest.candidates)){
  const video=path.join(out,`${c.id}-preview.mp4`);
  if(!existsSync(video)){
   const film=JSON.parse(readFileSync(path.join(c.project,'film.json'),'utf8'));
   run(process.execPath,[path.join(pluginRoot,'scripts','framecode.mjs'),'render','--project',c.project,'--out',video,'--scale',String(defaultPreviewScale(film)),'--crf','25'],out);
  }
  videos.push(video);
 }
 const quality=previews?auditDirectorWorkspace(out,{candidate:candidate?selected:null}):null;
 let finalVideo=null;
 if(final){const selectedProject=path.join(out,selected);finalVideo=path.join(out,`${selected}-final.mp4`);
  if(!existsSync(finalVideo))run(process.execPath,[path.join(pluginRoot,'scripts','framecode.mjs'),'render','--project',selectedProject,'--out',finalVideo],out);
 }
 const report={selectedCandidate:selected,previews:videos,qualityAudits:quality?.reports??[],finalVideo,selectionReason:JSON.parse(readFileSync(file,'utf8')).selectionReason,
  visualReview:'PENDING_HUMAN_REVIEW; preview diagnostics and artistic judgment are not automated by this command.'};
 save(path.join(out,'DIRECTOR_RENDER_REPORT.json'),report);return report;
}
