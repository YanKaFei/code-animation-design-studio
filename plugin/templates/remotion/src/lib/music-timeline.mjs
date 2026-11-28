import {seconds,secondsToGlobalFrame} from './time-model.mjs';
const copy=x=>JSON.parse(JSON.stringify(x));
const fail=s=>{throw Error('MusicTimeline: '+s);};
const finite=(x,label)=>{if(!Number.isFinite(x))fail(label+' must be finite');return x;};
const clock=(s,fps)=>secondsToGlobalFrame(seconds(finite(s,'seconds')),fps).value;
const unknown=()=>({confidence:null,confidenceUnavailable:true});
export function deepFreeze(x){if(x&&typeof x==='object'){Object.values(x).forEach(deepFreeze);Object.freeze(x);}return x;}
export function createLyrics(text,{language='und',durationSeconds,fps}={}){
 if(typeof text!=='string'||!text.trim())fail('authoritative lyrics text required');
 finite(durationSeconds,'duration');finite(fps,'fps');
 const segmenter=new Intl.Segmenter(language==='und'?undefined:language,{granularity:'word'});
 const graphemes=new Intl.Segmenter(language==='und'?undefined:language,{granularity:'grapheme'});
 const lines=[],words=[],characters=[];let offset=0;
 for(const [i,lineText] of text.split('\n').entries()){
  const lineId='line-'+i;const wordIds=[],characterIds=[];
  for(const g of graphemes.segment(lineText)){
   if(!g.segment.trim())continue;
   const c={id:'char-'+characters.length,lineId,text:g.segment,textOffset:offset+g.index,...unknown(),status:'unresolved',source:'auto',original:null,corrections:[]};characters.push(c);characterIds.push(c.id);
  }
  for(const w of segmenter.segment(lineText)){
   if(!w.isWordLike)continue;
   // CJK tokens are graphemes, not invented semantic words.
   const chunks=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(w.segment)?[...graphemes.segment(w.segment)]:[{segment:w.segment,index:0}];
   for(const c of chunks){const v={id:'word-'+words.length,lineId,text:c.segment,textOffset:offset+w.index+c.index,tokenization:chunks.length>1||/[\p{Script=Han}]/u.test(c.segment)?'grapheme':'word',...unknown(),status:'unresolved',source:'auto',original:null,corrections:[]};words.push(v);wordIds.push(v.id);}
  }
  lines.push({id:lineId,text:lineText,textOffset:offset,wordIds,characterIds,status:'unresolved',source:'auto',original:null,corrections:[],...unknown()});offset+=lineText.length+1;
 }
 return {version:'1.0',authoritativeText:text,language,durationSeconds,durationFrames:clock(durationSeconds,fps),fps,lines,words,characters,alignment:{engine:'none',scope:'supplied-text',realSongValidated:false,timingStatus:'NOT VALIDATED'}};
}
function refreshLyrics(lyrics){
 for(const token of [...lyrics.words,...lyrics.characters]){
  if(token.status==='unresolved'){delete token.startSeconds;delete token.endSeconds;delete token.startFrame;delete token.endFrame;continue;}
  token.startFrame=clock(token.startSeconds,lyrics.fps);token.endFrame=clock(token.endSeconds,lyrics.fps);
 }
 for(const line of lyrics.lines){
  const words=lyrics.words.filter(w=>w.lineId===line.id);
  if(!words.length||words.some(w=>w.status==='unresolved')){line.status='unresolved';delete line.startSeconds;delete line.endSeconds;delete line.startFrame;delete line.endFrame;continue;}
  line.startSeconds=words[0].startSeconds;line.endSeconds=words.at(-1).endSeconds;line.startFrame=clock(line.startSeconds,lyrics.fps);line.endFrame=clock(line.endSeconds,lyrics.fps);line.status=words.every(w=>w.status==='manual')?'manual':words.some(w=>w.status==='interpolated')?'interpolated':'aligned';line.source=words.some(w=>w.source==='corrected')?'corrected':words.every(w=>w.source==='manual')?'manual':'auto';
 }
 return lyrics;
}
// Import only timestamp evidence keyed by existing stable token identity. Text cannot change.
export function alignLyrics(input,evidence,{engine='supplied-timing',realSongValidated=false}={}){
 validateLyrics(input);const lyrics=copy(input);const allowed=new Set(['id','kind','startSeconds','endSeconds','status','confidence','confidenceUnavailable','score','scoreType']);const seen=new Set();
 for(const e of evidence){if(Object.keys(e).some(k=>!allowed.has(k)))fail('alignment cannot rewrite authoritative text');if(!['words','characters'].includes(e.kind))fail('alignment kind');if(seen.has(e.kind+e.id))fail('duplicate evidence');seen.add(e.kind+e.id);const token=lyrics[e.kind].find(t=>t.id===e.id);if(!token)fail('unknown lyric token '+e.id);
  if(!['aligned','interpolated','manual','unresolved'].includes(e.status))fail('alignment status');if(e.status==='unresolved'&&(e.startSeconds!==undefined||e.endSeconds!==undefined))fail('unresolved evidence has timing');
  Object.assign(token,e);delete token.kind;token.source=e.status==='manual'?'manual':'auto';token.confidence=e.confidence??null;token.confidenceUnavailable=e.confidence==null;token.original=copy(e);token.corrections=[];
 }
 lyrics.alignment={engine,scope:'supplied-text',realSongValidated,timingStatus:lyrics.words.some(t=>t.status==='unresolved')?'PARTIAL':'TIMED'};refreshLyrics(lyrics);validateLyrics(lyrics);return deepFreeze(lyrics);
}
export function validateLyrics(x){
 if(x.version!=='1.0'||typeof x.authoritativeText!=='string')fail('lyrics version/text');if(!(x.durationSeconds>0&&x.fps>0)||x.durationFrames!==clock(x.durationSeconds,x.fps))fail('lyrics duration/fps');
 const ids=new Set();const lines=new Map(x.lines.map(l=>[l.id,l]));
 for(const collection of [x.lines,x.words,x.characters]){let end=-Infinity;
  for(const t of collection){if(ids.has(t.id))fail('duplicate lyric identity');ids.add(t.id);if(!['auto','manual','corrected'].includes(t.source)||!Array.isArray(t.corrections))fail('lyric provenance');
   if(typeof t.text!=='string'||!Number.isInteger(t.textOffset)||x.authoritativeText.slice(t.textOffset,t.textOffset+t.text.length)!==t.text)fail('authoritative text mismatch');
   if(collection!==x.lines&&!lines.has(t.lineId))fail('unknown lyric line');
   if(t.status==='unresolved'){if(['startSeconds','endSeconds','startFrame','endFrame'].some(k=>t[k]!==undefined))fail('unresolved lyric has fabricated timing');continue;}
   if(!['aligned','manual','interpolated'].includes(t.status))fail('lyric status');
   if(t.confidence!==null&&(!(t.confidence>=0&&t.confidence<=1)||!Number.isFinite(t.confidence)))fail('lyric confidence');if(t.confidenceUnavailable!==(t.confidence===null))fail('lyric confidence availability');finite(t.startSeconds,'lyric start');finite(t.endSeconds,'lyric end');if(t.startSeconds<0||t.startSeconds>=t.endSeconds||t.endSeconds>x.durationSeconds||t.startSeconds<end)fail('unordered/inverted lyric range');end=t.endSeconds;
   if(t.startFrame!==clock(t.startSeconds,x.fps)||t.endFrame!==clock(t.endSeconds,x.fps))fail('lyric frame conversion');
  }
 }
 for(const line of x.lines){if(line.wordIds.join(',')!==x.words.filter(w=>w.lineId===line.id).map(w=>w.id).join(',')||line.characterIds.join(',')!==x.characters.filter(w=>w.lineId===line.id).map(w=>w.id).join(','))fail('lyric line references');}
 return x;
}
function hierarchy(x){
 const bars=x.downbeats.slice(0,-1).map((b,i)=>({id:'bar-'+i,barIndex:i,timeSeconds:b.timeSeconds,globalFrame:b.globalFrame,endSeconds:x.downbeats[i+1].timeSeconds,endFrame:x.downbeats[i+1].globalFrame,source:b.source}));
 const groups=[];for(const size of [2,4,8])for(let i=0;i+size<=bars.length;i+=size)groups.push({id:`bars-${size}-${i}`,barIds:bars.slice(i,i+size).map(b=>b.id),timeSeconds:bars[i].timeSeconds,globalFrame:bars[i].globalFrame,endSeconds:bars[i+size-1].endSeconds,endFrame:bars[i+size-1].endFrame});
 const micro=[...['beats','downbeats','onsets','accents'].flatMap(k=>x[k].map(e=>({sourceType:({beats:'beat',downbeats:'downbeat',onsets:'onset',accents:'accent'})[k],sourceId:e.id,timeSeconds:e.timeSeconds,globalFrame:e.globalFrame}))),...(x.lyrics?.words??[]).filter(w=>w.status!=='unresolved').map(w=>({sourceType:'lyric',sourceId:w.id,timeSeconds:w.startSeconds,globalFrame:w.startFrame}))].sort((a,b)=>a.timeSeconds-b.timeSeconds||a.sourceId.localeCompare(b.sourceId,'en'));
 return {macro:x.sections.map(s=>({sourceType:'section',sourceId:s.id,timeSeconds:s.startSeconds,globalFrame:s.startFrame,label:s.label})),meso:{status:bars.length?'AVAILABLE':'UNKNOWN',bars,groups,phrasesStatus:'UNKNOWN'},micro};
}
export function normalizeMusic(raw,{fps=30,lyrics}={}){
 if(!(raw.durationSeconds>0&&fps>0))fail('duration/fps');const durationFrames=clock(raw.durationSeconds,fps);
 const point=(e,i,prefix)=>{const n={...copy(e),id:e.id??prefix+'-'+i,index:i,globalFrame:clock(e.timeSeconds,fps),source:e.source??'auto',original:copy(e),corrections:[],confidence:e.confidence??null,confidenceUnavailable:e.confidence==null};return n;};
 const collections={};for(const k of ['beats','downbeats','onsets','energy','accents']){for(const e of raw[k]??[])if(!Number.isFinite(e.timeSeconds)||e.timeSeconds<0||e.timeSeconds>=raw.durationSeconds)fail('raw event outside duration');collections[k]=(raw[k]??[]).filter(e=>clock(e.timeSeconds,fps)<durationFrames).map((e,i)=>point(e,i,k));}
 const sections=(raw.sections?.length?raw.sections:[{startSeconds:0,endSeconds:raw.durationSeconds,label:'unknown',boundaryConfidence:null,labelConfidence:null,method:'whole-source-unknown-fallback'}]).map((s,i)=>({...copy(s),id:s.id??'section-'+i,index:i,timeSeconds:s.startSeconds,globalFrame:clock(s.startSeconds,fps),startFrame:clock(s.startSeconds,fps),endFrame:clock(s.endSeconds,fps),boundaryConfidence:s.boundaryConfidence??null,labelConfidence:s.labelConfidence??null,boundaryConfidenceUnavailable:s.boundaryConfidence==null,labelConfidenceUnavailable:s.labelConfidence==null,source:s.source??'auto',original:copy(s),corrections:[]}));
 const x={version:'1.0',source:copy(raw.source),durationSeconds:raw.durationSeconds,durationFrames,fps,tempo:{...copy(raw.tempo),changes:(raw.tempo.changes??[]).map(t=>({...copy(t),globalFrame:clock(t.timeSeconds,fps)}))},...collections,sections,analysis:copy(raw.analysis),correctionHistory:[]};
 if(lyrics)x.lyrics=copy(lyrics);x.rhythm=hierarchy(x);validateMusic(x);return deepFreeze(x);
}
export function validateMusic(x){
 if(x.version!=='1.0'||!(x.durationSeconds>0&&x.fps>0)||x.durationFrames!==clock(x.durationSeconds,x.fps))fail('version/duration/fps');
 if(!x.source||!/^[a-f0-9]{64}$/.test(x.source.sha256))fail('source hash required');
 let tempoEnd=-1;for(const t of x.tempo.changes){if(!Number.isFinite(t.timeSeconds)||t.timeSeconds<0||t.timeSeconds>=x.durationSeconds||t.timeSeconds<tempoEnd||t.globalFrame!==clock(t.timeSeconds,x.fps)||!(Number.isFinite(t.bpm)&&t.bpm>0))fail('tempo change');tempoEnd=t.timeSeconds;}
 const ids=new Set();
 for(const k of ['beats','downbeats','onsets','energy','accents']){let previous=-1;for(const [i,e] of x[k].entries()){
  if(typeof e.id!=='string'||ids.has(e.id))fail('event identity');ids.add(e.id);finite(e.timeSeconds,'event time');if(e.timeSeconds<0||e.timeSeconds>=x.durationSeconds||e.timeSeconds<previous||e.index!==i)fail('event ordered/bounded/index');previous=e.timeSeconds;
  if(e.globalFrame!==clock(e.timeSeconds,x.fps)||e.globalFrame>=x.durationFrames)fail('event frame conversion/bounds');if(!['auto','manual','corrected'].includes(e.source)||!Array.isArray(e.corrections))fail('event provenance');
  if(e.confidence!==null&&(!(e.confidence>=0&&e.confidence<=1)||!Number.isFinite(e.confidence)))fail('confidence');if(e.confidenceUnavailable!==(e.confidence===null))fail('confidence availability');
  if(['onsets','accents'].includes(k)&&!(Number.isFinite(e.strength)&&e.strength>=0))fail('event strength');if(k==='energy'&&(!Number.isFinite(e.rms)||!Number.isFinite(e.change)||!(e.normalized>=0&&e.normalized<=1)||typeof e.localPeak!=='boolean'))fail('energy values');
 }}
 let end=0;for(const s of x.sections){if(ids.has(s.id))fail('section identity');ids.add(s.id);finite(s.startSeconds,'section start');finite(s.endSeconds,'section end');if(s.startSeconds<end||s.startSeconds<0||s.endSeconds<=s.startSeconds||s.endSeconds>x.durationSeconds)fail('section range');end=s.endSeconds;if(s.startFrame!==clock(s.startSeconds,x.fps)||s.endFrame!==clock(s.endSeconds,x.fps)||s.globalFrame!==s.startFrame||s.timeSeconds!==s.startSeconds)fail('section frames');if(!['intro','verse','chorus','bridge','break','instrumental','solo','outro','unknown'].includes(s.label)&&!/^SECTION_[A-Z0-9]+$/.test(s.label))fail('section label');for(const k of ['label','boundary'])if(s[k+'ConfidenceUnavailable']!==(s[k+'Confidence']===null)||s[k+'Confidence']!==null&&(!(s[k+'Confidence']>=0&&s[k+'Confidence']<=1)))fail('section confidence');}
 for(const d of x.downbeats){const b=x.beats[d.beatIndex];if(!b||b.globalFrame!==d.globalFrame||b.timeSeconds!==d.timeSeconds||!Number.isInteger(d.barIndex)||d.barIndex<0||d.beatInBar!==1)fail('downbeat must reference beat');}
 if(x.lyrics){validateLyrics(x.lyrics);if(x.lyrics.fps!==x.fps||x.lyrics.durationSeconds!==x.durationSeconds)fail('lyrics clock mismatch');}
 if(JSON.stringify(x.rhythm)!==JSON.stringify(hierarchy(x)))fail('stale rhythm hierarchy');return x;
}
const fields={beats:['timeSeconds'],downbeats:['timeSeconds','beatIndex','barIndex','beatInBar'],onsets:['timeSeconds'],accents:['timeSeconds'],sections:['startSeconds','endSeconds','label'],words:['startSeconds','endSeconds','status'],characters:['startSeconds','endSeconds','status']};
export function applyOverrides(input,override){
 if(override.version!=='1.0'||!Array.isArray(override.operations))fail('override version/operations');validateMusic(input);const x=copy(input);
 for(const [i,o] of override.operations.entries()){
  if(!fields[o.collection]||typeof o.reason!=='string'||!o.reason.trim()||!o.set||Object.keys(o.set).some(k=>!fields[o.collection].includes(k)))fail('invalid correction operation');const list=['words','characters'].includes(o.collection)?x.lyrics?.[o.collection]:x[o.collection];const t=list?.find(e=>e.id===o.id);if(!t)fail('unknown correction identity');const before=copy(t);Object.assign(t,copy(o.set));const c={revision:x.correctionHistory.length,collection:o.collection,id:o.id,reason:o.reason,before:copy(Object.fromEntries(Object.keys(o.set).map(k=>[k,before[k]??null]))),after:copy(o.set)};t.source='corrected';t.corrections.push(c);x.correctionHistory.push(c);
  if(['words','characters'].includes(o.collection)&&t.status==='unresolved'&&('startSeconds' in o.set||'endSeconds' in o.set))fail('unresolved timing correction requires explicit status');
  if(o.collection==='sections'){t.timeSeconds=t.startSeconds;t.startFrame=clock(t.startSeconds,x.fps);t.globalFrame=t.startFrame;t.endFrame=clock(t.endSeconds,x.fps);t.boundaryConfidence=null;t.labelConfidence=null;t.boundaryConfidenceUnavailable=true;t.labelConfidenceUnavailable=true;}
  else if(!['words','characters'].includes(o.collection)){t.globalFrame=clock(t.timeSeconds,x.fps);t.confidence=null;t.confidenceUnavailable=true;}
  else {t.confidence=null;t.confidenceUnavailable=true;}
 }
 if(x.lyrics)refreshLyrics(x.lyrics);x.rhythm=hierarchy(x);validateMusic(x);return deepFreeze(x);
}
export function resolveMusicEvent(x,{sourceType,sourceId}){
 validateMusic(x);const key={beat:'beats',downbeat:'downbeats',onset:'onsets',section:'sections',lyric:'words',accent:'accents'}[sourceType];if(!key)fail('unsupported event reference');const e=(sourceType==='lyric'?x.lyrics?.words:x[key])?.find(e=>e.id===sourceId);if(!e||e.status==='unresolved')fail('unknown/unresolved event reference');return deepFreeze({sourceType,sourceId,timeSeconds:sourceType==='lyric'?e.startSeconds:e.timeSeconds,globalFrame:sourceType==='lyric'?e.startFrame:e.globalFrame});
}
export function bindMusicEvent(x,ref,{id,entityId,durationFrames,easing='linear',properties}){
 const r=resolveMusicEvent(x,ref);if(!Number.isInteger(durationFrames)||durationFrames<1||r.globalFrame+durationFrames>=x.durationFrames)fail('binding duration');return deepFreeze({event:{id,entityId,timeSpace:'global',startFrame:r.globalFrame,endFrame:r.globalFrame+durationFrames,easing,action:{type:'transform',properties}},reference:r});
}
