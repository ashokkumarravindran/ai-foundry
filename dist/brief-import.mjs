import {containsCredential} from './core.mjs';

const headings={
 entry:['project starting point','starting point','kind of work'],
 name:['project name','project title','product name','title','project'],
 goal:['project goal','goal','goals','objective','objectives','business objective','business objectives','purpose','problem statement','overview','summary'],
 audience:['primary audience','audience','target audience','users','target users'],
 userGroups:['user groups','user segments','audience segments','secondary users'],
 personas:['persona','personas','user personas','research notes','user research'],
 success:['success','success measure','success measures','success criteria','success metrics','metrics','key results','acceptance criteria','kpis'],
 constraints:['project constraints','constraints','requirements and constraints','guardrails','non-functional requirements','non functional requirements','limitations','out of scope'],
 backlog:['feature backlog','feature list','features','requirements','functional requirements','candidate features','roadmap','backlog'],
 scope:['first slice','initial scope','in scope','mvp','mvp scope','mvp features','phase 1','launch scope','release 1'],
 stack:['technology stack','tech stack','stack','technologies','technical stack','framework','frameworks','framework or platform','programming language','programming languages'],
 techDecision:['project repository status','code repository status'],
 projectRepo:['project repository','project repo','repository','repo','codebase','github repository'],
 designSystem:['design system','design system name','component library'],
 figma:['figma','figma url','figma link','figma library'],
 storybook:['storybook','storybook url','storybook link'],
 repo:['design system repository','design system repo','component repository'],
 package:['npm package','component package','package name'],
 guidelines:['guidelines','guidelines url','design system documentation','design guidelines'],
 type:['project type','product type','platform'], devices:['devices','viewports'],
 runtime:['ai tool','ai runtime','target ai runtime'],output:['intended output','output','deliverable','deliverables','outputs']
};
const labels=new Map(Object.entries(headings).flatMap(([key,terms])=>terms.map(x=>[x,key])));
const plural=new Set(['success','constraints','backlog','scope','userGroups','personas','output']);
const linkFields=new Set(['figma','storybook','repo','guidelines','projectRepo']);
const limits={name:100,goal:700,audience:800,userGroups:900,personas:1200,success:2200,constraints:1500,backlog:3000,scope:1600,projectRepo:350,stack:240,designSystem:100};
const plain=s=>s.replace(/^\s*(?:[-*•▪◦–]\s*|\d+[.)]\s+|#{1,6}\s+)/,'').trim();
export function splitRows(s){return [...new Set(String(s??'').split(/\r?\n|\s+[•▪◦]\s+/).map(plain).filter(Boolean))];}
export function extractSetup(source){
 const t=String(source??'').trim();
 if(containsCredential(t))throw Error('This brief appears to contain a password, key, or token. Remove it before importing.');
 const groups={}; let current=null, title='';
 for(const raw of t.slice(0,100000).split(/\r?\n/)){
  let row=plain(raw).replace(/\*\*/g,'').replace(/^\s*\d+[.)]\s*/, '');
  if(!row)continue;
  const hasColon=row.indexOf(':');
  const left=(hasColon>=0?row.slice(0,hasColon):row).trim().toLowerCase();
  const next=labels.get(left);
  if(next){current=next; groups[next]??=[]; if(hasColon>=0&&row.slice(hasColon+1).trim())groups[next].push(row.slice(hasColon+1).trim());continue;}
  if(/^#{2,6}\s/.test(raw) || (/^([^:/]{2,44}):$/.test(row)&&!/^https?/i.test(row))){current=null;continue;}
  if(current)groups[current].push(row);
  else if(!title&&(/^#\s/.test(raw)||(!groups.name&&Object.keys(groups).length===0&&row.length<85&&!/[.!?]$/.test(row)&&!/^(?:business requirements document|project brief|overview|summary|brd)$/i.test(row))))title=row;
 }
 const result={};
 for(const [k,lines] of Object.entries(groups)){
  if(!lines.length)continue;
  let value=plural.has(k)?lines.join('\n'):k==='audience'?lines.join('\n'):k==='stack'?lines.join(', '):lines.join(' ');
  if(linkFields.has(k)){const u=value.match(/https?:\/\/[^\s<>()]+/i)?.[0]?.replace(/[.,;]$/,'');if(!u)continue;try{const p=new URL(u);if(p.username||p.password||!p.hostname.includes('.'))continue;}catch{continue;}value=u;}
  if(k==='package'){value=value.replace(/^[`"']|[`"']$/g,'');if(!/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:@[a-zA-Z0-9.^~_-]+)?$/.test(value))continue;}
  result[k]=value.trim().slice(0,limits[k]??350);
 }
 if(!result.name&&title&&(result.goal||result.audience||result.backlog))result.name=title.slice(0,100);
 if(!result.goal&&/^(?:build|create|design|improve|redesign)\s/i.test(t)){result.goal=t.split(/(?<=[.!?])\s+|\n/)[0].slice(0,700);}
 return result;
}
export async function readProjectArtifact(file){
 if(file.size>10*1024*1024)throw Error('Choose a document under 10 MB, or paste the relevant sections.');
 const ext=file.name.split('.').at(-1).toLowerCase();
 if(ext==='txt'||ext==='md')return (await file.text()).slice(0,100000);
 if(ext==='docx'){
  const {unzipSync}=await import('./vendor/fflate.mjs');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const selected=unzipSync(bytes,{filter:x=>x.name==='word/document.xml'&&x.originalSize<=4_000_000});
  if(!selected['word/document.xml'])throw Error('This Word document could not be read. Save it as .docx or paste the relevant sections.');
  const raw=new TextDecoder().decode(selected['word/document.xml']);
  if(/<!DOCTYPE/i.test(raw))throw Error('This Word document contains unsupported markup.');
  const doc=new DOMParser().parseFromString(raw,'application/xml');
  const out=Array.from(doc.getElementsByTagNameNS('*','p'), p=>Array.from(p.getElementsByTagNameNS('*','t'), n=>n.textContent).join('')).join('\n');
  if(!out.trim())throw Error('No readable text found in this Word document.');
  return out.slice(0,100000);
 }
 if(ext==='pdf'){
  const pdfjs=await import('./vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href;
  const task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true});
  try{
   const pdf=await task.promise;
   if(pdf.numPages>60)throw Error('Choose a PDF with up to 60 pages, or paste the relevant sections.');
   let out='';
   for(let i=1;i<=pdf.numPages&&out.length<100000;i++){
    const page=await pdf.getPage(i), content=await page.getTextContent();let lastY=null;
    for(const part of content.items){if(!('str' in part))continue;const y=part.transform?.[5];if(lastY!==null&&Math.abs(y-lastY)>3&&!out.endsWith('\n'))out+='\n';out+=part.str+(part.hasEOL?'\n':' ');lastY=y;}
    out+='\n';
   }
   if(!out.trim())throw Error('This PDF has no readable text. For a scanned PDF, paste text from an OCR copy.');
   return out.slice(0,100000);
  }finally{await task.destroy().catch(()=>{});}
 }
 throw Error('Use a PDF, Word (.docx), text or Markdown document.');
}

// Read all files first; the first document sets scalar precedence. Lists retain their order.
export function mergeSetup(parts){
 const merged={};
 for(const part of parts) for(const [key,value] of Object.entries(part)){
  if(['success','userGroups','backlog','scope','output','constraints','personas'].includes(key)){
   const rows=[...new Set([...splitRows(merged[key]),...splitRows(value)])].slice(0,20);
   merged[key]=rows.join('\n').slice(0,limits[key]??800);
  }else if(!merged[key])merged[key]=value;
 }
 return merged;
}
