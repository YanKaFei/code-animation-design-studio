import {resolveMusicEvent,validateMusic} from '../../lib/music-timeline.mjs';
import {validateSpec} from './schema.mjs';
import {PHRASE_ID} from './grammar.mjs';
// Review labels are supplied from a QA artifact; canonical status alone does not
// distinguish ALIGNED from LOW_CONFIDENCE in Phase 2.1 data.
export function resolveReliableLyricLine(music,lineId,reviewLabels){
 validateMusic(music);const line=music.lyrics?.lines.find(x=>x.id===lineId);
 if(!line||!['aligned','manual'].includes(line.status))throw Error('Lyric line has no reliable timing');
 const words=line.wordIds.map(id=>music.lyrics.words.find(w=>w.id===id));
 if(words.some(w=>!w||!['aligned','manual'].includes(w.status)||!Number.isInteger(w.startFrame)||!['ALIGNED','MANUAL','CORRECTED'].includes(reviewLabels?.[w.id])))throw Error('Lyric review has low-confidence or unresolved token');
 if(words[0].startFrame!==line.startFrame)throw Error('Lyric line timing is inconsistent');
 return {lineId,text:line.text,globalFrame:line.startFrame,wordIds:line.wordIds,reviewStatus:'RELIABLE_AUTOMATIC_CANDIDATE'};
}
export function bindPhraseToMusic({music,beatRef,lyricLineId,reviewLabels,clipOriginFrame,spec,durationFrames}){
 validateSpec(spec);if(music.fps<=0||!Number.isInteger(clipOriginFrame))throw Error('Canonical clip origin required');
 if(beatRef.sourceType!=='beat'&&beatRef.sourceType!=='onset'&&beatRef.sourceType!=='accent')throw Error('Explicit beat/onset/accent trigger required');
 const event=resolveMusicEvent(music,beatRef),lyric=resolveReliableLyricLine(music,lyricLineId,reviewLabels);
 if(spec.anchors[0].text!==lyric.text)throw Error('Anchor text must equal authoritative lyric line');
 const start=event.globalFrame-clipOriginFrame,end=start+durationFrames-1;
 if(start<0||end<start||end>=music.durationFrames-clipOriginFrame||spec.timing.durationFrames!==durationFrames)throw Error('Music phrase outside clip or spec duration');
 const anchorLocal=lyric.globalFrame-clipOriginFrame,relative=(anchorLocal-start)/(durationFrames-1);
 const expected=.095+.55*spec.motion.opening;
 if(Math.abs(relative-expected)>3/(durationFrames-1))throw Error('Phrase anchor entrance differs from lyric timing by more than 3 frames');
 return {event:{id:'music-phrase-'+spec.id,entityId:spec.id,timeSpace:'global',startFrame:start,endFrame:end,easing:'linear',action:{type:'motionPhrase',phraseId:PHRASE_ID},musicEventRef:{...event,clipOriginFrame},lyricAnchorRef:{...lyric,clipOriginFrame}},reference:{music:event,lyric,clipOriginFrame}};
}
