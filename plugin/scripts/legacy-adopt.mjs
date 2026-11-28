import {createHash} from 'node:crypto';
import {copyRemotionTemplate} from './remotion-template.mjs';
import {cpSync,existsSync,lstatSync,mkdtempSync,readFileSync,readdirSync,realpathSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {filmDuration,validateFilm} from '../templates/remotion/src/lib/timeline.mjs';

const root=path.resolve(import.meta.dirname,'..');
const read=(p)=>JSON.parse(readFileSync(p,'utf8'));
const hash=(bytes)=>createHash('sha256').update(bytes).digest('hex');

export function inventoryProjectFiles(rootPath,prefix){
 const start=path.join(rootPath,prefix);
 if(!existsSync(start))return [];
 const results=[];
 const walk=rel=>{
  const file=path.join(rootPath,rel),info=lstatSync(file);
  if(info.isSymbolicLink())throw Error('Cannot automatically adopt a symbolic link: '+rel);
  if(info.isFile()){results.push(rel);return;}
  if(!info.isDirectory())throw Error('Cannot automatically adopt a special file: '+rel);
  for(const name of readdirSync(file).sort())if(name!=='.DS_Store')walk(path.posix.join(rel,name));
 };
 walk(prefix);
 return results;
}

export function inspectLegacySource(source,fingerprint,{customRuntime}={}){
 const owned=['package.json','package-lock.json','tsconfig.json',...inventoryProjectFiles(source,'src')];
 const actual=new Set(owned),expected=Object.keys(fingerprint.files);
 const changed=expected.filter(rel=>!actual.has(rel)||!existsSync(path.join(source,rel))||
  !lstatSync(path.join(source,rel)).isFile()||rel!==customRuntime&&hash(readFileSync(path.join(source,rel)))!==fingerprint.files[rel]);
 const added=owned.filter(rel=>!Object.hasOwn(fingerprint.files,rel));
 const extraConfig=readdirSync(source).filter(name=>/^(?:remotion|webpack|babel|postcss)\.config\.|^\.pnp\.|^\.npmrc$/.test(name));
 return {compatible:changed.length+added.length+extraConfig.length===0,changed,added,extraConfig};
}

export function adoptLegacyRemotionProject(source,output){
 const from=realpathSync(source),to=path.join(realpathSync(path.dirname(output)),path.basename(output));
 if(existsSync(to)||to===from||to.startsWith(from+path.sep))throw Error('Choose a new destination outside the old project');
 const fingerprint=read(path.join(root,'schemas/legacy-2.1-template.json'));
 const inspection=inspectLegacySource(from,fingerprint);
 if(!inspection.compatible)throw Error('Manual migration required for modified 2.1 source: '+[...inspection.changed,...inspection.added,...inspection.extraConfig].join(', '));
 const filmFile=path.join(from,'film.json');
 if(!lstatSync(filmFile).isFile())throw Error('Source film.json must be a regular file');
 const filmBytes=readFileSync(filmFile),film=JSON.parse(filmBytes);
 if(film.motionIR||film.projectModuleContract)throw Error('This entry only adopts original 2.1 Remotion projects');
 validateFilm(film);
 if(film.shots.some(shot=>!fingerprint.components.includes(shot.component)))throw Error('Manual migration required for a custom scene');
 const media=new Set(inventoryProjectFiles(from,'public'));
 for(const asset of [film.audio,film.captions].filter(Boolean))if(!media.has('public/'+asset))throw Error('Missing legacy asset public/'+asset);
 const note={schema:'LegacyRemotionAdoption/v1',sourceProject:from,sourceTemplate:'kinetic-code-studio@2.1.0',
  filmSha256:hash(filmBytes),durationFrames:filmDuration(film),fps:film.fps,shotIds:film.shots.map(s=>s.id),
  publicAssets:media.size,targetTemplate:read(path.join(root,'package.json')).version,reviewRequired:true,
  scope:'Film, score and public assets preserved. Current template used. No dependency cache or previous review approval carried over.'};
 const staging=mkdtempSync(path.join(path.dirname(to),'.legacy-adopt-'));
 try{
  copyRemotionTemplate(path.join(root,'templates/remotion'),staging);
  if(media.size)cpSync(path.join(from,'public'),path.join(staging,'public'),{recursive:true,filter:p=>path.basename(p)!=='.DS_Store'});
  writeFileSync(path.join(staging,'film.json'),filmBytes);
  writeFileSync(path.join(staging,'ADOPTION_REPORT.json'),JSON.stringify(note,null,2)+'\n');
  // Refuse any pre-existing target again before promoting the staged copy.
  if(existsSync(to))throw Error('Destination appeared during adoption; choose a fresh path');
  renameSync(staging,to);
 }finally{rmSync(staging,{recursive:true,force:true});}
 return {...note,project:to};
}
