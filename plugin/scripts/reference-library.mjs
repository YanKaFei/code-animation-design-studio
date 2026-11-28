import {createHash} from 'node:crypto';
import {constants,copyFileSync,existsSync,lstatSync,mkdirSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {verifyProjectTemplateBoundary} from './authoring-workflow.mjs';
import {isReferenceScene} from '../templates/remotion/src/lib/motion-ir.mjs';
import {huashuTransitions} from '../templates/remotion/src/reference/huashu/keys.mjs';
import {huashuTransitionFilm,HUASHU_MODULE} from '../templates/remotion/src/reference/huashu/film.mjs';

import {huashuGrammars} from '../templates/remotion/src/reference/huashu/grammar-keys.mjs';
import {huashuClipFilm,clipAssets,referenceClipFonts,HUASHU_CLIP_MODULE} from '../templates/remotion/src/reference/huashu/grammar-film.mjs';
import {lemoCrtFilm,LEMO_CRT_MODULE} from '../templates/remotion/src/reference/lemo/crt-film.mjs';
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const root=path.resolve(import.meta.dirname,'..');
const require=createRequire(import.meta.url);
const catalog=path.join(root,'vendor/reference-packs/catalog.json'),json=p=>JSON.parse(readFileSync(p,'utf8'));
const save=(p,d)=>writeFileSync(p,JSON.stringify(d,null,2)+'\n',{flag:'wx'});
const safeFile=(f,base)=>{base=realpathSync(base);const p=path.resolve(base,f),r=path.relative(base,p);if(r.startsWith('..'+path.sep)||r==='..'||path.isAbsolute(r)||!lstatSync(p).isFile()||realpathSync(p)!==p)throw Error('Invalid library file '+f);return p;};
const roles=f=>f.endsWith('.source')?'SOURCE_REFERENCE_ONLY':(/\/(DESIGN|SKILL|STYLE)\.md$/i.test(f)?'DESIGN_REFERENCE':'REFERENCE_DOCUMENT');
const normalize=s=>s.normalize('NFKC').toLowerCase();
function requireNew(p){if(existsSync(p))throw Error('Project or output already exists; select a new path');}
const envs={lemo:'CRT_WEBGL2_VIA_MOTIONIR; other demo sources are offline references',
 ruic:'SOURCE_REFERENCE_AVAILABLE; use native reference-effects ports for the covered subset',
 huashu:'49_TRANSITIONS_AND_8_GRAMMARS_VIA_MOTIONIR; style scenes are source references',
 voltagent:'DESIGN_REFERENCE',bergside:'DESIGN_AND_SKILL_REFERENCE'};
export function referenceLibrary({pack,query,verify=false}={}){
 const specs=json(catalog).sources;
 if(pack&&!Object.hasOwn(specs,pack))throw Error('Unknown reference pack '+pack);
 const hits=[];
 const entries=Object.entries(specs).filter(([id])=>!pack||id===pack).map(([id,v])=>{
  if(verify&&sha(safeFile(v.licenseFile,root))!==v.licenseSha256)throw Error('Pack license digest mismatch: '+id);
  for(const f of v.files){
   if(verify&&sha(safeFile(f.file,root))!==f.sha256)throw Error('Pack source digest mismatch: '+id+'/'+f.path);
   if(query&&normalize(id+'/'+f.path).includes(normalize(query)))hits.push({pack:id,ref:f.path,role:roles(f.file)});
  }
  return {id,repository:v.repo,commit:v.commit,license:v.license,files:v.files.length,entry:envs[id]};
 });
 const native=[{id:'alpha4-effects',entry:'init --reference-effects',type:'native code effects study'},
  {id:'huashu-transitions',entry:'reference-transition-init --effect NAME --from A --to B --project NEW',type:'opt-in Canvas source adapted into MotionIR and Remotion',names:[...huashuTransitions]},
  {id:'huashu-clips',entry:'reference-clip-init --spec CLIP.JSON --project NEW',type:'opt-in local Canvas grammar inside Remotion',names:[...huashuGrammars]},
  {id:'lemo-crt',entry:'reference-crt-init --image LOCAL_IMAGE --project NEW',type:'original LemoLab WebGL2 CRT post shader, inside Remotion'}];
 return {schema:'ReferenceLibraryReport/v1',entries,verified:verify,native,totalMatches:hits.length,hits:hits.slice(0,200)};
}
export function exportReference({pack,ref,out}){
 if(typeof pack!=='string'||typeof ref!=='string'||typeof out!=='string')throw Error('Select an exact pack, reference and new output directory');
 const sources=json(catalog).sources,p=Object.hasOwn(sources,pack)?sources[pack]:null;
 const item=p?.files.find(f=>f.path===ref);
 if(!item)throw Error('Reference not found; search the installed library first');
 const dir=path.resolve(out),source=safeFile(item.file,root),license=safeFile(p.licenseFile,root);
 if(sha(source)!==item.sha256||sha(license)!==p.licenseSha256)throw Error('Reference or license changed');
 requireNew(dir);mkdirSync(dir,{recursive:true});
 copyFileSync(source,path.join(dir,path.basename(item.file)),constants.COPYFILE_EXCL);
 copyFileSync(license,path.join(dir,'LICENSE'),constants.COPYFILE_EXCL);
 const summary={status:roles(item.file),repository:p.repo,commit:p.commit,source:item.path,file:path.basename(item.file),sha256:item.sha256,advice:'Reference data only. This command loads no assets and runs no third-party project.'};
 save(path.join(dir,'PROVENANCE.json'),summary);
 return summary;
}
const suffix={'.png':'.png','.jpg':'.jpg','.jpeg':'.jpeg','.webp':'.webp'};
function sourceImage(input){
 const f=path.resolve(String(input??'')),stats=lstatSync(f),ext=path.extname(f).toLowerCase();
 if(!stats.isFile()||stats.size<10||stats.size>12*1024*1024||!Object.hasOwn(suffix,ext))throw Error('Provide two local PNG, JPEG or WebP images ≤12 MiB each');
 const b=readFileSync(f);let w,h;
 if(ext==='.png'&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('ascii',12,16)==='IHDR'&&b.length>=33){w=b.readUInt32BE(16);h=b.readUInt32BE(20);}
 if((ext==='.jpg'||ext==='.jpeg')&&b[0]===255&&b[1]===216){let i=2;while(i<b.length-9&&b[i]===255){const op=b[i+1],l=b.readUInt16BE(i+2);if(op===0xc0||op===0xc1||op===0xc2){h=b.readUInt16BE(i+5);w=b.readUInt16BE(i+7);break;}if(l<2||op===0xda||op===0xd9)break;i+=2+l;}}
 if(ext==='.webp'&&b.length>=30&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){
  const fmt=b.toString('ascii',12,16);
  if(fmt==='VP8X'&&!(b[20]&2)){w=b.readUIntLE(24,3)+1;h=b.readUIntLE(27,3)+1;}
  else if(fmt==='VP8L'&&b[20]===47){const a=b.readUInt32LE(21);w=(a&16383)+1;h=((a>>>14)&16383)+1;}
  else if(fmt==='VP8 '&&b[23]===157&&b[24]===1&&b[25]===42){w=b.readUInt16LE(26)&16383;h=b.readUInt16LE(28)&16383;}
 }
 if(!w||!h||w>4096||h>4096||w*h>10_000_000||ext==='.png'&&b.includes('acTL'))throw Error('Unsupported file header, animated source, or image exceeds 10 megapixels: '+ext);
 return {path:f,ext,sha256:sha(f),width:w,height:h};
}
export function referenceFontParserReady(){
 try{require.resolve('opentype.js');return true;}
 catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;return false;}
}
function requireFontParser(){
 if(!referenceFontParserReady())throw Error('Reference typography needs the plugin runtime dependencies. In '+root+' run npm ci --omit=dev --ignore-scripts.');
 return require('opentype.js');
}
function sourceFont(file){
 const opentype=requireFontParser();
 const size=lstatSync(file).size;
 if(size<12||size>12*1024*1024)throw Error('Clip font must be a single static TTF or OTF file up to 12 MiB');
 const bytes=readFileSync(file);
 if(bytes.toString('ascii',0,4)!=='OTTO'&&bytes.readUInt32BE(0)!==0x10000)throw Error('Invalid clip font header: '+path.basename(file));
 try{
  const parsed=opentype.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  if(!parsed.supported||parsed.tables.fvar)throw Error('unsupported or variable font');
  return parsed;
 }catch(error){throw Error('Unable to load static clip font '+path.basename(file)+': '+error.message);}
}
const snapshot=(source,dest,digest)=>{
 copyFileSync(source,dest,constants.COPYFILE_EXCL);
 if(sha(dest)!==digest)throw Error('Input changed during copy: '+path.basename(source));
};
const modes={[HUASHU_MODULE]:'MOTIONIR_REFERENCE_TRANSITION',[HUASHU_CLIP_MODULE]:'MOTIONIR_REFERENCE_CLIP',[LEMO_CRT_MODULE]:'MOTIONIR_REFERENCE_CRT'};
function referenceOwner(film){
 const owners=film.motionIR?.entities.filter(e=>e.kind==='project-module'&&Object.hasOwn(modes,e.moduleId))??[];
 if(!owners.length)return null;
 if(owners.length!==1)throw Error('Reference project must have exactly one packaged input owner');
 return owners[0];
}
function imagePaths(e){
 if(e.moduleId===HUASHU_CLIP_MODULE)return clipAssets(e.spec.clip);
 if(e.moduleId===LEMO_CRT_MODULE)return [e.spec.source];
 return [e.spec.from,e.spec.to];
}
function binding(e,film){
 return createHash('sha256').update(JSON.stringify({moduleId:e.moduleId,spec:e.spec,clock:[film.width,film.height,film.fps]})).digest('hex');
}
function referenceRecord(film,project,{projectLabel=project,previous}={}){
 const owner=referenceOwner(film),publicDir=path.join(project,'public');
 const assets=imagePaths(owner).map(asset=>{
  const {path:unused,...metadata}=sourceImage(safeFile(asset,publicDir));
  return {asset,kind:'image',...metadata};
 });
 const fonts=owner.moduleId===HUASHU_CLIP_MODULE?referenceClipFonts(owner.spec.clip):[];
 for(const asset of new Set(fonts.filter(font=>font.source==='local').map(font=>font.asset))){
  const file=safeFile(asset,publicDir);
  assets.push({asset,kind:'font',sha256:sha(file),bytes:lstatSync(file).size});
 }
 const warnings=[],fontDigests=new Map();
 if(fonts.length){
  const clip=owner.spec.clip,authoredText=clip.cues.flatMap(q=>[q.text,q.sub,q.data?.label,q.data?.prefix,q.data?.suffix,...(Array.isArray(q.data?.tokens)?q.data.tokens.map(token=>token?.s):[])]).filter(s=>typeof s==='string').join('');
  // Math and number fonts serve a narrower range of strings than the body faces.
  const bodyFonts=fonts.filter(font=>!/^(?:CMU-|RobotoCondensed|Noto(?:Sans|Serif)SC)/.test(font.family));
  const bodyText=clip.cues.flatMap(q=>[q.text,q.sub,q.data?.label,q.data?.prefix,q.data?.suffix]).filter(s=>typeof s==='string').join('')+(clip.data?.center??'');
  const chars=s=>[...new Set(s)].filter(c=>!/^\s$/u.test(c));
  const missing=new Set();
  for(const font of fonts){
   if(!fontDigests.has(font.asset)){
    const file=safeFile(font.asset,publicDir);
    if(font.source==='bundled-substitution'&&sha(file)!==sha(path.join(root,'templates/remotion/public',font.asset)))throw Error('Bundled reference font changed: '+font.asset);
    fontDigests.set(font.asset,sourceFont(file));
   }
   const parsed=fontDigests.get(font.asset);
   const selected=bodyFonts.includes(font)?bodyText:font.family.startsWith('CMU-')?authoredText.replace(/\p{Script=Han}/gu,''):'';
   for(const char of chars(selected))if(!parsed.charToGlyphIndex(char))missing.add(char);
  }
  if(fonts.some(font=>font.source==='bundled-substitution'))warnings.push('Reference typography uses bundled font substitutions. Supply licensed fontFiles aliases to use other typefaces.');
  if(missing.size)warnings.push('Font coverage could not be established for these authored characters: '+[...missing].slice(0,32).join(' '));
 }
 if(previous){
  const oldAssets=previous.assets;
  if(previous.module!==owner.moduleId||!Array.isArray(oldAssets)||oldAssets.length!==assets.length||
     assets.some((asset,i)=>asset.sha256!==oldAssets[i]?.sha256||(oldAssets[i].asset??asset.asset)!==asset.asset))
   throw Error('Old reference asset digests cannot be verified; run the original reference-init inputs into a new project');
 }
 return {schema:'ReferenceProject/v2',project:projectLabel,mode:modes[owner.moduleId],module:owner.moduleId,inputSha256:binding(owner,film),
  assets,fonts:fonts.map(font=>({...font,sha256:sha(safeFile(font.asset,publicDir))})),warnings,
  ...(owner.moduleId===HUASHU_MODULE?{effect:owner.spec.effect}:owner.moduleId===HUASHU_CLIP_MODULE?{grammar:owner.spec.clip.grammar}:{}),
  renderState:'PREPARED_NOT_RENDERED'};
}
function writeReferenceRecord(film,project,options){
 const record=referenceRecord(film,project,options);
 save(path.join(project,'REFERENCE_PROJECT.json'),record);
 return record;
}
export function buildReferenceTransition({project,effect,from,to,frames,width,height,validateFilm,copyTemplate}){
 if(!project||typeof from!=='string'||typeof to!=='string')throw Error('Select --project NEW with --from and --to local images');
 if(!huashuTransitions.includes(effect))throw Error('Choose a listed Huashu transition');
 const dir=path.resolve(project),a=sourceImage(from),b=sourceImage(to);
 if(a.sha256===b.sha256)throw Error('Transition requires two distinct images');
 const film=validateFilm(huashuTransitionFilm({effect,from:'reference-inputs/source'+a.ext,to:'reference-inputs/target'+b.ext,frames,width,height}));
 requireNew(dir);copyTemplate(path.join(root,'templates/remotion'),dir);
 const dest=path.join(dir,'public/reference-inputs');mkdirSync(dest,{recursive:true});
 snapshot(a.path,path.join(dest,'source'+a.ext),a.sha256);snapshot(b.path,path.join(dest,'target'+b.ext),b.sha256);
 writeFileSync(path.join(dir,'film.json'),JSON.stringify(film,null,2)+'\n');
 return writeReferenceRecord(film,dir);
}

export function buildReferenceClip({project,specFile,validateFilm,copyTemplate}){
 if(!project||typeof specFile!=='string')throw Error('Select --project NEW_DIR and --spec LOCAL_JSON');
 const file=path.resolve(specFile),info=lstatSync(file);if(!info.isFile()||info.size>256*1024)throw Error('Clip spec must be a local JSON under 256 KiB');
 const c=json(file),dir=path.resolve(project),base=path.dirname(file);
 // Validate all shape/time limits before creating project. Pictures must use the reference-inputs/ namespace.
 const film=validateFilm(huashuClipFilm(c)),assets=clipAssets(c);
 requireFontParser();
 const photos=assets.map(asset=>({asset,...sourceImage(safeFile(asset,base))}));
 if(photos.reduce((sum,it)=>sum+it.width*it.height,0)>80e6)throw Error('Clip asset pixel budget exceeded');
 const fonts=[...new Set(referenceClipFonts(c).filter(font=>font.source==='local').map(font=>font.asset))].map(asset=>{
  const file=safeFile(asset,base);sourceFont(file);return {asset,path:file,sha256:sha(file)};
 });
 requireNew(dir);copyTemplate(path.join(root,'templates/remotion'),dir);
 if(photos.length||fonts.length)mkdirSync(path.join(dir,'public/reference-inputs'),{recursive:true});
 for(const asset of [...photos,...fonts])snapshot(asset.path,path.join(dir,'public',asset.asset),asset.sha256);
 writeFileSync(path.join(dir,'film.json'),JSON.stringify(film,null,2)+'\n');
 return writeReferenceRecord(film,dir);
}

export function buildReferenceCrt({project,image,frames,width,height,validateFilm,copyTemplate}){
 if(!project||typeof image!=='string')throw Error('Select --project NEW_DIR and --image LOCAL_IMAGE');
 const dir=path.resolve(project),a=sourceImage(image),asset='reference-inputs/input'+a.ext,film=validateFilm(lemoCrtFilm({source:asset,frames,width,height}));
 requireNew(dir);copyTemplate(path.join(root,'templates/remotion'),dir);
 const dest=path.join(dir,'public',asset);mkdirSync(path.dirname(dest),{recursive:true});snapshot(a.path,dest,a.sha256);
 writeFileSync(path.join(dir,'film.json'),JSON.stringify(film,null,2)+'\n');
 return writeReferenceRecord(film,dir);
}

export function upgradeReferenceInputs(film,source,project,projectLabel){
 if(!referenceOwner(film))return;
 const previous=json(safeFile('REFERENCE_PROJECT.json',source)),owner=referenceOwner(film);
 if(previous.schema==='ReferenceProject/v2'&&previous.inputSha256!==binding(owner,film))throw Error('Old reference parameters changed; rebuild the original source-bound reference project');
 writeReferenceRecord(film,project,{projectLabel,previous});
}
export function checkReferenceInputs(film,project){
 if(!film.shots.some(shot=>isReferenceScene(shot.component))){
  if(existsSync(path.join(project,'REFERENCE_PROJECT.json')))throw Error('Reference provenance no longer has an owned reference scene');
  return [];
 }
 // Built-in references may load only the exact distributed template, including its default module stub.
 verifyProjectTemplateBoundary(project,{allowRuntime:false});
 const owner=referenceOwner(film);
 if(!owner)return [];
 if(!existsSync(path.join(project,'REFERENCE_PROJECT.json')))throw Error('Missing REFERENCE_PROJECT.json; rebuild from the original reference-init inputs');
 const bound=json(safeFile('REFERENCE_PROJECT.json',project));
 if(bound.schema!=='ReferenceProject/v2')throw Error('Older reference project provenance; run project-upgrade from a recognized template');
 const actual=referenceRecord(film,project);
 if(bound.module!==actual.module||bound.inputSha256!==actual.inputSha256)throw Error('Reference inputs changed; rebuild the source-bound reference project');
 for(const key of ['assets','fonts'])if(JSON.stringify(bound[key])!==JSON.stringify(actual[key]))throw Error('Reference asset or font digest changed');
 return actual.warnings;
}
