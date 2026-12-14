import {designActions} from './design-cycle.mjs';
export const inventoryPath='ux/governance/export-inventory.json';
export function fingerprint(text){
 let hash=2166136261;
 for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619);
 return (hash>>>0).toString(16).padStart(8,'0');
}
const json=v=>JSON.stringify(v,null,2)+'\n';
export function addWorkspaceUpdater(files,ledgerPath){
 const path='scripts/update-workspace.mjs';
 files[path]=[
  "import * as fs from 'node:fs';",
  "import * as paths from 'node:path';",
  "import {fileURLToPath} from 'node:url';",
  "import {createHash} from 'node:crypto';",
  "import {spawnSync} from 'node:child_process';",
  "import {tmpdir} from 'node:os';",
  'const inventoryPath='+JSON.stringify(inventoryPath)+';',
  'const ledgerPath='+JSON.stringify(ledgerPath)+';',
  'const designActions='+JSON.stringify(designActions)+';',
  fingerprint.toString(),updateWorkspace.toString(),'updateWorkspace();',''
 ].join('\n');
 files[inventoryPath]=json({schema:1,files:Object.fromEntries(Object.entries(files).filter(([k])=>k!==ledgerPath).map(([k,v])=>[k,fingerprint(v)]))});
}

function updateWorkspace(){
 const {realpathSync,lstatSync,readFileSync,writeFileSync,renameSync,mkdirSync,mkdtempSync,rmSync}=fs;
 const json=v=>JSON.stringify(v,null,2)+'\n';
 const digest=v=>createHash('sha256').update(v).digest('hex');
 const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const source=realpathSync(fileURLToPath(new URL('../',import.meta.url)));
 const emit=(v,ok)=>{console.log(json(v));if(!ok)process.exitCode=1;};
 function file(root,name){
  if(typeof name!=='string'||!name.length||name.includes('\\')||paths.isAbsolute(name)||name.split('/').some(x=>!x||x==='.'||x==='..'||!/^[A-Za-z0-9._-]+$/.test(x)))throw Error('Unsafe workspace path: '+name);
  const parts=name.split('/');let cursor=root;
  for(const [i,part] of parts.entries()){
   cursor=paths.join(cursor,part);
   try{const st=lstatSync(cursor);if(st.isSymbolicLink()||(i===parts.length-1?!st.isFile():!st.isDirectory()))throw Error('Expected a normal workspace file, not a link or special entry: '+name);}
   catch(e){if(e.code!=='ENOENT')throw e;}
  }
  return cursor;
 }
 function text(root,name,optional=false){
  const path=file(root,name);
  try{if(lstatSync(path).size>5_000_000)throw Error('Managed file too large: '+name);return readFileSync(path,'utf8');}
  catch(e){if(optional&&e.code==='ENOENT')return null;throw e;}
 }
 const get=(root,name,optional=false)=>{const value=text(root,name,optional);return value===null?null:JSON.parse(value);};
 function owned(root){
  const i=get(root,inventoryPath,true);
  if(!i)return null;
  if(i.schema!==1||!plain(i.files)||Object.keys(i.files).length>250||Object.entries(i.files).some(([p,h])=>{file(root,p);return !/^[a-f0-9]{8}$/.test(h)||p===ledgerPath||p===inventoryPath;}))throw Error('Invalid Foundry export inventory.');
  for(const name of ['workspace.manifest.json','scripts/readiness.mjs','scripts/update-workspace.mjs'])if(!Object.hasOwn(i.files,name))throw Error('Incomplete Foundry export inventory.');
  return i;
 }
 function checkLocal(root){
  const result=spawnSync(process.execPath,[file(root,'scripts/readiness.mjs'),'status'],{cwd:root,encoding:'utf8',timeout:10000});
  if(result.status!==0)throw Error('The staged update did not pass checks: '+(result.stdout||result.error?.message||result.stderr||'unknown error').slice(0,2000));
 }
 function save(root,name,content){
  const path=file(root,name);
  mkdirSync(paths.dirname(path),{recursive:true});
  const pending=path+'.foundry-'+process.pid;
  try{writeFileSync(pending,content,{flag:'wx',mode:0o600});renameSync(pending,path);}
  finally{rmSync(pending,{force:true});}
 }
 function readManifest(root){const value=get(root,'workspace.manifest.json');if(!plain(value)||value.schemaVersion<2||typeof value.project!=='string'||typeof value.target!=='string'||value.decisionLedger!==ledgerPath)throw Error('Expected a supported Foundry workspace.');return value;}
 function readLedger(root){
  const value=get(root,ledgerPath);
  if(!plain(value)||!plain(value.configuration)||!Array.isArray(value.events)||value.events.length>5000||!Array.isArray(value.configuration.candidateFeatures)||!Array.isArray(value.configuration.questions)||
  !value.events.every(e=>plain(e)&&typeof e.id==='string'&&typeof e.target==='string'&&typeof e.action==='string'))throw Error('Unsupported or malformed decision ledger.');
  return value;
 }
 function compatibility(a,b,allowAuto){
  const old=a.configuration,n=b.configuration;
  const oldKeys=old.reviewKeys||{},newKeys=n.reviewKeys||{};
  const change=name=>!allowAuto||!oldKeys[name]||oldKeys[name]!==newKeys[name];
  const changes={brief:change('brief'),build:change('build'),repository:change('repository'),designSystem:change('designSystem'),policy:old.policy!==n.policy};
  const features=new Set(n.candidateFeatures), oldQ=new Map(old.questions.map(x=>[x.id,x])),newQ=new Map(n.questions.map(x=>[x.id,x]));
  const changedCheckpoints=new Set([
   ...(changes.brief?['design','implementation','component-import','figma-reference']:[]),
   ...(changes.build?['implementation','component-import']:[]),
   ...(changes.designSystem?['component-import','figma-reference']:[]),
   ...(changes.policy?['implementation','component-import','figma-reference']:[])
  ]);
  const currentQuestionMatches=id=>newQ.has(id)&&oldQ.has(id)&&JSON.stringify(newQ.get(id))===JSON.stringify(oldQ.get(id));
  const reviewQuestions=new Set();
  const activeApprovals=new Set();
  const projectContextChanged=changes.brief||changes.policy;
  const keptDynamic=new Map();
  const events=[],reviewedDesigns=new Set();
  for(const e of a.events){
   if(designActions.includes(e.action)){
    if(e.action==='record-discovery'||e.action==='confirm-direction'||e.action==='record-feedback'&&e.feedback?.changesDirection)activeApprovals.delete(e.target);
    if(!projectContextChanged&&features.has(e.target)){
     events.push(e);
     if(e.action==='review-design')reviewedDesigns.add(e.target);
     if(e.action==='invalidate-design-review')reviewedDesigns.delete(e.target);
    }
    continue;
   }
   if(e.action==='approve-scope')activeApprovals.add(e.target);
   if(e.action==='revoke-scope')activeApprovals.delete(e.target);
   if(e.action.endsWith('-scope')){
    if(!projectContextChanged&&features.has(e.target))events.push(e);
    continue;
   }
   if(e.action==='add-question'){
    if(!newQ.has(e.target)&&plain(e.question)&&(!e.question.scope||features.has(e.question.scope))){
     keptDynamic.set(e.target,e.question);events.push(e);
    }
    continue;
   }
   if(!['resolve-question','reopen-question'].includes(e.action))throw Error('Unsupported event in existing workspace: '+e.action);
   const q=newQ.get(e.target)||keptDynamic.get(e.target);
   const stable=q&&(currentQuestionMatches(e.target)||keptDynamic.has(e.target));
   const related=q?.checkpoints?.some(x=>changedCheckpoints.has(x));
   const oldWasRepository=/^repo-/.test(e.target);
   const oldWasBuild=['stack','stack-conflict'].includes(e.target);
   // Repository access is independent of revised design references or a new front-end stack.
   const affected=oldWasRepository?(changes.repository||!allowAuto):oldWasBuild?changes.build:related;
   if(stable&&!affected&&allowAuto)events.push(e);
   else if(e.action==='resolve-question')reviewQuestions.add(e.target);
  }
  function requireCheckpoint(id,title,checkpoint,owner,why){
   // If the freshly exported package already asks the question, leave it open rather than adding a duplicate.
   const hasOpen=[...newQ.values()].some(q=>q.checkpoints.includes(checkpoint)&&
    (checkpoint==='component-import'?['components','compatibility','version','design-conflict','design-review'].includes(q.id):/^repo-/.test(q.id))&&
    !events.some(e=>e.action==='resolve-question'&&e.target===q.id));
   if(hasOpen)return;
   const previous=keptDynamic.get(id);
   if(previous){for(let i=events.length-1;i>=0;i--)if(events[i].target===id&&events[i].action!=='add-question')events.splice(i,1);reviewQuestions.add(id);return;}
   if(newQ.has(id))throw Error('Update question conflicts with a project question. Review the ledger.');
   let eventId='foundry-update-'+id,n=1;
   const used=new Set([...a.events,...events].map(e=>e.id));
   while(used.has(eventId))eventId='foundry-update-'+id+'-'+n++;
   events.push({id:eventId,action:'add-question',target:id,at:new Date().toISOString(),by:'Foundry update checker',source:'Comparison of the previous and incoming exports',note:why,
   question:{title,due:checkpoint==='component-import'?'Before importing shared components':'Before editing project code',owner,verify:why,checkpoints:[checkpoint]}});
   reviewQuestions.add(id);
  }
  if(changes.build||changes.designSystem){
   const used=new Set([...a.events,...events].map(e=>e.id));
   for(const feature of reviewedDesigns){
    let id='foundry-review-update',i=1;while(used.has(id))id='foundry-review-update-'+i++;used.add(id);
    events.push({id,action:'invalidate-design-review',target:feature,at:new Date().toISOString(),by:'Foundry update checker',source:'Comparison of the previous and incoming exports',note:'Build or design-system details changed. Recheck the current design before presentation or implementation.'});
   }
  }
  if(changes.designSystem&&n.limitations.hasSharedLibrary)requireCheckpoint('review-reuse-after-update','Does the updated design system support the approved reuse?','component-import','Design system owner and engineering','Compare the new references, version, components and tokens with the intended changes. Do not reuse a previous confirmation.');
  if(changes.repository)requireCheckpoint('review-repo-after-update','Is the updated target repository confirmed?','implementation','Engineering','Verify the target repository and access before editing code.');
  return {events,changes,retainedApprovals:[...activeApprovals].filter(f=>!projectContextChanged&&features.has(f)),
   approvalsToReview:[...activeApprovals].filter(f=>projectContextChanged||!features.has(f)),questionsToReview:[...reviewQuestions]};
 }
 let lock=null, staging=null;
 try{
  const [mode,folder,...flags]=process.argv.slice(2);
  if(!['preview','apply'].includes(mode)||!folder||flags.length%2||flags.some((v,i)=>i%2===0&&!['--confirm-project','--plan'].includes(v)))throw Error('Use preview <existing folder> [--confirm-project "<name>"], or apply <existing folder> --plan <preview ID> [--confirm-project "<name>"].');
  const params=Object.fromEntries(flags.flatMap((v,i)=>i%2===0?[[v,flags[i+1]]]:[]));
  const target=realpathSync(folder);
  if(!lstatSync(target).isDirectory()||target===source||paths.relative(target,source).split(paths.sep)[0]!=='..'||paths.relative(source,target).split(paths.sep)[0]!=='..')throw Error('Use separate, non-nested existing and newly unzipped folders.');
  const freshManifest=readManifest(source), oldManifest=readManifest(target), freshOwned=owned(source), oldOwned=owned(target);
  if(!freshOwned)throw Error('Run the updater from the new Foundry ZIP.');
  if(oldManifest.target!==freshManifest.target)throw Error('The AI tool is different. Keep the old workspace and review that tool change separately.');
  const matched=!!freshManifest.workspaceId&&freshManifest.workspaceId===oldManifest.workspaceId&&freshManifest.project===oldManifest.project;
  if(!matched&&(oldManifest.project!==freshManifest.project||params['--confirm-project']!==oldManifest.project))throw Error('This is not a verified update of the same workspace. For a legacy export or new setup of the same project, confirm its exact name on both bundles. Different projects cannot be merged.');
  const incoming=readLedger(source), current=readLedger(target);
  if(incoming.events.length)throw Error('Use the newly exported ZIP as the source, without new decisions entered into it.');
  if(oldOwned&&oldManifest.workspaceId!==current.configuration.workspaceId)throw Error('The existing workspace identity does not match its ledger.');
  if(freshManifest.workspaceId!==incoming.configuration.workspaceId)throw Error('The incoming workspace identity does not match its ledger.');
  const report=compatibility(current,incoming,matched&&!!oldOwned);
  const names=new Set([...Object.keys(freshOwned.files),...Object.keys(oldOwned?.files||{}),inventoryPath,ledgerPath]);
  const ops=[],conflicts=[];
  for(const name of names){
   const previous=text(target,name,true), next=text(source,name,true);
   if(name!==ledgerPath&&name!==inventoryPath&&next!==null&&(!Object.hasOwn(freshOwned.files,name)||fingerprint(next)!==freshOwned.files[name]))throw Error('Incoming ZIP was changed or has an unexpected stale file: '+name);
   if(name!==ledgerPath&&name!==inventoryPath&&Object.hasOwn(freshOwned.files,name)&&next===null)throw Error('Incoming ZIP is missing: '+name);
   if(previous===next&&name!==ledgerPath)continue;
   if(oldOwned&&previous!==null&&name!==ledgerPath&&name!==inventoryPath&&(!Object.hasOwn(oldOwned.files,name)||fingerprint(previous)!==oldOwned.files[name])){
    conflicts.push(name);continue;
   }
   if(previous===null&&next===null)continue;
   ops.push({name,previous,next});
  }
  const plan=digest(JSON.stringify({source,target,files:ops.map(x=>[x.name,x.previous===null?null:digest(x.previous),x.next===null?null:digest(x.next)]),conflicts}));
  const summary={plan,project:freshManifest.project,identity:matched?'Same workspace ID':'Explicit project confirmation; reapproval required',
   updating:ops.filter(x=>x.next!==null).map(x=>x.name),removingOldGeneratedFiles:ops.filter(x=>x.next===null).map(x=>x.name),
   conflicts,changes:report.changes,retainedApprovals:report.retainedApprovals,approvalsToReview:report.approvalsToReview,
   questionsToReview:report.questionsToReview,legacy:!oldOwned,projectWork:'Unmanaged files stay untouched. Originals of replaced files and all prior decisions are backed up.'};
  if(mode==='preview'){emit({...summary,ok:!conflicts.length,applied:false},!conflicts.length);return;}
  if(conflicts.length)throw Error('Update stopped. Review locally edited or unowned files: '+conflicts.join(', '));
  if(params['--plan']!==plan)throw Error('The update has not been previewed or something changed. Run preview again and use its exact plan ID.');
  const history=[...(Array.isArray(current.history)?current.history:[]),{
   recordedAt:new Date().toISOString(),from:oldManifest.generatedAt,configuration:current.configuration,events:current.events,
   changes:report.changes,approvalsToReview:report.approvalsToReview,questionsToReview:report.questionsToReview
  }];
  const ledger=json({...incoming,events:report.events,history});
  if(ledger.length>4_000_000)throw Error('Decision history needs archiving before applying another update.');
  const ledgerOp=ops.find(x=>x.name===ledgerPath);if(!ledgerOp)throw Error('Missing ledger update.');
  ledgerOp.next=ledger;
  staging=mkdtempSync(paths.join(tmpdir(),'foundry-update-'));
  for(const name of Object.keys(freshOwned.files)){
   const body=text(source,name);
   if(fingerprint(body)!==freshOwned.files[name])throw Error('Incoming ZIP changed during the update: '+name);
   save(staging,name,body);
  }
  save(staging,ledgerPath,ledger);checkLocal(staging);
  const lockPath=file(target,ledgerPath+'.lock');
  writeFileSync(lockPath,String(process.pid),{flag:'wx',mode:0o600});lock=lockPath;
  for(const op of ops)if(text(target,op.name,true)!==op.previous)throw Error('Existing workspace changed while preparing the update. Preview again.');
  const backupParent=paths.join(target,'.foundry-backups');
  try{const stat=lstatSync(backupParent);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('The backup folder must be a real directory.');}
  catch(e){if(e.code!=='ENOENT')throw e;mkdirSync(backupParent,{mode:0o700});}
  const backup=mkdtempSync(paths.join(backupParent,'update-')), changed=[];
  for(const op of ops)if(op.previous!==null)save(backup,op.name,op.previous);
  let workspaceApplied=false;
  try{
   for(const op of ops){
    if(op.next===null)rmSync(file(target,op.name));
    else save(target,op.name,op.next);
    changed.push(op);
   }
   checkLocal(target);
   workspaceApplied=true;
  }finally{
   if(!workspaceApplied)for(const op of changed.reverse()){
    if(op.previous===null)rmSync(file(target,op.name),{force:true});
    else save(target,op.name,op.previous);
   }
  }
  emit({...summary,ok:true,applied:true,backup:paths.relative(target,backup)},true);
 }catch(e){emit({ok:false,applied:false,error:e.message},false);}
 finally{if(lock)rmSync(lock,{force:true});if(staging)rmSync(staging,{force:true,recursive:true});}
}
