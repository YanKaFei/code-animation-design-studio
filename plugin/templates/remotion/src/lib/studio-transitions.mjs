// Normalized authored transitions; camera and shot timing remain owned by Remotion's timeline.
export const studioTransitionTypes=Object.freeze(['lens-reveal','pixel-relay','collage-panels','diagonal-wedge','soft-push','sheet-turn']);
const limit=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=limit(x);return x*x*(3-2*x);};
const fixed=x=>Math.round(x*10000)/10000;
const pct=x=>fixed(x)+'%';
/** @returns {{clip?:string;transform?:string;opacity?:number;filter?:string;strips?:{left:number;top:number;width:number;height:number}[]}} */
export function studioTransition(type,progress,width,height){
 if(!Number.isFinite(progress)||width<=0||height<=0||!studioTransitionTypes.includes(type))throw Error('Invalid studio transition');
 const p=smooth(progress);
 if(p===0)return {opacity:0};
 if(p===1)return {};
 switch(type){
  case 'lens-reveal':{
   const x=.38*width,y=.56*height,r=Math.hypot(Math.max(x,width-x),Math.max(y,height-y));
   return {clip:`circle(${fixed(r*p)}px at 38% 56%)`};
  }
  case 'diagonal-wedge': {
   const a=-23+123*p,b=123*p;return {clip:`polygon(0 0, ${pct(b)} 0, ${pct(a)} 100%, 0 100%)`};
  }
  case 'soft-push':return {transform:`translateX(${pct(51*(1-p))})`,opacity:.2+.8*p,filter:`blur(${fixed((1-p)**2*12)}px)`};
  // Reveal live incoming DOM through deterministic cell masks, no cloned video or custom clock.
  case 'pixel-relay':
  case 'collage-panels': {
   const cols=type==='pixel-relay'?12:3,rows=type==='pixel-relay'?6:2;
   const strips=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const phase=type==='pixel-relay'?.72*(x+2*y)/(cols+2*rows-3):.63*((x+y*cols)*5%(cols*rows))/(cols*rows-1);
    const q=smooth((p-phase)/(1-phase));if(q<=0)continue;
    strips.push({left:x/cols,top:y/rows,width:Math.min(1-x/cols,q/cols+.0006),height:1/rows+.0006});
   }
   return {strips};
  }
  case 'sheet-turn': // CSS-projected incoming plane; this is not a curved paper simulation.
   return {transform:`perspective(${fixed(width*1.45)}px) rotateY(${fixed(-86*(1-p))}deg)`,opacity:.54+.46*p};
 }
 return {};
}
