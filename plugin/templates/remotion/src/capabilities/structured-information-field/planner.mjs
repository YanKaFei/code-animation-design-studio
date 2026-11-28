import {CAPABILITY_ID,PHRASE_ID} from './grammar.mjs';
import {PRESETS} from './parameters.mjs';
import {validateSpec} from './schema.mjs';
const palettes={balanced:{background:'#101923',field:'#6e94a9',anchor:'#f1f7fc',accent:'#66e0bb',secondary:'#456171'},editorial:{background:'#f5f1e8',field:'#66594e',anchor:'#26211f',accent:'#be3e32',secondary:'#a89988'},dense:{background:'#171b27',field:'#667587',anchor:'#f8eee5',accent:'#efb35f',secondary:'#536074'},diagonal:{background:'#f3f5f2',field:'#627a72',anchor:'#14251e',accent:'#c26350',secondary:'#a0b0a5'}};
export function planStructuredFieldIntent(intent,{id='field-1',seed=41,preset='balanced',durationFrames=120,anchorTexts,contentSource,palette,opening}={}){
 if(typeof intent!=='string'||!intent.trim())throw Error('User intent required');
 const config=PRESETS[preset];if(!config)throw Error('Unknown generic preset');
 const quoted=[...intent.matchAll(/[“‘"']([^”’"']+)[”’"']/g)].map(m=>m[1]);
 const texts=anchorTexts??quoted.slice(0,3);if(!texts?.length)throw Error('Intent needs a quoted or explicit reading anchor');
 const source=contentSource??(/代码|code|程序/i.test(intent)?{type:'generatedCode',identifiers:['signal','frame','state','node']}: /符号|symbols/i.test(intent)?{type:'symbols'}:{type:'mixed',sources:[{type:'symbols',tokens:['○','—','·','+']},{type:'literal',text:texts.join('')} ]});
 const region={id:'reading-region',center:[.5,.5],size:[.48,.62]};
 const spec={capability:CAPABILITY_ID,id,seed,content:{source},lanes:{...config.lanes},clusters:[{id:'cluster-1',text:'01',at:[.22,.28]},{id:'cluster-2',text:'02',at:[.78,.72]},{id:'cluster-3',text:'03',at:[.72,.22]}],readingRegions:[region],anchors:texts.map((text,i)=>({id:`anchor-${i}`,text,role:'anchor',regionId:region.id,at:[.5,.5]})),layout:{...config.layout,constraints:['makeRoomFor','avoid','frame','align','surround','anchorTo']},motion:{...config.motion,opening:opening??config.motion.opening,entryDirection:'left',ending:'hold'},appearance:{...palettes[preset],...palette,anchorScale:.11,fieldFont:'IBM Plex Mono',anchorFont:'ZCOOL QingKe HuangYou',showRules:true},timing:{durationFrames}};
 return validateSpec(spec);
}
export function createStructuredFieldFilm(spec,{title='Structured Information Field',width=960,height=540,fps=30,bpm=120,audio}={}){
 validateSpec(spec);const frames=spec.timing.durationFrames;
 const film={version:2,title,seed:String(spec.seed),fps,width,height,bpm,palette:{background:spec.appearance.background,ink:spec.appearance.anchor,accent:spec.appearance.accent,muted:spec.appearance.field},shots:[{id:'field-shot',component:'StructuredInformationFieldScene',durationFrames:frames,holdFrames:Math.min(24,Math.floor(frames*.2)),information:'Field yields reading space to the anchor',action:'MAKE_ROOM_FOR_ANCHOR',handoff:'Anchor becomes reading target',transition:{type:'cut',frames:0},props:{}}],motionIR:{version:1,frameSpace:'global',fps,width,height,durationFrames:frames,shots:[{id:'field-shot',startFrame:0,durationFrames:frames,scene:'StructuredInformationFieldScene'}],entities:[{id:spec.id,kind:'capability',capability:CAPABILITY_ID,space:'screen',shotIds:['field-shot'],spec}],events:[{id:'phrase-'+spec.id,entityId:spec.id,timeSpace:'global',startFrame:0,endFrame:frames-1,easing:'linear',action:{type:'motionPhrase',phraseId:PHRASE_ID}}],sharedElements:[]}};
 if(audio)film.audio=audio;return film;
}
