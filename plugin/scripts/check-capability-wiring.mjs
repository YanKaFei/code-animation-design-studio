#!/usr/bin/env node
/**
 * Port of the historical workspace's wiring audit. Inspect the executable
 * registry and validator map rather than guessing alias values from imports.
 * This is a release consistency check, not an artistic validation.
 */
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {CapabilityRegistry} from '../templates/remotion/src/capabilities/registry.mjs';
import {CapabilitySpecValidators} from '../templates/remotion/src/lib/motion-ir.mjs';

const root=path.resolve(import.meta.dirname,'..'),source='templates/remotion/src';
const approved=Object.freeze({
 'structured-information-field':'INTEGRATED',
 'visual-carrier-takeover':'INTEGRATED',
 'typography-material-field':'INTEGRATED',
 'spatial-stage':'INTEGRATED',
 // Pre-existing diagnostic entries only. Preserve their current scope.
 'typography-transformation':'PARTIALLY_TRANSFERRED',
 'procedural-glyph-radial-field':'EXPERIMENTAL'
});

export function auditCapabilityWiring({members=null,read=null,registry=CapabilityRegistry,validators=CapabilitySpecValidators}={}){
 const present=rel=>members?members.has(rel):existsSync(path.join(root,rel));
 const from=read??(rel=>readFileSync(path.join(root,rel),'utf8'));
 const errors=[],capabilities=[],sceneText=from(source+'/registry.tsx');
 const sceneBody=/export const registry\s*:[^=]+\s*=\s*\{([^}]*)\}/.exec(sceneText)?.[1];
 const bound=new Set((sceneBody??'').split(',').map(x=>x.trim()).filter(Boolean));
 const imports=new Map();
 for(const m of sceneText.matchAll(/^import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]+)['"]\s*;/gm)){
  for(const item of m[1].split(',')){
   const [exported,alias]=item.trim().split(/\s+as\s+/);
   imports.set(alias??exported,{module:m[2],exported});
  }
 }
 if(!sceneBody)errors.push('Unrecognized Remotion scene registry');
 const typeText=from(source+'/lib/motion-ir.d.mts');
 const literalUnion=key=>new Set([...((new RegExp('\\b'+key+':([^;}]+)').exec(typeText)?.[1]??'').matchAll(/'([^']+)'/g))].map(m=>m[1]));
 const typedIds=literalUnion('capability'),typedPhrases=literalUnion('phraseId');
 for(const [id,entry] of Object.entries(registry)){
  if(entry.id!==id)errors.push('Capability key and ID differ: '+id);
  if(!Object.hasOwn(approved,id)||approved[id]!==entry.status)errors.push('Unapproved release status: '+id+' ('+entry.status+')');
  if(!Object.hasOwn(validators,id)||typeof validators[id]!=='function')errors.push('Missing MotionIR validator: '+id);
  if(!typedIds.has(id))errors.push('Missing MotionIR capability type: '+id);
  if(!Array.isArray(entry.supportedPhrases)||!entry.supportedPhrases.length)errors.push('Missing supported phrases: '+id);
  for(const phrase of entry.supportedPhrases??[])if(!typedPhrases.has(phrase))errors.push('Missing MotionIR phrase type: '+phrase+' ('+id+')');
  for(const name of new Set([entry.sceneComponent,entry.composableScene].filter(Boolean))){
   const imported=imports.get(name);
   if(!imported||!bound.has(name)){errors.push('Unbound Remotion scene: '+name+' ('+id+')');continue;}
   const module=path.posix.join(source,imported.module);
   const rel=[module,module+'.tsx',module+'.ts',module+'.mjs'].find(present);
   if(!rel||!new RegExp('\\bexport\\s+(?:(?:const|function|class)\\s+'+imported.exported+'\\b|\\{[^}]*\\b'+imported.exported+'\\b)').test(from(rel)))
    errors.push('Scene export missing from release: '+name);
  }
  if(!entry.sceneComponent)errors.push('Missing scene name: '+id);
  capabilities.push({id,status:entry.status,scene:entry.sceneComponent});
 }
 for(const id of Object.keys(approved))if(!Object.hasOwn(registry,id))errors.push('Release capability missing from registry: '+id);
 for(const id of Object.keys(validators))if(!Object.hasOwn(registry,id))errors.push('Orphan MotionIR validator: '+id);
 for(const id of typedIds)if(!Object.hasOwn(registry,id))errors.push('Orphan MotionIR capability type: '+id);
 return {schema:'CapabilityWiringAudit/v1',status:errors.length?'FAIL':'PASS',capabilities,errors};
}
export function assertCapabilityWiring(options){
 const report=auditCapabilityWiring(options);
 if(report.errors.length)throw Error('Capability release wiring failed:\n'+report.errors.join('\n'));
 return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=auditCapabilityWiring();
 console.log(JSON.stringify(report,null,2));
 if(report.errors.length)process.exitCode=1;
}
