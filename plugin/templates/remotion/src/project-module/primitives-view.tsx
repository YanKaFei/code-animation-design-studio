import React from 'react';
import {orderPrimitives} from './primitives.mjs';
import {makeInkPlatePaths,inkPaperPaths} from './ink-screen.mjs';

import {exposurePaths} from '../project-modules/reference-effects/exposure.mjs';
import {panelColors} from '../project-modules/reference-effects/optical-panel.mjs';
import {projectCloud} from '../project-modules/reference-effects/cloud.mjs';

export function ProjectPrimitives({items,extended=false,legacyField=false}:{items:any[];extended?:boolean;legacyField?:boolean}) {
 const ordered=extended?orderPrimitives(items):items;
 return <>{ordered.map((p:any)=>{
  const paint={stroke:p.stroke,strokeWidth:p.strokeWidth??1,opacity:p.opacity??1};
  switch(p.kind){
   case 'line': return <line key={p.id} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} {...paint}/>;
   case 'path': return <path key={p.id} d={p.d} fill={extended?p.fill??'none':'none'} {...paint}/>;
   case 'circle': return legacyField?null:<circle key={p.id} cx={p.cx} cy={p.cy} r={p.r} fill={p.fill??'none'} stroke={p.stroke??'none'} strokeWidth={extended?p.strokeWidth??1:undefined} opacity={paint.opacity}/>;
   case 'text': return legacyField?null:<text key={p.id} x={p.x} y={p.y} fill={p.fill} fontSize={p.fontSize??12} fontFamily="monospace" opacity={paint.opacity}>{p.text}</text>;
   case 'rect': return extended?<rect key={p.id} x={p.x} y={p.y} width={p.width} height={p.height} rx={p.rx} fill={p.fill??'none'} {...paint}/>:null;
   case 'ellipse': return extended?<ellipse key={p.id} cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} fill={p.fill??'none'} {...paint}/>:null;
   case 'diffraction-exposure': {
    if(!extended)return null;
    const {ink,paths}=exposurePaths(p);
    return <svg key={p.id} x={p.x} y={p.y} width={p.width} height={p.height} viewBox={`0 0 ${p.columns} ${p.rows}`} preserveAspectRatio="none" opacity={paint.opacity} overflow="hidden">
     {paths.map(v=><path key={v.alpha} fill={ink} d={v.d} opacity={v.alpha}/>)}
    </svg>;
   }
   case 'spectral-panel': {
    if(!extended)return null;
    const colors=panelColors(p);
    return <g key={p.id} opacity={paint.opacity} shapeRendering="crispEdges">{colors.map((fill,i)=><rect key={i} x={p.x+p.width*i/colors.length} y={p.y} width={p.width/colors.length} height={p.height} fill={fill}/>)}</g>;
   }
   case 'point-cloud': {
    if(!extended)return null;
    const rendered=projectCloud(p);
    return <svg key={p.id} x={p.x} y={p.y} width={p.width} height={p.height} viewBox={`0 0 ${rendered.width} ${rendered.height}`} opacity={paint.opacity} overflow="hidden">
     {rendered.paths.map((v:{fill:string;d:string})=><path key={v.fill} fill={v.fill} d={v.d}/>)}
    </svg>;
   }
   case 'ink-screen': {
    if(!extended)return null;
    const plates=makeInkPlatePaths(p);
    return <svg key={p.id} x={p.x} y={p.y} width={p.width} height={p.height} viewBox={`0 0 ${p.width} ${p.height}`} overflow="hidden" opacity={paint.opacity} style={{isolation:'isolate'}}>
     {p.paper&&<rect width={p.width} height={p.height} fill={p.paper}/>}
     {inkPaperPaths(p).map(plane=><path key={plane.fill} d={plane.d} fill={plane.fill}/>)}
     {plates.map(plate=><path key={plate.id} d={plate.d} fill={plate.ink} opacity={plate.opacity} style={{mixBlendMode:'multiply'}}/>)}
    </svg>;
   }
   case 'polyline':
   case 'polygon': {
    if(!extended)return null;
    const Tag=p.kind as 'polyline'|'polygon';
    return <Tag key={p.id} points={p.points.map((point:number[])=>point.join(',')).join(' ')} fill={p.fill??'none'} {...paint}/>;
   }
   default: return null;
  }
 })}</>;
}
