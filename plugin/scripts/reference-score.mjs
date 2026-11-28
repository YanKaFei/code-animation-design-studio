import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const TAU=Math.PI*2,rate=48000,kinds=['sub','pluck','hat','resonator','air'];
const hash=b=>createHash('sha256').update(b).digest('hex');
const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const num=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const seed=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261)|0;
const noise=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return ((n^n>>>16)>>>0)/2147483648-1;};
export function compileReferenceScore(score){
 if(score?.schema!=='ReferenceScore/v1'||!integer(score.fps,12,120)||!integer(score.durationFrames,12,score.fps*60)||!Array.isArray(score.events)||!score.events.length||score.events.length>300)throw Error('Invalid authored score clock or events');
 const size=Math.round(score.durationFrames*rate/score.fps),ids=new Set(),left=new Float32Array(size),right=new Float32Array(size),ledger=[];
 const events=[...score.events].sort((a,b)=>a.startFrame-b.startFrame||(a.id<b.id?-1:a.id>b.id?1:0));
 for(const e of events){
  if(typeof e.id!=='string'||!(/^[a-z0-9-]{1,64}$/).test(e.id)||ids.has(e.id)||!kinds.includes(e.voice)||!integer(e.startFrame,0,score.durationFrames-1)||!integer(e.durationFrames,1,score.durationFrames-e.startFrame)||!num(e.hz??110,20,5000)||!num(e.gain,0,1)||!num(e.pan??0,-1,1))throw Error('Invalid authored score event '+e.id);
  ids.add(e.id);
  const start=Math.round(e.startFrame*rate/score.fps),end=Math.round((e.startFrame+e.durationFrames)*rate/score.fps),n=end-start;
  const f=e.hz??110,pan=((e.pan??0)+1)*Math.PI/4,gL=Math.cos(pan)*e.gain,gR=Math.sin(pan)*e.gain,k=seed(e.id);let low=0,peak=0;
  for(let i=0;i<n;i++){
   const t=i/rate,s=TAU*f*t,x=noise(k+i);low+=.12*(x-low);
   const env=Math.max(0,Math.min(1,t/(e.voice==='air'?.065:.004),(n-1-i)/(rate*.02)));
   let v;
   if(e.voice==='sub')v=Math.sin(s+18*(1-Math.exp(-t*30)))*Math.exp(-t*12);
   else if(e.voice==='pluck')v=(Math.sin(s)+.3*Math.sin(s*2)*Math.exp(-t*12)+.18*Math.sin(s*3)*Math.exp(-t*16))*Math.exp(-t*7)/1.5;
   else if(e.voice==='resonator')v=(Math.sin(s)+Math.sin(s*1.51)*.47+Math.sin(s*2.19)*.27)/1.74*Math.exp(-t*2.8);
   else if(e.voice==='hat')v=(x-low)*Math.exp(-t*34);
   else v=2*low*(.65+.35*Math.cos(s*.012));
   v*=env;left[start+i]+=v*gL;right[start+i]+=v*gR;peak=Math.max(peak,Math.abs(v*e.gain));
  }
  ledger.push({id:e.id,voice:e.voice,startFrame:e.startFrame,startSample:start,endSampleExclusive:end,sourcePeak:peak,classification:'RENDERED_CUE_NOT_HUMAN_LISTENED'});
 }
 let peak=0;for(let i=0;i<size;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
 const gain=Math.min(1,.88/(peak||1)),pcm=Buffer.alloc(44+size*4);
 pcm.write('RIFF',0);pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
 pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(2,22);pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*4,28);pcm.writeUInt16LE(4,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(size*4,40);
 for(let i=0;i<size;i++){pcm.writeInt16LE(Math.round(32767*left[i]*gain),44+i*4);pcm.writeInt16LE(Math.round(32767*right[i]*gain),46+i*4);}
 return {pcm,report:{schema:'ReferenceScoreEvidence/v1',sha256:hash(pcm),sampleRate:rate,channels:2,frames:score.durationFrames,fps:score.fps,samplesPerChannel:size,mixPeak:peak*gain,clipping:false,cues:ledger,status:'AUTHORED_PCM_NOT_YET_BOUND_TO_MOTIONIR'}};
}
export function writeReferenceScore(score,out){
 if(!/\.wav$/i.test(out))throw Error('Choose a new .wav filename');
 const {pcm,report}=compileReferenceScore(score);
 writeFileSync(out,pcm,{flag:'wx'});
 writeFileSync(out+'.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
