#!/usr/bin/env node
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {createBenchmarkFilm} from '../templates/remotion/src/capabilities/benchmark-authoring.mjs';
if(process.argv.length!==4)throw Error('Usage: node scripts/benchmark-film.mjs CONFIG.json FILM.json');
const config=JSON.parse(readFileSync(path.resolve(process.argv[2]),'utf8'));
const film=createBenchmarkFilm(config),out=path.resolve(process.argv[3]);mkdirSync(path.dirname(out),{recursive:true});writeFileSync(out,JSON.stringify(film,null,2)+'\n');console.log(out);
