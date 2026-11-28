import {PHRASE_ID} from './grammar.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
export function phraseState(progress,spec){
 const u=clamp(progress),openingEnd=.15+.55*spec.motion.opening;
 const opening=smooth((u-.10)/(openingEnd-.10)),anticipation=smooth((u-.03)/.17);
 const entryStart=openingEnd-.055,entryEnd=Math.min(.91,entryStart+.19+spec.motion.stagger*.5);
 const entry=smooth((u-entryStart)/(entryEnd-entryStart));
 return {id:PHRASE_ID,progress:u,fieldContinuation:1,anticipation,laneReorganization:opening,readingSpaceGrowth:opening,anchorEntrance:entry,supportStabilization:smooth((u-entryEnd)/Math.max(.07,1-entryEnd)),redistribution:smooth((u-.83)/.17),entryStart,entryEnd};
}
