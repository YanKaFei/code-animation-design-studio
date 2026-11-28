import {CapabilityRegistry} from '../capabilities/registry.mjs';

const ids=['structured-information-field','visual-carrier-takeover','typography-material-field','spatial-stage'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const nearest=(events,target,origin,duration)=>events.filter(e=>Number.isInteger(e.globalFrame)&&e.globalFrame>=origin&&e.globalFrame<origin+duration)
 .sort((a,b)=>Math.abs((a.globalFrame-origin)-target)-Math.abs((b.globalFrame-origin)-target)||((b.strength??0)-(a.strength??0)))[0];

/** Director decisions are explicit and auditable. Audio event positions refine a motif's broad phrase proportions. */
export function planMotionDirector(input){
 const {brief,sourceText,targetText,seed=1701,durationFrames=450,fps=30,musicTimeline=null,clipOriginFrame=0,
  font,sourceTokens,lyricUncertainty=[]}=input;
 if(typeof brief!=='string'||!brief.trim()||typeof sourceText!=='string'||!sourceText.trim()||typeof targetText!=='string'||!targetText.trim())throw Error('Director brief and two text states required');
 if(!Number.isInteger(seed)||!Number.isInteger(durationFrames)||durationFrames<180||!Number.isInteger(fps)||fps!==30)throw Error('Director requires integer seed and 30fps duration >=180');
 const motif=/青年|群体|发生|广中/u.test(brief)?'corridor':/城市|街|地形|路/u.test(brief)?'junction':'corridor';
 const music=musicTimeline&&musicTimeline.fps===fps?musicTimeline:null;
 if(musicTimeline&&!music)throw Error('MusicTimeline fps mismatch');
 const choose=(type,target)=>music?nearest(music[type]??[],target,clipOriginFrame,durationFrames):null;
 const b1=choose('beats',durationFrames*.21),b2=choose('accents',durationFrames*.42),b3=choose('accents',durationFrames*.72);
 const raw=[0,b1?b1.globalFrame-clipOriginFrame:Math.round(durationFrames*.23),b2?b2.globalFrame-clipOriginFrame:Math.min(Math.round(durationFrames*.5),durationFrames-120),b3?b3.globalFrame-clipOriginFrame:Math.round(durationFrames*.74),durationFrames];
 const [s0,s1,s2,s3,s4]=raw;
 if(s1<25||s2-s1<40||s3-s2<40||s4-s3<40)throw Error('Music anchors collapse the director state durations');
 const corridor=motif==='corridor',direction=corridor?1:-1;
 const palette=corridor?{background:'#0b1829',ink:'#f3f0dd',field:'#7898a1',accent:'#cce35e',secondary:'#315372'}:
  {background:'#251632',ink:'#f2e7e7',field:'#a78faa',accent:'#ff9279',secondary:'#59405f'};
 const composition=corridor?{
  sourceAnchor:[.37,.51],readingAnchor:[.77,.54],readingRegion:[.58,.16,.37,.64],planeCenter:[-.95,.1],planeSize:[2.35,4.25],planeAspect:'portrait',laneOrientation:'mixed',laneCount:12,entryDirection:'right',negativeSpaceSide:'right'}:
  {sourceAnchor:[.68,.46],readingAnchor:[.22,.58],readingRegion:[.06,.22,.41,.59],planeCenter:[1.05,-.12],planeSize:[4.15,2.5],planeAspect:'landscape',laneOrientation:'diagonal',laneCount:9,entryDirection:'left',negativeSpaceSide:'left'};
 const state=(id,startFrame,endFrame,firstLook,dominant,topology,typeRole,density,depth,movement,camera,reading,negativeSpace,capabilities,nextCause)=>({
  id,startFrame,endFrame,firstLook,dominantElement:dominant,compositionTopology:topology,typographyRole:typeRole,
  materialDensity:density,spatialDepth:depth,dominantMovement:movement,cameraPerspective:camera,readingHierarchy:reading,
  intentionalNegativeSpace:negativeSpace,capabilities,nextCause});
 const visualStates=corridor?[
  state('source-field',s0,s1,'left-to-right migrating microglyph lanes','information field','multi-lane / wide corridor','micro material',.84,'flat','rightward drift','locked frontal','field then hinted name','right 36% corridor',['structured-information-field','typography-material-field'],'lane clearance accumulates outline material'),
  state('readable-name',s1,s2,'overscale name built from the same glyphs','macro typography','left-weighted type / narrow support lanes','readable material',.49,'flat','compression toward left','locked frontal','name then restrained side phrase','right reading strip',['typography-material-field','structured-information-field'],'a selected live glyph region becomes the moving carrier'),
  state('diagonal-threshold',s2,s3,'former glyph material gaining an oblique plane','shared carrier and spatial plane','slanted narrow plane / rear layer','surface material',.61,'2.5D','rightward carrier and camera truck','coupled perspective truck','inherited material then plane depth','right read zone protected',['typography-material-field','visual-carrier-takeover','spatial-stage'],'surface path redirects field lanes and clears a final reading zone'),
  state('released-street',s3,s4,'final words in right-hand reading space','reading target with support field','left narrow plane / right-wide field','surface-attached then reading target',.58,'2.5D','lane reflow continuing right','settling perspective','final phrase then support grid','right title clearance',['spatial-stage','structured-information-field','visual-carrier-takeover'],'held final composition resolves the moving corridor')
 ]:[
  state('source-field',s0,s1,'scattered microglyph street junctions','material field','offset junction grid','micro material',.72,'flat','crosswise drift','locked frontal','junction then hinted name','left approach lane',['structured-information-field','typography-material-field'],'one branch gathers into a word'),
  state('readable-name',s1,s2,'macro word across upper-right junction','macro typography','right-weighted word / branching lanes','readable material',.43,'flat','leftward compression','locked frontal','word then branch','lower-left reading strip',['typography-material-field','structured-information-field'],'one stable glyph becomes the diagonal transfer node'),
  state('diagonal-threshold',s2,s3,'word material carried onto a skewed wide plane','carrier and surface','wide offset plane / side branches','surface material',.59,'2.5D','leftward carrier and camera truck','coupled perspective truck','plane material then new branch','left reading zone protected',['typography-material-field','visual-carrier-takeover','spatial-stage'],'plane movement displaces the field into a new junction'),
  state('released-street',s3,s4,'new left-hand word with a supporting street map','reading target and field','left modular reading zone / right plane','surface-attached then reading target',.55,'2.5D','branches settle left','settling perspective','final word then support grid','left title clearance',['spatial-stage','structured-information-field','visual-carrier-takeover'],'held junction becomes the closing image')
 ];
 const use=[b1,b2,b3].filter(Boolean).map((e,i)=>({id:`binding-${i+1}`,level:i===0?'MESO':i===1?'MACRO':'MACRO',
  sourceType:i===0?'beat':'accent',sourceId:e.id,globalFrame:e.globalFrame,clipOriginFrame,localFrame:e.globalFrame-clipOriginFrame,
  strength:e.strength??null,confidence:'UNAVAILABLE',targetTransitionId:`transition-${i+1}`,
  purpose:['open a lower-density reading phrase','intensify the carrier-to-plane turn','initiate the final field reflow'][i]}));
 const used=new Set(use.map(x=>x.sourceId));
 const ignored=music?[...(music.beats??[]),...(music.accents??[]),...(music.onsets??[])].filter(e=>e.globalFrame>=clipOriginFrame&&e.globalFrame<clipOriginFrame+durationFrames&&!used.has(e.id)).map(e=>e.id):[];
 const transitionRelationships=[
  {id:'transition-1',from:'source-field',to:'readable-name',atFrame:s1,carrierId:'material-main',type:'density-to-readable',logic:'same microglyph IDs move into real-font silhouette; field lanes yield the reading corridor',sourceCapability:'structured-information-field',targetCapability:'typography-material-field'},
  {id:'transition-2',from:'readable-name',to:'diagonal-threshold',atFrame:s2,carrierId:'carrier-01',type:'material-to-spatial-surface',logic:'selected live glyph region seeds carrier position, velocity and plane UV material',sourceCapability:'typography-material-field',targetCapability:'spatial-stage'},
  {id:'transition-3',from:'diagonal-threshold',to:'released-street',atFrame:s3,carrierId:'frame-01',type:'surface-to-field-reflow',logic:'moving surface footprint changes field lane positions and reading region',sourceCapability:'spatial-stage',targetCapability:'structured-information-field'}
 ];
 const plan={schema:'MotionDirectorPlan/v1',version:'0.1.0',seed,brief,creativeConcept:{name:corridor?'空格成为街区':'未命名的路口',metaphor:corridor?'A corridor of negative space becomes a civic reading block':'An unnamed junction becomes legible through material redistribution',motif},
  durationFrames,fps,width:1920,height:1080,sourceText,targetText,font:font??(/[\u2e80-\u9fff]/u.test(sourceText)?'PingFangSC-Semibold':'Arial-BoldMT'),
  sourceTokens:sourceTokens?.length?sourceTokens.map(String):[...sourceText,'01','/','→'],palette,compositionPlan:composition,
  visualStates,transitionRelationships,capabilitySelection:visualStates.map(s=>({stateId:s.id,capabilities:s.capabilities,reason:s.nextCause})),
  motionPhrases:[{id:'phrase-material-assemble',capability:'typography-material-field',startFrame:0,endFrame:s2-1,role:'form readable source'},
   {id:'phrase-material-release',capability:'typography-material-field',startFrame:s2,endFrame:s4-1,role:'remain identifiable through surface and field'},
   {id:'phrase-field',capability:'structured-information-field',startFrame:0,endFrame:s4-1,role:'yield reading regions and react to carrier'},
   {id:'phrase-carrier',capability:'visual-carrier-takeover',startFrame:s2,endFrame:Math.min(s4-1,s2+119),role:'inherit selected glyph and become surface origin'},
   {id:'phrase-spatial',capability:'spatial-stage',startFrame:s2,endFrame:s4-1,role:'project attached material and feed field layout'}],
  cameraChoreography:{activationFrame:s2,owner:'frame-01',movement:'truck-and-dolly',direction,reason:'reveal depth only when source material has a surface to carry it',settleFrame:s3},
  musicBindings:{clipOriginFrame,sourceAudioSha256:input.sourceAudioSha256??null,used:use,ignoredEventIds:ignored,
   sectionStatus:music?'UNKNOWN':'NOT_AVAILABLE',downbeatStatus:music?'UNKNOWN':'NOT_AVAILABLE',lyricUncertainty,
   policy:'Use selected structural candidates; no token-level lyric event is a hard motion trigger.'},
  visualHierarchy:{opening:['microglyph motion','name hint','support lane'],middle:['readable name','cleared corridor','support lane'],ending:['new reading target','spatial source plane','support information field']},
  constraints:{rendererClock:'canonical-global-frame',stableIdentity:true,noImplicitMorph:true,protectReadingRegion:true,avoidCenterRingTemplate:true,
   limit3d:'2.5D planar',noUnverifiedLyricTrigger:true,terminalHoldFrames:Math.min(36,Math.round(durationFrames*.08))},
  intentionalNegativeSpace:visualStates.map(s=>({stateId:s.id,region:s.intentionalNegativeSpace,owner:s.dominantElement}))};
 validateMotionDirectorPlan(plan);return plan;
}

export function validateMotionDirectorPlan(plan){
 if(plan?.schema!=='MotionDirectorPlan/v1'||plan.fps!==30||!Number.isInteger(plan.durationFrames))throw Error('Invalid MotionDirectorPlan clock');
 const states=plan.visualStates;if(!Array.isArray(states)||states.length<3||states.length>5)throw Error('Director needs 3–5 visual states');
 let cursor=0;const stateIds=new Set();for(const s of states){
  if(stateIds.has(s.id)||s.startFrame!==cursor||!Number.isInteger(s.endFrame)||s.endFrame<=s.startFrame)throw Error('Director states must be unique and contiguous');
  if(!Array.isArray(s.capabilities)||!s.capabilities.length||s.capabilities.some(id=>!ids.includes(id)||!CapabilityRegistry[id]))throw Error('Unknown capability in Director state');
  for(const key of ['firstLook','dominantElement','compositionTopology','typographyRole','dominantMovement','cameraPerspective','readingHierarchy','intentionalNegativeSpace','nextCause'])if(!s[key])throw Error('Director state lacks '+key);
  cursor=s.endFrame;stateIds.add(s.id);
 }if(cursor!==plan.durationFrames)throw Error('Director states do not cover film');
 if(plan.transitionRelationships.length!==states.length-1)throw Error('Director transitions must connect states');
 for(let i=0;i<plan.transitionRelationships.length;i++){const t=plan.transitionRelationships[i];if(t.from!==states[i].id||t.to!==states[i+1].id||t.atFrame!==states[i+1].startFrame||!t.carrierId||!t.logic)throw Error('Director transition mismatch');}
 if(plan.motionPhrases.some(p=>!ids.includes(p.capability)||p.startFrame<0||p.endFrame>=plan.durationFrames||p.startFrame>p.endFrame))throw Error('Director phrase outside canonical time');
 if(plan.musicBindings?.used?.some(ref=>ref.globalFrame-ref.clipOriginFrame!==ref.localFrame||!plan.transitionRelationships.some(t=>t.id===ref.targetTransitionId&&t.atFrame===ref.localFrame)))throw Error('MusicEventRef loses provenance or transition timing');
 if(plan.musicBindings?.lyricUncertainty?.some(x=>x.status==='LOW_CONFIDENCE'&&plan.musicBindings.used.some(u=>u.sourceId===x.id)))throw Error('Unreviewed lyric used as precise trigger');
 return plan;
}
