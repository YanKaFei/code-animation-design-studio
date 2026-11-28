import {spawnSync} from 'node:child_process';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {wav} from '../audio.mjs';
import {rng} from '../plan.mjs';
import {resolveTimeline,filmDuration} from '../../templates/remotion/src/lib/timeline.mjs';
function run(cmd,args){const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:16*1024*1024});if(r.error||r.status!==0)throw Error(r.error?.message??r.stderr);return r;}
export function measuredSpeech(pcm,sampleRate,available,id){
  const duration=pcm.length/2/sampleRate;
  if(pcm.length%2||duration<.15)throw Error(`${id}: voice provider returned empty/invalid PCM. Retry with host permission or use --no-voice.`);
  let peak=0;for(let i=0;i<pcm.length;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
  if(peak<8)throw Error(`${id}: voice PCM is silent; no successful narration was produced.`);
  if(duration>available)throw Error(`${id}: measured speech ${duration.toFixed(2)}s exceeds ${available.toFixed(2)}s. Shorten copy or extend durationFrames.`);
  return {duration,peak};
}
export function makeSound(film,project,ffmpeg,{voice=true,voiceName='Tingting'}={}){
  const timeline=resolveTimeline(film),sr=48000,duration=filmDuration(film)/film.fps,n=Math.round(sr*duration),rand=rng(film.seed+':score-v2');
  const L=new Float64Array(n),R=new Float64Array(n),V=new Float64Array(n),captions=[],voiceReports=[];
  const pub=path.join(project,'public'),work=path.join(project,'work','audio');mkdirSync(pub,{recursive:true});mkdirSync(work,{recursive:true});
  function add(at,len,fn,gain,pan=0){const start=Math.round(at*sr),count=Math.min(Math.round(len*sr),n-start);if(start<0)return;for(let i=0;i<count;i++){const s=fn(i/sr);L[start+i]+=s*gain*Math.cos((pan+1)*Math.PI/4);R[start+i]+=s*gain*Math.sin((pan+1)*Math.PI/4);}}
  for(const shot of timeline){
    const next=timeline[shot.index+1],from=(shot.from+shot.transition.frames)/film.fps+.14,end=(next?next.from:shot.end)/film.fps-.15;
    if(!shot.narration?.trim())continue;
    if(end-from<.3)throw Error(shot.id+': no narration window; extend shot or omit narration');
    let length=end-from;
    if(voice){
      if(process.platform!=='darwin')throw Error('No configured voice provider; use --no-voice or provide recorded audio');
      const stem=path.join(work,String(shot.index)),txt=stem+'.txt',aiff=stem+'.aiff',pcm=stem+'.pcm';writeFileSync(txt,shot.narration);
      run('/usr/bin/say',['-v',voiceName,'-r','190','-f',txt,'-o',aiff]);run(ffmpeg,['-y','-v','error','-i',aiff,'-ar',String(sr),'-ac','1','-f','s16le',pcm]);
      const b=readFileSync(pcm),measured=measuredSpeech(b,sr,end-from,shot.id);length=measured.duration;
      // Never force speech into an undersized shot by doubling playback speed.
      const gain=.45/measured.peak,at=Math.round(from*sr);
      for(let i=0;i<b.length/2&&at+i<n;i++)V[at+i]+=b.readInt16LE(i*2)*gain;
      voiceReports.push({id:shot.id,at:from,duration:length,provider:`macOS ${voiceName}`,playbackRate:1});
    }
    captions.push({text:shot.narration,startMs:Math.round(from*1000),endMs:Math.round((from+length)*1000),timestampMs:null,confidence:null});
  }
  const beat=60/film.bpm,root=rand()<.5?146.83:164.81;
  for(let k=0;k*beat<duration;k++){
    const at=k*beat,frequency=root*[1,1.5,1.25,2][k%4];
    add(at,Math.min(beat*1.5,.8),t=>Math.sin(2*Math.PI*frequency*t)*Math.exp(-6*t)*Math.min(t/.009,1),.035,k%2?.35:-.35);
    if(k%2===0)add(at,.24,t=>Math.sin(2*Math.PI*(48*t+1.4*(1-Math.exp(-t*35))))*Math.exp(-t*25)*Math.min(t/.004,1),.07);
  }
  for(const s of timeline.slice(1))add(s.from/film.fps,.16,t=>(rand()*2-1)*Math.exp(-t*36)*Math.min(t/.002,1),.027);
  const cueReports=[];
  for(const e of film.score?.events??[]){
    const at=e.peak/film.fps;
    if(e.sound==='rise'){
      const start=e.start/film.fps,len=at-start;
      if(len>0)add(start,len,t=>(rand()*2-1)*Math.sin(Math.PI*t/len/2)**2,.04);
      add(at,.22,t=>Math.sin(2*Math.PI*(65*t+1.7*(1-Math.exp(-t*30))))*Math.exp(-t*22),.12);
    } else if(e.sound==='hit'){
      add(at,.3,t=>Math.sin(2*Math.PI*(46*t+2*(1-Math.exp(-t*25))))*Math.exp(-t*15),.16);
      add(at,.085,t=>(rand()*2-1)*Math.exp(-t*45),.035);
    } else if(e.sound==='tick')add(at,.07,t=>Math.sin(2*Math.PI*1200*t)*Math.exp(-t*80),.035);
    else add(at,.65,t=>(Math.sin(2*Math.PI*220*t)+Math.sin(2*Math.PI*330*t))*.5*Math.exp(-t*6)*Math.min(1,t/.01),.055);
    cueReports.push({id:e.id,sound:e.sound,frame:e.peak,seconds:at});
  }
  for(let i=0;i<n;i++){
    const t=i/sr,fade=Math.min(1,t/.08,(duration-t)/.5),duck=voice&&captions.some(c=>t>=c.startMs/1000-.06&&t<c.endMs/1000+.12)?.25:1;
    L[i]*=fade*duck;R[i]*=fade*duck;
  }
  wav(path.join(pub,'music.wav'),L,R,sr);wav(path.join(pub,'narration.wav'),V,V,sr);
  let peak=0,sum=0;for(let i=0;i<n;i++){L[i]+=V[i];R[i]+=V[i];peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));sum+=L[i]**2+R[i]**2;}
  const mixGain=Math.min(10**(-20/20)/Math.sqrt(Math.max(sum/n/2,1e-24)),.82/Math.max(peak,1e-12));
  for(let i=0;i<n;i++){L[i]*=mixGain;R[i]*=mixGain;}peak*=mixGain;sum*=mixGain**2;
  if(peak>=.99)throw Error('Audio peak exceeds mix headroom');
  wav(path.join(pub,'soundtrack.wav'),L,R,sr);
  writeFileSync(path.join(pub,'captions.json'),JSON.stringify(captions,null,2));
  const time=ms=>{const v=Math.round(ms);return `${String(Math.floor(v/3600000)).padStart(2,'0')}:${String(Math.floor(v/60000)%60).padStart(2,'0')}:${String(Math.floor(v/1000)%60).padStart(2,'0')},${String(v%1000).padStart(3,'0')}`;};
  writeFileSync(path.join(project,'captions.srt'),captions.map((c,i)=>`${i+1}\n${time(c.startMs)} --> ${time(c.endMs)}\n${c.text}\n`).join('\n'));
  const report={duration,sampleRate:sr,peakDbfs:20*Math.log10(Math.max(peak,1e-12)),rmsDbfs:10*Math.log10(Math.max(sum/n/2,1e-24)),mixGain,stems:'unmastered; soundtrack uses mixGain',clipping:false,voiceUsed:voiceReports.length>0,voiceReports,cueReports,alignment:voiceReports.length?'measured sentence timing; not word-aligned':'authored sentence windows; no voice'};
  writeFileSync(path.join(project,'audio-report.json'),JSON.stringify(report,null,2));
  return report;
}
