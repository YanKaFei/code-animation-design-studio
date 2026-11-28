import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {useThree} from '@react-three/fiber';
import type {ShotProps} from '../types';
import {easeOut} from '../lib/timeline.mjs';
import {sampleShot} from '../lib/camera-recipes.mjs';
// Set pose directly from frame. No delta integration or useFrame-based animation.
const CameraPose:React.FC<{frame:number; fps:number; aspect:number;recipe?:string;movementFrames:number}>=({frame,fps,aspect,recipe,movementFrames})=>{
  const {camera}=useThree(),u=easeOut(frame/(fps*1.6)),fit=Math.max(1,.95/aspect);
  if(recipe){const pose=sampleShot(recipe,frame/Math.max(1,movementFrames));camera.position.set(pose.position[0],pose.position[1]-1,pose.position[2]*fit);camera.up.set(pose.up[0],pose.up[1],pose.up[2]);camera.lookAt(pose.target[0],pose.target[1]-1,pose.target[2]);camera.rotateZ(pose.roll);if('fov' in camera){(camera as any).fov=pose.fov;camera.updateProjectionMatrix()}}
  else {camera.position.set(2.9-1.6*u,1.2-.3*u,(7.2-1.2*u)*fit);camera.lookAt(0,0,0)}
  camera.updateMatrixWorld();return null;
};
export const Space:React.FC<ShotProps>=({shot,film})=>{
  const frame=useCurrentFrame(),{width,height,fps}=useVideoConfig(),p=film.palette,u=easeOut(frame/(fps*1.5));
  const recipePose=shot.props.cameraRecipe?sampleShot(shot.props.cameraRecipe,frame/Math.max(1,shot.durationFrames-shot.holdFrames)):null;
  return <div style={{position:'absolute',inset:0,background:p.ink,fontFamily:'Archivo, "PingFang SC", sans-serif',color:p.background}}>
    <ThreeCanvas width={width} height={height} camera={{fov:45,near:.1,far:100,position:[2.9,1.2,7.2]}} gl={{antialias:true}}>
      <CameraPose frame={frame} fps={fps} aspect={width/height} recipe={shot.props.cameraRecipe} movementFrames={shot.durationFrames-shot.holdFrames}/><ambientLight intensity={1.4}/><directionalLight position={[3,5,4]} intensity={3}/>
      {[-1,0,1].map((i)=><mesh key={i} position={i===0&&recipePose?[recipePose.actor[0],recipePose.actor[1]-1,recipePose.actor[2]]:[i*(.9+.5*u),0,-i*.28]} rotation={[0,(1-u)*.55+i*.08,0]}><boxGeometry args={[.78,1.35,.11]}/><meshStandardMaterial color={i===0?p.accent:p.background} roughness={.7}/></mesh>)}
      <mesh rotation={[Math.PI/2,0,0]} position={[0,-1,0]}><planeGeometry args={[30,30]}/><meshStandardMaterial color={p.ink}/></mesh>
    </ThreeCanvas>
    <div data-role="title" style={{position:'absolute',left:'9%',top:'10%',fontSize:width*(height>width?.065:.048),fontWeight:700}}>{shot.props.headline}</div>
    <div data-role="body" style={{position:'absolute',left:'9%',right:'9%',bottom:'21%',fontSize:width*(height>width?.034:.021)}}>{shot.props.subhead}</div>
  </div>;
};
