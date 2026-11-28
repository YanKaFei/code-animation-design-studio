import {spawnSync} from 'node:child_process';
import {mkdirSync,readdirSync,writeFileSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

function run(ff,args,maxBuffer=32*1024*1024){const r=spawnSync(ff,args,{maxBuffer});if(r.error||r.status!==0)throw Error(r.error?.message??r.stderr.toString());return r;}
export function studyReference(ff,video,out){
  mkdirSync(out,{recursive:true});const frames=path.join(out,'frames');mkdirSync(frames,{recursive:true});
  const decoded=run(ff,['-hide_banner','-i',video,'-f','null','-']);
  const log=decoded.stderr.toString(),size=log.match(/Video:.*?\b(\d{3,5})x(\d{2,5})\b/),clock=log.match(/Duration:\s*(\d+):(\d+):([\d.]+)/),fps=log.match(/Video:.*?([\d.]+) fps/);
  const duration=clock?Number(clock[1])*3600+Number(clock[2])*60+Number(clock[3]):null;
  run(ff,['-v','error','-i',video,'-vf','fps=4,scale=960:-2','-q:v','3',path.join(frames,'frame-%05d.jpg')]);
  run(ff,['-v','error','-i',video,'-vf','fps=4,scale=640:-2,tile=2x12','-q:v','3',path.join(out,'sheet-%03d.jpg')]);
  const audio=/Audio:/.test(log)?run(ff,['-v','error','-i',video,'-vn','-ar','16000','-ac','1','-f','s16le','-']).stdout:Buffer.alloc(0);
  const rms=[];for(let at=0;at+640< audio.length;at+=640){let sum=0;for(let i=at;i<at+640;i+=2)sum+=(audio.readInt16LE(i)/32768)**2;rms.push(Math.sqrt(sum/320));}
  const attacks=rms.map((v,i)=>({seconds:i*.02,strength:Math.max(0,v-(rms[i-1]??v))})).filter((v,i,all)=>i>0&&i<all.length-1&&v.strength>=all[i-1].strength&&v.strength>all[i+1].strength).sort((a,b)=>b.strength-a.strength).slice(0,50).sort((a,b)=>a.seconds-b.seconds);
  const files=readdirSync(frames).filter(f=>f.endsWith('.jpg')).sort();
  const report={source:path.resolve(video),sha256:createHash('sha256').update(readFileSync(video)).digest('hex'),width:size?Number(size[1]):null,height:size?Number(size[2]):null,fps:fps?Number(fps[1]):null,durationSeconds:duration,fullDecode:'passed',sampleRate:4,samples:files.map((file,i)=>({seconds:i*.25,file:'frames/'+file})),audioAttackCandidates:attacks,sheets:readdirSync(out).filter(f=>/^sheet-.*\.jpg$/.test(f)).sort(),limitations:['Contact sheets need human viewing; sample times are nominal fps-filter positions.','Audio RMS attacks are review candidates, not verified musical beats.','No guessing original authoring software, 3D geometry, or camera from appearance alone.','Extracted user reference remains in the current task; do not package original media in the plugin.']};
  writeFileSync(path.join(out,'reference-study.json'),JSON.stringify(report,null,2)+'\n');return report;
}
