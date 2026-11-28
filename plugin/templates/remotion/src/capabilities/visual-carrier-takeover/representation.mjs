import {REPRESENTATIONS} from './grammar.mjs';
export function representationAt(step,p){
 const type=p<.5?step.fromRepresentation.type:step.toRepresentation.type;
 if(!REPRESENTATIONS.includes(type))throw Error('Unsupported RepresentationState '+type);
 return type;
}
