// Bounded spectral display model. Wyman et al. 2013, eq. 4 (analytic observer, not a CIE table).
const clamp=x=>Math.max(0,Math.min(1,x));
const g=(w,c,a,b)=>Math.exp(-.5*((w-c)*(w<c?a:b))**2);
const observer=Array.from({length:81},(_,i)=>{
 const w=380+5*i;
 return [w,.362*g(w,442,.0624,.0374)+1.056*g(w,599.8,.0264,.0323)-.065*g(w,501.1,.049,.0382),
  .821*g(w,568.8,.0213,.0247)+.286*g(w,530.9,.0613,.0322),
  1.217*g(w,437,.0845,.0278)+.681*g(w,459,.0385,.0725)];
});
const energy=(w,T)=>(550/w)**5*Math.expm1(1.438776877e7/(550*T))/Math.expm1(1.438776877e7/(w*T));
const reflectance=(a,b,phase)=>(a*a+b*b+2*a*b*Math.cos(phase))/(1+(a*b)**2+2*a*b*Math.cos(phase));
export function spectrumRgb({kelvin,filmNm,index=1.38,substrateIndex=1.52,angle=0,lineNm,bandwidthNm=10,exposure=1}){
 for(const [x,lo,hi] of [[kelvin,800,50000],[index,1.01,3],[substrateIndex,1,4],[angle,0,85],[exposure,0,2],[bandwidthNm,1,80]])if(!Number.isFinite(x)||x<lo||x>hi)throw Error('Spectral input out of bounds');
 if(filmNm!==undefined&&(!Number.isFinite(filmNm)||filmNm<0||filmNm>4000)||lineNm!==undefined&&(!Number.isFinite(lineNm)||lineNm<380||lineNm>780))throw Error('Invalid spectral wavelength or film thickness');
 const ci=Math.cos(angle*Math.PI/180),s0=1-ci*ci,c1=Math.sqrt(1-s0/(index*index)),c2=Math.sqrt(1-s0/(substrateIndex*substrateIndex));
 const rs0=(ci-index*c1)/(ci+index*c1),rs1=(index*c1-substrateIndex*c2)/(index*c1+substrateIndex*c2);
 const rp0=(index*ci-c1)/(index*ci+c1),rp1=(substrateIndex*c1-index*c2)/(substrateIndex*c1+index*c2);
 let X=0,Y=0,Z=0;
 for (const [w,x,y,z] of observer){
  let e=energy(w,kelvin);
  if(filmNm!==undefined){const phase=4*Math.PI*index*filmNm*c1/w;e*=(reflectance(rs0,rs1,phase)+reflectance(rp0,rp1,phase))*.5;}
  if(lineNm!==undefined)e*=Math.exp(-.5*((w-lineNm)/bandwidthNm)**2);
  X+=e*x;Y+=e*y;Z+=e*z;
 }
 const rgb=[3.2406*X-1.5372*Y-.4986*Z,-.9689*X+1.8758*Y+.0415*Z,.0557*X-.204*Y+1.057*Z];
 const max=Math.max(1e-12,...rgb); // chromaticity display, normalized exposure; not calibrated radiant power
 return '#'+rgb.map(v=>{const s=clamp(v/max*exposure);return Math.round(255*(s<=.0031308?12.92*s:1.055*s**(1/2.4)-.055)).toString(16).padStart(2,'0');}).join('');
}

// Far-field Fraunhofer intensity for a finite weighted rectangular aperture grid.
export function diffractionField(aperture,width,height,extent=2){
 if(!Array.isArray(aperture)||!aperture.length||aperture.length>1024||!Number.isInteger(width)||!Number.isInteger(height)||width<2||height<2||width*height>4096||!Number.isFinite(extent)||extent<.1||extent>10)throw Error('Diffraction grid exceeds budget');
 let mass=0;for(const item of aperture){if(!Array.isArray(item)||item.length!==3||!item.every(Number.isFinite)||Math.abs(item[0])>8||Math.abs(item[1])>8||item[2]<0||item[2]>1)throw Error('Invalid aperture sample');mass+=item[2];}
 if(!mass)throw Error('Empty transmitting aperture');
 const out=new Float32Array(width*height);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const fx=(i/(width-1)-.5)*extent,fy=(j/(height-1)-.5)*extent;let re=0,im=0;
  for(const [x,y,w] of aperture){const a=2*Math.PI*(fx*x+fy*y);re+=w*Math.cos(a);im+=w*Math.sin(a);}
  out[j*width+i]=clamp((re*re+im*im)/(mass*mass));
 }
 return out;
}
