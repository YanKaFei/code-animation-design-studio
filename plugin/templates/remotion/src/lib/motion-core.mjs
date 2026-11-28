// Absolute-time motion primitives. No dependence on playback order or frame dt.
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const mix=(a,b,u)=>a+(b-a)*u;
export const smooth=u=>{u=clamp(u);return u*u*u*(u*(u*6-15)+10);};
export const vadd=(a,b)=>a.map((n,i)=>n+b[i]);
export const vsub=(a,b)=>a.map((n,i)=>n-b[i]);
export const vmix=(a,b,u)=>a.map((n,i)=>mix(n,b[i],u));
export const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const unit=a=>{const n=Math.hypot(...a);if(n<1e-10)throw Error('Zero camera direction');return a.map(x=>x/n);};

// Approximate distance-to-parameter mapping for an analytic 3D path.
// Construct once when the path changes, rather than once per rendered sample.
export function distancePath(fn,divisions=512){
  const lengths=[0];let previous=fn(0),total=0;
  for(let i=1;i<=divisions;i++){const p=fn(i/divisions);total+=Math.hypot(...vsub(p,previous));lengths.push(total);previous=p;}
  return u=>{
    if(total<1e-9)return fn(0);
    const d=clamp(u)*total;let lo=0,hi=divisions;
    while(hi-lo>1){const m=(lo+hi)>>1;if(lengths[m]<=d)lo=m;else hi=m;}
    const k=(d-lengths[lo])/Math.max(1e-12,lengths[hi]-lengths[lo]);return fn((lo+k)/divisions);
  };
}

export function bezier(a,b,c,d,u){
  const v=1-u;return a.map((n,i)=>v*v*v*n+3*v*v*u*b[i]+3*v*u*u*c[i]+u*u*u*d[i]);
}

// A camera basis shared by the Canvas study and the Three.js adapter.
export function basis(pose){
  const forward=unit(vsub(pose.target,pose.position));
  let up=pose.up??[0,1,0];
  if(Math.abs(dot(forward,unit(up)))>.999)up=Math.abs(forward[2])<.8?[0,0,-1]:[1,0,0];
  const right=unit(cross(forward,up)),top=unit(cross(right,forward));
  const c=Math.cos(pose.roll??0),s=Math.sin(pose.roll??0);
  return {forward,right:right.map((n,i)=>n*c-top[i]*s),top:top.map((n,i)=>n*c+right[i]*s)};
}

export function project(point,pose,width=1280,height=720){
  const b=basis(pose),v=vsub(point,pose.position),depth=dot(v,b.forward);
  if(depth<=.05)return null;
  const f=height/(2*Math.tan((pose.fov??48)*Math.PI/360));
  return [width/2+dot(v,b.right)*f/depth,height/2-dot(v,b.top)*f/depth,depth];
}

// Adapter uses Three.js' matrix/quaternion conversion instead of interpolating Euler angles.
export function applyCamera(THREE,camera,pose){
  const b=basis(pose),m=new THREE.Matrix4();
  m.makeBasis(new THREE.Vector3(...b.right),new THREE.Vector3(...b.top),new THREE.Vector3(...b.forward.map(x=>-x)));
  camera.position.set(...pose.position);camera.quaternion.setFromRotationMatrix(m);
  camera.fov=pose.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
}

export const SCORE={duration:16,bpm:120,origin:0,beats:Array.from({length:32},(_,i)=>i*.5),events:[
  {id:'establish',at:0,until:4,owner:'信号',information:'先建立预期的直线路径',sound:'稀疏脉冲与低密度和声'},
  {id:'deviation',at:4,until:8,owner:'偏航信号',information:'信号进入计划外支路',sound:'加入低音、鼓与更密的分解音型'},
  {id:'reveal',at:8,until:12,owner:'路线与审查节点',information:'拉远发现审查节点没有被经过',sound:'拓宽和声，冲击前抽空'},
  {id:'evidence',at:12,until:16,owner:'审查记录',information:'启动完成与审查缺席同时成立',sound:'落位重音后留下未解决和声'},
]};
export function beatTime(beat,score=SCORE){return score.origin+beat*60/score.bpm;}
export function eventAt(t,score=SCORE){return score.events.find(e=>t>=e.at&&t<e.until)??score.events[t<0?0:score.events.length-1];}
export function pulse(t,at,halfLife=.12){return t<at?0:Math.pow(.5,(t-at)/halfLife);}
export function tokenState(t,at,end){return {visible:t>=at,spoken:t>=at&&t<end,progress:clamp((t-at)/Math.max(.001,end-at))};}
export function candidateState(t,at){return {visible:t>=at-.16&&t<at+.7,selected:t>=at,alpha:smooth((t-(at-.16))/.1)*(1-smooth((t-at-.5)/.2))};}

// Arrive at the corner on the cue, brake, then take the new branch.
export function actor(t){return t<4?[-7+6*smooth(t/4),.12,0]:[-1,.12,-4*smooth((t-4)/4)];}
const lastActor=actor(8),followEnd=[lastActor[0]+1.4,4.4,lastActor[2]+7];
const revealEnd=[0,15,13],evidenceEnd=[5,4.7,.3];
const travel=distancePath(u=>bezier(revealEnd,[-3,12,6],[6,6,3],evidenceEnd,u));
export function samplePose(t,options={}){
  t=clamp(t,0,16);const intensity=options.intensity??1;
  let position,target,roll=0,fov=options.fov??48;
  if(t<4){const u=smooth(clamp(t/1.35)),p=actor(t);position=[p[0]+mix(-2,-1,u),mix(11,4.4,u),p[2]+mix(12,7,u)];target=vmix([-2,0,0],p,u);}
  else if(t<8){
    const p=actor(t);position=[p[0]+mix(-1,1.4,smooth((t-4)/4)),4.4,p[2]+7];target=p;
    roll=-.1*intensity*Math.sin(Math.PI*smooth((t-4)/4));
  }else if(t<12){
    const u=smooth(clamp((t-8)/2.5));position=bezier(followEnd,[-5,6,-1],[-5,13,10],revealEnd,u);target=vmix(lastActor,[0,0,-1],u);
  }else{
    const u=smooth(clamp((t-12)/.5));position=travel(u);target=vmix([0,0,-1],[5,0,-3.6],u);
    const age=t-12.5;if(age>=0&&age<.35)position[1]-=.09*intensity*Math.exp(-age*14)*Math.sin(age*18);
  }
  // Vertical motion control fades out at handoff/reading anchors.
  const phase=eventAt(t),u=clamp((t-phase.at)/(phase.until-phase.at));
  position[1]+=(options.height??0)*Math.sin(u*Math.PI)**2;
  return {position,target,roll,fov,up:[0,1,0],event:phase.id};
}

export function auditPose(t,options={}){
  const h=1/240,a=samplePose(Math.max(0,t-h),options),b=samplePose(t,options),c=samplePose(Math.min(16,t+h),options);
  const speed=Math.hypot(...vsub(c.position,a.position))/(Math.min(16,t+h)-Math.max(0,t-h)||1);
  const q=project(b.target,b);return {speed,targetVisible:!!q,targetNdc:q?[(q[0]-640)/640,(360-q[1])/360]:null};
}
