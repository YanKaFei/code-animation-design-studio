import {validateSpec as validateRadial} from './procedural-glyph-radial-field/grammar.mjs';
import {validateFilm} from '../lib/timeline.mjs';

const routes={
 'procedural-glyph-radial-field':{scene:'ProceduralGlyphRadialFieldScene',phrase:'LANES_TO_RADIAL',validate:validateRadial}
};
export function createBenchmarkFilm({title,seed,fps=30,width,height,bpm=120,spec}){
 const route=routes[spec?.capability];if(!route)throw Error('Unknown benchmark capability');route.validate(spec);
 const durationFrames=spec.timing.durationFrames,shotId='benchmark-shot';
 const film={version:2,title,seed:String(seed),fps,width,height,bpm,palette:{background:spec.appearance.background,ink:spec.appearance.ink??spec.appearance.reading,accent:spec.appearance.accent,muted:spec.appearance.field??spec.appearance.ink},shots:[{id:shotId,component:route.scene,durationFrames,holdFrames:Math.min(21,Math.floor(durationFrames*.25)),information:'A visible mechanism is tested with authored content',action:route.phrase,handoff:'Stable glyph identity remains inside the capability phrase',transition:{type:'cut',frames:0},props:{}}]};
 film.motionIR={version:1,frameSpace:'global',fps,width,height,durationFrames,shots:[{id:shotId,startFrame:0,durationFrames,scene:route.scene}],entities:[{id:spec.id,kind:'capability',capability:spec.capability,space:'screen',shotIds:[shotId],spec}],events:[{id:`${spec.id}-phrase`,entityId:spec.id,timeSpace:'global',startFrame:0,endFrame:durationFrames-1,easing:'smooth',action:{type:'motionPhrase',phraseId:route.phrase}}],sharedElements:[]};
 validateFilm(film);return film;
}
