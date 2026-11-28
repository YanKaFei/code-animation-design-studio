import React,{useEffect,useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {CanvasTexture,DoubleSide,LinearFilter} from 'three';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {localFrame,localToGlobalFrame} from '../../lib/time-model.mjs';
import {evaluateSpatialStage,independentRegionAt} from './runtime.mjs';
import {extractSourceRegion} from './source-region.mjs';
import {evaluateMaterialComposition} from '../typography-material-field/composition.mjs';
import {MaterialLayer} from '../typography-material-field/renderer';

/**
 * ⚠ SURFACE-SPACE CONTENT TEXTURE.
 *
 * The previous field rendering divided SOURCE positions by `film.width` / `film.height` and blitted them into a
 * fixed inset box — **film-screen coordinates used as the final texture input**, so camera and surface motion could
 * not act on the content.
 *
 * This paints the elements the runtime actually PLACED: `surfaceContent.placed[]` already carries each element's
 * UV on this surface and its local position, so a glyph is drawn at `uv * textureSize`. The texture is a
 * parameter-domain raster of the surface; the screen position is then a CONSEQUENCE of the camera looking at it.
 */
function makeSurfaceFieldTexture(stage:any,surface:any,data?:any){
 const sc=stage?.surfaceContent;
 if(!sc||(!sc.placed?.length&&!sc.fieldPlaced?.length))return null;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
 const c=canvas.getContext('2d')!;
 const w=canvas.width,h=canvas.height;
 const structureReveal=Math.max(0,Math.min(1,stage.localFrame/24));
 const construction=sc.sourceConstruction;
 if(construction){
  const p=construction.progress;
  c.beginPath();
  construction.contourUv.forEach(([u,v]:number[],i:number)=>i?c.lineTo(u*w,(1-v)*h):c.moveTo(u*w,(1-v)*h));
  c.closePath();
  c.globalAlpha=Math.min(.8,Math.max(0,(p-.08)*1.3));c.fillStyle=surface.material.fill;c.fill();
  c.globalAlpha=Math.min(1,p*1.7);c.lineWidth=2.5;c.strokeStyle=surface.material.edge;c.stroke();
  c.globalAlpha=Math.max(0,Math.min(1,(p-.64)/.36));c.fillRect(0,0,w,h);
  c.strokeRect(18,18,w-36,h-36);
  // Stable macro-glyph groups become the surface's internal partitions.
  c.globalAlpha=Math.max(0,Math.min(.78,p*1.12));c.strokeStyle=surface.material.edge;c.lineWidth=1.7;
  const cells=construction.glyphCells??[];
  if(cells.length>1){
   c.beginPath();cells.forEach((cell:any,i:number)=>{
    const x=cell.uvCenter[0]*w,y=(1-cell.uvBounds[1])*h;
    i?c.lineTo(x,y):c.moveTo(x,y);
   });c.stroke();
   for(let i=0;i<construction.glyphPartitions.length;i++){
    const u=construction.glyphPartitions[i],a=cells[i],b=cells[i+1];
    const startV=Math.min(a.uvBounds[1],b.uvBounds[1]);
    const endV=startV-Math.max(0,startV-.07)*p;
    c.beginPath();c.moveTo(u*w,(1-startV)*h);c.lineTo(u*w,(1-endV)*h);c.stroke();
   }
  }
 }else{
  c.globalAlpha=structureReveal;c.fillStyle=surface.material.fill;c.fillRect(0,0,w,h);
  c.strokeStyle=surface.material.edge;c.lineWidth=2;c.strokeRect(18,18,w-36,h-36);
 }
 c.globalAlpha=1;
 c.font='20px monospace';c.textAlign='center';c.textBaseline='middle';
 const n=sc.placed.length;
 for(let i=0;i<n;i++){
  const p=sc.placed[i];
  if(!p.uv)continue;
  /** uv -> texture pixels. v is a surface parameter, so the flip is explicit here, not inherited from screen space */
  const x=p.uv[0]*w, y=(1-p.uv[1])*h;
  const a=0.35+0.65*((i%3)/2);
  c.globalAlpha=a;
  c.fillStyle=structureReveal<.8?(data?.sourceAppearance?.macro??surface.material.ink):(i%5===0?surface.material.edge:surface.material.ink);
  c.fillText(p.token??'·',x,y);
 }
 c.globalAlpha=1;
 if(surface.contentVisible){
  const reveal=Math.max(0,Math.min(1,(stage.localFrame-surface.contentFrame)/20));
  c.font='12px monospace';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=surface.material.edge;
  for(const glyph of sc.fieldPlaced??[]){
   c.globalAlpha=reveal*Math.min(.42,Math.max(0,glyph.alpha??1)*.42);
   c.fillText(glyph.token??'·',glyph.uv[0]*w,(1-glyph.uv[1])*h);
  }
  c.globalAlpha=1;
 }
 if(surface.contentVisible){
  c.fillStyle=surface.material.ink;c.textAlign='left';
  c.font=`700 ${surface.content.titleSize??105}px ${surface.content.font??'Arial'}`;
  c.fillText(surface.content.title??'',72,h*.66, w-140);
  c.font='23px monospace';c.fillText(surface.content.subtitle??'',72,h*.8,w-140);
 }
 const texture=new CanvasTexture(canvas);texture.minFilter=LinearFilter;texture.magFilter=LinearFilter;texture.needsUpdate=true;
 return texture;
}
function makeTexture(surface:any,stage:any,film:any,data?:any){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=576;
 const c=canvas.getContext('2d')!;const w=canvas.width,h=canvas.height,m=surface.material;
 c.fillStyle=m.fill;c.fillRect(0,0,w,h);
 // A blank eyebrow denotes a deliberately undecorated reading surface. This removes the stock UI frame;
 // spatial content still lives in the same UV texture and follows the same camera/object transforms.
 if(surface.content.kind==='text'&&surface.content.eyebrow===''){
  if(surface.contentVisible){
   const reveal=Math.max(0,Math.min(1,(stage.localFrame-surface.contentFrame)/18));
   let size=surface.content.titleSize??140;c.font=`700 ${size}px ${surface.content.font??'Arial'}`;
   while(c.measureText(surface.content.title).width>w*.78&&size>45){size-=2;c.font=`700 ${size}px ${surface.content.font??'Arial'}`;}
   c.globalAlpha=reveal*reveal*(3-2*reveal);c.fillStyle=m.ink;c.textAlign='left';c.textBaseline='middle';
   c.fillText(surface.content.title,w*.12,h*.56);
   c.globalAlpha=Math.min(.7,reveal);c.font='24px sans-serif';c.fillText(surface.content.subtitle??'',w*.12,h*.75,w*.76);
   c.globalAlpha=1;
  }
  const texture=new CanvasTexture(canvas);texture.minFilter=LinearFilter;texture.magFilter=LinearFilter;texture.needsUpdate=true;return texture;
 }
 if(surface.content.kind==='grid'){
  c.strokeStyle=m.edge;c.lineWidth=1;
  for(let i=-10;i<=20;i++){c.beginPath();c.moveTo(w*.5+i*46,0);c.lineTo(w*.5+i*92,h);c.stroke()}
  for(let y=20;y<h;y+=42){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
  c.fillStyle=m.ink;c.font='20px monospace';for(let i=0;i<110;i++)c.fillText(String((i*37+stage.localFrame)%101).padStart(2,'0'),(i*157)%w,(i*71)%h);
 }else{
  c.strokeStyle=m.edge;c.lineWidth=3;c.strokeRect(26,26,w-52,h-52);
  c.lineWidth=1;c.strokeRect(45,45,w-90,h-90);
  c.fillStyle=m.ink;c.font='24px monospace';c.textAlign='left';c.fillText(surface.content.eyebrow??'SPATIAL / 01',80,100);
  c.fillStyle=m.edge;c.fillRect(80,124,Math.min(350,w*.35),4);
  if(surface.content.kind==='materialField'||surface.content.kind==='structuredField'){
   const mix=Math.max(0,Math.min(1,(stage.localFrame-35)/50));
   c.globalAlpha=1-mix;c.font='16px monospace';
   for(const point of (data?.material?.materials??[]).filter((_:any,i:number)=>i%3===0)){
    c.fillText(point.token,76+point.x/film.width*(w-152),162+point.y/film.height*(h-210));
   }
   c.globalAlpha=mix;c.font='18px monospace';
   for(const glyph of (data?.field?.glyphs??[]).filter((_:any,i:number)=>i%2===0)){
    c.fillText(glyph.text??glyph.glyph??'·',76+glyph.x/film.width*(w-152),162+glyph.y/film.height*(h-210));
   }
   c.globalAlpha=1;
  }
  const title=surface.content.title||'';
  if(title&&surface.content.kind!=='blank'&&surface.contentVisible){
   const progress=Math.max(0,Math.min(1,(stage.localFrame-surface.contentFrame)/12));
   c.globalAlpha=progress*progress*(3-2*progress);
   c.textAlign=surface.content.align==='center'?'center':'left';
   let size=surface.content.titleSize??108;c.font=`700 ${size}px ${surface.content.font??'Archivo, sans-serif'}`;
   while(c.measureText(title).width>w-170&&size>38){size-=2;c.font=`700 ${size}px ${surface.content.font??'Archivo, sans-serif'}`}
   c.fillStyle=m.ink;c.fillText(title,c.textAlign==='center'?w/2:80,Math.round(h*.62));
   c.textAlign='left';c.font='24px monospace';c.fillText(surface.content.subtitle??'',80,Math.round(h*.73));
   c.globalAlpha=1;
  }
  c.fillStyle=m.edge;c.fillRect(80,h-92,w-160,2);
 }
 const texture=new CanvasTexture(canvas);texture.minFilter=LinearFilter;texture.magFilter=LinearFilter;texture.needsUpdate=true;return texture;
}

const CameraPose:React.FC<{stage:any}>=({stage})=>{
 const {camera}=useThree();const c=stage.camera;
 camera.position.set(c.position[0],c.position[1],c.position[2]);camera.up.set(0,1,0);camera.lookAt(c.target[0],c.target[1],c.target[2]);
 if('fov' in camera){(camera as any).fov=c.fov;camera.near=c.near;camera.far=c.far;camera.updateProjectionMatrix()}
 camera.updateMatrixWorld();return null;
};

const SurfaceMesh:React.FC<{surface:any;stage:any;film:any;data?:any;mode:string}>=({surface,stage,film,data,mode})=>{
 /**
  * ⚠ THE DRIVEN SURFACE WEARS THE **INHERITED SOURCE FIELD**, mapped in surface coordinates. Other surfaces keep
  * their authored plate. `mode==='flat2d'` deliberately skips this so the ablation renders screen-space instead.
  */
 const isDriven=stage?.surfaceContent?.surfaceId===surface.id;
 const texture=useMemo(()=>{
  if(isDriven){const t=makeSurfaceFieldTexture(stage,surface,data);if(t)return t;}
  return makeTexture(surface,stage,film,data);
 },[surface,stage.localFrame,stage.surfaceContent,film.width,film.height,data,mode,isDriven]);
 useEffect(()=>()=>texture.dispose(),[texture]);
 if(!surface.visible)return null;
 const g=surface.geometry,w=g.width,h=g.height;
 const fillOpacity=Math.max(0,Math.min(1,(stage.localFrame-(surface.revealFrame??0))/18));
 const opacity=isDriven?1:surface.contentVisible?1:Math.max(.08,fillOpacity*.5);
 const radius=g.kind==='curvedPlane'?w/g.arc:0;
 const depthTest=surface.depthTest;
 return <group position={surface.position} rotation={surface.rotation} scale={surface.scale} renderOrder={mode==='noDepth'?1:0} userData={{surfaceId:surface.id,role:surface.role}}>
   <mesh position={g.kind==='curvedPlane'?[0,0,-radius]:[0,0,0]}>
    {g.kind==='curvedPlane'?<cylinderGeometry args={[radius,radius,h,48,1,true,-g.arc/2,g.arc]}/>:<planeGeometry args={[w,h]}/>}
    <meshBasicMaterial map={texture} transparent opacity={opacity} side={DoubleSide} depthTest={depthTest} depthWrite={depthTest&&(!isDriven||stage.localFrame>=24)}/>
   </mesh>
   {g.kind==='plane'&&<group position={[0,0,.018]}>
    {[[0,h/2,w,.028],[0,-h/2,w,.028],[-w/2,0,.028,h],[w/2,0,.028,h]].map(([x,y,bw,bh],i)=><mesh key={i} position={[x,y,0]}><boxGeometry args={[bw,bh,.018]}/><meshBasicMaterial color={surface.material.edge} transparent opacity={isDriven?(stage.surfaceContent?.sourceConstruction?Math.max(0,Math.min(1,(stage.surfaceContent.sourceConstruction.progress-.6)/.4)):Math.max(0,Math.min(1,stage.localFrame/24))):1} depthTest={depthTest}/></mesh>)}
   </group>}
  </group>;
};

const StageCanvas:React.FC<{spec:any;stage:any;film:any;data?:any;mode:string}>=({spec,stage,film,data,mode})=><ThreeCanvas width={film.width} height={film.height} camera={{fov:spec.camera.fov,near:spec.camera.near,far:spec.camera.far,position:spec.camera.keys[0].position}} gl={{antialias:true,preserveDrawingBuffer:true}}>
 <color attach="background" args={[spec.background]}/><CameraPose stage={stage}/><ambientLight intensity={1.8}/><directionalLight position={[3,5,7]} intensity={1.5}/>
 {stage.surfaces.map((s:any)=><SurfaceMesh key={s.id} surface={{...s,revealFrame:spec.surfaces.find((x:any)=>x.id===s.id).revealFrame,contentFrame:spec.surfaces.find((x:any)=>x.id===s.id).contentFrame}} stage={stage} film={film} data={data} mode={mode}/>)}
 </ThreeCanvas>;

export const SpatialStageScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('SpatialStage requires MotionIR');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const entity=compiledMotionIR.entities.find((e:any)=>e.capability==='spatial-stage') as any;
 const phrase=compiledMotionIR.events.find((e:any)=>e.entityId===entity?.id);
 const mode=(shot.props as any)?.spatialAblation??'full';
 const stage=evaluateSpatialStage(entity.spec,phrase,frame,{width:film.width,height:film.height,durationFrames:compiledMotionIR.ir.durationFrames},{mode});
 return <div style={{width:film.width,height:film.height,background:entity.spec.background}} data-capability="spatial-stage" data-camera-id={stage.camera.id} data-surface-id={stage.takeover.surfaceId} data-mode={mode}><StageCanvas spec={entity.spec} stage={stage} film={film} mode={mode}/></div>;
};

export const SpatialStageCompositionScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 if(!compiledMotionIR)throw Error('SpatialStage composition requires MotionIR');
 const frame=localToGlobalFrame(localFrame(useCurrentFrame()),shot).value;
 const spatial=compiledMotionIR.entities.find((e:any)=>e.capability==='spatial-stage') as any;
 const phrase=compiledMotionIR.events.find((e:any)=>e.entityId===spatial.id);
 const data=evaluateMaterialComposition(compiledMotionIR,frame,{width:film.width,height:film.height,fps:film.fps});
 const material=compiledMotionIR.entities.find((e:any)=>e.capability==='typography-material-field') as any;
 const link=compiledMotionIR.spatialLinks?.find((x:any)=>x.spatialEntityId===spatial.id);
 if(!link||(frame>=phrase.startGlobalFrame&&link.carrierId!==data.carrier?.identity.id))throw Error('SpatialStage compiled carrier lineage missing');
 const mode=(shot.props as any)?.spatialAblation??'full';
 const visible=frame>=phrase.startGlobalFrame;
 /**
  * ⚠ THE SOURCE REGION AND ITS BINDING ARE MATERIALISED HERE, from the LIVE composition and the COMPILED lineage.
  * Membership is the authored `materialGlyphId` identity, never screen proximity. The runtime then consumes them;
  * nothing in the render script invents a UV or a surface position by hand.
  */
 const sourceHandoff=link.surfaceHandoff;
 const initialCarrier=visible&&sourceHandoff?evaluateMaterialComposition(compiledMotionIR,link.atFrame,{width:film.width,height:film.height,fps:film.fps}).carrier:null;
 const initialRegion=sourceHandoff?extractSourceRegion(evaluateMaterialComposition(compiledMotionIR,link.atFrame,{width:film.width,height:film.height,fps:film.fps}) as any,{materialGlyphId:sourceHandoff.sourceMaterialGlyphId},{regionId:sourceHandoff.binding.sourceRegionId,sourceId:material.id,scope:sourceHandoff.sourceRegion.scope} as any):null;
 const liveRegion=sourceHandoff?extractSourceRegion(data as any,{materialGlyphId:sourceHandoff.sourceMaterialGlyphId},{regionId:sourceHandoff.binding.sourceRegionId,sourceId:material.id,scope:sourceHandoff.sourceRegion.scope} as any):null;
 const independentTarget=visible&&sourceHandoff&&mode==='noIdentity'?extractSourceRegion(
  evaluateMaterialComposition(compiledMotionIR,sourceHandoff.binding.targetFrame,{width:film.width,height:film.height,fps:film.fps}) as any,
  {materialGlyphId:sourceHandoff.sourceMaterialGlyphId},
  {regionId:sourceHandoff.binding.sourceRegionId,sourceId:material.id,scope:sourceHandoff.sourceRegion.scope} as any):null;
 const independentPath=independentTarget?independentRegionAt(sourceHandoff.sourceRegion,independentTarget,frame,sourceHandoff.binding):null;
 /**
  * ⚠ CONTINUOUS POST-BINDING MOTION. The handoff carries the LIVE region for this frame, so a source that begins
  * moving AFTER the binding is followed by the surface. `referenceBounds` is the coordinate domain captured at
  * binding and held FIXED thereafter — normalising against the moving bounds would cancel the group motion exactly.
  */
 /** ⚠ the binding pose, used by the NO-MOTION ablation to pin content and remove inherited motion */
 const poseOf:any=(initialRegion?.elements??[]).reduce((a:any,el:any)=>{a[el.elementId]=el.localPosition;return a;},{});
 const handoff=sourceHandoff?{binding:sourceHandoff.binding,sourceRegion:sourceHandoff.sourceRegion,
  region:mode==='noIdentity'?sourceHandoff.sourceRegion:liveRegion,
  /** The independent ablation has a separate ID and path but the same declared end positions. */
  sourceElements:mode==='noIdentity'?(independentPath?.elements??null):(mode==='noMotion'?(liveRegion?.elements??[]).map((el:any)=>({...el,localPosition:poseOf[el.elementId]??el.localPosition})):(liveRegion?.elements??null)),
  referenceBounds:sourceHandoff.sourceRegion.bounds,
  /** ⚠ each element's position AT BINDING — the stable region-local domain the motion delta is composed onto */
  bindingPose:(initialRegion?.elements??[]).reduce((acc:any,el:any)=>{acc[el.elementId]=el.localPosition;return acc;},{}),
  sourceVelocity:material.spec.macro.flow,
  fieldElements:data.field.glyphs}:null;
 const stage=visible?evaluateSpatialStage(spatial.spec,phrase,frame,{width:film.width,height:film.height,durationFrames:compiledMotionIR.ir.durationFrames},{mode,carrier:data.carrier as any,handoff,initialCarrier} as any):null;
 const sourceSample=visible&&sourceHandoff&&mode!=='noHandoff'?{...data.material,materials:data.material.materials.filter((m:any)=>sourceHandoff.sourceRegion.scope==='whole-material'?false:m.macroGlyphId!==sourceHandoff.sourceMaterialGlyphId)}:data.material;
 return <div style={{width:film.width,height:film.height,background:spatial.spec.background,position:'relative'}} data-capability="spatial-stage-composition" data-link={link.id}>
  {stage&&<StageCanvas spec={spatial.spec} stage={stage} film={film} data={{...data,sourceAppearance:material.spec.appearance}} mode={mode}/>}
  <div style={{position:'absolute',inset:0,pointerEvents:'none'}}><MaterialLayer sample={sourceSample} spec={material.spec} width={film.width} height={film.height}/></div>
 </div>;
};
