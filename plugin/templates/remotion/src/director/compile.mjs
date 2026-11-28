import {readFileSync} from 'node:fs';
import {compileMotionIR} from '../lib/motion-ir.mjs';
import {evaluateMaterialComposition} from '../capabilities/typography-material-field/composition.mjs';
import {extractSourceRegion} from '../capabilities/spatial-stage/source-region.mjs';
import {validateMotionDirectorPlan} from './plan.mjs';

const profile=JSON.parse(readFileSync(new URL('../capabilities/spatial-stage/composition-profile.json',import.meta.url),'utf8'));
const clone=x=>structuredClone(x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rounded=x=>Math.round(x*1000)/1000;
const at=(v,i)=>v[i];
const event=(id,entityId,startFrame,endFrame,phraseId,musicEventRef,phraseLinks)=>({id,entityId,timeSpace:'global',startFrame,endFrame,easing:'linear',action:{type:'motionPhrase',phraseId,...(phraseLinks?{phraseLinks}: {})},...(musicEventRef?{musicEventRef}: {})});
const musicRef=(plan,transitionId)=>{const b=plan.musicBindings.used.find(x=>x.targetTransitionId===transitionId);return b?{eventId:b.sourceId,sourceType:b.sourceType,globalFrame:b.globalFrame,clipOriginFrame:b.clipOriginFrame,confidence:b.confidence}:null;};

export function materialConfigForDirectorPlan(plan){
 validateMotionDirectorPlan(plan);
 const c=plan.compositionPlan,p=plan.palette,n=plan.durationFrames;
 const b1=plan.visualStates[1].startFrame,b2=plan.visualStates[2].startFrame;
 const right=c.entryDirection==='right';
 return {id:'material-main',seed:plan.seed,text:plan.sourceText,title:plan.sourceText,font:plan.font,
  sampleStep:[...plan.sourceText].length>4?12:10,
  source:{tokens:plan.sourceTokens,rows:c.planeAspect==='portrait'?18:14,
   region:right?[.05,.12,.55,.73]:[.42,.1,.53,.72],direction:[right?.82:-.82,-.08],speed:1.05},
  macro:{anchor:c.sourceAnchor,scale:[...plan.sourceText].length>4?1.6:1.65,flow:[right?.52:-.52,-.08]},
  final:{rows:c.planeAspect==='portrait'?15:12,region:c.readingRegion,direction:[right?.85:-.85,-.22],speed:1.08,topology:'diagonal-lanes'},
  timing:{durationFrames:n,sourceEnd:Math.min(29,Math.round(b1*.32)),assemblyEnd:b1-1,holdEnd:b2-1},
  appearance:{background:p.background,source:p.field,macro:p.ink,field:p.field,carrier:p.accent,microSize:11,
   microFont:/[\u2e80-\u9fff]/u.test(plan.sourceText)?'PingFang SC':'Arial'},
  handoff:{carrierId:'carrier-01',selectedGlyphIndex:Math.floor([...plan.sourceText].length/2),startFrame:b2}};
}

/** One compiled director graph owns all four capabilities and every visual-state transition. */
export function compileDirectorFilm(materialFilm,plan,{audio=null,ablation='full'}={}){
 validateMotionDirectorPlan(plan);
 if(!['full','serial','noHandoff'].includes(ablation))throw Error('Unknown director ablation');
 const film=clone(materialFilm),ir=film.motionIR,n=plan.durationFrames,b2=plan.visualStates[2].startFrame,b3=plan.visualStates[3].startFrame,L=n-b2;
 if(film.width!==plan.width||film.height!==plan.height||film.fps!==plan.fps||ir.durationFrames!==n||ir.entities.length!==1||ir.entities[0].capability!=='typography-material-field')throw Error('Material film and DirectorPlan mismatch');
 const material=ir.entities[0],ms=material.spec,c=plan.compositionPlan,p=plan.palette,right=c.entryDirection==='right',sign=right?1:-1;
 if(ms.text!==plan.sourceText||ms.timing.holdEnd!==b2-1)throw Error('Material source does not match Director transition');
 const field=clone(profile['structured-information-field']),carrier=clone(profile['visual-carrier-takeover']),stage=clone(profile['spatial-stage']);
 field.seed=plan.seed+1;field.timing.durationFrames=n;field.content.source={type:'tokenList',tokens:[...new Set([...plan.sourceTokens,...plan.targetText])]};
 field.lanes={...field.lanes,count:c.laneCount,orientation:c.laneOrientation,density:plan.visualStates[0].materialDensity,speed:right?82:73};
 field.anchors[0].text=plan.targetText;field.anchors[0].at=c.readingAnchor;
 field.readingRegions[0].center=c.readingAnchor;field.readingRegions[0].size=[c.readingRegion[2],c.readingRegion[3]];
 field.appearance={...field.appearance,background:p.background,field:p.field,anchor:p.ink,accent:p.accent,secondary:p.secondary,
  anchorFont:/[\u2e80-\u9fff]/u.test(plan.targetText)?'PingFang SC':'Arial'};
 const glyphIndex=ms.handoff.selectedGlyphIndex,glyph=ms.geometry.glyphs[glyphIndex];
 if(!glyph?.inkBox)throw Error('Source glyph lacks a real ink outline');
 const [gx,gy,gw,gh]=glyph.inkBox,glyphId=`${ms.id}:${glyph.id}`;
 const start=[clamp((film.width*ms.macro.anchor[0]+(glyph.x+gx+gw/2-ms.geometry.width/2)*ms.macro.scale+ms.macro.flow[0]*(b2-ms.timing.assemblyEnd))/film.width,.06,.94),
  clamp((film.height*ms.macro.anchor[1]+(glyph.y+gy+gh/2)*ms.macro.scale+ms.macro.flow[1]*(b2-ms.timing.assemblyEnd))/film.height,.08,.92)];
 const mid=[(start[0]+c.readingAnchor[0])*.5,(start[1]+c.readingAnchor[1])*.5-.09];
 carrier.seed=plan.seed+2;carrier.timing.durationFrames=120;carrier.carrier.symbol=[...plan.sourceText][glyphIndex];carrier.carrier.provenance.source=glyphId;
 const overlap=26,linkFrame=54;
 carrier.steps[0].startFrame=0;carrier.steps[0].endFrame=80;
 carrier.steps[1].startFrame=linkFrame;carrier.steps[1].endFrame=119;
 carrier.steps[0].fromPosition=start;carrier.steps[0].toPosition=mid;
 carrier.steps[1].fromPosition=mid;carrier.steps[1].toPosition=c.readingAnchor;
 carrier.steps[1].handoffWindow={startFrame:linkFrame,endFrame:linkFrame+overlap};
 carrier.chainGate.link.atFrame=linkFrame;
 carrier.chainGate.layout={...carrier.chainGate.layout,targetWord:plan.targetText,titleAnchor:c.readingAnchor,
  targetDirection:[sign,.18],sourceFlow:[sign*1.25,-.18],ringAspect:c.planeAspect==='portrait'?[.55,1.5]:[1.5,.55]};
 carrier.target.tokens=[...plan.targetText,'01','↗'];
 carrier.appearance={background:p.background,source:p.field,carrier:p.accent,target:p.ink,secondary:p.secondary};
 carrier.design.label='DIRECTOR / MATERIAL HANDOFF';
 stage.seed=plan.seed+3;stage.timing={startFrame:b2,durationFrames:L};stage.background=p.background;
 stage.binding.carrierId=carrier.id;
 const scaled=f=>Math.round(f/119*(L-1));
 stage.camera.keys=[{frame:0,position:[0,0,9],target:[0,0,0]},
  {frame:scaled(35),position:[sign*.45,.18,7.6],target:[sign*.15,0,0]},
  {frame:scaled(75),position:[sign*.95,.42,6.15],target:[sign*.34,.04,0]},
  {frame:L-1,position:[sign*.72,.34,6.7],target:[sign*.3,.02,0]}];
 const main=stage.surfaces[0],rear=stage.surfaces[1];
 main.geometry={kind:'plane',width:c.planeSize[0],height:c.planeSize[1]};
 main.material={fill:p.background,edge:p.accent,ink:p.ink,roughness:.76};
 main.content={kind:'materialField',title:'',subtitle:plan.sourceText,eyebrow:'MATERIAL / SURFACE',font:'PingFang SC',titleSize:80};
 main.revealFrame=0;main.contentFrame=Math.round(L*.22);
 main.poseKeys=[{frame:0,position:[0,0,0],rotation:[0,0,0],scale:[1,.5,1]},
  {frame:scaled(35),position:[c.planeCenter[0]*.35,c.planeCenter[1]*.35,.22],rotation:[0,-sign*.32,-sign*.1],scale:[.85,.78,1]},
  {frame:scaled(75),position:[c.planeCenter[0],c.planeCenter[1],.6],rotation:[-.04,-sign*.52,-sign*.1],scale:[1,1,1]},
  {frame:L-1,position:[c.planeCenter[0]*.92,c.planeCenter[1],.78],rotation:[-.03,sign*.11,-sign*.05],scale:[.86,.9,1]}];
 rear.geometry={kind:'plane',width:c.planeAspect==='portrait'?1.25:2.25,height:c.planeAspect==='portrait'?3.8:1.15};
 rear.material={fill:p.secondary,edge:p.field,ink:p.ink,roughness:.82};
 rear.content={kind:'blank',title:'',subtitle:'',eyebrow:'',font:'PingFang SC',titleSize:40};
 rear.revealFrame=Math.round(L*.13);rear.contentFrame=Math.round(L*.5);
 rear.poseKeys=[{frame:0,position:[-sign*2.2,0,-2.3],rotation:[0,sign*.21,0],scale:[.7,.7,1]},
  {frame:scaled(35),position:[-sign*1.85,.05,-2.1],rotation:[0,sign*.27,0],scale:[.83,.83,1]},
  {frame:L-1,position:[-sign*1.62,.08,-1.85],rotation:[0,-sign*.14,0],scale:[.93,.93,1]}];
 for(const s of stage.surfaces){for(const role of s.roleTrack)role.frame=Math.min(L-1,scaled(role.frame));}
 film.title=`${plan.sourceText} → ${plan.targetText} / ${plan.creativeConcept.name}`;film.seed=String(plan.seed);
 film.palette={background:p.background,ink:p.ink,accent:p.accent,muted:p.field};film.bpm=136;
 if(audio)film.audio=audio;else delete film.audio;
 const shotId='director-film',scene='MotionDirectorScene';
 film.shots=[{id:shotId,component:scene,durationFrames:n,holdFrames:plan.constraints.terminalHoldFrames,
  information:plan.creativeConcept.metaphor,action:'Director visual-state graph',handoff:'Material → carrier → surface → field',transition:{type:'cut',frames:0},props:{directorAblation:ablation}}];
 film.directorPlan=plan;
 film.score={events:plan.musicBindings.used.map(b=>({id:'cue-'+b.id,start:b.localFrame,peak:b.localFrame,end:Math.min(n-1,b.localFrame+12),sound:'tick',purpose:b.purpose})),camera:[]};
 ir.shots=[{id:shotId,startFrame:0,durationFrames:n,scene}];ir.score=clone(film.score);ir.directorPlan=plan;
 for(const entity of ir.entities)entity.shotIds=[shotId];
 ir.entities.push({id:field.id,kind:'capability',capability:field.capability,space:'screen',shotIds:[shotId],spec:field},
  {id:carrier.id,kind:'capability',capability:carrier.capability,space:'screen',shotIds:[shotId],spec:carrier},
  {id:stage.id,kind:'capability',capability:stage.capability,space:'world',shotIds:[shotId],spec:stage});
 ir.events.push(event('phrase-information-field',field.id,0,n-1,'MAKE_ROOM_FOR_ANCHOR'),
  event('phrase-carrier',carrier.id,b2,b2+119,'TAKE_OVER_STATE',musicRef(plan,'transition-2'),[carrier.chainGate.link]),
  event('phrase-spatial',stage.id,b2,n-1,'FLAT_TO_STAGE',musicRef(plan,'transition-2')));
 ir.materialLinks=[{id:'material-to-carrier-to-field',shotId,materialEntityId:ms.id,carrierEntityId:carrier.id,fieldEntityId:field.id,
  materialGlyphId:glyphId,carrierId:carrier.id,anchorId:'anchor-0',atFrame:b2}];
 ir.capabilityLinks=[{id:'carrier-to-reading-anchor',shotId,sourceEntityId:carrier.id,targetEntityId:field.id,carrierId:carrier.id,
  anchorId:'anchor-0',mode:'carrier-drives-reading-space',startFrame:b2,endFrame:n-1,
  coupling:{enabled:ablation!=='noHandoff',mode:'directed-lane-reflow',strength:1.28,supportBand:.16}}];
 const sourceRegionId=`${ms.id}-surface-source`,targetFrame=Math.min(n-1,b2+Math.round(L*.72));
 ir.spatialLinks=[{id:'carrier-to-world-stage',shotId,spatialEntityId:stage.id,carrierEntityId:carrier.id,materialEntityId:ms.id,
  fieldEntityId:field.id,carrierId:carrier.id,surfaceId:main.id,mode:'carrier-to-world-surface',atFrame:b2,
  surfaceHandoff:{id:'material-to-spatial-plane',sourceRegionId,sourceMaterialGlyphId:glyphId,sourceRegionScope:'whole-material',
   targetSurfaceId:main.id,targetUvBounds:[.02,.02,.98,.98],orientationPolicy:'identity',transformPolicy:'region-uv-to-surface',
   motionPolicy:'inherit-velocity',handoffFrame:b2,targetFrame,causalCoupling:{mode:'source-footprint-to-surface-field',
    geometryEndFrame:Math.min(targetFrame-2,b2+Math.round(L*.3)),fieldStartFrame:b2+Math.round(L*.18),fieldEndFrame:Math.min(targetFrame,b2+Math.round(L*.55))}}}];
 let compiled=compileMotionIR(ir,film);const bounds=[Infinity,Infinity,-Infinity,-Infinity];
 for(let frame=b2-1;frame<=targetFrame;frame+=Math.max(1,Math.floor(L/70))){
  const data=evaluateMaterialComposition(compiled,frame,{width:film.width,height:film.height,fps:film.fps});
  const region=extractSourceRegion(data,{materialGlyphId:glyphId},{regionId:sourceRegionId,sourceId:ms.id,scope:'whole-material'});
  for(let i=0;i<4;i++)bounds[i]=i<2?Math.min(bounds[i],region.bounds[i]):Math.max(bounds[i],region.bounds[i]);
 }
 const margin=ms.appearance.microSize*2;
 ir.spatialLinks[0].surfaceHandoff.trajectoryBounds=[bounds[0]-margin,bounds[1]-margin,bounds[2]+margin,bounds[3]+margin].map(rounded);
 ir.spatialLinks[0].surfaceHandoff.fitEndFrame=Math.min(targetFrame-1,b2+Math.round(L*.32));
 compiled=compileMotionIR(ir,film);
 return film;
}
