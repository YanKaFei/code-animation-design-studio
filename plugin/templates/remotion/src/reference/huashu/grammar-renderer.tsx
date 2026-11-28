import React,{useLayoutEffect,useMemo,useRef,useState,useEffect} from 'react';
import {cancelRender,continueRender,delayRender,staticFile,useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {HUASHU_CLIP_MODULE,clipAssets,referenceClipFonts} from './grammar-film.mjs';
import {prepareClip} from './grammar-adapter.mjs';

export const HuashuClipReferenceScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const f=useCurrentFrame(),{width,height}=film;
 const owner=compiledMotionIR?.entities.find(x=>x.kind==='project-module'&&x.moduleId===HUASHU_CLIP_MODULE&&x.shotIds.includes(shot.id));
 const event=compiledMotionIR?.events.find(x=>x.entityId===owner?.id&&x.action.type==='projectConstruction');
 if(owner?.kind!=='project-module'||!event||f+shot.from<event.startGlobalFrame||f+shot.from>event.endGlobalFrame)throw Error('Huashu clip is not owned by this MotionIR event');
 const spec=owner.spec,canvas=useRef<HTMLCanvasElement>(null),draw=useRef<((node:HTMLCanvasElement,frame:number)=>void)|null>(null);
 const signature=JSON.stringify(spec),handle=useMemo(()=>delayRender('Prepare Huashu clip inputs'),[signature]),[ready,setReady]=useState(false);
 useEffect(()=>{let stale=false;setReady(false);
  const fonts=Promise.all(referenceClipFonts(spec.clip).map(async ({family,asset})=>
   new FontFace(family,`url("${staticFile(asset)}")`).load()
  ));
  const photos=Promise.all(clipAssets(spec.clip).map(asset=>new Promise<[string,HTMLImageElement]>((ok,no)=>{
   const im=new Image();im.onload=()=>ok([asset,im]);im.onerror=()=>no(Error('Invalid local clip picture '+asset));im.src=staticFile(asset);
  })));
  let faces:FontFace[]=[];
  Promise.all([photos,fonts]).then(([images,loaded])=>{
   if(stale)return;
   faces=loaded;faces.forEach(face=>document.fonts.add(face));
   draw.current=prepareClip(spec,{document,images:Object.fromEntries(images)});setReady(true);
  })
   .catch(e=>{if(!stale)cancelRender(e instanceof Error?e:Error(String(e)));});
  return()=>{stale=true;continueRender(handle);draw.current=null;faces.forEach(face=>document.fonts.delete(face));};
 },[signature,handle]);
 useLayoutEffect(()=>{if(ready&&canvas.current&&draw.current){try{draw.current(canvas.current,f);continueRender(handle);}catch(e){cancelRender(e instanceof Error?e:Error(String(e)));}}},[ready,f,handle]);
 return <canvas ref={canvas} width={width} height={height}/>;
};
