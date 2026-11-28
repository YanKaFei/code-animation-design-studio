// Screen-print coverage model for flattened sRGB input; not an ICC profile or press proof.
export function separateCmyk(rgb,width,height,{blackGeneration=.84,totalInk=2.7}={}){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>128||height>128||rgb.length!==width*height*3||!(rgb instanceof Uint8Array)||!Number.isFinite(blackGeneration)||blackGeneration<0||blackGeneration>1||!Number.isFinite(totalInk)||totalInk<1||totalInk>4)throw Error('Invalid RGB raster or CMYK settings');
 const data=Array.from({length:4},()=>[]);
 for(let i=0;i<rgb.length;i+=3){
  const [c,m,y]=[1-rgb[i]/255,1-rgb[i+1]/255,1-rgb[i+2]/255],k=Math.min(c,m,y)*blackGeneration,d=1-k;
  const inks=[c,m,y].map(v=>d>1e-10?(v-k)/d:0),budget=Math.min(1,(totalInk-k)/(inks.reduce((a,b)=>a+b,0)||1));
  for(let j=0;j<3;j++)data[j].push(Math.round(255*inks[j]*budget));
  data[3].push(Math.round(255*k));
 }
 return data.map(values=>({width,height,values}));
}
