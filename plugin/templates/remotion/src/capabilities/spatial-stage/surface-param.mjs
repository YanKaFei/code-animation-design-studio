/**
 * SURFACE PARAMETERISATION — `(u,v) -> local 3D position`, for each geometry the renderer actually draws.
 *
 * ⚠ **THE GAP THIS CLOSES.** The audit found surfaces carried only `position/rotation/scale`; there was **no UV
 * domain at all**. Content was painted into a fixed 1024x576 canvas and stretched over the quad, so camera and
 * surface motion could not act on the content.
 *
 * ⚠ **THESE FUNCTIONS MIRROR THE THREE GEOMETRY THAT RENDERS.** `plane(u,v)` is the same quad as
 * `<planeGeometry args={[w,h]}/>` and `curvedPlane(u,v)` uses the same radius and angular span as
 * `<cylinderGeometry args={[radius,radius,h,48,1,true,-arc/2,arc]}/>`, including the `-radius` z offset the renderer
 * applies. **A formula that does not match the drawn mesh would be a second source of truth**, which is exactly the
 * class of defect the `unprojectScreenAtZ` audit already exposed.
 */

const finite = Number.isFinite;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** Radius of the cylindrical arc, identical to the renderer's `w / g.arc`. */
export function curvedRadius(geometry) {
  return geometry.width / geometry.arc;
}

/**
 * S(u,v) in the surface's LOCAL space. `u` runs left->right, `v` runs bottom->top, both 0..1.
 * The plane's local origin is its centre.
 */
export function surfacePoint(geometry, u, v, { clamp = true } = {}) {
  if (!geometry || !finite(u) || !finite(v)) return null;
  const { kind, width, height } = geometry;
  /**
   * ⚠ `clamp:false` is required by the MOTION path. A saturated parameter has a saturated derivative, so clamping
   * here would freeze transported motion at the surface edge. Placement clamps; transport does not.
   */
  const cu = clamp ? clamp01(u) : u;
  const cv = clamp ? clamp01(v) : v;
  const x = (cu - 0.5) * width;
  const y = (cv - 0.5) * height;
  if (kind === "plane" || kind === "floor") return [x, y, 0];
  if (kind === "curvedPlane") {
    const radius = curvedRadius(geometry);
    /** the renderer places the mesh at z = -radius and sweeps theta over [-arc/2, +arc/2] */
    const theta = (cu - 0.5) * geometry.arc;
    return [radius * Math.sin(theta), y, -radius + radius * Math.cos(theta)];
  }
  return null;
}

/** dS/du and dS/dv — the local mapping derivative. Needed to convert source motion into target-local motion. */
export function surfaceTangents(geometry, u, v) {
  if (!geometry) return null;
  const { kind, width, height } = geometry;
  if (kind === "plane" || kind === "floor") return { du: [width, 0, 0], dv: [0, height, 0] };
  if (kind === "curvedPlane") {
    const radius = curvedRadius(geometry);
    const theta = (clamp01(u) - 0.5) * geometry.arc;
    /** d/du of [r sin t, y, -r + r cos t] with t = (u-1/2)*arc  =>  arc * [r cos t, 0, -r sin t] */
    return { du: [geometry.arc * radius * Math.cos(theta), 0, -geometry.arc * radius * Math.sin(theta)], dv: [0, height, 0] };
  }
  return null;
}

/** The outward normal at (u,v). */
export function surfaceNormal(geometry, u, v) {
  if (!geometry) return null;
  if (geometry.kind === "plane" || geometry.kind === "floor") return [0, 0, 1];
  if (geometry.kind === "curvedPlane") {
    const radius = curvedRadius(geometry);
    const theta = (clamp01(u) - 0.5) * geometry.arc;
    /** the cylinder's outward radial direction, offset by the -radius centre */
    return [Math.sin(theta), 0, Math.cos(theta)];
  }
  return null;
}

/** Is this geometry parameterisable by the mapping above? */
export function isParameterisable(geometry) {
  if (!geometry || typeof geometry.kind !== "string") return false;
  if (!finite(geometry.width) || !finite(geometry.height) || geometry.width <= 0 || geometry.height <= 0) return false;
  if (geometry.kind === "plane" || geometry.kind === "floor") return true;
  if (geometry.kind === "curvedPlane") return finite(geometry.arc) && geometry.arc > 0 && curvedRadius(geometry) > 0;
  return false;
}

/** Full description, with the reason when it cannot be parameterised. */
export function describeParameterisation(geometry) {
  const supported = isParameterisable(geometry);
  return {
    kind: geometry?.kind ?? null,
    parameterisable: supported,
    reason: supported ? null : `geometry kind '${geometry?.kind}' has no surface mapping in this runtime`,
    uvDomain: supported ? [[0, 0], [1, 1]] : null,
    sample: supported ? surfacePoint(geometry, 0.5, 0.5) : null,
  };
}

/* ------------------------------------------------------------------ */
/* Region -> UV, and the motion derivative                             */

/**
 * Normalised source-region coordinates for an element position.
 *
 * ⚠ The region's `bounds` are in the SOURCE domain (film pixels). This is the ONLY place a source position becomes
 * normalised, and it divides by the REGION's extent — never by the film's.
 */
export function sourceToRegionNormalised(region, position, { flipV = false, clamp = true } = {}) {
  const [x0, y0, x1, y1] = region.bounds;
  const u = (position[0] - x0) / (x1 - x0);
  const v = (position[1] - y0) / (y1 - y0);
  /**
   * ⚠ `clamp:false` exists for the MOTION path. Clamping the reference coordinate makes a displacement that grows
   * past the region extent SATURATE: the value stops changing and the content freezes on the surface even though
   * the source keeps moving. Placement uses the clamped form; the binding-pose base of a motion delta must not.
   */
  const fu = flipV ? 1 - v : v;
  return clamp ? [clamp01(u), clamp01(fu)] : [u, fu];
}

/** Region-normalised -> target UV, honouring the UV rectangle and orientation of the binding. */
export function regionNormalisedToUv(binding, nu, nv) {
  const [u0, v0, u1, v1] = binding.targetUvBounds;
  let u = u0 + (u1 - u0) * nu;
  let v = v0 + (v1 - v0) * nv;
  switch (binding.orientationPolicy) {
    case "identity": break;
    case "flipU": u = u0 + (u1 - u0) * (1 - nu); break;
    case "flipV": v = v0 + (v1 - v0) * (1 - nv); break;
    case "rotate180": u = u0 + (u1 - u0) * (1 - nu); v = v0 + (v1 - v0) * (1 - nv); break;
    default: throw new Error(`RegionToSurfaceBinding '${binding.bindingId}': unsupported orientationPolicy '${binding.orientationPolicy}'`);
  }
  return [u, v];
}

/** local -> world, matching the renderer's <group position rotation scale>. */
export function localToWorld(local, surface) {
  const [sx, sy, sz] = surface.scale ?? [1, 1, 1];
  const p = [local[0] * sx, local[1] * sy, local[2] * sz];
  const [rx, ry, rz] = surface.rotation ?? [0, 0, 0];
  const cos = Math.cos, sin = Math.sin;
  /** Three applies XYZ order: R = Rx * Ry * Rz applied to the vector as R*v */
  let v = [
    p[0],
    p[1] * cos(rx) - p[2] * sin(rx),
    p[1] * sin(rx) + p[2] * cos(rx),
  ];
  v = [
    v[0] * cos(ry) + v[2] * sin(ry),
    v[1],
    -v[0] * sin(ry) + v[2] * cos(ry),
  ];
  v = [
    v[0] * cos(rz) - v[1] * sin(rz),
    v[0] * sin(rz) + v[1] * cos(rz),
    v[2],
  ];
  return [v[0] + surface.position[0], v[1] + surface.position[1], v[2] + surface.position[2]];
}

/**
 * ⚠ CONVERT SOURCE MOTION INTO TARGET-LOCAL MOTION using the mapping derivative.
 *
 * `v_local = J^-1 * v_source`, where J is the derivative of the composed source->surface map. The mapping is
 * affine (region normalise, then UV, then S(u,v)), so the derivative is the product of the linear parts. **This is
 * the "deliberate decision" the order requires: only the component the mapping can carry is inherited, and the
 * remainder is reported rather than silently dropped.**
 */
export function inheritMotion(binding, geometry, region, velocity) {
  if (!velocity) return { inherited: null, dropped: null, method: "no source velocity available" };
  /** 1. source -> region-normalised (per-axis scale) */
  const [x0, y0, x1, y1] = region.bounds;
  const n = [(velocity[0] ?? 0) / (x1 - x0), (velocity[1] ?? 0) / (y1 - y0)];
  /** 2. region-normalised -> UV */
  const [u0, v0, u1, v1] = binding.targetUvBounds;
  const su = binding.orientationPolicy === "identity" || binding.orientationPolicy === "flipV" ? 1 : -1;
  const sv = binding.orientationPolicy === "identity" || binding.orientationPolicy === "flipU" ? 1 : -1;
  const uv = [n[0] * (u1 - u0) * su, n[1] * (v1 - v0) * sv];
  /** 3. UV -> local, via the mapping derivative at the region's centre */
  const t = surfaceTangents(geometry, (u0 + u1) / 2, (v0 + v1) / 2);
  if (!t) return { inherited: null, dropped: [uv[0], uv[1]], method: "geometry not parameterisable" };
  const local = [
    t.du[0] * uv[0] + t.dv[0] * uv[1],
    t.du[1] * uv[0] + t.dv[1] * uv[1],
    t.du[2] * uv[0] + t.dv[2] * uv[1],
  ];
  /**
   * A 2D source determines only two degrees of freedom. The component of local motion along the surface NORMAL is
   * NOT derivable and is explicitly reported as dropped rather than invented.
   */
  const nrm = surfaceNormal(geometry, (u0 + u1) / 2, (v0 + v1) / 2);
  const alongNormal = nrm ? local[0] * nrm[0] + local[1] * nrm[1] + local[2] * nrm[2] : 0;
  return {
    inherited: local,
    /** the in-surface components that ARE determined */
    inSurface: [uv[0], uv[1]],
    dropped: [0, 0, alongNormal],
    method: "v_local = dS/du * du + dS/dv * dv, from region-normalised source velocity",
    note: "a 2D source cannot determine motion along the surface normal; that component is authored, not inferred",
  };
}
