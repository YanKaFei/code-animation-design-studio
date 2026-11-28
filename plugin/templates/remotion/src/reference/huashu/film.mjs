import {huashuTransitions} from './keys.mjs';
export const HUASHU_MODULE='reference-huashu-transition';
export const HUASHU_SCENE='HuashuReferenceTransitionScene';
export const validReferenceImage=x=>typeof x==='string'&&/^reference-inputs\/[A-Za-z0-9_-]+\.(?:png|jpg|jpeg|webp)$/i.test(x);
export function validateHuashuSpec(spec){
 if(spec?.schema!=='HuashuTransitionSpec/v1'||!huashuTransitions.includes(spec.effect)||![spec.from,spec.to].every(validReferenceImage)||spec.from===spec.to||
  !Number.isInteger(spec.timing?.durationFrames)||spec.timing.durationFrames<4||spec.timing.durationFrames>360)throw Error('Invalid packaged Huashu transition spec');
 return spec;
}
export function validateReferenceRaster(width,height){
 if(![width,height].every(x=>Number.isInteger(x)&&x>=240&&x<=1920&&x%2===0)||width*height>2073600)throw Error('Reference raster must be even, 240–1920 px per side and at most 2,073,600 pixels');
}
export function huashuTransitionFilm({effect,from,to,frames=48,width=960,height=540}){
 const fps=30,id='packaged-huashu-transition',scene=HUASHU_SCENE;
 validateReferenceRaster(width,height);
 const spec=validateHuashuSpec({id,schema:'HuashuTransitionSpec/v1',effect,from,to,timing:{durationFrames:frames}});
 const shot={id:'transition',component:scene,durationFrames:frames,holdFrames:0,information:'Reference transition '+effect,action:'Composite the two designated images at the requested global frame',handoff:'Reach the incoming image',transition:{type:'cut',frames:0},props:{}};
 const score={events:[],camera:[]};
 const motionIR={version:1,frameSpace:'global',fps,width,height,durationFrames:frames,shots:[{id:shot.id,startFrame:0,durationFrames:frames,scene}],entities:[{id,kind:'project-module',moduleId:HUASHU_MODULE,space:'screen',shotIds:[shot.id],spec}],events:[{id:'reference-composite',entityId:id,timeSpace:'global',startFrame:0,endFrame:frames-1,easing:'linear',action:{type:'projectConstruction',moduleId:HUASHU_MODULE}}],sharedElements:[],score};
 return {version:2,title:'Huashu reference / '+effect,seed:'huashu-reference-v1',fps,width,height,bpm:120,palette:{background:'#15141a',ink:'#eeeadf',accent:'#ff804a',muted:'#7f7b83'},shots:[shot],score,motionIR};
}
