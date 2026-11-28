import {spawnSync} from 'node:child_process';
import {lstatSync,writeFileSync} from 'node:fs';
import {separateCmyk} from '../templates/remotion/src/project-modules/reference-effects/print.mjs';

export function createPrintInput({file,out,ffmpeg}){
 const stat=lstatSync(file);
 if(!stat.isFile()||stat.size>32*1024*1024||!/\.(?:png|jpe?g)$/i.test(file))throw Error('Supply one local PNG or JPEG under 32 MiB');
 const r=spawnSync(ffmpeg,['-v','error','-protocol_whitelist','file,pipe','-f',/\.png$/i.test(file)?'png_pipe':'jpeg_pipe','-max_pixels','16000000','-i',file,'-frames:v','1','-vf','scale=96:96:force_original_aspect_ratio=decrease:flags=area','-pix_fmt','rgb24','-c:v','ppm','-f','image2pipe','pipe:1'],{maxBuffer:65536,timeout:15000});
 if(r.status!==0||r.error)throw Error('Could not decode the supplied local image: '+String(r.error??r.stderr));
 const header=r.stdout.subarray(0,50).toString('ascii').match(/^P6\n(\d+) (\d+)\n255\n/);
 if(!header)throw Error('Image decoder did not return an RGB raster');
 const width=Number(header[1]),height=Number(header[2]),plates=separateCmyk(r.stdout.subarray(header[0].length),width,height);
 const result={schema:'ReferencePrintCoverage/v1',model:'Approximate CMYK in sRGB; no ICC. Uses stored RGB; flatten alpha yourself before separation.',width,height,plates:Object.fromEntries(['c','m','y','k'].map((id,i)=>[id,plates[i]]))};
 writeFileSync(out,JSON.stringify(result)+'\n',{flag:'wx'});
 return {width,height,channels:Object.keys(result.plates),out};
}
