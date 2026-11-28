import {smooth} from './phrases.mjs';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const roleWeight={support:.08,hero:.46,transitionCarrier:.88,generator:1,fieldAnchor:1,anchor:1};
export function couplingActive(binding){return binding?.coupling?.mode==='directed-lane-reflow'&&binding.coupling.enabled===true;}
export function carrierDirection(binding){
 const raw=Math.abs(binding.velocity?.[0]??0)>1?(binding.velocity[0]):(binding.preferredDirection?.[0]??1);
 return raw<0?-1:1;
}
export function laneWarpAt(x,baseline,binding,{width,height}){
 if(!couplingActive(binding))return 0;
 const [cx,cy]=binding.center,radius=binding.radius,gain=(roleWeight[binding.role]??.5)*binding.coupling.strength;
 const rx=radius*1.65+width*.065,ry=radius*.85+height*.11;
 const horizontal=smooth(1-Math.abs(x-cx)/rx),vertical=smooth(1-Math.abs(baseline-cy)/ry);
 const side=baseline<=cy?-1:1;
 return side*height*.19*gain*horizontal*vertical;
}
export function relocateToSupportBand(x,rect,binding,width){
 const [x0,,x1]=rect,dir=carrierDirection(binding),u=clamp((x-x0)/Math.max(1,x1-x0));
 const distance=width*binding.coupling.supportBand;
 return dir>0?x1+16+u*distance:x0-16-u*distance;
}
export function directionalDrift(x,baseline,binding,ctx){
 if(!couplingActive(binding))return 0;
 const [cx,cy]=binding.center,rx=binding.radius*1.6+ctx.width*.07,ry=binding.radius+ctx.height*.12;
 const influence=smooth(1-Math.abs(x-cx)/rx)*smooth(1-Math.abs(baseline-cy)/ry);
 return carrierDirection(binding)*ctx.width*.038*influence*(roleWeight[binding.role]??.5)*binding.coupling.strength;
}
