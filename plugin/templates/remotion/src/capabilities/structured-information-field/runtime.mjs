import {validateSpec} from './schema.mjs';
import {phraseState} from './phrases.mjs';
import {layoutField} from './layout.mjs';
export function evaluateStructuredField(spec,compiledPhrase,globalFrame,{width,height,fps,binding=undefined}){
 validateSpec(spec);
 if(compiledPhrase.action?.type!=='motionPhrase'||compiledPhrase.action.phraseId!=='MAKE_ROOM_FOR_ANCHOR'||compiledPhrase.entityId!==spec.id)throw Error('Compiled MotionIR phrase required');
 if(!Number.isInteger(globalFrame)||globalFrame<compiledPhrase.startGlobalFrame||globalFrame>compiledPhrase.endGlobalFrame)throw Error('Global frame outside phrase');
 const relativeFrame=globalFrame-compiledPhrase.startGlobalFrame;
 const duration=compiledPhrase.endGlobalFrame-compiledPhrase.startGlobalFrame;
 if(spec.timing.durationFrames!==duration+1)throw Error('Spec duration and MotionIR phrase differ');
 if(binding&&(!Array.isArray(binding.center)||binding.center.length!==2||!binding.center.every(Number.isFinite)||!Number.isFinite(binding.radius)||binding.radius<0||!spec.anchors.some(anchor=>anchor.id===binding.anchorId)))throw Error('Invalid carrier-to-field anchor binding');
 return layoutField(spec,phraseState(relativeFrame/duration,spec),{width,height,fps,relativeFrame,binding});
}
