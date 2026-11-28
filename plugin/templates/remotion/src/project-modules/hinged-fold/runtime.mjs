// Audited, project-level 2.5D mechanism. The same panel and mark IDs exist at every frame.
const finite = (n) => Number.isFinite(n);
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => { const p=clamp(x); return p*p*(3-2*p); };
const hex = (s) => /^#[0-9a-f]{6}$/i.test(s);
export const MODULE_ID = 'hinged-fold-v1';
export function validateHingedFoldSpec(spec) {
  if (spec?.moduleId !== MODULE_ID || typeof spec.id !== 'string' || !spec.id) throw Error('Unknown project module identity');
  if (!Number.isInteger(spec.panelCount) || spec.panelCount < 3 || spec.panelCount > 12) throw Error('panelCount must be 3..12');
  if (!['horizontal','vertical'].includes(spec.axis)) throw Error('Fold axis');
  for (const k of ['panelLength','panelSpan','foldAngleDeg','cameraYawDeg','cameraPitchDeg','cameraDolly']) if (!finite(spec[k])) throw Error('Invalid '+k);
  if (spec.panelLength <= 0 || spec.panelSpan <= 0 || spec.foldAngleDeg < 20 || spec.foldAngleDeg > 83 || Math.abs(spec.cameraYawDeg) > 30 || Math.abs(spec.cameraPitchDeg) > 25 || spec.cameraDolly < 0 || spec.cameraDolly > 4) throw Error('Fold geometry out of supported range');
  if (!Array.isArray(spec.tokens) || spec.tokens.length !== spec.panelCount || spec.tokens.some(t => typeof t !== 'string' || !t || [...t].length > 8)) throw Error('One short token per panel required');
  for (const k of ['background','face','faceAlternate','ink','accent','muted']) if (!hex(spec.palette?.[k])) throw Error('Invalid palette '+k);
  const t=spec.timing;
  if (!t || ![t.foldStart,t.foldEnd,t.durationFrames].every(Number.isInteger) || !(0 < t.foldStart && t.foldStart+8 < t.foldEnd && t.foldEnd < t.durationFrames-1)) throw Error('Invalid global-frame fold interval');
  if (!['full','no-hinge'].includes(spec.mode ?? 'full')) throw Error('Unsupported fold ablation');
  return spec;
}
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const scale=(a,s)=>a.map(v=>v*s);
function world(spec,u,v,z){return spec.axis==='horizontal'?[u,v,z]:[v,u,z];}
function cameraProject(spec,point,progress,{width,height}){
  const yaw=(spec.cameraYawDeg*Math.PI/180)*progress,pitch=(spec.cameraPitchDeg*Math.PI/180)*progress;
  const [x,y,z]=point;
  const xx=Math.cos(yaw)*x-Math.sin(yaw)*z,zz=Math.sin(yaw)*x+Math.cos(yaw)*z;
  const yy=Math.cos(pitch)*y-Math.sin(pitch)*zz,depth=Math.sin(pitch)*y+Math.cos(pitch)*zz;
  const flatSpan=spec.panelCount*spec.panelLength;
  const base=Math.min((spec.axis==='horizontal'?width:height)/(flatSpan*1.32),(spec.axis==='horizontal'?height:width)/(spec.panelSpan*2.2));
  const factor=base*10/(10-spec.cameraDolly*progress-depth);
  return {x:width*.5+xx*factor,y:height*.5-yy*factor,depth};
}
export function evaluateHingedFold(spec,globalFrame,viewport={width:1920,height:1080}){
  validateHingedFoldSpec(spec);
  if(!Number.isInteger(globalFrame)||globalFrame<0||globalFrame>=spec.timing.durationFrames) throw Error('GlobalFrame outside project module');
  const progress=smooth((globalFrame-spec.timing.foldStart)/(spec.timing.foldEnd-spec.timing.foldStart));
  const angle=(spec.mode==='no-hinge'?0:spec.foldAngleDeg)*Math.PI/180*progress;
  const advance=spec.panelLength*Math.cos(angle);
  const first=-spec.panelCount*advance*.5;
  const panels=[];
  for(let i=0;i<spec.panelCount;i++){
    const theta=(i%2===0?1:-1)*angle;
    const joint=[first+i*advance,0,i%2===0?0:spec.panelLength*Math.sin(angle)];
    const along=[spec.panelLength*Math.cos(theta),0,spec.panelLength*Math.sin(theta)];
    const across=[0,spec.panelSpan,0];
    const at=(a,b)=>world(spec,joint[0]+along[0]*a+across[0]*b,joint[1]+along[1]*a+across[1]*b,joint[2]+along[2]*a+across[2]*b);
    const corners=[at(0,-.5),at(1,-.5),at(1,.5),at(0,.5)];
    const projected=corners.map(p=>cameraProject(spec,p,progress,viewport));
    const mark=at(.5,0),markScreen=cameraProject(spec,mark,progress,viewport);
    const p0=cameraProject(spec,at(0,0),progress,viewport),p1=cameraProject(spec,at(1,0),progress,viewport);
    const q0=cameraProject(spec,at(0,-.5),progress,viewport),q1=cameraProject(spec,at(0,.5),progress,viewport);
    const basisX=[p1.x-p0.x,p1.y-p0.y],basisY=[q1.x-q0.x,q1.y-q0.y];
    panels.push({id:`${spec.id}:panel-${i}`,index:i,tokenId:`${spec.id}:mark-${i}`,token:spec.tokens[i],sourceU:(i+.5)*spec.panelLength-spec.panelCount*spec.panelLength*.5,worldCorners:corners,screenCorners:projected,markWorld:mark,markScreen,basisX,basisY,depth:projected.reduce((n,p)=>n+p.depth,0)/4,angleDeg:theta*180/Math.PI,role:progress<.1?'linear-timeline':progress>.94?'spatial-layer':'folding-material'});
  }
  // Occlusion is a painter-order approximation for planar non-intersecting hinges.
  return {moduleId:MODULE_ID,globalFrame,progress,panels,drawOrder:panels.map(p=>p.id).sort((a,b)=>panels.find(p=>p.id===a).depth-panels.find(p=>p.id===b).depth),hingeCount:spec.panelCount-1,sourceIdentity:panels.map(p=>p.id)};
}
