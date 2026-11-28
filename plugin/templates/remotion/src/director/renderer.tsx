import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../types';
import {localFrame,localToGlobalFrame} from '../lib/time-model.mjs';
import {evaluateMaterialComposition} from '../capabilities/typography-material-field/composition.mjs';
import {SpatialStageCompositionScene} from '../capabilities/spatial-stage/renderer';

const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{const q=clamp(x);return q*q*(3-2*q)};

/** The state graph controls attention and layer ownership; positions themselves come from registered capability runtimes. */
export const MotionDirectorScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR?.ir?.directorPlan)throw Error('MotionDirectorScene requires compiled MotionIR DirectorPlan');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const plan=(compiledMotionIR.ir as any).directorPlan,stateIndex=plan.visualStates.findIndex((s:any)=>frame>=s.startFrame&&frame<s.endFrame);
 if(stateIndex<0)throw Error('Director state does not cover global frame');
 const state=plan.visualStates[stateIndex],mode=(shot.props as any)?.directorAblation??'full';
 const sample=evaluateMaterialComposition(compiledMotionIR,frame,{width:film.width,height:film.height,fps:film.fps});
 const materialSpec=(compiledMotionIR.entities.find((e:any)=>e.capability==='typography-material-field') as any)?.spec;
 const b2=plan.visualStates[2].startFrame,b3=plan.visualStates[3].startFrame;
 const fieldOn=mode==='serial'?stateIndex===0||stateIndex===3:true;
 const spatialOn=mode==='serial'?stateIndex===2:frame>=b2;
 const materialOn=mode==='serial'?stateIndex===1:frame<b2;
 const fieldOpacity=mode==='serial'?.65:stateIndex===0?.57:stateIndex===1?.24:stateIndex===2?.27:.47;
 const glyphEvery=stateIndex===0?3:stateIndex===1?7:stateIndex===2?8:4;
 const titleIn=smooth((frame-(b3-13))/26),showTitle=stateIndex===3||frame>=b3-13;
 const target=sample.field.anchors[0];
 const sourceSample=frame>=b2&&mode!=='noHandoff'?{...sample.material,materials:[]} : sample.material;
 const stageShot={...shot,props:{...shot.props,spatialAblation:mode==='noHandoff'?'noHandoff':'full'}};
 const titleFont=/[\u2e80-\u9fff]/u.test(plan.targetText)?'PingFang SC, sans-serif':'Arial, sans-serif';
 return <div style={{position:'relative',width:film.width,height:film.height,overflow:'hidden',background:plan.palette.background}}
  data-director-state={state.id} data-director-visual-role={state.dominantElement} data-director-mode={mode}
  data-carrier-id={sample.carrier?.identity?.id??'pre-carrier'} data-field-region={sample.field.region.id}>
  {spatialOn&&<SpatialStageCompositionScene shot={stageShot as any} film={film} compiledMotionIR={compiledMotionIR}/>}
  {materialOn&&<svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
   <g fontFamily={materialSpec.appearance.microFont} fontSize={materialSpec.appearance.microSize} textAnchor="middle" dominantBaseline="middle">
    {sourceSample.materials.map((m:any)=><text key={m.id} x={m.x} y={m.y} fill={m.role==='macroReadingStructure'||m.role==='strokeMaterial'?plan.palette.ink:plan.palette.field} opacity={m.opacity} data-material-id={m.id}>{m.token}</text>)}
   </g>
  </svg>}
  {fieldOn&&<svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{position:'absolute',inset:0,pointerEvents:'none'}}>
   <g fill="none" stroke={plan.palette.secondary} strokeWidth={stateIndex===0?1.3:1.8} strokeOpacity={fieldOpacity*.58}>
    {sample.field.lanes.map((lane:any)=><g key={lane.id}>{lane.pathSegments?.map((segment:any)=><path key={segment.id} d={segment.points.map((p:number[],i:number)=>(i?'L ':'M ')+p[0]+' '+p[1]).join(' ')}/>)??(lane.pathPoints?<path d={lane.pathPoints.map((p:number[],i:number)=>(i?'L ':'M ')+p[0]+' '+p[1]).join(' ')}/>:null)}</g>)}
   </g>
   <g fill={plan.palette.field} fontFamily="IBM Plex Mono, monospace" fontSize={stateIndex===0?15:12} textAnchor="middle" dominantBaseline="middle">
    {sample.field.glyphs.filter((_:any,i:number)=>i%glyphEvery===0).map((g:any)=><text key={g.id} x={g.x} y={g.y} opacity={g.alpha*fieldOpacity} data-glyph-id={g.id} data-lane-id={g.laneId}>{g.token}</text>)}
   </g>
   {showTitle&&<g opacity={titleIn}>
    <text x={target.x} y={target.y} fill={plan.palette.ink} fontFamily={titleFont} fontWeight={800}
     fontSize={Math.min(target.fontSize,plan.targetText.length>4?103:135)} textAnchor="middle" dominantBaseline="middle"
     stroke={plan.palette.background} strokeWidth={7} paintOrder="stroke">{plan.targetText}</text>
    <path d={`M ${target.x-target.width*.47} ${target.y+target.fontSize*.7} L ${target.x+target.width*.47} ${target.y+target.fontSize*.7}`}
     stroke={plan.palette.accent} strokeWidth={5}/>
   </g>}
  </svg>}
 </div>;
};
