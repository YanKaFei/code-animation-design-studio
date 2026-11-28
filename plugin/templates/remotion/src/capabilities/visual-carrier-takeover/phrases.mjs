const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function takeoverPhase(p,{heldSource=false,hardCut=false}={}){
 const sourceYield=heldSource?1:smooth((p-.24)/.42);
 const targetEmergence=smooth((p-.38)/.43);
 return {sourceYield,targetEmergence,fromWeight:hardCut?(p<.5?1:0):1-smooth((p-.38)/.28),toWeight:hardCut?(p<.5?0:1):smooth((p-.35)/.31)};
}
