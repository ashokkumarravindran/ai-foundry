export function addWorkspaceGuard(files){
 files['scripts/guard.mjs']=[
  "import * as fs from 'node:fs';",
  "import * as path from 'node:path';",
  "import * as crypto from 'node:crypto';",
  "import {fileURLToPath} from 'node:url';",
  "import {spawnSync} from 'node:child_process';",
  launchGuard.toString(),'launchGuard();',''
 ].join('\n');
 files['ux/governance/claude-guard.md']=[
  '# Optional Claude Code edit guard','',
  'This is an opt-in pilot for local Claude Code. It is not installed by this ZIP and must not be represented as a guarantee for other tools. Keep the trust folder outside every location the agent can write. An organization should manage its own hook configuration, keys, and required merge checks.',
  '', '## Set up by hand',
  'Finish discovery and review in a separate design-only working session before activating this code-edit pilot. A guarded session cannot write draft files or delegate reviews without a signed code path; an authorized reviewer records decisions from a trusted session.',
  '1. A trusted reviewer runs **node scripts/guard.mjs init /path/to/reviewer-controlled-folder** from the workspace. Keep the private key there, out of the project and away from the agent. If the environment cannot enforce that separation, do not rely on the guard for security.',
  '2. Start Claude Code from this workspace with **claude --settings /path/to/reviewer-controlled-folder/settings.json**. Confirm these settings loaded before relying on the guard. The workspace never activates a hook or grants permissions itself.',
  '3. An authorized reviewer records the actual scope approval and resolves blockers. Then they run **node scripts/guard.mjs approve /path/to/reviewer-controlled-folder "Exact feature name" path/to/one-file path/to/another** to authorize the displayed file targets for two hours. Include **--reuse plan.json** when the task uses shared components or tokens; that JSON lists components and tokens by their exact names. The signer and permission to make those edits must be verified outside the agent.',
  '', '## What the guard covers',
  '- In-workspace read tools can keep working; narrow a search if it hits links or a large folder. Direct Claude Code Edit and Write calls need a current signed permit with the exact target path and recorded scope. A changed ledger or policy invalidates the permit. The guard does not grant permissions: normal Claude Code checks still apply.',
  '- Shell, delegation, and unrecognized tools are denied in this deliberately narrow profile. Run builds and tests from a trusted terminal or required CI. The guard does not infer what a code diff does, discover undeclared reuse, authenticate the name typed in a decision, or govern edits outside the covered session.',
  '- To revoke immediately, the reviewer removes permit.json in the trust folder. Existing records remain. A deployable control also needs enforced tool permissions and a required check managed outside the agent’s control. Do not give the agent another write path.',
  '', '## Required team check (optional integration)',
  'A protected CI runner can run **node /path/to/trusted/guard.mjs merge-check /path/to/trust <base commit SHA>**. From a trusted checkout at the anchored workspace path, this checks the reviewer signature, preflight, and the exact committed paths changed since the supplied merge base. It does not merge or review the code itself.',
  'Configure the requirement and keep the policy, trust files, and base commit selection outside the agent’s control. Do not put the signing key in a shared ZIP or a build job. For remote enforcement use protected infrastructure that provisions its own reviewed configuration and verifies signed approvals. The supplied pilot is anchored to one checkout. This bundle does not configure any repository or run a live CI job.',
  '', 'Claude Code hooks: https://code.claude.com/docs/en/hooks',''
 ].join('\n');
}
function launchGuard(){
 const fromScript=fileURLToPath(import.meta.url);
 const [mode,trustArg,scope,...rawTargets]=process.argv.slice(2);
 const control=[
  'workspace.manifest.json','ux/governance/decisions.json','ux/governance/policy.md',
  'ux/foundations/component-registry.json','ux/experience/scope.md','scripts/readiness.mjs','ux/governance/export-inventory.json'
 ];
 const json=v=>JSON.stringify(v,null,2)+'\n';
 const hash=v=>crypto.createHash('sha256').update(v).digest('hex');
 const inside=(root,loc)=>{const rel=path.relative(root,loc);return rel===''||(!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep));};
 const trustedFile=(dir,name)=>{const target=path.join(dir,name);const st=fs.lstatSync(target);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1)throw Error('Invalid file in the trust folder: '+name);return fs.readFileSync(target,'utf8');};
 const deny=reason=>console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',permissionDecisionReason:reason}}));
 function canonicalDir(dir){
  let existing=dir, suffix=[];
  for(;;){
   try{return path.join(fs.realpathSync(existing),...suffix);}
   catch(e){
    if(e.code!=='ENOENT')throw e;
    const parent=path.dirname(existing);
    if(parent===existing)throw e;
    suffix.unshift(path.basename(existing));existing=parent;
   }
  }
 }
 function validatePath(root,requested){
  if(typeof requested!=='string'||!requested.trim())throw Error('No explicit file target.');
  const resolved=path.resolve(root,requested);
  const absolute=path.join(canonicalDir(path.dirname(resolved)),path.basename(resolved));
  const rel=path.relative(root,absolute);
  if(!rel||!inside(root,absolute))throw Error('The target is outside this workspace.');
  const parts=rel.split(path.sep), normalized=parts.join('/');
  if(parts.some(p=>!p||p.startsWith('.')||!/^[-A-Za-z0-9_. ]+$/.test(p))||
   /^(?:scripts|node_modules|ux\/governance)(?:\/|$)/i.test(normalized)||
   /^(?:workspace\.manifest\.json|bootstrap\.md|claude\.md|agents\.md)$/i.test(normalized)||
   /\/(?:workspace\.manifest\.json|bootstrap\.md|claude\.md|agents\.md)$/i.test(normalized)||control.includes(normalized.toLowerCase()))throw Error('Foundry policy, settings, runtime scripts, and hidden files are outside the guarded edit path.');
  let base=root;
  for(const [i,part] of parts.entries()){
   base=path.join(base,part);
   try{
    const st=fs.lstatSync(base);
    if(st.isSymbolicLink()||(i===parts.length-1?(!st.isFile()||st.nlink!==1):!st.isDirectory()))throw Error('The requested path is linked or is not a normal file.');
   }catch(e){if(e.code!=='ENOENT')throw e;}
  }
  return normalized;
 }
 function snapshot(root){
  return Object.fromEntries(control.map(file=>{
   const loc=path.join(root,file),real=fs.realpathSync(loc),st=fs.lstatSync(loc);
   if(real!==loc||!st.isFile()||st.nlink!==1||st.size>5_000_000)throw Error('Foundry control file cannot be verified: '+file);
   return [file,hash(fs.readFileSync(loc))];
  }));
 }
 function preflight(root,trust,request){
  const r=spawnSync(process.execPath,[path.join(trust,'checker.mjs'),'preflight','--stdin'],{cwd:root,input:json(request),encoding:'utf8',timeout:8000});
  let data;try{data=JSON.parse(r.stdout);}catch{}
  if(r.status!==0||!data?.ok){
   const stop=[...(data?.errors||[]),...(data?.blockingQuestions||[]).map(q=>q.title)];
   throw Error(stop.join(' ')||'The trusted preflight could not verify the task.');
  }
 }
 try{
  if(!trustArg)throw Error('Pass an absolute reviewer-controlled trust folder.');
  if(!path.isAbsolute(trustArg))throw Error('Use an absolute trust-folder path.');
  if(mode==='init'){
   const root=fs.realpathSync(path.dirname(path.dirname(fromScript)));
   const parent=fs.realpathSync(path.dirname(trustArg)),trust=path.join(parent,path.basename(trustArg));
   if(inside(root,trust)||inside(trust,root))throw Error('The reviewer-controlled folder must be separate from the workspace.');
   const initial=snapshot(root);
   fs.mkdirSync(trust,{mode:0o700});
   const {privateKey,publicKey}=crypto.generateKeyPairSync('ed25519',{
    privateKeyEncoding:{format:'pem',type:'pkcs8'},publicKeyEncoding:{format:'pem',type:'spki'}
   });
   const put=(name,body)=>fs.writeFileSync(path.join(trust,name),body,{flag:'wx',mode:0o600});
   const base=fs.readFileSync(path.join(root,'scripts/readiness.mjs'),'utf8');
   const hook=fs.readFileSync(fromScript,'utf8');
   if(hash(base)!==initial['scripts/readiness.mjs'])throw Error('Checker changed during guard setup.');
   const rootLine="const root=fileURLToPath(new URL('../',import.meta.url));";
   if(!base.includes(rootLine))throw Error('This version of the checker does not support a trusted copy.');
   const trustedChecker=base.replace(rootLine,'const root='+JSON.stringify(root)+';');
   put('checker.mjs',trustedChecker);put('guard.mjs',hook);put('reviewer-private.pem',privateKey);put('reviewer-public.pem',publicKey);
   put('anchor.json',json({root,checkerHash:hash(trustedChecker),workspaceCheckerHash:hash(base)}));
   put('settings.json',json({hooks:{PreToolUse:[{matcher:'*',hooks:[{type:'command',command:process.execPath,args:[path.join(trust,'guard.mjs'),'hook',trust],timeout:15,onFailure:'block'}]}]}}));
   console.log(json({ready:true,settings:path.join(trust,'settings.json'),installed:false,warning:'Protect this directory and activate the settings explicitly.'}));return;
  }
  const trust=fs.realpathSync(trustArg),anchor=JSON.parse(trustedFile(trust,'anchor.json')),root=anchor.root;
  if(!path.isAbsolute(root)||fs.realpathSync(root)!==root||inside(root,trust)||inside(trust,root)||
     hash(trustedFile(trust,'checker.mjs'))!==anchor.checkerHash)throw Error('The reviewer must verify the trust folder and its workspace anchor.');
  if(mode==='approve'){
   if(!scope||!rawTargets.length)throw Error('Pass the exact approved feature and one or more exact file paths.');
   const targets=rawTargets.slice(), reuse=targets.indexOf('--reuse');
   let declared={components:[],tokens:[]};
   if(reuse!==-1){
    if(reuse!==targets.length-2)throw Error('Put --reuse plan.json after the file paths.');
    const plan=validatePath(root,targets[reuse+1]);
    declared=JSON.parse(fs.readFileSync(path.join(root,plan),'utf8'));targets.splice(reuse);
    if(!Array.isArray(declared?.components)||!Array.isArray(declared?.tokens)||!(declared.components.length||declared.tokens.length))throw Error('The reuse plan must list component and token names.');
   }
   if(!targets.length||targets.length>30)throw Error('Approve between 1 and 30 exact paths.');
   const normalized=[...new Set(targets.map(p=>validatePath(root,p)))];
   const request={task:'implementation',scope,components:declared.components,tokens:declared.tokens};
   const before=snapshot(root);
   if(before['scripts/readiness.mjs']!==anchor.workspaceCheckerHash)throw Error('The workspace checker changed. Review the update and create a fresh trusted configuration.');
   preflight(root,trust,request);
   if(JSON.stringify(before)!==JSON.stringify(snapshot(root)))throw Error('Workspace policy or decisions changed while signing.');
   const expiresAt=new Date(Date.now()+2*60*60*1000).toISOString();
   const payload=json({root,request,targets:normalized,files:before,expiresAt});
   const signature=crypto.sign(null,Buffer.from(payload),trustedFile(trust,'reviewer-private.pem')).toString('base64');
   const pending=path.join(trust,'permit-'+crypto.randomUUID()+'.json');
   try{fs.writeFileSync(pending,json({payload,signature}),{flag:'wx',mode:0o600});fs.renameSync(pending,path.join(trust,'permit.json'));}
   finally{fs.rmSync(pending,{force:true});}
   console.log(json({signed:true,scope,targets:normalized,expiresAt}));return;
  }
  function signedApproval(){
   let permit;
   try{permit=JSON.parse(trustedFile(trust,'permit.json'));}catch{throw Error('Ask the reviewer to authorize the exact feature and file targets before editing.');}
   if(typeof permit.payload!=='string'||typeof permit.signature!=='string'||
    !crypto.verify(null,Buffer.from(permit.payload),trustedFile(trust,'reviewer-public.pem'),Buffer.from(permit.signature,'base64')))throw Error('The reviewer’s signature could not be verified.');
   const approved=JSON.parse(permit.payload),expiry=Date.parse(approved.expiresAt);
   if(approved.root!==root||!Number.isFinite(expiry)||expiry<=Date.now()||!Array.isArray(approved.targets))throw Error('No current signed approval covers this workspace.');
   if(JSON.stringify(snapshot(root))!==JSON.stringify(approved.files))throw Error('The workspace rules or decisions changed. Get new review before editing.');
   return approved;
  }
  if(mode==='merge-check'){
   if(!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(scope||''))throw Error('Supply the trusted full Git base commit SHA.');
   const approved=signedApproval();
   const base=spawnSync('git',['-C',root,'merge-base','--is-ancestor',scope,'HEAD'],{encoding:'utf8',timeout:8000});
   if(base.status!==0)throw Error('The supplied base is not an ancestor of the reviewed commit.');
   const diff=spawnSync('git',['-C',root,'diff','--no-renames','--name-only','-z',scope,'HEAD','--'],{encoding:'utf8',timeout:8000});
   if(diff.status!==0)throw Error('Could not inspect the committed change.');
   const files=diff.stdout.split('\0').filter(Boolean);
   if(!files.length||files.some(f=>!approved.targets.includes(validatePath(root,f))))throw Error('The committed diff contains a file outside the signed approval, or no changed files.');
   preflight(root,trust,approved.request);
   console.log(json({ok:true,scope:approved.request.scope,files,note:'Checks committed paths, not meaning or quality of the edits.'}));return;
  }
  if(mode!=='hook')throw Error('Use init, approve, merge-check, or the installed hook.');
  const input=JSON.parse(fs.readFileSync(0,'utf8'));
  if(input.hook_event_name!=='PreToolUse'||typeof input.tool_name!=='string')throw Error('Invalid Claude Code hook event.');
  if(typeof input.cwd!=='string'||!inside(root,fs.realpathSync(input.cwd)))throw Error('The tool is running outside the approved workspace.');
  if(['AskUserQuestion','TodoWrite','ToolSearch'].includes(input.tool_name))return;
  if(['Read','Glob','Grep'].includes(input.tool_name)){
   const cwd=fs.realpathSync(input.cwd);
   const requested=input.tool_name==='Read'?input.tool_input?.file_path:input.tool_input?.path??cwd;
   if(typeof requested!=='string'||!requested.trim())throw Error('No explicit read path.');
   const full=fs.realpathSync(path.resolve(cwd,requested));
   if(!inside(root,full)||fs.lstatSync(full).isFile()&&fs.lstatSync(full).nlink!==1)throw Error('This pilot cannot read outside the workspace or through hard links.');
   // Broad Glob/Grep tools must not traverse symlinked directories. Restrict their selectable origin and glob values.
   if(input.tool_name!=='Read'){
    const pattern=input.tool_name==='Glob'?input.tool_input?.pattern:input.tool_input?.glob;
    if(typeof pattern==='string'&&(pattern.includes('..')||pattern.includes('~')||pattern.includes('\\')||path.isAbsolute(pattern)))throw Error('Use an in-workspace search pattern.');
    const queue=[full];let count=0;
    while(queue.length){
     const dir=queue.pop(),st=fs.lstatSync(dir);
     if(!st.isDirectory())continue;
     for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      if(++count>4000)throw Error('Search a smaller review folder.');
      if(entry.isSymbolicLink())throw Error('Search a narrower folder without symlinks, or read a specific file.');
      const entryPath=path.join(dir,entry.name);
      if(entry.isDirectory())queue.push(entryPath);
      if(entry.isFile()&&fs.lstatSync(entryPath).nlink!==1)throw Error('Search a narrower folder without hard links.');
     }
    }
   }
   return;
  }
  if(!['Edit','Write'].includes(input.tool_name))throw Error('This pilot allows direct edits only. Run shell commands and tests in a trusted terminal.');
  const requested=input.tool_input?.file_path;
  if(typeof requested!=='string'||!path.isAbsolute(requested))throw Error('Claude Code did not supply an absolute file target.');
  const target=validatePath(root,requested),approved=signedApproval();
  if(!approved.targets.includes(target))throw Error('No current signed approval covers this file.');
  preflight(root,trust,approved.request);
  // No allow override: normal Claude Code permissions still control the approved edit.
 }catch(e){if(mode==='hook')deny(e.message);else{console.log(json({ok:false,error:e.message}));process.exitCode=1;}}
}
