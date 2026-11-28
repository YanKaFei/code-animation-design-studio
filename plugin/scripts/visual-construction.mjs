#!/usr/bin/env node
import {readFileSync,writeFileSync} from 'node:fs';
import {compileVisualConstructionPlan} from '../templates/remotion/src/project-modules/visual-construction-plan.mjs';
if(process.argv.length!==4)throw Error('Usage: node scripts/visual-construction.mjs VisualConstructionPlan.json film.json');
const plan=JSON.parse(readFileSync(process.argv[2],'utf8'));
writeFileSync(process.argv[3],JSON.stringify(compileVisualConstructionPlan(plan),null,2)+'\n');
