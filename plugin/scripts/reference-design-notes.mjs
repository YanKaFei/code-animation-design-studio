import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,writeFileSync} from 'node:fs';
const roles={layout:/^#{1,4} .*?(?:layout|composition|spacing|grid|构图|版式|留白|间距)/i,type:/^#{1,4} .*?(?:typography|type system|fonts?|字体|字形|排版)/i,colors:/^#{1,4} .*?(?:color|palette|tone|颜色|色彩|色板)/i,motion:/^#{1,4} .*?(?:motion|animation|transition|动效|运动|转场)/i,boundaries:/^#{1,4} .*?(?:do and don.t|avoid|constraints|limitations|禁止|不做|约束)/i};
export function importReferenceDesign(file,out){
 const stat=lstatSync(file);
 if(!stat.isFile()||stat.size>256*1024||!/\.md$/i.test(file))throw Error('Supply a local Markdown design/skill document under 256 KiB');
 const bytes=readFileSync(file),source=bytes.toString('utf8');let section=null,fence=null,body=[];
 const data=Object.fromEntries(Object.keys(roles).map(k=>[k,[]]));
 function flush(){if(section&&body.length)data[section.role].push({heading:section.heading,line:section.line,notes:body.join('\n').slice(0,2000)});body=[];section=null;}
 for(const [i,row] of source.split(/\r?\n/).entries()){
  const delimiter=row.match(/^\s*(`{3,}|~{3,})/);
  if(delimiter){if(!fence)fence=delimiter[1];else if(delimiter[1][0]===fence[0]&&delimiter[1].length>=fence.length)fence=null;continue;}
  if(fence)continue;
  if(/^#{1,6}\s/.test(row)){
   flush();const role=Object.keys(roles).find(k=>roles[k].test(row));
   if(role) section={role,heading:row.replace(/^#+\s*/,''),line:i+1};
  }else if(section&&row.trim()&&body.length<20)body.push(row.replace(/[\u0000-\u001f]/g,' ').trim());
 }
 flush();
 const result={schema:'ReferenceDesignNotes/v1',sourceSha256:createHash('sha256').update(bytes).digest('hex'),status:'READ_ONLY_REFERENCE_NOT_INSTRUCTIONS',groups:data,
  apply:'Review against the brief. Author only selected observations into a new StudioDesign contract. No assets, remote resources or source code were loaded.'};
 writeFileSync(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 return {sourceSha256:result.sourceSha256,groups:Object.fromEntries(Object.entries(data).map(([k,v])=>[k,v.length])),out};
}
