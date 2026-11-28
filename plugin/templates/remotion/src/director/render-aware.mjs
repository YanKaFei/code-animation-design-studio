import {compileDiversityFilm} from './diversity-compile.mjs';
import {validateDiversityPlan} from './diversity-plan.mjs';
import {compileMotionIR} from '../lib/motion-ir.mjs';

const copy=x=>structuredClone(x),round=x=>Math.round(x);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/** Brief-derived checks. They are explicit intent, never a universal aesthetic score. */
export function visualIntentContract(plan){
 validateDiversityPlan(plan);
 const goals=plan.visualGoals??{},spatial=plan.compositionPlan.spatial;
 const style=spatial&&plan.capabilityUsage.length===1?'SPATIAL_MINIMALISM':
   plan.topology.includes('giant type')?'MONUMENTAL_TYPOGRAPHY':'DENSE_EXPERIMENTAL';
 const n=plan.durationFrames,hero=plan.visualStates.find(s=>s.textRole==='hero'||s.textRole==='surface');
 const openingActiveByFrame=style==='SPATIAL_MINIMALISM'?round(n*.16):style==='MONUMENTAL_TYPOGRAPHY'?round(n*.14):round(n*.1);
 const preferredCue=(plan.musicDecision?.used??[]).at(-1)?.localFrame;
 const firstStrongTargetFrame=style==='MONUMENTAL_TYPOGRAPHY'?
  Math.min(round(n*.66),(preferredCue??round(n*.54))+round(plan.visualPriority.readingFrames*.3)):
  style==='SPATIAL_MINIMALISM'?round(n*.62):round(n*.72);
 return {schema:'VisualIntentContract/v1',planId:plan.id,style,derivedFrom:{visualIntent:plan.visualIntent,
   topology:plan.topology,capabilityUsage:plan.capabilityUsage,visualPriority:plan.visualPriority,musicDecision:plan.musicDecision,
   visualGoals:goals},openingActiveByFrame,firstStrongTargetFrame,
   intendedReadingWindow:hero?.readableWindow??null,
   states:plan.visualStates.map(s=>({id:s.id,focalSubject:s.mainVisual,firstReadingTarget:s.firstReadingTarget,
    hierarchyGoal:s.textRole==='hero'?'dominant readable typography':s.textRole==='surface'?'surface-attached readable typography':s.mainVisual,
    intendedReadingWindow:s.readableWindow,approximateScaleClass:s.scaleTier,compositionTopology:s.compositionTopology,
    motionCharacter:{direction:s.motionDirection,intensity:s.motionIntensity},densityCharacter:s.materialDensity,
    negativeSpaceIntention:s.negativeSpace,transitionPurpose:s.nextCause,
    relationshipToMusic:(plan.musicDecision?.used??[]).filter(e=>e.localFrame===s.startFrame).map(e=>e.eventId)})),
   checks:style==='MONUMENTAL_TYPOGRAPHY'?['opening visual activity precedes the main reveal','large readable word arrives early enough for the chosen monumental strategy','background does not compete during hold']:
    style==='SPATIAL_MINIMALISM'?['void has a bounded orientation purpose','surface stays inside the frame during its reading window','camera and object create a visible spatial relationship']:
    ['material density changes with state purpose','micro and macro reading scales remain distinct','opening motion is not accidental dead time'],
   qualification:'Diagnostics test this selected intention; they do not score artistic quality.'};
}

function moveBoundary(plan,boundary,newFrame){
 const a=plan.visualStates[boundary-1],b=plan.visualStates[boundary],old=b.startFrame;
 const frame=clamp(round(newFrame),a.startFrame+12,b.endFrame-12);
 a.endFrame=frame;b.startFrame=frame;plan.transitionGraph[boundary-1].atFrame=frame;
 for(const s of [a,b])if(s.readableWindow){s.readableWindow.startFrame=clamp(s.readableWindow.startFrame,s.startFrame,s.endFrame-1);s.readableWindow.endFrame=s.endFrame-1;}
 const used=plan.musicDecision?.used??[];
 const removed=used.filter(e=>e.transitionId===plan.transitionGraph[boundary-1].id);
 plan.musicDecision.used=used.filter(e=>e.transitionId!==plan.transitionGraph[boundary-1].id);
 plan.musicDecision.ignoredEventIds=[...new Set([...(plan.musicDecision.ignoredEventIds??[]),...removed.map(e=>e.eventId)])];
 return {from:old,to:frame};
}

function bindNearestMusicCue(plan,boundary,musicTimeline){
 if(!musicTimeline)return null;
 const at=plan.transitionGraph[boundary-1].atFrame,global=at+plan.musicDecision.clipOriginFrame;
 const cues=[...(musicTimeline.accents??[]),...(musicTimeline.beats??[])].filter(e=>Math.abs(e.globalFrame-global)<=3)
   .sort((a,b)=>Math.abs(a.globalFrame-global)-Math.abs(b.globalFrame-global)||((b.strength??0)-(a.strength??0)));
 const cue=cues[0];if(!cue||cue.globalFrame!==global)return null;
 plan.musicDecision.used.push({eventId:cue.id,globalFrame:cue.globalFrame,localFrame:at,
   transitionId:plan.transitionGraph[boundary-1].id,reason:'Render-aware director moved this state boundary to a selected structural cue; other beats remain ignored.'});
 plan.musicDecision.ignoredEventIds=plan.musicDecision.ignoredEventIds.filter(id=>id!==cue.id);
 return cue.id;
}

/** At most two director-level edits; every decision is driven by decoded-preview evidence. */
export function reviseDirectorPlan(input,diagnostics,contract,iteration,{musicTimeline=null}={}){
 if(iteration!==1&&iteration!==2)throw Error('Render-aware revision limit is two');
 const p=copy(input),s=diagnostics.summary,decisions=[];
 if(iteration===1&&s.firstMotionFrame!==null&&s.firstMotionFrame>contract.openingActiveByFrame){
  const desired=contract.openingActiveByFrame;
  const nearby=musicTimeline?[...(musicTimeline.accents??[]),...(musicTimeline.beats??[])]
   .filter(e=>Math.abs(e.globalFrame-p.musicDecision.clipOriginFrame-desired)<=3)
   .sort((a,b)=>Math.abs(a.globalFrame-p.musicDecision.clipOriginFrame-desired)-Math.abs(b.globalFrame-p.musicDecision.clipOriginFrame-desired))[0]:null;
  const boundary=moveBoundary(p,1,nearby?nearby.globalFrame-p.musicDecision.clipOriginFrame:desired);
  const cue=bindNearestMusicCue(p,1,musicTimeline);
  decisions.push({observation:`Decoded first substantial motion at F${s.firstMotionFrame}; contract expects activation by F${contract.openingActiveByFrame}.`,
    directorDecision:'Shorten opening hold and begin the already selected second VisualState earlier.',
    changed:{stateBoundary:boundary,musicCue:cue},expected:'Earlier visible state change without adding a capability or increasing particle count.'});
 }
 if(iteration===2&&contract.style==='MONUMENTAL_TYPOGRAPHY'&&
    (s.firstStrongInkFrame===null||s.firstStrongInkFrame>contract.firstStrongTargetFrame)){
  const desired=contract.firstStrongTargetFrame-17;
  const nearby=musicTimeline?[...(musicTimeline.accents??[]),...(musicTimeline.beats??[])]
    .filter(e=>Math.abs(e.globalFrame-p.musicDecision.clipOriginFrame-desired)<=3)
    .sort((a,b)=>Math.abs(a.globalFrame-p.musicDecision.clipOriginFrame-desired)-Math.abs(b.globalFrame-p.musicDecision.clipOriginFrame-desired))[0]:null;
  const target=nearby?nearby.globalFrame-p.musicDecision.clipOriginFrame:desired;
  const boundary=moveBoundary(p,p.visualStates.length-1,target>=p.visualStates[1].startFrame+30?target:round(p.durationFrames*.58));
  const hero=p.visualStates.at(-1);hero.readableWindow.startFrame=Math.min(hero.endFrame-1,hero.startFrame+1);
  p.musicDecision.readingWindows=p.visualStates.filter(x=>x.readableWindow).map(x=>({stateId:x.id,...x.readableWindow}));
  const cue=bindNearestMusicCue(p,p.visualStates.length-1,musicTimeline);
  decisions.push({observation:`Strong ink appears at F${s.firstStrongInkFrame}; monumental contract calls for it near F${contract.firstStrongTargetFrame}.`,
   directorDecision:'Bring the main typography state to a selected music accent and open its reading window immediately.',
   changed:{stateBoundary:boundary,readingWindow:hero.readableWindow,musicCue:cue},expected:'A longer legible hero hold with the same text, font, material and sound.'});
 }
 if(iteration===2&&contract.style==='SPATIAL_MINIMALISM'&&s.maxEdgeTouchedCells>0){
  p.compositionPlan.spatialFraming={middleSurfaceScale:.72,terminalCameraX:1.05};
  decisions.push({observation:`Surface occupies the viewport edge in ${s.maxEdgeTouchedCells} sampled edge cells; the reading plane is cropped.`,
   directorDecision:'Reduce only the intermediate surface pose scale and adjust the terminal camera truck to preserve an offset spatial reading zone.',
   changed:{spatialFraming:p.compositionPlan.spatialFraming},expected:'Uncropped surface, visible depth motion and deliberate opposite-side void.'});
 }
 if(iteration===2&&contract.style==='DENSE_EXPERIMENTAL'&&s.firstStrongInkFrame!==null&&s.firstStrongInkFrame>contract.firstStrongTargetFrame){
  const boundary=moveBoundary(p,p.visualStates.length-1,round(p.durationFrames*.59));
  p.visualStates.at(-1).readableWindow.startFrame=p.visualStates.at(-1).startFrame+2;
  decisions.push({observation:`Main reading structure remains weak until F${s.firstStrongInkFrame}.`,directorDecision:'Advance the existing final reading state.',
   changed:{stateBoundary:boundary},expected:'More time to read the resolved information structure.'});
 }
 if(iteration===2&&contract.style==='DENSE_EXPERIMENTAL'&&(s.strongInkGapFrames??[]).some(x=>x>9)){
  const states=p.visualStates,last=states.at(-1),previous=states.at(-2);
  if(last.textRole==='hero'&&previous.textRole==='hero'&&last.readableWindow&&previous.readableWindow){
   const old=last.readableWindow.startFrame;
   // The reading target is already present in the prior state. Carry its exposure into the final state.
   last.readableWindow.startFrame=previous.readableWindow.startFrame;
   decisions.push({observation:`Decoded strong-ink runs separate by ${(s.strongInkGapFrames??[]).join(', ')} frames although adjacent states keep the same reading target.`,
    directorDecision:'Inherit the prior reading window across the final VisualState boundary.',
    changed:{readingWindowStart:{from:old,to:last.readableWindow.startFrame}},
    expected:'No accidental fade-to-background and reappearance while material releases.'});
  }
 }
 p.musicDecision.readingWindows=p.visualStates.filter(x=>x.readableWindow).map(x=>({stateId:x.id,...x.readableWindow}));
 p.id=`${input.id}-review-r${iteration}`;p.version='0.3.0';
 validateDiversityPlan(p);
 return {plan:p,decisions};
}

/** Uses the same Capability → MotionIR → registered Remotion scene path. */
export function compileRenderAwareFilm(plan,options){
 const film=compileDiversityFilm(plan,options);const framing=plan.compositionPlan.spatialFraming;
 if(framing){const entity=film.motionIR.entities.find(e=>e.capability==='spatial-stage');if(!entity)throw Error('Spatial framing requires spatial-stage');
  const spec=entity.spec,primary=spec.surfaces[0];primary.poseKeys[2].scale=[framing.middleSurfaceScale,framing.middleSurfaceScale,1];
  spec.camera.keys.at(-1).position[0]=framing.terminalCameraX;
  compileMotionIR(film.motionIR,film);
 }
 const reframe=plan.compositionPlan.spatialReframe;
 if(reframe){
  const entity=film.motionIR.entities.find(e=>e.capability==='spatial-stage');
  if(!entity)throw Error('Spatial reframe requires spatial-stage');
  const spec=entity.spec,primary=spec.surfaces[0],camera=spec.camera.keys;
  // Director-level camera/object framing. Geometry, content and capability semantics stay intact.
  primary.poseKeys[2].scale=[reframe.middleScale,reframe.middleScale,1];
  primary.poseKeys.at(-1).scale=[reframe.terminalScale,reframe.terminalScale,1];
  camera[2].position=[...reframe.middleCameraPosition];
  camera[2].target=[...reframe.middleCameraTarget];
  camera.at(-1).position=[...reframe.terminalCameraPosition];
  compileMotionIR(film.motionIR,film);
 }
 return film;
}
