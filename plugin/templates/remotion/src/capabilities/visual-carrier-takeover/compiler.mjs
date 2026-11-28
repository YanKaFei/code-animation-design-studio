import {validateSpec} from './schema.mjs';
import {CAPABILITY_ID,PHRASE_ID} from './grammar.mjs';
export function createTakeoverFilm(spec,{title='Visual Carrier Takeover',width=960,height=540,fps=24}={}){
 validateSpec(spec);
 const durationFrames=spec.timing.durationFrames;
 const action={type:'motionPhrase',phraseId:PHRASE_ID};
 if(spec.chainGate)action.phraseLinks=[structuredClone(spec.chainGate.link)];
 const film={version:2,title,seed:String(spec.seed),fps,width,height,bpm:120,palette:{background:spec.appearance.background,ink:spec.appearance.carrier,accent:spec.appearance.target,muted:spec.appearance.source},shots:[{id:'takeover-shot',component:'VisualCarrierTakeoverScene',durationFrames,holdFrames:Math.min(24,Math.floor(durationFrames*.2)),information:'Carrier acquires ownership of the composition',action:PHRASE_ID,handoff:'Target state emerges from the carrier',transition:{type:'cut',frames:0},props:{}}],motionIR:{version:1,frameSpace:'global',fps,width,height,durationFrames,shots:[{id:'takeover-shot',startFrame:0,durationFrames,scene:'VisualCarrierTakeoverScene'}],entities:[{id:spec.id,kind:'capability',capability:CAPABILITY_ID,space:'screen',shotIds:['takeover-shot'],spec}],events:[{id:'phrase-'+spec.id,entityId:spec.id,timeSpace:'global',startFrame:0,endFrame:durationFrames-1,easing:'linear',action}],sharedElements:[]}};
 return film;
}
