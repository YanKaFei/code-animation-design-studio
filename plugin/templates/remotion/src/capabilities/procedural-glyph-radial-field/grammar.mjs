export const CAPABILITY_ID='procedural-glyph-radial-field';
export const PHRASE_ID='LANES_TO_RADIAL';
const finite=(v)=>Number.isFinite(v);
const vec=(v)=>Array.isArray(v)&&v.length===2&&v.every(finite);
const hex=(v)=>/^#[0-9a-f]{6}$/i.test(v);
export function validateSpec(s){
 if(s?.capability!==CAPABILITY_ID||typeof s.id!=='string'||!s.id||!Number.isInteger(s.seed))throw Error('RadialField: identity');
 const t=s.timing;
 if(!Number.isInteger(t?.durationFrames)||t.durationFrames<24||!Number.isInteger(t.buildStart)||!Number.isInteger(t.buildEnd)||t.buildStart<0||t.buildEnd<=t.buildStart||t.buildEnd>=t.durationFrames)throw Error('RadialField: timing');
 if(t.releaseStart!==undefined&&(!Number.isInteger(t.releaseStart)||!Number.isInteger(t.releaseEnd)||t.releaseStart<=t.buildEnd||t.releaseEnd<=t.releaseStart||t.releaseEnd>=t.durationFrames))throw Error('RadialField: release timing');
 if(s.materialLineage!==undefined&&typeof s.materialLineage.enabled!=='boolean')throw Error('RadialField: material lineage');
 if(!hex(s.appearance?.background)||!hex(s.appearance?.field)||!hex(s.appearance?.accent)||!hex(s.appearance?.reading))throw Error('RadialField: appearance');
 const r=s.readingRegion;
 if(!vec(r?.center)||!vec(r?.size)||r.size.some(v=>v<=0||v>1)||typeof r.text!=='string')throw Error('RadialField: reading region');
 if(!Array.isArray(s.clusters)||s.clusters.length<2||s.clusters.length>8)throw Error('RadialField: clusters');
 const ids=new Set();for(const c of s.clusters){
  if(typeof c.id!=='string'||!c.id||ids.has(c.id)||!vec(c.center)||!vec(c.sourceCenter)||!finite(c.sourceWidth)||c.sourceWidth<=0||c.sourceWidth>2)throw Error('RadialField: cluster identity/layout');ids.add(c.id);
  if(!Number.isInteger(c.arms)||c.arms<3||c.arms>32||!Number.isInteger(c.glyphsPerArm)||c.glyphsPerArm<2||c.glyphsPerArm>24||typeof c.tokens!=='string'||!c.tokens.length||!finite(c.innerRadius)||!finite(c.outerRadius)||c.innerRadius<0||c.outerRadius<=c.innerRadius||c.outerRadius>1.8||!finite(c.startAngle)||!finite(c.arcDegrees)||!finite(c.spinDegrees)||!finite(c.bend)||Math.abs(c.bend)>1)throw Error('RadialField: topology');
  if(c.evolveDrift!==undefined&&!vec(c.evolveDrift))throw Error('RadialField: evolution drift');
  if(c.finalField!==undefined){const f=c.finalField;if(!vec(f.center)||!vec(f.direction)||!vec(f.flow)||!finite(f.width)||f.width<=0||!Number.isInteger(f.columns)||f.columns<1||!finite(f.rowSpacing)||f.rowSpacing<=0)throw Error('RadialField: final field');}
 }
 return s;
}
