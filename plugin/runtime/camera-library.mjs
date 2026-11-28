import {moves,retarget} from '../vendor/cameraMoves.mjs';
import {clamp,mix,smooth} from './motion-core.mjs';
const origin=[0,1,0],hold={position:[0,2.4,8],target:origin,fov:48,roll:0};
const progress=u=>smooth(clamp((u-.12)/.72));
const pose=(position,target=origin,fov=48,roll=0)=>({position,target,fov,roll});
export const SHOTS=[
 {id:'locked',name:'固定机位 · 主体穿越',purpose:'让信号自己经过尺度标尺，观察运动造成的变化。',proof:'相机保持不动，主体从左向右穿越。',move:()=>hold,actor:u=>[mix(-3,3,progress(u)),1,0]},
 {id:'dolly',name:'物理推近',purpose:'靠近一条记录，让前后景关系发生变化。',proof:'相机位置改变，FOV 固定；近景与远景产生不同视差。',move:moves.pushIn({from:8,to:4,height:1,target:origin,fov:48})},
 {id:'zoom',name:'固定位置 · 镜头变焦',purpose:'迅速挑出字段，同时保留原来的观察位置。',proof:'位置固定，FOV 缩小；透视关系不同于物理推近。',move:moves.crashZoom({from:8,height:1,target:origin,fovWide:48,fovTight:25})},
 {id:'dolly-zoom',name:'滑动变焦 · 背景压迫',purpose:'保持关键证据大小，让系统空间发生不安的变化。',proof:'信号中心平面的投影高度保持，背景相对大小改变。',move:u=>{const d=mix(8,4,u);return pose([0,1,d],origin,2*Math.atan(8*Math.tan(48*Math.PI/360)/d)*180/Math.PI)}},
 {id:'truck',name:'横移 · 遮挡揭示',purpose:'从实体柱子背后发现先前不可见的信号。',proof:'遮挡由真实前景几何产生，横移后主体被揭开。',move:moves.truck({from:[-3,2.4,8],to:[3,2.4,8],target:origin,fov:48})},
 {id:'orbit',name:'侧向弧线 · 检查关系',purpose:'改变观察角度，证明两个节点的深度关系。',proof:'绕行只走局部弧线，节点前后关系可以比较。',move:moves.orbit360({radius:8,height:2.4,startAngle:-.55,arc:1.1,target:origin,fov:48})},
 {id:'crane',name:'升降 · 从局部见整体',purpose:'从近乎平视的信号观察，转向路线的全局关系。',proof:'高度上升，节点与连接线从遮挡中显现。',move:moves.boomCrane({yStart:1.8,yEnd:10,radius:7,target:origin,revealTarget:[1.5,0,-1.5],fov:48})},
 {id:'handoff',name:'视线交接 · 信号到审查',purpose:'让注意力从行动主体转给它没有访问的审查节点。',proof:'相机位置固定，target 从 SIGNAL 转向 AUDIT。',move:retarget(()=>pose([1,3,9]),{targets:[origin,[3,1,-3]]})},
 {id:'chase',name:'侧后方跟随',purpose:'与信号同步前进，观察它经过的前景和节点。',proof:'相机跟随主体，环境产生可见的相对位移。',move:u=>{const p=[mix(-3,3,u),1,0];return pose([p[0]-1.6,2.6,7],p)},actor:u=>[mix(-3,3,progress(u)),1,0]},
 {id:'flyby',name:'掠过 · 回望',purpose:'先冲过信号，随后回望被忽略的节点。',proof:'位置持续前进，视线稍后才从 SIGNAL 交给 AUDIT。',move:u=>{const q=smooth(clamp((u-.48)/.52));return pose([mix(-4,4,u),2.2,6],[mix(0,3,q),1,mix(0,-3,q)],mix(55,44,q),-.09*Math.sin(u*Math.PI)**2)}},
 {id:'freeze',name:'内容冻结 · 弧线观察',purpose:'把一次偏航停成证据，绕到另一侧检查。',proof:'信号走到中点后冻结，相机继续改变位置。',move:moves.orbit360({radius:8,height:2.8,startAngle:-.5,arc:1,target:origin,fov:48}),actor:u=>[mix(-3,0,smooth(clamp(u/.32))),1,0]},
 {id:'match-cut',name:'尺度切换 · 锚点匹配',purpose:'从空间行动硬切到证据插入镜头。',proof:'切点保住中央信号，角度与景别立即改变。',move:u=>u<.5?pose([-3,3,9]):pose([1.6,1.5,3.2],origin,42),cutAt:.5},
];
export function sampleShot(id,u){const s=SHOTS.find(s=>s.id===id);if(!s)throw Error('Unknown shot '+id);u=clamp(u);const p=s.move(progress(u));return {...p,up:[0,1,0],actor:s.actor?s.actor(u):origin};}
