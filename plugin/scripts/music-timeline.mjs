#!/usr/bin/env node
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {normalizeMusic,createLyrics,alignLyrics,applyOverrides,validateMusic,validateLyrics} from '../templates/remotion/src/lib/music-timeline.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const [command,...args]=process.argv.slice(2);const opts={};for(let i=0;i<args.length;i+=2){if(!args[i]?.startsWith('--')||!args[i+1])throw Error('Expected --key value');opts[args[i].slice(2)]=args[i+1];}
const json=async p=>JSON.parse(await readFile(p,'utf8'));const save=async(p,v)=>{await mkdir(dirname(resolve(p)),{recursive:true});await writeFile(p,JSON.stringify(v,null,2)+'\n');};
// Schema plus cross-field semantics; never runs in a Remotion component.
async function schema(value,name){const {default:Ajv}=await import('ajv');const ajv=new Ajv({allErrors:true,strict:false});const check=ajv.compile(await json(resolve(root,'schemas',name+'.schema.json')));if(!check(value))throw Error(JSON.stringify(check.errors));}
if(command==='analyze'){
 if(!opts.audio||!opts.output||!opts.python)throw Error('analyze --audio FILE --output DIR --python ISOLATED_PYTHON [--fps 30] [--lyrics TEXT --language zh --timings JSON --overrides JSON]');
 await mkdir(opts.output,{recursive:true});const rawPath=resolve(opts.output,'music-analysis.json');const py=spawnSync(opts.python,[resolve(root,'scripts/audio-analysis.py'),'analyze','--audio',resolve(opts.audio),'--output',rawPath],{encoding:'utf8',maxBuffer:8*1024*1024});if(py.status!==0)throw Error('AudioAnalysisAdapter failed: '+py.stderr);
 const raw=await json(rawPath);raw.source.originalSha256=createHash('sha256').update(await readFile(opts.audio)).digest('hex');const fps=Number(opts.fps??30);let lyrics;
 if(opts.lyrics){lyrics=createLyrics(await readFile(opts.lyrics,'utf8'),{language:opts.language??'und',durationSeconds:raw.durationSeconds,fps});if(opts.timings)lyrics=alignLyrics(lyrics,await json(opts.timings),{engine:'supplied-timing',realSongValidated:false});}
 let timeline=normalizeMusic(raw,{fps,lyrics});if(opts.overrides)timeline=applyOverrides(timeline,await json(opts.overrides));await schema(timeline,'music-timeline');if(timeline.lyrics){await schema(timeline.lyrics,'lyrics-timeline');await save(resolve(opts.output,'lyrics-timing.json'),timeline.lyrics);}await save(resolve(opts.output,'music-timeline.json'),timeline);
}else if(command==='validate'){const t=await json(opts.timeline);validateMusic(t);await schema(t,'music-timeline');if(t.lyrics){validateLyrics(t.lyrics);await schema(t.lyrics,'lyrics-timeline');}console.log('MusicTimeline V1 valid');
}else if(command==='correct'){let t=applyOverrides(await json(opts.timeline),await json(opts.overrides));await schema(t,'music-timeline');await save(opts.output,t);
}else throw Error('Commands: analyze, validate, correct');
