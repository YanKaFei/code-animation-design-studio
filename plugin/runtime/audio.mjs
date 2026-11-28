import {spawnSync} from 'node:child_process';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import path from 'node:path';import {rng} from './plan.mjs';
export function wav(file,L,R,sr=48000){const n=L.length,b=Buffer.alloc(44+n*4);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);for(let i=0;i<n;i++){b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,L[i]))*32767),44+i*4);b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,R[i]))*32767),46+i*4);}writeFileSync(file,b);}
function run(cmd,args){const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:20*1024*1024});if(r.error||r.status!==0)throw Error(`${cmd}: ${r.error?.message||r.stderr?.slice(-1200)}`);return r;}
export function makeAudio(plan,out,ffmpeg,{voice=true}={}){
 const sr=48000,n=Math.round(plan.duration*sr),rand=rng(plan.seed+':music'),L=new Float64Array(n),R=new Float64Array(n),V=new Float64Array(n);mkdirSync(path.join(out,'voice'),{recursive:true});let voiceUsed=false;
 const captions=[],voiceReports=[];
 for(const s of plan.scenes){let length=s.voiceUntil-s.voiceAt;if(voice&&process.platform==='darwin'){
   const txt=path.join(out,'voice',`${s.index}.txt`),aiff=path.join(out,'voice',`${s.index}.aiff`),raw=path.join(out,'voice',`${s.index}.pcm`);writeFileSync(txt,s.narration);
   run('/usr/bin/say',['-v','Tingting','-r','215','-f',txt,'-o',aiff]);run(ffmpeg,['-y','-v','error','-i',aiff,'-ar',String(sr),'-ac','1','-f','s16le',raw]);let b=readFileSync(raw),duration=b.length/2/sr;if(duration<.2)throw Error('System speech produced empty audio');
   if(duration>length){const rate=duration/length;if(rate>2.1)throw Error(`Narration too long in scene ${s.index}; shorten the copy`);const fitted=path.join(out,'voice',`${s.index}-fit.pcm`);run(ffmpeg,['-y','-v','error','-f','s16le','-ar',String(sr),'-ac','1','-i',raw,'-af',`atempo=${rate}`,'-f','s16le',fitted]);b=readFileSync(fitted);duration=b.length/2/sr;}
   let peak=1;for(let i=0;i<b.length;i+=2)peak=Math.max(peak,Math.abs(b.readInt16LE(i)));const gain=.56/peak,at=Math.round(s.voiceAt*sr);for(let i=0;i<b.length/2&&at+i<n;i++)V[at+i]+=b.readInt16LE(i*2)*gain;
   length=Math.min(length,duration);voiceUsed=true;voiceReports.push({scene:s.index,duration,at:s.voiceAt,voice:'macOS Tingting'});
  }
  captions.push({text:s.narration,startMs:Math.round(s.voiceAt*1000),endMs:Math.round((s.voiceAt+length)*1000),timestampMs:null,confidence:null,pageBreakAfter:true});
 }
 plan.captions=captions;plan.voice={available:voiceUsed,provider:voiceUsed?'macOS Tingting':'none',alignment:'sentence-timed; glyph highlighting is estimated, not forced word alignment'};
 const hz=m=>440*2**((m-69)/12),beat=60/plan.bpm;
 function add(at,len,fn,g=.05,pan=0){const start=Math.round(at*sr),count=Math.min(Math.round(len*sr),n-start);if(start<0)return;const l=Math.cos((pan+1)*Math.PI/4)*g,r=Math.sin((pan+1)*Math.PI/4)*g;for(let i=0;i<count;i++){const a=fn(i/sr);L[start+i]+=a*l;R[start+i]+=a*r;}}
 const chords=plan.music.mode==='minor'?[[0,7,12,14,15],[-4,3,7,12,15],[-7,0,5,7,10],[-5,2,7,10,14]]:[[0,7,12,14,17],[-4,3,7,12,14],[-7,0,5,10,12],[-5,2,7,12,14]];
 for(const s of plan.scenes){const chord=chords[s.index%4];for(let j=0;j<chord.length;j++){const f=hz(plan.music.root+chord[j]);add(s.start,s.end-s.start,x=>{const e=Math.min(x/.4,1)*Math.min((s.end-s.start-x)/.55,1);return e*(Math.sin(2*Math.PI*f*x)+.15*Math.sin(2*Math.PI*f*1.003*x));},.018,[-.55,.4,0,-.2,.6][j]);}
  if(s.index&&s.index<plan.scenes.length-1)add(s.start,.65,x=>Math.sin(2*Math.PI*(46*x+2.2*(1-Math.exp(-x*35))))*Math.exp(-x*16)*Math.min(x/.003,1),.28);
 }
 for(let k=0;k*beat<plan.duration;k++){const at=k*beat,section=plan.scenes.find(s=>at>=s.start&&at<s.end),i=section.index,active=i>0&&i<plan.scenes.length-1;
  if(active){const kick=x=>Math.sin(2*Math.PI*(43*x+2.5*(1-Math.exp(-x*33))))*Math.exp(-x*20)*Math.min(x/.002,1);if(plan.music.density!=='broken'||k%4!==3)add(at,.4,kick,.16);if(k%2)add(at,.11,x=>(rand()*2-1)*Math.exp(-x*43),.06,.07);add(at+beat/2,.07,x=>(rand()*2-1)*Math.exp(-x*95),.012,-.2);
   const f=hz(plan.music.root-12+chords[i%4][0]);add(at,beat*.8,x=>Math.sin(2*Math.PI*f*x)*Math.exp(-x*5)*Math.min(x/.01,1),.078,-.12);
  }
  if(i!==plan.scenes.length-1&&(plan.music.density!=='sparse'||k%2===0)){const f=hz(plan.music.root+12+plan.music.motif[k%4]+(i===3?12:0));add(at,.65,x=>Math.sin(2*Math.PI*f*x)*Math.exp(-x*6)*Math.min(x/.008,1),.033,k%2?.4:-.4);}
 }
 const impact=plan.scenes[plan.scenes.length-2].start;add(impact,.75,x=>Math.sin(2*Math.PI*(70*x-18*x*x))*Math.exp(-x*6),.13);for(const s of plan.scenes.slice(1,-1))add(s.start-.3,.3,x=>(rand()*2-1)*Math.sin(Math.PI*x/.3)**2,.024,.1);
 for(let i=0;i<n;i++){const t=i/sr,fade=Math.min(t/.08,1)*Math.min((plan.duration-t)/.6,1),gap=t>impact-.16&&t<impact?.025:1;let duck=1;for(const c of captions)if(t>c.startMs/1000-.08&&t<c.endMs/1000+.16){duck=voiceUsed?.35:.9;break;}L[i]*=fade*gap*duck;R[i]*=fade*gap*duck;}
 wav(path.join(out,'music.wav'),L,R,sr);wav(path.join(out,'narration.wav'),V,V,sr);let peak=0;for(let i=0;i<n;i++){L[i]+=V[i]*.9;R[i]+=V[i]*.9;peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));}const gain=Math.min(1,.86/Math.max(peak,1e-9));let sum=0;for(let i=0;i<n;i++){L[i]*=gain;R[i]*=gain;sum+=L[i]**2+R[i]**2;}wav(path.join(out,'soundtrack.wav'),L,R,sr);
 const fmt=ms=>{let v=Math.round(ms);return `${String(Math.floor(v/3600000)).padStart(2,'0')}:${String(Math.floor(v/60000)%60).padStart(2,'0')}:${String(Math.floor(v/1000)%60).padStart(2,'0')},${String(v%1000).padStart(3,'0')}`;};
 writeFileSync(path.join(out,'captions.json'),JSON.stringify(captions,null,2));writeFileSync(path.join(out,'captions.srt'),captions.map((c,i)=>`${i+1}\n${fmt(c.startMs)} --> ${fmt(c.endMs)}\n${c.text}\n`).join('\n'));
 const stats={sampleRate:sr,channels:2,duration:plan.duration,peakDbfs:20*Math.log10(peak*gain),rmsDbfs:10*Math.log10(sum/n/2),voiceUsed,voiceReports,clipping:peak*gain>=1};writeFileSync(path.join(out,'audio-report.json'),JSON.stringify(stats,null,2));return stats;
}
