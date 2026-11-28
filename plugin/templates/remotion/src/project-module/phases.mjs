/** Nested MotionIR windows share the construction event's global frame clock. */
export function validateConstructionPhases(phases,duration,requiredIds){
 if(!Array.isArray(phases)||!phases.length)throw Error('Construction phases must be a nonempty array');
 const byId=new Map();
 for(const phase of phases){
  const {id,startFrame,endFrame,easing,after}=phase??{};
  if(typeof id!=='string'||!(/^[a-z][a-z0-9-]{0,63}$/).test(id)||byId.has(id)||
   !Number.isSafeInteger(startFrame)||!Number.isSafeInteger(endFrame)||startFrame<0||endFrame<=startFrame||endFrame>=duration||
   !['linear','smooth'].includes(easing)||!Array.isArray(after)||new Set(after).size!==after.length)
   throw Error('Invalid construction phase: '+id);
  byId.set(id,phase);
 }
 if(requiredIds&&(byId.size!==requiredIds.length||requiredIds.some(id=>!byId.has(id))))throw Error('Construction phases must cover exactly the routed custom mechanisms');
 for(const phase of phases){
  for(const parentId of phase.after){
   // A consumer can start on the last frame of its predecessor: both sample progress 1/0 there.
   const parent=byId.get(parentId);
   if(!parent||parent.endFrame>phase.startFrame)throw Error('Construction phase dependency must finish before its consumer: '+phase.id);
  }
 }
 return phases;
}
export function projectMotionContext(base,event,globalFrame){
 const phases=Object.fromEntries((event.action.phases??[]).map(p=>{
  const fraction=Math.min(1,Math.max(0,(globalFrame-p.startFrame)/(p.endFrame-p.startFrame)));
  return [p.id,{state:globalFrame<p.startFrame?'before':globalFrame>p.endFrame?'after':'active',
   progress:p.easing==='smooth'?fraction*fraction*(3-2*fraction):fraction,startFrame:p.startFrame,endFrame:p.endFrame}];
 }));
 return {...base,phases,musicBindings:event.action.musicBindings??[]};
}
