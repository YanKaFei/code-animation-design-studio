import {readFileSync} from 'node:fs';
import {compileMotionIR} from '../lib/motion-ir.mjs';
import {validateDiversityPlan} from './diversity-plan.mjs';

const profile=JSON.parse(readFileSync(new URL('../capabilities/spatial-stage/composition-profile.json',import.meta.url),'utf8'));
const clone=x=>structuredClone(x);
const field='structured-information-field',carrier='visual-carrier-takeover',type='typography-material-field',space='spatial-stage';
const phrase=(id,entityId,startFrame,endFrame,phraseId,phraseLinks)=>({id,entityId,timeSpace:'global',startFrame,endFrame,easing:'linear',action:{type:'motionPhrase',phraseId,...(phraseLinks?{phraseLinks}:{})}});
const interval=(keys,n)=>{const last=keys.at(-1).frame;return keys.map((k,i)=>({...k,frame:i===0?0:i===keys.length-1?n-1:Math.min(n-2,Math.max(1,Math.round(k.frame/last*(n-1))))}));};

export function materialConfigForDiversity(plan){
 validateDiversityPlan(plan);const n=plan.durationFrames,p=plan.palette,anchor=plan.compositionPlan.heroAnchor;
 return {id:'material-main',seed:plan.seed,text:plan.sourceText,title:plan.title,font:plan.font,
  sampleStep:[...plan.sourceText].length>5?12:10,
  source:{tokens:[...new Set([...plan.sourceText,'01','//','+'])],rows:18,region:[.06,.12,.88,.75],direction:[.64,-.08],speed:1.05},
  macro:{anchor,scale:[...plan.sourceText].length>5?1.48:1.7,flow:[.38,-.07]},
  final:{rows:15,region:[.08,.16,.84,.7],direction:[.8,-.17],speed:1.08,topology:'diagonal-lanes'},
  timing:{durationFrames:n,...(plan.qaAuthoring?.materialTiming??{sourceEnd:Math.round(n*.14),assemblyEnd:Math.round(n*.51),holdEnd:Math.round(n*.74)})},
  appearance:{background:p.background,source:p.muted,macro:p.ink,field:p.muted,carrier:p.accent,microSize:12,
   microFont:/[\u2e80-\u9fff]/u.test(plan.title)?'PingFang SC':'Arial'}};
}

/** Compile whichever registered capabilities the graph selected. A dropped capability has no entity or phrase. */
export function compileDiversityFilm(plan,{materialFilm=null,ablation='full'}={}){
 validateDiversityPlan(plan);if(!['full','noPriority','noSelection','fixedSequence'].includes(ablation))throw Error('Director ablation');
 const n=plan.durationFrames,p=plan.palette,shotId='director-diversity',scene='DirectorDiversityScene';
 const film={version:2,title:plan.title,seed:String(plan.seed),fps:30,width:1920,height:1080,bpm:120,
  palette:{background:p.background,ink:p.ink,accent:p.accent,muted:p.muted},
  shots:[{id:shotId,component:scene,durationFrames:n,holdFrames:Math.min(34,n-plan.visualStates.at(-1).startFrame),information:plan.visualIntent,
   action:'Visual intent and composition state graph',handoff:plan.transitionGraph.map(x=>x.type).join(' → '),transition:{type:'cut',frames:0},props:{directorDiversityAblation:ablation}}],
  score:{events:[],camera:[]},directorDiversityPlan:plan};
 const ir={version:1,frameSpace:'global',fps:30,width:1920,height:1080,durationFrames:n,shots:[{id:shotId,startFrame:0,durationFrames:n,scene}],entities:[],events:[],sharedElements:[],score:clone(film.score),directorDiversityPlan:plan};
 if(plan.capabilityUsage.includes(type)){
  if(!materialFilm)throw Error('Selected TypographyMaterialField requires authored real-font geometry');
  const material=clone(materialFilm.motionIR.entities.find(x=>x.capability===type));
  if(!material||material.spec.text!==plan.sourceText||material.spec.timing.durationFrames!==n)throw Error('Material geometry or clock mismatch');
  material.spec.macro.anchor=[...plan.compositionPlan.heroAnchor];
  material.shotIds=[shotId];ir.entities.push(material);
  for(const event of materialFilm.motionIR.events.filter(e=>e.entityId===material.id))ir.events.push(clone(event));
 }
 if(plan.capabilityUsage.includes(field)){
  const s=clone(profile[field]);s.seed=plan.seed+1;s.timing.durationFrames=n;s.content.source={type:'tokenList',tokens:[...new Set([...plan.title,'01','/',...plan.theme.slice(0,5)])]};
  s.anchors[0].text=plan.title;s.anchors[0].at=plan.compositionPlan.readingAnchor;s.readingRegions[0].center=plan.compositionPlan.readingAnchor;
  s.lanes.count=plan.topology.includes('void')?6:plan.topology.includes('junction')?11:8;s.lanes.density=Math.max(.25,plan.visualStates[0].materialDensity);
  s.appearance={...s.appearance,background:p.background,field:p.muted,anchor:p.ink,accent:p.accent,secondary:p.secondary,anchorFont:plan.font,showRules:false};
  ir.entities.push({id:s.id,kind:'capability',capability:field,space:'screen',shotIds:[shotId],spec:s});
  ir.events.push(phrase('director-field',s.id,0,n-1,'MAKE_ROOM_FOR_ANCHOR'));
 }
 if(plan.capabilityUsage.includes(carrier)){
  const s=clone(profile[carrier]),start=Math.min(plan.visualStates[1].startFrame,n-120);s.seed=plan.seed+2;
  s.carrier.symbol=[...plan.title][0]??'·';s.carrier.provenance={kind:'authored-symbol',source:`${plan.id}:visual-source`};
  const h=plan.compositionPlan.heroAnchor,read=plan.compositionPlan.readingAnchor;
  s.steps[0].fromPosition=[Math.max(.08,h[0]-.19),h[1]-.1];s.steps[0].toPosition=[h[0],h[1]];
  s.steps[1].fromPosition=[h[0],h[1]];s.steps[1].toPosition=read;
  s.chainGate.layout.targetWord=plan.title;s.chainGate.layout.titleAnchor=read;s.target.tokens=[...plan.title,'01','↗'];
  if(plan.topology.includes('junction')){s.chainGate.layout.ringAspect=[1.8,.4];s.chainGate.layout.ringFinalRadius=.29;s.chainGate.layout.targetDirection=[1,0];}
  s.appearance={background:p.background,source:p.muted,carrier:p.accent,target:p.ink,secondary:p.secondary};s.design.label='';
  ir.entities.push({id:s.id,kind:'capability',capability:carrier,space:'screen',shotIds:[shotId],spec:s});
  ir.events.push(phrase('director-carrier',s.id,start,start+119,'TAKE_OVER_STATE',[s.chainGate.link]));
  if(plan.capabilityUsage.includes(field))ir.capabilityLinks=[{id:'director-carrier-to-field',shotId,sourceEntityId:s.id,targetEntityId:profile[field].id,
   carrierId:s.id,anchorId:'anchor-0',mode:'carrier-drives-reading-space',startFrame:start,endFrame:n-1,
   coupling:{enabled:true,mode:'directed-lane-reflow',strength:1.15,supportBand:.16}}];
 }
 if(plan.capabilityUsage.includes(space)){
  const s=clone(profile[space]);s.seed=plan.seed+3;s.background=p.background;s.timing={startFrame:0,durationFrames:n};
  s.camera.keys=interval(s.camera.keys,n);s.camera.keys[0].position=[.65,.05,10];s.camera.keys.at(-1).position=[-.35,.28,6.25];
  const primary=s.surfaces[0],rear=s.surfaces[1];primary.material={...primary.material,fill:p.background,ink:p.ink,edge:p.accent};
  primary.content={kind:'text',title:plan.title,subtitle:plan.theme,eyebrow:'',font:plan.font,titleSize:140};
  const depthExchange=plan.topology.includes('stacked');
  primary.geometry={kind:'plane',width:depthExchange?5.2:3.75,height:depthExchange?2.85:4.6};primary.poseKeys=interval(primary.poseKeys,n);
  primary.poseKeys[0].position=depthExchange?[.9,.36,0]:[-.72,-.12,0];primary.poseKeys[1].position=depthExchange?[.72,.24,.2]:[-.6,-.05,.2];primary.poseKeys.at(-1).position=depthExchange?[.62,.28,1.15]:[-.92,.02,1.15];
  rear.geometry={kind:'plane',width:depthExchange?1.5:2.9,height:depthExchange?4.2:2.1};
  primary.revealFrame=0;primary.contentFrame=plan.qaAuthoring?.spatialContentFrame??Math.round(n*.43);primary.roleTrack=interval(primary.roleTrack,n);
  primary.roleTrack[1].frame=Math.round(n*.12);primary.roleTrack[2].frame=Math.round(n*.2);primary.roleTrack[3].frame=Math.round(n*.45);
  rear.material={...rear.material,fill:p.secondary,edge:p.muted,ink:p.ink};rear.content={kind:'blank',title:'',subtitle:'',eyebrow:'',font:plan.font,titleSize:50};
  rear.poseKeys=interval(rear.poseKeys,n);rear.revealFrame=Math.round(n*.16);rear.contentFrame=Math.round(n*.55);s.takeover.atFrame=Math.round(n*.2);
  ir.entities.push({id:s.id,kind:'capability',capability:space,space:'world',shotIds:[shotId],spec:s});
  ir.events.push(phrase('director-spatial',s.id,0,n-1,'FLAT_TO_STAGE'));
 }
 film.motionIR=ir;compileMotionIR(ir,film);return film;
}
