import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateAI,aiPrompt,validateExtraction,extractionPrompt,validateStackCheck,stackCheckPrompt,validateDesignCheck,designCheckPrompt,containsCredential} from './dist/core.mjs';
import {checkPublicSources} from './dist/design-check.mjs';
const root=fileURLToPath(new URL('./dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'};
export function checkInput(p){
 if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Expected a project profile.');
 for(const k of ['name','goal','brief','type','devices','stack','role','experience','technical','mode','governance','output','repo','package','storybook','figma','guidelines']) if(typeof p[k]!=='string'||p[k].length>(k==='brief'?30000:k==='goal'?700:350))throw Error('Invalid or oversized project field: '+k);
 if(Object.values(p).some(v=>typeof v==='string'&&containsCredential(v)))throw Error('Remove apparent credentials before live analysis.');
 for(const [k,limit] of Object.entries({audience:260,success:350,constraints:1200,backlog:3000,scope:1600,designSystem:100,custom:600,existing:350,entry:20,runtime:100,response:60,format:60,questions:60,collaboration:100,explanation:150}))if(p[k]!=null&&(typeof p[k]!=='string'||p[k].length>limit))throw Error('Invalid or oversized project field: '+k);
 for(const k of ['assist','selectedSkills'])if(p[k]!=null&&(!Array.isArray(p[k])||p[k].length>15||p[k].some(v=>typeof v!=='string'||v.length>100||containsCredential(v))))throw Error('Invalid preference selection.');
 if(!p.name.trim()||!p.goal.trim())throw Error('Provide a project name and goal first.');
 return p;
}
async function callModel(prompt,fetcher,key,maxTokens){
 const resp=await fetcher('https://api.anthropic.com/v1/messages',{method:'POST',redirect:'error',headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model:process.env.CLAUDE_MODEL||'claude-haiku-4-5-20251001',max_tokens:maxTokens,messages:[{role:'user',content:prompt}]}),signal:AbortSignal.timeout(40000)});
 if(!resp.ok)throw Error('Provider returned HTTP '+resp.status+'. Check configured access or use sample mode.');
 const result=await resp.json();if(result.stop_reason!=='end_turn')throw Error('Provider did not complete the analysis.');
 let t=result.content.filter(x=>x.type==='text').map(x=>x.text).join('\n').trim();const fence=t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);if(fence)t=fence[1];
 return JSON.parse(t);
}
export async function askProvider(input,fetcher=fetch,key=process.env.ANTHROPIC_API_KEY){
 if(!key)throw Error('Live AI is not configured.');
 return validateAI(await callModel(aiPrompt(checkInput(input)),fetcher,key,1500));
}
export function checkDocuments(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Expected a document payload.');
 const documents=input.documents;
 if(!Array.isArray(documents)||!documents.length||documents.length>6)throw Error('Add 1 to 6 project documents.');
 let total=0;
 const out=documents.map(d=>{
  if(!d||typeof d.name!=='string'||!d.name.trim()||d.name.length>150)throw Error('Each document needs a short name.');
  if(typeof d.text!=='string'||!d.text.trim()||d.text.length>100000)throw Error('Each document must be under 100,000 characters of text.');
  if(containsCredential(d.name)||containsCredential(d.text))throw Error('Remove apparent credentials before live analysis.');
  total+=d.text.length;
  return {name:d.name,text:d.text};
 });
 if(total>250000)throw Error('Combined document text is too large.');
 return out;
}
export async function askExtraction(input,fetcher=fetch,key=process.env.ANTHROPIC_API_KEY){
 if(!key)throw Error('Live AI is not configured.');
 return validateExtraction(await callModel(extractionPrompt(checkDocuments(input)),fetcher,key,1500));
}
export function checkStackInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Expected a stack-check payload.');
 const {goal,type,stack}=input;
 if(typeof goal!=='string'||!goal.trim()||goal.length>700)throw Error('Provide a project goal first.');
 if(typeof stack!=='string'||!stack.trim()||stack.length>240)throw Error('Pick at least one front-end technology first.');
 if(type!=null&&(typeof type!=='string'||type.length>120))throw Error('Invalid project type.');
 if(containsCredential(goal)||containsCredential(stack)||containsCredential(type||''))throw Error('Remove apparent credentials before checking the stack.');
 return {goal,type:type||'',stack};
}
export async function askStackCheck(input,fetcher=fetch,key=process.env.ANTHROPIC_API_KEY){
 if(!key)throw Error('Live AI is not configured.');
 return validateStackCheck(await callModel(stackCheckPrompt(checkStackInput(input)),fetcher,key,700));
}
const designRefTypes=['figma','storybook','repo','package','guidelines','extra'];
export function checkDesignInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Expected a design-check payload.');
 const {goal,stack,references}=input;
 if(typeof goal!=='string'||!goal.trim()||goal.length>700)throw Error('Provide a project goal first.');
 if(stack!=null&&(typeof stack!=='string'||stack.length>240))throw Error('Invalid stack.');
 if(!Array.isArray(references)||!references.length||references.length>16)throw Error('Add 1 to 16 design-system references first.');
 const out=references.map(r=>{
  if(!r||!designRefTypes.includes(r.type))throw Error('Invalid reference type.');
  if(typeof r.value!=='string'||!r.value.trim()||r.value.length>350)throw Error('Invalid reference value.');
  if(containsCredential(r.value))throw Error('Remove apparent credentials before checking references.');
  return {type:r.type,value:r.value.trim()};
 });
 if(containsCredential(goal)||containsCredential(stack||''))throw Error('Remove apparent credentials before checking references.');
 return {goal,stack:stack||'',references:out};
}
export async function askDesignCheck(input,fetcher=fetch,key=process.env.ANTHROPIC_API_KEY){
 if(!key)throw Error('Live AI is not configured.');
 const checked=checkDesignInput(input);
 const byType=Object.fromEntries(checked.references.map(r=>[r.type,r.value]));
 const observed=byType.repo||byType.package?await checkPublicSources({repo:byType.repo||'',package:byType.package||''},fetcher):{};
 const withDetail=checked.references.map(r=>({...r,verified:observed[r.type]?.detail}));
 const verdict=validateDesignCheck(await callModel(designCheckPrompt({goal:checked.goal,stack:checked.stack,references:withDetail}),fetcher,key,700));
 const needsSetup=[...new Set(checked.references.filter(r=>r.type!=='repo'&&r.type!=='package').map(r=>r.type))];
 return {observed,verdict,needsSetup};
}
export function makeServer({fetcher=fetch,key=process.env.ANTHROPIC_API_KEY}={}){
 const reply=(res,code,body,type='application/json; charset=utf-8')=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; connect-src 'self'; form-action 'self'"});res.end(type.startsWith('application/json')?JSON.stringify(body):body);};
 return http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(req.method==='GET'&&u.pathname==='/api/status')return reply(res,200,{live:!!key});
   if(req.method==='POST'&&(u.pathname==='/api/analyze'||u.pathname==='/api/extract'||u.pathname==='/api/stack-check'||u.pathname==='/api/design-check')){
    const port=req.socket.localPort,expected=['127.0.0.1:'+port,'localhost:'+port];if(!expected.includes(req.headers.host)||req.headers.origin!=='http://'+req.headers.host||!/^application\/json(?:\s*;|$)/.test(req.headers['content-type']||''))return reply(res,403,{error:'Only same-origin local API calls are allowed.'});
    if(!key)return reply(res,503,{error:'Live AI is not configured. Use manual entry instead.'});
    const cap=u.pathname==='/api/extract'?600000:u.pathname==='/api/stack-check'||u.pathname==='/api/design-check'?20000:65000;
    let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>cap){reply(res,413,{error:'Project input too large.'});return;}chunks.push(c);}
    let input;try{input=JSON.parse(Buffer.concat(chunks));}catch(e){return reply(res,400,{error:'Could not read the submitted request.'});}
    if(u.pathname==='/api/extract'){
     try{return reply(res,200,await askExtraction(input,fetcher,key));}
     catch(e){
      if(/^(?:Add |Each |Combined |Remove )/.test(e.message))return reply(res,400,{error:e.message});
      return reply(res,502,{error:e.message.startsWith('Provider ')?e.message:'The configured provider did not return usable extraction.'});
     }
    }
    if(u.pathname==='/api/stack-check'){
     try{return reply(res,200,{verdict:await askStackCheck(input,fetcher,key)});}
     catch(e){
      if(/^(?:Provide |Pick |Invalid |Remove )/.test(e.message))return reply(res,400,{error:e.message});
      return reply(res,502,{error:e.message.startsWith('Provider ')?e.message:'The configured provider did not return a usable stack check.'});
     }
    }
    if(u.pathname==='/api/design-check'){
     try{return reply(res,200,await askDesignCheck(input,fetcher,key));}
     catch(e){
      if(/^(?:Provide |Add |Invalid |Remove )/.test(e.message))return reply(res,400,{error:e.message});
      return reply(res,502,{error:e.message.startsWith('Provider ')?e.message:'The configured provider did not return a usable reference check.'});
     }
    }
    try{input=checkInput(input);}catch(e){return reply(res,400,{error:e.message});}
    try{return reply(res,200,{analysis:await askProvider(input,fetcher,key)});}catch(e){return reply(res,502,{error:e.message.startsWith('Provider ') ? e.message:'The configured provider did not return usable analysis.'});}
   }
   if(req.method!=='GET'||u.pathname.startsWith('/api/'))return reply(res,404,{error:'Not found.'});
   const rel=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1));
   if(!/^[A-Za-z0-9._/-]+$/.test(rel)||rel.split('/').some(x=>x==='..'||x.startsWith('.')))return reply(res,404,{error:'Not found.'});
   const f=path.resolve(root,rel);if(!f.startsWith(root)||!(await stat(f)).isFile())return reply(res,404,{error:'Not found.'});
   return reply(res,200,await readFile(f),types[path.extname(f)]||'application/octet-stream');
  }catch{return reply(res,404,{error:'Not found.'});}
 });
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const portArg=process.argv.indexOf('--port');const port=Number(portArg>=0?process.argv[portArg+1]:(process.env.PORT||8765));makeServer().listen(port,'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+port));
}
