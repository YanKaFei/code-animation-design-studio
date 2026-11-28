import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ShotProps} from '../types';
import {evaluateStructuredField} from '../capabilities/structured-information-field/runtime.mjs';
import {evaluate} from './runtime';
import {projectMotionContext} from './phases.mjs';
import {validateProjectOutput} from './primitives.mjs';
import {ProjectPrimitives} from './primitives-view';

/** Generic, bounded adapter: the registered field is evaluated first, then the
 * project module receives that exact frame state and returns positions for the
 * same glyph IDs. Both entities and phrases are owned by the compiled MotionIR.
 */
export const HybridProjectFieldScene: React.FC<ShotProps> = ({shot, film, compiledMotionIR}) => {
  const frame = shot.from + useCurrentFrame();
  const {width, height} = useVideoConfig();
  const project: any = compiledMotionIR?.entities.find((e: any) => e.kind === 'project-module' && e.shotIds.includes(shot.id));
  const projectEvent: any = compiledMotionIR?.events.find((e: any) => e.entityId === project?.id && e.action?.type === 'projectConstruction');
  const field: any = compiledMotionIR?.entities.find((e: any) => e.kind === 'capability' && e.capability === 'structured-information-field' && e.shotIds.includes(shot.id));
  const fieldEvent: any = compiledMotionIR?.events.find((e: any) => e.entityId === field?.id && e.action?.phraseId === 'MAKE_ROOM_FOR_ANCHOR');
  if (!project || !field || !projectEvent || !fieldEvent ||
      projectEvent.action.fieldEntityId !== field.id ||
      frame < projectEvent.startGlobalFrame || frame > projectEvent.endGlobalFrame ||
      frame < fieldEvent.startGlobalFrame || frame > fieldEvent.endGlobalFrame ||
      project.moduleId !== (film as any).projectModuleContract?.moduleId) {
    throw Error('Hybrid project/field MotionIR ownership mismatch');
  }
  const fieldSample: any = evaluateStructuredField(field.spec, fieldEvent, frame, {width, height, fps: film.fps});
  const contract=(film as any).projectModuleContract;
  const result:any=validateProjectOutput(evaluate(project.spec,frame,projectMotionContext({width,height,fps:film.fps,fieldSample},projectEvent,frame)),contract,fieldSample);
  const positions = new Map<string, any>(result.glyphPositions.map((g: any) => [g.id, g]));
  const glyphSize = Math.max(10, Math.min(height / Math.max(6, field.spec.lanes.count) * .49,
    (width / (65 / field.spec.lanes.spacing)) * .9));
  const a = field.spec.appearance;
  return <AbsoluteFill style={{background: a.background}}>
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} data-hybrid="project-relay-reflows-field">
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <ProjectPrimitives items={result.primitives} extended={contract.primitiveVersion===2} legacyField={contract.primitiveVersion!==2}/>
      </g>
      <g fontFamily={a.fieldFont ?? 'IBM Plex Mono'} fontSize={glyphSize} textAnchor="middle" dominantBaseline="middle" fill={a.field}>
        {fieldSample.glyphs.map((g: any) => {
          const transformed = positions.get(g.id);
          if (!transformed) throw Error('Hybrid module omitted a field glyph identity: ' + g.id);
          return <text key={g.id} x={transformed.x} y={transformed.y} opacity={g.alpha * .78}
            data-material-id={g.id}>{g.token}</text>;
        })}
      </g>
      <g fontFamily={a.anchorFont ?? 'ZCOOL QingKe HuangYou'} textAnchor="middle" dominantBaseline="middle" fill={a.anchor}>
        {fieldSample.anchors.map((anchor: any) => <text key={anchor.id} x={anchor.x} y={anchor.y}
          fontSize={anchor.fontSize} opacity={anchor.alpha * .55}>{anchor.text}</text>)}
      </g>
    </svg>
  </AbsoluteFill>;
};
