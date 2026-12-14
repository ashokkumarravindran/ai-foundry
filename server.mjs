import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateAI,aiPrompt,containsCredential} from './dist/core.mjs';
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
export async function askProvider(input,fetcher=fetch,key=process.env.ANTHROPIC_API_KEY){
 if(!key)throw Error('Live AI is not configured.');
 const resp=await fetcher('https://api.anthropic.com/v1/messages',{method:'POST',redirect:'error',headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model:process.env.CLAUDE_MODEL||'claude-haiku-4-5-20251001',max_tokens:1500,messages:[{role:'user',content:aiPrompt(checkInput(input))}]}),signal:AbortSignal.timeout(40000)});
 if(!resp.ok)throw Error('Provider returned HTTP '+resp.status+'. Check configured access or use sample mode.');
 const result=await resp.json();if(result.stop_reason!=='end_turn')throw Error('Provider did not complete the analysis.');
 let t=result.content.filter(x=>x.type==='text').map(x=>x.text).join('\n').trim();const fence=t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);if(fence)t=fence[1];
 return validateAI(JSON.parse(t));
}
export function makeServer({fetcher=fetch,key=process.env.ANTHROPIC_API_KEY}={}){
 const reply=(res,code,body,type='application/json; charset=utf-8')=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'none'; connect-src 'self'; form-action 'self'"});res.end(type.startsWith('application/json')?JSON.stringify(body):body);};
 return http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,'http://127.0.0.1');
   if(req.method==='GET'&&u.pathname==='/api/status')return reply(res,200,{live:!!key});
   if(req.method==='POST'&&u.pathname==='/api/analyze'){
    const port=req.socket.localPort,expected=['127.0.0.1:'+port,'localhost:'+port];if(!expected.includes(req.headers.host)||req.headers.origin!=='http://'+req.headers.host||!/^application\/json(?:\s*;|$)/.test(req.headers['content-type']||''))return reply(res,403,{error:'Only same-origin local API calls are allowed.'});
    if(!key)return reply(res,503,{error:'Live AI is not configured. Use deterministic sample mode.'});
    let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>65000){reply(res,413,{error:'Project input too large.'});return;}chunks.push(c);}
    let input;try{input=checkInput(JSON.parse(Buffer.concat(chunks)));}catch(e){return reply(res,400,{error:e.message});}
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
