import React from 'react';
export const SVGRepresentation:React.FC<{type:string;cx:number;cy:number;weight:number;color:string;size:number;text:string}>=({type,cx,cy,weight,color,size,text})=>{
 if(weight<=0)return null;
 if(type==='punctuation')return <text x={cx} y={cy+size*.32} textAnchor="middle" fontFamily="IBM Plex Mono" fontWeight="700" fontSize={size*1.5} fill={color} opacity={weight}>{text}</text>;
 if(type==='ring'||type==='portal')return <g opacity={weight}><circle cx={cx} cy={cy} r={type==='portal'?size*1.5:size} fill="none" stroke={color} strokeWidth={type==='portal'?5:4}/><circle cx={cx} cy={cy} r={size*.72} fill="none" stroke={color} strokeOpacity={.4} strokeWidth="1"/></g>;
 if(type==='fieldAnchor')return <g opacity={weight}><circle cx={cx} cy={cy} r={size*.37} fill={color}/><circle cx={cx} cy={cy} r={size*.85} fill="none" stroke={color} strokeWidth="2"/><path d={`M ${cx-size*1.1} ${cy} h ${size*2.2} M ${cx} ${cy-size*1.1} v ${size*2.2}`} stroke={color} strokeWidth="1" strokeOpacity=".65"/></g>;
 return null;
};
