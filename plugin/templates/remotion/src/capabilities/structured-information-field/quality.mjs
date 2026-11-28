import {PARAMETER_SCHEMA} from './parameters.mjs';
export function inspectStructuredField(spec,scene,{width,height}){
 const warnings=[];
 for(const [name,value] of Object.entries({laneCount:spec.lanes.count,density:spec.lanes.density,spacing:spec.lanes.spacing,regionWidth:spec.readingRegions[0].size[0],anchorScale:spec.appearance.anchorScale})){
  const [lo,hi]=PARAMETER_SCHEMA[name].recommendedRange;if(value<lo||value>hi)warnings.push({code:'OUTSIDE_RECOMMENDED_RANGE',parameter:name,value,recommendedRange:[lo,hi]});
 }
 const regionArea=scene.diagnostics.regionWidth*scene.diagnostics.regionHeight/(width*height);
 const anchorContrast=contrast(spec.appearance.anchor,spec.appearance.background);
 const fieldContrast=contrast(spec.appearance.field,spec.appearance.background);
 const readingRegionOccupancy=scene.glyphs.filter(g=>{const [x0,y0,x1,y1]=scene.region.rect;return g.x>=x0&&g.x<=x1&&g.y>=y0&&g.y<=y1}).length/Math.max(1,scene.glyphs.length);
 const peripheralDensity=scene.glyphs.length/Math.max(1,spec.lanes.count);
 const laneDirectionDiversity=new Set(scene.lanes.map(l=>l.orientation+':'+Math.sign(l.velocity))).size;
 if(regionArea>.42)warnings.push({code:'READING_REGION_DOMINATES_FIELD',value:regionArea});
 if(scene.phase.progress>.85&&peripheralDensity<5)warnings.push({code:'FIELD_NEARLY_DISAPPEARED',value:peripheralDensity});
 if(anchorContrast<3||anchorContrast<fieldContrast*1.25)warnings.push({code:'ANCHOR_HIERARCHY_WEAK',anchorContrast,fieldContrast});
 if(scene.phase.progress>.8&&scene.anchors.some(a=>a.alpha>.75&&a.width>scene.diagnostics.regionWidth*1.12))warnings.push({code:'ANCHOR_EXCEEDS_READING_REGION'});
 if(scene.phase.progress>.8&&readingRegionOccupancy>.18)warnings.push({code:'READING_REGION_STILL_CROWDED',value:readingRegionOccupancy});
 if(spec.appearance.anchorScale*height<width/(65/spec.lanes.spacing)*1.3)warnings.push({code:'ANCHOR_FIELD_SIZE_HIERARCHY_WEAK'});
 if(spec.lanes.orientation==='diagonal'&&laneDirectionDiversity<2)warnings.push({code:'LANE_DIRECTIONS_UNIFORM'});
 return {metrics:{anchorContrast,readingRegionOccupancy,peripheralDensity,fieldCoverage:scene.glyphs.length/(Math.ceil(width/(width/(65/spec.lanes.spacing)))*spec.lanes.count),anchorFieldSeparation:anchorContrast/Math.max(.01,fieldContrast),laneDirectionDiversity},warnings};
}
function luminance(hex){const v=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
