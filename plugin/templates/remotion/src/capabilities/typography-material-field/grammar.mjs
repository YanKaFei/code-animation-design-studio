export const CAPABILITY_ID='typography-material-field';
export const FIELD_TO_TYPE='FIELD_TO_TYPE';
export const TYPE_TO_FIELD='TYPE_TO_FIELD';
export const ROLES=Object.freeze(['informationMaterial','strokeMaterial','macroReadingStructure','carrierMaterial','fieldStructure']);
const finite=Number.isFinite;
const pair=v=>Array.isArray(v)&&v.length===2&&v.every(finite);
const region=v=>Array.isArray(v)&&v.length===4&&v.every(finite)&&v[2]>0&&v[3]>0;
export function validateSpec(s){
 if(!s||s.capability!==CAPABILITY_ID||typeof s.id!=='string'||!s.id||!Number.isInteger(s.seed))throw Error('TypographyMaterialField identity');
 if(!s.geometry||s.geometry.text!==s.text||!s.geometry.glyphs?.length||!s.geometry.materialPoints?.length||!finite(s.geometry.width)||!finite(s.geometry.maskBaseline))throw Error('TypographyMaterialField real font geometry and mask required');
 if(new Set(s.geometry.materialPoints.map(p=>p.id)).size!==s.geometry.materialPoints.length||s.geometry.glyphs.some(g=>!g.path?.startsWith('M')||!Array.isArray(g.inkBox)))throw Error('TypographyMaterialField unique material IDs and outline paths required');
 if(s.targetDensity?.source!=='CoreText-raster-alpha'||JSON.stringify(s.targetDensity.grid)!=='[32,18]'||!Array.isArray(s.targetDensity.cells)||s.targetDensity.cells.length!==576||s.targetDensity.cells.some(v=>!Number.isInteger(v)||v<0)||s.targetDensity.cells.reduce((a,b)=>a+b,0)!==s.geometry.materialPoints.length)throw Error('TypographyMaterialField explicit target density distribution required');
 if(s.negativeSpace?.mode!=='ink-only-material-centers'||JSON.stringify(s.negativeSpace.grid)!=='[32,18]'||!Array.isArray(s.negativeSpace.voidCells)||s.negativeSpace.voidCells.length!==576||s.negativeSpace.priority!==1||s.negativeSpace.voidCells.some((v,i)=>v!==(s.targetDensity.cells[i]===0?1:0)))throw Error('TypographyMaterialField explicit negative-space constraint required');
 if(!Array.isArray(s.source?.tokens)||!s.source.tokens.length||s.source.tokens.some(x=>typeof x!=='string'||!x)||!Number.isInteger(s.source.rows)||s.source.rows<3||!region(s.source.region)||!pair(s.source.direction)||!finite(s.source.speed))throw Error('TypographyMaterialField source layout');
 if(!pair(s.macro?.anchor)||!finite(s.macro.scale)||s.macro.scale<=0||s.macro.scale>3||!pair(s.macro.flow))throw Error('TypographyMaterialField macro layout');
 if(!Number.isInteger(s.final?.rows)||s.final.rows<3||!region(s.final.region)||!pair(s.final.direction)||!finite(s.final.speed)||!['horizontal-lanes','diagonal-lanes'].includes(s.final.topology))throw Error('TypographyMaterialField final layout');
 const t=s.timing;
 if(!Number.isInteger(t?.durationFrames)||t.durationFrames<100||!Number.isInteger(t.sourceEnd)||!Number.isInteger(t.assemblyEnd)||!Number.isInteger(t.holdEnd)||!(0<t.sourceEnd&&t.sourceEnd<t.assemblyEnd&&t.assemblyEnd<t.holdEnd&&t.holdEnd<t.durationFrames-10))throw Error('TypographyMaterialField timing');
 if(s.handoff&&(!s.handoff.carrierId||!Number.isInteger(s.handoff.selectedGlyphIndex)||s.handoff.selectedGlyphIndex<0||s.handoff.selectedGlyphIndex>=s.geometry.glyphs.length||s.handoff.startFrame!==t.holdEnd+1))throw Error('TypographyMaterialField carrier handoff');
 for(const c of ['background','source','macro','field','carrier'])if(!/^#[0-9a-f]{6}$/i.test(s.appearance?.[c]))throw Error('TypographyMaterialField appearance '+c);
 return s;
}
