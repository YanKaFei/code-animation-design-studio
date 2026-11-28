import React from 'react';
import {AbsoluteFill,useCurrentFrame,useVideoConfig} from 'remotion';
import type {ShotProps} from '../types';
import {evaluate} from './runtime';
import {projectMotionContext} from './phases.mjs';
import {validateProjectOutput} from './primitives.mjs';
import {ProjectPrimitives} from './primitives-view';
export const ProjectModuleScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const frame=shot.from+useCurrentFrame(),{width,height}=useVideoConfig();
 const entity:any=compiledMotionIR?.entities.find((e:any)=>e.kind==='project-module'&&e.shotIds.includes(shot.id));
 const event:any=compiledMotionIR?.events.find((e:any)=>e.entityId===entity?.id&&e.action?.type==='projectConstruction');
 if(!entity||!event||frame<event.startGlobalFrame||frame>event.endGlobalFrame||entity.moduleId!==(film as any).projectModuleContract?.moduleId)throw Error('Unowned project module frame');
 const contract=(film as any).projectModuleContract;
 const result:any=validateProjectOutput(evaluate(entity.spec,frame,projectMotionContext({width,height,fps:film.fps},event,frame)),contract);
 return <AbsoluteFill style={{background:film.palette.background}}><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
 <ProjectPrimitives items={result.primitives} extended={contract.primitiveVersion===2}/>
 </svg></AbsoluteFill>;
};
