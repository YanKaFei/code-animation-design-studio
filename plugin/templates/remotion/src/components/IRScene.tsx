import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../types';
import {localFrame,localToGlobalFrame} from '../lib/time-model.mjs';
import {scoreCameraAt} from '../lib/motion-score.mjs';
// Diagnostic scene adapter. The entity is owned by SharedElementLayer, not this scene.
export const IRScene:React.FC<ShotProps>=({shot,film})=>{
 const local=useCurrentFrame(),global=localToGlobalFrame(localFrame(local),shot),camera=scoreCameraAt(global,film.score);
 const cue=film.score?.events.some(e=>e.peak===global.value);
 return <svg width={film.width} height={film.height} style={{background:film.palette.background}}>
  <g transform={`translate(${film.width/2} ${film.height/2}) rotate(${camera.roll}) scale(${camera.scale}) translate(${-film.width/2-camera.x} ${-film.height/2-camera.y})`}>
   {Array.from({length:17},(_,i)=><path key={i} d={`M ${i*80} 120 V 630`} stroke="#25323e" strokeWidth="1"/>)}
   <path d="M 0 360 H 1280" stroke="#3a4c5b"/><rect x={90+Math.min(local,90)*2} y="560" width="32" height="8" fill={film.palette.muted}/>
  </g>
  <g fontFamily="IBM Plex Mono" fill={film.palette.ink}><text x="48" y="52" fontSize="26">{shot.id.toUpperCase()} / LOCAL {local}</text><text x="48" y="88" fontSize="20">GLOBAL {global.value} / CUE 150</text><text x="48" y="680" fontSize="18">hero-circle / one full-film owner</text></g>
  <rect data-role="global-cue-indicator" x="1180" y="36" width="48" height="48" fill={cue?'#ffcc66':'#25323e'}/>
 </svg>;
};
