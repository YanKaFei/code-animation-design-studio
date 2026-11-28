import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateMaterialComposition} from './composition.mjs';
import {MaterialLayer} from './renderer';

export const TypographyMaterialCompositionScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('Three-capability material composition requires MotionIR');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const sample=evaluateMaterialComposition(compiledMotionIR,frame,{width:film.width,height:film.height,fps:film.fps});
 const materialSpec=(compiledMotionIR.entities.find((e:any)=>e.capability==='typography-material-field') as any)?.spec;
 const fieldSpec=(compiledMotionIR.entities.find((e:any)=>e.capability==='structured-information-field') as any)?.spec;
 const fa=fieldSpec.appearance;
 return <div style={{width:film.width,height:film.height,background:materialSpec.appearance.background,position:'relative'}} data-material-link={sample.materialLinkId} data-field-link={sample.capabilityLinkId} data-carrier-role={sample.carrier?.identity.role??'pre-handoff'}>
  <svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{position:'absolute',inset:0}}>
   <g data-layer="carrier-responsive-structured-lanes" fill="none" stroke={fa.secondary} strokeWidth={1.3} strokeOpacity={.2}>
    {sample.field.lanes.map((lane:any)=><g key={lane.id}>{lane.pathSegments?.map((segment:any)=><path key={segment.id} d={segment.points.map((p:number[],i:number)=>(i?'L ':'M ')+p[0]+' '+p[1]).join(' ')}/>)??(lane.pathPoints?<path d={lane.pathPoints.map((p:number[],i:number)=>(i?'L ':'M ')+p[0]+' '+p[1]).join(' ')}/>:null)}</g>)}
   </g>
   <g data-layer="structured-information-field" fontFamily={fa.fieldFont??'IBM Plex Mono'} fontSize={12} textAnchor="middle" dominantBaseline="middle" fill={fa.field}>
    {sample.field.glyphs.map((g:any)=><text key={g.id} x={g.x} y={g.y} opacity={g.alpha*.45} data-lane-id={g.laneId}>{g.token}</text>)}
   </g>
  </svg>
  <MaterialLayer sample={sample.material} spec={materialSpec} width={film.width} height={film.height}/>
 </div>;
};
