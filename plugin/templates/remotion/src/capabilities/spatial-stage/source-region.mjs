/**
 * SOURCE VISUAL REGION — the identity-bearing extraction of real source content.
 *
 * ⚠ **THE GAP THIS CLOSES.** The audit found that the source's content never reached the target surface: it was
 * blitted into a fixed 1024x576 canvas using `x / film.width`, i.e. FILM-screen coordinates used as the final
 * texture input. There was no region, no identity and no UV. **A screen-space blit relabelled as surface content.**
 *
 * ⚠ **IDENTITY DOES NOT COME FROM SCREEN PROXIMITY.** The region is built from the authored lineage that already
 * exists in MotionIR: `materialLinks.materialGlyphId` names a macro glyph, and the material elements carry that
 * same `macroGlyphId`. Membership is therefore a **declared identity match**, and the order's prohibition on
 * fabricating identity from proximity is respected literally.
 *
 * Coordinates are stored in the SOURCE's own domain (`film` pixels here), never in the target's. The mapping to the
 * target is a separate, explicit step (`source-to-uv.mjs`).
 */

/** How the source's coordinate domain relates to film pixels. */
export const SOURCE_DOMAINS = Object.freeze(["film", "region-local", "glyph-local"]);

const finite = Number.isFinite;
const vec2 = (v) => Array.isArray(v) && v.length === 2 && v.every(finite);

/**
 * EXTRACT a named region from the live material composition.
 *
 * @param composition the result of `evaluateMaterialComposition` at one global frame
 * @param lineage the compiled materialLink that names the authored source glyph
 * @param opts.regionId the authored name for this region
 */
export function extractSourceRegion(composition, lineage, { regionId, sourceId = "material-shift", scope = "selected-glyph" } = {}) {
  if (!composition || !lineage) throw new Error("SourceVisualRegion requires a live composition and a compiled lineage");
  if (!regionId || typeof regionId !== "string") throw new Error("SourceVisualRegion requires an explicit authored regionId");
  const wanted = lineage.materialGlyphId;
  if (typeof wanted !== "string" || !wanted) throw new Error("SourceVisualRegion requires lineage.materialGlyphId");

  /**
   * ⚠ MEMBERSHIP IS AN IDENTITY MATCH on the authored macro glyph — never a distance test across the screen.
   */
  if(!["selected-glyph","whole-material"].includes(scope))throw new Error(`SourceVisualRegion unsupported scope '${scope}'`);
  const members = (composition.material?.materials ?? []).filter((m) =>
    scope === "whole-material" ? m.id?.startsWith(`${sourceId}:`) : m.macroGlyphId === wanted);
  if (!members.length) {
    throw new Error(`SourceVisualRegion '${regionId}': no source element carries the authored identity '${wanted}'`);
  }

  const elements = members.map((m, i) => {
    if (!vec2([m.x, m.y])) throw new Error(`SourceVisualRegion element ${m.id} has a non-finite position`);
    return {
      elementId: m.id,
      sourceRegionId: regionId,
      /** the authored identity token, retained verbatim */
      token: m.token ?? m.glyph ?? m.text ?? null,
      macroGlyphId: m.macroGlyphId,
      /** SOURCE-DOMAIN position (film pixels) — not a UV, not a surface coordinate */
      localPosition: [m.x, m.y],
      /** element order within the region, preserved for the ordering guarantee */
      order: m.order ?? i,
      localScale: finite(m.scale) ? m.scale : 1,
      /** per-element motion in SOURCE units per frame, when the source can supply it */
      localVelocity: vec2(m.velocity) ? [m.velocity[0], m.velocity[1]] : null,
      visualRole: m.role ?? null,
      material: m.materialId ?? m.macroGlyphId ?? null,
    };
  }).sort((a, b) => a.order - b.order);

  /** bounds in the SOURCE domain */
  const xs = elements.map((e) => e.localPosition[0]), ys = elements.map((e) => e.localPosition[1]);
  const pad = 1;
  const bounds = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
  if (!bounds.every(finite)) throw new Error(`SourceVisualRegion '${regionId}' produced non-finite bounds`);

  return {
    sourceId,
    regionId,
    coordinateDomain: "film",
    bounds,
    elements,
    /** the frame range over which this region is live, taken from the compiled timing */
    sourceFrameRange: [composition.globalFrame, composition.globalFrame],
    authoredIdentity: scope === "whole-material" ? sourceId : wanted,
    anchorMaterialGlyphId: wanted,
    scope,
    elementCount: elements.length,
  };
}

/** Identity check used by the binding and by the tests. Deterministic, order-independent. */
export function regionIdentity(region) {
  return {
    regionId: region.regionId,
    authoredIdentity: region.authoredIdentity,
    elementIds: region.elements.map((e) => e.elementId),
    elementCount: region.elementCount,
  };
}

/** Validate an extracted region. Returns the problems, never throws on data. */
export function validateSourceRegion(region) {
  const p = [];
  if (!region || typeof region !== "object") return ["region is not an object"];
  if (!region.sourceId) p.push("region declares no sourceId");
  if (!region.regionId) p.push("region declares no regionId");
  if (!SOURCE_DOMAINS.includes(region.coordinateDomain)) p.push(`unsupported coordinateDomain '${region.coordinateDomain}'`);
  if (!Array.isArray(region.bounds) || region.bounds.length !== 4 || !region.bounds.every(finite)) p.push("bounds must be four finite numbers");
  else if (region.bounds[0] >= region.bounds[2] || region.bounds[1] >= region.bounds[3]) p.push("bounds are degenerate");
  if (!Array.isArray(region.elements) || !region.elements.length) p.push("region has no elements");
  else for (const e of region.elements) {
    if (!e.elementId) p.push("an element has no elementId");
    if (e.sourceRegionId !== region.regionId) p.push(`element '${e.elementId}' claims region '${e.sourceRegionId}' but lives in '${region.regionId}'`);
    if (!vec2(e.localPosition)) p.push(`element '${e.elementId}' has a non-finite localPosition`);
  }
  if (!Array.isArray(region.sourceFrameRange) || region.sourceFrameRange.length !== 2 || !region.sourceFrameRange.every(finite)) p.push("sourceFrameRange must be two finite numbers");
  return p;
}
