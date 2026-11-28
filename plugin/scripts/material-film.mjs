#!/usr/bin/env node
import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createTypographyMaterialFilm} from '../templates/remotion/src/capabilities/typography-material-field/authoring.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
const [configFile,outFile]=process.argv.slice(2);
if(!configFile||!outFile)throw Error('usage: node scripts/material-film.mjs CONFIG.json OUTPUT-film.json');
const out=path.resolve(outFile);
if(existsSync(out))throw Error('Will not overwrite '+out);
const config=JSON.parse(readFileSync(path.resolve(configFile),'utf8'));
if(typeof config.text!=='string'||!config.text||typeof config.font!=='string'||!config.font)throw Error('text and installed font PostScript name required');
if(process.platform!=='darwin')throw Error('CoreText geometry authoring currently requires macOS');
const temp=mkdtempSync(path.join(tmpdir(),'typography-material-'));
function run(bin,args){const p=spawnSync(bin,args,{encoding:'utf8'});if(p.error||p.status!==0)throw Error(`${bin}: ${p.stderr||p.stdout||p.error?.message}`);return p.stdout;}
try{
 const executable=path.join(temp,'extract-glyph-geometry');
 const geometryFile=path.join(temp,'geometry.json'),pngFile=path.join(temp,'mask.png');
 run('clang',['-O2','-fobjc-arc','-framework','Foundation','-framework','AppKit','-framework','CoreText',path.join(root,'native','extract-glyph-geometry.m'),'-o',executable]);
 run(executable,[config.font,config.text,geometryFile,pngFile]);
 run('python3',[path.join(root,'native','sample-material.py'),geometryFile,pngFile,String(config.sampleStep??6)]);
 const geometry=JSON.parse(readFileSync(geometryFile,'utf8'));
 const film=createTypographyMaterialFilm(config,geometry);
 mkdirSync(path.dirname(out),{recursive:true});writeFileSync(out,JSON.stringify(film,null,2)+'\n');
 console.log(JSON.stringify({film:out,font:geometry.fontPostScriptName,glyphs:geometry.glyphs.length,materials:geometry.materialPoints.length,phrases:film.motionIR.events.map(e=>e.action.phraseId)}));
}finally{rmSync(temp,{recursive:true,force:true});}
