import React from 'react';
import {dotState, barState, spinAngle} from '../lib/svg-motion.mjs';
export const VectorMotif: React.FC<{kind: 'dots'|'bars'|'spin'; frame: number; fps: number; color: string; size?: number; id?: string}> = ({kind,frame,fps,color,size=180,id='motif'}) => {
  if (kind === 'dots') return <svg width={size} height={size/4} viewBox="0 0 120 30" fill={color}>{[15,60,105].map((x,i)=>{const s=dotState(frame,fps,i);return <circle key={i} cx={x} cy={15} r={s.radius} opacity={s.opacity}/>})}</svg>;
  if (kind === 'bars') return <svg width={size} height={size} viewBox="0 0 135 140" fill={color}>{[0,1,2,3,4].map(i=>{const s=barState(frame,fps,i);return <rect key={i} x={30*i} y={s.y} width={15} height={s.height} rx={6}/>})}</svg>;
  const angle=spinAngle(frame,fps),gradient=`tail-${id}`;
  return <svg width={size} height={size} viewBox="0 0 38 38"><defs><linearGradient id={gradient} x1="8.042%" y1="0%" x2="65.682%" y2="23.865%"><stop stopColor={color} stopOpacity={0} offset="0%"/><stop stopColor={color} stopOpacity={.631} offset="63.146%"/><stop stopColor={color} offset="100%"/></linearGradient></defs><g transform="translate(1 1)"><g transform={`rotate(${angle} 18 18)`}><path d="M36 18c0-9.94-8.06-18-18-18" stroke={`url(#${gradient})`} strokeWidth={2} fill="none"/><circle fill={color} cx={36} cy={18} r={1}/></g></g></svg>;
};
