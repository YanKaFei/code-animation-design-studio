import React from 'react';
import {hash01,seedNumber} from '../lib/motion-score.mjs';
export const SymbolField:React.FC<{frame:number;seed:string;colors:string[];width?:number;height?:number;opacity?:number;maskId?:string;density?:number}>=({frame,seed,colors,width=2400,height=900,opacity=1,maskId,density=1})=>{
  const sn=seedNumber(seed),rowHeight=28,columns=Math.ceil(width/15)+18;
  const alphabet=['>','/','*','+','[',']','%','0','1',':'];
  return <g opacity={opacity} mask={maskId?`url(#${maskId})`:undefined} fontFamily="IBM Plex Mono, monospace" fontSize={21} fontWeight={700}>
    {Array.from({length:Math.ceil(height/rowHeight)+2},(_,r)=>{
      const symbol=alphabet[Math.floor(hash01(r,sn)*alphabet.length)];
      const line=Array.from({length:columns},(_,c)=>hash01(r*columns+c,sn)<density?(hash01(c+r*3,sn)>.82?alphabet[(c+r)%alphabet.length]:symbol):' ').join('');
      const speed=(r%2?-1:1)*(1+r%3)*1.1,shift=((frame*speed)%210+210)%210;
      return <text key={r} x={-210+shift} y={r*rowHeight} fill={colors[r%colors.length]} xmlSpace="preserve" opacity={.5+hash01(r+99,sn)*.5}>{line}</text>;
    })}
  </g>;
};
