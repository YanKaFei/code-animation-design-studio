import {validateSpec as validateField} from '../structured-information-field/schema.mjs';
import {validateSpec as validateTakeover} from '../visual-carrier-takeover/schema.mjs';
import {compileMotionIR} from '../../lib/motion-ir.mjs';

export function createCapabilityCompositionFilm(fieldSpec,takeoverSpec,{title='Capability Composition',width=1920,height=1080,fps=30,takeoverStartFrame=40}={}){
 validateField(fieldSpec);validateTakeover(takeoverSpec);
 const durationFrames=fieldSpec.timing.durationFrames,carrierEnd=takeoverStartFrame+takeoverSpec.timing.durationFrames-1;
 if(!Number.isInteger(takeoverStartFrame)||takeoverStartFrame<0||carrierEnd>=durationFrames)throw Error('Takeover event must fit within the field event');
 const shotId='composition-shot',carrierId=takeoverSpec.carrier.id,anchorId=fieldSpec.anchors[0].id;
 const film={version:2,title,seed:String(fieldSpec.seed),fps,width,height,bpm:120,palette:{background:fieldSpec.appearance.background,ink:fieldSpec.appearance.anchor,accent:takeoverSpec.appearance.carrier,muted:fieldSpec.appearance.field},shots:[{id:shotId,component:'CapabilityCompositionScene',durationFrames,holdFrames:Math.ceil(fps*.8),information:'The shared carrier reorganizes the information field, then generates a new reading state',action:'MAKE_ROOM_FOR_ANCHOR + TAKE_OVER_STATE',handoff:'Carrier drives the same reading anchor',transition:{type:'cut',frames:0},props:{}}],motionIR:{version:1,frameSpace:'global',fps,width,height,durationFrames,shots:[{id:shotId,startFrame:0,durationFrames,scene:'CapabilityCompositionScene'}],entities:[{id:fieldSpec.id,kind:'capability',capability:'structured-information-field',space:'screen',shotIds:[shotId],spec:fieldSpec},{id:takeoverSpec.id,kind:'capability',capability:'visual-carrier-takeover',space:'screen',shotIds:[shotId],spec:takeoverSpec}],events:[{id:'phrase-'+fieldSpec.id,entityId:fieldSpec.id,timeSpace:'global',startFrame:0,endFrame:durationFrames-1,easing:'linear',action:{type:'motionPhrase',phraseId:'MAKE_ROOM_FOR_ANCHOR'}},{id:'phrase-'+takeoverSpec.id,entityId:takeoverSpec.id,timeSpace:'global',startFrame:takeoverStartFrame,endFrame:carrierEnd,easing:'linear',action:{type:'motionPhrase',phraseId:'TAKE_OVER_STATE',phraseLinks:[structuredClone(takeoverSpec.chainGate.link)]}}],sharedElements:[],capabilityLinks:[{id:'carrier-to-reading-anchor',shotId,sourceEntityId:takeoverSpec.id,targetEntityId:fieldSpec.id,carrierId,anchorId,mode:'carrier-drives-reading-space',startFrame:takeoverStartFrame,endFrame:durationFrames-1}]}};
 compileMotionIR(film.motionIR,film);
 return film;
}
