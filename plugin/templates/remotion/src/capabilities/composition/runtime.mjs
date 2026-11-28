import {evaluateStructuredField} from '../structured-information-field/runtime.mjs';
import {evaluateTakeover} from '../visual-carrier-takeover/runtime.mjs';
import {evaluateTemporalLayout} from '../structured-information-field/temporal-layout.mjs';

// Every sample is addressed by the canonical MotionIR global frame. The link
// names both capability entities and binds the field's reading region to the
// persistent carrier, including its held final state after the takeover event.
export function evaluateCapabilityComposition(compiled,globalFrame,{width,height,fps}){
 if(!Number.isInteger(globalFrame)||globalFrame<0||globalFrame>=compiled.ir.durationFrames)throw Error('Composition requires a canonical global frame');
 const link=compiled.capabilityLinks[0]??null;
 const source=compiled.entities.find(entity=>entity.capability==='visual-carrier-takeover')??null;
 const target=compiled.entities.find(entity=>entity.capability==='structured-information-field')??null;
 const sourceEvent=source?compiled.events.find(event=>event.entityId===source.id):null;
 const targetEvent=target?compiled.events.find(event=>event.entityId===target.id):null;
 if((source&&!sourceEvent)||(target&&!targetEvent)||(!source&&!target))throw Error('Compiled composition members missing');
 const sampleRaw=(frame)=>{
  const offset=sourceEvent?frame-sourceEvent.startGlobalFrame:-1;
  const rawTakeover=source&&sourceEvent&&offset>=0?evaluateTakeover(source.spec,sourceEvent,Math.min(offset,source.spec.timing.durationFrames-1),{width,height}):null;
  const ring=rawTakeover?.components?.find(part=>part.id==='carrier-ring');
  const titleItems=rawTakeover?.targetItems?.filter(item=>item.large&&item.opacity>.05).map(item=>({id:item.id,x:item.x,y:item.y,size:item.size,opacity:item.opacity}))??[];
  const rawBinding=link&&link.coupling?.enabled!==false&&rawTakeover?{carrierId:link.carrierId,anchorId:link.anchorId,center:rawTakeover.center,radius:rawTakeover.metrics.radius,role:rawTakeover.identity.role,velocity:rawTakeover.velocity,preferredDirection:source.spec.chainGate?.layout?.targetDirection??[1,0],carrierShape:ring?{radiusX:ring.radiusX??ring.radius,radiusY:ring.radiusY??ring.radius,strokeWidth:Math.max(2,ring.radius*.13),opacity:ring.opacity}:null,titleItems,coupling:link.coupling}:null;
  const rawField=target&&targetEvent?evaluateStructuredField(target.spec,targetEvent,frame,{width,height,fps,binding:rawBinding}):null;
  return {takeover:rawTakeover,binding:rawBinding,field:rawField};
 };
 const local=sourceEvent?globalFrame-sourceEvent.startGlobalFrame:-1;
 const current=sampleRaw(globalFrame),{takeover,binding}=current;
 const field=binding&&target&&sourceEvent?evaluateTemporalLayout({frame:globalFrame,startGlobalFrame:sourceEvent.startGlobalFrame,fieldStartGlobalFrame:targetEvent.startGlobalFrame,sourceDurationFrames:source.spec.timing.durationFrames,endGlobalFrame:compiled.ir.durationFrames-1,width,height,fps,spec:target.spec,sample:sampleRaw}):current.field;
 const capabilityCalls=[];
 if(field)capabilityCalls.push({id:target.id,phraseId:targetEvent.action.phraseId,eventId:targetEvent.id,globalFrame});
 if(takeover)capabilityCalls.push({id:source.id,phraseId:sourceEvent.action.phraseId,eventId:sourceEvent.id,globalFrame,held:local>=source.spec.timing.durationFrames});
 return {globalFrame,linkId:link?.id??null,couplingEnabled:!!binding,binding,field,takeover,capabilityCalls};
}
