import {writeFileSync} from 'node:fs';import path from 'node:path';import {rolldown} from 'rolldown';
const root=path.resolve(import.meta.dirname,'..'),b=await rolldown({input:path.join(root,'runtime/browser.mjs')});const r=await b.generate({format:'iife',minify:true});writeFileSync(path.join(root,'runtime/engine.bundle.js'),r.output[0].code);console.log('Compiled',r.output[0].code.length);
