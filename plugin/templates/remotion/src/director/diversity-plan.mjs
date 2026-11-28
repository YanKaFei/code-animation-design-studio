import {CapabilityRegistry} from '../capabilities/registry.mjs';

const C={field:'structured-information-field',carrier:'visual-carrier-takeover',type:'typography-material-field',space:'spatial-stage'};
const grammar=[
 {id:'type-monument',intent:'one word controls the frame',tags:['impact','typography'],topology:'asymmetric giant type',heroAnchor:[.5,.49],readingAnchor:[.5,.53],capabilities:[C.type,C.field],states:[
  ['unoccupied-threshold','negative-space-first','none',.15,.12,'none'],
  ['material-gathering','micro-to-macro','material',.48,.62,'converge'],
  ['monumental-reading','type-dominant','hero',.72,.24,'hold']],transition:['field-convergence','material-assembly'],spatial:false},
 {id:'field-constellation',intent:'density resolves into a collective name',tags:['impact','field'],topology:'split lanes / upper reading zone',heroAnchor:[.36,.33],readingAnchor:[.37,.35],capabilities:[C.field,C.type],states:[
  ['distributed-voices','field-dominant','none',.32,.82,'diagonal'],
  ['collective-assembly','material-convergence','material',.55,.61,'inward'],
  ['shared-word','type-dominant','hero',.67,.31,'hold'],
  ['released-traces','field-support','hero',.58,.45,'outward']],transition:['lane-to-stroke','density-to-reading','stroke-release'],spatial:false},
 {id:'carrier-punctuation',intent:'a moving symbol changes reading order',tags:['impact','field','change'],topology:'left-to-right gate',heroAnchor:[.67,.52],readingAnchor:[.68,.54],capabilities:[C.field,C.carrier],states:[
  ['moving-code','field-dominant','none',.25,.73,'right'],
  ['punctuation-claim','carrier-dominant','none',.38,.54,'right'],
  ['reading-gate','text-dominant','hero',.58,.29,'right']],transition:['symbol-takeover','carrier-to-reading'],spatial:false},
 {id:'silent-surface',intent:'a restrained surface acquires depth and memory',tags:['space','quiet'],topology:'offset plane / deep void',heroAnchor:[.27,.5],readingAnchor:[.27,.52],capabilities:[C.space],states:[
  ['quiet-void','negative-space-first','none',.08,.08,'still'],
  ['plane-turn','surface-dominant','surface',.32,.16,'slow-truck'],
  ['surface-inscription','surface-reading','surface',.41,.19,'settle']],transition:['void-to-plane','surface-to-reading'],spatial:true},
 {id:'depth-exchange',intent:'layers exchange depth before words settle',tags:['space','quiet','field'],topology:'stacked planes / side channel',heroAnchor:[.71,.39],readingAnchor:[.7,.39],capabilities:[C.space,C.field],states:[
  ['distant-signals','field-support','none',.18,.34,'slow'],
  ['foreground-exchange','surface-dominant','none',.33,.25,'truck'],
  ['attached-memory','surface-reading','surface',.43,.18,'hold'],
  ['quiet-remnant','negative-space-first','surface',.34,.12,'recede']],transition:['field-to-depth','plane-depth-exchange','surface-to-void'],spatial:true},
 {id:'city-reflow',intent:'the city structure moves to make a reading aperture',tags:['change','field'],topology:'diagonal junction / off-centre aperture',heroAnchor:[.57,.69],readingAnchor:[.57,.68],capabilities:[C.field,C.carrier],states:[
  ['urban-grid','field-dominant','none',.29,.69,'diagonal'],
  ['moving-junction','carrier-dominant','none',.37,.58,'lateral'],
  ['opening-aperture','field-reflow','hero',.52,.43,'split'],
  ['new-street-name','text-dominant','hero',.62,.27,'hold']],transition:['junction-carries','carrier-displaces-field','field-to-reading'],spatial:false},
 {id:'four-capability-default',intent:'legacy fixed capability sequence',tags:[],topology:'centre corridor and card',heroAnchor:[.5,.52],readingAnchor:[.5,.54],capabilities:[C.field,C.type,C.carrier,C.space],states:[
  ['source-field','field-dominant','none',.25,.72,'right'],
  ['type-assembly','material-convergence','material',.43,.56,'inward'],
  ['carrier-stage','surface-dominant','surface',.41,.52,'zoom'],
  ['new-field','text-dominant','hero',.46,.54,'hold']],transition:['field-to-type','type-to-carrier','carrier-to-surface'],spatial:true}
];
const overlaps=(a,b)=>a.filter(x=>b.includes(x)).length;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function validateDiversityPlan(p){
 if(p?.schema!=='DirectorDiversityPlan/v1'||p.fps!==30||!Number.isInteger(p.durationFrames)||p.durationFrames<150)throw Error('Invalid DirectorDiversityPlan clock');
 if(!Array.isArray(p.visualStates)||p.visualStates.length<3||p.visualStates.length>5)throw Error('Director state count');
 if(!p.visualPriority||!Array.isArray(p.capabilityUsage)||!p.capabilityUsage.length||p.capabilityUsage.some(id=>!CapabilityRegistry[id]))throw Error('Director capability selection');
 let cursor=0;for(const s of p.visualStates){if(s.startFrame!==cursor||!Number.isInteger(s.endFrame)||s.endFrame<=s.startFrame||!s.mainVisual||!s.firstReadingTarget||!s.compositionTopology||!s.negativeSpace||!s.nextCause)throw Error('Director state specification');cursor=s.endFrame;}
 if(cursor!==p.durationFrames||p.transitionGraph.length!==p.visualStates.length-1)throw Error('Director state coverage');
 for(let i=0;i<p.transitionGraph.length;i++)if(p.transitionGraph[i].from!==p.visualStates[i].id||p.transitionGraph[i].to!==p.visualStates[i+1].id||p.transitionGraph[i].atFrame!==p.visualStates[i+1].startFrame)throw Error('Director transition topology');
 if(p.musicDecision?.used?.some(ref=>!p.transitionGraph.some(t=>t.id===ref.transitionId&&t.atFrame===ref.localFrame)||ref.globalFrame-ref.localFrame!==p.musicDecision.clipOriginFrame))throw Error('Music cue and state transition must share canonical time');
 if(p.qaAuthoring){
  const {materialTiming,spatialContentFrame}=p.qaAuthoring;
  if(materialTiming&&(!p.capabilityUsage.includes(C.type)||![materialTiming.sourceEnd,materialTiming.assemblyEnd,materialTiming.holdEnd].every(Number.isInteger)||
    !(0<materialTiming.sourceEnd&&materialTiming.sourceEnd<materialTiming.assemblyEnd&&materialTiming.assemblyEnd<materialTiming.holdEnd&&materialTiming.holdEnd<p.durationFrames)))throw Error('Invalid QA material timing');
  if(spatialContentFrame!==undefined&&(!p.capabilityUsage.includes(C.space)||!Number.isInteger(spatialContentFrame)||spatialContentFrame<0||spatialContentFrame>=p.durationFrames))throw Error('Invalid QA spatial content frame');
 }
 return p;
}
export function generateDirectorCandidates(brief,{count=4}={}){
 const {id,theme,title,sourceText=title,seed,durationFrames=210,fps=30,palette,font='PingFang SC',musicTimeline=null,clipOriginFrame=0,lyricUncertainty=[]}=brief;
 if(!id||!theme||!title||!Number.isInteger(seed)||fps!==30||durationFrames<150)throw Error('Creative Brief incomplete');
 const inferred={impact:/能量|冲击|热烈|变形|impact|energy/iu.test(theme)?.75:.35,
  typography:/文字|字|名称|语言|typography|word/iu.test(theme)?.8:.42,
  field:/城市|街|群体|信息|网络|city|network/iu.test(theme)?.95:.38,
  space:/空间|记忆|深度|建筑|space|memory/iu.test(theme)?.9:.22,
  quiet:/沉默|克制|安静|留白|silent|quiet/iu.test(theme)?.95:.18,
  change:/变形|生成|变化|流动|transform|change/iu.test(theme)?1:.38};
 const goals={...inferred,...brief.visualGoals};
 const resolvedBrief={...brief,visualGoals:goals,goalProvenance:brief.visualGoals?'brief-specified':'theme-inferred'};
 const ranked=grammar.filter(g=>g.id!=='four-capability-default').map(g=>({g,score:g.tags.reduce((n,t)=>n+goals[t],0)/Math.max(1,g.tags.length)-.13*Math.abs(g.capabilities.length-(brief.preferredCapabilityCount??2))})).sort((a,b)=>b.score-a.score||a.g.id.localeCompare(b.g.id));
 const chosen=ranked.slice(0,count);if(chosen.length!==count)throw Error('Not enough state graph candidates');
 // A comparison set must offer a real camera/no-camera decision, even when one side scores poorly.
 if(chosen.every(x=>x.g.spatial===chosen[0].g.spatial)){
  const alternative=ranked.find(x=>x.g.spatial!==chosen[0].g.spatial);
  if(!alternative)throw Error('No spatial counterproposal available');
  chosen[count-1]=alternative;
 }
 return chosen.map(({g,score},index)=>buildPlan(resolvedBrief,g,{index,score,musicTimeline,clipOriginFrame,lyricUncertainty}));
}
export function fixedSequenceCounterfactual(brief){return buildPlan(brief,grammar.find(g=>g.id==='four-capability-default'),{index:99,score:null,musicTimeline:brief.musicTimeline??null,clipOriginFrame:brief.clipOriginFrame??0,lyricUncertainty:brief.lyricUncertainty??[]});}
function buildPlan(brief,g,{index,score,musicTimeline,clipOriginFrame,lyricUncertainty}){
 const n=brief.durationFrames??210,weights=g.states.length===3?[.26,.38,.36]:[.2,.25,.29,.26],boundaries=[0];
 for(let i=0;i<weights.length-1;i++)boundaries.push(Math.round(n*weights.slice(0,i+1).reduce((a,b)=>a+b,0)));
 boundaries.push(n);
 const timeline=musicTimeline?.fps===30?musicTimeline:null,window=timeline?[...(timeline.accents??[]),...(timeline.beats??[])].filter(e=>e.globalFrame>=clipOriginFrame&&e.globalFrame<clipOriginFrame+n):[];
 const boundEvents=new Map();
 for(let i=1;i<boundaries.length-1;i++){
  const near=window.filter(e=>Math.abs(e.globalFrame-clipOriginFrame-boundaries[i])<=10)
   .sort((a,b)=>Math.abs(a.globalFrame-clipOriginFrame-boundaries[i])-Math.abs(b.globalFrame-clipOriginFrame-boundaries[i])||((b.strength??0)-(a.strength??0)))[0];
  const local=near?.globalFrame-clipOriginFrame;
  if(near&&local>boundaries[i-1]+25&&local<boundaries[i+1]-25){boundaries[i]=local;boundEvents.set(i,near);}
 }
 const priority=brief.visualPriority??{heroShare:[.35,.6],readingFrames:30,minContrast:4.5};
 const states=g.states.map(([id,mainVisual,typeRole,scaleShare,density,motion],i)=>({id,startFrame:boundaries[i],endFrame:boundaries[i+1],
  mainVisual,firstReadingTarget:typeRole==='none'?'visual form':brief.title,compositionTopology:g.topology,
  compositionShare:scaleShare,scaleTier:scaleShare>.6?'monumental':scaleShare>.35?'meso':'small',
  negativeSpace:g.topology.includes('offset')?'opposite surface / 58% void':g.topology.includes('junction')?'upper-right aperture':'counterweight to main visual',
  readableWindow:typeRole==='none'?null:{startFrame:Math.min(boundaries[i+1]-1,boundaries[i]+Math.round((boundaries[i+1]-boundaries[i])*.28)),endFrame:boundaries[i+1]-1},
  materialDensity:density,motionDirection:motion,motionIntensity:/still|hold|settle|recede|none/.test(motion)?.15:/slow/.test(motion)?.38:Math.max(.48,brief.visualGoals?.impact??.5),cameraNecessary:g.spatial,
  textRole:typeRole,capabilities:g.capabilities,nextCause:i===g.states.length-1?'terminal composition':g.transition[i]}));
 const transitions=g.transition.map((type,i)=>({id:`transition-${i+1}`,from:states[i].id,to:states[i+1].id,atFrame:states[i+1].startFrame,
  type,carrier:g.capabilities.includes(C.carrier)?'carrier-01':g.capabilities.includes(C.type)?'material-main':g.capabilities.includes(C.space)?'frame-01':'field-lane',
  causalRule:`${states[i].mainVisual} reorganises into ${states[i+1].mainVisual}`}));
 const used=[];for(let i=0;i<transitions.length;i++){const e=boundEvents.get(i+1);if(e)used.push({eventId:e.id,globalFrame:e.globalFrame,localFrame:e.globalFrame-clipOriginFrame,transitionId:transitions[i].id,reason:'selected structural cue moves this state boundary; no default effect is added'});}
 const usedIds=new Set(used.map(x=>x.eventId));
 const plan={schema:'DirectorDiversityPlan/v1',version:'0.2.0',id:`${brief.id}-${g.id}`,briefId:brief.id,theme:brief.theme,title:brief.title,sourceText:brief.sourceText??brief.title,
  seed:brief.seed,durationFrames:n,fps:30,width:1920,height:1080,palette:brief.palette,font:brief.font??'PingFang SC',visualIntent:g.intent,
  topology:g.topology,visualStates:states,transitionGraph:transitions,capabilityUsage:g.capabilities,compositionPlan:{topology:g.topology,heroAnchor:g.heroAnchor??brief.heroAnchor??[.5,.52],readingAnchor:g.readingAnchor??brief.readingAnchor??[.5,.55],negativeSpaceSide:g.topology.includes('offset')?'right':'opposite hero',spatial:g.spatial},
  visualPriority:{...priority,heroStateIds:states.filter(s=>s.textRole==='hero'||s.textRole==='surface').map(s=>s.id),firstReadingTarget:brief.title,backgroundCeiling:brief.visualGoals?.quiet>.65?.3:.48},
  musicDecision:{clipOriginFrame,used,ignoredEventIds:window.filter(e=>!usedIds.has(e.id)).map(e=>e.id),lowConfidenceLyrics:lyricUncertainty,
   highEnergyStates:states.filter(s=>s.motionIntensity>.65).map(s=>s.id),lowDensityStates:states.filter(s=>s.materialDensity<.35).map(s=>s.id),readingWindows:states.filter(s=>s.readableWindow).map(s=>({stateId:s.id,...s.readableWindow})),policy:'Music events are optional state cues. Unreviewed lyric timing never triggers an exact event.'},
  candidateRank:index+1,structuralScore:score,goalProvenance:brief.goalProvenance??'brief-specified'};return validateDiversityPlan(plan);
}
export function structuralSignature(p){return JSON.stringify({count:p.visualStates.length,order:p.visualStates.map(s=>s.mainVisual),capabilities:p.capabilityUsage,topology:p.topology,transitions:p.transitionGraph.map(t=>t.type),spatial:p.compositionPlan.spatial});}
