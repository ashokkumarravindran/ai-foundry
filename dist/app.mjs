import {describeStack} from './stack-guide.mjs';
import {renderExport} from './export-view.mjs';
import {resultMark} from './result-status.mjs';
import {renderOpenQuestions} from './open-questions.mjs';
import {engineeringLink,engineeringMessage} from './engineering-help.mjs';
import {scanFrontEndNotes,maxEngineeringChars} from './engineering-import.mjs';
import {skillDefs,skillSelection,validateStep,analyze,workspace,zip,roleGuides,validateAI,containsCredential} from './core.mjs';
import evidence from './grove-evidence.mjs';
import {demoStorageKey,freshDemo,freshBlank,restored,revise,forStorage} from './demo-state.mjs';
import {extractSetup,readProjectArtifact,splitRows,mergeSetup} from './brief-import.mjs';

import {mapDesignLinks,normalizeDesignReference} from './guided-analysis.mjs';
import {buildContext,noProjectRepository,parseTechnology,suggestTechnology,stackValidation,repositoryChoice} from './technology.mjs';
import {designIdentity,workspaceState} from './readiness.mjs';
import {sampleProjectFiles,hasSampleBrief,sampleSetupDefaults,referenceEditorValues,referenceReviewReady,referencePasteRows} from './design-intake.mjs';
import {designPending,mockupDecision,noSharedLibrary,recordFallback,starterSystemPlan} from './setup-paths.mjs';
import {designFindings} from './design-check.mjs';

// Set to true and reload to reveal "Start your own workspace" for local review. Ships off on the deployed/shared site, which shows the Demo only.
const SHOW_OWN_WORKSPACE=false;
const $=id=>document.getElementById(id), host=$('screen'), error=$('error');
const h=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const steps=[
 ['Project','Confirm goals and users'],['Build context','Confirm tools and devices'],['Design system','See what AI can reuse'],
 ['Ways of working','Set preferences and approvals'],['Review','Review open questions'],['Workspace','Download and start']
];
const runtimeChoices=[['Claude Code','Claude Code'],['ChatGPT Codex (not validated)','Codex'],['Kiro (not validated)','Kiro'],['VS Code (not validated)','VS Code']];
const outputChoices=[
 ['Design prototypes','Design prototypes'],
 ['Design documentation','Design documentation'],['Service blueprints','Service blueprints'],
 ['Personas','Personas'],['User journey maps','User journey maps'],['Working code','Working code']
];
const outputAliases={'Functional web app':'Design prototypes','Working web prototype':'Design prototypes','UX documentation':'Design documentation','Production code':'Working code'};
const normalizedOutputs=value=>[...new Set(splitRows(value).flatMap(x=>x==='Working code + Figma (Figma not connected)'?['Working code']:[outputAliases[x]||x]).filter(x=>outputChoices.some(([v])=>v.toLowerCase()===x.toLowerCase())).map(x=>outputChoices.find(([v])=>v.toLowerCase()===x.toLowerCase())[0]))].join('\n');
const sources=[
 ['figma','Figma','Library or design file link','Share the library link, not just a finished screen.'],
 ['storybook','Storybook','Component documentation link','Use the Storybook for the version your team builds with.'],
 ['repo','Code repository','Design-system repository link','This is the component library repository, not the project’s app repo.'],
 ['package','Component package','Package name','An installable package such as @team/ui. Add its version if known.'],
 ['guidelines','Guidelines','Standards or guidelines link','Link the official design or accessibility guidance your team follows.'],
];
const assistOptions=['Proactive guidance','Constructive critique','Mentorship','Product thinking','Technical assistance','Continuous UX review'];
let state=null,p=null,step=0,max=0,revision=0,ai=null,api=false,out=null,view='landing',returnToReview=false;
let designDraft=null, drag=null, noLibraryDraft=null, technologyIndex=-1, stackDraft=null, customForm=false;
let analysis=null, stagedFiles=[], overwrite=false;
let autoAnalyzing=false, autoAnalysisToken=0, autoAnalysisFailed='';
let activeDesignPath=null;
let importStatus='',importBusy=false,requestId=0,notice='';
const setupViewKey=demoStorageKey+':screen';
let wasInWizard=false;
try{wasInWizard=sessionStorage.getItem(setupViewKey)==='wizard';const previous=sessionStorage.getItem(demoStorageKey);if(previous){state=restored(previous);state.kind=state.kind||'demo';}}catch{}
const pretty=s=>String(s||'').replace(/ \((?:not validated|not connected|Figma not connected)\)$/,'');
function using(s){stackDraft=null;state=s;s.workspaceId??=crypto.randomUUID();p=s.profile;step=s.step;max=s.max;state.kind=state.kind||'demo';p.entry='new';activeDesignPath=s.activeDesignPath==='none'?'none':s.activeDesignPath?'enter':null;if(!s.designEvidenceV2){s.designReviewed=undefined;s.designEvidenceV2=true;if(step>2&&s.contextDone!==false)step=2;}designDraft=s.designDraft??null;noLibraryDraft=s.noLibraryDraft??null;if(state.designRoute==='ask')state.designRoute='links';state.sources??=sources.filter(([k])=>p[k]).map(([k])=>k);state.systemMode??=(p.designSystem||state.sources.length?'known':undefined);state.imports??=[];state.documents??=[];state.fieldSources??={};state.conflicts??={};p.output=normalizedOutputs(p.output);p.approved=false;state.visited??=[0];if(step>1&&s.contextDone!==false&&(validateStep(1,p)||state.conflicts.stack))step=1;}
if(state)using(state);
function save(){
 if(!state)return;state.step=step;state.max=max;state.designDraft=designDraft;state.noLibraryDraft=noLibraryDraft;state.activeDesignPath=activeDesignPath;
 try{const raw=forStorage(state);if(raw)sessionStorage.setItem(demoStorageKey,raw);else sessionStorage.removeItem(demoStorageKey);}catch{}
}
function apply(key,value,manual=true){
 if(!revise(state,key,value))return false;
 if(manual){state.imports=state.imports.filter(k=>k!==key);delete state.fieldSources[key];delete state.conflicts[key];}
 revision++;ai=null;autoAnalysisFailed='';autoAnalysisToken++;out=null;save();return true;
}
function surface(name,focus=true){
 if(name!=='wizard'&&analysis)return;
 view=name;
 for(const id of ['landing','wizard'])$(id).hidden=id!==name;
 try{sessionStorage.setItem(setupViewKey,name);}catch{}
 if(name==='wizard')render(focus);else if(focus)$(name+'-title').focus();
 if(focus)window.scrollTo(0,0);
}
function start(kind){
 resetImport();designDraft=null;analysis=null;returnToReview=false;notice='';out=null;
 using(startingDraft(kind));revision++;ai=null;save();surface('wizard');if(kind==='demo')void preloadProjectFiles();
}
function startingDraft(kind){
 const draft=freshBlank();draft.kind=kind;draft.contextDone=false;draft.documents=[];
 if(kind==='demo'){draft.profile.entry='new';draft.profile.governance='Strict';}
 return draft;
}
async function preloadProjectFiles(){
 if(importBusy)return;
 const existing=new Set([...state.documents,...stagedFiles].map(x=>x.id));
 const missing=sampleProjectFiles.filter(([path])=>!existing.has('demo-'+path)&&!state.removedSampleFiles?.includes('demo-'+path));
 if(!missing.length)return;
 if(state.documents.length+stagedFiles.length+missing.length>6){setImportNotice('Remove a source before adding the demo files.');return;}
 const id=++requestId,current=state;
 importBusy=true;sync();setImportNotice('Loading project files…');
 try{
  const docs=await Promise.all(missing.map(async ([path,name])=>{
   const res=await fetch('./demo/'+path);if(!res.ok)throw Error('Couldn’t load the project files. Reopen the sample project or add your own files.');
   return {id:'demo-'+path,name,detail:'Ready to analyze',raw:await res.text()};
  }));
  if(id!==requestId||state!==current)return;
  stagedFiles.push(...docs);
  importBusy=false;importStatus='';if(view==='wizard'&&contextStage())render();
 }catch(e){if(id===requestId){importBusy=false;setImportNotice(e.message,true);}}
}
function resetImport(){requestId++;importBusy=false;stagedFiles=[];overwrite=false;importStatus='';noLibraryDraft=null;customForm=false;}
$('home-link').onclick=()=>surface('landing');
const demoIntroDialog=$('demo-intro');
$('open-demo').onclick=()=>{start('demo');demoIntroDialog.showModal();};
$('demo-intro-go').onclick=()=>demoIntroDialog.close();
if(SHOW_OWN_WORKSPACE){
 $('open-own').onclick=()=>start('blank');
}else{
 $('open-own').remove();
 const note=document.querySelector('.hero-copy .subtle');
 if(note)note.textContent='The sample uses a fictional project and simulated analysis.';
}

const selected=r=>skillSelection(r.skills,state.overrides);
const designKey=()=>JSON.stringify([p.designDecision,...designValues()]);
const contextStage=()=>state.contextDone===false;
const designValues=()=>[...sources.map(([key])=>p[key]).filter(Boolean),...splitRows(p.designExtras)];
const review=()=>{
 const r=analyze(p,evidence,ai);
 r.designCheck=designFindings(p,r,state.designObserved||{});r.inputConflicts=Object.keys(state.conflicts);r.readiness=workspaceState(p,r);
 r.gaps=[...r.gaps,r.designCheck.question];
 return r;
};
const tag=()=>''; // Provenance appears once per section, not as repeated field badges.
function sourceLine(keys){
 const names=state.documents.filter(d=>keys.some(k=>state.imports.includes(k)&&p[k]&&(state.fieldSources[k]?state.fieldSources[k].includes(d.id):d.keys?.includes(k)))).map(d=>d.name);
 const conflicts=keys.filter(k=>state.conflicts[k]);
 const labels={name:'project name',goal:'goal',audience:'audience',stack:'build technologies',projectRepo:'project repository',type:'project type',devices:'device priority',designSystem:'design system name',repo:'design system repo',package:'component package',storybook:'Storybook',guidelines:'design guidance',figma:'Figma library',techDecision:'repository status'};
 return (names.length?`<p class="context-source">From your files: ${h(names.join(', '))}</p>`:'')+
 (conflicts.length?decisionNotice(`<p><strong>Your files disagree on ${h(conflicts.map(k=>labels[k]||k).join(', '))}.</strong> Check these values with your team.</p><button class="link" type="button" data-confirm-source="${h(conflicts.join(','))}">Confirm these values</button>`):'');
}
const requirements={name:'Required',goal:'Required',audience:'Optional',existing:'Optional',runtime:'Required',stack:'Required',projectRepo:'Required',type:'Required',devices:'Required',designSystem:'Optional'};
const requiredMark='<span class="required-star" aria-hidden="true">*</span>';
const requirement=k=>requirements[k]==='Required'?requiredMark:'';
const requiredAttr=k=>requirements[k]==='Required'&&k!=='stack'?'aria-required="true"':'';
const group=(label,key,id,control,help)=>`<div class="field"><div class="field-label"><label for="${id}">${h(label)}${requirement(key)}</label><span class="field-meta">${tag(key)}</span></div>${control}${help?`<small id="${id}-hint">${h(help)}</small>`:''}<p class="reference-error" id="validation-${key}" hidden></p></div>`;
const field=(label,key,opts={})=>{const {placeholder='',help='',max=350,url=false}=opts,id='f-'+key;return group(label,key,id,`<input id="${id}" type="${url?'url':'text'}" data-key="${key}" value="${h(p[key])}" placeholder="${h(placeholder)}" maxlength="${max}" ${requiredAttr(key)} ${url?'inputmode="url" autocapitalize="off"':''} aria-describedby="${help?id+'-hint ':''}validation-${key}">`,help);};
const text=(label,key,opts={})=>{const {placeholder='',help='',max=1200,rows=3}=opts,id='f-'+key;return group(label,key,id,`<textarea id="${id}" data-key="${key}" maxlength="${max}" rows="${rows}" placeholder="${h(placeholder)}" ${requiredAttr(key)} aria-describedby="${help?id+'-hint ':''}validation-${key}">${h(p[key])}</textarea>`,help);};
const pairs=opts=>opts.map(x=>Array.isArray(x)?x:[x,x]);
const select=(label,key,opts,help='',blank='')=>{const id='f-'+key;return group(label,key,id,`<select id="${id}" data-key="${key}" ${requiredAttr(key)} aria-describedby="${help?id+'-hint ':''}validation-${key}">${blank?`<option value="">${h(blank)}</option>`:''}${pairs(opts).map(([v,t])=>`<option value="${h(v)}"${p[key]===v?' selected':''}>${h(t)}</option>`).join('')}</select>`,help);};
const intro=(title,desc)=>`<h2 id="step-title" tabindex="-1">${h(title)}</h2><p class="desc">${h(desc)}</p>`;
const list=arr=>`<ul class="rows">${arr.map(x=>`<li>${h(x)}</li>`).join('')}</ul>`;
const sub=(name,desc,body)=>`<section class="form-section"><h3>${h(name)}</h3>${desc?`<p class="section-help">${h(desc)}</p>`:''}${body}</section>`;
const radios=(title,key,vals,extra='')=>`<fieldset class="choice-field"><legend>${h(title)}</legend>${extra?`<p class="section-help">${h(extra)}</p>`:''}<div class="choice-row">${vals.map(([v,label,desc])=>`<label class="choice"><input type="radio" name="${key}" data-key="${key}" value="${h(v)}" ${p[key]===v?'checked':''}><span><strong>${h(label)}</strong><small>${h(desc)}</small></span></label>`).join('')}</div></fieldset>`;

const entryChoices=[
 ['new','Start a new project','Set the goal and decide what to work on first.'],
 ['existing','Build on an existing project','Bring a link or reference so AI can understand what’s already there.'],
 ['poc','Create a proof of concept','Focus on the idea you want to test.']
];
const listFields={
 userGroups:{title:'User groups',one:'User group',placeholder:'e.g. First-time applicants',help:'List groups who have different needs or use the service differently.'},
 personas:{title:'Personas or research notes',one:'Persona or research note',placeholder:'e.g. A first-time applicant checking their options on mobile',help:'Add what you know about your users. Label assumptions rather than inventing personas.'},
 success:{title:'Success measures',one:'Success measure',placeholder:'e.g. A resident can find a relevant program without help',help:'What will tell you the design works?'},
 backlog:{title:'Features in priority order',one:'Feature',placeholder:'e.g. Search for a program',help:'Drag to reorder, or use the move buttons. This tells AI which ideas matter most.'},
 constraints:{title:'Constraints or requirements',one:'Constraint or requirement',placeholder:'e.g. Works on mobile and with a keyboard',help:'List the requirements or limits the workspace should respect.'}
};
Object.assign(requirements,{userGroups:'Required',success:'Required',personas:'Optional',backlog:'Optional',constraints:'Optional',stack:'Required',output:'Optional'});
const maxListRows=30;
function listRow(kind,value,i){
 const rank=kind==='backlog',f=listFields[kind], n=i+1;
 return `<li class="list-row ${rank?'feature-row':'bullet-row'}">${rank?`<span class="feature-rank" aria-hidden="true">${n}</span>`:'<span class="bullet-mark" aria-hidden="true">•</span>'}<textarea rows="1" maxlength="${Math.max(600,value.length)}" data-list-input="${kind}" aria-label="${f.one} ${n}" enterkeyhint="next" placeholder="${h(f.placeholder)}">${h(value)}</textarea><div class="row-tools">${rank?`<span class="drag-handle" draggable="true" aria-hidden="true" title="Drag to reorder">⠿</span><button type="button" class="row-remove" data-move="-1" aria-label="Move feature ${n} up">↑</button><button type="button" class="row-remove" data-move="1" aria-label="Move feature ${n} down">↓</button>`:''}<button class="row-remove" type="button" data-remove="${kind}" aria-label="Remove ${f.one.toLowerCase()} ${n}">×</button></div></li>`;
}
function editor(kind){
 const f=listFields[kind], vals=kind==='backlog'?[...new Set([...splitRows(p.backlog),...splitRows(p.scope)])]:splitRows(p[kind]);
 const listTag=kind==='backlog'?'ol':'ul';
 return `<div class="row-editor" data-editor="${kind}" role="group" aria-labelledby="list-title-${kind}" aria-describedby="list-hint-${kind} validation-${kind}"><div class="field-label"><span id="list-title-${kind}">${f.title}${requirement(kind)}</span><span class="field-meta">${tag(kind)}</span></div><p class="section-help" id="list-hint-${kind}">${f.help} ${requirements[kind]==='Required'?'Add at least one. ':''}Press Enter to add another item.</p><p class="reference-error" id="validation-${kind}" hidden></p><${listTag} class="editable-list" data-list-rows>${(vals.length?vals:['']).map((v,i)=>listRow(kind,v,i)).join('')}</${listTag}><p class="visually-hidden" data-reorder-status role="status"></p><button class="link add-row" type="button" data-add="${kind}">+ Add ${f.one.toLowerCase()}</button></div>`;
}
function intake(){
 const docs=[...state.documents,...stagedFiles];
 return intro('Project intake','Add a brief or requirements. Foundry will pull out details for you to review.')+
 `<fieldset class="choice-field intake-choices" aria-describedby="intake-type-note"><legend>What are you working on?${requiredMark}</legend><div class="choice-row">${entryChoices.map(([v,l,d])=>`<label class="choice ${v==='new'?'':'locked-choice'}"><input type="radio" name="intake-entry" value="${v}" ${v==='new'?'checked':'disabled'}><span><strong>${h(l)}</strong><small>${h(d)}</small></span></label>`).join('')}</div><p class="subtle" id="intake-type-note">Only new projects are available in this walkthrough.</p></fieldset>`+
 `<section class="intake" aria-labelledby="project-files-heading">
 <h3 id="project-files-heading">Project files${requiredMark}</h3><p class="section-help">Use the files you already have. Foundry will suggest what it can and leave gaps for you to fill.</p>
 <div class="route-panel" id="attachment-drop"><div><strong>Drag and drop project files here</strong><p class="subtle" id="file-formats">PDF, Word (.docx), Markdown, or text · up to 6 files, 10 MB each</p></div><label for="brief-file" class="secondary file-trigger">${docs.length?'Add more files':'Upload files'}</label><input type="file" id="brief-file" class="visually-hidden" multiple accept=".pdf,.docx,.txt,.md" aria-describedby="file-formats" ${importBusy?'disabled':''}></div>
 ${docs.length?`<ul class="document-list" aria-label="Project files">${docs.map(d=>`<li><span><strong>${h(d.name)}</strong><small>${h(d.detail)}</small></span><button type="button" class="link" data-remove-doc="${h(d.id)}" aria-label="Remove ${h(d.name)}">Remove</button></li>`).join('')}</ul>`:`<p class="file-empty">No files attached yet.</p>`}
 ${state.contextDoneBefore?`<label class="checkrow"><input id="replace-context" type="checkbox" ${overwrite?'checked':''}> Let new files update matching answers</label><p class="subtle">Otherwise, new files only fill gaps in your current setup.</p>`:''}
 <p id="brief-status" class="status" role="status">${h(importStatus)}</p>
 </section>`;
}
const progressDialog=$('workspace-processing');
const progressContent=$('processing-content');
const progressLabel={context:'PROJECT INTAKE',stack:'BUILD CONTEXT',design:'DESIGN SYSTEM',generation:'WORKSPACE EXPORT',live:'WORKSPACE REVIEW'};
function analysisView(a){
 const busy=a.phases.length===1;
 return `<section class="analysis-panel processing-panel" aria-labelledby="analysis-title">
 <span class="eyebrow">${progressLabel[a.kind]}</span>
 <h2 id="analysis-title" tabindex="-1" autofocus>${h(a.title)}</h2>
 <p id="analysis-description">${h(a.desc)}</p>
 <div class="analysis-meter ${busy?'indeterminate':''}" aria-hidden="true"><span></span><span></span><span></span></div>
 <ol class="analysis-tracks">${a.phases.map((label,i)=>`<li ${i===0?'aria-current="step"':''}><span class="analysis-dot" aria-hidden="true"></span>${h(label)}</li>`).join('')}</ol>
 <span class="visually-hidden" id="analysis-progress" role="status" aria-live="polite">${h(a.phases[0])}</span>
 <div class="processing-footer"><button type="button" class="secondary" id="cancel-analysis">Cancel</button></div>
 </section>`;
}
function refreshSection(id,html,focus){
 const section=$(id);if(!section){render();return;}
 const open=new Set([...section.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent));
 section.outerHTML=html;
 [...$(id).querySelectorAll('details')].forEach(d=>{if(open.has(d.querySelector('summary')?.textContent))d.open=true;});
 sync();lockDemoFields();$(focus)?.focus();
}
const demoLocked=()=>state?.kind==='demo';
function lockDemoFields(){
 if(!demoLocked())return;
 for(const el of host.querySelectorAll('input[type="text"],input[type="url"],textarea'))el.readOnly=true;
 for(const el of host.querySelectorAll('select'))el.dataset.demoLock=el.value;
}
function beginStages(kind,title,desc,phases,cancelWork){
 if(analysis||progressDialog.open)return null;
 const a={kind,title,desc,phases,index:0,trigger:document.activeElement,timer:null,cancelWork};
 analysis=a;
 progressDialog.dataset.kind=kind;
 progressContent.innerHTML=analysisView(a);
 progressDialog.showModal();
 sync();
 $('analysis-title')?.focus({preventScroll:true});
 return a;
}
function runStages(kind,title,desc,phases,finish){
 const a=beginStages(kind,title,desc,phases);
 if(!a)return;
 const tick=()=>{
  if(analysis!==a||view!=='wizard')return;
  if(++a.index<phases.length){
   [...progressContent.querySelectorAll('.analysis-tracks li')].forEach((row,i)=>{
    if(i===a.index)row.setAttribute('aria-current','step');else row.removeAttribute('aria-current');
    if(i<a.index){row.setAttribute('data-done','');row.firstElementChild.textContent='✓';}
   });
   progressContent.firstElementChild.dataset.stage=a.index;
   $('analysis-progress').textContent=phases[a.index];a.timer=setTimeout(tick,850);return;
  }
  endStages();finish();
 };
 a.timer=setTimeout(tick,850);
}
function endStages(canceled=false){
 const a=analysis;if(!a)return;
 analysis=null;
 clearTimeout(a.timer);
 if(canceled)a.cancelWork?.();
 if(progressDialog.open)progressDialog.close();
 progressContent.replaceChildren();
 sync();
 if(canceled){const target=a.trigger?.isConnected&&!a.trigger.disabled?a.trigger:$('next');target?.focus({preventScroll:true});}
}
progressDialog.addEventListener('cancel',event=>{event.preventDefault();endStages(true);});
progressDialog.addEventListener('click',event=>{if(event.target.closest('#cancel-analysis'))endStages(true);});
function finishContext(msg){
 state.contextDoneBefore=true;state.contextDone=true;step=0;returnToReview=false;notice=msg;
 save();render(true);window.scrollTo(0,0);
}
function runContext(prefix=''){
 if(importBusy||analysis||!stagedFiles.length)return;
 const context=[...stagedFiles];
 runStages('context','Reading your project files.','Foundry is turning the files into an editable setup. Your originals won’t change.',[
  'Read '+context.length+(context.length===1?' project file':' project files'),
  'Look for goals, build details, and design references',
  'Fill in what we found and flag what’s missing'
 ],()=>{
  const parts=[],docs=[],issues=[];
  for(const doc of context){
   try{const found=importCandidates(doc.raw);parts.push({doc,found});docs.push({id:doc.id,name:doc.name,detail:Object.keys(found).length?'Analyzed · '+doc.detail:'No matching details found',keys:Object.keys(found)});}
   catch(e){issues.push(e.message);}
  }
  const found=mergeSetup(parts.map(x=>x.found));delete found.entry;
  const lists=new Set(['success','constraints','backlog','scope','userGroups','personas','output']);
  let affected=0;
  for(const [key,val] of Object.entries(found)){
   const matches=parts.filter(x=>x.found[key]);
   if(!lists.has(key)&&new Set([...(state.contextDoneBefore&&p[key]?[p[key]]:[]),...matches.map(x=>x.found[key])]).size>1)state.conflicts[key]=true;
   if(!val||state.contextDoneBefore&&!overwrite&&p[key]?.trim())continue;
   if(apply(key,val,false))affected++;
   state.fieldSources[key]=(lists.has(key)?matches:matches.slice(0,1)).map(x=>x.doc.id);
   state.imports=[...new Set([...state.imports,key])];
  }
  const demoDefaults=sampleSetupDefaults({documents:docs,alreadyStarted:state.contextDoneBefore,projectRepo:p.projectRepo,runtime:p.runtime,outputs:outputChoices.map(([value])=>value),assistance:assistOptions});
  if(demoDefaults)for(const [key,value] of Object.entries(demoDefaults))apply(key,value);
  state.documents.push(...docs);state.contextFacts=Object.keys(found).length;state.contextVerdict=null;state.stackVerdict=null;stagedFiles=[];overwrite=false;
  finishContext(prefix+(issues.length?[...new Set(issues)].join(' '):''));
 });
}
function applyExtraction(found,verdict,context){
 if(found.stack){const {picked,unmatched}=parseTechnology(found.stack);found.stack=[...picked,...unmatched].join(', ');}
 let affected=0;
 for(const [key,val] of Object.entries(found)){
  if(!val||state.contextDoneBefore&&!overwrite&&p[key]?.trim())continue;
  if(apply(key,val,false))affected++;
  state.fieldSources[key]=context.map(x=>x.id).slice(0,6);
  state.imports=[...new Set([...state.imports,key])];
 }
 const docs=context.map(doc=>({id:doc.id,name:doc.name,detail:affected?'Analyzed with live AI · '+doc.detail:'No matching details found',keys:Object.keys(found)}));
 state.documents.push(...docs);state.contextFacts=Object.keys(found).length;state.contextVerdict=verdict||null;state.stackVerdict=null;stagedFiles=[];overwrite=false;
 finishContext('');
}
function runContextAI(){
 if(importBusy||analysis||!stagedFiles.length)return;
 const context=[...stagedFiles];
 const abort=new AbortController();
 const run=beginStages('context','Reading your project files.','Foundry is asking the configured AI provider to read these files and fill in what it finds. Your originals won’t change.',[
  'Sending your documents to the provider','Waiting for the provider’s response'
 ],()=>abort.abort());
 if(!run)return;
 (async()=>{
  try{
   const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(45000)]);
   const documents=context.map(doc=>({name:doc.name,text:String(doc.raw||'').slice(0,100000)}));
   const response=await fetch('/api/extract',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({documents}),signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Extraction failed.');
   if(analysis!==run)return;
   endStages();applyExtraction(data.found,data.verdict,context);
  }catch(err){
   if(analysis!==run)return;
   endStages(true);
   state.contextVerdict=null;
   runContext('Live document analysis was unavailable, so Foundry used the built-in reader instead. '+err.message+' ');
  }
 })();
}
function runDemoStackCheck(){
 if(analysis||!p.stack.trim())return;
 runStages('stack','Checking your stack','Foundry is reviewing whether this stack is enough to start building.',[
  'Reviewing the tools you picked','Looking for gaps'
 ],()=>{
  state.stackVerdict={ready:true,summary:'Your front-end stack covers this build.',gaps:[],conflicts:[]};save();
  refreshSection('tech-section',technicalSection(),'stack-summary-title');
 });
}
function runStackCheck(){
 if(analysis||!p.stack.trim())return;
 const abort=new AbortController();
 const run=beginStages('stack','Checking your stack.','Foundry is asking the configured AI provider whether this stack is enough to start building.',[
  'Sending your stack to the provider','Waiting for the provider’s response'
 ],()=>abort.abort());
 if(!run)return;
 (async()=>{
  try{
   const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(45000)]);
   const response=await fetch('/api/stack-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:p.goal,type:p.type,stack:p.stack}),signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Stack check failed.');
   if(analysis!==run)return;
   endStages();state.stackVerdict=data.verdict;save();refreshSection('tech-section',technicalSection(),'stack-summary-title');
  }catch(err){
   if(analysis!==run)return;
   endStages(true);
   notice='Stack check was unavailable. '+err.message;
   render(true);
  }
 })();
}
async function runLiveAnalysis(){
 if(!api)return;
 const token=++autoAnalysisToken;
 autoAnalyzing=true;autoAnalysisFailed='';
 const status=$('analysis-status');if(status)status.textContent='Checking everything gathered so far…';
 try{
  const signal=AbortSignal.timeout(45000);
  const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...p,selectedSkills:selected(review()),verdicts:{context:state.contextVerdict,stack:state.stackVerdict,design:state.designVerdict}}),signal});
  const data=await response.json();if(!response.ok)throw Error(data.error||'Analysis failed.');
  if(token!==autoAnalysisToken)return;
  ai=validateAI(data.analysis);autoAnalyzing=false;out=null;save();render();
 }catch(err){
  if(token!==autoAnalysisToken)return;
  autoAnalyzing=false;autoAnalysisFailed=err.message;render();
 }
}
function maybeAutoAnalyze(){
 if(state.kind==='demo'||!api||ai||analysis||autoAnalyzing)return;
 void runLiveAnalysis();
}
function verdictCard(v,help=''){
 if(!v)return '';
 return `<section class="review-callout verdict-card ${v.ready?'verdict-ready':'verdict-gap'}">`+
  (v.ready?resultMark('Ready to design'):'<span class="eyebrow">NEEDS A LITTLE MORE</span>')+
  `<h3>${h(v.summary)}</h3>`+
  (v.gaps.length?`<p class="verdict-line"><strong>Missing:</strong> ${h(v.gaps.join(', '))}</p>`:'')+
  (v.conflicts.length?`<p class="verdict-line verdict-conflict"><strong>Check:</strong> ${h(v.conflicts.join(', '))}</p>`:'')+
  (!v.ready&&help?`<p class="verdict-help">${help}</p>`:'')+
  `</section>`;
}
const briefPromptHelp='Need a hand? <button type="button" class="inline-help-link" data-brief-prompt>Get a structured-brief prompt</button> to use with your AI writing tool, then bring back what it gives you — or just answer what you can below.';
function project(){
 const existing=p.entry==='existing', poc=p.entry==='poc';
 return intro('Project essentials','Review the details Foundry pulled from your files and change anything that isn’t right.')+
 (state.contextVerdict?verdictCard(state.contextVerdict,briefPromptHelp):state.documents.length?`<section class="review-callout">${state.contextFacts?resultMark('Project files reviewed'):'<span class="eyebrow">PROJECT SUMMARY</span>'}<h3>${state.contextFacts?'Your project setup is prefilled.':'Your setup is ready to complete.'}</h3><p>${state.contextFacts?'Review what Foundry filled in and edit anything that isn’t right.':'These files didn’t contain clearly labeled setup details. You can enter the project essentials here.'}</p></section>`:'')+
 `<div class="group-actions"><button class="link" type="button" id="edit-context">Back to project sources</button></div>`+
 sub('Goals and audience','Confirm who you’re designing for and how you’ll know the design works.',
  sourceLine(['name','goal','audience','userGroups','success'])+
  field('Project name','name',{placeholder:'e.g. Citizen Benefits Portal',max:100})+
  text(poc?'What should this proof of concept show?':existing?'What do you want to improve?':'What should this project help people do?','goal',{placeholder:'Describe the outcome, not the screens.',max:700,rows:2})+
  (existing?field('Existing project link or reference','existing',{placeholder:'Repo, Figma file, folder or short description',help:'This helps the AI review what exists before making changes.'}):'')+
  text('Who are you designing for?','audience',{placeholder:'Describe the main audience and what they need.',max:800,rows:2})+
  editor('userGroups')+editor('success'))+
 sub('Research context (optional)','Share existing personas or research notes if they’re useful.',editor('personas'))+
 sub('What should we work on?','Put the most important features first. AI will suggest where to start and ask before building.',
  sourceLine(['backlog','constraints','output'])+editor('backlog')+editor('constraints')+deliverables());
}
const designReady=()=>referenceReviewReady(state.designReviewed,designKey(),designDraft,noLibraryDraft,noSharedLibrary(p.designDecision));
const mockupOnly=()=>p.designDecision===mockupDecision;
const designMayContinue=()=>{if(!designReady())return false;if(mockupOnly())return true;if(noSharedLibrary(p.designDecision))return starterSystemPlan(p).ready;const r=review().readiness;return r.catalog&&r.fit||p.designDecision===designPending;};
const waitingForDesign=()=>p.designDecision===designPending||mockupOnly();
const designPath=()=>activeDesignPath??(noSharedLibrary(p.designDecision)?'none':'enter');
const isSampleProject=()=>hasSampleBrief(state.documents);
const editorReferences=()=>designDraft??referenceEditorValues(designValues(),isSampleProject(),!!state.designReviewed).join('\n');
function setDesignPath(next){
 activeDesignPath=next;
 if(state.designReviewed&&designDraft===null)designDraft=designValues().join('\n');
 out=null;save();refreshSection('design-section',designSection(),null);
 host.querySelector('input[name="design-path"]:checked')?.focus();
}
const editNeedsAnalysis=()=>returnToReview&&step===2&&!designMayContinue();
function reviewPanel(kind,title,desc,detail){
 return `<section class="review-callout input-result" aria-labelledby="${kind}-result-title"><span class="eyebrow">REVIEW FINDINGS</span><h3 id="${kind}-result-title" tabindex="-1">${h(title)}</h3><p>${h(desc)}</p>${detail}</section>`;
}
const infoIcon='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v5" stroke-linecap="round"/><circle cx="10" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg>';
const decisionNotice=(message,id='')=>`<aside class="decision-notice"${id?` id="${id}"`:''}>${infoIcon}<div>${message}</div></aside>`;
const stackDraftValue=()=>stackDraft??p.stack;
const stackHasSummary=()=>stackDraft===null&&!stackValidation(p.stack)&&!state.conflicts.stack;
function stackSection(){
 if(!stackHasSummary())return technologyTags();
 const tools=describeStack(p.stack);
 const showCheck=state.kind!=='demo'&&api;
 return `<section class="stack-summary" id="technology-picker" aria-labelledby="stack-summary-title">
 <div class="stack-summary-top">
  <div><div class="stack-summary-heading"><h3 id="stack-summary-title" tabindex="-1" aria-describedby="stack-saved-status">Front-end stack</h3><span id="stack-saved-status">${resultMark('Stack added')}</span></div>
  <p>These tools tell your AI partner how your team builds screens.</p></div>
  <div class="stack-summary-actions">${showCheck?`<button class="secondary" type="button" id="check-stack" ${analysis?'disabled':''}>${state.stackVerdict?'Recheck stack':'Check stack'}</button>`:''}<button class="secondary" type="button" id="edit-technology-stack">Edit stack</button></div>
 </div>
 <dl class="stack-tool-guide">${tools.map(({name,purpose})=>`<div><dt>${h(name)}</dt><dd>${h(purpose)}</dd></div>`).join('')}</dl>
 ${state.stackVerdict?verdictCard(state.stackVerdict):''}
 </section>`;
}
function technologyTags(){
 const {picked,unmatched}=parseTechnology(stackDraftValue());
 const confirmed=!stackValidation(p.stack)&&!state.conflicts.stack;
 return `<section class="stack-summary" id="technology-picker" aria-labelledby="stack-summary-title">
 <div class="stack-summary-top">
  <div><div class="stack-summary-heading"><h3 id="stack-summary-title" tabindex="-1" aria-describedby="stack-saved-status">Front-end stack</h3><span id="stack-saved-status">${confirmed?resultMark('Stack added'):''}</span></div>
  <p>These tools tell your AI partner how your team builds screens.</p></div>
 </div>
 <div class="reference-editor-body">
 <p class="section-help" id="technology-hint">Add the front-end tools your team has confirmed. ${engineeringLink('stack')}</p>
 <p class="section-help engineering-import-link">Already have the stack from engineering? <button class="inline-help-link" type="button" id="open-engineering-import">Paste or upload their reply</button></p>
 <label class="visually-hidden" for="technology-search">Search front-end technologies</label>
 <ul class="technology-tags" aria-label="Selected technologies">${picked.map(name=>`<li><span>${h(name)}</span><button type="button" data-tech-remove="${h(name)}" aria-label="Remove ${h(name)}">×</button></li>`).join('')}</ul>
 ${unmatched.length?decisionNotice(`<p>Foundry couldn’t match these names. Confirm them with engineering before relying on them.</p><ul class="technology-tags">${unmatched.map((name,i)=>`<li><span>${h(name)}</span><button type="button" data-remove-unmatched="${i}" aria-label="Remove unconfirmed ${h(name)}">×</button></li>`).join('')}</ul>`):''}
 <div class="technology-search"><input type="text" id="technology-search" placeholder="Search, e.g. React" autocomplete="off" autocapitalize="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-required="true" aria-controls="technology-options" aria-expanded="false" aria-describedby="technology-hint validation-stack-edit validation-stack"><div id="technology-options" class="technology-options" role="listbox" aria-label="Matching technologies" hidden></div><p class="visually-hidden" id="technology-status" role="status"></p></div>
 <p class="reference-error" id="validation-stack-edit" role="alert" hidden></p></div>
 ${stackDraft!==null?`<div class="reference-editor-actions actions-end">${confirmed?'<button class="secondary" type="button" id="cancel-technology-stack">Cancel</button>':''}<button class="primary" type="button" id="save-technology-stack">${state.stackVerdict?'Reanalyze stack':'Analyze stack'}</button></div>`:''}
 </section>`;
}
function updateTechnologyOptions(open=true){
 const q=$('technology-search'),box=$('technology-options');if(!q||!box)return;
 const results=suggestTechnology(q.value,parseTechnology(stackDraftValue()).picked);if(technologyIndex>=results.length)technologyIndex=-1;
 box.hidden=!open;q.setAttribute('aria-expanded',String(open));
 if(open&&technologyIndex>=0)q.setAttribute('aria-activedescendant','technology-option-'+technologyIndex);else q.removeAttribute('aria-activedescendant');
 box.innerHTML=results.map(([name,group],i)=>`<div role="option" id="technology-option-${i}" aria-selected="${i===technologyIndex}" data-tech-option="${h(name)}"><span>${h(name)}</span><small>${h(group)}</small></div>`).join('');
 if(open){const msg=results.length?results.length+' matches. Use arrow keys to choose.':'No matches. Try a different name or ask engineering.';$('technology-status').textContent=msg;
 if(!results.length)box.innerHTML=`<div class="technology-empty">${msg}</div>`;}
}
function pickTechnology(name,remove=false){
 const {picked,unmatched}=parseTechnology(stackDraftValue());
 if(!remove&&!suggestTechnology($('technology-search').value,picked).some(([v])=>v===name))return;
 const next=remove?picked.filter(v=>v!==name):[...picked,name];
 stackDraft=[...next,...unmatched].join(', ');
 $('technology-picker').outerHTML=technologyTags();technologyIndex=-1;updateBuildCheck();$('technology-search').focus();updateTechnologyOptions(false);
 $('technology-status').textContent=name+(remove?' removed.':' added.');
}
function deliverables(){
 return `<fieldset class="choice-field"><legend>What do you need help to produce?</legend><p class="section-help">Optional. Select the outcomes you want. They help Foundry choose which skills to include.</p><div class="check-grid">${outputChoices.map(([v,l])=>`<label class="checkrow"><input type="checkbox" data-output="${h(v)}" ${splitRows(p.output).includes(v)?'checked':''}>${h(l)}</label>`).join('')}</div></fieldset>`;
}
function pathway(kind,label,items,active){
 return `<fieldset class="studio-pathways" role="radiogroup" aria-required="true"><legend>${h(label)}${requiredMark}</legend><div class="studio-path-grid ${items.length===3?'three':''}">
 ${items.map(([id,title,detail])=>`<label class="studio-path ${id===active?'selected':''}"><input type="radio" name="${kind}-path" value="${id}" data-setup-path="${kind}" ${id===active?'checked':''}><span><strong>${h(title)}</strong><small>${h(detail)}</small></span></label>`).join('')}
 </div></fieldset>`;
}
const buildContinueLabel=()=>returnToReview?'Save and return to review':'Continue to design system';
function environment(){
 return intro('Build context','Confirm the front-end tools, where the code will live, and which devices matter most.')+technicalSection();
}
function repoChoices(){
 const answer=repositoryChoice(p);
 const options=[
  ['link','I have the Git repository link','Your AI tool will check access before working with the code.'],
  ['exists','I’m waiting for the link or access','You can design now. Editing project code waits until access is confirmed.'],
  ['none','The Git repository hasn’t been created','You can design now. Engineering will need to set up the repository before adding code.'],
  ['unknown','I don’t know yet','You can design now. The workspace will flag where the code lives as an open question.']
 ];
 return `<fieldset class="repo-choices" id="repo-choices" role="radiogroup" aria-required="true" aria-describedby="repo-hint validation-repoChoice"><legend>Where will the project code live?${requiredMark}</legend>
 <p class="section-help" id="repo-hint">A Git repository is where the team keeps the app’s code, such as on GitHub or GitLab. Choose what you know today.</p>
 ${!answer&&p.projectRepo?.trim()?'<p class="section-help">Foundry found a link in your files. Choose “I have the Git repository link” to review it.</p>':''}
 <p class="reference-error" id="validation-repoChoice" hidden></p>
 ${options.map(([v,l,detail])=>`<div class="repo-option ${answer===v?'is-selected':''}"><label class="checkrow"><input type="radio" name="project-repo-choice" id="repo-choice-${v}" value="${v}" data-repo-choice ${answer===v?'checked aria-describedby="repo-effect"':''}><span class="repo-title">${l}</span></label>
 ${answer===v?`<p class="repo-effect" id="repo-effect">${h(detail)} ${engineeringLink(v==='exists'?'repo-access':v==='none'?'repo-setup':v==='unknown'?'repo-location':'')}</p>${v==='link'?field('Git repository link','projectRepo',{placeholder:'https://github.com/your-team/project',url:true}):''}`:''}</div>`).join('')}
 </fieldset>`;
}
const engineeringDialog=$('engineering-message');
let engineeringTrigger=null;
function openEngineering(button){
 const request=engineeringMessage(button.dataset.engineeringRequest,p);
 if(!request)return;
 engineeringTrigger=button;
 $('engineering-title').textContent=request.title;
 $('engineering-text').value=request.body;
 $('engineering-copy-error').hidden=true;
 $('engineering-copy-status').textContent='';
 engineeringDialog.showModal();
 $('copy-engineering').focus({preventScroll:true});
}
$('close-engineering').onclick=()=>engineeringDialog.close();
engineeringDialog.addEventListener('close',()=>engineeringTrigger?.focus({preventScroll:true}));
$('copy-engineering').onclick=async()=>{
 const field=$('engineering-text');
 let copied=false;
 try{await navigator.clipboard.writeText(field.value);copied=true;}catch{
  field.focus();field.select();
  try{copied=document.execCommand('copy');}catch{}
 }
 if(copied){engineeringDialog.close();$('engineering-copy-status').textContent='Message copied.';return;}
 const status=$('engineering-copy-error');
 status.textContent='The message is selected. Copy it with your keyboard, then close this dialog.';status.hidden=false;
};
const briefPromptDialog=$('brief-prompt-dialog');
let briefPromptTrigger=null;
function briefPromptText(){
 const project=p.name?' for “'+p.name+'”':'';
 return 'Help me write a structured project brief'+project+', for setting up an AI design workspace. Ask me questions one at a time until you have enough, then give me the final brief as one document with exactly these headings:\n\nProject name\nGoal\nAudience\nUser groups\nSuccess measures\nConstraints or requirements\nFeatures, in priority order\nScope (what’s in and out)\nFront-end stack\nDesign system (links or package names, if any)\n\nKeep each section short and concrete. Don’t invent details — ask me if something is unclear.';
}
function openBriefPrompt(button){
 briefPromptTrigger=button;
 $('brief-prompt-text').value=briefPromptText();
 $('brief-prompt-copy-error').hidden=true;
 $('brief-prompt-copy-status').textContent='';
 briefPromptDialog.showModal();
 $('copy-brief-prompt').focus({preventScroll:true});
}
$('close-brief-prompt').onclick=()=>briefPromptDialog.close();
briefPromptDialog.addEventListener('close',()=>briefPromptTrigger?.focus({preventScroll:true}));
$('copy-brief-prompt').onclick=async()=>{
 const field=$('brief-prompt-text');
 let copied=false;
 try{await navigator.clipboard.writeText(field.value);copied=true;}catch{
  field.focus();field.select();
  try{copied=document.execCommand('copy');}catch{}
 }
 if(copied){briefPromptDialog.close();$('brief-prompt-copy-status').textContent='Prompt copied.';return;}
 const status=$('brief-prompt-copy-error');
 status.textContent='The prompt is selected. Copy it with your keyboard, then close this dialog.';status.hidden=false;
};
const engineeringImport=$('engineering-import'), engineeringInput=$('engineering-import-text');
let proposedEngineering=null, engineeringImportTrigger=null, importFileGeneration=0;
function engineeringImportError(text=''){
 const note=$('engineering-import-error');note.textContent=text;note.hidden=!text;
}
function clearEngineeringPreview(){
 proposedEngineering=null;engineeringImportError();$('engineering-import-results').hidden=true;$('engineering-import-results').replaceChildren();
 $('engineering-import-editor').hidden=false;$('edit-engineering-notes').hidden=true;
 $('apply-engineering').hidden=true;$('scan-engineering').hidden=false;$('scan-engineering').disabled=!engineeringInput.value.trim();
}
function startEngineeringImport(button){
 engineeringImportTrigger=button;engineeringInput.value='';$('engineering-import-file').value='';$('engineering-file-name').textContent='';
 clearEngineeringPreview();engineeringInput.readOnly=demoLocked();engineeringImport.showModal();engineeringInput.focus({preventScroll:true});
}
$('close-engineering-import').onclick=()=>engineeringImport.close();
// This dialog lives outside #screen, so the demo guards below (scoped to host) never see its
// clicks: lock it separately here, same rule as everywhere else — view it, don't act on it.
engineeringImport.addEventListener('click',e=>{
 if(!demoLocked())return;
 const el=e.target.closest('label,button,input[type="file"]');
 if(!el||el.id==='close-engineering-import')return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
},true);
engineeringImport.addEventListener('close',()=>{
 importFileGeneration++;engineeringInput.value='';$('engineering-import-file').value='';$('engineering-file-name').textContent='';clearEngineeringPreview();
 if(engineeringImportTrigger?.isConnected)engineeringImportTrigger.focus({preventScroll:true});
});
engineeringInput.addEventListener('input',()=>{importFileGeneration++;$('engineering-file-name').textContent='';clearEngineeringPreview();});
$('engineering-import-file').addEventListener('change',async event=>{
 const file=event.target.files?.[0];if(!file)return;
 const version=++importFileGeneration;
 clearEngineeringPreview();
 try{
  if(!/\.(md|txt)$/i.test(file.name)||file.size>48000)throw Error('Choose a Markdown or text file under 48 KB.');
  const raw=await file.text();
  if(!engineeringImport.open||version!==importFileGeneration)return;
  if(raw.length>maxEngineeringChars||raw.includes('\0'))throw Error('Choose a readable text file under 12,000 characters.');
  engineeringInput.value=raw;clearEngineeringPreview();
  $('engineering-file-name').textContent=containsCredential(file.name)?'File added':file.name;
 }catch(err){if(engineeringImport.open&&version===importFileGeneration){$('engineering-file-name').textContent='';engineeringImportError(err.message||'Could not read this file. Paste the reply instead.');}}
 finally{if(version===importFileGeneration)event.target.value='';}
});
$('edit-engineering-notes').onclick=()=>{
 clearEngineeringPreview();engineeringInput.focus({preventScroll:true});
};
$('scan-engineering').onclick=()=>{
 const text=engineeringInput.value.trim();if(!text)return;
 if(containsCredential(text)){engineeringImportError('Remove passwords, keys, or tokens before reviewing these notes.');return;}
 const report=scanFrontEndNotes(text);
 const panel=$('engineering-import-results'),ready=report.stack.length>0;
 const current=parseTechnology(stackDraftValue()).picked;
 const currentMatches=ready&&current.length===report.stack.length&&report.stack.every(x=>current.includes(x));
 panel.hidden=false;
 panel.innerHTML=ready?`<div class="stack-import-found">${resultMark('Extraction complete')}
  <h3 id="engineering-results-title" tabindex="-1">Front-end stack found</h3>
  <ul class="starter-stack" aria-label="Extracted front-end tools">${report.stack.map(name=>`<li>${h(name)}</li>`).join('')}</ul></div>
  <p class="stack-import-note">${currentMatches?'These match the tools already in Build Context.':current.length?'Using this stack will replace your current front-end tools.':'Using this stack will fill in your front-end tools.'}</p>`:
  decisionNotice(`<h3 id="engineering-results-title" tabindex="-1">No confirmed stack found</h3><p>${h(report.reason)}</p>`);
 proposedEngineering=ready?report.stack:null;
 $('engineering-import-editor').hidden=true;
 $('edit-engineering-notes').hidden=false;
 $('apply-engineering').hidden=!ready;
 $('scan-engineering').hidden=true;
 $('engineering-results-title').focus();
};
$('apply-engineering').onclick=()=>{
 const stack=proposedEngineering;if(!stack||step!==1)return;
 stackDraft=null;apply('stack',stack.join(', '));apply('stackStatus','');
 state.imports=state.imports.filter(k=>k!=='stack');delete state.fieldSources.stack;delete state.conflicts.stack;state.stackVerdict=null;
 save();engineeringImport.close();
 error.textContent='';refreshSection('tech-section',technicalSection(),'stack-summary-title');
 $('engineering-import-status').textContent='Front-end stack updated.';
};
function buildNotice(){
 const c=buildContext(p),anyInput=c.picked.length||c.unmatched.length||p.projectRepo||p.repoStatus||c.noRepo;
 if(!anyInput)return decisionNotice('<p><strong>Foundry didn’t find front-end technology or a project code link in your project files.</strong> Add the front-end stack. If you don’t have a Git link, choose the answer that fits.</p>');
 if(!c.picked.length)return decisionNotice('<p><strong>Front-end technology is still unconfirmed.</strong> Add a front-end language, framework, or platform to continue.</p>');
 return '';
}
function technicalSection(){
 return `<section class="studio-block" id="tech-section">
 <p class="subtle required-key"><span class="required-star" aria-hidden="true">*</span> Required</p>
 <div id="build-notice">${buildNotice()}</div>
 ${state.imports.some(key=>['projectRepo','techDecision',...(!stackHasSummary()?['stack']:[])].includes(key)&&p[key])?`<section class="build-found">${resultMark('Build details found')}<p>Check the answers filled in from your files.</p></section>`:''}
 ${sourceLine(['stack','projectRepo','techDecision'])}
 <div class="build-direct">${stackSection()}
 <p class="reference-error" id="validation-stack" hidden></p>
 <div class="studio-divider">${repoChoices()}</div></div>
 <div class="studio-divider"><h3>What are you designing for?</h3>
 ${sourceLine(['devices','type'])}
 <div class="grid build-options">${select('Product type','type',['Responsive web app','Enterprise platform','Redesign'],'The format the team will deliver. A site that adapts to screen size is a responsive web app.','Choose the product type')}${select('Device priority','devices',['Mobile + desktop','Mobile first','Desktop first'],'Which screen sizes should AI design for first? Choose both if neither takes priority.','Choose a device priority')}</div></div>
 </section>`;
}
function runtimeNote(){
 return !p.runtime?'Choose a runtime to see what Foundry will include.':p.runtime==='Claude Code'?'Includes project instructions and skills for Claude Code.':'Includes instructions for this tool. Check how it loads them before you start.';
}
function referenceRow(value,num){
 return `<div class="reference-row">
 <span class="reference-icon"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12l4-4m-6 6-1 1a3 3 0 0 1-4-4l3-3a3 3 0 0 1 4 0m4 4a3 3 0 0 0 4 0l3-3a3 3 0 0 0-4-4l-1 1"/></svg></span>
 <div class="reference-fields"><label class="visually-hidden" for="design-ref-${num}">Reference ${num}</label>
 <input type="text" id="design-ref-${num}" data-design-row autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url" aria-describedby="design-hint design-ref-error-${num}" placeholder="Paste a link or package name" value="${h(value)}"><small id="design-ref-error-${num}" class="reference-error" hidden></small></div>
 <button type="button" class="link reference-remove" data-remove-ref aria-label="Remove reference ${num}">Remove</button></div>`;
}
function designReferenceEditor(value,label){
 const rows=String(value).split('\n'), hasValue=!!value.trim();
 return `<fieldset class="analysis-links reference-editor" aria-describedby="design-hint"><legend class="visually-hidden">${h(label)}</legend>
 <div class="reference-editor-intro"><h3 id="design-editor-heading" tabindex="-1">${h(label)}${requiredMark}</h3><p class="section-help" id="design-hint">Paste one link or package name per row. Foundry will tell you what it found after reviewing the list.</p></div>
 <div id="design-reference-rows">${rows.map((v,i)=>referenceRow(v,i+1)).join('')}</div>
 <div class="reference-editor-actions"><button type="button" class="secondary" id="add-design-ref">+ Add reference</button>
 <div class="reference-editor-primary">${state.designReviewed?'<button type="button" class="secondary" id="cancel-design-edit">Cancel</button>':''}<button class="primary" type="button" id="analyze-design" ${hasValue?'':'disabled'}>${state.designReviewed?'Reanalyze references':'Analyze references'}</button></div></div>
 <p id="design-input-status" class="visually-hidden" role="status"></p></fieldset>`;
}
const referenceInputs=()=>[...host.querySelectorAll('[data-design-row]')];
function syncReferenceRows(){
 out=null;designDraft=referenceInputs().map(input=>input.value.trim()).filter(Boolean).join('\n');
 if(designDraft&&noLibraryDraft){noLibraryDraft=false;if($('no-library'))$('no-library').checked=false;}
 save();hideResult('design');
}
function refError(input,msg=''){
 const note=input.nextElementSibling;
 if(msg)input.setAttribute('aria-invalid','true');else input.removeAttribute('aria-invalid');
 note.textContent=msg;note.hidden=!msg;
}
function checkReferenceRows(){
 let firstBad=null;const seen=new Set();
 for(const input of referenceInputs()){
  const raw=input.value.trim();refError(input);
  if(!raw)continue;
  try{
   if(/\s/.test(raw))throw Error('Add just one link or package name in this row.');
   mapDesignLinks(raw);
   const normalized=normalizeDesignReference(raw).replace(/\/$/,'');
   if(seen.has(normalized))throw Error('This reference is already listed.');
   seen.add(normalized);
  }catch(e){refError(input,e.message);firstBad??=input;}
 }
 if(firstBad){error.textContent='Check the highlighted reference before continuing.';firstBad.focus();return false;}
 return true;
}
function addReference(value='',after=null){
 const rows=$('design-reference-rows');if(!rows)return null;
 if(rows.children.length>=16){error.textContent='Add up to 16 references.';return null;}
 const ids=referenceInputs().map(el=>Number(el.id.split('-').at(-1)));
 const html=referenceRow(value,Math.max(0,...ids)+1);
 if(after){after.insertAdjacentHTML('afterend',html);return after.nextElementSibling.querySelector('input');}
 rows.insertAdjacentHTML('beforeend',html);return rows.lastElementChild.querySelector('input');
}
function design(){
 return intro('Design system','Share your team’s design references so AI knows what to reuse. No shared system yet? Foundry can draft a starting point.')+designSection();
}
function starterPlanPreview(){
 const plan=starterSystemPlan(p);
 if(!plan.ready)return decisionNotice('<p><strong>Confirm your front-end stack first.</strong> Foundry uses it to tailor the starter system.</p><button class="link" id="add-starter-stack" type="button">Go to Build context</button>');
 return `<dl class="starter-plan-summary">
 <div><dt>Built for</dt><dd><ul class="starter-stack">${plan.technologies.map(name=>`<li>${h(name)}</li>`).join('')}</ul></dd></div>
 <div><dt>Starting point</dt><dd>${h(plan.implementation)} Colors, type, and spacing for the first flow.</dd></div>
 <div><dt>Before shared use</dt><dd>Design and engineering review the draft.</dd></div>
 </dl>`;
}
function designSection(){
 const textValue=editorReferences(),ready=designReady(),none=noSharedLibrary(p.designDecision),pending=waitingForDesign(),r=review();
 if(ready){
  const title=mockupOnly()?'Mockups and user flows only':pending?'References still needed':none?'Starter design system plan':'What Foundry found';
  return `<section id="design-section" class="studio-block">
  <div id="design-findings" class="reference-findings"><div class="reference-findings-head">
   <div>${pending||none?'<p class="context-source">'+(pending?'Mockups only':'Draft for team review')+'</p>':resultMark('References reviewed')}<h3 id="design-result-title" tabindex="-1">${title}</h3></div>
   <button class="secondary" type="button" id="edit-design">${pending?'Add references':none?'Change design-system setup':'Edit references'}</button>
  </div>
  ${pending?'<p>Explore layouts and user flows. Add approved references before using shared components or asking AI to build.</p>':none?
  `${starterPlanPreview()}`:
   `<p class="identity-line"><strong>${h(p.designSystem||'System name unconfirmed')}</strong><span>${r.readiness.fit?'Ready to use for design':r.readiness.catalog?'Design reference only':'Reuse needs a check'}</span></p>
    ${state.kind!=='demo'&&state.designVerdict?verdictCard(state.designVerdict):''}
    ${designResult(r.designCheck,r.readiness)}`}
  </div>
  ${!pending&&!none&&(!r.readiness.catalog||!r.readiness.fit)?decisionNotice((r.readiness.catalog
   ?'<p><strong>Grove is available for design reference.</strong> Confirm it works with your front end before building, or continue with mockups only.</p>'
   :'<p><strong>Foundry couldn’t tell which components your team uses.</strong> Add the matching library, or continue with mockups only.</p>')+
   `<div class="reuse-next"><button class="link" id="record-design-mockup" type="button">Continue with mockups only</button></div>`):''}
  ${pending||none?'':`<section class="studio-divider" id="design-policy"><h3>What should AI do if it can’t reuse an existing component?</h3><p class="section-help">Choose what AI may propose. Changes to a shared library always need approval.</p>${radios('Component reuse','governance',[
    ['Strict','Flag the gap','Use approved components and tokens only. Tell me what’s missing.'],
    ['Flexible','Propose an alternative','Suggest a new pattern and wait for approval.'],
    ['Exploratory','Explore in a draft','Label experiments and ask before adding anything to the shared library.']])}</section>`}
  </section>`;
 }
 const path=designPath();
 return `<section id="design-section" class="studio-block">
 <div data-analysis-controls class="reference-edit">
 ${pathway('design','What do you have?',[['enter','I have references','Review or add resources your team uses.'],['none','No shared design system yet','Get a starter plan for this project.']],path)}
 ${path==='enter'?`<div>${sourceLine(['designSystem','figma','storybook','repo','package','guidelines'])}
 ${isSampleProject()&&!state.designReviewed&&!designValues().length&&designDraft===null?'<p class="context-source">NJ Grove references are prefilled for the sample.</p>':''}
 ${designReferenceEditor(textValue,'Your design references')}</div>`:
 `<section class="starter-plan"><h3>Start with a small design system</h3>${starterPlanPreview()}</section>
 ${(designValues().length||designDraft?.trim())?decisionNotice('<p>This choice replaces the current shared-library references. Switch back to “I have references” if you want to keep them.</p>'):''}
 ${starterSystemPlan(p).ready?'<button class="primary" type="button" id="record-design-fallback">Use this starter plan</button>':''}`}
 </div></section>`;
}
function runDesign(){
 const value=editorReferences().trim();
 if(!value||!checkReferenceRows())return;
 let mapped;try{mapped=mapDesignLinks(value);}catch(e){error.textContent=e.message;referenceInputs()[0]?.focus();return;}
 const count=value.split(/\n/).filter(Boolean).length;
 runStages('design','Checking your references','Foundry is finding what you can reuse and what needs a team check.',[
  'Read the '+(count===1?'reference':count+' references'),
  'Look for reusable components',
  'Summarize what needs a check'
 ],()=>{
  const changed=value!==designValues().join('\n');
  for(const [key,val] of Object.entries(mapped))apply(key,val);
  if(changed||!state.designReviewed)apply('designSystem',designIdentity(mapped));
  apply('designDecision','References reviewed; verify access in the target AI tool.');apply('fallbackPlan','');apply('fallbackReviewer','');
  designDraft=null;noLibraryDraft=null;state.designReviewed=designKey();state.designVerdict=null;state.designObserved=null;state.designNeedsSetup=null;save();
  refreshSection('design-section',designSection(),'design-result-title');
 });
}
function runDesignCheck(){
 const value=editorReferences().trim();
 if(!value||!checkReferenceRows())return;
 let mapped;try{mapped=mapDesignLinks(value);}catch(e){error.textContent=e.message;referenceInputs()[0]?.focus();return;}
 const references=Object.entries(mapped).filter(([k,v])=>k!=='designExtras'&&v).map(([type,value])=>({type,value}))
  .concat(mapped.designExtras?splitRows(mapped.designExtras).map(value=>({type:'extra',value})):[]);
 if(!references.length)return;
 const abort=new AbortController();
 const run=beginStages('design','Checking your references.','Foundry is checking public sources where it can, and asking the configured AI provider about the rest.',[
  'Checking public sources','Asking the provider for a readiness check'
 ],()=>abort.abort());
 if(!run)return;
 (async()=>{
  try{
   const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(45000)]);
   const response=await fetch('/api/design-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({goal:p.goal,stack:p.stack,references}),signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Reference check failed.');
   if(analysis!==run)return;
   endStages();
   const changed=value!==designValues().join('\n');
   for(const [key,val] of Object.entries(mapped))apply(key,val);
   if(changed||!state.designReviewed)apply('designSystem',designIdentity(mapped));
   apply('designDecision',data.verdict.summary);apply('fallbackPlan','');apply('fallbackReviewer','');
   designDraft=null;noLibraryDraft=null;state.designReviewed=designKey();state.designObserved=data.observed||{};state.designVerdict=data.verdict;state.designNeedsSetup=data.needsSetup||[];save();
   refreshSection('design-section',designSection(),'design-result-title');
  }catch(err){
   if(analysis!==run)return;
   endStages(true);
   notice='Live reference check was unavailable. '+err.message;
   state.designVerdict=null;state.designObserved=null;state.designNeedsSetup=null;
   runDesign();
  }
 })();
}
function designResult(check,readiness){
 const reuse=readiness.fit?(p.stack.includes('React 19')?'Start with the tested Grove divider, card, and button.':'Start with Grove components and styles.'):readiness.catalog?'Use Grove as a design reference.':'Use the links as references, not as approval to reuse components.';
 const confirm=readiness.fit?'Confirm the Grove version installed in your project.':readiness.catalog?'Check whether Grove works with your front-end tools.':'Ask which component library the team uses.';
 const contact=readiness.fit?'version':readiness.catalog?'compatibility':'components';
 const count=designValues().length;
 const types={Figma:'Figma library','npm package':'Component package','Code repository':'Component repository',Guidelines:'Design guidance',Storybook:'Storybook','Additional reference':'Other links'};
 const found=[...new Set(check.rows.map(row=>types[row.label]).filter(Boolean))];
 return `<dl class="reference-summary">
 <div><dt>Found in your links</dt><dd>${h(found.join(' · ')||count+' references')}</dd></div>
 <div><dt>What you can use</dt><dd>${h(reuse)}</dd></div><div><dt>Before you build</dt><dd>${h(confirm)} ${engineeringLink(contact)}</dd></div></dl>`;
}
function working(){
 return intro('How do you want AI to work with you?','Decide how much AI should explain, when it should check in, and what it should handle on its own. Your approval rules still apply.')+
 sub('Where will you open the workspace?','Foundry will package your instructions and skills for the tool you pick.',
  select('AI tool','runtime',runtimeChoices,'','Choose an AI tool')+`<p class="inline-hint" id="runtime-note">${h(runtimeNote())}</p>`)+
 sub('Your role','Pick the role closest to the work you’re doing on this project.',
 select('Role','role',Object.keys(roleGuides),'This helps AI focus its advice on the decisions you make.')+
 `<p class="inline-hint" id="role-guide">${h(roleGuides[p.role])}</p>`)+
 radios('Working style','mode',[
 ['Guided','Guided','Recommend the next step and pause for important decisions.'],
 ['Collaborative','Collaborative','Offer a recommendation, then check in at natural milestones.'],
 ['Independent','Independent','Handle work that’s easy to undo. Ask before bigger changes.']])+
 `<details class="preferences"><summary>Adjust how AI explains and helps</summary><div class="details-body"><div class="grid">
 ${select('Design experience','experience',['New to UX','Experienced','Expert'],'Adjust how much design reasoning AI explains.')}${select('Comfort with technical terms','technical',['Beginner','Intermediate','Advanced'],'Tell AI how much technical detail you want.')}
 ${select('Response length','response',['Concise','Balanced','Detailed'])}${select('Response format','format',['Adaptive','Bullets','Conversation','Visual when useful'])}
 ${select('How to ask questions','questions',['Options + recommendation','One at a time','Grouped','Open-ended'])}${select('Collaboration preference','collaboration',['Constructive critique','Coach me','Follow my lead'])}
 </div>${select('How AI explains technical details','explanation',['Explain tradeoffs in plain language','Explain only when asked','Show implementation detail'])}
 <fieldset><legend>Optional assistance</legend><p class="section-help">Choose the kinds of help you want in your workspace.</p><div class="check-grid">${assistOptions.map(x=>`<label class="checkrow"><input type="checkbox" data-assist="${h(x)}" ${p.assist.includes(x)?'checked':''}>${h(x)}</label>`).join('')}</div></fieldset></div></details>`;
}
const listInfo=(k,v)=>v?`<div><dt>${h(k)}</dt><dd><ul class="read-list">${splitRows(v).map(x=>`<li>${h(x)}</li>`).join('')}</ul></dd></div>`:'';
const info=(k,v)=>v?`<div><dt>${h(k)}</dt><dd>${h(v)}</dd></div>`:'';
function customSkillEditor(){
 return `<section class="custom-skill" id="custom-skill"><h4>Your custom skill</h4><p class="section-help">Add a reusable instruction for when AI should use your method and what it should return.</p>
 ${p.custom?`<div class="custom-skill-row"><div><strong>${h(p.customName||'Custom design method')}</strong><p>${h(p.custom)}</p><small>Included in the ZIP</small></div><div class="group-actions"><button type="button" class="link" id="edit-custom">Edit</button><button type="button" class="link" id="remove-custom">Remove</button></div></div>`:''}
 ${customForm?`<div class="custom-skill-form"><label for="custom-name">Skill name</label><input id="custom-name" type="text" maxlength="70" placeholder="e.g. Write accessible UI copy" value="${h(p.customName||'')}"><label for="custom-instructions">When to use it and what to do</label><textarea id="custom-instructions" maxlength="600" rows="3" placeholder="When reviewing a form, propose clear labels and error messages.">${h(p.custom)}</textarea><p class="reference-error" id="custom-error" role="alert"></p><div class="group-actions"><button type="button" class="secondary" id="save-custom">${p.custom?'Save skill':'Add to workspace'}</button><button type="button" class="link" id="cancel-custom">Cancel</button></div></div>`:p.custom?'':'<button type="button" class="secondary" id="add-custom">Add custom skill</button>'}</section>`;
}
function refreshCustom(id){
 $('custom-skill').outerHTML=customSkillEditor();
 $('skill-count').textContent=(selected(review()).length+(p.custom?1:0))+' skills in the ZIP';
 $(id)?.focus();
}
function overview(){
 const s=review(),chosen=selected(s), block=(idx,title,summary,det)=>`<section class="review-row"><div><h3>${h(title)}</h3><p>${h(summary)}</p>${det?`<details><summary>Details</summary><dl>${det}</dl></details>`:''}</div><button class="link" type="button" data-edit="${idx}" aria-label="Edit ${h(title.toLowerCase())}">Edit</button></section>`;
 return intro('Review your workspace','Check what AI can start with, what it should ask about later, and what goes in your ZIP.')+
 `<section class="workspace-readiness ${s.readiness.level==='draft'?'needs-decision':''}" aria-labelledby="readiness-title">
 <h3 id="readiness-title">${h(s.readiness.label)}</h3><p>${h(s.readiness.description)}</p>
 </section>`+
 renderOpenQuestions(s.readiness.issues)+
 `<div class="review-stack">
 ${block(0,'Project',p.name,info('Goal',p.goal)+listInfo('Deliverables',p.output)+info('Starting point',entryChoices.find(e=>e[0]===p.entry)?.[1])+info('Audience',p.audience)+listInfo('User groups',p.userGroups)+listInfo('Personas',p.personas)+listInfo('Success measures',p.success)+listInfo('Constraints',p.constraints)+listInfo('Features',p.backlog)+info('Existing workspace',p.existing))}
 ${block(1,'Build context',s.technical.picked.join(', ')||'Build technologies not confirmed',info('Project type',p.type)+info('Devices',p.devices)+info('Technology',s.technical.picked.join(', ')||'Confirm with engineering')+info('Project repository',s.technical.repository||(s.technical.noRepo?'Not created yet':'Not confirmed')))}
 ${block(2,'Design system',(mockupOnly()?'Mockups and user flows only':p.designSystem||(waitingForDesign()?'References pending':noSharedLibrary(p.designDecision)?'Starter design system plan':'System name unconfirmed'))+(waitingForDesign()||noSharedLibrary(p.designDecision)?'':' · '+p.governance+' reuse policy'),info('References',s.sources.map(x=>x.kind+': '+x.value+' ('+x.status+')').join('\n'))+info('Evidence',s.components.length?s.components.length+' verified components':'No verified component catalog'))}
 ${block(3,'Ways of working',[pretty(p.runtime),p.role,p.mode].filter(Boolean).join(' · '),info('Responses',p.response+' · '+p.format)+info('Questions',p.questions)+info('Experience',p.experience+' · '+p.technical+' technical comfort')+info('Collaboration',p.collaboration)+info('How AI explains technical details',p.explanation)+info('Assistance',p.assist.join(', ')))}
 </div>
 <details class="review-extra"><summary><span id="skill-count">${chosen.length+(p.custom?1:0)} skills in the ZIP</span><span class="subtle">Customize</span></summary><div class="details-body"><div class="check-grid">${Object.entries(skillDefs).map(([key,[desc]])=>`<label class="checkrow"><input type="checkbox" data-skill="${key}" ${chosen.includes(key)?'checked':''}><span><strong>${h(key.replaceAll('-',' '))}</strong><small>${h(desc)}</small></span></label>`).join('')}</div>${customSkillEditor()}</div></details>
 <details class="review-extra" id="recommendation-details" ${s.ai||state.kind!=='demo'&&(autoAnalyzing||autoAnalysisFailed)?'open':''}><summary>Before you start with AI</summary><div class="details-body"><p class="subtle">See where AI could start. Review the suggestions before asking it to build.</p>${list(s.recommendations)}
 ${api&&state.kind==='demo'?`<p class="inline-hint">Optional: sends the reviewed setup to the configured provider only when you choose Generate live analysis.</p><button type="button" class="secondary" id="live">Generate live analysis</button><p class="status" role="status" id="analysis-status"></p>`:''}
 ${api&&state.kind!=='demo'?`<p class="inline-hint">${ai?'Sends the reviewed setup to the configured provider for a fresh pass.':'Foundry checks this with the configured provider automatically.'}</p><button type="button" class="secondary" id="live" ${autoAnalyzing?'disabled':''}>${autoAnalyzing?'Checking…':ai?'Refresh analysis':'Generate live analysis'}</button><p class="status" role="status" id="analysis-status">${h(autoAnalysisFailed?'Live analysis unavailable. Rule-based recommendations still work. '+autoAnalysisFailed:autoAnalyzing?'Checking everything gathered so far…':'')}</p>`:''}
 ${s.ai?`${resultMark('Analysis complete')}<h4>Live recommendations</h4><p>${h(s.ai.summary)}</p>${list([s.ai.decision,s.ai.firstAction,...s.ai.recommendations,...s.ai.unknowns])}`:''}</div></details>`;
}
function sync(){
 $('workspace-mode').textContent='PROJECT';
 $('workspace-label').textContent=contextStage()?'Workspace setup':p.name||'Workspace setup';
 $('wizard').classList.toggle('context-stage',contextStage()||analysis?.kind==='context');
 $('steps').innerHTML=steps.map(([s,d],i)=>`<button class="step" type="button" data-step="${i}" ${i===step?'aria-current="step"':''} ${i>max||analysis?'disabled':''}><span class="step-number">${i<step?'✓':String(i+1).padStart(2,'0')}</span><span><strong>${h(s)}</strong><small>${h(d)}</small></span></button>`).join('');
 $('progress').textContent=contextStage()?'GET STARTED':'STEP '+(step+1)+' OF '+steps.length;
 $('stage-note').textContent=contextStage()?'Type and files':steps[step][0];
 $('back').hidden=false;
 $('back').disabled=!!analysis;
 $('back').textContent=contextStage()?'Back':returnToReview&&!editNeedsAnalysis()?'Back to review':'Back';
 $('next').closest('.actions').classList.toggle('is-processing',!!analysis);
 $('next').hidden=!contextStage()&&step===5;
 $('next').disabled=!!analysis||importBusy||contextStage()&&!stagedFiles.length&&!state.contextDoneBefore||!contextStage()&&step===2&&!designMayContinue();
 $('next').textContent=contextStage()?(state.contextDoneBefore&&!stagedFiles.length?'Return to project':'Analyze project files'):
 step===2&&!designMayContinue()?(designPath()==='none'&&!starterSystemPlan(p).ready?'Add build technologies first':designReady()?'Choose a scope to continue':'Continue after design review'):
 step===1?buildContinueLabel():
 returnToReview?'Save and return to review':step===4?(mockupOnly()?'Generate mockup workspace':review().readiness.level==='draft'?'Generate draft ZIP':'Generate workspace'):'Continue';
}
function render(focus=false){
 sync();error.textContent='';$('reset-status').textContent=notice;notice='';
 if(contextStage())host.innerHTML=intake();
 else if(step===5){try{const r=review();out??=workspace(p,r,selected(r),undefined,state.workspaceId,{includeConnectGuide:state.kind!=='demo'});host.innerHTML=renderExport(out,p,r.adapter);}catch(e){host.innerHTML=intro('Export paused','Review your inputs before returning to export.');error.textContent=e.message;}}
 else host.innerHTML=[project,environment,design,working,overview][step]();
 if(step===4&&!contextStage())maybeAutoAnalyze();
 lockDemoFields();
 if(focus)$('step-title')?.focus();
}
function clearValidation(key){
 const note=$('validation-'+key);if(note)note.hidden=true;
 const control=(key==='stack'?$('technology-search'):key==='repoChoice'?$('repo-choice-link'):$('f-'+key))||host.querySelector('[data-list-input="'+key+'"]');control?.removeAttribute('aria-invalid');
}
function showValidation(i,message){
 let key;
 if(i===0&&!containsCredential(Object.values(p).join(' ')))key=!p.name.trim()?'name':!p.goal.trim()?'goal':!splitRows(p.userGroups).length?'userGroups':!splitRows(p.success).length?'success':'';
 if(i===1)key=stackValidation(p.stack)||state.conflicts.stack?'stack':!p.type?'type':!p.devices?'devices':!repositoryChoice(p)?'repoChoice':buildContext(p).invalidRepo||repositoryChoice(p)==='link'&&!p.projectRepo?'projectRepo':'';
 if(i===3)key=!p.runtime?'runtime':'';
 const note=key&&$('validation-'+key), control=key&&((key==='stack'?$('technology-search'):key==='repoChoice'?$('repo-choice-link'):$('f-'+key))||host.querySelector('[data-list-input="'+key+'"]'));
 error.textContent=message;
 if(note&&control){
  note.textContent=key==='name'?'Enter a project name.':key==='goal'?'Enter a design goal.':message;note.hidden=false;control.setAttribute('aria-invalid','true');if(key==='repoChoice')$('repo-choices')?.setAttribute('aria-invalid','true');control.focus();
 }else $('step-title')?.focus();
}
function navigate(n,{validate=true,editing=false,generated=false}={}){
 if(contextStage()||analysis||n<0||n>=steps.length||importBusy&&step===0&&n!==0)return;
 if(validate&&n>step){for(let i=0;i<Math.min(n,5);i++){
  if(i===1&&step===1&&stackDraft!==null){
   const editError=stackValidation(stackDraft)||'Save or cancel your front-end changes before continuing.';
   const note=$('validation-stack-edit');note.hidden=false;note.textContent=editError;
   $(stackValidation(stackDraft)?'technology-search':'save-technology-stack').focus();return false;
  }
  const msg=(i===1&&state.conflicts.stack?'Confirm which front-end technologies to use before continuing.':'')||(i===3&&!p.runtime?'Choose the AI tool where you will open the workspace.':validateStep(i,p))||(i===2&&!designMayContinue()?'Review usable references or choose an explicit design-only scope before continuing.':'');
  if(msg){const same=step===i;step=i;save();if(!same)render(true);showValidation(i,msg);return false;}
 }}
 if(n===5&&!generated&&!out){
  if(step!==4){step=4;returnToReview=false;save();render(true);window.scrollTo(0,0);return true;}
  generateWorkspace();return true;
 }
 if(!editing&&n>=4)returnToReview=false;
 if(step===1&&n!==1)stackDraft=null;
 step=n;max=Math.max(max,n);
 if(!state.visited.includes(n))state.visited.push(n);
 save();render(true);window.scrollTo(0,0);return true;
}
function generateWorkspace(){
 runStages('generation',mockupOnly()?'Preparing your mockup workspace.':review().readiness.level==='draft'?'Preparing a draft ZIP.':'Packaging your workspace.','Foundry is packaging the setup you reviewed for '+pretty(p.runtime)+'.',[
  'Gather your project details and reuse rules',
  'Bundle your instructions, skills, and open questions',
  'Add the guide for your first AI session'
 ],()=>{
  try{const report=review();out=workspace(p,report,selected(report),undefined,state.workspaceId,{includeConnectGuide:state.kind!=='demo'});navigate(5,{generated:true});}
  catch(e){render(true);error.textContent=e?.message||'Couldn’t generate your workspace. Review the setup and try again.';}
 });
}
$('steps').onclick=e=>{const b=e.target.closest('[data-step]');if(b&&!b.disabled&&!analysis){if(customForm&&step===4){$('custom-error').textContent='Add or cancel this skill before leaving review.';$('custom-name').focus();return;}returnToReview=false;navigate(Number(b.dataset.step));}};
$('next').onclick=()=>{
 if(analysis)return;
 if(contextStage()){if(state.contextDoneBefore&&!stagedFiles.length)finishContext('');else if(state.kind!=='demo'&&api)runContextAI();else runContext();return;}
 if(step===2&&!designMayContinue())return;
 if(step===4){if(customForm){$('custom-error').textContent='Add or cancel this skill before generating.';$('custom-name').focus();return;}out=null;navigate(5);return;}
 navigate(returnToReview?4:step+1);
};
$('back').onclick=()=>{
 if(analysis){endStages(true);return;}
 if(customForm&&step===4){$('custom-error').textContent='Add or cancel this skill before leaving review.';$('custom-name').focus();return;}
 if(contextStage()){if(state.contextDoneBefore){state.contextDone=true;save();render(true);}else surface('landing');return;}
 if(returnToReview){if(editNeedsAnalysis()){returnToReview=false;navigate(step-1,{validate:false});}else navigate(4);return;}
 if(step===0){state.contextDoneBefore=true;state.contextDone=false;save();render(true);window.scrollTo(0,0);return;}
 navigate(step-1);
};

const choicesFor={type:['Responsive web app','Enterprise platform','Redesign'],devices:['Mobile + desktop','Mobile first','Desktop first'],runtime:runtimeChoices,};
function importCandidates(content){
 const found=extractSetup(content);
 if(found.stack){const {picked,unmatched}=parseTechnology(found.stack);found.stack=[...picked,...unmatched].join(', ');}
 if(found.entry){const k=found.entry.toLowerCase();found.entry=/proof of concept|^poc$/.test(k)?'poc':/existing/.test(k)?'existing':/new/.test(k)?'new':'';if(!found.entry)delete found.entry;}
 const first=String(content||'').trim().split(/\r?\n/)[0];
 if(!found.goal&&/^(?:I (?:want|need|am|would)|We (?:need|want|are)|(?:Help (?:me|us)|Let’s|Let's)\b)/i.test(first))found.goal=first.slice(0,700);
 if(/^(?:I |We |build |create |design |improve |redesign )/i.test(first)&&found.name===first)delete found.name;
 if(!found.entry&&/\b(?:proof of concept|poc)\b/i.test(found.goal||''))found.entry='poc';
 else if(!found.entry&&/\b(?:existing|current) (?:app|platform|website|project|site|product|dashboard|portal)|^redesign\b/i.test(found.goal||''))found.entry='existing';
 if(found.output){found.output=normalizedOutputs(found.output);if(!found.output)delete found.output;}
 for(const [k,opts] of Object.entries(choicesFor)){
  if(!found[k])continue;const match=pairs(opts).find(([v,l])=>[v,l,pretty(v)].some(x=>x.toLowerCase()===found[k].toLowerCase()));
  if(match)found[k]=match[0];else delete found[k];
 }
 return found;
}
function setImportNotice(message,focus=false){importStatus=message;if(focus){render();$('brief-status')?.setAttribute('tabindex','-1');$('brief-status')?.focus();}else if($('brief-status'))$('brief-status').textContent=message;}
async function fileImport(files){
 const room=6-state.documents.length-stagedFiles.length;
 if(files.length>room){setImportNotice('Choose up to '+room+' more documents, or remove a source first.',true);return;}
 const id=++requestId,startState=state;
 importBusy=true;setImportNotice('Reading '+files.length+' '+(files.length===1?'document':'documents')+'…');sync();
 const ready=[],errors=[];
 try{
  for(const file of files){
   try{
    const raw=await readProjectArtifact(file);
    if(containsCredential(raw))throw Error('A document appears to include a password, key, or token. Remove it and try again.');
    ready.push({id:crypto.randomUUID(),name:containsCredential(file.name)?'Project document':file.name.slice(0,150),detail:'Ready to analyze',raw});
   }catch(e){errors.push(e.message||'Could not read this document.');}
   if(id!==requestId||state!==startState||!contextStage()||view!=='wizard')return;
  }
  stagedFiles.push(...ready);
  setImportNotice([ready.length?'Documents added. Select Analyze project when ready.':'No new documents were added.',...new Set(errors)].join(' '),true);
 }finally{if(id===requestId){importBusy=false;if(view==='wizard')sync();if($('brief-file')){$('brief-file').value='';$('brief-file').disabled=false;}}}
}
function syncList(kind){
 const root=host.querySelector('[data-editor="'+kind+'"]');
 if(!root)return;
 const rows=[...root.querySelectorAll('.list-row')];
 const values=splitRows(rows.map(row=>row.querySelector('[data-list-input]').value).join('\n')).join('\n');
 if(apply(kind,values)&&kind==='backlog')apply('scope','');
}
const hideImported=k=>{for(const e of host.querySelectorAll('[data-imported="'+k+'"]'))e.hidden=true;};
host.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='technology-search'){technologyIndex=-1;updateTechnologyOptions();return;}
 if(t.hasAttribute('data-design-row')){refError(t);error.textContent='';syncReferenceRows();return;}
 if(t.dataset.listInput){syncList(t.dataset.listInput);clearValidation(t.dataset.listInput);error.textContent='';hideImported(t.dataset.listInput);return;}
 if(t.dataset.key&&t.matches('textarea,input[type=text],input[type=url]')&&apply(t.dataset.key,t.value)){
  hideImported(t.dataset.key);clearValidation(t.dataset.key);error.textContent='';if(t.dataset.key==='projectRepo')updateBuildCheck('repo');if(t.dataset.key==='name')$('workspace-label').textContent=contextStage()?'Workspace setup':p.name||'Workspace setup';
 }
});
host.addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.setupPath==='design'){setDesignPath(t.value);return;}
 if(t.hasAttribute('data-repo-choice')){
  clearValidation('repoChoice');error.textContent='';
  apply('repoStatus',t.value);
  if(t.value!=='link')apply('projectRepo','');
  apply('techDecision',t.value==='none'?noProjectRepository:'');
  refreshSection('tech-section',technicalSection(),t.id);return;
 }
 if(t.id==='brief-file'&&t.files.length&&!importBusy&&!analysis){void fileImport([...t.files]);return;}
 if(t.id==='replace-context'){overwrite=t.checked;return;}
 if(t.dataset.output){const vs=new Set(splitRows(p.output));if(t.checked)vs.add(t.dataset.output);else vs.delete(t.dataset.output);apply('output',outputChoices.map(([v])=>v).filter(v=>vs.has(v)).join('\n'));hideImported('output');return;}
 if(t.dataset.assist){apply('assist',t.checked?[...new Set([...p.assist,t.dataset.assist])]:p.assist.filter(x=>x!==t.dataset.assist));return;}
 if(t.dataset.skill){state.overrides[t.dataset.skill]=t.checked;revision++;ai=null;out=null;save();$('skill-count').textContent=(selected(review()).length+(p.custom?1:0))+' skills in the ZIP';return;}
 if(t.dataset.key&&t.matches('select,input[type=radio]')&&apply(t.dataset.key,t.value)){
  hideImported(t.dataset.key);clearValidation(t.dataset.key);error.textContent='';if(t.dataset.key==='runtime')$('runtime-note').textContent=runtimeNote();
  if(t.dataset.key==='role')$('role-guide').textContent=roleGuides[p.role];
  if(t.dataset.key==='entry'){render();host.querySelector('[name="entry"]:checked')?.focus();}
 }
});
function updateBuildCheck(changed){
 if(!changed){clearValidation('stack');error.textContent='';}
 if($('build-notice'))$('build-notice').innerHTML=buildNotice();
 if(step===1)sync();
}
function hideResult(){
 const ready=designMayContinue(),hasReferences=!!editorReferences().trim();
 if($('analyze-design'))$('analyze-design').disabled=!hasReferences;
 $('back').textContent=returnToReview&&!editNeedsAnalysis()?'Back to review':'Back';
 $('next').disabled=!ready||!!analysis;
 $('next').textContent=ready?(returnToReview?'Save and return to review':'Continue'):(designPath()==='none'&&!starterSystemPlan(p).ready?'Add build technologies first':designReady()?'Choose a scope to continue':'Continue after design review');
}
function previewFile(path){
 if(!out||!Object.hasOwn(out.files,path))return;
 for(const b of host.querySelectorAll('[data-file]'))b.setAttribute('aria-pressed',String(b.dataset.file===path));
 $('file-path').textContent=path;$('file-preview').textContent=out.files[path];
}
host.addEventListener('focusin',e=>{if(e.target.id==='technology-search'){technologyIndex=-1;updateTechnologyOptions();}});
host.addEventListener('focusout',e=>{if(e.target.id==='technology-search'&&!e.relatedTarget?.closest('#technology-options'))updateTechnologyOptions(false);});
host.addEventListener('pointerdown',e=>{if(e.target.closest('[data-tech-option]'))e.preventDefault();});
host.addEventListener('keydown',e=>{
 if(e.target.id!=='technology-search'||e.isComposing)return;
 const results=suggestTechnology(e.target.value,parseTechnology(stackDraftValue()).picked);
 if(e.key==='Escape'){e.preventDefault();updateTechnologyOptions(false);return;}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){
  e.preventDefault();const delta=e.key==='ArrowDown'?1:-1;
  technologyIndex=results.length?(technologyIndex<0?(delta>0?0:results.length-1):(technologyIndex+delta+results.length)%results.length):-1;
  updateTechnologyOptions();return;
 }
 if(e.key==='Enter'){e.preventDefault();if(e.target.getAttribute('aria-expanded')==='true'&&results[technologyIndex])pickTechnology(results[technologyIndex][0]);else if(results.length){technologyIndex=0;updateTechnologyOptions();}}
});
host.onclick=async e=>{
 if(analysis)return;
 const option=e.target.closest('[data-tech-option]');if(option){pickTechnology(option.dataset.techOption);return;}
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.confirmSource){
  for(const key of b.dataset.confirmSource.split(','))if(Object.hasOwn(state.conflicts,key))delete state.conflicts[key];
  revision++;out=null;save();const message=b.closest('p');message.textContent='Values confirmed for this workspace.';message.setAttribute('role','status');return;
 }
 if(b.id==='edit-design'){
  activeDesignPath=noSharedLibrary(p.designDecision)?'none':'enter';designDraft=designValues().join('\n');noLibraryDraft=null;out=null;save();
  refreshSection('design-section',designSection(),'design-editor-heading');return;
 }
 if(b.id==='cancel-design-edit'){
  designDraft=null;noLibraryDraft=null;activeDesignPath=null;save();
  refreshSection('design-section',designSection(),'edit-design');return;
 }
 if(b.id==='analyze-design'){state.kind!=='demo'&&api?runDesignCheck():runDesign();return;}
 if(b.id==='add-custom'||b.id==='edit-custom'){customForm=true;refreshCustom('custom-name');return;}
 if(b.id==='cancel-custom'){customForm=false;refreshCustom(p.custom?'edit-custom':'add-custom');return;}
 if(b.id==='remove-custom'){apply('custom','');apply('customName','');customForm=false;refreshCustom('add-custom');return;}
 if(b.id==='save-custom'){
  const name=$('custom-name').value.trim(),instructions=$('custom-instructions').value.trim();
  if(!name||!instructions){$('custom-error').textContent='Add a name and instructions for this skill.';$(name?'custom-instructions':'custom-name').focus();return;}
  if(containsCredential(name+' '+instructions)){$('custom-error').textContent='Remove apparent credentials before adding this skill.';return;}
  apply('customName',name);apply('custom',instructions);customForm=false;refreshCustom('edit-custom');return;
 }
 if(b.id==='check-stack'){runStackCheck();return;}
 if(b.id==='edit-technology-stack'){
  stackDraft=p.stack;refreshSection('technology-picker',technologyTags(),'technology-search');updateTechnologyOptions(false);return;
 }
 if(b.id==='cancel-technology-stack'){
  stackDraft=null;error.textContent='';refreshSection('technology-picker',stackSection(),'edit-technology-stack');return;
 }
 if(b.id==='save-technology-stack'){
  const problem=stackValidation(stackDraft);
  if(problem){const note=$('validation-stack-edit');note.textContent=problem;note.hidden=false;$('technology-search').focus();return;}
  apply('stack',stackDraft);apply('stackStatus','');
  state.imports=state.imports.filter(key=>key!=='stack');delete state.fieldSources.stack;delete state.conflicts.stack;
  stackDraft=null;save();error.textContent='';
  state.kind==='demo'?runDemoStackCheck():runStackCheck();return;
 }
 if(b.dataset.techRemove){pickTechnology(b.dataset.techRemove,true);return;}
 if(b.hasAttribute('data-remove-unmatched')){
  const {picked,unmatched}=parseTechnology(stackDraftValue());unmatched.splice(Number(b.dataset.removeUnmatched),1);stackDraft=[...picked,...unmatched].join(', ');
  $('technology-picker').outerHTML=technologyTags();updateBuildCheck();$('technology-search').focus();updateTechnologyOptions(false);return;
 }
 if(b.dataset.engineeringRequest){openEngineering(b);return;}
 if(b.hasAttribute('data-brief-prompt')){openBriefPrompt(b);return;}
 if(b.id==='open-engineering-import'){startEngineeringImport(b);return;}
 if(b.id==='add-starter-stack'){returnToReview=false;navigate(1,{validate:false});$('technology-search')?.focus();updateTechnologyOptions(false);return;}
 if(b.id==='record-design-mockup'||b.id==='record-design-fallback'){
  if(b.id==='record-design-fallback'&&!starterSystemPlan(p).ready)return;
  const plan='starter',reviewer='both';
  const decision=b.id==='record-design-mockup'?mockupDecision:recordFallback(plan,reviewer);
  if(!decision)return;
  apply('fallbackPlan',noSharedLibrary(decision)?plan:'');apply('fallbackReviewer',noSharedLibrary(decision)?reviewer:'');
  if(decision!==mockupDecision){for(const [key] of sources)apply(key,'');apply('designExtras','');apply('designSystem','');}apply('designDecision',decision);
  designDraft=null;noLibraryDraft=null;state.designReviewed=designKey();state.designVerdict=null;state.designObserved=null;state.designNeedsSetup=null;out=null;save();
  refreshSection('design-section',designSection(),'design-result-title');return;
 }
 if(b.id==='add-design-ref'){const input=addReference();if(input){syncReferenceRows();input.focus();}return;}
 if(b.hasAttribute('data-remove-ref')){
  const row=b.closest('.reference-row'),near=row.nextElementSibling||row.previousElementSibling;
  row.remove();if(near)near.querySelector('input').focus();else addReference()?.focus();syncReferenceRows();return;
 }
 if(b.dataset.file){previewFile(b.dataset.file);return;}
 if(b.dataset.edit){returnToReview=true;navigate(Number(b.dataset.edit),{validate:false,editing:true});return;}
 if(b.dataset.add||b.dataset.remove){
  const kind=b.dataset.add||b.dataset.remove,root=b.closest('.row-editor'), rows=root.querySelector('[data-list-rows]');
  if(b.dataset.remove){const row=b.closest('.list-row'),next=row.nextElementSibling||row.previousElementSibling;row.remove();renumber(rows);syncList(kind);hideImported(kind);if(next){next.querySelector('[data-list-input]').focus();return;}}
  insertListRow(rows,kind)?.focus();return;
 }
 if(b.dataset.removeDoc){
  const id=b.dataset.removeDoc;stagedFiles=stagedFiles.filter(x=>x.id!==id);state.documents=state.documents.filter(d=>d.id!==id);
  if(id.startsWith('demo-'))state.removedSampleFiles=[...new Set([...(state.removedSampleFiles||[]),id])];
  const orphaned=state.imports.filter(k=>state.fieldSources[k]?state.fieldSources[k].includes(id):!state.documents.some(d=>d.keys.includes(k)));
  state.imports=state.imports.filter(k=>!orphaned.includes(k));
  for(const k of orphaned){delete state.fieldSources[k];delete state.conflicts[k];apply(k,'',false);}
  if(orphaned.some(k=>['designSystem','figma','storybook','repo','package','guidelines'].includes(k))){state.designReviewed=undefined;designDraft=null;apply('designDecision','',false);}
  save();
  setImportNotice(orphaned.length?'Source removed. Suggestions that depended on that file were cleared. Your manual edits were kept.':'Source removed. Your remaining answers were kept.',true);return;
 }
 if(b.id==='edit-context'){state.contextDoneBefore=true;state.contextDone=false;save();render(true);window.scrollTo(0,0);return;}
 if(b.dataset.move){const row=b.closest('.feature-row'),target=b.dataset.move==='-1'?row.previousElementSibling:row.nextElementSibling;if(target)moveRow(row,target,b.dataset.move==='1');b.focus();return;}
 if(b.id==='download'&&out){
  try{
   const url=URL.createObjectURL(new Blob([zip(out.files)],{type:'application/zip'})),a=document.createElement('a');
   a.href=url;a.download=out.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);$('export-status').textContent='Workspace ZIP generated. Open your browser downloads.';
  }catch(e){$('export-status').textContent='Download stopped: '+e.message+' Return to Review and generate the workspace again.';}
 }
 if(b.id==='copy'&&out){const s=$('export-status');try{await navigator.clipboard.writeText(out.bootstrap);s.textContent='Starter prompt copied. Paste it into your AI session.';}catch{
  $('bundle-details').open=true;previewFile('BOOTSTRAP.md');const d=$('file-preview'),r=document.createRange();r.selectNodeContents(d);getSelection()?.removeAllRanges();getSelection()?.addRange(r);d.focus();s.textContent='Starter prompt selected. Copy it from the file preview.';
 }}
 if(b.id==='live'&&api&&state.kind==='demo'){
  const abort=new AbortController();
  const run=beginStages('live','Analyzing your workspace','Foundry is asking the configured AI provider to review your current setup.',[
   'Waiting for the provider’s response'
  ],()=>abort.abort());
  if(!run)return;
  try{
   const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(45000)]);
   const response=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...p,selectedSkills:selected(review())}),signal});
   const data=await response.json();if(!response.ok)throw Error(data.error||'Analysis failed.');
   if(analysis!==run)return;
   ai=validateAI(data.analysis);endStages();render();
   $('analysis-status').textContent='Live analysis is ready to review.';
   $('live')?.focus();
  }catch(err){
   if(analysis!==run)return;
   endStages(true);if($('analysis-status'))$('analysis-status').textContent='Live analysis unavailable. Rule-based recommendations still work. '+err.message;
  }
 }
 if(b.id==='live'&&api&&state.kind!=='demo')void runLiveAnalysis();
 if(b.id==='export-review')navigate(4,{validate:false});
};
function renumber(editor){
 const all=[...editor.querySelectorAll('.list-row')];
 all.forEach((item,i)=>{
  const input=item.querySelector('[data-list-input]'),f=listFields[input.dataset.listInput],n=i+1;
  input.setAttribute('aria-label',f.one+' '+n);
  item.querySelector('[data-remove]').setAttribute('aria-label','Remove '+f.one.toLowerCase()+' '+n);
  if(item.matches('.feature-row')){
   item.querySelector('.feature-rank').textContent=n;
   item.querySelector('[data-move="-1"]').setAttribute('aria-label','Move feature '+n+' up');
   item.querySelector('[data-move="1"]').setAttribute('aria-label','Move feature '+n+' down');
  }
 });
 return all;
}
function insertListRow(rows,kind,after=null,value=''){
 if(rows.children.length>=maxListRows){error.textContent='Use up to '+maxListRows+' items in this list.';return null;}
 if(after)after.insertAdjacentHTML('afterend',listRow(kind,value,rows.children.length));
 else rows.insertAdjacentHTML('beforeend',listRow(kind,value,rows.children.length));
 const row=after?after.nextElementSibling:rows.lastElementChild;
 renumber(rows);
 return row.querySelector('[data-list-input]');
}
host.addEventListener('keydown',e=>{
 const kind=e.target.dataset.listInput;
 if(!kind||e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
 e.preventDefault();
 const row=e.target.closest('.list-row'),rows=row.parentElement;
 if(!e.target.value.trim()&&row.nextElementSibling){row.nextElementSibling.querySelector('[data-list-input]').focus();return;}
 insertListRow(rows,kind,row)?.focus();
});
host.addEventListener('paste',e=>{
 const input=e.target.closest('[data-design-row]');
 if(!input)return;
 const rows=referencePasteRows(e.clipboardData?.getData('text/plain'));
 if(rows.length<2)return;
 e.preventDefault();
 if(referenceInputs().length+rows.length-1>16){error.textContent='Add up to 16 references. Paste fewer lines.';return;}
 input.value=rows.shift();refError(input);
 let last=input;
 for(const row of rows)last=addReference(row,last.closest('.reference-row'));
 syncReferenceRows();last.focus();$('design-input-status').textContent='References added. Review the list before analyzing.';
});
host.addEventListener('paste',e=>{
 const kind=e.target.dataset.listInput, pasted=e.clipboardData?.getData('text/plain');
 if(!kind||!pasted||!/[\r\n]/.test(pasted))return;
 const incoming=splitRows(pasted);
 if(!incoming.length)return;
 e.preventDefault();
 const input=e.target,a=input.selectionStart,b=input.selectionEnd;
 const left=input.value.slice(0,a),right=input.value.slice(b);
 let row=input.closest('.list-row');const rows=row.parentElement;
 if(rows.children.length+incoming.length-1>maxListRows){error.textContent='This paste would exceed '+maxListRows+' items. Paste a smaller list.';return;}
 if(incoming.length===1)input.value=left+incoming[0]+right;
 else{
  input.value=left+incoming[0];
  let added=null;
  incoming.slice(1).forEach((value,i)=>{added=insertListRow(rows,kind,row,value+(i===incoming.length-2?right:''));row=added.closest('.list-row');});
  added?.focus();
 }
 syncList(kind);hideImported(kind);
});
function moveRow(row,target,after){
 const editor=row.closest('.row-editor');target[after?'after':'before'](row);
 const all=renumber(editor);syncList('backlog');hideImported('backlog');
 editor.querySelector('[data-reorder-status]').textContent='Feature moved to position '+(all.indexOf(row)+1)+'.';
}
// The keyboard-accessible picker and native file drop share the same import path.
for(const type of ['dragenter','dragover','dragleave','drop'])host.addEventListener(type,e=>{
 const zone=e.target.closest('#attachment-drop');
 if(!zone||!Array.from(e.dataTransfer?.types||[]).includes('Files'))return;
 e.preventDefault();
 if(type==='dragleave'){if(!zone.contains(e.relatedTarget))zone.classList.remove('is-dragging');return;}
 if(type==='drop'){zone.classList.remove('is-dragging');if(!importBusy&&!analysis&&e.dataTransfer.files.length)void fileImport([...e.dataTransfer.files]);return;}
 if(!importBusy){zone.classList.add('is-dragging');e.dataTransfer.dropEffect='copy';}
});
host.addEventListener('dragstart',e=>{if(!e.target.matches('.drag-handle'))return;drag=e.target.closest('.feature-row');e.dataTransfer.setData('text/plain','Reorder feature');e.dataTransfer.effectAllowed='move';drag.classList.add('dragging');});
host.addEventListener('dragover',e=>{const row=e.target.closest('.feature-row');if(row&&drag&&drag!==row){e.preventDefault();e.dataTransfer.dropEffect='move';}});
host.addEventListener('drop',e=>{const row=e.target.closest('.feature-row');if(!row||!drag||drag===row)return;e.preventDefault();const rect=row.getBoundingClientRect();moveRow(drag,row,e.clientY>rect.top+rect.height/2);drag.classList.remove('dragging');drag=null;});
host.addEventListener('dragend',()=>{drag?.classList.remove('dragging');drag=null;});

// Demo mode is a guided, read-only walkthrough: every control stays visually normal, but only
// navigation and the review/analysis actions below actually do anything. Dropdowns are the one
// exception — they can be opened and browsed, but a selection never sticks (see the change guard).
const demoAllowedIds=new Set(['next','back','analyze-design','live','download','copy','export-review','cancel-analysis','close-engineering','copy-engineering','close-brief-prompt','copy-brief-prompt','edit-design','cancel-design-edit','edit-technology-stack','cancel-technology-stack','save-technology-stack','open-engineering-import','close-engineering-import']);
function demoAllowedTarget(el){
 if(el.closest('[data-step],[data-edit],[data-file],[data-engineering-request],[data-brief-prompt]'))return true;
 const btn=el.closest('button');
 return !!btn&&demoAllowedIds.has(btn.id);
}
function guardDemoEdit(e){
 if(!demoLocked())return;
 const el=e.target.closest('button,a,label,input[type="radio"],input[type="checkbox"],input[type="file"],[data-tech-option],.drag-handle');
 if(!el||demoAllowedTarget(el))return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
}
host.addEventListener('click',guardDemoEdit,true);
host.addEventListener('keydown',e=>{
 if(!demoLocked())return;
 if(e.key==='Enter'&&e.target.dataset?.listInput){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();}
},true);
host.addEventListener('paste',e=>{if(demoLocked()){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();}},true);
host.addEventListener('dragstart',e=>{if(demoLocked()){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();}},true);
host.addEventListener('drop',e=>{if(demoLocked()){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();}},true);
host.addEventListener('change',e=>{
 if(!demoLocked())return;
 if(e.target.tagName==='SELECT'){
  const original=e.target.dataset.demoLock;
  if(original!==undefined&&e.target.value!==original)e.target.value=original;
  e.stopPropagation();e.stopImmediatePropagation();return;
 }
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
},true);

surface('landing',false);

fetch('/api/status',{cache:'no-store',signal:AbortSignal.timeout(2800)}).then(r=>r.ok?r.json():null).then(r=>{api=r?.live===true;if(api&&step===4&&view==='wizard'&&!analysis)render();}).catch(()=>{});

if(wasInWizard&&state){surface('wizard',false);if(contextStage()&&!state.contextDoneBefore)void preloadProjectFiles();}
