import {inkScreenBudget,validateInkScreen} from './ink-screen.mjs';
import {cloudBudget,validateCloud} from '../project-modules/reference-effects/cloud.mjs';
import {validateOpticalPanel} from '../project-modules/reference-effects/optical-panel.mjs';
import {validateExposure} from '../project-modules/reference-effects/exposure.mjs';
const base=['line','path','circle','text'];
export const acceptsProjectPrimitive=(kind,extended)=>base.includes(kind)||extended===true&&['rect','ellipse','polyline','polygon','ink-screen','point-cloud','spectral-panel','diffraction-exposure'].includes(kind);

const dimensions={line:['x1','y1','x2','y2'],path:[],circle:['cx','cy','r'],text:['x','y'],
 rect:['x','y','width','height'],ellipse:['cx','cy','rx','ry'],polyline:[],polygon:[],'ink-screen':['x','y','width','height'],'point-cloud':['x','y','width','height'],'spectral-panel':['x','y','width','height'],'diffraction-exposure':['x','y','width','height']};
const nonnegative=new Set(['r','rx','ry','width','height','strokeWidth','fontSize']);
const color=c=>typeof c==='string'&&/^(?:#[a-f0-9]{3,8}|[a-z]{1,24}|rgba?\([0-9.,% /]+\)|hsla?\([0-9.,% /]+\))$/i.test(c);
export function validateProjectOutput(result,contract,fieldSample){
 if(!result||!Array.isArray(result.primitives))throw Error('Invalid project module primitives');
 const ids=new Set(),strict=contract.primitiveVersion===2;let inkCost=0,cloudCost=0,cloudRaster=0,opticalSteps=0,exposureWork=0;
 for(const p of result.primitives){
  if(!p||typeof p.id!=='string'||!p.id||ids.has(p.id)||!contract.outputPrimitives.includes(p.kind)||!acceptsProjectPrimitive(p.kind,strict))throw Error('Invalid primitive identity or type');
  ids.add(p.id);
  for(const [key,value] of Object.entries(p))
   if(typeof value==='number'&&!Number.isFinite(value))throw Error('Nonfinite primitive '+key+' ('+p.id+')');
  if(!strict)continue;
  if(p.kind==='diffraction-exposure'){exposureWork+=validateExposure(p);if(exposureWork>4_200_000)throw Error('Total diffraction frame budget exceeded');}
  if(p.kind==='spectral-panel'){opticalSteps+=validateOpticalPanel(p);if(opticalSteps>1024)throw Error('Total spectral panel budget exceeded');}
  if(p.kind==='point-cloud'){cloudCost+=validateCloud(p);cloudRaster+=p.rasterWidth*p.rasterHeight;if(cloudCost>cloudBudget||cloudRaster>150000)throw Error('Total point-cloud frame budget exceeded');}
  if(p.kind==='ink-screen'){inkCost+=validateInkScreen(p);if(inkCost>inkScreenBudget)throw Error('Total vector ink screen budget exceeded');}
  for(const key of dimensions[p.kind])if(!Number.isFinite(p[key])||(nonnegative.has(key)&&p[key]<0))throw Error('Invalid '+key+' for '+p.id);
  for(const key of nonnegative)if(p[key]!==undefined&&(!Number.isFinite(p[key])||p[key]<0))throw Error('Invalid '+key+' for '+p.id);
  if(p.opacity!==undefined&&(!Number.isFinite(p.opacity)||p.opacity<0||p.opacity>1))throw Error('Invalid opacity for '+p.id);
  if(p.layer!==undefined&&!Number.isSafeInteger(p.layer))throw Error('Invalid layer for '+p.id);
  for(const key of ['fill','stroke'])if(p[key]!==undefined&&!color(p[key]))throw Error('Unsupported paint for '+p.id);
  if(p.kind==='path'&&(typeof p.d!=='string'||!/^[Mm][\dMLHVCSQTAZmlhvcsqtazEe+.,\s-]+$/.test(p.d)))throw Error('Invalid SVG path for '+p.id);
  if(p.kind==='text'&&typeof p.text!=='string')throw Error('Invalid text for '+p.id);
  if(['polyline','polygon'].includes(p.kind)&&(!Array.isArray(p.points)||p.points.length<(p.kind==='polygon'?3:2)||
    p.points.some(point=>!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))))throw Error('Invalid points for '+p.id);
 }
 if(fieldSample){
  const expected=new Set(fieldSample.glyphs.map(g=>g.id));
  if(!Array.isArray(result.glyphPositions)||result.glyphPositions.length!==expected.size||
     result.glyphPositions.some(g=>!g||!expected.delete(g.id)||!Number.isFinite(g.x)||!Number.isFinite(g.y)))
   throw Error('Hybrid glyph identity or position mismatch');
 }
 return result;
}
export const orderPrimitives=items=>[...items].sort((a,b)=>(a.layer??0)-(b.layer??0));
