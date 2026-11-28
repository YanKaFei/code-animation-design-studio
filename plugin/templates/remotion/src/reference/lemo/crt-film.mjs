import {validateReferenceRaster,validReferenceImage} from '../huashu/film.mjs';
export const LEMO_CRT_MODULE='reference-lemo-crt';
export const LEMO_CRT_SCENE='LemoCrtReferenceScene';
export function validateLemoCrtSpec(spec){
 const p=spec?.parameters;
 if(spec?.schema!=='LemoCrtReference/v1'||!validReferenceImage(spec.source)||!Number.isInteger(spec.timing?.durationFrames)||spec.timing.durationFrames<12||spec.timing.durationFrames>360||
  !p||!['scan','track','glow'].every(key=>Number.isFinite(p[key])&&p[key]>=0&&p[key]<=1)||typeof p.powerOn!=='boolean')throw Error('Invalid bundled Lemo CRT spec');return spec;
}
export function lemoCrtFilm({source,frames=90,width=960,height=540}){
 validateReferenceRaster(width,height);
 const fps=30,id='lemo-crt',scene=LEMO_CRT_SCENE,spec=validateLemoCrtSpec({id,schema:'LemoCrtReference/v1',source,parameters:{scan:.22,track:.24,glow:.32,powerOn:true},timing:{durationFrames:frames}});
 const shot={id:'crt',component:scene,durationFrames:frames,holdFrames:0,information:'LemoLab CRT tape and display simulation',action:'Reveal the input with CRT power-on and deterministic frame-driven tracking',handoff:'Stable phosphor image',transition:{type:'cut',frames:0},props:{}};
 const score={events:[],camera:[]};
 return {version:2,title:'Lemo / CRT',seed:'lemo-reference-crt-v1',fps,width,height,bpm:120,palette:{background:'#15141a',ink:'#eeeadf',accent:'#ff804a',muted:'#7f7b83'},shots:[shot],score,
  motionIR:{version:1,frameSpace:'global',fps,width,height,durationFrames:frames,shots:[{id:shot.id,startFrame:0,durationFrames:frames,scene}],entities:[{id,kind:'project-module',moduleId:LEMO_CRT_MODULE,space:'screen',shotIds:[shot.id],spec}],events:[{id:'lemo-crt-power-on',entityId:id,timeSpace:'global',startFrame:0,endFrame:frames-1,easing:'linear',action:{type:'projectConstruction',moduleId:LEMO_CRT_MODULE}}],sharedElements:[],score}};
}
