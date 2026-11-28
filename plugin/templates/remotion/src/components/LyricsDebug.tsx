import React,{useMemo} from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import type {ShotProps} from '../types';
import type {MusicTimeline} from '../lib/music-timeline.mjs';
import {validateMusic} from '../lib/music-timeline.mjs';
import {localFrame,localToGlobalFrame,globalFrameToSeconds} from '../lib/time-model.mjs';
// Diagnostic only. Frozen JSON is authored at analysis time. No model runs in rendering.
export const LyricsDebug:React.FC<ShotProps>=({shot,film})=>{
 const t=useMemo(()=>validateMusic(shot.props.musicTimeline as MusicTimeline),[shot.props.musicTimeline]);
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot);const sec=globalFrameToSeconds(frame,film.fps).value;
 const lyrics=t.lyrics;const line=lyrics?.lines.find(l=>l.status!=='unresolved'&&frame.value>=(l.startFrame??Infinity)&&frame.value<(l.endFrame??-Infinity));
 const tokens=lyrics?.words.filter(w=>w.lineId===line?.id)??[];const active=tokens.find(w=>w.status!=='unresolved'&&frame.value>=(w.startFrame??Infinity)&&frame.value<(w.endFrame??-Infinity));
 return <AbsoluteFill style={{padding:64,color:film.palette.ink,fontFamily:'IBM Plex Mono, PingFang SC, sans-serif'}}>
  <div style={{fontSize:24,color:film.palette.accent}}>MUSIC TIMELINE / ALIGNMENT QA</div>
  <div style={{fontSize:18,marginTop:20}}>SYNTHETIC FIXTURE · SUPPLIED TIMING · REAL SONG NOT VALIDATED</div>
  <div style={{fontSize:26,marginTop:28}}>global frame {frame.value} · {sec.toFixed(3)}s · {film.fps}fps</div>
  <div data-role="lyric-line" style={{fontSize:58,marginTop:90,lineHeight:1.5}}>{line?.text??'—'}</div>
  <div data-role="lyric-active-word" style={{fontSize:30,marginTop:36,display:'flex',gap:14,flexWrap:'wrap'}}>{tokens.map(w=><span key={w.id} style={{color:w.id===active?.id?film.palette.background:film.palette.ink,background:w.id===active?.id?film.palette.accent:'transparent',padding:'8px 12px'}}>{w.text}</span>)}</div>
  <div style={{fontSize:18,marginTop:42,color:film.palette.muted}}>active: {active?.id??'none'} · {active?.status??'unresolved'} · {active?.source??'—'}</div>
  <div style={{position:'absolute',bottom:70,fontSize:18}}>One explicitly selected beat → circle pulse. Downbeat detection: UNKNOWN.</div>
 </AbsoluteFill>;
};
