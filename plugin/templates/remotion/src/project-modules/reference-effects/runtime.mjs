import {validateProjectOutput} from '../../project-module/primitives.mjs';
import {separateCmyk} from './print.mjs';

export const REFERENCE_EFFECTS_ID='reference-effects-lab';
export const REFERENCE_EFFECTS_SCENE='ReferenceEffectsScene';
export const REFERENCE_EFFECTS_KINDS=Object.freeze(['knot','mobius','ribbon','superellipsoid']);
const ease=x=>Math.max(0,Math.min(1,x))**2*(3-2*Math.max(0,Math.min(1,x)));
export function validateReferenceEffectsSpec(s){
 if(!s||s.schema!=='ReferenceEffectsStudy/v1'||typeof s.id!=='string'||!s.id||!REFERENCE_EFFECTS_KINDS.includes(s.surface)||!Number.isInteger(s.timing?.durationFrames)||s.timing.durationFrames<90||s.timing.durationFrames>360)throw Error('Invalid reference effects lab spec');
}
const tone=(x,y)=>Math.max(0,Math.min(255,Math.round(255*(.5+.48*Math.sin(11*x+3*Math.cos(y*7))*Math.cos(y*6)))));
const tints=separateCmyk(Uint8Array.from(Array.from({length:32*32},(_,i)=>{const a=tone(i%32/32,Math.floor(i/32)/32),b=tone(Math.floor(i/32)/32,i%32/32);return [a,b,Math.round(.25*a+.75*b)];}).flat()),32,32);
const aperture=(d)=>Array.from({length:8*12},(_,i)=>{const y=(Math.floor(i/12)-3.5)*.17,x=(i%12-5.5)*.18;return [x+(x<0?-d:d),y,(Math.abs(x)>.17&&Math.abs(x)<.64&&Math.abs(y)<.6)?1:0];});
const o=(text,id,x,y,size,fill,layer=5)=>({kind:'text',id,x,y,text,fontSize:size,fill,layer});
const R=(id,x,y,width,height,fill,layer=0)=>({kind:'rect',id,x,y,width,height,fill,layer});
const allowed={primitiveVersion:2,outputPrimitives:['text','rect','ink-screen','point-cloud','spectral-panel','diffraction-exposure']};
export function evaluateReferenceEffects(spec,frame,{width,height}){
 validateReferenceEffectsSpec(spec);
 if(!Number.isInteger(frame)||frame<0||frame>=spec.timing.durationFrames)throw Error('Reference effects global frame out of range');
 const q=frame/(spec.timing.durationFrames-1),stage=Math.min(2,Math.floor(q*3)),u=q*3-stage,t=ease(u),tail=ease((u-.12)*1.2),p=Math.min(width/960,height/540),sw=width/p,sh=height/p;
 const cream='#f0e5cf',ink='#201c20',red='#ab3828',dust='#8d7663',night='#171721';
 const bg=stage===1?cream:night,fg=stage===1?ink:cream;
 const x=(sw-960)/2,y=(sh-540)/2,scale=a=>a*p,at=(a,b)=>[scale(x+a),scale(y+b)];
 const T=(s,id,a,b,size,paint=fg)=>o(s,id,...at(a,b),scale(size),paint);
 const B=(id,a,b,w,h,paint,layer)=>R(id,...at(a,b),scale(w),scale(h),paint,layer);
 const items=[R('base',0,0,width,height,bg),T('MECHANISMS / STUDIO LAB', 'mark',44,48,15,stage===1?red:'#f2ab85'),T(`0${stage+1} / 03`, 'folio',826,48,15),
  B('rule',44,64,872,1,stage===1?dust:'#776675'),B('foot-rule',44,487,872,1,stage===1?dust:'#776675'),
  T('SAME CLOCK. DISTINCT MATERIAL RULES.', 'foot',44,514,12),T(`FRAME ${String(frame).padStart(3,'0')}`, 'frame',794,514,12)];
 if(stage===0){
  items.push(T('Depth', 'name',45,162,59),T('WORLD SPACE / SPLAT OCCLUSION','sub',47,205,14,'#f2ab85'),T('Close samples cover far samples.','body',47,321,14),T('The camera changes their order.','explain',47,350,14));
  items.push({id:'world-geometry',kind:'point-cloud',...Object.fromEntries(['x','y'].map((k,i)=>[k,at(366,75)[i]])),width:scale(540),height:scale(385),eye:[1.9*(1-t),.65,4.3-.35*t],target:[0,0,0],fov:42,rotation:[-.55+1.85*t,.12+.4*t],radius:2.4,ink:'#f3a775',rasterWidth:375,rasterHeight:268,surface:{type:spec.surface,nu:122,nv:60,tube:.32,p:2,q:3,exponent:.46},layer:2});
 }else if(stage===1){
  items.push(T('Registration', 'name',44,138,53),T('RGB SOURCE → FOUR PLATES', 'sub',48,178,15,red));
  const materials=[['c','#168c9d',15],['m','#ad3868',75],['y','#cda934',0],['k','#28222b',45]];
  const delta=Math.sin(Math.PI*t)*25;
  for(let j=0;j<2;j++){
   const [a,b]=at(48+j*449,202);
   items.push({id:'print-'+j,kind:'ink-screen',x:a,y:b,width:scale(408),height:scale(224),paper:'#e9d7b2',layer:2,...(j===1?{texture:{seed:437,tooth:.52,mottle:.46,fibre:.72,inkVariation:.16}}:{}),
    plates:materials.slice(0,j===0?Math.max(1,Math.min(4,Math.floor(u*6)+1)):4).map(([id,ink,angle],i)=>({id,ink,angle,coverage:.92,opacity:.9,pitch:scale(30),offsetX:scale(j===1?[0,delta,-delta*.3,0][i]:0),offsetY:scale(j===1?[0,-delta*.38,delta*.4,0][i]:0),coverageMap:tints[i]}))});
  }
  items.push(T('PLATES ENTER IN ORDER','left-caption',48,460,14),T('INDEPENDENT REGISTRATION','right-caption',497,460,14));
 }else{
  items.push(T('Spectrum', 'name',44,132,56),T('THERMAL RADIANCE','therm-label',49,192,14,'#f2ab85'),T('DIELECTRIC FILM','film-label',49,295,14,'#f2ab85'),T('FAR-FIELD / TWO APERTURES','diffr-label',643,192,12,'#f2ab85'));
  for(const [j,mode] of ['blackbody','thin-film'].entries()){
   const [a,b]=at(48,209+j*104);
   items.push({id:mode,kind:'spectral-panel',x:a,y:b,width:scale(525),height:scale(72),mode,steps:96,range:j?[75+220*t,510+280*t]:[1300+200*t,10000+11000*t],kelvin:6504,angle:15+50*t,index:1.38,substrateIndex:1.52,layer:2});
  }
  const [a,b]=at(644,209);
  items.push({id:'aperture-exposure',kind:'diffraction-exposure',x:a,y:b,width:scale(247),height:scale(177),columns:49,rows:39,aperture:aperture(.04+tail*.58),extent:4.5,wavelengthNm:405,contrast:.48,layer:2});
  items.push(T('Bands follow wavelength, not a colour ramp.','optics-note',49,451,14),T('Aperture spacing reshapes fringes.','diff-note',643,410,12));
 }
 return validateProjectOutput({primitives:items},allowed);
}
