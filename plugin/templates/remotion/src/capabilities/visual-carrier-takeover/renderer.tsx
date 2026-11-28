import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateTakeover} from './runtime.mjs';
import {SVGRepresentation} from './renderer-adapters/svg';
export const VisualCarrierTakeoverScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const local=useCurrentFrame(),global=localToGlobalFrame(localFrame(local),shot).value;
 const phrase=compiledMotionIR?.events.find((e:any)=>e.action?.phraseId==='TAKE_OVER_STATE'&&e.startGlobalFrame<=global&&global<=e.endGlobalFrame);
 if(!phrase)return <svg width={film.width} height={film.height}/>;
 const spec=(compiledMotionIR!.entities.find((e:any)=>e.id===phrase.entityId) as any).spec;
 const mode=(shot.props as any)?.diagnostic??'none';
 const s=evaluateTakeover(spec,phrase,global-phrase.startGlobalFrame,{width:film.width,height:film.height},mode);
 const a=spec.appearance,carrierSize=Math.min(film.width,film.height)*(.078+s.phase*.09);
 return <svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{background:a.background}} data-capability="visual-carrier-takeover" data-carrier-id={s.identity.id} data-visual-role={s.identity.role} data-representation={s.identity.representation} data-state={s.identity.state} data-phrase="TAKE_OVER_STATE">
  <g data-layer="source-state" fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle" fill={a.source}>
   {s.sourceItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.large?film.height*.11:film.height*.026*item.scale}>{item.text}</text>)}
  </g>
  <g data-layer="carrier" data-owner={s.identity.id} fill={a.carrier} fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle">
   {s.carrierItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.size}>{item.text}</text>)}
   {'components' in s ? s.components.map((part:any)=><g key={part.id} data-source-part={part.id} data-target-part={part.targetPartId} opacity={part.opacity} filter={`brightness(${part.brightness})`}>
    {part.radiusX?<ellipse cx={part.x} cy={part.y} rx={part.radiusX} ry={part.radiusY} fill={part.color} fillOpacity={1-part.ringness*.9}/>:<circle cx={part.x} cy={part.y} r={part.radius} fill={part.color} fillOpacity={1-part.ringness*.9}/>}
    {part.ringness>0&&(part.radiusX?<ellipse cx={part.x} cy={part.y} rx={part.radiusX} ry={part.radiusY} fill="none" stroke={part.color} strokeWidth={Math.max(2,part.radius*.13)} strokeOpacity={part.ringness}/>:<circle cx={part.x} cy={part.y} r={part.radius} fill="none" stroke={part.color} strokeWidth={Math.max(2,part.radius*.13)} strokeOpacity={part.ringness}/>)}
   </g>) : <>
    <SVGRepresentation type={s.render.from} cx={s.center[0]} cy={s.center[1]} weight={s.fromWeight} color={a.carrier} size={carrierSize} text={spec.carrier.symbol??'+'}/>
    <SVGRepresentation type={s.render.to} cx={s.center[0]} cy={s.center[1]} weight={s.toWeight} color={a.target} size={carrierSize} text={spec.carrier.symbol??'+'}/>
   </>}
  </g>
  <g data-layer="target-state" data-generated-by={s.identity.id} fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle" fill={a.target}>
   {s.targetItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.size}>{item.text}</text>)}
  </g>
  {!(shot.props as any)?.hideLabels&&<g fill={a.secondary} fontFamily="IBM Plex Mono" fontSize={12} opacity={.7}><text x={24} y={28}>{spec.design.label}</text><text x={24} y={film.height-20}>{s.identity.role.toUpperCase()} / {s.identity.representation}</text></g>}
 </svg>;
};
