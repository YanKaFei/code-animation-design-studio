import {validateSpec} from './grammar.mjs';
import {compileMotionIR} from '../../lib/motion-ir.mjs';

export function createTypographyMaterialSpec(config,geometry){
 const cells=Array(32*18).fill(0);
 for(const point of geometry.materialPoints??[]){
  const x=Math.max(0,Math.min(31,Math.floor((point.x+24)/geometry.maskSize[0]*32)));
  const y=Math.max(0,Math.min(17,Math.floor((point.y+geometry.maskBaseline)/geometry.maskSize[1]*18)));
  cells[y*32+x]++;
 }
 const spec={capability:'typography-material-field',id:config.id,seed:config.seed,text:config.text,geometry,
  targetDensity:{source:'CoreText-raster-alpha',grid:[32,18],cells},
  negativeSpace:{mode:'ink-only-material-centers',grid:[32,18],voidCells:cells.map(n=>n===0?1:0),priority:1},
  source:config.source,macro:config.macro,final:config.final,timing:config.timing,appearance:config.appearance,
  ...(config.handoff?{handoff:config.handoff}:{})};
 return validateSpec(spec);
}

export function createTypographyMaterialFilm(config,geometry){
 const spec=createTypographyMaterialSpec(config,geometry),durationFrames=spec.timing.durationFrames;
 const shotId='material-shot',scene='TypographyMaterialFieldScene';
 const film={version:2,title:config.title??spec.text,seed:String(spec.seed),fps:30,width:1920,height:1080,bpm:120,
  palette:{background:spec.appearance.background,ink:spec.appearance.macro,accent:spec.appearance.carrier,muted:spec.appearance.source},
  shots:[{id:shotId,component:scene,durationFrames,holdFrames:12,information:'Micro-character material forms a real-font macro outline and releases into a field',action:'FIELD_TO_TYPE + TYPE_TO_FIELD',handoff:'Persistent material identity across both phrases',transition:{type:'cut',frames:0},props:{}}],
  motionIR:{version:1,frameSpace:'global',fps:30,width:1920,height:1080,durationFrames,
   shots:[{id:shotId,startFrame:0,durationFrames,scene}],
   entities:[{id:spec.id,kind:'capability',capability:spec.capability,space:'screen',shotIds:[shotId],spec}],
   events:[{id:`${spec.id}-field-to-type`,entityId:spec.id,timeSpace:'global',startFrame:0,endFrame:spec.timing.holdEnd,easing:'linear',action:{type:'motionPhrase',phraseId:'FIELD_TO_TYPE'}},
    {id:`${spec.id}-type-to-field`,entityId:spec.id,timeSpace:'global',startFrame:spec.timing.holdEnd+1,endFrame:durationFrames-1,easing:'linear',action:{type:'motionPhrase',phraseId:'TYPE_TO_FIELD'}}],sharedElements:[]}};
 compileMotionIR(film.motionIR,film);
 return film;
}
