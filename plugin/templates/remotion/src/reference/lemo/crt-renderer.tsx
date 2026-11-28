import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {cancelRender,continueRender,delayRender,staticFile,useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {LEMO_CRT_MODULE} from './crt-film.mjs';
import {makePost} from './crt.mjs';

export const LemoCrtReferenceScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const f=useCurrentFrame(),{width,height}=film;
 const owner=compiledMotionIR?.entities.find(x=>x.kind==='project-module'&&x.moduleId===LEMO_CRT_MODULE&&x.shotIds.includes(shot.id));
 const event=compiledMotionIR?.events.find(x=>x.entityId===owner?.id&&x.action.type==='projectConstruction');
 if(owner?.kind!=='project-module'||!event||f+shot.from<event.startGlobalFrame||f+shot.from>event.endGlobalFrame)throw Error('Lemo CRT has no MotionIR frame ownership');
 const {source,parameters}=owner.spec,canvas=useRef<HTMLCanvasElement>(null),post=useRef<ReturnType<typeof makePost>|null>(null);
 const [img,setImg]=useState<HTMLCanvasElement>();
 const handle=useMemo(()=>delayRender('Decode local Lemo CRT image'),[source,width,height]);
 useEffect(()=>{let live=true;const a=new Image();
  a.onload=()=>{if(!live)return;const x=document.createElement('canvas');x.width=width;x.height=height;const c=x.getContext('2d')!;
   const s=Math.min(width/a.naturalWidth,height/a.naturalHeight),w=a.naturalWidth*s,h=a.naturalHeight*s;c.fillStyle=film.palette.background;c.fillRect(0,0,width,height);
   c.drawImage(a,(width-w)/2,(height-h)/2,w,h);setImg(x);};
  a.onerror=()=>{if(live)cancelRender(Error('Unable to decode local CRT input'));};a.src=staticFile(source);
  return()=>{live=false;continueRender(handle);};},[source,width,height,film.palette.background,handle]);
 useLayoutEffect(()=>{if(!canvas.current||!img)return;try{
  if(!post.current)post.current=makePost(canvas.current);
  const t=f/(shot.durationFrames-1),power=parameters.powerOn?Math.min(1,t*3.6):1;
  post.current.render(img,null,shot.from+f,null,{power,track:parameters.track*Math.max(0,Math.sin(Math.PI*t)),scan:parameters.scan,glow:parameters.glow});
  continueRender(handle);
 }catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}},[img,f,shot.from,shot.durationFrames,parameters,handle]);
 return <canvas width={width} height={height} ref={canvas}/>;
};
