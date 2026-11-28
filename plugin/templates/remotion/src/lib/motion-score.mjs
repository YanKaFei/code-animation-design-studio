import {globalToLocalFrame,globalFrame} from './time-model.mjs';
// Shared frame clock for glyphs, virtual camera, transitions, review and audio.
export const clamp01 = x => Math.max(0, Math.min(1, x));
export const hash01 = (n, seed=0) => {const x=Math.sin(n*127.1+seed*311.7)*43758.5453;return x-Math.floor(x);};
export const seedNumber = value => Array.from(String(value)).reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0);
export const phase = (frame,start,end) => clamp01((frame-start)/Math.max(1,end-start));
export const ease = (p,type='smooth') => type==='linear'?p:type==='in'?p*p*p:type==='out'?1-(1-p)**3:p*p*(3-2*p);
export function track(frame,keys,type='smooth') {
  if(!keys.length)throw Error('Track requires keyframes');
  if(frame<=keys[0][0])return keys[0][1];
  for(let i=1;i<keys.length;i++)if(frame<=keys[i][0]){
    const p=ease(phase(frame,keys[i-1][0],keys[i][0]),type);
    return keys[i-1][1]+(keys[i][1]-keys[i-1][1])*p;
  }
  return keys.at(-1)[1];
}
export const envelope=(frame,start,peak,end)=>frame<=peak?phase(frame,start,peak):1-phase(frame,peak,end);
export function glyphState(frame,index,{at=0,duration=20,stagger=2,effect='assemble',seed=0}={}) {
  const p=phase(frame,at+index*stagger,at+index*stagger+duration),q=1-ease(p,'out');
  if(p===1)return {x:0,y:0,rotate:0,scaleX:1,scaleY:1,opacity:1,progress:1};
  const sign=hash01(index+2,seed)>.5?1:-1;
  const squash=effect==='elastic'?Math.sin(p*Math.PI*3)*Math.exp(-p*4)*(1-p):0;
  return {x:effect==='split'?sign*q*180:effect==='scatter'?(hash01(index+7,seed)-.5)*q*850:0,
    y:effect==='ribbon'?Math.sin(index*.9+frame*.12)*q*80:sign*q*(effect==='scatter'?220:70),
    rotate:effect==='scatter'?sign*q*105:effect==='split'?sign*q*16:0,
    scaleX:1+squash*.65,scaleY:1-squash*.32,opacity:clamp01(p*4),progress:p};
}
export function validateScore(score,duration) {
  if(score==null)return;
  if(!score||!Array.isArray(score.events)||!Array.isArray(score.camera))throw Error('score requires events and camera arrays');
  const ids=new Set();
  for(const event of score.events){
    if(!event.id||ids.has(event.id))throw Error('Score event IDs must be unique');ids.add(event.id);
    for(const key of ['start','peak','end'])if(!Number.isInteger(event[key]))throw Error('Score event frames must be integers');
    if(event.start<0||event.start>event.peak||event.peak>event.end||event.end>=duration)throw Error('Score event outside film or unordered');
    if(!['hit','rise','tick','release'].includes(event.sound))throw Error('Unknown score sound');
  }
  let previous=-1;
  for(const key of score.camera){
    if(!Number.isInteger(key.frame)||key.frame<0||key.frame>=duration||key.frame<=previous)throw Error('Camera keyframes must increase within film');
    for(const property of ['x','y','scale','roll'])if(!Number.isFinite(key[property]))throw Error('Camera keyframes require finite '+property);
    if(key.scale<=0||key.scale>12)throw Error('Camera scale must be positive and <=12');previous=key.frame;
  }
}
export function cameraState(frame,keys){
  const sample=key=>track(frame,keys.map(k=>[k.frame,k[key]]));
  return keys.length?{x:sample('x'),y:sample('y'),scale:sample('scale'),roll:sample('roll')}:{x:0,y:0,scale:1,roll:0};
}
export function scoreProbes(film){
  const offset=Math.round(film.fps*.12),duration=film.shots.reduce((n,s)=>n+s.durationFrames-s.transition.frames,0);
  return (film.score?.events??[]).flatMap(e=>[
    {id:e.id,role:'motion-start',frame:e.start},
    {id:e.id,role:'motion-peak',frame:e.peak},
    {id:e.id,role:'motion-after',frame:Math.min(duration-1,e.peak+offset)},
    {id:e.id,role:'motion-settled',frame:e.end}
  ]);
}
export const eventFrame=(score,id,part='peak',fallback=0)=>score?.events.find(e=>e.id===id)?.[part]??fallback;

// Public score boundary requires GlobalFrame; cameraState remains a legacy numeric evaluator.
export function scoreCameraAt(frame,score){if((frame?.space!=='global'||!Number.isFinite(frame.value)))throw Error('Score requires global time');return cameraState(frame.value,score?.camera??[]);}
/** @param {{part?:string,fallbackLocal?:import('./time-model.mjs').LocalFrame}} options */
export function scoreCueLocalFrame(score,id,shot,options={}){
 const {part='peak',fallbackLocal}=options;
 const event=score?.events.find(e=>e.id===id);
 if(event)return globalToLocalFrame(globalFrame(event[part]),shot);
 if(fallbackLocal?.space!=='local')throw Error('Missing cue requires an explicit local fallback');
 return fallbackLocal;
}
