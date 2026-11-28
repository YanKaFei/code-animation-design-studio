import {VISUAL_ROLES} from './grammar.mjs';
import {representationAt} from './representation.mjs';
export function roleAt(step,p){
 if(!VISUAL_ROLES.includes(step.roleTransition.from)||!VISUAL_ROLES.includes(step.roleTransition.to))throw Error('Unknown VisualRole');
 return p<.18?step.roleTransition.from:p<.43?'hero':p<.79?'transitionCarrier':step.roleTransition.to;
}
export function carrierIdentityAt(spec,step,p){return {id:spec.carrier.id,representation:representationAt(step,p),role:roleAt(step,p),state:p<.58?step.fromStateId:step.toStateId,ownership:spec.carrier.ownership,provenance:spec.carrier.provenance};}
