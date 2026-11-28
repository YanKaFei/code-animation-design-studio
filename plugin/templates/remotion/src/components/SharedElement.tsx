import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {Film} from '../types';
import type {CompiledMotionIR} from '../lib/motion-ir.mjs';
import {sampleMotionIR} from '../lib/motion-ir.mjs';
import {globalFrame} from '../lib/time-model.mjs';
// One full-film owner: no copy is mounted inside either Sequence.
export const SharedElementLayer:React.FC<{film:Film;compiled:CompiledMotionIR}>=({film,compiled})=>{
 const frame=globalFrame(useCurrentFrame()),sample=sampleMotionIR(compiled,frame),c=sample.camera;
 return <svg data-role="shared-element-layer" width={film.width} height={film.height} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
  <g transform={`translate(${film.width/2} ${film.height/2}) rotate(${c.roll}) scale(${c.scale}) translate(${-film.width/2-c.x} ${-film.height/2-c.y})`}>
   {sample.activeEntities.map((e:any)=>{const clip=`portal-${e.entityId}`;return <g key={e.entityId} data-entity-id={e.entityId} data-entity-role={e.role} opacity={e.opacity} transform={`translate(${e.x} ${e.y}) rotate(${e.rotation}) scale(${e.scale})`}>
    <defs><clipPath id={clip}><circle r={e.radius}/></clipPath></defs>
    {e.role==='portal'?<g clipPath={`url(#${clip})`} data-role="portal-content"><rect x={-e.radius} y={-e.radius} width={e.radius*2} height={e.radius*2} fill="#183249"/>{Array.from({length:9},(_,i)=><path key={i} d={`M ${-e.radius} ${(i-4)*22} H ${e.radius} M ${(i-4)*22} ${-e.radius} V ${e.radius}`} stroke="#6ba8ce" strokeWidth={.7}/>)}<text textAnchor="middle" y="5" fill="#ffffff" fontSize="10" fontFamily="IBM Plex Mono">SHOT B / SAME ENTITY</text></g>:<circle r={e.radius} fill="#183249"/>}
    <circle data-role="entity-outline" r={e.radius} fill="none" stroke={e.color} strokeWidth={e.strokeWidth/e.scale}/>
   </g>})}
  </g>
 </svg>;
};
