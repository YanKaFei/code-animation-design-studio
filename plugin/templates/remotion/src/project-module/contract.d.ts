/** Ambient authoring types available without importing any project code. */
type ProjectMotionPhase={state:'before'|'active'|'after';progress:number;startFrame:number;endFrame:number};
type ProjectMotionContext={
 width:number;height:number;fps:number;
 phases:Readonly<Record<string,ProjectMotionPhase|undefined>>;
 musicBindings:ReadonlyArray<{localFrame:number;targetParameter:string;visualEvent:string;musicEventRef:{sourceId:string;globalFrame:number;clipOriginFrame:number}}>;
 fieldSample?:{glyphs:ReadonlyArray<{id:string;x:number;y:number;token:string;alpha:number;lane?:number}>};
};
type ProjectPaint={id:string;layer?:number;fill?:string;stroke?:string;strokeWidth?:number;opacity?:number};
type ProjectCoverageMap={width:number;height:number;values:ReadonlyArray<number>};
type ProjectInkPlate={id:string;ink:string;coverage:number;opacity:number;pitch:number;angle:number;offsetX:number;offsetY:number;coverageMap?:ProjectCoverageMap};
type ProjectPrimitive=ProjectPaint&(
 {kind:'line';x1:number;y1:number;x2:number;y2:number}|
 {kind:'path';d:string}|
 {kind:'circle';cx:number;cy:number;r:number}|
 {kind:'text';x:number;y:number;text:string;fontSize?:number}|
 {kind:'rect';x:number;y:number;width:number;height:number;rx?:number}|
 {kind:'ellipse';cx:number;cy:number;rx:number;ry:number}|
 {kind:'ink-screen';x:number;y:number;width:number;height:number;paper?:string;texture?:{seed:number;tooth:number;mottle:number;fibre:number;inkVariation:number};plates:ReadonlyArray<ProjectInkPlate>}|
 ({kind:'point-cloud';x:number;y:number;width:number;height:number;eye:ReadonlyArray<number>;target:ReadonlyArray<number>;rotation:ReadonlyArray<number>;fov:number;radius:number;ink:string;rasterWidth:number;rasterHeight:number}&(
  {surface:{type:'mobius'|'knot'|'superellipsoid'|'ribbon';nu:number;nv:number;tube?:number;p?:number;q?:number;exponent?:number}}|
  {points:ReadonlyArray<{xyz:ReadonlyArray<number>;ink?:string}>}))|
 {kind:'spectral-panel';x:number;y:number;width:number;height:number;mode:'blackbody'|'thin-film'|'emission';range:readonly [number,number];kelvin:number;steps:number;angle?:number;index?:number;substrateIndex?:number;exposure?:number}|
 {kind:'diffraction-exposure';x:number;y:number;width:number;height:number;rows:number;columns:number;aperture:ReadonlyArray<readonly [number,number,number]>;extent:number;wavelengthNm:number;contrast:number}|
 {kind:'polygon'|'polyline';points:ReadonlyArray<readonly [number,number]>}
);
type ProjectMotionResult={primitives:ReadonlyArray<ProjectPrimitive>;glyphPositions?:ReadonlyArray<{id:string;x:number;y:number}>;trace?:unknown};
