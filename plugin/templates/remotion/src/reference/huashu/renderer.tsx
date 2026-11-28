import React,{useLayoutEffect,useMemo,useRef,useState,useEffect} from 'react';
import {cancelRender,continueRender,delayRender,staticFile,useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {createHuashuRenderer} from './canvas-adapter.mjs';
import {HUASHU_MODULE} from './film.mjs';

function loadLocal(asset:string,w:number,h:number,paper:string){
 return new Promise<HTMLCanvasElement>((resolve,reject)=>{
  const img=new Image();img.onerror=()=>reject(Error('Unable to decode packaged transition input '+asset));
  img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const c=canvas.getContext('2d')!;
   const scale=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
   c.fillStyle=paper;c.fillRect(0,0,w,h);c.drawImage(img,(w-iw)/2,(h-ih)/2,iw,ih);resolve(canvas);};img.src=staticFile(asset);
 });
}
export const HuashuReferenceTransitionScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const f=useCurrentFrame(),global=f+shot.from,{width,height}=film;
 const owner=compiledMotionIR?.entities.find(x=>x.kind==='project-module'&&x.moduleId===HUASHU_MODULE&&x.shotIds.includes(shot.id));
 const event=compiledMotionIR?.events.find(x=>x.entityId===owner?.id&&x.action.type==='projectConstruction');
 if(!owner||owner.kind!=='project-module'||!event||global<event.startGlobalFrame||global>event.endGlobalFrame)throw Error('Reference transition is not owned by this MotionIR event');
 const {effect,from,to}=owner.spec,handle=useMemo(()=>delayRender('Decode reference transition inputs'),[from,to,width,height]),canvas=useRef<HTMLCanvasElement>(null);
 const [input,setInput]=useState<HTMLCanvasElement[]>();
 useEffect(()=>{let stale=false;Promise.all([from,to].map(p=>loadLocal(p,width,height,film.palette.background))).then(v=>{if(!stale)setInput(v)}).catch(e=>{if(!stale)cancelRender(e);});
  return()=>{stale=true;continueRender(handle);};
 },[from,to,width,height,film.palette.background,handle]);
 const draw=useMemo(()=>createHuashuRenderer({width,height,document}),[width,height]);
 useLayoutEffect(()=>{if(!input||!canvas.current)return;try{
  draw(canvas.current.getContext('2d')!,input[0],input[1],effect,f/(shot.durationFrames-1),(shot.durationFrames-1)/film.fps);continueRender(handle);
 }catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}},[input,draw,effect,f,shot.durationFrames,film.fps,handle]);
 return <canvas ref={canvas} width={width} height={height}/>;
};
