import {validateFilm} from '../../templates/remotion/src/lib/timeline.mjs';
export function migrateLegacy(plan) {
  if (!Array.isArray(plan?.scenes) || !plan.scenes.length || !Number.isInteger(plan.fps)) throw Error('Expected a legacy plan.json, not a brief');
  const kinds={hero:'Title',cta:'Title',mirror:'Diagram',network:'Diagram',path:'Timeline',timeline:'Timeline',layers:'Diagram',dashboard:'Diagram'};
  const film={version:2,title:plan.topic,seed:String(plan.seed),fps:plan.fps,width:plan.width,height:plan.height,bpm:plan.bpm??120,
    palette:{background:plan.style.paper,ink:plan.style.ink,accent:plan.style.accent,muted:'#8A8A85'},safeArea:.07,
    shots:plan.scenes.map((s,i)=>{
      const frames=Math.round(s.end*plan.fps)-Math.round(s.start*plan.fps);
      return {id:`legacy-${i+1}`,component:kinds[s.kind]??'Diagram',durationFrames:frames,holdFrames:Math.min(Math.round(plan.fps*1.2),frames),
        information:s.information??s.headline,action:`迁入原场景 ${s.kind} 的文字和信息关系`,handoff:i===plan.scenes.length-1?'保留原结尾':plan.scenes[i+1].headline,narration:s.narration??'',transition:{type:'cut',frames:0},
        props:{headline:s.headline,subhead:s.subhead,label:s.label,nodes:s.items,blocks:s.items.map(label=>({label,weight:1})),footer:s.kind==='cta'?plan.cta:''},
        legacy:{kind:s.kind,camera:s.camera,typography:s.typography,layout:s.layout}};
    })};
  validateFilm(film);
  return {film,warnings:['迁移保留原文字、段落时长、seed 和颜色；旧三维相机/材质/字体动作不映射为相同像素。','需逐镜头重新设计与审核；原作品精确重导出继续使用 scripts/video.mjs。','旧 seed 在两个不同渲染器之间不保证相同画面。']};
}
