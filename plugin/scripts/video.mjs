#!/usr/bin/env node
import {readFileSync,writeFileSync,mkdirSync,existsSync,cpSync} from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {makePlan,defaultSpec,visualSignature} from '../runtime/plan.mjs';import {makeAudio} from '../runtime/audio.mjs';import {render,previewHtml,serve,ffmpegPath} from '../runtime/render.mjs';
const root=path.resolve(import.meta.dirname,'..'),args=process.argv.slice(2),command=args.shift()||'help',options={};for(let i=0;i<args.length;i++){if(!args[i].startsWith('--'))throw Error('Use --key value');const key=args[i].slice(2);options[key]=args[i+1]&&!args[i+1].startsWith('--')?args[++i]:true;}
if(command==='help'){console.log('create --prompt TEXT | --spec FILE --out DIRECTORY [--seed S --duration 24 --fps 60 --width 1920 --no-voice --samples 12]\nrender --out DIRECTORY [--samples 12]\npreview --out DIRECTORY [--port PORT]\nplan --prompt TEXT | --spec FILE --out DIRECTORY');process.exit(0);}
const out=path.resolve(String(options.out||path.join(process.cwd(),'kinetic-video-'+Date.now())));
if(command==='preview'){const web=await serve(out,Number(options.port||0));console.log(web.url);}
else if(command==='render'){const plan=JSON.parse(readFileSync(path.join(out,'plan.json')));await render(root,out,plan,{samples:Number(options.samples||12)});}
else if(['create','plan'].includes(command)){
 if(existsSync(path.join(out,'plan.json')))throw Error('Output already has a plan; choose a new output to preserve previous work');mkdirSync(out,{recursive:true});const spec=options.spec?JSON.parse(readFileSync(path.resolve(String(options.spec)),'utf8')):defaultSpec(String(options.prompt||'生成一个概念宣传视频'));
 const settings={seed:options.seed===undefined?undefined:String(options.seed),duration:Number(options.duration||24),fps:Number(options.fps||60),width:Number(options.width||1920)};
 const historyPath=path.join(path.dirname(out),'.kinetic-history.json');let history=[];if(existsSync(historyPath))history=JSON.parse(readFileSync(historyPath,'utf8'));if(!Array.isArray(history))throw Error('Invalid combination history');
 let plan=makePlan(spec,settings);const promptKey=createHash('sha256').update(spec.prompt||spec.topic).digest('hex');
 if(options.seed===undefined){const previous=new Set(history.filter(h=>h.promptKey===promptKey).slice(-32).map(h=>h.visualSignature));let tries=0;while(previous.has(visualSignature(plan))){if(++tries>100)throw Error('Could not choose a fresh combination');plan=makePlan(spec,settings);}}
 plan.visualSignature=visualSignature(plan);writeFileSync(path.join(out,'brief.json'),JSON.stringify(spec,null,2));writeFileSync(path.join(out,'plan.json'),JSON.stringify(plan,null,2));
 history.push({promptKey,seed:plan.seed,visualSignature:plan.visualSignature,out,at:new Date().toISOString()});writeFileSync(historyPath,JSON.stringify(history.slice(-256),null,2));
 if(command==='create'){const source=path.join(out,'source-code');mkdirSync(source,{recursive:true});for(const name of ['runtime','vendor','assets','package.json','scripts','README.md','THIRD_PARTY.md'])cpSync(path.join(root,name),path.join(source,name),{recursive:true,filter:p=>!p.includes(path.sep+'bin'+path.sep)&&path.basename(p)!=='bin'});
 const snapshot={plugin:'code-animation-design-studio',version:JSON.parse(readFileSync(path.join(root,'package.json'))).version,engineSha256:createHash('sha256').update(readFileSync(path.join(root,'runtime/engine.bundle.js'))).digest('hex'),briefSha256:createHash('sha256').update(JSON.stringify(spec)).digest('hex')};writeFileSync(path.join(out,'source-snapshot.json'),JSON.stringify(snapshot,null,2));
 const stats=makeAudio(plan,out,ffmpegPath(root),{voice:!options['no-voice']});console.log('audio',stats);writeFileSync(path.join(out,'plan.json'),JSON.stringify(plan,null,2));writeFileSync(path.join(out,'index.html'),previewHtml(root,plan));await render(root,out,plan,{samples:Number(options.samples||12)});}
 console.log(out);
}else throw Error('Unknown command');
