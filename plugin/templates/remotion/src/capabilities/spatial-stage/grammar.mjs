export const CAPABILITY_ID='spatial-stage';
export const PHRASE_ID='FLAT_TO_STAGE';
export const VISUAL_ROLES=Object.freeze(['flatGraphic','perspectivePlane','spatialContainer','typographySurface','supportSurface']);
const finite=Number.isFinite;
const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(finite);
const color=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const keys=(list,label,limit,fields)=>{
 if(!Array.isArray(list)||list.length<2||list[0].frame!==0||list.at(-1).frame!==limit-1)throw Error(`SpatialStage ${label} endpoint keys`);
 for(let i=0;i<list.length;i++){const k=list[i];if(!Number.isInteger(k.frame)||k.frame<0||k.frame>=limit||(i&&k.frame<=list[i-1].frame))throw Error(`SpatialStage ${label} key order`);for(const f of fields)if(!vector(k[f],3))throw Error(`SpatialStage ${label} ${f}`);}
};
export function validateSpatialStageSpec(s){
 if(!s||s.capability!==CAPABILITY_ID||typeof s.id!=='string'||!s.id||!Number.isInteger(s.seed))throw Error('SpatialStage identity');
 const t=s.timing;if(!Number.isInteger(t?.startFrame)||t.startFrame<0||!Number.isInteger(t.durationFrames)||t.durationFrames<60)throw Error('SpatialStage canonical timing');
 const c=s.camera;if(!c||typeof c.id!=='string'||!c.id||c.projection!=='perspective'||!finite(c.fov)||c.fov<25||c.fov>80||!finite(c.near)||!finite(c.far)||c.near<=0||c.far<=c.near||!Array.isArray(c.keys)||c.keys.length<2||c.keys[0].frame!==0||c.keys.at(-1).frame!==t.durationFrames-1)throw Error('SpatialStage camera projection');
 for(let i=0;i<c.keys.length;i++){const k=c.keys[i];if(!Number.isInteger(k.frame)||k.frame<0||k.frame>=t.durationFrames||(i&&k.frame<=c.keys[i-1].frame)||!vector(k.position,3)||!vector(k.target,3)||Math.hypot(...k.position.map((v,j)=>v-k.target[j]))<.2)throw Error('SpatialStage camera key');}
 if(c.coupledToSurfaceId!==undefined&&typeof c.coupledToSurfaceId!=='string')throw Error('SpatialStage camera coupling identity');
 if(!Array.isArray(s.surfaces)||s.surfaces.length<1||new Set(s.surfaces.map(x=>x.id)).size!==s.surfaces.length)throw Error('SpatialStage stable surface identities');
 const byId=new Map(s.surfaces.map(x=>[x.id,x]));
 for(const x of s.surfaces){
  if(typeof x.id!=='string'||!x.id||!['plane','curvedPlane','floor'].includes(x.geometry?.kind)||!finite(x.geometry.width)||!finite(x.geometry.height)||x.geometry.width<=0||x.geometry.height<=0||x.geometry.width>30||x.geometry.height>30)throw Error('SpatialStage surface geometry');
  if(x.geometry.kind==='curvedPlane'&&(!finite(x.geometry.arc)||x.geometry.arc<.15||x.geometry.arc>1.5))throw Error('SpatialStage curved geometry arc');
  if(!color(x.material?.fill)||!color(x.material?.edge)||!color(x.material?.ink)||!finite(x.material?.roughness)||x.material.roughness<0||x.material.roughness>1)throw Error('SpatialStage surface material');
  if(!['text','grid','materialField','structuredField','blank'].includes(x.content?.kind)||typeof x.content?.title!=='string')throw Error('SpatialStage surface content');
  if(!Number.isInteger(x.revealFrame)||x.revealFrame<0||x.revealFrame>=t.durationFrames||!Number.isInteger(x.contentFrame)||x.contentFrame<x.revealFrame||x.contentFrame>=t.durationFrames)throw Error('SpatialStage surface lifecycle');
  keys(x.poseKeys,`surface ${x.id}`,t.durationFrames,['position','rotation','scale']);
  if(x.poseKeys.some(k=>k.scale.some(v=>v<=0)))throw Error('SpatialStage surface positive scale');
  if(!Array.isArray(x.roleTrack)||!x.roleTrack.length||x.roleTrack[0].frame!==0||x.roleTrack.some((v,i)=>!Number.isInteger(v.frame)||v.frame<0||v.frame>=t.durationFrames||(i&&v.frame<=x.roleTrack[i-1].frame)||!VISUAL_ROLES.includes(v.role)))throw Error('SpatialStage visual role track');
  if(x.parentId!==undefined&&(!byId.has(x.parentId)||x.parentId===x.id))throw Error('SpatialStage containment parent');
 }
 for(const x of s.surfaces){let parent=x.parentId,seen=new Set([x.id]);while(parent){if(seen.has(parent))throw Error('SpatialStage containment cycle');seen.add(parent);parent=byId.get(parent)?.parentId;}}
 if(c.coupledToSurfaceId&&!byId.has(c.coupledToSurfaceId))throw Error('SpatialStage camera anchor missing');
 if(!s.takeover||!byId.has(s.takeover.surfaceId)||!Number.isInteger(s.takeover.atFrame)||s.takeover.atFrame<0||s.takeover.atFrame>=t.durationFrames||s.takeover.fromRole!=='flatGraphic'||!['spatialContainer','typographySurface'].includes(s.takeover.toRole))throw Error('SpatialStage takeover identity');
 const roles=byId.get(s.takeover.surfaceId).roleTrack;if(!roles.some(r=>r.role==='flatGraphic')||!roles.some(r=>r.frame>=s.takeover.atFrame&&r.role===s.takeover.toRole))throw Error('SpatialStage takeover role transition');
 if(s.binding&&(!s.binding.carrierId||s.binding.mode!=='screenRayAtDepth'||!finite(s.binding.depthPlane)))throw Error('SpatialStage carrier binding');
 if(!color(s.background))throw Error('SpatialStage background');
 return s;
}
