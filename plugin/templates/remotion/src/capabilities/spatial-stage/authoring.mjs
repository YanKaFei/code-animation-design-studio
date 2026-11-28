import {readFileSync} from 'node:fs';
import {compileMotionIR} from '../../lib/motion-ir.mjs';
import {evaluateMaterialComposition} from '../typography-material-field/composition.mjs';
import {extractSourceRegion} from './source-region.mjs';

const profile=JSON.parse(readFileSync(new URL('./composition-profile.json',import.meta.url),'utf8'));
const clone=x=>structuredClone(x);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const required=(s,n)=>{if(typeof s!=='string'||!s.trim()||[...s].length>n)throw Error(`Spatial intent text must be 1–${n} characters`);return s.trim()};

/** Limited, explicit natural-language adapter. Unknown prose is kept as a brief, never converted to invented coordinates. */
export function planSpatialIntent(brief,overrides={}){
 if(typeof brief!=='string'||!brief.trim())throw Error('A spatial intent description is required');
 const quoted=[...brief.matchAll(/[「“"]([^」”"]+)[」”"]/gu)].map(m=>m[1].trim());
 const sourceText=required(overrides.sourceText??quoted[0]??'形态',8);
 const targetText=required(overrides.targetText??quoted[1]??'信息流',8);
 const direction=overrides.direction??(/向左|左移|左侧/u.test(brief)?'left':/向右|右移|右侧/u.test(brief)?'right':'right');
 const layout=overrides.layout??(/纵向|竖向|垂直|纵版/u.test(brief)?'portrait':'landscape');
 if(!['left','right'].includes(direction)||!['landscape','portrait'].includes(layout))throw Error('direction or layout unsupported');
 const seed=Number(overrides.seed??4104);
 if(!Number.isInteger(seed))throw Error('seed must be an integer');
 const cjk=/[\u2e80-\u9fff]/u.test(sourceText);
 const font=String(overrides.font??(cjk?'PingFangSC-Semibold':'Arial-BoldMT'));
 const palette=overrides.palette??(direction==='left'?'cool-diagram':'warm-constructive');
 if(!['cool-diagram','warm-constructive'].includes(palette))throw Error('palette unsupported');
 return {schema:'SpatialCompositionIntent/v1',brief,sourceText,targetText,font,direction,layout,palette,seed,
  microTokens:Array.isArray(overrides.microTokens)&&overrides.microTokens.length?overrides.microTokens.map(String):[...sourceText,'01','/',':'],
  durationFrames:210,fps:30,sourceEnd:29,assemblyEnd:68,handoffFrame:90,
  interpretation:{sourceMaterial:true,surfaceTurn:/翻转|转向|透视|空间/u.test(brief),retainMaterial:/保留|留在|继续/u.test(brief),fieldReflow:/布局|信息场|重组/u.test(brief)},
  scope:'2.5D planar representation handoff; no glyph geometry morph'};
}

export function materialConfigForSpatialIntent(plan){
 const left=plan.direction==='left',portrait=plan.layout==='portrait';
 const palette=plan.palette==='cool-diagram'
  ?{background:'#0c1720',source:'#6eafbb',macro:'#f0f2e9',field:'#6bbbc0',carrier:'#d0e071',secondary:'#335967'}
  :{background:'#1d1717',source:'#b38c78',macro:'#f5ede2',field:'#d5a06b',carrier:'#e36b50',secondary:'#624744'};
 return {id:'material-main',seed:plan.seed,text:plan.sourceText,title:plan.sourceText,font:plan.font,
  sampleStep:plan.sourceText.length>3?9:7,
  source:{tokens:plan.microTokens,rows:portrait?18:16,region:left?[.49,.12,.45,.7]:[.06,.15,.5,.64],direction:[left?-.7:.7,-.08],speed:1.05},
  macro:{anchor:portrait?(left?[.69,.49]:[.31,.49]):(left?[.64,.47]:[.36,.47]),scale:portrait?1.3:1.25,flow:[left?-.42:.42,-.1]},
  final:{rows:15,region:left?[.06,.12,.45,.72]:[.49,.12,.45,.72],direction:[left?-.9:.9,-.22],speed:1,topology:'diagonal-lanes'},
  timing:{durationFrames:210,sourceEnd:29,assemblyEnd:68,holdEnd:89},
  appearance:{background:palette.background,source:palette.source,macro:palette.macro,field:palette.field,carrier:palette.carrier,microSize:plan.sourceText.length>3?10:12,microFont:/[\u2e80-\u9fff]/u.test(plan.sourceText)?'PingFang SC':'Arial'},
  handoff:{carrierId:'carrier-01',selectedGlyphIndex:Math.floor([...plan.sourceText].length/2),startFrame:90}};
}

/** Builds all four specs and canonical links from the registered grammar, not from an experimental film. */
export function createSpatialCompositionFilm(materialFilm,plan){
 if(materialFilm.motionIR?.entities.length!==1||materialFilm.motionIR.entities[0].capability!=='typography-material-field')throw Error('A formally authored TypographyMaterialField film is required');
 const film=clone(materialFilm),ir=film.motionIR,material=ir.entities[0],ms=material.spec;
 if(ms.text!==plan.sourceText||ms.timing.durationFrames!==210)throw Error('Material spec and spatial intent disagree');
 const field=clone(profile['structured-information-field']);
 const carrier=clone(profile['visual-carrier-takeover']);
 const stage=clone(profile['spatial-stage']);
 const left=plan.direction==='left',portrait=plan.layout==='portrait',sign=left?-1:1;
 const colors=plan.palette==='cool-diagram'
  ?{background:'#0c1720',source:'#6eafbb',macro:'#f0f2e9',field:'#6bbbc0',carrier:'#d0e071',secondary:'#335967'}
  :{background:'#1d1717',source:'#b38c78',macro:'#f5ede2',field:'#d5a06b',carrier:'#e36b50',secondary:'#624744'};
 const glyphIndex=ms.handoff.selectedGlyphIndex,glyph=ms.geometry.glyphs[glyphIndex];
 if(!glyph||!glyph.inkBox)throw Error('Selected source glyph lacks a real outline');
 const glyphId=`${ms.id}:glyph-${glyphIndex}`;
 const [gx,gy,gw,gh]=glyph.inkBox;
 const start=[clamp((1920*ms.macro.anchor[0]+(glyph.x+gx+gw/2-ms.geometry.width/2)*ms.macro.scale+ms.macro.flow[0]*(90-ms.timing.assemblyEnd))/1920,.08,.92),
  clamp((1080*ms.macro.anchor[1]+(glyph.y+gy+gh/2)*ms.macro.scale+ms.macro.flow[1]*(90-ms.timing.assemblyEnd))/1080,.1,.9)];
 const target=left?[.32,.52]:[.68,.52],mid=[clamp((start[0]+target[0])/2,.15,.85),.44];
 field.seed=plan.seed+1;field.content.source.identifiers=plan.microTokens.map(x=>x.toLowerCase()).filter(x=>/^[a-z]/u.test(x)).concat(['source','surface','field']);
 field.anchors[0].text=plan.targetText;field.anchors[0].at=target;
 field.readingRegions[0].center=target;field.readingRegions[0].size=portrait?[.44,.65]:[.5,.56];
 field.lanes.count=portrait?12:10;field.lanes.orientation=portrait?'diagonal':'mixed';
 field.appearance={...field.appearance,background:colors.background,field:colors.field,anchor:colors.macro,accent:colors.carrier,secondary:colors.secondary,
  anchorFont:/[\u2e80-\u9fff]/u.test(plan.targetText)?'PingFang SC':'Arial'};
 carrier.seed=plan.seed+2;carrier.carrier.symbol=[...plan.sourceText][glyphIndex];carrier.carrier.provenance.source=glyphId;
 carrier.steps[0].fromPosition=start;carrier.steps[0].toPosition=mid;
 carrier.steps[1].fromPosition=mid;carrier.steps[1].toPosition=target;
 carrier.target.tokens=[...plan.targetText,'01','↗'];
 carrier.appearance={background:colors.background,source:colors.source,carrier:colors.carrier,target:colors.macro,secondary:colors.field};
 Object.assign(carrier.chainGate.layout,{targetWord:plan.targetText,titleAnchor:target,targetDirection:[sign,.25],sourceFlow:[sign*1.3,-.18],ringAspect:portrait?[.7,1.5]:[1.5,.6]});
 stage.seed=plan.seed+3;stage.background=colors.background;
 stage.camera.keys=[
  {frame:0,position:[0,0,9],target:[0,0,0]},
  {frame:35,position:[sign*.55,.2,7.7],target:[sign*.2,0,0]},
  {frame:75,position:[sign*1.1,.48,6.45],target:[sign*.35,.08,0]},
  {frame:119,position:[sign*.72,.3,5.9],target:[sign*.28,0,0]}];
 const main=stage.surfaces[0],rear=stage.surfaces[1];
 main.geometry={kind:'plane',width:portrait?3.65:4.65,height:portrait?3.9:2.8};
 main.material={fill:colors.background,edge:colors.carrier,ink:colors.macro,roughness:.72};
 main.content={kind:'materialField',title:plan.targetText,subtitle:`${plan.sourceText} / SURFACE / FIELD`,eyebrow:'SPATIAL INFORMATION',font:/[\u2e80-\u9fff]/u.test(plan.targetText)?'PingFang SC':'Arial',titleSize:portrait?108:116};
 main.contentFrame=40;
 main.poseKeys=[
  {frame:0,position:[-sign*.12,0,0],rotation:[0,0,0],scale:[1,.48,1]},
  {frame:35,position:[sign*.5,.06,.2],rotation:[0,-sign*.22,-sign*.045],scale:[.88,.76,1]},
  {frame:75,position:[sign*1.15,.1,.58],rotation:[-.04,-sign*.42,-sign*.07],scale:[1,1,1]},
  {frame:119,position:[sign*.98,.04,.85],rotation:[-.04,sign*.12,-sign*.04],scale:[.82,.82,1]}];
 rear.geometry={kind:'plane',width:portrait?2.5:3.4,height:portrait?3.55:2.4};
 rear.material={fill:colors.secondary,edge:colors.field,ink:colors.macro,roughness:.78};
 rear.content={kind:'text',title:plan.sourceText,subtitle:'MATERIAL / MEMORY',font:main.content.font,titleSize:portrait?100:88};
 rear.poseKeys=[
  {frame:0,position:[-sign*2.2,-.04,-2.4],rotation:[0,sign*.25,0],scale:[.68,.68,1]},
  {frame:35,position:[-sign*1.9,0,-2.1],rotation:[0,sign*.2,0],scale:[.78,.78,1]},
  {frame:119,position:[-sign*1.65,.06,-1.8],rotation:[0,-sign*.14,0],scale:[.9,.9,1]}];
 stage.binding.carrierId=carrier.id;
 film.title=`${plan.sourceText} → ${plan.targetText} / spatial composition`;
 film.seed=String(plan.seed);film.palette={background:colors.background,ink:colors.macro,accent:colors.carrier,muted:colors.source};
 const shotId='spatial-composition';film.shots=[{id:shotId,component:'SpatialStageCompositionScene',durationFrames:210,holdFrames:24,
  information:'Source glyph material forms a spatial surface and reorganizes attached information',action:'FIELD_TO_TYPE → FLAT_TO_STAGE → SURFACE_FIELD_REFLOW',
  handoff:'Persistent carrier, surface and material identity',transition:{type:'cut',frames:0},props:{spatialAblation:'full'}}];
 ir.shots=[{id:shotId,startFrame:0,durationFrames:210,scene:'SpatialStageCompositionScene'}];
 for(const e of ir.entities)e.shotIds=[shotId];
 ir.entities.push({id:field.id,kind:'capability',capability:field.capability,space:'screen',shotIds:[shotId],spec:field},
  {id:carrier.id,kind:'capability',capability:carrier.capability,space:'screen',shotIds:[shotId],spec:carrier},
  {id:stage.id,kind:'capability',capability:stage.capability,space:'world',shotIds:[shotId],spec:stage});
 ir.events.push(
  {id:'phrase-information-field-main',entityId:field.id,timeSpace:'global',startFrame:0,endFrame:209,easing:'linear',action:{type:'motionPhrase',phraseId:'MAKE_ROOM_FOR_ANCHOR'}},
  {id:'phrase-carrier-01',entityId:carrier.id,timeSpace:'global',startFrame:90,endFrame:209,easing:'linear',action:{type:'motionPhrase',phraseId:'TAKE_OVER_STATE',phraseLinks:[carrier.chainGate.link]}},
  {id:'phrase-stage-composition',entityId:stage.id,timeSpace:'global',startFrame:90,endFrame:209,easing:'linear',action:{type:'motionPhrase',phraseId:'FLAT_TO_STAGE'}});
 ir.materialLinks=[{id:'material-to-carrier-to-field',shotId,materialEntityId:ms.id,carrierEntityId:carrier.id,fieldEntityId:field.id,materialGlyphId:glyphId,carrierId:carrier.id,anchorId:'anchor-0',atFrame:90}];
 ir.capabilityLinks=[{id:'carrier-to-reading-anchor',shotId,sourceEntityId:carrier.id,targetEntityId:field.id,carrierId:carrier.id,anchorId:'anchor-0',mode:'carrier-drives-reading-space',startFrame:90,endFrame:209,coupling:{enabled:true,mode:'directed-lane-reflow',strength:1.35,supportBand:.16}}];
 const sourceRegionId=`${ms.id}-surface-source`;
 ir.spatialLinks=[{id:'carrier-to-world-stage',shotId,spatialEntityId:stage.id,carrierEntityId:carrier.id,materialEntityId:ms.id,fieldEntityId:field.id,carrierId:carrier.id,surfaceId:main.id,mode:'carrier-to-world-surface',atFrame:90,
  surfaceHandoff:{id:'material-to-spatial-plane',sourceRegionId,sourceMaterialGlyphId:glyphId,sourceRegionScope:'whole-material',targetSurfaceId:main.id,
   targetUvBounds:[.015,.015,.985,.985],orientationPolicy:'identity',transformPolicy:'region-uv-to-surface',motionPolicy:'inherit-velocity',handoffFrame:90,targetFrame:179,
   causalCoupling:{mode:'source-footprint-to-surface-field',geometryEndFrame:125,fieldStartFrame:115,fieldEndFrame:145}}}];
 // Derive a trajectory domain from the same stable material IDs at canonical frames. No reference coordinates.
 const compiled=compileMotionIR(ir,film),bounds=[Infinity,Infinity,-Infinity,-Infinity];
 for(let frame=89;frame<=179;frame+=2){
  const data=evaluateMaterialComposition(compiled,frame,{width:1920,height:1080,fps:30,durationFrames:210});
  const region=extractSourceRegion(data,{materialGlyphId:glyphId},{regionId:sourceRegionId,sourceId:ms.id,scope:'whole-material'});
  bounds[0]=Math.min(bounds[0],region.bounds[0]);bounds[1]=Math.min(bounds[1],region.bounds[1]);
  bounds[2]=Math.max(bounds[2],region.bounds[2]);bounds[3]=Math.max(bounds[3],region.bounds[3]);
 }
 const margin=ms.appearance.microSize*2;
 ir.spatialLinks[0].surfaceHandoff.trajectoryBounds=[bounds[0]-margin,bounds[1]-margin,bounds[2]+margin,bounds[3]+margin].map(x=>Math.round(x*1000)/1000);
 ir.spatialLinks[0].surfaceHandoff.fitEndFrame=126;
 compileMotionIR(ir,film);
 return film;
}
