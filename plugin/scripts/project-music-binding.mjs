import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,realpathSync} from 'node:fs';
import path from 'node:path';

const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const integer=Number.isSafeInteger;
const hex=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const id=value=>typeof value==='string'&&/^[a-z][a-z0-9_.:-]{0,127}$/.test(value);
const parameter=value=>typeof value==='string'&&/^[A-Za-z][A-Za-z0-9_.:-]{0,127}$/.test(value);
const fail=message=>{throw Error(`ProjectMusicBinding/v1: ${message}`);};

export function verifyProjectMusicAsset(target,asset,expectedHash,frames,fps){
 if(typeof asset!=='string'||!/^[A-Za-z0-9_-]+\.wav$/.test(asset)||!hex(expectedHash))fail('expected a local public WAV basename and SHA-256');
 const file=path.resolve(target,'public',asset);
 if(realpathSync(file)!==path.join(realpathSync(target),'public',asset)||!lstatSync(file).isFile())fail('audio must be a regular project-owned file');
 const b=readFileSync(file);
 if(hash(b)!==expectedHash)fail('local audio bytes changed');
 if(b.length<44||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WAVE'||b.readUInt32LE(4)!==b.length-8)fail('expected an intact RIFF WAV');
 let fmt=null,dataLength=null;
 for(let at=12;at+8<=b.length;){
  const kind=b.toString('ascii',at,at+4),len=b.readUInt32LE(at+4);at+=8;
  if(at+len>b.length)fail('truncated WAV chunk');
  if(kind==='fmt '){
   if(fmt||len<16)fail('invalid WAV fmt');
   fmt={format:b.readUInt16LE(at),channels:b.readUInt16LE(at+2),sampleRate:b.readUInt32LE(at+4),blockAlign:b.readUInt16LE(at+12),bits:b.readUInt16LE(at+14)};
  }
  if(kind==='data'){if(dataLength!==null)fail('multiple WAV data chunks');dataLength=len;}
  at+=len+(len%2);
 }
 if(!fmt||fmt.format!==1||![1,2].includes(fmt.channels)||![16,24,32].includes(fmt.bits)||fmt.blockAlign!==fmt.channels*fmt.bits/8||!fmt.sampleRate||!dataLength||dataLength%fmt.blockAlign)fail('expected mono/stereo integer PCM WAV');
 if(dataLength/fmt.blockAlign!==Math.round(frames*fmt.sampleRate/fps))fail('WAV sample count does not match the declared project window');
}

export function applyProjectMusicBinding(film,target){
 const binding=film.visualConstructionPlan.projectModuleSpec.musicBinding;
 if(binding?.schema===undefined)return; // Legacy module parameters have no soundtrack contract.
 if(binding.schema!=='ProjectMusicBinding/v1')fail('unsupported schema');
 const {audioAsset,audioAssetSha256,sourceId,sourceSha256,clipOriginFrame,clipEndFrameExclusive,fps,bpm,cues}=binding;
 const n=film.motionIR.durationFrames;
 if(!id(sourceId)||!hex(sourceSha256)||fps!==film.fps||!integer(clipOriginFrame)||clipOriginFrame<0||!integer(clipEndFrameExclusive)||clipEndFrameExclusive-clipOriginFrame!==n||!Number.isFinite(bpm)||bpm<=0||!Array.isArray(cues)||!cues.length)fail('invalid source, tempo or global-frame clip window');
 verifyProjectMusicAsset(target,audioAsset,audioAssetSha256,n,fps);
 const ids=new Set();
 const refs=cues.map(cue=>{
  if(!cue||typeof cue!=='object')fail('invalid Cue');
  const {id:cueId,sourceGlobalFrame,localFrame,endLocalFrame,sound,targetParameter,visualEvent}=cue;
  if(!id(cueId)||ids.has(cueId)||!integer(sourceGlobalFrame)||!integer(localFrame)||localFrame!==sourceGlobalFrame-clipOriginFrame||localFrame<0||localFrame>=n||!integer(endLocalFrame)||endLocalFrame<localFrame||endLocalFrame>=n||!parameter(targetParameter)||!id(visualEvent)||!['hit','rise','tick','release'].includes(sound))fail(`invalid or duplicate Cue ${String(cueId)}`);
  ids.add(cueId);
  return {score:{id:cueId,start:localFrame,peak:localFrame,end:endLocalFrame,sound},ref:{musicEventRef:{sourceId:cueId,globalFrame:sourceGlobalFrame,clipOriginFrame,audioSourceId:sourceId,audioSourceSha256:sourceSha256},localFrame,targetParameter,visualEvent}};
 });
 film.audio=audioAsset;film.bpm=bpm;
 film.score={events:refs.map(x=>x.score),camera:[]};film.motionIR.score=film.score;
 const owner=film.motionIR.events.find(e=>e.entityId===film.projectModuleContract.entityId&&e.action.type==='projectConstruction');
 owner.action.musicBindings=refs.map(x=>x.ref);
}
