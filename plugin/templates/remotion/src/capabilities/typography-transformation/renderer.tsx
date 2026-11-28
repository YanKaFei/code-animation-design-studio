import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateTypography} from './runtime.mjs';
import {CapabilityCompositionScene} from '../composition/renderer';

function TypographyLayer({sample,spec,width,height}:{sample:any;spec:any;width:number;height:number}){
 const pointSize=Math.max(11,13*spec.layout.scale);
 return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{position:'absolute',inset:0,pointerEvents:'none'}} data-typography-role={sample.visualRole} data-carrier-glyph={sample.carrierGlyphId??''}>
  {sample.readingRegion&&<rect x={sample.readingRegion.rect[0]} y={sample.readingRegion.rect[1]} width={sample.readingRegion.rect[2]} height={sample.readingRegion.rect[3]} fill="none" stroke={spec.appearance.material} strokeWidth={1.5} strokeOpacity={sample.readingRegion.progress*.28} data-region-id={sample.readingRegion.id}/>}
  <g data-layer="glyph-outline-geometry" fill={spec.appearance.ink} fillRule="nonzero">
   {sample.glyphs.map((g:any)=><path key={g.id} d={g.path} transform={`translate(${g.x} ${g.y}) scale(${spec.layout.scale})`} opacity={g.opacity} data-glyph-id={g.id} data-glyph-role={g.role}/>)}
  </g>
  <g data-layer="moving-outline-material" fill={spec.appearance.material} fontFamily="IBM Plex Mono" fontSize={pointSize} textAnchor="middle" dominantBaseline="middle">
   {sample.points.map((p:any)=><text key={p.id} x={p.x} y={p.y} opacity={p.opacity} data-material-id={p.id}>{p.token}</text>)}
  </g>
 </svg>;
}

export const TypographyTransformationScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('Typography requires MotionIR');
 const global=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const entity=compiledMotionIR.entities.find((e:any)=>e.capability==='typography-transformation') as any;
 const phrase=compiledMotionIR.events.find((e:any)=>e.entityId===entity?.id) as any;
 const sample=evaluateTypography(entity.spec,phrase,global-phrase.startGlobalFrame,{width:film.width,height:film.height});
 return <div style={{width:film.width,height:film.height,background:entity.spec.appearance.background,position:'relative'}}><TypographyLayer sample={sample} spec={entity.spec} width={film.width} height={film.height}/></div>;
};

export const TypographyCompositionScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('Typography composition requires MotionIR');
 const global=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const entity=compiledMotionIR.entities.find((e:any)=>e.capability==='typography-transformation') as any;
 const phrase=compiledMotionIR.events.find((e:any)=>e.entityId===entity?.id) as any;
 const sample=evaluateTypography(entity.spec,phrase,global-phrase.startGlobalFrame,{width:film.width,height:film.height});
 return <div style={{width:film.width,height:film.height,position:'relative'}} data-typography-takeover-link={compiledMotionIR.typographyLinks?.[0]?.id??''}>
  <CapabilityCompositionScene shot={shot} film={film} compiledMotionIR={compiledMotionIR}/>
  <TypographyLayer sample={sample} spec={entity.spec} width={film.width} height={film.height}/>
 </div>;
};
