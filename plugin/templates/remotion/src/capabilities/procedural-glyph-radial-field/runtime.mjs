import {validateSpec} from './grammar.mjs';
const clamp=n=>Math.max(0,Math.min(1,n)),smooth=p=>{p=clamp(p);return p*p*(3-2*p)};
function pushOutside(x,y,r,w,h,clearance){
 const cx=r.center[0]*w,cy=r.center[1]*h,dx=x-cx,dy=y-cy;
 const halfW=r.size[0]*w/2+clearance,halfH=r.size[1]*h/2+clearance;
 if(Math.abs(dx)>=halfW||Math.abs(dy)>=halfH)return [x,y];
 if(halfW/Math.max(1,Math.abs(dx))<halfH/Math.max(1,Math.abs(dy)))return [cx+Math.sign(dx||1)*halfW,y];
 return [x,cy+Math.sign(dy||1)*halfH];
}
function radialPosition(c,arm,rank,f,t,w,h,r,size){
 const evolution=clamp((f-t.buildEnd)/Math.max(1,(t.releaseStart??t.durationFrames-1)-t.buildEnd));
 const fraction=(rank+.6)/(c.glyphsPerArm+.2);
 const scale=1+(c.evolveScale??.14)*Math.sin(evolution*Math.PI*.75);
 const radius=(c.innerRadius+(c.outerRadius-c.innerRadius)*fraction)*h*scale;
 const angle=(c.startAngle+c.arcDegrees*arm/c.arms+c.spinDegrees*evolution+c.bend*fraction*fraction*32)*Math.PI/180;
 const drift=c.evolveDrift??[0,0];
 const x=(c.center[0]+drift[0]*evolution)*w+Math.cos(angle)*radius;
 const y=(c.center[1]+drift[1]*evolution)*h+Math.sin(angle)*radius;
 return pushOutside(x,y,r,w,h,size*.6);
}
function fieldPosition(c,index,total,f,releaseEnd,w,h){
 const field=c.finalField??{center:c.sourceCenter,width:c.sourceWidth,columns:Math.ceil(total/3),rowSpacing:.055,flow:[0,0]};
 const columns=Math.max(1,field.columns??Math.ceil(total/3));
 const col=index%columns,row=Math.floor(index/columns),rows=Math.ceil(total/columns);
 const direction=field.direction??[1,0],side=[-direction[1],direction[0]];
 const across=((col/(Math.max(1,columns-1)))-.5)*(field.width??c.sourceWidth);
 const down=(row-(rows-1)/2)*(field.rowSpacing??.055);
 const flow=field.flow??[0,0],age=Math.max(0,f-releaseEnd);
 return [(field.center?.[0]??c.sourceCenter[0])*w+across*direction[0]*w+down*side[0]*h+flow[0]*age*w,
         (field.center?.[1]??c.sourceCenter[1])*h+across*direction[1]*w+down*side[1]*h+flow[1]*age*h];
}
function hermite(a,b,v0,v1,p,span){
 const u=clamp(p),u2=u*u,u3=u2*u;
 return (2*u3-3*u2+1)*a+(u3-2*u2+u)*v0*span+(-2*u3+3*u2)*b+(u3-u2)*v1*span;
}
function positionFor(c,arm,rank,f,t,w,h,r,size){
 const index=arm*c.glyphsPerArm+rank,total=c.arms*c.glyphsPerArm;
 const columns=Math.max(1,Math.floor(total/3)),lane=Math.floor(index/columns),column=index%columns;
 const sx=(c.sourceCenter[0]-c.sourceWidth/2+c.sourceWidth*column/Math.max(1,columns-1))*w;
 const sy=(c.sourceCenter[1]+(lane-1)*.055)*h;
 const build=smooth((f-t.buildStart)/(t.buildEnd-t.buildStart));
 const releaseStart=t.releaseStart??t.durationFrames,releaseEnd=t.releaseEnd??t.durationFrames;
 if(f<t.buildEnd){const [tx,ty]=radialPosition(c,arm,rank,t.buildEnd,t,w,h,r,size);return [sx+(tx-sx)*build,sy+(ty-sy)*build];}
 if(f<releaseStart)return radialPosition(c,arm,rank,f,t,w,h,r,size);
 const p0=radialPosition(c,arm,rank,releaseStart,t,w,h,r,size);
 const pPrevious=radialPosition(c,arm,rank,releaseStart-1,t,w,h,r,size);
 const p1=fieldPosition(c,index,total,releaseEnd,releaseEnd,w,h);
 const pAfter=fieldPosition(c,index,total,releaseEnd+1,releaseEnd,w,h);
 if(f<releaseEnd){const span=releaseEnd-releaseStart,u=(f-releaseStart)/span;
  return [hermite(p0[0],p1[0],p0[0]-pPrevious[0],pAfter[0]-p1[0],u,span),
          hermite(p0[1],p1[1],p0[1]-pPrevious[1],pAfter[1]-p1[1],u,span)];
 }
 return fieldPosition(c,index,total,f,releaseEnd,w,h);
}
export function evaluateRadialField(spec,globalFrame,{width,height},startFrame=0){
 validateSpec(spec);
 const f=Math.max(0,Math.min(spec.timing.durationFrames-1,globalFrame-startFrame)),t=spec.timing;
 const build=smooth((f-t.buildStart)/(t.buildEnd-t.buildStart));
 const release=t.releaseStart===undefined?0:smooth((f-t.releaseStart)/(t.releaseEnd-t.releaseStart));
 const evolve=t.releaseStart===undefined?clamp((f-t.buildEnd)/(t.durationFrames-1-t.buildEnd)):clamp((f-t.buildEnd)/(t.releaseStart-t.buildEnd));
 const size=spec.appearance.glyphSize??Math.max(10,height*.035),glyphs=[];
 for(const cluster of spec.clusters){
  const tokens=Array.from(cluster.tokens),total=cluster.arms*cluster.glyphsPerArm;
  for(let arm=0;arm<cluster.arms;arm++)for(let rank=0;rank<cluster.glyphsPerArm;rank++){
   const index=arm*cluster.glyphsPerArm+rank,token=tokens[index%tokens.length],id=`${spec.id}:${cluster.id}:${arm}:${rank}`;
   const [x,y]=positionFor(cluster,arm,rank,f,t,width,height,spec.readingRegion,size);
   const [px,py]=positionFor(cluster,arm,rank,Math.max(0,f-1),t,width,height,spec.readingRegion,size);
   const source=positionFor(cluster,arm,rank,0,t,width,height,spec.readingRegion,size);
   const target=fieldPosition(cluster,index,total,t.releaseEnd??t.durationFrames,t.releaseEnd??t.durationFrames,width,height);
   const base={id,clusterId:cluster.id,armId:`${cluster.id}:${arm}`,rank,token,x,y,vx:x-px,vy:y-py,sourceX:source[0],sourceY:source[1],targetX:target[0],targetY:target[1],role:f<(t.releaseStart??t.durationFrames)?build<.5?'fieldMaterial':'radialStructure':'releasedField',materialIdentity:id,fieldId:cluster.finalField?.id??`${cluster.id}:release-field`,alpha:1};
   if(spec.materialLineage?.enabled===false&&release>0){
    const p0=radialPosition(cluster,arm,rank,t.releaseStart,t,width,height,spec.readingRegion,size);
    const independent=fieldPosition(cluster,index,total,f,t.releaseEnd,width,height);
    if(release<1)glyphs.push({...base,id:`${id}:source`,x:p0[0],y:p0[1],alpha:1-release,role:'radialStructure',materialIdentity:null});
    glyphs.push({...base,id:`${id}:independent-field`,x:independent[0],y:independent[1],alpha:release,role:'releasedField',materialIdentity:null});
   }else glyphs.push(base);
  }
 }
 return {globalFrame,localFrame:f,build,spin:evolve,release,phase:f<t.buildEnd?'RADIAL_FORMATION':f<(t.releaseStart??t.durationFrames)?'RADIAL_EVOLUTION':f<(t.releaseEnd??t.durationFrames)?'RADIAL_RELEASE':'NEW_GLYPH_FIELD',glyphs,readingRegion:{...spec.readingRegion,rect:[(spec.readingRegion.center[0]-spec.readingRegion.size[0]/2)*width,(spec.readingRegion.center[1]-spec.readingRegion.size[1]/2)*height,spec.readingRegion.size[0]*width,spec.readingRegion.size[1]*height]},glyphSize:size};
}
