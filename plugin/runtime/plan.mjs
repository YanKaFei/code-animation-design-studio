import {randomBytes,createHash} from 'node:crypto';
export const newSeed=()=>randomBytes(8).toString('hex');
export function rng(seed){let n=parseInt(createHash('sha256').update(String(seed)).digest('hex').slice(0,8),16)>>>0;return ()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
export const STYLES=[
 {id:'ember-paper',name:'暖纸与墨色',bg:'#131417',paper:'#eae4d8',ink:'#14171b',accent:'#ff6636',secondary:'#d3b17b'},
 {id:'electric-night',name:'深蓝与电光',bg:'#101a2a',paper:'#dce6ed',ink:'#142337',accent:'#67e2f5',secondary:'#ab9ef2'},
 {id:'acid-editorial',name:'深灰与荧光',bg:'#191e1b',paper:'#e7ead9',ink:'#1c2821',accent:'#d9f568',secondary:'#f59a73'},
];
export const CAMERAS={hero:['push','arc','crane'],mirror:['arc','truck','handoff'],network:['follow','crane','handoff'],path:['follow','flyby','locked'],layers:['arc','truck','crane'],dashboard:['truck','handoff','push'],timeline:['locked','follow','crane'],cta:['locked','push']};
const FONTS=['stagger','mask','outline','tracking','typewriter','pulse'];
export function defaultSpec(prompt){
 const topic=prompt.replace(/^(请|帮我|生成|制作|做|一个|一条|一部|关于|有关|的)+/g,'').replace(/宣传视频|宣传片|视频|短片/g,'').trim()||prompt;
 if(/拉康|Lacan/i.test(prompt))return {topic:'拉康精神分析',prompt,audience:'对精神分析与哲学感兴趣的初学者',cta:'从一句话，开始追问。',sources:[{title:'Stanford Encyclopedia of Philosophy — Jacques Lacan',url:'https://plato.stanford.edu/entries/lacan/'}],scenes:[
 {kind:'hero',headline:'你说的「我」',subhead:'从哪里来？',label:'SUBJECT / 01',narration:'你说的我，从哪里来？',items:['镜像','语言','欲望'],information:'先提出自我的来源问题'},
 {kind:'mirror',headline:'镜像中的自我',subhead:'外部形象，参与自我的形成。',label:'MIRROR / 02',narration:'镜像中的形象，参与自我的形成。',items:['身体经验','外部形象','镜像认同'],information:'外部形象与自我认同的关系'},
 {kind:'network',headline:'语言，并非背景',subhead:'沿着能指的关系，重新理解主体。',label:'SIGNIFIER / 03',narration:'沿着能指的关系，重新理解主体。',items:['言说','能指','关系','主体'],information:'从孤立词语转向能指之间的关系'},
 {kind:'path',headline:'欲望，仍在继续',subhead:'得到一个对象，未必终止追问。',label:'DESIRE / 04',narration:'得到一个对象，未必终止欲望的追问。',items:['想要','获得','仍然','追问'],information:'对象获得之后仍有新的追问'},
 {kind:'layers',headline:'三个概念入口',subhead:'想象界 / 象征界 / 实在界',label:'REGISTERS / 05',narration:'从想象界、象征界与实在界，展开阅读。',items:['想象界','象征界','实在界'],information:'提出三界作为继续学习的概念入口'},
 {kind:'cta',headline:'拉康精神分析',subhead:'镜像 · 语言 · 欲望',label:'BEGIN / 06',narration:'拉康精神分析。从一句话，开始追问。',items:['概念入门','重新阅读','开启追问'],information:'把概念兴趣转向下一步阅读'},
 ]};
 return {topic,prompt,audience:'对该主题感兴趣的人',cta:'从这里，开始探索。',scenes:[
 {kind:'hero',headline:topic,subhead:'换一种方式，理解它。',label:'DISCOVER / 01',narration:`${topic}，换一种方式理解它。`,items:['问题','方法','行动'],information:'提出主题与观看入口'},
 {kind:'dashboard',headline:'先看清问题',subhead:'把零散信息，组织成清楚的关系。',label:'CONTEXT / 02',narration:'先看清问题，把信息组织成清楚的关系。',items:['背景','关键问题','下一步'],information:'建立问题结构'},
 {kind:'network',headline:'连接关键线索',subhead:'从一个入口，走向整体理解。',label:'CONNECT / 03',narration:'连接关键线索，走向整体理解。',items:['入口','线索','关系','理解'],information:'说明概念之间的联系'},
 {kind:'timeline',headline:'让探索有路径',subhead:'观察，理解，然后行动。',label:'PROGRESS / 04',narration:'让探索有路径，观察、理解，然后行动。',items:['观察','理解','行动'],information:'把认知转为路径'},
 {kind:'layers',headline:'不同层次，一起看见',subhead:'内容 / 关系 / 体验',label:'PERSPECTIVE / 05',narration:'从不同层次，看见内容、关系与体验。',items:['内容','关系','体验'],information:'总结三个观察维度'},
 {kind:'cta',headline:topic,subhead:'从这里，开始探索。',label:'BEGIN / 06',narration:`${topic}，从这里开始探索。`,items:['了解更多','开始探索','你的下一步'],information:'邀请继续探索'},
 ]};
}
export function validateSpec(spec){if(!spec||typeof spec.topic!=='string'||!spec.topic.trim())throw Error('topic is required');if(!Array.isArray(spec.scenes)||spec.scenes.length<4||spec.scenes.length>10)throw Error('4–10 scenes required');
 for(const [i,s] of spec.scenes.entries()){if(!CAMERAS[s.kind])throw Error('Unknown scene kind '+s.kind);for(const k of ['headline','subhead','narration','information'])if(typeof s[k]!=='string'||!s[k].trim())throw Error(`Scene ${i}: ${k} required`);if(s.headline.length>28||s.subhead.length>64||s.narration.length>70)throw Error('Scene copy is too long');if(!Array.isArray(s.items)||s.items.length<2||s.items.length>6||s.items.some(x=>typeof x!=='string'||x.length>14))throw Error('Each scene needs 2–6 short items');}
 if(spec.scenes[spec.scenes.length-1].kind!=='cta')throw Error('Final scene must be cta');return spec;}
export function visualSignature(plan){return createHash('sha256').update(JSON.stringify({style:plan.style,shots:plan.scenes.map(s=>[s.kind,s.camera,s.typography,s.side,s.layout])})).digest('hex');}
export function makePlan(spec,{seed=newSeed(),duration=24,fps=60,width=1920,height=1080}={}){
 validateSpec(spec);if(!Number.isFinite(duration)||duration<spec.scenes.length*3.8||duration>120)throw Error('Allow >=3.8s per scene, max120s');if(![24,30,60].includes(fps)||![1280,1920].includes(width))throw Error('Supported fps24/30/60 and width1280/1920');height=Math.round(width*9/16);
 const random=rng(seed),pick=a=>a[Math.floor(random()*a.length)],style=pick(STYLES),bpm=120,step=duration/spec.scenes.length;
 let lastCamera='',lastFont='';const scenes=spec.scenes.map((s,i)=>{let choices=CAMERAS[s.kind].filter(x=>x!==lastCamera);if(!choices.length)choices=CAMERAS[s.kind];let camera=pick(choices);if(i===spec.scenes.length-1)camera='locked';lastCamera=camera;
 let fonts=FONTS.filter(x=>x!==lastFont&&(x!=='pulse'||i===spec.scenes.length-2));let typography=pick(fonts);lastFont=typography;
 return {...s,index:i,start:i*step,end:(i+1)*step,camera,typography,side:random()<.5?-1:1,layout:pick(['rail','frame','offset']),voiceAt:i*step+.45,voiceUntil:(i+1)*step-.45,readAt:i*step+Math.min(step*.58,2.25)};});
 const plan={version:1,seed,prompt:spec.prompt??spec.topic,topic:spec.topic,audience:spec.audience??'',cta:spec.cta??'',sources:spec.sources??[],duration,fps,width,height,bpm,style,scenes,music:{root:pick([50,52,55,57]),mode:pick(['minor','suspended']),motif:pick([[0,7,2,3],[0,3,7,2],[0,5,2,7]]),density:pick(['sparse','driving','broken']),pan:random()},captions:[]};
 plan.signature=createHash('sha256').update(JSON.stringify(plan)).digest('hex');return plan;
}
