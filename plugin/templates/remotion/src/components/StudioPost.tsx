import React from 'react';
import {AbsoluteFill} from 'remotion';
import {studioPostControls} from '../lib/studio-post.mjs';
import type {StudioPostSpec} from '../types';

export const StudioPost:React.FC<{id:string;finish:StudioPostSpec;children:React.ReactNode}>=({id,finish,children})=>{
 const p=studioPostControls(finish),tag='studio-finish-'+id;
 const channels=p.channelShift>0;
 const channel=(index:number)=>Array.from({length:20},(_,i)=>(i===(index*5+index)||i===18)?1:0).join(' ');
 const lumaAlpha='0 0 0 0 0   0 0 0 0 0   0 0 0 0 0   .78 2.48 .25 0 -2.45';
 const color=channels?'rgb':'SourceGraphic';
 return <AbsoluteFill>
  {(channels||p.bloom>0||p.halation>0)&&<svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true"><defs>
   <filter id={tag} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
    {channels&&<>
     <feColorMatrix in="SourceGraphic" values={channel(0)} result="red"/>
     <feColorMatrix in="SourceGraphic" values={channel(1)} result="green"/>
     <feColorMatrix in="SourceGraphic" values={channel(2)} result="blue"/>
     <feOffset in="red" dx={p.channelShift} result="redshift"/>
     <feOffset in="blue" dx={-p.channelShift} result="blueshift"/>
     <feBlend in="redshift" in2="green" mode="screen" result="rg"/>
     <feBlend in="rg" in2="blueshift" mode="screen" result="rgb"/>
    </>}
    {(p.bloom>0||p.halation>0)&&<><feColorMatrix in={color} values={lumaAlpha} result="highlight"/><feGaussianBlur in="highlight" stdDeviation={p.radius} result="spread"/></>}
    {p.bloom>0&&<><feFlood floodColor="#fcf8ef" floodOpacity={p.bloom} result="bloomTint"/><feComposite in="bloomTint" in2="spread" operator="in" result="bloom"/><feBlend in={color} in2="bloom" mode="screen" result="withBloom"/></>}
    {p.halation>0&&<><feGaussianBlur in="highlight" stdDeviation={p.radius*1.9} result="redSpread"/>
     <feComposite in="redSpread" in2="highlight" operator="out" result="haloOnly"/>
     <feFlood floodColor="#eb6439" floodOpacity={p.halation} result="redTint"/><feComposite in="redTint" in2="haloOnly" operator="in" result="halation"/>
     <feBlend in={p.bloom>0?'withBloom':color} in2="halation" mode="screen" result="withHalation"/></>}
   </filter></defs></svg>}
  <AbsoluteFill style={{filter:channels||p.bloom>0||p.halation>0?`url(#${tag})`:undefined}}>{children}</AbsoluteFill>
  {p.grain>0&&<svg width="100%" height="100%" aria-hidden="true" style={{position:'absolute',inset:0,opacity:p.grain,mixBlendMode:'soft-light',pointerEvents:'none'}}>
   <filter id={tag+'-grain'}><feTurbulence type="fractalNoise" baseFrequency=".83 .62" numOctaves={3} seed={p.seed}/><feColorMatrix type="saturate" values="0"/></filter>
   <rect width="100%" height="100%" filter={`url(#${tag}-grain)`}/>
  </svg>}
  {p.scanline>0&&<AbsoluteFill style={{pointerEvents:'none',opacity:p.scanline,background:'repeating-linear-gradient(to bottom, transparent 0 2px, #000 2px 3px)'}}/>}
 </AbsoluteFill>;
};
