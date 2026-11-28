import {evaluateMaterialField} from './runtime.mjs';
import {evaluateTakeover} from '../visual-carrier-takeover/runtime.mjs';
import {evaluateStructuredField} from '../structured-information-field/runtime.mjs';
import {evaluateTemporalLayout} from '../structured-information-field/temporal-layout.mjs';

export function evaluateMaterialComposition(compiled,globalFrame,{width,height,fps}){
 if(!Number.isInteger(globalFrame)||globalFrame<0||globalFrame>=compiled.ir.durationFrames)throw Error('Material composition requires global frame');
 const materialEntity=compiled.entities.find(e=>e.capability==='typography-material-field');
 const carrierEntity=compiled.entities.find(e=>e.capability==='visual-carrier-takeover');
 const fieldEntity=compiled.entities.find(e=>e.capability==='structured-information-field');
 const materialPhrases=compiled.events.filter(e=>e.entityId===materialEntity.id).sort((a,b)=>a.startGlobalFrame-b.startGlobalFrame);
 const carrierPhrase=compiled.events.find(e=>e.entityId===carrierEntity.id);
 const fieldPhrase=compiled.events.find(e=>e.entityId===fieldEntity.id);
 const link=compiled.capabilityLinks.find(l=>l.sourceEntityId===carrierEntity.id);
 const lineageLink=compiled.materialLinks.find(l=>l.materialEntityId===materialEntity.id);
 if(!link||!lineageLink)throw Error('Compiled material and layout links required');
 const sampleRaw=frame=>{
  const local=frame-carrierPhrase.startGlobalFrame;
  const carrier=local>=0?evaluateTakeover(carrierEntity.spec,carrierPhrase,Math.min(local,carrierEntity.spec.timing.durationFrames-1),{width,height}):null;
  const ring=carrier?.components?.find(p=>p.id==='carrier-ring');
  const binding=carrier&&link.coupling?.enabled!==false?{carrierId:link.carrierId,anchorId:link.anchorId,center:carrier.center,radius:carrier.metrics.radius,role:carrier.identity.role,velocity:carrier.velocity,preferredDirection:carrierEntity.spec.chainGate.layout.targetDirection,carrierShape:ring?{radiusX:ring.radiusX??ring.radius,radiusY:ring.radiusY??ring.radius,strokeWidth:Math.max(2,ring.radius*.13),opacity:ring.opacity}:null,titleItems:[],coupling:link.coupling}:null;
  const field=evaluateStructuredField(fieldEntity.spec,fieldPhrase,frame,{width,height,fps,binding});
  return {carrier,binding,field};
 };
 const raw=sampleRaw(globalFrame);
 const field=raw.binding?evaluateTemporalLayout({frame:globalFrame,startGlobalFrame:carrierPhrase.startGlobalFrame,fieldStartGlobalFrame:fieldPhrase.startGlobalFrame,sourceDurationFrames:carrierEntity.spec.timing.durationFrames,endGlobalFrame:compiled.ir.durationFrames-1,width,height,fps,spec:fieldEntity.spec,sample:sampleRaw}):raw.field;
 const unbound=evaluateStructuredField(fieldEntity.spec,fieldPhrase,globalFrame,{width,height,fps});
 const sampleCount=Math.min(36,field.glyphs.length,unbound.glyphs.length);
 const shift=[0,0];
 for(let i=0;i<sampleCount;i++){shift[0]+=field.glyphs[i].x-unbound.glyphs[i].x;shift[1]+=field.glyphs[i].y-unbound.glyphs[i].y;}
 shift[0]/=Math.max(1,sampleCount);shift[1]/=Math.max(1,sampleCount);
 const material=evaluateMaterialField(materialEntity.spec,materialPhrases,globalFrame,{width,height},{carrier:raw.carrier,fieldShift:shift});
 const handoff={
  visualRole:{material:material.materials.some(m=>m.role==='carrierMaterial')?'carrierMaterial':material.phase,carrier:raw.carrier?.identity.role??null,field:field.roles},
  carrierIdentity:raw.carrier?.identity??null,
  materialLineage:{sourceGlyphId:lineageLink.materialGlyphId,materialIds:material.materials.filter(m=>m.macroGlyphId===lineageLink.materialGlyphId).map(m=>m.id)},
  motionState:raw.carrier?{position:raw.carrier.center,velocity:raw.carrier.velocity,scale:raw.carrier.scale,scaleVelocity:raw.carrier.scaleVelocity,spatialOrigin:raw.carrier.spatialOrigin}:null,
  layoutRegion:field.region,
  applied:{carrierBinding:raw.binding!==null,fieldShift:shift}
 };
 return {globalFrame,material,carrier:raw.carrier,field,binding:raw.binding,fieldShift:shift,materialLinkId:lineageLink.id,capabilityLinkId:link.id,handoff};
}
