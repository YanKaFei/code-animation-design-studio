export const CAPABILITY_ID='typography-transformation';
export const PHRASE_ID='ASSEMBLE_MATERIAL_HANDOFF';
export const ROLES=['dispersedGlyph','readingTarget','fieldMaterial','transitionCarrier'];

const finite=n=>Number.isFinite(n);
export function validateSpec(s){
 if(!s||s.capability!==CAPABILITY_ID||typeof s.id!=='string'||!s.id||!Number.isInteger(s.seed))throw Error('TypographyTransformation identity/seed');
 if(!s.geometry||s.geometry.text!==s.text||!s.geometry.glyphs?.length||!s.geometry.materialPoints?.length||!finite(s.geometry.width)||!finite(s.geometry.ascent))throw Error('TypographyTransformation shaped geometry required');
 if(new Set(s.geometry.glyphs.map(g=>g.id)).size!==s.geometry.glyphs.length||new Set(s.geometry.materialPoints.map(p=>p.id)).size!==s.geometry.materialPoints.length)throw Error('TypographyTransformation stable glyph/material IDs required');
 for(const g of s.geometry.glyphs)if(typeof g.path!=='string'||!g.path.startsWith('M')||/[HVAST]/.test(g.path)||!finite(g.x)||!Number.isInteger(g.utf16Index))throw Error('TypographyTransformation real glyph path required');
 if(!Array.isArray(s.layout?.anchor)||s.layout.anchor.length!==2||s.layout.anchor.some(v=>!finite(v)||v<0||v>1)||!finite(s.layout.scale)||s.layout.scale<=0||s.layout.scale>3||!Array.isArray(s.layout.entryVector)||s.layout.entryVector.length!==2||s.layout.entryVector.some(v=>!finite(v)))throw Error('TypographyTransformation layout');
 if(s.layout.readingRegion){const r=s.layout.readingRegion;if(!Array.isArray(r.center)||r.center.length!==2||r.center.some(v=>!finite(v)||v<0||v>1)||!Array.isArray(r.size)||r.size.length!==2||r.size.some(v=>!finite(v)||v<=0||v>1)||!finite(r.marginPx)||r.marginPx<0||r.marginPx>100)throw Error('TypographyTransformation reading region');}
 if(!Number.isInteger(s.timing?.durationFrames)||s.timing.durationFrames<90||!Number.isInteger(s.timing.assemblyEnd)||!Number.isInteger(s.timing.materialStart)||!Number.isInteger(s.timing.materialEnd)||s.timing.assemblyEnd<20||s.timing.materialStart<s.timing.assemblyEnd||s.timing.materialEnd<=s.timing.materialStart||s.timing.materialEnd>=s.timing.durationFrames)throw Error('TypographyTransformation timing');
 if(s.handoff){if(!Number.isInteger(s.handoff.glyphIndex)||s.handoff.glyphIndex<0||s.handoff.glyphIndex>=s.geometry.glyphs.length||!s.handoff.carrierId||!Number.isInteger(s.handoff.startFrame)||s.handoff.startFrame<s.timing.assemblyEnd||s.handoff.startFrame>=s.timing.durationFrames)throw Error('TypographyTransformation handoff');}
 for(const c of ['background','ink','material','accent'])if(!/^#[0-9a-f]{6}$/i.test(s.appearance?.[c]))throw Error('TypographyTransformation appearance '+c);
 return s;
}
