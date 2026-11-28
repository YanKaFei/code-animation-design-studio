import React from 'react';
import {useCurrentFrame} from 'remotion';
import {interpolatePath} from '@remotion/paths';
import type {ShotProps} from '../types';
import {phase,track,hash01,seedNumber,scoreCameraAt,scoreCueLocalFrame} from '../lib/motion-score.mjs';
import {localFrame,localToGlobalFrame} from '../lib/time-model.mjs';
import {KineticText} from './KineticText';
import {SymbolField} from './SymbolField';

const POINTER='M 0 0 L 0 65 L 16 49 L 28 76 L 41 69 L 28 43 L 54 43 Z';
const ARROW='M -70 -38 L 15 -38 L 15 -75 L 105 0 L 15 75 L 15 38 L -70 38 Z';
const STAR='M 0 -85 L 22 -25 L 85 -26 L 36 16 L 52 78 L 0 40 L -52 78 L -36 16 L -85 -26 L -22 -25 Z';
// A continuous world; stage changes change ownership, not a succession of page cards.
export const MotionDesign:React.FC<ShotProps>=({shot,film})=>{
  const local=useCurrentFrame(),f=local*30/film.fps,p=film.palette;
  const green=p.accent,blue=p.muted,white=p.ink,black=p.background;
  const stage=shot.props,rawScore=film.score;
  const sn=seedNumber(film.seed),scope=shot.id.replace(/[^a-zA-Z0-9]/g,'');
  // Score keyframes use actual film frames; internal demo geometry uses a 30fps clock.
  const camera=scoreCameraAt(localToGlobalFrame(localFrame(local),shot),rawScore);
  const cue=(id:string,fallback:number)=>scoreCueLocalFrame(rawScore,id,shot,{fallbackLocal:localFrame(fallback*film.fps/30)}).value*30/film.fps;
  const boot=cue('boot',18),breakup=cue('breakup',54),orbit=cue('orbit',91),type=cue('type',145),portal=cue('portal',202),gather=cue('gather',260),land=cue('land',309);
  const bootAlpha=1-phase(f,breakup-15,breakup+10),fieldAlpha=track(f,[[0,.12],[breakup-8,.24],[breakup+4,.9],[type-10,.45],[portal-10,.38],[portal+12,.85],[gather,.85],[land-7,0]]);
  const circlesAlpha=phase(f,breakup,breakup+12)*(1-phase(f,type-26,type-10));
  const typeAlpha=phase(f,type-22,type-12)*(1-phase(f,portal-15,portal+3));
  const swirlAlpha=phase(f,portal-13,portal)*(1-phase(f,gather-8,gather+18));
  const wordsAlpha=phase(f,gather-16,gather+3)*(1-phase(f,land-6,land+8));
  const finalAlpha=phase(f,land-8,land+4);
  const ringR=track(f,[[orbit-25,55],[orbit,130],[type-28,150],[type-12,230],[portal-15,230],[portal+6,680]],'smooth');
  const ringX=track(f,[[breakup,430],[orbit,710],[type-25,960],[portal,960]]);
  const mask=`symbol-gather-${scope}`;
  const viewH=600,aspect=film.width/film.height,viewW=viewH*aspect;
  // Design is scaled by containment; portrait gets a taller world rather than clipped title.
  const contentScale=Math.min(viewW/1920,viewH/600),viewX=(viewW-1920*contentScale)/2;
  return <svg width={film.width} height={film.height} viewBox={`0 0 ${viewW} ${viewH}`} style={{background:black}}>
    <defs>
      <mask id={mask} maskUnits="userSpaceOnUse" x="-300" y="-300" width="2600" height="1200"><rect x="-300" y="-300" width="2600" height="1200" fill="black"/><rect x="-300" y="-300" width="2600" height="1200" fill="white" opacity={1-phase(f,gather+4,gather+28)}/><text x="960" y="335" textAnchor="middle" fontFamily='"ZCOOL QingKe HuangYou", "PingFang SC", "Microsoft YaHei", sans-serif' fontWeight="900" fontSize="260" textLength="1740" lengthAdjust="spacingAndGlyphs" fill="white">{stage.gatherText??'创意成形'}</text></mask>
    </defs>
    <g transform={`translate(${viewX} ${(600-600*contentScale)/2}) scale(${contentScale})`}>
      <g transform={`translate(960 300) rotate(${camera.roll}) scale(${camera.scale}) translate(${-960-camera.x} ${-300-camera.y})`}>
        <g transform="translate(-160 -130)"><SymbolField frame={f} seed={film.seed} colors={[blue,green,blue,white]} opacity={fieldAlpha*.72} density={.8}/></g>
        <g opacity={bootAlpha}>
          <KineticText text={stage.openingText??'MAKE / MOVE'} frame={f} at={boot-18} size={180} width={1640} x={960} y={290} effect="scramble" colors={[green,white,blue]} seed={film.seed}/>
          <text x="145" y="112" fill={green} fontFamily="IBM Plex Mono" fontSize="20">{'// DRAW → TRANSFORM → REVEAL'}</text>
          <g transform={`translate(${track(f,[[0,1100],[boot,1310],[breakup,570]])} ${track(f,[[0,420],[boot,350],[breakup,230]])}) rotate(${track(f,[[0,-12],[boot,4],[breakup,28]])})`}><path d={POINTER} fill={black} stroke={white} strokeWidth={3}/></g>
          {Array.from({length:16},(_,i)=>{const q=phase(f,breakup-12,breakup+3);return <g key={i} transform={`translate(${960+(hash01(i,sn)-.5)*1800*q} ${290+(hash01(i+40,sn)-.5)*450*q}) rotate(${(hash01(i+21,sn)-.5)*80*q})`} opacity={q}><rect x="-105" y="-12" width={90+hash01(i+30,sn)*160} height="25" fill={i%2?blue:green}/><text x="-95" y="7" fill={black} fontFamily="IBM Plex Mono" fontSize={18}>{['render()','+ move','keyframe','{draw}'][i%4]}</text></g>})}
        </g>
        <g opacity={circlesAlpha}>
          {Array.from({length:9},(_,i)=>{const a=i*2.399+f*.013,x=960+Math.cos(a)*(200+i*56),y=300+Math.sin(a)*(80+i*17),r=18+hash01(i,sn)*45;return <circle key={i} cx={x} cy={y} r={r} fill={[green,blue,white][i%3]}/>})}
          <circle cx={ringX} cy="300" r={ringR} fill={black} stroke={green} strokeWidth="22"/>
          <KineticText text={stage.orbitText??'BUILD'} frame={f} at={orbit-13} size={100} width={550} x={ringX} y={300} colors={[white]} effect="split" seed={film.seed}/>
          {Array.from({length:12},(_,i)=>{const a=i*Math.PI/6+f*.027;return <text key={i} x={ringX+Math.cos(a)*(ringR+40)} y={300+Math.sin(a)*(ringR+40)} fill={i%2?green:blue} fontSize="26" fontFamily="IBM Plex Mono">{['+','*','>'][i%3]}</text>})}
        </g>
        <g opacity={typeAlpha}>
          <rect x="-400" y="148" width="2800" height="310" fill={black}/>
          <g transform={`translate(${track(f,[[type-22,-180],[type,0],[portal-13,70]])} 0)`}>
            <KineticText text={stage.heroText??'让字会动'} frame={f} at={type-22} duration={26} stagger={3} size={255} width={1670} x={960} y={290} effect="elastic" colors={[green,white,blue,green]} seed={film.seed} fontFamily='"ZCOOL QingKe HuangYou", "PingFang SC", "Microsoft YaHei", sans-serif'/>
          </g>
          <g transform={`translate(${-f*8%400} 0)`}><text x="-400" y="110" fill={blue} fontFamily="IBM Plex Mono" fontSize="36">{'/ MOTION / SHAPE / TYPE / MOTION / SHAPE / TYPE / MOTION / SHAPE / TYPE /'}</text></g>
          <g transform={`translate(${f*7%400} 0)`}><text x="-400" y="510" fill={green} fontFamily="IBM Plex Mono" fontSize="36">{'++++ CODE BECOMES FORM ++++ CODE BECOMES FORM ++++ CODE BECOMES FORM ++++'}</text></g>
        </g>
        <g opacity={swirlAlpha}>
          {/* Shared ring accelerates to fill the viewport, carrying the next symbol world. */}
          <circle cx="960" cy="300" r={ringR} fill="none" stroke={green} strokeWidth={track(f,[[portal-15,20],[portal+6,90],[portal+16,0]])}/>
          {Array.from({length:100},(_,i)=>{const a=i*2.39996+(f-portal)*.033,r=35+hash01(i,sn)*540;return <text key={i} x={960+Math.cos(a)*r*1.65} y={300+Math.sin(a)*r*.46} fontFamily="IBM Plex Mono" fontSize={18+hash01(i+19,sn)*36} fill={i%3===0?white:i%3===1?green:blue} transform={`rotate(${(f-portal)*.3} 960 300)`}>{['+','>','*','%','{','}'][i%6]}</text>})}
          <g transform={`translate(${track(f,[[portal-6,400],[portal+24,1260],[gather,1620]])} 300) scale(.9)`}><path d={interpolatePath(phase(f,portal+8,portal+26),STAR,ARROW)} fill={white}/></g>
          <KineticText text={stage.portalText??'SHIFT'} frame={f} at={portal+7} size={110} width={520} x={960} y={300} effect="scatter" colors={[white]} seed={film.seed}/>
        </g>
        <g opacity={wordsAlpha}>
          <rect x="-500" y="-300" width="3000" height="1200" fill={black}/>
          <g mask={`url(#${mask})`}>
            {Array.from({length:24},(_,r)=>{const y=r*28-34;const dx=track(f,[[gather-16,(r%2?1:-1)*540],[gather+18,0],[land-7,0]]);return <text key={r} x={-60+dx} y={y} fontFamily="IBM Plex Mono" fontSize="22" fill={r%3?green:blue}>{Array.from({length:30},(_,i)=>['CREATE','MOVE','DESIGN','RENDER'][(i+r)%4]).join(' / ')}</text>})}
          </g>
        </g>
      </g>
      <g opacity={finalAlpha}>
        <rect x="-400" y="-300" width="2700" height="1200" fill={black}/>
        <KineticText text={stage.finalText??film.title} frame={f} at={land-8} duration={20} stagger={2} size={170} width={1650} x={960} y={290} effect="split" colors={[white]} fontFamily='"ZCOOL QingKe HuangYou", "PingFang SC", "Microsoft YaHei", sans-serif'/>
        <text x="960" y="415" textAnchor="middle" fontSize="30" fontFamily="IBM Plex Mono" fill={green}>{stage.tagline??'CODE → MOTION → DESIGN'}</text>
        <path d="M 490 454 H 1430" stroke={blue} strokeWidth="3" pathLength="1" strokeDasharray="1" strokeDashoffset={1-phase(f,land,land+25)}/>
      </g>
    </g>
  </svg>;
};
