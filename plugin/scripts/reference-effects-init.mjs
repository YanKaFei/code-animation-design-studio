import {REFERENCE_EFFECTS_ID,REFERENCE_EFFECTS_SCENE,validateReferenceEffectsSpec} from '../templates/remotion/src/project-modules/reference-effects/runtime.mjs';
export function referenceEffectsFilm({frames=150,width=960,height=540,surface='knot'}={}){
 if(![width,height].every(x=>Number.isInteger(x)&&x>=320&&x<=3840&&x%2===0))throw Error('Effect study requires even dimensions between 320 and 3840');
 const fps=30, id='reference-effects-study', scene=REFERENCE_EFFECTS_SCENE, shot={id:'materials',component:scene,durationFrames:frames,holdFrames:30,information:'Depth, registration, optical response',action:'Three independently observable render mechanisms',handoff:'End of technical study',transition:{type:'cut',frames:0},props:{}};
 const spec={schema:'ReferenceEffectsStudy/v1',id,surface,timing:{durationFrames:frames}};validateReferenceEffectsSpec(spec);
 const score={events:[],camera:[]};
 return {version:2,title:'Mechanisms / Material Studies',seed:'reference-effects-studio-v1',fps,width,height,bpm:120,safeArea:.05,palette:{background:'#171721',ink:'#f0e5cf',accent:'#f2ab85',muted:'#776675'},shots:[shot],score,motionIR:{version:1,frameSpace:'global',fps,width,height,durationFrames:frames,shots:[{id:shot.id,startFrame:0,durationFrames:frames,scene}],entities:[{id,kind:'project-module',moduleId:REFERENCE_EFFECTS_ID,space:'world',shotIds:[shot.id],spec}],events:[{id:'study-construction',entityId:id,timeSpace:'global',startFrame:0,endFrame:frames-1,easing:'linear',action:{type:'projectConstruction',moduleId:REFERENCE_EFFECTS_ID}}],sharedElements:[],score}};
}
