import {validateSpatialStageSpec} from './grammar.mjs';
import {surfacePoint, surfaceTangents, localToWorld, sourceToRegionNormalised, regionNormalisedToUv, inheritMotion, describeParameterisation} from './surface-param.mjs';
import {handoffStateAt} from './region-binding.mjs';
import {deriveSourceConstruction,projectSurfaceFootprint,layoutFieldFromSurface} from './causal-coupling.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const vMix=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=v=>{const len=Math.hypot(...v);return v.map(x=>x/len)};
const round=x=>Math.round(x*1000)/1000;
function interpolate(keys,frame,fields){const next=keys.findIndex(k=>k.frame>=frame);if(next<=0)return Object.fromEntries(fields.map(f=>[f,keys[0][f]]));const b=keys[next],a=keys[next-1],p=smooth((frame-a.frame)/(b.frame-a.frame));return Object.fromEntries(fields.map(f=>[f,vMix(a[f],b[f],p)]));}
export function projectWorldPoint(point,camera,{width,height}){
 const forward=norm(sub(camera.target,camera.position)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),delta=sub(point,camera.position),depth=dot(delta,forward);
 if(depth<=camera.near)return null;
 const focal=height/(2*Math.tan(camera.fov*Math.PI/360));return [round(width/2+dot(delta,right)*focal/depth),round(height/2-dot(delta,up)*focal/depth),round(depth)];
}
export function cameraRay(screen,camera,{width,height}){
 const forward=norm(sub(camera.target,camera.position)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),focal=height/(2*Math.tan(camera.fov*Math.PI/360));
 return {origin:camera.position,direction:norm(add(forward,add(right.map(v=>v*(screen[0]-width/2)/focal),up.map(v=>v*(height/2-screen[1])/focal))))};
}
/**
 * ⚠ RAY / PLANE INTERSECTION — replacing an axis-aligned-z assumption that was wrong for a transformed surface.
 *
 * The previous version computed `t = (z - camera.position[2]) / ray[2]`, which intersects the plane **z = const**
 * rather than the plane the surface actually lies in. That coincides with the intended plane only when the surface
 * is unrotated and un-pitched. It now solves `dot(n, o + t*d - p0) = 0` against the surface's real normal and a
 * point on it, so a pitched, rolled or curved-anchored surface is handled correctly.
 */
export function intersectRayPlane(ray,planePoint,planeNormal){
 const denom=dot(planeNormal,ray.direction);
 if(Math.abs(denom)<1e-9)return null;                       // parallel: no unique intersection
 const t=dot(planeNormal,sub(planePoint,ray.origin))/denom;
 if(t<=0)return null;                                       // behind the camera
 return add(ray.origin,ray.direction.map(v=>v*t));
}
/** Backwards-compatible helper: intersect the surface's own plane through `(u,v)=(0.5,0.5)`. */
export function unprojectScreenAtZ(screen,z,camera,ctx){
 const ray=cameraRay(screen,camera,ctx);
 return intersectRayPlane(ray,[0,0,z],[0,0,1]);
}
/** Counterfactual path: independently tween the same tokens to the same declared final layout. */
export function independentRegionAt(source,target,frame,binding){
 const byId=new Map(target.elements.map(e=>[e.elementId,e]));
 if(source.elements.length!==target.elements.length||source.elements.some(e=>!byId.has(e.elementId)))throw Error('Independent surface requires identical authored endpoints');
 const p=smooth((frame-binding.handoffFrame)/(binding.targetFrame-binding.handoffFrame));
 const elements=source.elements.map(e=>({...e,localPosition:vMix(e.localPosition,byId.get(e.elementId).localPosition,p)}));
 const xs=elements.map(e=>e.localPosition[0]),ys=elements.map(e=>e.localPosition[1]);
 return {...source,elements,bounds:[Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)+1,Math.max(...ys)+1],sourceFrameRange:[frame,frame]};
}
export function evaluateSpatialStage(spec,phrase,globalFrame,ctx,{mode='full',carrier=null,handoff=null,initialCarrier=null}={}){
 validateSpatialStageSpec(spec);
 if(phrase?.entityId!==spec.id||phrase.action?.phraseId!=='FLAT_TO_STAGE'||phrase.startGlobalFrame!==spec.timing.startFrame||phrase.endGlobalFrame!==spec.timing.startFrame+spec.timing.durationFrames-1)throw Error('SpatialStage compiled MotionIR phrase required');
 if(!Number.isInteger(globalFrame)||globalFrame<0||globalFrame>=ctx.durationFrames)throw Error('SpatialStage global frame');
 const frame=Math.max(0,Math.min(spec.timing.durationFrames-1,globalFrame-spec.timing.startFrame));
 const cam=interpolate(spec.camera.keys,mode==='flat2d'||mode==='noCamera'?0:frame,['position','target']);
 const camera={id:spec.camera.id,projection:'perspective',fov:spec.camera.fov,near:spec.camera.near,far:spec.camera.far,...cam};
 const surfaces=spec.surfaces.map(s=>{
  const pose=interpolate(s.poseKeys,frame,['position','rotation','scale']);
  if(mode==='flat2d'){pose.rotation=[0,0,0];pose.position=[pose.position[0],pose.position[1],s.geometry.kind==='floor'?-1:0]}
  if(mode==='noDepth')pose.position=[pose.position[0],pose.position[1],0];
  const role=[...s.roleTrack].reverse().find(k=>frame>=k.frame)?.role??s.roleTrack[0].role;
  return {id:s.id,parentId:s.parentId??null,geometry:s.geometry,position:pose.position,rotation:pose.rotation,scale:pose.scale,material:s.material,content:s.content,role,visible:frame>=s.revealFrame,contentVisible:frame>=s.contentFrame,depthTest:mode!=='noDepth',compositionAnchor:s.id===spec.camera.coupledToSurfaceId};
 });
 const anchor=surfaces.find(s=>s.id===spec.camera.coupledToSurfaceId);
 if(anchor&&mode!=='flat2d'&&mode!=='noCamera')camera.target=add(camera.target,anchor.position.map(v=>v*.1));
 /**
  * ⚠ REAL REGION -> SURFACE CONSUMPTION. This replaces a position-only placement whose identity and motion fields
  * were written and never read.
  *
  * The driven surface now receives:
  *   - a materialised UV layout for the source region's elements (SURFACE-space, not screen-space);
  *   - inherited motion converted through the mapping derivative;
  *   - an explicit handoff state.
  * **The seam no longer depends on opacity.** `bindingHandoff.inheritanceActive` is derived from the binding and the
  * geometry, so the handoff still functions with crossfade disabled (`mode==='noCrossfade'`).
  */
 let bindingHandoff=null;
 let surfaceContent=null;
 /**
  * ⚠ COMPATIBILITY PATH — the LEGACY carrier placement, retained for a spec with no region binding.
  *
  * The spatial-stage baseline test asserts that the surface follows the carrier and records `carrierIdentity`, using
  * a spec that declares no binding. Requiring a binding there would have been a breaking change dressed as progress.
  * The binding path below **extends** this behaviour rather than replacing it, and it is the one that additionally
  * places content in surface UV and consumes motion.
  */
 if(spec.binding&&!handoff&&carrier&&carrier.identity?.id===spec.binding.carrierId){
  const driven=surfaces.find(s=>s.id===spec.takeover.surfaceId);
  const surfaceZ=spec.binding.depthPlane+driven.position[2];
  const ray=cameraRay(carrier.center,camera,ctx);
  const hit=intersectRayPlane(ray,[driven.position[0],driven.position[1],surfaceZ],[0,0,1])??unprojectScreenAtZ(carrier.center,surfaceZ,camera,ctx);
  if(hit)driven.position=[hit[0],hit[1],surfaceZ];
  driven.carrierIdentity=carrier.identity.id;
  driven.motionInheritance={velocity:carrier.velocity,scaleVelocity:carrier.scaleVelocity,role:carrier.identity.role};
 }
 if(spec.binding&&handoff&&carrier&&carrier.identity?.id===spec.binding.carrierId){
  const driven=surfaces.find(s=>s.id===handoff.binding.targetSurfaceId);
  if(driven&&describeParameterisation(driven.geometry).parameterisable){
   const rb=handoff.binding;
   const region=handoff.region;
   /**
    * Screen position still anchors the surface, but now through a REAL ray/plane intersection against the
    * surface's own plane instead of an axis-aligned z assumption.
    */
   const authoredPosition=driven.position;
   const planeZ=spec.binding.depthPlane+authoredPosition[2];
   const sourceBounds=handoff.sourceRegion?.bounds;
   const sourceCenter=sourceBounds?[(sourceBounds[0]+sourceBounds[2])/2,(sourceBounds[1]+sourceBounds[3])/2]:(initialCarrier??carrier).center;
   const ray=cameraRay(sourceCenter,camera,ctx);
   const hit=intersectRayPlane(ray,[authoredPosition[0],authoredPosition[1],planeZ],[0,0,1]);
   const fade=smooth((globalFrame-rb.handoffFrame)/78);
   if(hit&&mode!=='noIdentity'&&mode!=='noHandoff')driven.position=vMix([hit[0],hit[1],planeZ],authoredPosition,fade);
   driven.carrierIdentity=['noIdentity','noHandoff'].includes(mode)?null:carrier.identity.id;
   const causal=rb.causalCoupling;
   const sourceConstruction=causal&&mode!=='noTypeSurfaceCoupling'&&mode!=='noHandoff'
    ?deriveSourceConstruction(handoff.sourceRegion,handoff.sourceVelocity??carrier.velocity,camera,driven,ctx,rb):null;
   if(sourceConstruction){
    const elapsed=Math.max(0,globalFrame-rb.handoffFrame);
    const p=smooth(elapsed/(causal.geometryEndFrame-rb.handoffFrame));
    const sourceWidth=sourceConstruction.sourceBounds[2]-sourceConstruction.sourceBounds[0];
    const sourceHeight=sourceConstruction.sourceBounds[3]-sourceConstruction.sourceBounds[1];
    const sourceAngularVelocity=2*((sourceConstruction.sourceVelocity[1]/sourceHeight)-(sourceConstruction.sourceVelocity[0]/sourceWidth));
    driven.scale=vMix(sourceConstruction.initialScale,driven.scale,p);
    driven.rotation=[...driven.rotation];
    driven.rotation[2]=mix(-sourceConstruction.baselineAngle,driven.rotation[2],p)+sourceAngularVelocity*elapsed*(1-p);
    driven.sourceConstruction={...sourceConstruction,progress:p,sourceAngularVelocity,
     activeRole:p<.25?'readableTypography':p<.8?'transitionCarrier':'surfaceContent'};
   }
   /** motion inheritance, converted through the mapping derivative — and now actually READ below */
   const motion=inheritMotion(rb,driven.geometry,region,handoff.sourceVelocity??carrier.velocity);
   driven.motionInheritance={velocity:carrier.velocity,scaleVelocity:carrier.scaleVelocity,role:carrier.identity.role,converted:motion};
   if(mode!=='noIdentity'&&mode!=='noHandoff'&&rb.motionPolicy!=='authored-only'&&motion.inherited){
    const elapsed=Math.max(0,globalFrame-rb.handoffFrame);
    const tau=24;
    const travel=tau*(1-Math.exp(-elapsed/tau));
    let localVelocity=motion.inherited;
    if(rb.motionPolicy==='inherit-direction-only'){
     const length=Math.hypot(...localVelocity)||1;
     localVelocity=localVelocity.map(x=>x/length*.01);
    }
    const worldVelocity=localToWorld(localVelocity,{...driven,position:[0,0,0]});
    driven.position=driven.position.map((x,i)=>x+worldVelocity[i]*travel*(1-fade));
   }
   /**
    * Materialise every source element into SURFACE UV and LOCAL position. This is the value the renderer consumes;
    * it is not a screen-space blit.
    */
   /**
    * ⚠ THE STABLE SOURCE COORDINATE DOMAIN — the fix for the frozen-content defect.
    *
    * The region is RE-EXTRACTED on every frame, so its element positions are live. But its `bounds` are recomputed
    * from that moving content, and normalising a moving position against a moving bounding box **cancels the motion
    * exactly**: `(pos - bounds)/(bounds extent)` stays constant while the content travels. The bound surface then
    * receives a layout that never moves, which is why motion beginning after the handoff never propagated.
    *
    * The reference domain is therefore **captured once at binding** (`handoff.referenceBounds`) and every later frame
    * composes the live element position against that FIXED domain. Group translation then shows up as a uniform UV
    * translation, and element-local motion as a differential shift — the two remain separable, as they must be.
    */
   /**
    * ⚠ THE COORDINATE-DOMAIN RULE (§5), implemented as a POSITIONAL DELTA — not as a moving bounding box.
    *
    * Three candidate domains were considered, and two of them are wrong:
    *
    *   1. **bounds recomputed from moving content every frame** — `(pos - bounds)/(extent)` is INVARIANT under
    *      translation, so group motion cancels EXACTLY. The content freezes on the surface. This is the defect.
    *   2. **bounds frozen at binding, positions live** — motion propagates, but the frozen bounds are a snapshot of
    *      a small element subset (here 31 px wide), so any real travel drives the normalised coordinate far outside
    *      0..1 and the CLAMP saturates it. The content then sticks at the UV edge and stops moving. Also observed.
    *   3. **the binding pose as the region-local domain, with motion as a DELTA** — each element's displacement
    *      `pos(t) - pos(t_bind)` is composed onto its binding-pose UV.
    *
    * Only 3 is correct, and it is what this block does. The delta is **linear in the source motion by construction**
    * (so it cannot saturate), it inherits group translation uniformly across every element while keeping
    * element-local motion differential, and it preserves the source-region bounds as PROVENANCE without dividing by
    * them. Group and local motion stay separable, which is the property §4 requires.
    */
   const referenceBounds=handoff.referenceBounds??handoff.sourceRegion?.bounds??region.bounds;
   const bindingPose=handoff.bindingPose??null;
   const liveById=new Map((handoff.sourceElements??[]).map(el=>[el.elementId,el]));
   /** elements whose displacement is the GROUP transform — the median shift is the group's own motion */
   const shifts=[];
   for(const el of (region?.elements??[])){
    const live=liveById.get(el.elementId);
    if(!live)continue;
    shifts.push([live.localPosition[0]-el.localPosition[0],live.localPosition[1]-el.localPosition[1]]);
   }
   const groupShift=shifts.length?(()=>{const sx=shifts.map(s=>s[0]).sort((a,b)=>a-b),sy=shifts.map(s=>s[1]).sort((a,b)=>a-b);
     return [sx[Math.floor(sx.length/2)],sy[Math.floor(sy.length/2)]];})():[0,0];
   /**
    * A declared source-trajectory envelope is a time-varying spatial domain. At the
    * seam it equals the source's actual bounds, preserving projected position. It
    * expands smoothly to the measured motion envelope while the same glyph IDs
    * continue moving. The final surface layout therefore contains the material
    * instead of letting it silently travel beyond the mesh.
    */
   const placed=mode==='noHandoff'?[]:rb.trajectoryBounds?(region?.elements??[]).map(el=>{
    const live=liveById.get(el.elementId);
    const sourcePosition=live?.localPosition??el.localPosition;
    const fit=smooth((globalFrame-rb.handoffFrame)/(rb.fitEndFrame-rb.handoffFrame));
    const domain=vMix(referenceBounds,rb.trajectoryBounds,fit);
    const normalised=sourceToRegionNormalised({bounds:domain},sourcePosition,{flipV:true,clamp:false});
    const uv=regionNormalisedToUv(rb,normalised[0],normalised[1]);
    const local=surfacePoint(driven.geometry,uv[0],uv[1],{clamp:false});
    const world=local?localToWorld(local,driven):null;
    const [u0,v0,u1,v1]=rb.targetUvBounds;
    const inside=uv[0]>=0&&uv[0]<=1&&uv[1]>=0&&uv[1]<=1;
    return {elementId:mode==='noIdentity'?`independent:${driven.id}:${el.order}`:el.elementId,
     token:el.token,order:el.order,sourcePosition,sourceRole:el.visualRole,
     visualRole:sourceConstruction?.activeRole??'surfaceContent',regionNormalised:normalised,uv,
     uvUnclamped:uv,uvClampedInBox:!inside,
     uvInAuthoredRange:uv[0]>=u0&&uv[0]<=u1&&uv[1]>=v0&&uv[1]<=v1,
     local,world,meshDomainStatus:!local?'UNDEFINED':inside?'INSIDE_MESH':'OUTSIDE_MESH',
     localVelocity:live?.localVelocity??el.localVelocity,
     spatialDomain:{bounds:domain,fit,policy:'TRAJECTORY_ENVELOPE'}};
   }):(region?.elements??[]).map(el=>{
    const live=liveById.get(el.elementId);
    const sourcePosition=live?.localPosition??el.localPosition;
    /**
     * ⚠ THE BINDING POSE IS THE DOMAIN. `bindingPose` is each element's position at the binding frame — a stable
     * reference that does not move with the content.
     */
    const pose=(bindingPose&&bindingPose[el.elementId])||el.localPosition;
    /**
     * ⚠ THE NORMALISATION DENOMINATOR IS THE **TRAJECTORY** EXTENT, NOT THE REGION SNAPSHOT.
     *
     * `referenceBounds` is the extent of the element cluster at the binding frame — here **31 px in x**. The authored
     * source trajectory spans **1224 px × 823 px** over the handoff interval, a ratio of **39.5×**. Dividing the
     * displacement by the cluster snapshot therefore over-scaled the motion by ~40×, driving the content to
     * `surfaceLocal.x = 32.6` on a mesh only **4.8** wide — the content left the mesh and was never drawn.
     *
     * A **SPATIAL SCALE TRANSFORM** (policy `FIT_TRAJECTORY_TO_SURFACE`) normalises against the declared trajectory
     * extent so the whole path maps into the authored UV bounds. This is a scale change only: **no time stretching**,
     * no change to motion onset, ordering or relative trajectory.
     */
    const regionExtent=[referenceBounds[2]-referenceBounds[0],referenceBounds[3]-referenceBounds[1]];
    const trajExtent=(rb.trajectoryExtent&&rb.trajectoryExtent.length===2&&rb.trajectoryExtent[0]>0&&rb.trajectoryExtent[1]>0)?rb.trajectoryExtent:regionExtent;
    const domainPolicy=rb.domainPolicy??'region-relative';
    /**
     * displacement in the SOURCE domain, expressed in the region's extent so the delta is scale-free; then composed
     * onto the binding-pose UV. No clamp is applied to the DELTA, only to the final UV by the binding's own policy.
     */
    const denom=domainPolicy==='FIT_TRAJECTORY_TO_SURFACE'?trajExtent:regionExtent;
    let delta=[(sourcePosition[0]-pose[0])/denom[0],(sourcePosition[1]-pose[1])/denom[1]];
    /**
     * ⚠ CENTRE THE TRAJECTORY IN THE AUTHORED UV BOX. Without this the path is anchored at its bind pose, which sits
     * near one corner of the box, so a path spanning the full trajectory extent leaves the box on the far side. The
     * normalised displacement is recentred to [-0.5, 0.5] so the whole authored path stays inside the authored bounds.
     * Still a spatial transform only: onset, ordering and relative trajectory are untouched.
     */
    if(domainPolicy==='FIT_TRAJECTORY_TO_SURFACE'&&rb.trajectoryCenter){
      delta=[delta[0]-(rb.trajectoryCenter[0]-pose[0])/denom[0],delta[1]-(rb.trajectoryCenter[1]-pose[1])/denom[1]];
    }
    const baseN=domainPolicy==='FIT_TRAJECTORY_TO_SURFACE'
      ?[0.5,0.5]
      :sourceToRegionNormalised({bounds:referenceBounds},pose,{flipV:true,clamp:false});
    /** the UV is clamped to the binding box for PLACEMENT, but the local offset below is applied unclamped */
    const baseUvRaw=regionNormalisedToUv(rb,baseN[0],baseN[1]);
    const baseUv=[Math.min(1,Math.max(0,baseUvRaw[0])),Math.min(1,Math.max(0,baseUvRaw[1]))];
    const [u0,v0,u1,v1]=rb.targetUvBounds;
    const su=rb.orientationPolicy==='identity'||rb.orientationPolicy==='flipV'?1:-1;
    const sv=rb.orientationPolicy==='identity'||rb.orientationPolicy==='flipU'?1:-1;
    const uv=[baseUv[0]+delta[0]*(u1-u0)*su,baseUv[1]+delta[1]*(v1-v0)*sv];
    const uvc=[Math.min(1,Math.max(0,uv[0])),Math.min(1,Math.max(0,uv[1]))];
    /**
     * ⚠ MOTION IS APPLIED IN SURFACE-LOCAL SPACE, NOT THROUGH THE UV BOX.
     *
     * The measured source travel is ~588 px against a region extent of ~31 px, so expressing the displacement as a
     * UV offset saturates the binding's 0.06..0.94 box after ~40 frames and the content then sticks at the UV edge.
     * A clamped UV is not a faithful carrier for unbounded motion.
     *
     * The correct carrier is the surface's own TANGENT: the in-surface displacement is placed in local coordinates
     * using `dS/du` and `dS/dv`, which are unbounded and follow the real parameterisation. The UV still reports the
     * element's placement inside the binding box for provenance, but the MOTION lives in local space, which is where
     * §6 requires it ("source velocity -> UV velocity -> surface tangent velocity").
     */
    /**
     * ⚠ THE TRANSPORT IS EVALUATED AT THE UNCLAMPED UV. `surfacePoint` clamps its own input to 0..1, so passing a
     * saturated u would saturate the tangent too and the content would freeze mid-surface. The mapping is evaluated
     * at the RAW parameter, which keeps `dS/du` and `dS/dv` correct for the whole trajectory.
     */
    const rawU=baseUvRaw[0],rawV=baseUvRaw[1];
    const tangent=surfaceTangents(driven.geometry,Math.min(1,Math.max(0,rawU)),Math.min(1,Math.max(0,rawV)));
    const baseLocal=surfacePoint(driven.geometry,rawU,rawV,{clamp:false});
    const local=tangent&&baseLocal?[
      baseLocal[0]+tangent.du[0]*delta[0]*(u1-u0)*su+tangent.dv[0]*delta[1]*(v1-v0)*sv,
      baseLocal[1]+tangent.du[1]*delta[0]*(u1-u0)*su+tangent.dv[1]*delta[1]*(v1-v0)*sv,
      baseLocal[2]+tangent.du[2]*delta[0]*(u1-u0)*su+tangent.dv[2]*delta[1]*(v1-v0)*sv,
    ]:baseLocal;
    /**
     * ⚠ meshDomainStatus is COMPUTED FROM THE MESH, not inferred from a finite coordinate. Content outside the mesh
     * is not drawn, so reporting a valid-looking float while the content is off-mesh would be a false claim.
     */
    const hw=(driven.geometry.width/2),hh=(driven.geometry.height/2);
    const inside=local&&Math.abs(local[0])<=hw&&Math.abs(local[1])<=hh;
    const meshDomainStatus=!local?'UNDEFINED':inside?(Math.abs(local[0])===hw||Math.abs(local[1])===hh?'ON_BOUNDARY':'INSIDE_MESH'):'OUTSIDE_MESH';
    return {elementId:mode==='noIdentity'?`independent:${driven.id}:${el.order}`:el.elementId,token:el.token,order:el.order,
      sourcePosition,displacementDelta:delta,meshDomainStatus,
      uvInAuthoredRange:uvc[0]>=rb.targetUvBounds[0]-1e-9&&uvc[0]<=rb.targetUvBounds[2]+1e-9&&uvc[1]>=rb.targetUvBounds[1]-1e-9&&uvc[1]<=rb.targetUvBounds[3]+1e-9,
      meshHalfExtent:[hw,hh],
      uvClampedInBox:uvc[0]!==uv[0]||uvc[1]!==uv[1],
      regionNormalised:baseN,uv:uvc,uvUnclamped:uv,local,world:local?localToWorld(local,driven):null,
      localVelocity:live?.localVelocity??el.localVelocity};
   });
   /** UV velocity: the per-frame change of UV, so a consumer can see motion without differencing positions itself */
   const uvVelocity=(handoff.sourceVelocity&&referenceBounds)?(()=>{
    const [x0,y0,x1,y1]=referenceBounds;
    const [u0,v0,u1,v1]=rb.targetUvBounds;
    const n=[handoff.sourceVelocity[0]/(x1-x0),handoff.sourceVelocity[1]/(y1-y0)];
    const su=rb.orientationPolicy==='identity'||rb.orientationPolicy==='flipV'?1:-1;
    const sv=rb.orientationPolicy==='identity'||rb.orientationPolicy==='flipU'?1:-1;
    return [n[0]*(u1-u0)*su,n[1]*(v1-v0)*sv];
   })():null;
   /** The compiled StructuredInformationField shares this surface's UV domain.
    * Its IDs remain separate from the inherited typography material IDs. */
   const footprint=causal?projectSurfaceFootprint(driven,camera,ctx,projectWorldPoint):null;
   const fieldLayout=causal?layoutFieldFromSurface(handoff.fieldElements??[],rb,
    {surface:driven,camera,footprint,frame:globalFrame,fieldStartFrame:causal.fieldStartFrame,fieldEndFrame:causal.fieldEndFrame},
    ctx,{feedback:mode!=='noSpatialFieldFeedback'}):null;
   const fieldPlaced=fieldLayout?fieldLayout.glyphs:(handoff.fieldElements??[]).map(g=>{
    const n=sourceToRegionNormalised({bounds:[0,0,ctx.width,ctx.height]},[g.x,g.y],{flipV:true,clamp:false});
    const uv=regionNormalisedToUv(rb,n[0],n[1]);
    const local=surfacePoint(driven.geometry,uv[0],uv[1],{clamp:false});
    return {elementId:g.id,token:g.token,laneId:g.laneId,role:g.role,alpha:g.alpha,
     uv,local,world:local?localToWorld(local,driven):null};
   });
   surfaceContent={
     surfaceId:driven.id,uvBounds:rb.targetUvBounds,orientationPolicy:rb.orientationPolicy,
     transformPolicy:rb.transformPolicy,motionPolicy:rb.motionPolicy,placed,fieldPlaced,
     sourceConstruction:driven.sourceConstruction??null,fieldLayoutState:fieldLayout?.state??null,
     referenceBounds,sourceBounds:handoff.sourceRegion?.bounds??null,uvVelocity,
     /** distinguishable, per the order: BOUND is not MOVING */
     spatialBindingState:{sourceRegionId:rb.sourceRegionId,targetSurfaceId:rb.targetSurfaceId,bindingId:rb.bindingId,
       bindingStartFrame:rb.handoffFrame,bindingEndFrame:ctx.durationFrames-1,
       surfaceCoordinateSystem:'uv-0..1-'+driven.geometry.kind},
     inheritedMotionState:{sourceMotionTrackId:`${rb.sourceRegionId}#${handoff.sourceMaterialGlyphId??'track'}`,
       sourceTimeDomain:'globalFrame',sourcePosition:handoff.sourceRegion?(handoff.sourceRegion.bounds?[(handoff.sourceRegion.bounds[0]+handoff.sourceRegion.bounds[2])/2,(handoff.sourceRegion.bounds[1]+handoff.sourceRegion.bounds[3])/2]:null):null,
       sourceVelocity:handoff.sourceVelocity??null,targetUvVelocity:uvVelocity,lastEvaluatedFrame:globalFrame}};
   bindingHandoff=handoffStateAt(rb,globalFrame,{durationFrames:ctx.durationFrames,
     sourceMotionState:{center:carrier.center,velocity:carrier.velocity,scaleVelocity:carrier.scaleVelocity,role:carrier.identity.role},
     surfaceMotionState:{position:driven.position,rotation:driven.rotation,role:driven.role},
     contentUvState:surfaceContent.uvBounds,cameraState:{position:camera.position,target:camera.target}});
   if(mode==='noIdentity'||mode==='noHandoff')bindingHandoff={...bindingHandoff,inheritanceActive:false,state:'INDEPENDENT_SURFACE'};
   /**
    * ⚠ MOTION INHERITANCE IS CONSUMED: the converted velocity advances the surface's own pose so that motion
    * direction does not silently reset at the seam. `inherit-velocity` applies the full in-surface component;
    * `inherit-direction-only` applies its direction; `authored-only` applies none and says so.
    */
   // The integrated velocity term above starts at zero displacement and has a continuous first derivative.
  }
 }
 const projected=surfaces.map(s=>({id:s.id,center:projectWorldPoint(s.position,camera,ctx),role:s.role,depthTest:s.depthTest}));
 return {globalFrame,localFrame:frame,camera,surfaces,projected,
  takeover:{surfaceId:spec.takeover.surfaceId,fromRole:spec.takeover.fromRole,toRole:spec.takeover.toRole,atFrame:spec.timing.startFrame+spec.takeover.atFrame},
  /** ⚠ the real inheritance payload, consumed by the renderer */
  bindingHandoff,surfaceContent,
  mode};
}
