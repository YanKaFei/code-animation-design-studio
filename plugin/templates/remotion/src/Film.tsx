import React, {useEffect,useState} from 'react';
import {AbsoluteFill,Audio,Sequence,staticFile,useCurrentFrame,useVideoConfig,delayRender,continueRender,cancelRender} from 'remotion';
import {resolveTimeline,clamp} from './lib/timeline.mjs';
import {compileMotionIR} from './lib/motion-ir.mjs';
import {SharedElementLayer} from './components/SharedElement';
import {registry} from './registry';
import {StudioPost} from './components/StudioPost';
import type {Film as FilmData,Caption,Shot} from './types';
import {studioTransitionTypes,studioTransition} from './lib/studio-transitions.mjs';
export const Transition:React.FC<{id?:string;type:string;frames:number;children:React.ReactNode}>=({id,type,frames,children})=>{
  const f=useCurrentFrame(),{width,height}=useVideoConfig(),p=frames?clamp(f/Math.max(1,frames-1)):1;
  if(studioTransitionTypes.includes(type)){
   const visual=studioTransition(type,frames===1?1:p,width,height),uid='transition-'+(id??'scene').replace(/[^0-9a-z-]/gi,'-');
   return <><svg width="0" height="0" style={{position:'absolute'}} aria-hidden="true"><defs>{visual.strips&&<clipPath id={uid} clipPathUnits="objectBoundingBox">
    {visual.strips.map((s,i)=><rect key={i} x={s.left} y={s.top} width={s.width} height={s.height}/>)}
   </clipPath>}</defs></svg><AbsoluteFill style={{opacity:visual.opacity,clipPath:visual.strips?`url(#${uid})`:visual.clip,transform:visual.transform,transformOrigin:'left center',filter:visual.filter}}>{children}</AbsoluteFill></>;
  }
  const transform=type==='push'?`translateX(${(1-p)*100}%)`:type==='zoom'?`scale(${1.8-.8*p})`:undefined;
  const clipPath=type==='wipe'?`inset(0 ${(1-p)*100}% 0 0)`:type==='iris'?`circle(${p*150}% at 50% 50%)`:undefined;
  return <AbsoluteFill style={{opacity:type==='fade'||type==='zoom'?p:1,clipPath,transform}}>{children}</AbsoluteFill>;
};
const Captions:React.FC<{film:FilmData}>=({film})=>{
  const frame=useCurrentFrame(),{fps,width,height}=useVideoConfig(),[captions,setCaptions]=useState<Caption[]>([]);
  const [handle]=useState(()=>delayRender('Loading sentence captions'));
  useEffect(()=>{
    if(!film.captions){continueRender(handle);return;}
    fetch(staticFile(film.captions)).then(r=>{if(!r.ok)throw Error('Caption asset unavailable');return r.json()}).then(c=>{if(!Array.isArray(c))throw Error('Captions must be an array');setCaptions(c);continueRender(handle)}).catch(cancelRender);
  },[film.captions,handle]);
  const ms=frame/fps*1000,caption=captions.find(c=>ms>=c.startMs&&ms<c.endMs);
  if(!caption)return null;
  return <div data-role="caption" style={{position:'absolute',left:'8%',right:'8%',bottom:'7%',textAlign:'center',fontSize:width*(height>width?.032:.019),lineHeight:1.45,fontFamily:'Archivo, "PingFang SC", "Microsoft YaHei", sans-serif'}}><span style={{display:'inline-block',maxWidth:'100%',padding:'10px 20px',background:film.palette.ink,color:film.palette.background}}>{caption.text}</span></div>;
};
export const Film:React.FC<{film:FilmData}>=({film})=>{
  const [fontHandle]=useState(()=>delayRender('Loading packaged Archivo font'));
  useEffect(()=>{Promise.all([['Archivo','Archivo.ttf','700'],['IBM Plex Mono','IBMPlexMono-Bold.ttf','700'],['ZCOOL QingKe HuangYou','ZCOOLQingKeHuangYou-Regular.ttf','400']].map(async([name,file,weight])=>{const font=new FontFace(name,`url("${staticFile(file)}")`,{weight});document.fonts.add(await font.load())})).then(()=>continueRender(fontHandle)).catch(cancelRender)},[fontHandle]);
  const timeline=resolveTimeline(film);
  const compiled=film.motionIR?compileMotionIR(film.motionIR,film):null;
  return <AbsoluteFill style={{backgroundColor:film.palette.background,overflow:'hidden'}}>
    {timeline.map((shot:Shot & {from:number})=>{const Component=registry[shot.component];if(!Component)throw Error(`Register ${shot.component} in src/registry.tsx`);const content=<Component shot={shot} film={film} compiledMotionIR={compiled}/>;return <Sequence key={shot.id} from={shot.from} durationInFrames={shot.durationFrames} name={shot.id}><Transition id={`shot-${shot.from}`} {...shot.transition}>{shot.finish?<StudioPost id={'f'+shot.from} finish={shot.finish}>{content}</StudioPost>:content}</Transition></Sequence>})}
    {compiled?<SharedElementLayer film={film} compiled={compiled}/>:null}
    {film.audio?<Audio src={staticFile(film.audio)}/>:null}<Captions film={film}/>
  </AbsoluteFill>;
};
