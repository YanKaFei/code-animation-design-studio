import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import {evaluateHingedFold} from './runtime.mjs';
import type {ShotProps} from '../../types';
export const ProjectConstructionScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
  const local=useCurrentFrame(),{width,height}=useVideoConfig(),frame=shot.from+local;
  const entity:any=compiledMotionIR?.entities.find((e:any)=>e.kind==='project-module'&&e.shotIds.includes(shot.id));
  if(!entity)throw Error('Project construction requires owned MotionIR entity');
  const s:any=entity.spec,field=evaluateHingedFold(s,frame,{width,height});
  const byId=new Map(field.panels.map(p=>[p.id,p]));
  return <AbsoluteFill style={{background:s.palette.background}}><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
    {field.drawOrder.map(id=>{const p:any=byId.get(id)!;const points=p.screenCorners.map((v:any)=>`${v.x},${v.y}`).join(' ');const a=p.screenCorners[3],b=p.screenCorners[2],c=p.screenCorners[0];
      const lx=b.x-a.x,ly=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y;
      return <g key={p.id} data-panel-id={p.id}>
        <polygon points={points} fill={p.index%2?s.palette.faceAlternate:s.palette.face} stroke={s.palette.ink} strokeWidth="2"/>
        <path d={`M ${a.x} ${a.y} L ${c.x} ${c.y}`} stroke={s.palette.accent} strokeWidth="4"/>
        <g transform={`matrix(${lx} ${ly} ${vx} ${vy} ${a.x} ${a.y})`}>
          <line x1="0.08" y1="0.5" x2="0.92" y2="0.5" stroke={s.palette.ink} strokeWidth="0.006"/>
          {[.18,.36,.64,.82].map(k=><line key={k} x1={k} y1="0.39" x2={k} y2="0.61" stroke={s.palette.muted} strokeWidth="0.005"/>)}
          <text x="0.5" y="0.3" textAnchor="middle" fontSize="0.16" fontFamily={s.font??'IBM Plex Mono, monospace'} fontWeight="700" fill={s.palette.ink}>{p.token}</text>
          <text x="0.5" y="0.78" textAnchor="middle" fontSize="0.07" fontFamily="IBM Plex Mono, monospace" fill={s.palette.muted}>{String(p.index+1).padStart(2,'0')}</text>
        </g>
      </g>})}
    <text x={width*.055} y={height*.10} fill={s.palette.muted} fontFamily="IBM Plex Mono, monospace" fontSize={Math.round(width*.012)} letterSpacing="3">{s.caption}</text>
    <text x={width*.055} y={height*.9} fill={s.palette.accent} fontFamily="IBM Plex Mono, monospace" fontSize={Math.round(width*.010)} letterSpacing="2">{field.progress<.08?'LINEAR':field.progress>.92?'SPATIAL ADJACENCY':'HINGE TRANSFORMATION'}</text>
  </svg></AbsoluteFill>;
};
