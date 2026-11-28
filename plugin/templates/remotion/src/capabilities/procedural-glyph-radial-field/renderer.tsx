import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateRadialField} from './runtime.mjs';
export const ProceduralGlyphRadialFieldScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('ProceduralGlyphRadialField requires MotionIR');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const phrase=compiledMotionIR.events.find((e:any)=>e.action?.phraseId==='LANES_TO_RADIAL'&&e.startGlobalFrame<=frame&&frame<=e.endGlobalFrame) as any;
 if(!phrase)return <svg width={film.width} height={film.height} style={{background:film.palette.background}}/>;
 const spec=(compiledMotionIR.entities.find((e:any)=>e.id===phrase.entityId) as any)?.spec;
 const sample=evaluateRadialField(spec,frame,{width:film.width,height:film.height},phrase.startGlobalFrame);
 const a=spec.appearance,r=sample.readingRegion;
 return <svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{background:a.background,overflow:'hidden'}} data-capability={spec.capability} data-global-frame={frame}>
  <g fontFamily="IBM Plex Mono" fontWeight="700" fontSize={sample.glyphSize} dominantBaseline="middle" textAnchor="middle">
   {sample.glyphs.map((g:any)=><text key={g.id} x={g.x} y={g.y} fill={g.clusterId===spec.clusters[0].id?a.accent:a.field} opacity={g.alpha*(.62+.35*sample.build)} data-glyph-id={g.id} data-arm-id={g.armId} data-material-identity={g.materialIdentity??''} data-phase={sample.phase}>{g.token}</text>)}
  </g>
  <g textAnchor="middle" dominantBaseline="middle" fill={a.reading} fontFamily={a.readingScript==='cjk'?'ZCOOL QingKe HuangYou':'Archivo'} fontWeight="700">
   <text x={r.center[0]*film.width} y={r.center[1]*film.height} fontSize={Math.min(r.rect[3]*.7,r.rect[2]*.23)} opacity={Math.max(0,Math.min(1,(sample.build-.42)*2.5))*(1-sample.release)} data-role="readingTarget">{r.text}</text>
  </g>
 </svg>;
};
