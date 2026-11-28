import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateStructuredField} from './runtime.mjs';
export const StructuredInformationFieldScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const local=useCurrentFrame(),global=localToGlobalFrame(localFrame(local),shot).value;
 const phrase=compiledMotionIR?.events.find((e:any)=>e.action?.type==='motionPhrase'&&e.startGlobalFrame<=global&&global<=e.endGlobalFrame);
 if(!phrase)return <svg width={film.width} height={film.height} style={{background:film.palette.background}}/>;
 const spec=(compiledMotionIR!.entities.find((e:any)=>e.id===phrase.entityId) as any)?.spec;
 const scene=evaluateStructuredField(spec,phrase,global,{width:film.width,height:film.height,fps:film.fps});
 const a=spec.appearance,slot=film.width/(65/spec.lanes.spacing);
 const glyphSize=Math.max(10,Math.min(film.height/Math.max(6,spec.lanes.count)*.49,slot*.9));
 return <svg width={film.width} height={film.height} viewBox={`0 0 ${film.width} ${film.height}`} style={{background:a.background}} data-capability="structured-information-field" data-phrase={phrase.action.phraseId}>
  {a.showRules&&scene.lanes.map((lane:any)=><line key={lane.id} x1={film.width*.045} x2={film.width*.955} y1={lane.baseline} y2={lane.baseline} stroke={a.secondary} strokeOpacity={.09*(1-.5*scene.phase.anchorEntrance)}/>)}
  <g fontFamily={a.fieldFont??'IBM Plex Mono'} fontSize={glyphSize} textAnchor="middle" dominantBaseline="middle" fill={a.field}>
   {scene.glyphs.map((g:any)=><text key={g.id} x={g.x} y={g.y} opacity={g.alpha*.86} data-role={g.role}>{g.token}</text>)}
  </g>
  <g fontFamily={a.fieldFont??'IBM Plex Mono'} fontSize={glyphSize*.9} textAnchor="middle" dominantBaseline="middle" fill={a.accent}>
   {scene.clusters.map((c:any)=><text key={c.id} x={c.x} y={c.y} opacity={c.alpha*.9} data-role={c.role}>{c.text}</text>)}
  </g>
  {a.showRules&&scene.phase.readingSpaceGrowth>.05&&[0,2].map((i:number)=>{const [x0,y0,x1,y1]=scene.region.rect,x=i===0?x0:x1,sign=i===0?1:-1,m=film.height*.028;return <g key={i} stroke={a.accent} strokeOpacity={.3*scene.phase.readingSpaceGrowth} strokeWidth="2"><path d={`M ${x} ${y0} h ${sign*m}`}/><path d={`M ${x} ${y1} h ${sign*m}`}/></g>})}
  <g fontFamily={a.anchorFont??'ZCOOL QingKe HuangYou'} textAnchor="middle" dominantBaseline="middle" fill={a.anchor}>
   {scene.anchors.map((word:any,i:number)=><g key={word.id}><text x={word.x} y={word.y} fontSize={word.fontSize} opacity={word.alpha} data-role={word.role}>{word.text}</text>{a.showRules&&i===scene.anchors.length-1&&<line x1={word.x-Math.min(word.width,film.width*.62)*word.alpha/2} x2={word.x+Math.min(word.width,film.width*.62)*word.alpha/2} y1={word.y+word.height*.69} y2={word.y+word.height*.69} stroke={a.accent} strokeWidth={Math.max(1,film.height*.004)} strokeOpacity={word.alpha*.72}/>}</g>)}
  </g>
 </svg>;
};
