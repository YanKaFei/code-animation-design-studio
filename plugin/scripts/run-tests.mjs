import {spawnSync} from 'node:child_process';
import {existsSync,readdirSync} from 'node:fs';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
function run(args){
 const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status??1);
}

const tests=path.join(root,'tests');
if(!process.argv.includes('--source-only')){
 console.log('Running packaged smoke checks');
 run(['scripts/test.mjs']);
 run(['--test','scripts/release-smoke.test.mjs']);
}
if(existsSync(tests)){
 const files=readdirSync(tests).filter(file=>file.endsWith('.test.mjs')).sort();
 if(!files.length)throw Error('Source regression directory is empty');
 console.log('Running source regressions from '+files.length+' test files');
 run(['--test',...files.map(file=>'tests/'+file)]);
}else if(process.argv.includes('--source-only')){
 throw Error('Source regression suite is available only in the owning source checkout');
}else console.log('Packaged smoke completed. Full source regressions require the source checkout.');
