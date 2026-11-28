import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateCapabilityComposition} from './runtime.mjs';

export const CapabilityCompositionScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const local=useCurrentFrame(),global=localToGlobalFrame(localFrame(local),shot).value;
 if(!compiledMotionIR)throw Error('Capability composition requires compiled MotionIR');
 const sample=evaluateCapabilityComposition(compiledMotionIR,global,{width:film.width,height:film.height,fps:film.fps});
 const fieldSpec=(compiledMotionIR.entities.find((entity:any)=>entity.capability==='structured-information-field') as any)?.spec;
 const takeoverSpec=(compiledMotionIR.entities.find((entity:any)=>entity.capability==='visual-carrier-takeover') as any)?.spec;
 const {field,takeover}=sample,fa=fieldSpec?.appearance,ta=takeoverSpec?.appearance;
 const background=fa?.background??ta?.background??film.palette.background;
 const glyphSize=fieldSpec?Math.max(11,Math.min(film.height/Math.max(6,fieldSpec.lanes.count)*.49,film.width/(65/fieldSpec.lanes.spacing)*.9)):0;
 return <svg width={film.width} height={film.height} viewBox={'0 0 '+film.width+' '+film.height} data-capability-composition={sample.capabilityCalls.map((call:any)=>call.phraseId).join('+')} data-link-id={sample.linkId??''} data-coupling-enabled={sample.couplingEnabled} data-carrier-id={sample.binding?.carrierId??''} data-anchor-id={sample.binding?.anchorId??''} data-visual-role={sample.binding?.role??'field'} style={{background}}>
  {field&&fa&&<>
   {fa.showRules&&field.lanes.map((lane:any)=>lane.pathSegments?<g key={lane.id} data-lane-role={lane.role}>{lane.pathSegments.map((segment:any)=><path key={segment.id} d={segment.points.map((point:number[],i:number)=>(i?'L ':'M ')+point[0]+' '+point[1]).join(' ')} fill="none" stroke={fa.secondary} strokeOpacity={.24} strokeWidth={1.6}/>)}</g>:lane.pathPoints?<path key={lane.id} d={lane.pathPoints.map((point:number[],i:number)=>(i?'L ':'M ')+point[0]+' '+point[1]).join(' ')} fill="none" stroke={lane.role==='supportStructure'?fa.accent:fa.secondary} strokeOpacity={lane.role==='supportStructure'?.24:.11} strokeWidth={lane.role==='supportStructure'?2.5:1} data-lane-role={lane.role}/>:<line key={lane.id} x1={film.width*.045} x2={film.width*.955} y1={lane.baseline} y2={lane.baseline} stroke={fa.secondary} strokeOpacity={.08*(1-.5*field.phase.anchorEntrance)}/>)}
   <g data-layer="structured-field" fontFamily={fa.fieldFont??'IBM Plex Mono'} fontSize={glyphSize} textAnchor="middle" dominantBaseline="middle">
    {field.glyphs.map((g:any)=><text key={g.id} x={g.x} y={g.y} fontSize={g.fontSize??glyphSize} fill={g.role==='supportStructure'?fa.accent:fa.field} opacity={g.alpha*.86} data-role={g.role}>{g.token}</text>)}
   </g>
   <g data-layer="field-clusters" fontFamily={fa.fieldFont??'IBM Plex Mono'} fontSize={glyphSize*.9} textAnchor="middle" dominantBaseline="middle" fill={fa.accent}>
    {field.clusters.map((c:any)=><text key={c.id} x={c.x} y={c.y} opacity={c.alpha*.84}>{c.text}</text>)}
   </g>
   {!takeoverSpec&&<g data-layer="field-reading-target" fontFamily={fa.anchorFont??'IBM Plex Mono'} textAnchor="middle" dominantBaseline="middle" fill={fa.anchor}>
    {field.anchors.map((word:any)=><text key={word.id} x={word.x} y={word.y} fontSize={word.fontSize} opacity={word.alpha}>{word.text}</text>)}
   </g>}
  </>}
  {takeover&&ta&&<>
   {!fieldSpec&&<g data-layer="takeover-source" fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle" fill={ta.source}>
    {takeover.sourceItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.large?film.height*.11:film.height*.026*item.scale}>{item.text}</text>)}
   </g>}
   <g data-layer="persistent-carrier" data-owner={takeover.identity.id} fill={ta.carrier} fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle">
    {takeover.carrierItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.size}>{item.text}</text>)}
    {'components' in takeover&&takeover.components.map((part:any)=><g key={part.id} data-source-part={part.id} data-target-part={part.targetPartId} opacity={part.opacity}>
     {part.radiusX?<ellipse cx={part.x} cy={part.y} rx={part.radiusX} ry={part.radiusY} fill={part.color} fillOpacity={1-part.ringness*.9}/>:<circle cx={part.x} cy={part.y} r={part.radius} fill={part.color} fillOpacity={1-part.ringness*.9}/>}
     {part.ringness>0&&(part.radiusX?<ellipse cx={part.x} cy={part.y} rx={part.radiusX} ry={part.radiusY} fill="none" stroke={part.color} strokeWidth={Math.max(2,part.radius*.13)} strokeOpacity={part.ringness}/>:<circle cx={part.x} cy={part.y} r={part.radius} fill="none" stroke={part.color} strokeWidth={Math.max(2,part.radius*.13)} strokeOpacity={part.ringness}/>)}
    </g>)}
   </g>
   <g data-layer="carrier-generated-target" data-generated-by={takeover.identity.id} fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle" fill={ta.target}>
    {takeover.targetItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.size}>{item.text}</text>)}
   </g>
  </>}
 </svg>;
};
