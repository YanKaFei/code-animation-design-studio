import {loadGrammarLibrary} from './upstream-grammars.mjs';
import {resolveClipAppearance,validateHuashuClipSpec} from './grammar-film.mjs';
export function prepareClip(spec,{document,Path2D=globalThis.Path2D,DOMMatrix=globalThis.DOMMatrix,DOMPoint=globalThis.DOMPoint,images={}}){
 const {clip:s,timing}=validateHuashuClipSpec(spec),{width:W,height:H,fps:FPS}=s;
 const library=loadGrammarLibrary({document,Path2D,DOMMatrix,DOMPoint});
 const {CLIPS,U,FINISH,MD,CLIP}=library;
 U.setStage(W,H);
 const G=CLIPS[s.grammar];if(!G?.draw)throw Error('Unknown packaged grammar');
 const {pal,finish}=resolveClipAppearance(s,library);
 const cues=s.cues.map((q,i)=>({...structuredClone(q),i})).sort((a,b)=>a.at-b.at||a.i-b.i);
 for(const q of cues)if(q.kind==='number'){const cap=q.text??q.sub??q.data?.text;if(cap!=null){q.text=cap;q.sub=cap;}}
 const safe={top:0,bottom:0,left:0,right:0,...s.safe},box={x:safe.left,y:safe.top,w:W-safe.left-safe.right,h:H-safe.top-safe.bottom};
 const ctx={spec:s,data:s.data??{},theme:s.theme??{},pal,cues,W,H,FPS,u:Math.min(W,H)/1080,portrait:H>W,alpha:!!s.alpha,IMG:images,dur:s.duration,safe,box,
  of:(...k)=>cues.filter(q=>k.includes(q.kind)),lt:(t,a)=>CLIP.lt(t,a,FPS),p:(t,a,d)=>CLIP.p(t,a,d,FPS),
  still:q=>q&&(q.image?images[q.image]:q.frames?images[q.frames[0]]:null),
  frame:(q,t)=>!q?null:q.frames?MD.frameAt(q.frames.map(f=>images[f]),t-q.at,q.fps||30,!!q.loop):q.image?images[q.image]:null};
 G.init?.(ctx);
 return (canvas,frame)=>{
  if(!Number.isInteger(frame)||frame<0||frame>=timing.durationFrames)throw Error('Reference clip frame is outside its MotionIR event');
  const t=frame/FPS,c=canvas.getContext('2d');c.reset();c.save();G.draw(c,t,ctx);c.restore();
  if(finish&&!s.alpha)FINISH.apply(c,t,finish,W,H,FPS);
  if(safe.fill&&!s.alpha){c.fillStyle=safe.fill;c.fillRect(0,0,W,safe.top);c.fillRect(0,H-safe.bottom,W,safe.bottom);c.fillRect(0,0,safe.left,H);c.fillRect(W-safe.right,0,safe.right,H);}
 };
}
