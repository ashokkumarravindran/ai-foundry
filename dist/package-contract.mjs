import {createDesignCycle,designActions,designReviewChecks,designCycleFiles,cycleFile} from './design-cycle.mjs';
import {addWorkspaceUpdater,fingerprint} from './workspace-update.mjs';
import {addWorkspaceGuard} from './workspace-guard.mjs';
export const decisionFile='ux/governance/decisions.json';
const rulesFile='ux/governance/policy.md';
const registryFile='ux/foundations/component-registry.json';
const manifestFile='workspace.manifest.json';
const checkScript='scripts/readiness.mjs';
const workspaceGuide='ux/initialization.md';
const questionCheckpoints={
 stack:['implementation'],'stack-conflict':['implementation'],
 'repo-setup':['implementation'],'repo-location':['implementation'],'repo-access':['implementation'],
 components:['component-import'],compatibility:['component-import'],version:['component-import'],
 'design-conflict':['implementation','component-import','figma-reference'],
 'figma-access':['figma-reference'],'design-review':['implementation','component-import']
};
const commonFields=['scope','title','summary'];
const specs={
 persona:{label:'Personas',fields:['userGroup','goals','needs','barriers'],lists:['goals','needs','barriers'],rows:'claims',row:['claim']},
 journey:{label:'User journey maps',fields:['scenario','successMeasure'],rows:'stages',row:['name','goal','action','painPoint','opportunity','recovery']},
 blueprint:{label:'Service blueprints',fields:['scenario','successMeasure'],rows:'stages',row:['name','userAction','frontstage','backstage','dependency','failureRecovery']},
 documentation:{label:'Design documentation',fields:['audience','decision','rationale','accessibility'],rows:'behaviors',row:['state','behavior','acceptanceCheck']},
 prototype:{label:'Design prototypes',fields:['task','successMeasure','route'],rows:'states',row:['name','trigger','expectedBehavior','keyboardCheck']},
 handoff:{label:'Working code',fields:['target','changeSummary','accessibility'],rows:'checks',row:['check','result','testEvidence']}
};
const skills={
 'design-facilitator':['Activate at kickoff, when research is missing, or when a design decision is unclear.',
 'Use the project brief and research first. Ask one question at a time with a recommendation, two relevant alternatives where useful, and a custom or unsure answer. For unverified research, compare at least two approaches and label assumptions.',
 'Record discovery and ask the designer to confirm concrete requirements and scope. Follow ux/experience/design-cycle.md.',
 'Done when the feature, users, goal, hypotheses, scope and success checks are recorded, with explicit direction confirmation.'],
 'ux-architect':['Activate for personas, journeys, service design and determining what to tackle. Use the brief and research only as evidence; do not infer demographics, outcomes or eligibility.',
 'Identify the design question, the intended user group and the relevant feature. Map the core task and how people recover. Separate observed evidence, hypotheses and unknowns. Use the current output contract only.',
 'Return a draft deliverable with evidence or an explicit validation plan for each claim. Name the first useful next decision, not an expanded backlog.',
 'Done when the deliverable passes the format check, the recovery path is visible where applicable, and any research gaps are labeled. The designer assesses the recommendations.'],
 'workspace-manager':['Activate when scope, a decision, or an open question changes, or when resuming work.',
 'Read live state using the checker. Record only explicitly authorized approvals, including the approver and a traceable source. Record a source and date when resolving a question. Never turn suggestions, an AI message, or silence into authorization.',
 'Return what changed, the one decision that matters next, and any unaffected work that can continue. Use the canonical decisions ledger; do not edit the export snapshot.',
 'Done when the decision is reflected in checker status and the next checkpoint is clear.'],
 'design-system-guardian':['Activate when a task depends on shared components, mappings, tokens, or a library gap.',
 'Read only the relevant registry entries. Distinguish documented patterns, actual installed versions, access, and confirmed product gaps. Look for an approved alternative or composition before proposing a new pattern.',
 'Return a compact evidence map: candidate → where verified → exact name/version → approved, unverified, or gap. Drafts stay distinct from shared standards.',
 'Done when every proposed shared component or token has evidence, missing access is reported as unverified, and the relevant preflight passes before imports.'],
 'implementation-partner':['Activate for a request to implement approved UX work, not for a request to explore.',
 'Check implementation scope and dependent questions before edits. Confirm repository and run the component-import preflight for shared reuse. Compare the actual imports/tokens against the declared plan; show assumptions, mock boundaries and test scope.',
 'Return a small diff summary, exact verification commands and what did not run. Do not claim production readiness from a package check.',
 'Done when the affected entry point and required tests were tried, untested items are disclosed, and no unrelated work was added.'],
 'qa-reviewer':['Activate before presenting a design and when checking an implementation; never claim a check ran unless it did.',
 'Run the relevant artifact check, inspect the actual artifact against the brief, and challenge unsupported claims. For code, compare against approved scope and component plan; test keyboard, errors, focus and a narrow viewport where applicable.',
 'Return up to three prioritized findings: severity, evidence, affected user, smallest fix. Separate format failures, UX judgment and untested areas.',
 'Done when the relevant checks and their limits are recorded and unresolved issues are clearly distinguished from passing checks.'],
 'ux-content':['Activate for copy, labels, errors and recovery.',
 'Use the intended audience and outcome. Check what people need to know and do in each state. Flag copy that requires legal or policy approval.',
 'Return current text, recommended replacement, state and why it helps. Mark unverified policy claims as open.',
 'Done when labels and actions make sense in context and pending approvals are clear.'],
 'feedback-synthesis':['Activate for user or stakeholder feedback.',
 'Separate what people did or said from inference. Group recurring evidence without flattening dissent. Keep evidence links and uncertainties.',
 'Return observation, source, implication, and next decision or test.',
 'Done when recommendations can be traced to evidence and no proposal is recorded as a decision.'],
 handoff:['Activate when a designer asks to hand work to engineering or another designer.',
 'Capture desired behavior, spec and component links, acceptance checks, and relevant blocking questions. Avoid restating the entire project brief.',
 'Return a short evidence-based handoff with owner and next action.',
 'Done when a new collaborator can identify what was approved, how to check it, and what is unresolved.']
};
export function skillContract(key,desc,guide){
 const body=skills[key]||[guide,'Read only what the task calls for.','Return an evidenced result and next action.','Record checks and limitations.'];
 return [
  '---','name: '+key,'description: '+JSON.stringify(desc),'---','','# '+key,
  '','## Use when',body[0],'','## How to work',body[1],'','## Return',body[2],'','## Done when',body[3],
  '','Follow '+rulesFile+' and '+workspaceGuide+'. For artifact formats, read only the relevant entry in ux/context/output-contracts.json.',''
 ].join('\n');
}

const json=value=>JSON.stringify(value,null,2)+'\n';
function makeTemplate(type,spec){
 const meaning={scope:'Exact feature name from the ledger',title:'Working title',summary:'Plain-language summary for reviewer',evidence:'Stable reference to the section, page, test or research note',nextCheck:'How to verify the claim',claim:'One concrete claim about a user need'};
 const fields=[...commonFields,...spec.fields];
 return Object.fromEntries([
  ['type',type],...fields.map(k=>[k,spec.lists?.includes(k)?[meaning[k]||'Replace with a concrete '+k+' item']:meaning[k]||'Replace with '+k]),
  [spec.rows,[Object.fromEntries([...spec.row.map(k=>[k,meaning[k]||'Replace with '+k]),['basis','hypothesis'],['nextCheck',meaning.nextCheck]])]]
 ]);
}
export function packageContract({files,questions,policy,proposed,catalog,level,manual,hasFigma,hasSharedLibrary,workspaceId,reviewInputs,outcomes,nativeReviewer}){
 designCycleFiles(files,outcomes,nativeReviewer);
 const candidateFeatures=[...new Set([...proposed,...catalog])];
 const config={
  schema:3, workspaceId, reviewKeys:Object.fromEntries(Object.entries(reviewInputs).map(([k,v])=>[k,fingerprint(JSON.stringify(v))])), policy, start:proposed, candidateFeatures, limitations:{designOnly:['mockup','draft','planning'].includes(level),hasFigma,hasSharedLibrary},
  questions:questions.map(q=>({id:q.id,title:q.question,checkpoints:questionCheckpoints[q.id]||(q.step===2?['implementation','component-import']:['implementation']),due:q.due,owner:q.owner,verify:q.verify,context:q.context}))
 };
 const contracts={};
 for(const [type,spec] of Object.entries(specs)){
  const file='ux/templates/'+type+'.json';
  contracts[type]={outcome:spec.label,template:file};
  files[file]=json(makeTemplate(type,spec));
 }
 const ledger={configuration:config,events:[]};
 files[decisionFile]=json(ledger);
 files['ux/context/output-contracts.json']=json(contracts);
 const manifest=JSON.parse(files[manifestFile]);manifest.schemaVersion=3;manifest.workspaceId=workspaceId;manifest.decisionLedger=decisionFile;manifest.checkScript=checkScript;manifest.snapshotNotice='Read-only export snapshot; use the decision ledger and readiness status for current scope, decisions, and open questions.';
 files[manifestFile]=json(manifest);
 const protectedPaths=[manifestFile,rulesFile,registryFile,'ux/experience/scope.md','ux/context/output-contracts.json',cycleFile,'ux/experience/outcome-routing.json','ux/templates/design-cycle-events.json'];
 const hashes=Object.fromEntries(protectedPaths.map(path=>[path,fingerprint(files[path])]));
 const required=[...protectedPaths,...Object.values(contracts).map(x=>x.template),decisionFile,manifest.entryFile,'BOOTSTRAP.md',workspaceGuide,manifest.openQuestionLedger,'ux/context/designer.json',...manifest.skills.map(s=>manifest.skillDirectory+'/'+s+'/SKILL.md')];
 const seed={configFingerprint:fingerprint(JSON.stringify(config)),hashes,required,paths:{decisionFile,registryFile},specs};
 files[checkScript]=[
  "import {existsSync,readFileSync,writeFileSync,renameSync,rmSync,realpathSync,statSync} from 'node:fs';",
  "import {resolve,relative,isAbsolute} from 'node:path';",
  "import {createHash} from 'node:crypto';",
  "import {fileURLToPath} from 'node:url';",
  'const seed='+JSON.stringify(seed)+';',
  fingerprint.toString(),
  'const designActions='+JSON.stringify(designActions)+';',
  'const designReviewChecks='+JSON.stringify(designReviewChecks)+';',
  createDesignCycle.toString(),
  runWorkspaceCheck.toString(),
  'runWorkspaceCheck();',''
 ].join('\n');
 if(!manual&&files['.claude/agents/ux-reviewer.md']){
  files['.claude/agents/ux-reviewer.md']=[
   '---','name: ux-reviewer','description: Independently review one design against confirmed direction before presentation, when delegated by the primary design partner.','tools: Read, Grep, Glob','---',
   '', 'Read-only. Start with the confirmed direction, actual design representation and evidence. Review user goal, interaction and recovery, accessibility, design-system evidence, and scope. Report each check as pass, finding, or untested.',
   'Identify up to three priority findings with severity, evidence, impact and a concrete fix. Mark ready only when no blockers or important findings remain. Distinguish what the design shows from what you could only infer.',
   'Do not write, grant approvals, delegate, or claim to have run tests. Return findings to the primary partner, who runs any required local checks.',''
  ].join('\n');
 }
 if(!manual)addWorkspaceGuard(files);
 addWorkspaceUpdater(files,decisionFile);
}
function runWorkspaceCheck(){
 const root=fileURLToPath(new URL('../',import.meta.url));
 const args=process.argv.slice(2);
 const text=v=>typeof v==='string'&&v.trim().length>0;
 const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const placeholder=v=>/^(?:replace with|exact feature name|working title$|plain-language summary|stable reference|how to verify|one concrete claim|named designer$|exact link or dated message reference$|what was approved and any limits$|exact approved feature$|tbd$|todo$|placeholder$)/i.test(v.trim());
 const concrete=v=>text(v)&&!placeholder(v);
 const date=v=>text(v)&&/^\d{4}-\d{2}-\d{2}T/.test(v)&&Number.isFinite(Date.parse(v));
 const relativeFile=path=>{
  if(!text(path)||isAbsolute(path)||path.split(/[\\/]/).some(seg=>seg==='..')||path.includes('\\'))throw Error('Use a relative file inside this workspace.');
  const absolute=realpathSync(resolve(root,path)), inside=relative(root,absolute);
  if(inside.startsWith('..')||isAbsolute(inside))throw Error('Use a file inside this workspace.');
  return absolute;
 };
 const read=path=>readFileSync(relativeFile(path),'utf8');
 const readJson=path=>JSON.parse(read(path));
 const emit=(value,pass)=>{console.log(JSON.stringify(value,null,2));if(!pass)process.exitCode=1;};
 const errors=[], missing=seed.required.filter(p=>!existsSync(resolve(root,p)));
 for(const [path,hash] of Object.entries(seed.hashes)){
  try{if(fingerprint(read(path))!==hash)errors.push(path+' differs from the export. Restore the reviewed file or regenerate the workspace.');}catch{if(!missing.includes(path))errors.push('Could not read '+path+'.');}
 }
 if(missing.length)errors.push('Workspace files are missing.');
 if(errors.length){
  const missingLedger=missing.includes(seed.paths.decisionFile);
  const guidance=missing.length?{
   summary:missingLedger?'I can’t find this workspace’s decision history.':'Some pieces of this workspace are missing.',
   nextStep:missingLedger?'Keep the folder you’re working in. If it already has saved work, recover its decision history from a backup before continuing. If it’s a new setup, extract a fresh copy of the ZIP into a separate folder.':'Extract the full ZIP into a separate, empty folder. Open that copy and try again. If you’ve already saved work, keep your current folder and use the workspace update steps to move forward safely.',
   canContinue:'You can discuss the brief and sketch options. Wait to record decisions or rely on this workspace’s checks.'
  }:{
   summary:'Some workspace files don’t match the export.',
   nextStep:'Keep your current folder. Open an untouched copy of the export to check it, or use the workspace update steps to bring intentional changes across safely.',
   canContinue:'You can discuss the brief and sketch options while the workspace is being checked.'
  };
  emit({ok:false,missing,errors,guidance},false);return;
 }
 try{
  const ledger=readJson(seed.paths.decisionFile), registry=readJson(seed.paths.registryFile);
  if(!object(ledger)||!object(ledger.configuration)||!Array.isArray(ledger.events)||fingerprint(JSON.stringify(ledger.configuration))!==seed.configFingerprint)throw Error('The setup in decisions.json differs from the export. Use record to append events; do not rewrite the original setup.');
  const cfg=ledger.configuration, features=new Set(cfg.candidateFeatures), questionMap=new Map(cfg.questions.map(q=>[q.id,q]));
  const approved=new Set(), resolved=new Map(), IDs=new Set();
  const allowedTasks=['design','design-deliverable','present-design','implementation','component-import','figma-reference'];
  function fileHash(path){
   if(typeof path!=='string'||!path.startsWith('ux/work/'))throw Error('Place review files in ux/work/.');
   const absolute=relativeFile(path),within=relative(root,absolute);
   if(!within.split(/[\\/]/).slice(0,2).every((part,i)=>part===['ux','work'][i])||statSync(absolute).size>30000000)throw Error('Review files must be inside ux/work/ and under 30 MB.');
   return createHash('sha256').update(readFileSync(absolute)).digest('hex');
  }
  const cycle=createDesignCycle({concrete,object,designActions,designReviewChecks,fileHash,validateArtifact,readJson});
  function applyEvent(event,live=false){
   if(!object(event)||!concrete(event.id)||IDs.has(event.id)||!date(event.at)||!concrete(event.by)||!concrete(event.source)||!concrete(event.note))throw Error('Each decision needs a unique ID, timestamp, named person, traceable source, and note.');
   if(cycle.isAction(event.action)){
    if(!features.has(event.target))throw Error('Unknown feature: '+event.target+'.');
    if(cycle.record(event,live))approved.delete(event.target);
    IDs.add(event.id);return;
   }
   if(!['approve-scope','revoke-scope','resolve-question','reopen-question','add-question'].includes(event.action))throw Error('Unsupported action. Policy changes require a reviewed re-export.');
   const scopeEvent=event.action.endsWith('-scope');
   if(scopeEvent&&!features.has(event.target))throw Error('Unknown scope: '+event.target+'. Confirm the project scope and re-export if it is new.');
   if(event.action==='add-question'){
    const q=event.question;
    if(!/^[a-z0-9-]+$/.test(event.target)||questionMap.has(event.target)||!object(q)||!concrete(q.title)||!concrete(q.due)||!concrete(q.owner)||!concrete(q.verify)||
       !Array.isArray(q.checkpoints)||!q.checkpoints.length||!q.checkpoints.every(ch=>allowedTasks.includes(ch))||
       (q.scope!==undefined&&!features.has(q.scope)))throw Error('Use a new question ID and supply title, due, owner, verify and valid checkpoints. Optional scope must match a feature.');
    questionMap.set(event.target,{...q,id:event.target});
   }else if(!scopeEvent&&!questionMap.has(event.target))throw Error('Unknown question: '+event.target+'.');
   if(event.action==='approve-scope')approved.add(event.target);
   if(event.action==='revoke-scope')approved.delete(event.target);
   if(event.action==='resolve-question')resolved.set(event.target,event);
   if(event.action==='reopen-question')resolved.delete(event.target);
   IDs.add(event.id);
  }
  ledger.events.forEach(e=>applyEvent(e));
  const action=args[0]||'status';
  const open=[...questionMap.values()].filter(q=>!resolved.has(q.id));
  const packageRef=registry.resources.find(x=>x.kind==='npm package')?.value?.trim();
  const pkg=packageRef?.replace(/(?<=.)@[A-Za-z0-9.^~_-]+$/,'');
  const safePackage=pkg&&/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+$/.test(pkg);
  const localPackage=safePackage?existsSync(resolve(root,'node_modules',pkg,'package.json')):null;
  let installedVersion=null;
  if(localPackage){
   try{const meta=readJson('node_modules/'+pkg+'/package.json');if(meta.name===pkg&&text(meta.version))installedVersion=meta.version;}catch{}
  }
  if(action==='status'&&args.length<=1){
   emit({ok:true,missing,scope:{proposed:cfg.start,available:cfg.candidateFeatures,approved:[...approved]},policy:cfg.policy,
    designCycle:[...features].filter(cycle.has).map(cycle.snapshot),openQuestions:open.map(({id,title,due,owner,verify,scope,checkpoints})=>({id,title,due,owner,verify,scope,checkpoints})),resolvedQuestions:[...resolved].map(([id,e])=>({id,by:e.by,at:e.at,source:e.source,note:e.note})),lastDecision:ledger.events.at(-1)||null,updateReview:Array.isArray(ledger.history)?ledger.history.at(-1)?.approvalsToReview||[]:[],archivedUpdates:Array.isArray(ledger.history)?ledger.history.length:0,componentPackage:pkg||null,componentPackageLocallyInstalled:localPackage,installedVersion,
    ...(pkg==='@newjersey/njwds'?{groveLocallyInstalled:localPackage}:{}),externalAccess:'not checked',note:'Status is not build authorization. Check the intended action.'},true);
   return;
  }
  if(action==='design-next'&&args.length<=2){
   const scope=args[1];
   if(scope&&!features.has(scope))throw Error('Unknown feature. Choose a real feature from the workspace.');
   const current=scope?cycle.snapshot(scope):null;
   const active=[...features].filter(cycle.has).map(cycle.snapshot);
   const descriptions={
    discover:'Check what research exists and ask the next unanswered question; write a discovery record before requesting direction confirmation.',
    'confirm-direction':'Show users, goal, requirements, what is in and out, and success checks. Record explicit designer confirmation.',
    design:'Run design-deliverable preflight, then create and review the chosen design.',
    'respond-to-feedback':'Address accepted feedback, then run a fresh review.',
    'revise-and-review':'Address findings or changed files and review the current design before presenting.',
    'ready-for-designer':'Run present-design preflight before sharing. Ask for human feedback and record how it was evaluated.'
   };
   emit({ok:true,feature:scope||null,current,active,
    startingOptions:scope?[]:[...new Set([...active.map(x=>x.scope),...cfg.start,...features])].slice(0,3),
    next:current?descriptions[current.stage]:'Confirm a feature with the designer. Recommend one and offer alternatives or a written answer.',
    playbook:'ux/experience/design-cycle.md'},true);
   return;
  }
  if(action==='record'&&args.length===2){
   const path=relativeFile(seed.paths.decisionFile), input=readJson(args[1]);
   applyEvent(input,true);
   const body=JSON.stringify({...ledger,events:[...ledger.events,input]},null,2)+'\n';
   // A sibling lock prevents two checker processes from losing a decision.
   const lock=path+'.lock',tmp=path+'.next-'+process.pid;let acquired=false;
   try{
    writeFileSync(lock,String(process.pid),{flag:'wx'});acquired=true;
    if(JSON.stringify(readJson(seed.paths.decisionFile))!==JSON.stringify(ledger))throw Error('Decisions changed while recording. Reload status and retry.');
    writeFileSync(tmp,body,{flag:'wx'});renameSync(tmp,path);
   }finally{if(acquired){rmSync(tmp,{force:true});rmSync(lock,{force:true});}}
   emit({ok:true,recorded:input.id,action:input.action,target:input.target,sourceVerified:false},true);return;
  }
  if(action==='preflight'&&args.length===2){
   const request=args[1]==='--stdin'?JSON.parse(readFileSync(0,'utf8')):readJson(args[1]);if(!object(request))throw Error('Provide a task object.');
   const {task,scope,components=[],tokens=[]}=request;
   if(!allowedTasks.includes(task))throw Error('Unknown task. Choose design, design-deliverable, present-design, implementation, component-import, or figma-reference.');
   if(!features.has(scope))errors.push('Unknown scope: '+scope+'. Clarify the feature first.');
   if(!Array.isArray(components)||!components.every(concrete)||!Array.isArray(tokens)||!tokens.every(concrete))throw Error('Components and tokens must be lists of exact names.');
   const building=task==='implementation'||task==='component-import';
   const reuse=task==='component-import'||(building&&(components.length>0||tokens.length>0));
   if(building&&!approved.has(scope))errors.push('Implementation is not approved for '+scope+'.');
   const progress=features.has(scope)?cycle.snapshot(scope):null;
   if(progress&&(building||task==='design-deliverable'||task==='present-design')){
    if(!progress.directionId)errors.push('Confirm discovery and the design direction for '+scope+' first.');
    if((building||task==='present-design')&&!progress.canPresent)errors.push('Record a passing review for the current design files and address pending feedback before '+(building?'building.':'presenting.'));
   }
   if(building&&cfg.limitations.designOnly)errors.push('This export limits work to design/planning. Resolve setup gaps and re-export before implementation.');
   if(task==='figma-reference'&&!cfg.limitations.hasFigma)errors.push('No Figma library was included in setup.');
   if(reuse){
    if(!cfg.limitations.hasSharedLibrary||!registry.approved.length)errors.push('No verified shared library mappings are available in this export.');
    if(registry.version&&(!installedVersion||installedVersion!==registry.version))errors.push('Use the reviewed '+pkg+' '+registry.version+' before importing. In this workspace: '+(installedVersion||'not verified locally')+'.');
    if(!components.length&&!tokens.length)errors.push('List the components or tokens this task will use.');
    const knownComponents=new Set(registry.approved.map(x=>x.name));
    const knownTokens=new Set(registry.tokens.map(x=>typeof x==='string'?x:x.name).filter(Boolean));
    for(const name of components)if(!knownComponents.has(name))errors.push('Unverified component: '+name+'.');
    for(const name of tokens)if(!knownTokens.has(name))errors.push('Unverified token: '+name+'.');
   }
   const tasks=new Set([task,...(building?['implementation']:[]),...(reuse?['component-import']:[]),...(['design-deliverable','present-design'].includes(task)?['design']:[])]);
   const blockers=open.filter(q=>(!q.scope||q.scope===scope)&&q.checkpoints.some(ch=>tasks.has(ch))).map(({id,title,due,owner,verify})=>({id,title,due,owner,verify}));
   const ok=!errors.length&&!blockers.length;
   const reviewNeeded=(building||task==='present-design')&&progress&&!progress.canPresent;
   const guidance=ok?null:{
    summary:reviewNeeded&&progress.reviewId&&!progress.reviewCurrent?'The design changed since its last review.':'This step needs one more check before you continue.',
    nextStep:!progress?'Choose a feature from this project first.':(building||task==='design-deliverable'||task==='present-design')&&!progress.directionId?'Confirm the users, goal and design direction first.':reviewNeeded?progress.pendingFeedback.length?'Address accepted feedback and review the updated design.':'Review the current design and record what was checked.':blockers.length?'Start with this open question: '+blockers[0].title:building&&cfg.limitations.designOnly?'Continue designing; resolve setup gaps before starting implementation.':building&&!approved.has(scope)?'Ask the designer to approve implementation for this feature.':reuse?'Check which components and version are approved before using them.':'Check the project setup or reference before trying this step again.',
    canContinue:'Keep researching, exploring options, or working on other tasks that don’t depend on this check.'
   };
   emit({ok,task,scope,errors,blockingQuestions:blockers,...(guidance?{guidance}:{}),
    note:'Pass applies only to this declared task. It does not verify the actual diff, repository, designer identity, or tool permissions.'},ok);
   return;
  }
  function validateArtifact(artifact){
   const errors=[];
   const spec=object(artifact)&&Object.hasOwn(seed.specs,artifact.type)?seed.specs[artifact.type]:null;
   if(!spec)throw Error('Unknown deliverable type. See ux/context/output-contracts.json.');
   for(const field of ['scope','title','summary',...spec.fields]){
    const value=artifact[field];
    if(spec.lists?.includes(field)?!Array.isArray(value)||!value.length||!value.every(concrete):!concrete(value))errors.push('Complete '+field+'.');
   }
   if(!features.has(artifact.scope))errors.push('Use an exact feature name from the workspace ledger.');
   if(!Array.isArray(artifact[spec.rows])||!artifact[spec.rows].length)errors.push('Add at least one '+spec.rows+' entry.');
   else artifact[spec.rows].forEach((row,i)=>{
    const location=spec.rows+'['+(i+1)+']';
    if(!object(row)){errors.push(location+' must be an object.');return;}
    for(const field of spec.row)if(!concrete(row[field]))errors.push(location+': complete '+field+'.');
    if(row.basis==='observed'){
     if(!concrete(row.evidence)||!/[A-Za-z0-9].{2}/.test(row.evidence)||/^(?:research|interviews?|notes|evidence|test|unknown|none|n\/a|yes|pass)\.?$/i.test(row.evidence.trim()))errors.push(location+': observed entries need a specific evidence reference.');
    }else if(row.basis==='hypothesis'||row.basis==='unknown'){
     if(!concrete(row.nextCheck))errors.push(location+': add a concrete next check for this '+row.basis+'.');
     if(text(row.evidence))errors.push(location+': do not present evidence as proof for this '+row.basis+'.');
    }else errors.push(location+': label as observed, hypothesis, or unknown.');
   });
   return errors;
  }
  if(action==='deliverable'&&args.length===2){
   const artifact=readJson(args[1]), deficiencies=validateArtifact(artifact);
   emit({ok:!deficiencies.length,type:artifact.type,errors:deficiencies,note:'Format and evidence references checked, not evidence truth, coverage, or design quality.'},!deficiencies.length);return;
  }
  throw Error('Use status, design-next [feature], preflight <task.json>, deliverable <artifact.json>, or record <decision.json>.');
 }catch(e){emit({ok:false,errors:[e.message]},false);}
}
