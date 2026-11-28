/**
 * REGION → SURFACE BINDING — the declared contract that makes a source region arrive on a real surface.
 *
 * ⚠ **THE GAP THIS CLOSES.** MotionIR had no structure connecting a source region to a surface, so
 * `driven.carrierIdentity` and `driven.motionInheritance` were written and never read. **An ID that appears in JSON
 * and never affects rendering is not inheritance.**
 *
 * The binding is validated at compile time and consumed by the runtime. Every rejection below is a test case.
 */
import { isParameterisable, describeParameterisation } from "./surface-param.mjs";

export const ORIENTATION_POLICIES = Object.freeze(["identity", "flipU", "flipV", "rotate180"]);
export const TRANSFORM_POLICIES = Object.freeze(["region-uv-to-surface", "region-uv-to-surface-uniform"]);
export const MOTION_POLICIES = Object.freeze(["inherit-velocity", "inherit-direction-only", "authored-only"]);
/**
 * ⚠ SOURCE-DOMAIN POLICIES — how the authored source trajectory is scaled into the finite target surface.
 *
 * `region-relative` normalises by the element cluster's binding-time extent. It is correct for content authored to
 * stay within that cluster, and WRONG for a trajectory that travels far beyond it: the motion is over-scaled by the
 * ratio between the two extents and the content leaves the mesh.
 *
 * `FIT_TRAJECTORY_TO_SURFACE` normalises by the declared trajectory extent, so the whole authored path maps into the
 * authored UV bounds. It is a SPATIAL SCALE TRANSFORM only — no time stretching, no change to onset or ordering.
 */
export const SOURCE_DOMAIN_POLICIES = Object.freeze(["region-relative", "FIT_TRAJECTORY_TO_SURFACE"]);

const finite = Number.isFinite;
const vec4 = (v) => Array.isArray(v) && v.length === 4 && v.every(finite);

/**
 * VALIDATE a binding against the compiled IR.
 *
 * Returns named problems. **A missing runtime consumer is a rejection**, not a warning, because that is precisely
 * how this mechanism was previously inert.
 */
export function validateRegionBinding(binding, ctx) {
  const p = [];
  const { regionById, surfaceById, handoffFrames, consumerAvailable } = ctx;

  if (!binding || typeof binding !== "object") return ["binding is not an object"];
  if (!binding.bindingId) p.push("binding declares no bindingId");
  if (!binding.sourceRegionId) p.push("binding declares no sourceRegionId");
  else if (!regionById?.has(binding.sourceRegionId)) {
    p.push(`binding '${binding.bindingId}' references source region '${binding.sourceRegionId}', which no extraction declares`);
  }
  if (!binding.targetSurfaceId) p.push("binding declares no targetSurfaceId");
  else if (!surfaceById?.has(binding.targetSurfaceId)) {
    p.push(`binding '${binding.bindingId}' references target surface '${binding.targetSurfaceId}', which the spatial spec does not declare`);
  }
  if (!vec4(binding.sourceBounds)) p.push("sourceBounds must be four finite numbers");
  else if (binding.sourceBounds[0] >= binding.sourceBounds[2] || binding.sourceBounds[1] >= binding.sourceBounds[3]) {
    p.push("sourceBounds are degenerate");
  }
  if (!vec4(binding.targetUvBounds)) p.push("targetUvBounds must be four finite numbers");
  else {
    const [u0, v0, u1, v1] = binding.targetUvBounds;
    if (u1 <= u0 || v1 <= v0) p.push("targetUvBounds are a degenerate UV rectangle");
    if ([u0, v0, u1, v1].some((x) => x < 0 || x > 1)) p.push("targetUvBounds lie outside the surface UV domain 0..1");
  }
  if (!ORIENTATION_POLICIES.includes(binding.orientationPolicy)) p.push(`unsupported orientationPolicy '${binding.orientationPolicy}'`);
  if (!TRANSFORM_POLICIES.includes(binding.transformPolicy)) p.push(`unsupported transformPolicy '${binding.transformPolicy}'`);
  if (!MOTION_POLICIES.includes(binding.motionPolicy)) p.push(`unsupported motionPolicy '${binding.motionPolicy}'`);
  const domainPolicy = binding.domainPolicy ?? "region-relative";
  if (!SOURCE_DOMAIN_POLICIES.includes(domainPolicy)) p.push(`unsupported domainPolicy '${binding.domainPolicy}'`);
  if (domainPolicy === "FIT_TRAJECTORY_TO_SURFACE") {
    const te = binding.trajectoryExtent;
    /** ⚠ an unstated or degenerate trajectory extent would silently over-scale the motion, which is the exact defect */
    /**
     * ⚠ THE `else` IS LOAD-BEARING. Without it this branch indexed `te[0]` after already rejecting `te` as malformed,
     * which threw a TypeError out of a validator whose whole contract is to RETURN named problems rather than throw.
     * A missing trajectoryExtent is exactly the silent over-scaling case, so it must reject cleanly.
     */
    if (!Array.isArray(te) || te.length !== 2 || !te.every(finite)) {
      p.push("FIT_TRAJECTORY_TO_SURFACE requires a finite trajectoryExtent [x,y]");
    } else if (te[0] <= 0 || te[1] <= 0) {
      p.push("trajectoryExtent must be positive in both axes");
    } else {
      /** infeasibility: the target UV box cannot express the trajectory at a perceptible scale */
      const [u0, , u1] = binding.targetUvBounds ?? [0, 0, 1, 1];
      if (finite(u0) && finite(u1) && (u1 - u0) <= 0.02) {
        p.push("SURFACE_DOMAIN_INFEASIBLE: authored target UV span is too small to express the trajectory");
      }
    }
  }
  if (!Number.isInteger(binding.handoffFrame)) p.push("handoffFrame must be an integer");
  else if (!(handoffFrames?.has(binding.handoffFrame))) p.push(`handoffFrame ${binding.handoffFrame} does not match any compiled phrase start`);

  /** ⚠ the target surface must actually be parameterisable, or the mapping cannot exist */
  const surface = surfaceById?.get(binding.targetSurfaceId);
  if (surface && !isParameterisable(surface.geometry)) {
    const d = describeParameterisation(surface.geometry);
    p.push(`target surface '${binding.targetSurfaceId}' is not parameterisable: ${d.reason}`);
  }
  /** ⚠ AN INERT BINDING IS A REJECTION */
  if (!consumerAvailable) p.push(`binding '${binding.bindingId}' has no runtime consumer — a declared binding that never affects rendering is not inheritance`);
  return p;
}

/**
 * COMPILE a validated binding into the form the runtime consumes.
 * Throws only on a programming error; validation is the caller's gate.
 */
export function compileRegionBinding(binding, ctx) {
  const problems = validateRegionBinding(binding, ctx);
  if (problems.length) throw new Error(`RegionToSurfaceBinding '${binding?.bindingId}' is invalid: ${problems.join("; ")}`);
  const surface = ctx.surfaceById.get(binding.targetSurfaceId);
  return {
    ...binding,
    targetSurfaceGeometry: surface.geometry,
    parameterisation: describeParameterisation(surface.geometry),
    /** stage of the handoff lifecycle this binding drives */
    activatesAtFrame: binding.handoffFrame,
  };
}

export const HANDOFF_STATES = Object.freeze([
  "SOURCE_ACTIVE",
  "HANDOFF_READY",
  "SURFACE_BOUND",
  "SPATIAL_ACTIVE",
  "TERMINATED",
]);

/**
 * THE SINGLE AUTHORITATIVE HANDOFF STATE (§9).
 *
 * ⚠ **OPACITY IS NOT PART OF THE DECISION.** `crossfadeOpacity` is reported for the renderer's optional visual
 * treatment, and `inheritanceActive` is computed from the binding and the geometry alone — so **the handoff still
 * functions when opacity blending is disabled**, which is the order's explicit requirement.
 */
export function handoffStateAt(binding, globalFrame, { sourceMotionState = null, surfaceMotionState = null, contentUvState = null, cameraState = null, durationFrames } = {}) {
  const f = binding.handoffFrame;
  const readyLead = 12;
  let state;
  if (globalFrame < f - readyLead) state = "SOURCE_ACTIVE";
  else if (globalFrame < f) state = "HANDOFF_READY";
  else if (globalFrame === f) state = "SURFACE_BOUND";
  else if (globalFrame < durationFrames) state = "SPATIAL_ACTIVE";
  else state = "TERMINATED";
  return {
    bindingId: binding.bindingId,
    sourceRegionId: binding.sourceRegionId,
    targetSurfaceId: binding.targetSurfaceId,
    handoffFrame: f,
    globalFrame,
    state,
    /** inheritance is a property of the binding and the geometry, never of an opacity ramp */
    inheritanceActive: globalFrame >= f && state !== "TERMINATED",
    crossfadeOpacity: globalFrame < f ? 1 : Math.max(0, 1 - (globalFrame - f) / 34),
    sourceMotionState,
    surfaceMotionState,
    contentUvState,
    cameraState,
    activationState: { sourceActive: globalFrame >= 0, surfaceBound: globalFrame >= f, terminated: state === "TERMINATED" },
  };
}
