import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../types';
import {localFrame,localToGlobalFrame} from '../lib/time-model.mjs';
import {evaluateStructuredField} from '../capabilities/structured-information-field/runtime.mjs';
import {evaluateTakeover} from '../capabilities/visual-carrier-takeover/runtime.mjs';
import {SVGRepresentation} from '../capabilities/visual-carrier-takeover/renderer-adapters/svg';
import {evaluateMaterialField} from '../capabilities/typography-material-field/runtime.mjs';
import {MaterialLayer} from '../capabilities/typography-material-field/renderer';
import {SpatialStageScene} from '../capabilities/spatial-stage/renderer';

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x)};
const entity=(compiled:any,id:string)=>compiled.entities.find((e:any)=>e.capability===id);
const phrase=(compiled:any,id:string)=>compiled.events.find((e:any)=>e.entityId===id);

/** VisualState controls layer priority. Each visible material is evaluated by its registered capability and compiled MotionIR phrase. */
export const DirectorDiversityScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR||!(compiledMotionIR.ir as any)?.directorDiversityPlan)throw Error('DirectorDiversityScene requires compiled MotionIR DirectorDiversityPlan');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value,plan=(compiledMotionIR.ir as any).directorDiversityPlan;
 const state=plan.visualStates.find((s:any)=>frame>=s.startFrame&&frame<s.endFrame);
 if(!state)throw Error('Director state missing at global frame');
 const mode=(shot.props as any)?.directorDiversityAblation??'full';
 const material=entity(compiledMotionIR,'typography-material-field');
 const field=entity(compiledMotionIR,'structured-information-field');
 const carrier=entity(compiledMotionIR,'visual-carrier-takeover');
 const spatial=entity(compiledMotionIR,'spatial-stage');
 const local=frame-state.startFrame,span=state.endFrame-state.startFrame;
 const p=plan.palette,hero=state.textRole==='hero',surface=state.textRole==='surface';
 const fieldStrong=/field-dominant|field-reflow/.test(state.mainVisual);
 const supportField=state.mainVisual==='field-reflow'?plan.compositionPlan.supportFieldVisibility:null;
 const priority=mode!=='noPriority',fieldOpacity=supportField?.opacity??(fieldStrong?.74:priority?Math.min(.28,plan.visualPriority.backgroundCeiling):.67);
 const carrierEvent=carrier&&phrase(compiledMotionIR,carrier.id),carrierOn=carrierEvent&&frame>=carrierEvent.startGlobalFrame&&frame<=carrierEvent.endGlobalFrame;
 const takeover:any=carrierOn?evaluateTakeover(carrier.spec,carrierEvent,frame-carrierEvent.startGlobalFrame,{width:film.width,height:film.height}):null;
 const fieldEvent=field&&phrase(compiledMotionIR,field.id);
 const binding=takeover&&compiledMotionIR.capabilityLinks?.length?{anchorId:'anchor-0',center:takeover.center,radius:Math.max(80,Math.min(film.width,film.height)*(.13+takeover.phase*.12))}:undefined;
 const fieldSample=field?evaluateStructuredField(field.spec,fieldEvent,frame,{width:film.width,height:film.height,fps:film.fps,binding} as any):null;
 const materialSample=material?evaluateMaterialField(material.spec,compiledMotionIR.events.filter((e:any)=>e.entityId===material.id),frame,{width:film.width,height:film.height}):null;
 const spatialOn=spatial&&state.cameraNecessary&&state.mainVisual!=='negative-space-first';
 const materialOn=material&&(/material|type-dominant/.test(state.mainVisual)||state.textRole==='material'||state.textRole==='hero');
 const glyphStride=supportField?.glyphStride??(fieldStrong?3:priority?9:3);
 const heroBegin=state.readableWindow?.startFrame??state.startFrame;
 const handoff=plan.compositionPlan.materialTitleHandoff;
 const materialLed=handoff?.mode==='material-led'&&material&&hero&&handoff.sourceEntityId===material.id;
 const titleIn=materialLed?
  smooth((frame-Math.max(heroBegin,handoff.startFrame))/Math.max(1,handoff.endFrame-handoff.startFrame)):
  smooth((frame-heroBegin)/Math.max(7,Math.min(16,span*.17)));
 const anchor=plan.compositionPlan.heroAnchor;
 const chars=[...plan.title].length,heroTarget=Math.max(...(plan.visualPriority.heroShare??[.35,.6]));
 const safeWidth=film.width*2*Math.min(anchor[0]-.06,.94-anchor[0]);
 const heroFont=priority?Math.min(film.height*heroTarget*.78,safeWidth/Math.max(1,chars*.92)):Math.min(105,safeWidth/(chars*1.5));
 return <div style={{position:'relative',width:film.width,height:film.height,overflow:'hidden',background:p.background}}
  data-director-state={state.id} data-director-main-visual={state.mainVisual} data-director-mode={mode} data-capability-usage={plan.capabilityUsage.join(',')}>
  {spatialOn&&<div style={{position:'absolute',inset:0}}><SpatialStageScene shot={shot} film={film} compiledMotionIR={compiledMotionIR}/></div>}
  {fieldSample&&<svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
   <g fill={p.muted} fontFamily="IBM Plex Mono, monospace" fontSize={fieldStrong?16:12} textAnchor="middle" dominantBaseline="middle">
    {fieldSample.glyphs.filter((_:any,i:number)=>i%glyphStride===0).map((g:any)=><text key={g.id} x={g.x} y={g.y} opacity={g.alpha*fieldOpacity} data-glyph-id={g.id}>{g.token}</text>)}
   </g>
   {fieldStrong&&fieldSample.lanes.map((lane:any)=><g key={lane.id} fill="none" stroke={p.secondary} strokeOpacity={supportField?.laneOpacity??.15} strokeWidth={1.1}>
    {lane.pathSegments?.map((seg:any)=><path key={seg.id} d={seg.points.map((q:number[],i:number)=>(i?'L ':'M ')+q[0]+' '+q[1]).join(' ')}/>)}</g>)}
  </svg>}
  {materialOn&&<MaterialLayer sample={materialSample} spec={material.spec} width={film.width} height={film.height}/>}
  {takeover&&state.mainVisual==='carrier-dominant'&&<svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{position:'absolute',inset:0}}>
   <g fill={p.accent} fontFamily="IBM Plex Mono" textAnchor="middle" dominantBaseline="middle">
    {takeover.carrierItems.map((item:any)=><text key={item.id} x={item.x} y={item.y} opacity={item.opacity} fontSize={item.size}>{item.text}</text>)}
    {takeover.components?.map((part:any)=><g key={part.id} opacity={part.opacity}>{part.radiusX?<ellipse cx={part.x} cy={part.y} rx={part.radiusX} ry={part.radiusY} fill="none" stroke={part.color} strokeWidth={Math.max(2,part.radiusX*.09)}/>:<circle cx={part.x} cy={part.y} r={part.radius} fill="none" stroke={part.color} strokeWidth={Math.max(2,part.radius*.09)}/>}</g>)}
    {!takeover.components&&<><SVGRepresentation type={takeover.render.from} cx={takeover.center[0]} cy={takeover.center[1]} weight={takeover.fromWeight} color={p.accent} size={film.height*.17} text={carrier.spec.carrier.symbol}/><SVGRepresentation type={takeover.render.to} cx={takeover.center[0]} cy={takeover.center[1]} weight={takeover.toWeight} color={p.accent} size={film.height*.17} text={carrier.spec.carrier.symbol}/></>}
   </g>
  </svg>}
  {hero&&<svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
   <text x={anchor[0]*film.width} y={anchor[1]*film.height} fill={p.ink} opacity={titleIn} fontFamily={plan.font+', sans-serif'} fontWeight={850}
    fontSize={heroFont} letterSpacing={priority?heroFont*.006:0} textAnchor="middle" dominantBaseline="middle" stroke={p.background}
    strokeWidth={priority?heroFont*.055:0} paintOrder="stroke" data-first-reading-target={plan.title}>{plan.title}</text>
  </svg>}
  {surface&&<div data-reading-target={plan.title} style={{position:'absolute',right:film.width*.08,bottom:film.height*.08,color:p.muted,fontFamily:'monospace',fontSize:17,letterSpacing:3,opacity:.55}}>{plan.theme}</div>}
 </div>;
};
