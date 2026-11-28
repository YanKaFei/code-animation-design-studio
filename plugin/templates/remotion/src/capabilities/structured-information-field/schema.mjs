import {CAPABILITY_ID,CONSTRAINTS,VISUAL_ROLES} from './grammar.mjs';
import {PARAMETER_SCHEMA} from './parameters.mjs';
import {resolveFieldContent} from './content.mjs';
const finite=(x)=>typeof x==='number'&&Number.isFinite(x);
const inRange=(x,[lo,hi])=>finite(x)&&x>=lo&&x<=hi;
const pair=(p)=>Array.isArray(p)&&p.length===2&&p.every(x=>inRange(x,[0,1]));
const color=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
const normalizedPair={type:'array',items:{type:'number',minimum:0,maximum:1},minItems:2,maxItems:2};
const rgb={type:'string',pattern:'^#[0-9a-fA-F]{6}$'};
export const INPUT_SCHEMA={$schema:'https://json-schema.org/draft/2020-12/schema',title:'StructuredInformationFieldSpec',type:'object',additionalProperties:false,required:['capability','id','seed','content','lanes','clusters','readingRegions','anchors','layout','motion','appearance','timing'],properties:{
 capability:{const:CAPABILITY_ID},id:{type:'string',minLength:1},seed:{type:'integer'},
 content:{type:'object',required:['source'],properties:{source:{$ref:'#/$defs/contentSource'}}},
 lanes:{type:'object',required:['count','orientation','density','spacing','speed'],properties:{count:{type:'integer',minimum:3,maximum:16},orientation:{enum:['horizontal','diagonal','mixed']},density:{type:'number',minimum:.25,maximum:1},spacing:{type:'number',minimum:.4,maximum:2.5},speed:{type:'number',minimum:0,maximum:250}}},
 clusters:{type:'array',maxItems:30,items:{type:'object',required:['id','text','at'],properties:{id:{type:'string'},text:{type:'string'},at:normalizedPair}}},
 readingRegions:{type:'array',minItems:1,maxItems:1,items:{type:'object',required:['id','center','size'],properties:{id:{type:'string'},center:normalizedPair,size:normalizedPair}}},
 anchors:{type:'array',minItems:1,maxItems:3,items:{type:'object',required:['id','text','role','regionId','at'],properties:{id:{type:'string'},text:{type:'string',minLength:1},role:{enum:VISUAL_ROLES},regionId:{type:'string'},at:normalizedPair}}},
 layout:{type:'object',required:['responseStrength','densityFalloff','constraints'],properties:{responseStrength:{type:'number',minimum:.2,maximum:1.6},densityFalloff:{type:'number',minimum:0,maximum:.7},constraints:{type:'array',uniqueItems:true,items:{enum:CONSTRAINTS}}}},
 motion:{type:'object',required:['opening','stagger','entryDirection','ending'],properties:{opening:{type:'number',minimum:.25,maximum:1},stagger:{type:'number',minimum:0,maximum:.25},entryDirection:{enum:['left','right','top','bottom']},ending:{enum:['hold','redistribute','close']}}},
 appearance:{type:'object',required:['background','field','anchor','accent','secondary','anchorScale'],properties:{background:rgb,field:rgb,anchor:rgb,accent:rgb,secondary:rgb,anchorScale:{type:'number',minimum:.04,maximum:.19},fieldFont:{type:'string'},anchorFont:{type:'string'},showRules:{type:'boolean'}}},
 timing:{type:'object',required:['durationFrames'],properties:{durationFrames:{type:'integer',minimum:24}}}
},$defs:{contentSource:{type:'object',required:['type'],properties:{type:{enum:['literal','tokenList','generatedCode','symbols','numbers','mixed']},text:{type:'string'},tokens:{type:'array',items:{type:'string'}},identifiers:{type:'array',items:{type:'string'}},count:{type:'integer'},start:{type:'integer'},step:{type:'integer'},pad:{type:'integer'},sources:{type:'array',items:{$ref:'#/$defs/contentSource'}}}}}};
export function validateSpec(s){
 if(!s||s.capability!==CAPABILITY_ID||typeof s.id!=='string'||!s.id||!Number.isInteger(s.seed))throw Error('Invalid structured field identity');
 if(!Number.isInteger(s.timing?.durationFrames)||s.timing.durationFrames<24)throw Error('durationFrames must be >=24');
 resolveFieldContent(s.content?.source);
 const checks=[['laneCount',s.lanes?.count],['density',s.lanes?.density],['spacing',s.lanes?.spacing],['speed',s.lanes?.speed],['clusterCount',s.clusters?.length],['regionWidth',s.readingRegions?.[0]?.size?.[0]],['regionHeight',s.readingRegions?.[0]?.size?.[1]],['anchorScale',s.appearance?.anchorScale],['responseStrength',s.layout?.responseStrength],['densityFalloff',s.layout?.densityFalloff],['opening',s.motion?.opening],['stagger',s.motion?.stagger]];
 for(const [name,value] of checks)if(!inRange(value,PARAMETER_SCHEMA[name].hardRange))throw Error(name+' outside hard range');
 if(!['horizontal','diagonal','mixed'].includes(s.lanes.orientation))throw Error('Unsupported lane orientation');
 if(!['left','right','top','bottom'].includes(s.motion.entryDirection)||!['hold','redistribute','close'].includes(s.motion.ending))throw Error('Unsupported motion direction or ending');
 if(!Array.isArray(s.readingRegions)||s.readingRegions.length!==1||!pair(s.readingRegions[0].center))throw Error('Exactly one normalized reading region required');
 if(s.readingRegions[0].size[0]*s.readingRegions[0].size[1]>.46)throw Error('Reading region consumes too much of the field');
 if(!Array.isArray(s.anchors)||!s.anchors.length||s.anchors.length>3||s.anchors.some(a=>!a.id||typeof a.text!=='string'||!a.text.trim()||!pair(a.at)||!VISUAL_ROLES.includes(a.role)))throw Error('Invalid anchors');
 if(!Array.isArray(s.clusters)||s.clusters.some(c=>!c.id||!c.text||!pair(c.at)))throw Error('Invalid clusters');
 if(!Array.isArray(s.layout?.constraints)||s.layout.constraints.some(c=>!CONSTRAINTS.includes(c))||!s.layout.constraints.includes('makeRoomFor'))throw Error('makeRoomFor relationship is required');
 if(!s.anchors.every(a=>s.readingRegions.some(r=>r.id===a.regionId)))throw Error('Anchor must target a reading region');
 for(const key of ['background','field','anchor','accent','secondary'])if(!color(s.appearance?.[key]))throw Error('Invalid appearance color '+key);
 return s;
}
