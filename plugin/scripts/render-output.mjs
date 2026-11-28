import {linkSync,lstatSync,unlinkSync} from 'node:fs';
import path from 'node:path';

export const defaultPreviewScale=({width,height})=>width%4===0&&height%4===0?0.5:1;

function assertVacant(file){
 if(lstatSync(file,{throwIfNoEntry:false}))throw Error('Choose a new --out path. An output already exists: '+file);
}

export function planRenderOutput({width,height},project,options){
 const out=path.resolve(String(options.out??path.join(project,'video.mp4')));
 if(!/\.mp4$/i.test(out))throw Error('Render output must end in .mp4');
 const report=out+'.report.json';
 assertVacant(out);
 assertVacant(report);
 const scale=options.scale===undefined?1:Number(options.scale);
 const supersample=options.supersample===undefined?1:Number(options.supersample);
 const crf=options.crf===undefined?18:Number(options.crf);
 if([options.scale,options.supersample,options.crf].includes(true)||!Number.isFinite(scale)||scale<=0||scale>1||
    !Number.isInteger(crf)||crf<0||crf>51||![1,2].includes(supersample))throw Error('Invalid render scale, supersample (1 or 2), or CRF');
 const exact=[width*scale,height*scale],raster=exact.map(Math.round);
 if(raster.some((value,i)=>value<2||value%2!==0||Math.abs(value-exact[i])>1e-6))
  throw Error('MP4 needs even scaled dimensions. Choose --scale 1 or a scale that produces even integer width and height.');
 if(supersample===2&&raster[0]*raster[1]>2_100_000)throw Error('2× supersampling supports up to 2.1 million delivery pixels');
 return {out,report,scale,supersample,crf,outputWidth:raster[0],outputHeight:raster[1]};
}

/** Both inputs are complete files staged on the output filesystem. Neither link can replace a destination. */
export function publishRender(stagedMedia,stagedReport,{out,report}){
 const ownMedia=lstatSync(stagedMedia);
 linkSync(stagedMedia,out);
 try{
  linkSync(stagedReport,report);
 }catch(error){
  const written=lstatSync(out,{throwIfNoEntry:false});
  if(written?.dev===ownMedia.dev&&written.ino===ownMedia.ino)unlinkSync(out);
  throw error;
 }
}
