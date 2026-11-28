import {diffractionField,spectrumRgb} from './optics.mjs';
export function validateExposure(e){
 const n=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
 if(!n(e.x,-16384,16384)||!n(e.y,-16384,16384)||!n(e.width,1,4096)||!n(e.height,1,4096)||!n(e.extent,.1,10)||
 !n(e.wavelengthNm,380,780)||!n(e.contrast,.1,3)||![e.columns,e.rows].every(t=>Number.isInteger(t)&&t>=8&&t<=64)||e.columns*e.rows>4096||
 !Array.isArray(e.aperture)||e.aperture.length<1||e.aperture.length>1024)throw Error('Invalid diffraction exposure');
 let mass=0;
 for(const p of e.aperture){if(!Array.isArray(p)||p.length!==3||!n(p[0],-8,8)||!n(p[1],-8,8)||!n(p[2],0,1))throw Error('Invalid diffraction aperture');mass+=p[2];}
 if(!mass)throw Error('Diffraction aperture is closed');
 return e.columns*e.rows*e.aperture.length;
}
/** @returns {{ink:string,paths:{alpha:number,d:string}[]}} */
export function exposurePaths(e){
 validateExposure(e);
 const field=diffractionField(e.aperture,e.columns,e.rows,e.extent),k=31;
 const paths=Array.from({length:k},(_,i)=>({alpha:(i+1)/k,d:''}));
 for(let y=0;y<e.rows;y++)for(let x=0;x<e.columns;){
  const level=i=>Math.round((field[y*e.columns+i]**e.contrast)*k);
  const s=x++,q=level(s);while(x<e.columns&&level(x)===q)x++;
  if(q)paths[q-1].d+=`M${s},${y}h${x-s}v1h-${x-s}Z`;
 }
 return {ink:spectrumRgb({kelvin:6504,lineNm:e.wavelengthNm}),paths:paths.filter(p=>p.d)};
}
