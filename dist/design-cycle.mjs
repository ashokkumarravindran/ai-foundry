export const cycleFile='ux/experience/design-cycle.md';
export const designActions=['record-discovery','confirm-direction','review-design','record-feedback','invalidate-design-review'];
export const designReviewChecks=['user-goal','interaction-and-recovery','accessibility','design-system','evidence-and-scope'];

export function designCycleFiles(files,chosen,nativeReviewer){
 const outputs={};
 const routes={
  prototype:['Design prototypes','ux-architect','Agree the core flow and states; review a real prototype or its exported representation.'],
  blueprint:['Service blueprints','ux-architect','Map the service across user actions, operations and handoffs.'],
  journey:['User journey maps','ux-architect','Trace the journey, pain points and recovery paths; label evidence.'],
  documentation:['Design documentation','ux-architect','Record behavior, decisions, acceptance checks and constraints.'],
  persona:['Personas','ux-architect','Ground audience needs in evidence or mark the persona provisional.'],
  handoff:['Working code','implementation-partner','Begin only after current design review and separate build approval.']
 };
 for(const [type,[outcome,lead,purpose]] of Object.entries(routes)){
  outputs[type]={outcome,requested:chosen.includes(outcome),lead,purpose,checks:'qa-reviewer',handoff:['blueprint','journey','documentation','handoff'].includes(type)?'handoff':null,template:'ux/templates/'+type+'.json'};
 }
 files['ux/experience/outcome-routing.json']=JSON.stringify(outputs,null,2)+'\n';
 files[cycleFile]=[
  '# From a first question to a reviewed design','',
  'Stay the designer’s single partner. Do not choose a feature merely because it is first in the backlog. Do not start laying out screens or writing production code while the problem is still unclear.',
  '',
  '## 1. Choose where to start','',
  'Run node scripts/readiness.mjs design-next. Reuse a previously selected feature when the designer is resuming it. Otherwise suggest one feature from the project’s proposed starting points and explain why in one sentence. Offer up to two other real features from the backlog, plus **Something else**. Do not fabricate new scope or assume acceptance.',
  '',
  '## 2. Check the research, then facilitate','',
  'Read the brief and available evidence first. If research availability is unclear, ask: **Use the research we already have / I can share research / No research yet / Not sure / Something else**. Do not mistake statements in a brief, example personas, or comments from an AI for user research. Read shared evidence only when authorized.',
  'Ask one consequential question at a time. Skip what is already known. Offer a recommended choice with a reason, up to two viable options, and **Something else** or **Not sure yet**. Accept free text. When the current runtime has no choice buttons, use a short numbered list. Adapt the options to this project, not the demo.',
  'Work through the intended user group, their goal or obstacle, what is in or out, and how you’ll know the design works. If there is no usable research, compare at least two plausible approaches. Mark user needs and predicted outcomes as hypotheses, give each a way to validate it, and record why the user chose a direction. Never invent a persona’s demographics or treat speculation as fact.',
  'Record this as **record-discovery**. Research not shared stays unverified; independent brainstorming can still proceed. Where the team has research and a direction, do not force redundant questions or a new brainstorm.',
  '',
  '## 3. Confirm direction, then design','',
  'Summarize users, goal, requirements, in scope, out of scope, and success checks. Ask the designer to confirm or correct the direction once. Use **confirm-direction** only after explicit confirmation. Record confirmed decisions in the ledger; a changed direction makes any earlier build approval stale.',
  'Run **preflight** with task **design-deliverable** and the exact feature name, then make the agreed design. The lighter **design** task remains available for discovery, brainstorming and clearly labeled exploration. Choose the relevant template and skill from outcome-routing.json. Save the design and its structured review record under ux/work/. Use the Design System Guardian when reuse is involved. If a suggested skill was excluded, follow this playbook without claiming it ran. Keep working-code implementation separate.',
  '',
  '## 4. Review before presenting','',
  'Run the deliverable format check. Then review the actual design or exported representation against the confirmed goal, flow and recovery, accessibility, design-system evidence, and scope. Return findings with severity, evidence, and a fix. Say what you did not test.',
  nativeReviewer?'Delegate one bounded, read-only pass to the UX Reviewer when supported and permitted. Give it the design and scope, not the author’s self-assessment. If you cannot delegate, ask for a human reviewer or do a separately labeled second pass.':'Ask for an independent human or runtime reviewer when possible. Otherwise do a separate self-review and say it is not independent. This export does not assume native subagent support.',
  'Record **review-design** with the structured outcome and actual design files. Use **present-design** preflight before presenting a reviewed result. Fix blockers and important findings before marking it ready. A changed file needs a new review. A passing check verifies the recorded workflow and file versions, not design quality or that a reviewer is independent.',
  '',
  '## 5. Close the feedback loop','',
  'After showing the reviewed design, ask the human reviewer what works, what should change, and why. Compare each item with the research, confirmed direction, and evidence. Record the review reference, the comment, whether it’s supported or uncertain, the decision (accept, defer, decline, or needs evidence), and the reason.',
  'Use **record-feedback**. An accepted change needs another review of the revised work; changes to goals, users, requirements or scope need explicit reconfirmation first. Keep feedback about future scope open rather than slipping it into the current design. Only start code with current reviewed design and separately recorded build approval.',
  '',
  '## Record commands','',
  'Use node scripts/readiness.mjs record your-event.json with the shapes in ux/templates/design-cycle-events.json. Examples are placeholders, not evidence or approval. Run design-next "Exact feature" or status to pick up where you left off. Record the named human and decision source when they confirm direction or accept feedback.',
  ''
 ].join('\n');
 files['ux/templates/design-cycle-events.json']=JSON.stringify({
  common:{id:'Use a unique ID',target:'Exact feature name',by:'Named person or reviewer for this action',at:'ISO date/time of record',source:'Exact source or decision reference',note:'What was established'},
  'record-discovery':{discovery:{research:'available | none | not-shared',users:['Intended user group'],goal:'What that user needs to accomplish',evidence:[{ref:'Specific evidence reference',summary:'What the evidence supports'}],assumptions:[{claim:'An unverified assumption',nextCheck:'How the team will test it'}],options:[{label:'Option one',tradeoff:'Trade-off'},{label:'Option two',tradeoff:'Trade-off'}],preferred:'One of the options (leave blank if the evidence already resolves the choice)'}},
  'confirm-direction':{direction:{users:['Confirmed user group'],goal:'Confirmed user goal',requirements:['Testable requirement'],inScope:['What we will design'],outOfScope:['What we won’t design'],successChecks:['How we will evaluate it']}},
  'review-design':{review:{artifact:'ux/work/outcome.json',designFiles:['ux/work/design.md'],method:'independent-agent | human-review | separate-self-review',verdict:'ready | revise',checks:designReviewChecks.map(area=>({area,status:'pass | finding | untested',note:'What was checked or why it could not be'})),findings:[{severity:'blocker | important | minor',evidence:'Observed issue',fix:'Proposed correction'}],addressedFeedback:[]}},
  'record-feedback':{feedback:{reviewId:'ID of the review the human saw',observation:'Specific comment or critique',assessment:'supported | uncertain | conflicts',disposition:'accept | defer | decline | needs-evidence',reason:'Why and what happens next',changesDirection:false}},
  preflight:{task:'design-deliverable | present-design | implementation',scope:'Exact feature name'}
 },null,2)+'\n';
}

export function createDesignCycle(helpers){
 const {concrete,object,designActions,designReviewChecks,fileHash,validateArtifact,readJson}=helpers;
 const state=new Map();
 const list=v=>Array.isArray(v)&&v.length>0&&v.every(concrete);
 const say=(condition,message)=>{if(!condition)throw Error(message);};
 const get=scope=>state.get(scope)||{discovery:null,direction:null,review:null,reviews:new Map(),pending:new Map()};
 function snapshot(scope){
  const {discovery,direction,review,pending}=get(scope);
  let current=false;
  if(review){try{current=Object.entries(review.hashes).every(([path,hash])=>fileHash(path)===hash);}catch{}}
  const canPresent=!!direction&&review?.verdict==='ready'&&current&&!pending.size;
  const stage=!discovery?'discover':!direction?'confirm-direction':pending.size?'respond-to-feedback':!review?'design':!canPresent?'revise-and-review':'ready-for-designer';
  return {scope,stage,research:discovery?.research||null,discoveryId:discovery?.id||null,directionId:direction?.id||null,reviewId:review?.id||null,reviewMethod:review?.method||null,reviewCurrent:current,canPresent,pendingFeedback:[...pending.keys()]};
 }
 function record(e,live){
  const s=get(e.target);
  if(e.action==='record-discovery'){
   const d=e.discovery;
   say(object(d)&&['available','none','not-shared'].includes(d.research)&&list(d.users)&&concrete(d.goal),'Record research availability, intended users, and their goal first.');
   say(Array.isArray(d.evidence)&&d.evidence.every(x=>object(x)&&concrete(x.ref)&&concrete(x.summary)),'List specific research references and what they support.');
   say(Array.isArray(d.assumptions)&&d.assumptions.every(x=>object(x)&&concrete(x.claim)&&concrete(x.nextCheck)),'Label assumptions and give each a way to test it.');
   say(d.research==='available'?d.evidence.length>0:d.evidence.length===0&&d.assumptions.length>0,'Available research needs evidence. Without usable research, use explicit assumptions and validation checks, not claimed evidence.');
   say(Array.isArray(d.options)&&d.options.every(x=>object(x)&&concrete(x.label)&&concrete(x.tradeoff))&&new Set(d.options.map(x=>x.label)).size===d.options.length,'Describe the alternatives and trade-offs.');
   if(d.research!=='available'||d.options.length)
    say(d.options.length>=2&&d.options.some(x=>x.label===d.preferred),'Compare at least two distinct approaches and record the preferred option.');
   s.discovery={id:e.id,research:d.research};s.direction=null;s.review=null;
  }
  if(e.action==='confirm-direction'){
   const d=e.direction;
   say(s.discovery,'Record discovery before confirming a design direction.');
   say(object(d)&&concrete(d.goal)&&['users','requirements','inScope','outOfScope','successChecks'].every(k=>list(d[k])),'Confirm users, goal, requirements, scope boundaries, and success checks.');
   s.direction={id:e.id};s.review=null;
  }
  if(e.action==='review-design'){
   say(s.direction,'Confirm the design direction before reviewing a deliverable.');
   const v=e.review;
   say(object(v)&&concrete(v.artifact)&&list(v.designFiles)&&v.designFiles.length<=12&&!v.designFiles.includes(v.artifact)&&new Set(v.designFiles).size===v.designFiles.length,'Review must reference the outcome record and distinct actual design files.');
   say(['independent-agent','human-review','separate-self-review'].includes(v.method)&&['ready','revise'].includes(v.verdict),'Record how the review happened and whether the design is ready.');
   say(Array.isArray(v.checks)&&v.checks.length===designReviewChecks.length&&designReviewChecks.every(area=>v.checks.some(c=>object(c)&&c.area===area&&['pass','finding','untested'].includes(c.status)&&concrete(c.note))),'Report each design review check with evidence or a reason it was untested.');
   say(Array.isArray(v.findings)&&v.findings.every(f=>object(f)&&['blocker','important','minor'].includes(f.severity)&&concrete(f.evidence)&&concrete(f.fix)),'Each review finding needs severity, evidence and a fix.');
   say(!v.checks.some(c=>c.status==='finding')||v.findings.length>0,'Explain any review finding.');
   say(v.verdict!=='ready'||!v.findings.some(f=>f.severity!=='minor'),'Fix important or blocking findings before marking the design ready.');
   say(Array.isArray(v.addressedFeedback)&&v.addressedFeedback.every(x=>s.pending.has(x)),'Addressed feedback must refer to pending feedback on this feature.');
   if(live){
    const artifact=readJson(v.artifact), errors=validateArtifact(artifact);
    say(artifact.scope===e.target,'The outcome must match the reviewed feature.');
    say(artifact.type!=='handoff','Review a design outcome before implementation, not its eventual code handoff.');
    say(!errors.length,'The reviewed outcome did not pass its format check: '+errors.join(' '));
    e.review.hashes=Object.fromEntries([v.artifact,...v.designFiles].map(path=>[path,fileHash(path)]));
   }
   const paths=[v.artifact,...v.designFiles];
   say(object(v.hashes)&&Object.keys(v.hashes).length===paths.length&&paths.every(p=>typeof v.hashes[p]==='string'&&/^[a-f0-9]{64}$/.test(v.hashes[p])),'Review file hashes must be recorded by the checker.');
   const designHashes=Object.fromEntries(v.designFiles.map(path=>[path,v.hashes[path]]));
   if(v.verdict==='ready')for(const id of v.addressedFeedback){
    const previously=s.pending.get(id);
    say(JSON.stringify(Object.entries(previously).sort())!==JSON.stringify(Object.entries(designHashes).sort()),'Accepted feedback needs a revised design, not just an updated review note.');
   }
   s.reviews.set(e.id,designHashes);s.review={id:e.id,verdict:v.verdict,method:v.method,hashes:v.hashes};
   if(v.verdict==='ready')for(const id of v.addressedFeedback)s.pending.delete(id);
  }
  if(e.action==='record-feedback'){
   const f=e.feedback;
   say(object(f)&&s.reviews.has(f.reviewId)&&concrete(f.observation)&&concrete(f.reason)&&
    ['supported','uncertain','conflicts'].includes(f.assessment)&&['accept','defer','decline','needs-evidence'].includes(f.disposition)&&typeof f.changesDirection==='boolean',
    'Tie feedback to an existing review and record what was said, how it compares to evidence, and why you accepted or deferred it.');
   say(!f.changesDirection||f.disposition==='accept','Only an accepted change can change the confirmed direction.');
   say(f.assessment!=='uncertain'||['defer','needs-evidence'].includes(f.disposition),'Validate uncertain feedback before accepting it.');
   say(f.assessment!=='conflicts'||f.disposition!=='accept'||f.changesDirection,'Accepting feedback that conflicts with the evidence requires explicit direction reconfirmation.');
   if(f.disposition==='accept'){s.pending.set(e.id,s.reviews.get(f.reviewId));s.review=null;if(f.changesDirection)s.direction=null;}
  }
  if(e.action==='invalidate-design-review'){say(!live,'Only a reviewed workspace update can mark an earlier review stale this way.');s.review=null;}
  state.set(e.target,s);
  return e.action==='record-discovery'||e.action==='confirm-direction'||e.action==='record-feedback'&&e.feedback.changesDirection;
 }
 return {snapshot,record,has:scope=>state.has(scope),isAction:action=>designActions.includes(action)};
}
