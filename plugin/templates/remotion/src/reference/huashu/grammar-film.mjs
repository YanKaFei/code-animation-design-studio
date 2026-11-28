import {huashuGrammars} from './grammar-keys.mjs';
import {validReferenceImage} from './film.mjs';
import {loadGrammarLibrary} from './upstream-grammars.mjs';
export const HUASHU_CLIP_MODULE='reference-huashu-clip';
export const HUASHU_CLIP_SCENE='HuashuClipReferenceScene';
const cueKinds={
 t1_3b1b:['title','point','equation','line','highlight'],
 t2_keynote_ui:['title','card','step','image','number','highlight'],
 t3_finance_chart:['title','bar','line','candle','number','highlight'],
 y1_kurzgesagt:['title','point','enter','highlight'],
 y2_vox:['title','point','image','clip','highlight'],
 y3_whiteboard:['title','point','draw','image','highlight'],
 y4_storytime:['title','point','react','insert','highlight'],
 y5_kinetic_type:['title','point','number','highlight']
};
const hex=x=>typeof x==='string'&&/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(x);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=x=>typeof x==='string'&&x.trim().length>0;
const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
let metadata;
const clipMetadata=()=>metadata??=loadGrammarLibrary({Path2D:class {rect(){}}});
const cjkFont='ZCOOLQingKeHuangYou-Regular.ttf';
const extraFonts={t1_3b1b:{'CMU-rm':'Archivo.ttf','CMU-it':'Archivo.ttf',NotoSerifSC:cjkFont},
 t3_finance_chart:{RobotoCondensed:'Archivo.ttf'},y3_whiteboard:{NotoSansSC:cjkFont}};

export function referenceClipFonts(clip){
 const {fonts}=clipMetadata().CLIPS[clip.grammar];
 const fallback={...Object.fromEntries(fonts.map(name=>[name,cjkFont])),...extraFonts[clip.grammar]};
 if(clip.fontFiles!==undefined&&(!record(clip.fontFiles)||Object.entries(clip.fontFiles).some(([name,asset])=>
  !Object.hasOwn(fallback,name)||typeof asset!=='string'||!/^reference-inputs\/[A-Za-z0-9_-]+\.(?:ttf|otf)$/i.test(asset))))
  throw Error('Clip fontFiles must map a supported family to a local reference-inputs/*.ttf or *.otf file. Families: '+Object.keys(fallback).join(', '));
 return Object.entries(fallback).map(([family,bundled])=>({family,asset:clip.fontFiles?.[family]??bundled,source:clip.fontFiles?.[family]?'local':'bundled-substitution'}));
}
export function resolveClipAppearance(clip,library=clipMetadata()){
 const {CLIPS,PAL,FINISH}=library,{theme,finish}=clip;
 const checkTheme=name=>{if(!PAL.names().includes(name))throw Error('Unknown clip theme: '+name+' (choose '+PAL.names().join(', ')+')');};
 const legacy=CLIPS[clip.grammar].legacyTheme?.(theme);
 if(!legacy){
  if(typeof theme==='string')checkTheme(theme);
  if(record(theme)&&theme.name!=null)checkTheme(theme.name);
 }
 if(clip.grammar==='t3_finance_chart'&&typeof clip.data?.theme==='string'&&!['light','dark'].includes(clip.data.theme))checkTheme(clip.data.theme);
 const preset=typeof finish==='string'?finish:finish?.preset;
 if(preset!==undefined&&!Object.hasOwn(FINISH.PRESETS,preset))throw Error('Unknown clip finish preset: '+preset);
 if(finish!=null&&finish!==false&&typeof finish!=='string'&&!record(finish))throw Error('Invalid clip finish');
 if(record(finish))for(const [key,value] of Object.entries(finish))if(key!=='preset'&&!inRange(value,0,['contrast','saturate'].includes(key)?4:1))throw Error('Invalid clip finish '+key);
 return {pal:legacy?null:PAL.resolve(theme),finish:FINISH.resolve(finish)};
}
function validateGrammarContent(clip){
 const {grammar,cues,data}=clip, kinds=cueKinds[grammar];
 for(const [index,cue] of cues.entries()){
  const label='Clip cue '+(index+1)+' ('+cue.kind+')';
  if(!kinds.includes(cue.kind))throw Error(label+' is unsupported by '+grammar+'; choose '+kinds.join(', '));
  if(['text','sub'].some(k=>cue[k]!==undefined&&typeof cue[k]!=='string')||cue.data!==undefined&&!record(cue.data))throw Error(label+' requires string text/sub and object data');
  if(['title','point'].includes(cue.kind)&&!text(cue.text))throw Error(label+' requires visible text');
  if(cue.kind==='image'&&!cue.image&&!(grammar==='t2_keynote_ui'&&cue.frames?.length))throw Error(label+' requires a local image');
  if(cue.kind==='clip'&&!cue.image&&!cue.frames?.length)throw Error(label+' requires local image frames');
  if(cue.kind==='number'&&(!Number.isFinite(cue.data?.value)||!Number.isInteger(cue.data?.decimals??0)||!inRange(cue.data?.decimals??0,0,12)||['prefix','suffix','label','key'].some(k=>cue.data[k]!==undefined&&typeof cue.data[k]!=='string')))
    throw Error(label+' requires a numeric data.value and valid decimals and labels');
  if(grammar==='t1_3b1b'&&cue.kind==='equation'&&!(text(cue.text)||Array.isArray(cue.data?.tokens)&&cue.data.tokens.some(t=>text(t?.s))))throw Error(label+' requires equation text or tokens');
  if(grammar==='t1_3b1b'&&cue.kind==='line'){
   const points=cue.data?.points,values=cue.data?.values;
   if(!(Array.isArray(points)&&points.length>=2&&points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||
    points===undefined&&Array.isArray(values)&&values.length>=2&&values.every(Number.isFinite)))throw Error(label+' requires at least two finite plot points');
  }
 }
 if(!cues.some(q=>q.kind!=='highlight')&&!((grammar==='y1_kurzgesagt'&&text(data?.center))||grammar==='y4_storytime'))throw Error('Clip needs a visible primary cue');
 if(grammar==='y5_kinetic_type'){
  if(data?.palette!==undefined&&(!Array.isArray(data.palette)||!data.palette.length||data.palette.some(row=>!Array.isArray(row)||row.length!==2||!row.every(hex))))throw Error('Kinetic typography data.palette requires nonempty [background, ink] hex pairs');
  const pages=cues.filter(q=>['title','point','number'].includes(q.kind)).sort((a,b)=>a.at-b.at);
  if(!pages.length||!pages.some(q=>q.at-(q.kind==='number'?.7:0)<=(Math.round(clip.duration*clip.fps)-1)/clip.fps))throw Error('Kinetic typography needs a visible page within the render frames');
  if(new Set(pages.map(q=>q.at-(q.kind==='number'?.7:0))).size!==pages.length)throw Error('Kinetic typography pages must have distinct reveal times');
  for(const cue of cues.filter(q=>q.kind==='highlight')){
   const page=pages.filter(q=>q.at-(q.kind==='number'?.7:0)<=cue.at).at(-1);
   if(!page||cue.data?.word!==undefined&&(!text(cue.data.word)||page.kind!=='number'&&!page.text.includes(cue.data.word)))throw Error('Kinetic highlight requires a visible page and a word on that page');
  }
 }
 if(grammar==='t3_finance_chart'){
  const type=cues.filter(q=>['bar','line','candle'].includes(q.kind)).sort((a,b)=>a.at-b.at)[0]?.kind??data?.chart??'bar';
  const keys=type==='candle'?['o','h','l','c']:['value'];
  if(!['bar','line','candle'].includes(type)||!Array.isArray(data?.series)||!data.series.length||data.series.some(row=>!record(row)||!keys.every(k=>Number.isFinite(row[k]))))
   throw Error('Finance Chart requires numeric data.series for the selected chart type');
 }
}
export function clipAssets(clip){
 const found=new Set();
 const add=asset=>{if(!validReferenceImage(asset))throw Error('Clip asset is not an approved local image');found.add(asset);};
 for(const cue of clip.cues){
  if(cue.image!==undefined)add(cue.image);
  if(cue.frames!==undefined){
   if(!Array.isArray(cue.frames)||!cue.frames.length||cue.frames.length>90)throw Error('Invalid cue frame list');
   cue.frames.forEach(add);
  }
 }
 if(clip.data?.image!==undefined)add(clip.data.image);
 if(clip.data?.character!==undefined){
  const r=clip.data.character?.frames;
  if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length>20||!(r.rest||r.talk))throw Error('Character grammar needs an authorized local rest or talk image');
  Object.values(r).forEach(add);
 }else if(clip.grammar==='y4_storytime')throw Error('Character grammar needs an authorized local character frame set');
 if(found.size>90)throw Error('Clip image budget exceeded');
 return [...found];
}
function boundedData(data){
 let remaining=16000;
 function check(x,depth=0){
  if(depth>8||--remaining<0)throw Error('Clip parameters exceed the nesting budget');
  if(x===null||typeof x==='boolean')return;
  if(typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e7)return;
  if(typeof x==='string'&&x.length<=6000)return;
  if(Array.isArray(x)&&x.length<=140){x.forEach(v=>check(v,depth+1));return;}
  if(x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length<=100){for(const [k,v] of Object.entries(x)){
   if(!/^[\w -]{1,64}$/.test(k)||['__proto__','constructor','prototype'].includes(k))throw Error('Invalid clip data key');
   check(v,depth+1);
  }return;}
  throw Error('Unbounded or unsupported clip data');
 }
 check(data);
}
export function validateHuashuClipSpec(s){
 const c=s?.clip,frames=s?.timing?.durationFrames;
 if(s?.schema!=='HuashuReferenceClip/v1'||!c||!huashuGrammars.includes(c.grammar)||!Number.isFinite(c.duration)||c.duration<.3||c.duration>12||
  ![c.width,c.height].every(x=>Number.isInteger(x)&&x>=240&&x<=1920&&x%2===0)||c.width*c.height>2073600||
  !Number.isInteger(c.fps)||c.fps<12||c.fps>60||frames!==Math.round(c.fps*c.duration)||!Array.isArray(c.cues)||!c.cues.length||c.cues.length>64)throw Error('Invalid clip dimensions, grammar, or time');
 const box=c.safe??{};if(['left','right','top','bottom'].some(k=>!Number.isFinite(box[k]??0)||(box[k]??0)<0)||((box.left??0)+(box.right??0))>c.width*.60||((box.top??0)+(box.bottom??0))>c.height*.60)throw Error('Invalid clip safe margins');
 for(const q of c.cues)if(!q||typeof q.kind!=='string'||!/^[a-z][\w-]{0,29}$/i.test(q.kind)||!Number.isFinite(q.at)||q.at<0||q.at>=frames/c.fps||
  (q.dur!==undefined&&(!Number.isFinite(q.dur)||q.dur<=0||q.dur>c.duration))||(q.fps!==undefined&&(!Number.isFinite(q.fps)||q.fps<1||q.fps>60)))throw Error('Invalid clip cue');
 if((c.data!==undefined&&!record(c.data))||(c.safe!==undefined&&!record(c.safe))||(c.alpha!==undefined&&typeof c.alpha!=='boolean'))throw Error('Invalid clip data, safe margin or alpha field');
 clipAssets(c);boundedData(c);resolveClipAppearance(c);referenceClipFonts(c);validateGrammarContent(c);return s;
}
export function huashuClipFilm(clip){
 const width=clip.width??960,height=clip.height??540,fps=clip.fps??30,frames=Math.round(clip.duration*fps);
 const id='packaged-huashu-clip',scene=HUASHU_CLIP_SCENE;
 const spec=validateHuashuClipSpec({schema:'HuashuReferenceClip/v1',id,timing:{durationFrames:frames},clip:{...clip,width,height,fps}});
 const shot={id:'reference-clip',component:scene,durationFrames:frames,holdFrames:0,information:'Huashu grammar '+clip.grammar,action:'Draw declared cues on the canonical clock',handoff:'End of reference clip',transition:{type:'cut',frames:0},props:{}};
 const score={events:[],camera:[]};
 return {version:2,title:'Huashu reference / '+clip.grammar,seed:'huashu-reference-clip-v1',fps,width,height,bpm:120,
  palette:{background:'#15141a',ink:'#eeeadf',accent:'#ff804a',muted:'#7f7b83'},shots:[shot],score,motionIR:{version:1,frameSpace:'global',fps,width,height,durationFrames:frames,shots:[{id:shot.id,startFrame:0,durationFrames:frames,scene}],entities:[{id,kind:'project-module',moduleId:HUASHU_CLIP_MODULE,space:'screen',shotIds:[shot.id],spec}],events:[{id:'reference-clip-motion',entityId:id,timeSpace:'global',startFrame:0,endFrame:frames-1,easing:'linear',action:{type:'projectConstruction',moduleId:HUASHU_CLIP_MODULE}}],sharedElements:[],score}};
}
