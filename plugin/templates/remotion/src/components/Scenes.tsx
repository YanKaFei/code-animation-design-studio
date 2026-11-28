import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp, easeOut} from '../lib/timeline.mjs';
import type {ShotProps} from '../types';
import {VectorMotif} from './VectorMotif';

const enter=(f:number,fps:number,delay=0)=>spring({frame:f-delay,fps,config:{damping:22,stiffness:130,mass:.8}});
const Base:React.FC<ShotProps & {children:React.ReactNode; dark?:boolean}>=({shot,film,children,dark=false})=>{
  const p=film.palette,vertical=film.height>film.width;
  return <AbsoluteFill style={{background:dark?p.ink:p.background,color:dark?p.background:p.ink,padding:`${(film.safeArea??.07)*100}%`,fontFamily:'Archivo, "PingFang SC", "Microsoft YaHei", sans-serif'}}>
    <div data-role="eyebrow" style={{fontSize:vertical?film.width*.018:film.width*.012,letterSpacing:3,color:dark?p.background:p.muted,display:'flex',justifyContent:'space-between'}}><span>{shot.props.label??'FRAMECODE / STUDIO'}</span><span>{shot.props.chapter??''}</span></div>
    {children}
  </AbsoluteFill>;
};
export const Title:React.FC<ShotProps>=({shot,film})=>{
  const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig(),p=film.palette;
  const headline=String(shot.props.headline??film.title),vertical=height>width,base=vertical?width*.108:width*.08;
  const units=Array.from(headline).reduce((n,c)=>n+(/[\u0000-\u007f]/.test(c)?.56:1.03),0);
  const fs=Math.min(base,width*.62/Math.max(1,units));
  const reveal=enter(frame,fps,6),half=Math.min(width*.36,Math.max(width*.18,units*fs*.5+fs*.3));
  const spread=half*reveal;
  return <Base shot={shot} film={film}>
    <div style={{position:'absolute',left:'50%',top:'46%',width:0,height:0,fontWeight:700,fontSize:fs,whiteSpace:'nowrap'}}>
      <span style={{position:'absolute',transform:`translate(${-spread-fs*.7}px,-50%)`,color:p.accent,opacity:frame>=3?1:0}}>{'{'}</span>
      <div data-role="title" style={{position:'absolute',transform:'translate(-50%,-50%)',width:Math.max(0,spread*2-fs*.18),overflow:'hidden',textAlign:'center'}}><span style={{display:'inline-block',letterSpacing:interpolate(frame,[28,45],[0,2],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}}>{headline}</span></div>
      <span style={{position:'absolute',transform:`translate(${spread-fs*.15}px,-50%)`,color:p.accent,opacity:frame>=3?1:0}}>{'}'}</span>
    </div>
    <div data-role="body" style={{position:'absolute',left:'12%',right:'12%',top:'61%',textAlign:'center',fontSize:vertical?width*.039:width*.024,opacity:clamp((frame-22)/14),transform:`translateY(${(1-enter(frame,fps,18))*16}px)`}}>{shot.props.subhead}</div>
    <div style={{position:'absolute',left:'12%',right:'12%',bottom:'18%',height:2,background:p.muted,opacity:.25}}/>
    <div style={{position:'absolute',left:'12%',bottom:'12%',fontSize:width*.012,color:p.muted}}>{shot.props.footer??''}</div>
  </Base>;
};
export const CodeProof:React.FC<ShotProps>=({shot,film})=>{
  const f=useCurrentFrame(),{fps,width,height}=useVideoConfig(),vertical=height>width,p=film.palette;
  const lines=(shot.props.lines??['const frame = useCurrentFrame();','const angle = frame / fps * 90;','return <Vector angle={angle} />;']) as string[];
  const progress=enter(f,fps,8),codeWidth=vertical?width*.82:width*.57;
  return <Base shot={shot} film={film} dark>
    <div data-role="title" style={{fontSize:width*(vertical?.064:.047),fontWeight:700,marginTop:height*.035}}>{shot.props.headline}</div>
    <div style={{position:'absolute',left:'9%',top:vertical?'29%':'30%',width:codeWidth,border:`1px solid ${p.muted}`,padding:width*.024,transform:`translateY(${(1-progress)*32}px)`,opacity:progress}}>
      <div style={{fontSize:width*.014,color:p.muted,marginBottom:width*.018}}>● ● ●　{shot.props.filename??'Motion.tsx'}</div>
      {lines.map((line,i)=><div key={i} data-role="code" style={{fontFamily:'monospace',fontSize:width*(vertical?.021:.018),lineHeight:1.85,whiteSpace:'pre-wrap',overflowWrap:'anywhere',opacity:clamp((f-10-i*9)/7),color:i===1?p.accent:p.background}}><span style={{color:p.muted,marginRight:width*.013}}>{i+1}</span>{line}</div>)}
    </div>
    <div style={{position:'absolute',left:vertical?'32%':'76%',top:vertical?'58%':'45%',transform:`scale(${progress})`}}><VectorMotif kind="spin" frame={f} fps={fps} color={p.accent} size={width*(vertical?.32:.115)} id={shot.id}/></div>
    <div data-role="body" style={{position:'absolute',left:'9%',bottom:vertical?'23%':'17%',fontSize:width*(vertical?.032:.018),color:p.background,maxWidth:'82%'}}>{shot.props.subhead}</div>
  </Base>;
};
export const Vector:React.FC<ShotProps>=({shot,film})=>{
  const f=useCurrentFrame(),{fps,width,height}=useVideoConfig(),vertical=height>width,p=film.palette;
  const kinds=(shot.props.motifs??['dots','bars','spin']) as ('dots'|'bars'|'spin')[];
  return <Base shot={shot} film={film}>
    <div data-role="title" style={{marginTop:height*.07,fontSize:width*(vertical?.064:.06),fontWeight:700}}>{shot.props.headline}</div>
    <div style={{position:'absolute',left:'10%',right:'10%',top:vertical?'28%':'43%',display:'flex',flexDirection:vertical?'column':'row',alignItems:'center',justifyContent:'space-between',gap:height*.05}}>{kinds.map((kind,i)=><div key={i} style={{width:vertical?'100%':'28%',display:'flex',flexDirection:vertical?'row':'column',alignItems:'center',gap:width*.025,opacity:enter(f,fps,7+i*6),transform:`translateY(${(1-enter(f,fps,7+i*6))*20}px)`}}><div style={{height:width*(vertical?.16:.12),display:'flex',alignItems:'center',justifyContent:'center'}}><VectorMotif kind={kind} frame={f} fps={fps} color={p.accent} size={width*(vertical?.16:.115)} id={shot.id+'-'+i}/></div><span data-role="body" style={{fontSize:width*(vertical?.028:.017),color:p.muted}}>{shot.props.labels?.[i]??kind}</span></div>)}</div>
    <div data-role="body" style={{position:'absolute',left:'10%',right:'10%',bottom:'19%',fontSize:width*(vertical?.032:.021)}}>{shot.props.subhead}</div>
  </Base>;
};
export const Timeline:React.FC<ShotProps>=({shot,film})=>{
  const f=useCurrentFrame(),{fps,width,height}=useVideoConfig(),vertical=height>width,p=film.palette;
  const blocks=(shot.props.blocks??[{label:'提出',weight:3},{label:'验证',weight:5},{label:'揭示',weight:2},{label:'停留',weight:4}]) as {label:string;weight:number}[];
  const total=blocks.reduce((sum,b)=>sum+b.weight,0),progress=easeOut((f-8)/(fps*1.6));
  let left=0;
  return <Base shot={shot} film={film}>
    <div data-role="title" style={{fontSize:width*(vertical?.064:.055),fontWeight:700,marginTop:height*.08}}>{shot.props.headline}</div>
    <div style={{position:'absolute',left:'10%',right:'10%',top:'41%',height:height*.21}}>
      <div style={{display:'flex',height:'70%',gap:width*.005}}>{blocks.map((b,i)=>{const start=left;left+=b.weight;return <div key={i} style={{flex:b.weight,background:i%2===0?p.accent:p.ink,color:p.background,padding:width*.014,transform:`scaleX(${clamp((progress-start/total)*total/b.weight)})`,transformOrigin:'left',display:'flex',alignItems:'center',fontSize:width*(vertical?.023:.02)}}><span data-role="body">{b.label}</span></div>})}</div>
      <div style={{position:'absolute',top:-height*.025,bottom:0,left:`${progress*100}%`,width:2,background:p.ink}}/>
      <div style={{marginTop:height*.02,fontSize:width*.015,color:p.muted}}>{shot.props.note??'时间用于阅读、动作与结果。'}</div>
    </div>
    <div data-role="body" style={{position:'absolute',left:'10%',right:'10%',bottom:'21%',fontSize:width*(vertical?.035:.021)}}>{shot.props.subhead}</div>
  </Base>;
};
export const Diagram:React.FC<ShotProps>=({shot,film})=>{
  const f=useCurrentFrame(),{fps,width,height}=useVideoConfig(),p=film.palette;
  const nodes=(shot.props.nodes??['输入','关系','结果']) as string[],progress=enter(f,fps,8),n=nodes.length;
  return <Base shot={shot} film={film}>
    <div data-role="title" style={{fontSize:Math.min(width*.055,height*.065),fontWeight:700,marginTop:height*.07}}>{shot.props.headline}</div>
    <svg style={{position:'absolute',left:'10%',top:'34%',width:'80%',height:'32%'}} viewBox="0 0 1000 300">
      {nodes.slice(0,-1).map((_,i)=><path key={i} d={`M${100+i*800/Math.max(1,n-1)} 150 H${100+(i+1)*800/Math.max(1,n-1)}`} stroke={p.muted} strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={1-clamp((f-i*8)/35)}/>)}
      {nodes.map((v,i)=>{const x=n===1?500:100+i*800/(n-1);return <g key={i} opacity={clamp((f-8-i*8)/15)}><circle cx={x} cy={150} r={64} fill={i===n-1?p.accent:p.ink}/><text x={x} y={160} textAnchor="middle" fill={p.background} fontSize={26}>{v}</text></g>})}
    </svg>
    <div data-role="body" style={{position:'absolute',left:'10%',right:'10%',bottom:'21%',fontSize:width*(height>width?.033:.021),opacity:progress}}>{shot.props.subhead}</div>
  </Base>;
};
