import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync,existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const root=path.resolve(import.meta.dirname,'..');
const read=file=>JSON.parse(readFileSync(file,'utf8'));
function cli(command,...args){
 return spawnSync(process.execPath,['scripts/framecode.mjs',command,...args],{cwd:root,encoding:'utf8'});
}

test('distributable identity, Skill and lockfile point to the same version',()=>{
 const manifest=read(path.join(root,'plugin.json')),overlay=read(path.join(root,'.codex-plugin/plugin.json'));
 assert.equal(manifest.name,overlay.name);
 for(const file of ['package.json','package-lock.json','.codex-plugin/plugin.json'])assert.equal(read(path.join(root,file)).version,manifest.version);
 assert.match(readFileSync(path.join(root,'skills/code-animation-design-studio/SKILL.md'),'utf8'),/creative-start[\s\S]*creative-route/);
});

test('distributable CLI verifies all five offline reference packs',()=>{
 const result=cli('reference-library','--verify');
 assert.equal(result.status,0,result.stderr);
 const catalog=JSON.parse(result.stdout);
 assert.equal(catalog.verified,true);
 assert.equal(catalog.entries.length,5);
 assert.ok(catalog.entries.every(pack=>pack.files>0));
});

test('distributable clip init and validate bind trusted template, MotionIR and bundled font aliases',()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'studio-release-smoke-'));
 try{
  const spec=path.join(dir,'clip.json'),project=path.join(dir,'project');
  const clip={grammar:'y5_kinetic_type',duration:1.5,width:480,height:270,cues:[{kind:'title',at:0,text:'结构 / STRUCTURE'},{kind:'point',at:.7,text:'时间 / TIME'}]};
  writeFileSync(spec,JSON.stringify(clip));
  const build=cli('reference-clip-init','--project',project,'--spec',spec);
  assert.equal(build.status,0,build.stderr);
  assert.equal(JSON.parse(build.stdout).fonts.length,3);
  const valid=cli('validate','--project',project);
  assert.equal(valid.status,0,valid.stderr);
  assert.equal(JSON.parse(valid.stdout).durationFrames,45);
  const misSized=cli('render','--project',project,'--scale','0.5');
  assert.notEqual(misSized.status,0);
  assert.match(misSized.stderr,/even scaled dimensions/);
  const noDependencies=cli('render','--project',project);
  assert.notEqual(noDependencies.status,0);
  assert.match(noDependencies.stderr,/Run npm ci --ignore-scripts/);
  assert.ok(!existsSync(path.join(project,'work')));
  const bound=path.join(project,'REFERENCE_PROJECT.json'),original=readFileSync(bound);
  rmSync(bound);
  const missing=cli('validate','--project',project);
  assert.notEqual(missing.status,0);
  assert.match(missing.stderr,/Missing REFERENCE_PROJECT/);
  writeFileSync(bound,original);
  // A harmless text comment still changes the template and requires rebuilding it.
  const lock=path.join(project,'package-lock.json');
  writeFileSync(lock,readFileSync(lock,'utf8')+'\n');
  const changed=cli('validate','--project',project);
  assert.notEqual(changed.status,0);
  assert.match(changed.stderr,/owned template file: package-lock.json/);
  cpSync(path.join(root,'templates/remotion/package-lock.json'),lock);
  assert.equal(cli('validate','--project',project).status,0);
  clip.cues[1].kind='caption';
  writeFileSync(spec,JSON.stringify(clip));
  const invalid=cli('reference-clip-init','--project',path.join(dir,'other'),'--spec',spec);
  assert.notEqual(invalid.status,0);
  assert.match(invalid.stderr,/caption.*unsupported/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});


test('normal project scaffold omits installed template dependencies',()=>{
 const temp=mkdtempSync(path.join(tmpdir(),'studio-fresh-project-'));
 try{
  const project=path.join(temp,'project');
  const result=cli('init','--project',project);
  assert.equal(result.status,0,result.stderr);
  assert.ok(existsSync(path.join(project,'package-lock.json')));
  assert.ok(!existsSync(path.join(project,'node_modules')));
 }finally{rmSync(temp,{recursive:true,force:true});}
});
