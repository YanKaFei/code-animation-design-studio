import React from 'react';
import {glyphState,seedNumber,hash01,phase} from '../lib/motion-score.mjs';
export type KineticTextProps={text:string;frame:number;at?:number;duration?:number;stagger?:number;effect?:'assemble'|'elastic'|'split'|'scatter'|'ribbon'|'scramble';x?:number;y?:number;size?:number;width?:number;colors?:string[];seed?:string;anchor?:'start'|'middle';outline?:boolean;fontFamily?:string};
export const KineticText:React.FC<KineticTextProps>=({text,frame,at=0,duration=20,stagger=2,effect='assemble',x=0,y=0,size=100,width=1600,colors=['#eee'],seed='',anchor='middle',outline=false,fontFamily='IBM Plex Mono, "ZCOOL QingKe HuangYou", "PingFang SC", sans-serif'})=>{
  const letters=Array.from(text),units=letters.map(c=>c.codePointAt(0)!>255?1:.6),sum=units.reduce((a,b)=>a+b,0),fs=Math.min(size,width/Math.max(.1,sum)),sn=seedNumber(seed);
  let cursor=anchor==='middle'?-sum*fs/2:0;
  return <g transform={`translate(${x} ${y})`} data-role="kinetic-text" aria-label={text}>{letters.map((letter,i)=>{
    const gx=cursor+units[i]*fs/2;cursor+=units[i]*fs;
    const s=glyphState(frame,i,{at,duration,stagger,effect,seed:sn});
    const alphabet='{}[]+=*/<>';const shown=effect==='scramble'&&s.progress>0&&s.progress<.78?alphabet[Math.floor(hash01(i+Math.floor(frame/2)*19,sn)*alphabet.length)]:letter;
    const fill=colors[i%colors.length];
    return <g key={i} opacity={s.opacity} transform={`translate(${gx+s.x} ${s.y}) rotate(${s.rotate}) scale(${s.scaleX} ${s.scaleY})`}>
      <text textAnchor="middle" dominantBaseline="central" fontFamily={fontFamily} fontSize={fs} fontWeight={700} fill={outline?'none':fill} stroke={outline?fill:'none'} strokeWidth={outline?fs*.012:0}>{shown}</text>
      {outline?<text textAnchor="middle" dominantBaseline="central" fontFamily={fontFamily} fontSize={fs} fontWeight={700} fill={fill} opacity={phase(frame,at+duration,at+duration+10)}>{letter}</text>:null}
    </g>;
  })}</g>;
};
