import {spectrumRgb} from './optics.mjs';
const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function validateOpticalPanel(p){
 if(!num(p.x,-16384,16384)||!num(p.y,-16384,16384)||!num(p.width,1,4096)||!num(p.height,1,4096)||!['blackbody','thin-film','emission'].includes(p.mode)||
 !Number.isInteger(p.steps)||p.steps<4||p.steps>128||!Array.isArray(p.range)||p.range.length!==2||!p.range.every(x=>p.mode==='blackbody'?num(x,800,50000):p.mode==='thin-film'?num(x,0,4000):num(x,380,780))||
 !num(p.kelvin,800,50000)||!num(p.angle??0,0,85)||!num(p.index??1.38,1.01,3)||!num(p.substrateIndex??1.52,1,4)||!num(p.exposure??1,0,2))throw Error('Invalid spectral panel');
 return p.steps;
}
/** @returns {string[]} */
export function panelColors(p){
 validateOpticalPanel(p);
 return Array.from({length:p.steps},(_,i)=>{
  const v=p.range[0]+(p.range[1]-p.range[0])*i/(p.steps-1);
  return spectrumRgb({kelvin:p.mode==='blackbody'?v:p.kelvin,index:p.index,substrateIndex:p.substrateIndex,angle:p.angle,exposure:p.exposure,
   filmNm:p.mode==='thin-film'?v:undefined,lineNm:p.mode==='emission'?v:undefined});
 });
}
