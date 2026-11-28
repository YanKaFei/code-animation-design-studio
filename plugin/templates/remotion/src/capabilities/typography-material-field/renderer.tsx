import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateMaterialField} from './runtime.mjs';

export function MaterialLayer({sample,spec,width,height,ablation='full'}:{sample:any;spec:any;width:number;height:number;ablation?:string}){
 const t=spec.timing,f=sample.globalFrame;
 const outlineIn=Math.max(0,Math.min(1,(f-t.sourceEnd)/(t.assemblyEnd-t.sourceEnd)));
 const outlineOut=1-Math.max(0,Math.min(1,(f-(t.holdEnd+1))/(t.durationFrames-1-t.holdEnd)));
 const outlineOpacity=(ablation==='crossfade'||ablation==='normalTitle')?outlineIn*outlineOut:0;
 const titleShift=ablation==='normalTitle'?(1-outlineIn)*height*.16:0;
 const titleScale=ablation==='normalTitle'?.76+.24*outlineIn:1;
 const size=spec.appearance.microSize??Math.max(10,Math.min(17,12*spec.macro.scale));
 return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{position:'absolute',inset:0,pointerEvents:'none'}} data-material-phrase={sample.activePhrase} data-material-phase={sample.phase} data-material-count={sample.materialCount}>
  {outlineOpacity>0&&<g data-layer="ablation-independent-full-title" fill={spec.appearance.macro} fillRule="nonzero" opacity={outlineOpacity} transform={`translate(0 ${titleShift})`}>
   {spec.geometry.glyphs.map((g:any)=><path key={g.id} d={g.path} transform={`translate(${width*spec.macro.anchor[0]+(g.x-spec.geometry.width*.5)*spec.macro.scale} ${height*spec.macro.anchor[1]+g.y*spec.macro.scale}) scale(${spec.macro.scale*titleScale})`}/>)}
  </g>}
  <g data-layer="persistent-micro-character-material" fontFamily={spec.appearance.microFont??'IBM Plex Mono'} fontSize={size} textAnchor="middle" dominantBaseline="middle">
   {sample.extraMaterials?.map((m:any)=><text key={m.id} x={m.x} y={m.y} opacity={m.opacity} fill={m.role==='macroReadingStructure'?spec.appearance.macro:spec.appearance.source} data-material-id={m.id}>{m.token}</text>)}
   {sample.materials.map((m:any)=><text key={m.id} x={m.x} y={m.y} opacity={m.opacity} fill={m.role==='carrierMaterial'?spec.appearance.carrier:m.role==='fieldStructure'?spec.appearance.field:m.role==='macroReadingStructure'||m.role==='strokeMaterial'?spec.appearance.macro:spec.appearance.source} data-material-id={m.id} data-macro-glyph={m.macroGlyphId} data-source-lane={m.sourceLaneId} data-final-lane={m.finalLaneId} data-role={m.role}>{m.token}</text>)}
  </g>
 </svg>;
}

export const TypographyMaterialFieldScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('TypographyMaterialField requires MotionIR');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const entity=compiledMotionIR.entities.find((e:any)=>e.capability==='typography-material-field') as any;
 const phrases=compiledMotionIR.events.filter((e:any)=>e.entityId===entity?.id).sort((a:any,b:any)=>a.startGlobalFrame-b.startGlobalFrame);
 const spec=entity.spec,ablation=(shot.props as any)?.ablation??'full';
 const sample=evaluateMaterialField(spec,phrases,frame,{width:film.width,height:film.height},{ablation});
 return <div style={{width:film.width,height:film.height,background:spec.appearance.background,position:'relative'}}><MaterialLayer sample={sample} spec={spec} width={film.width} height={film.height} ablation={ablation}/></div>;
};
