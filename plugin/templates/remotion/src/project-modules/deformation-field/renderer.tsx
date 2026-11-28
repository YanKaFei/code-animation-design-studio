import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {evaluateDeformationField} from './runtime.mjs';
import type {ShotProps} from '../../types';

export const DeformationFieldScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const frame=shot.from+useCurrentFrame(),{width,height}=useVideoConfig();
 const entity:any=compiledMotionIR?.entities.find((e:any)=>e.kind==='project-module'&&e.moduleId==='deformation-field-v1'&&e.shotIds.includes(shot.id));
 const event:any=compiledMotionIR?.events.find((e:any)=>e.entityId===entity?.id&&e.action?.type==='projectConstruction');
 if(!entity||!event||frame<event.startGlobalFrame||frame>event.endGlobalFrame)throw Error('Deformation field requires owned MotionIR phrase');
 const s:any=entity.spec,field=evaluateDeformationField(s,frame,{width,height});
 const path=(points:any[])=>points.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
 return <AbsoluteFill style={{background:s.palette.background}}><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
  {field.lanes.map((l:any,j:number)=><path key={l.id} d={path(l.points)} fill="none" stroke={j%3===0?s.palette.accent:s.palette.muted} strokeWidth={j%3===0?1.5:0.8} opacity={j%3===0?.7:.35}/>)}
  {field.glyphs.map((g:any)=><text key={g.id} x={g.x} y={g.y} textAnchor="middle" dominantBaseline="central" fontFamily="IBM Plex Mono, monospace" fontSize={s.glyphSize??15} fontWeight="700" fill={g.energy>.25?s.palette.accent:s.palette.ink} opacity={.56+Math.min(.4,g.energy*.5)}>{g.token}</text>)}
  <path d={`M ${field.center.x-8} ${field.center.y} h 16 M ${field.center.x} ${field.center.y-8} v 16`} stroke={s.palette.accent} strokeWidth="1.4" opacity={field.state==='ORDER'?.2:.7}/>
 </svg></AbsoluteFill>;
};
