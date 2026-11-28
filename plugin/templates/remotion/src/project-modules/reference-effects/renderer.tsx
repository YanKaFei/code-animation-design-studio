import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {ShotProps} from '../../types';
import {evaluateReferenceEffects,REFERENCE_EFFECTS_ID} from './runtime.mjs';
import {ProjectPrimitives} from '../../project-module/primitives-view';

export const ReferenceEffectsScene:React.FC<ShotProps>=({shot,film,compiledMotionIR})=>{
 const frame=shot.from+useCurrentFrame(),{width,height}=film;
 const owner=compiledMotionIR?.entities.find((e:any)=>e.kind==='project-module'&&e.moduleId===REFERENCE_EFFECTS_ID&&e.shotIds.includes(shot.id));
 const event=compiledMotionIR?.events.find((e:any)=>e.entityId===owner?.id&&e.action.type==='projectConstruction');
 if(!owner||!event||frame<event.startGlobalFrame||frame>event.endGlobalFrame)throw Error('Reference effects frame has no MotionIR owner');
 const {primitives}=evaluateReferenceEffects((owner as any).spec,frame,{width,height});
 return <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}><ProjectPrimitives items={primitives} extended/></svg>;
};
