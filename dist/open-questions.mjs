import {engineeringLink} from './engineering-help.mjs';

export const questionFile='ux/governance/open-questions.md';
const shapes={
 stack:['What front-end tools should we build with?','Before implementation','Engineering','Check the project brief or approved repository config. If the choice is still unclear, ask engineering.'],
 'stack-conflict':['Which build details are current?','Before implementation','Engineering','Check the authoritative brief or repository configuration. Ask engineering to settle conflicting answers.'],
 'repo-setup':['Who will set up the project’s code repository?','Before editing project code','Engineering','Get the new repository link and verify access when it is available.'],
 'repo-location':['Where does the project code live?','Before editing project code','Engineering','Use a confirmed repository link and verify access; do not guess or create a repository without approval.'],
 'repo-access':['Can we access the project’s code?','Before editing project code','Engineering','Verify the target repository and approved access. Ask for access only if the read-only check cannot verify it.'],
 components:['Which components should we reuse?','Before using shared components in code','Design system owner and engineering','Check approved design guidance against the actual component package. Ask the team if the mapping is unverified.'],
 compatibility:['Does the component library work with this front end?','Before using shared components in code','Engineering','Verify the approved integration and supported version in the project or library guidance. If uncertain, do not substitute a library.'],
 version:['Which version of the design system are we using?','Before importing components','Engineering','Read the package manifest and lockfile first. Record the exact approved package and version, or ask engineering if the files do not settle it.'],
 'design-conflict':['Which design references are approved?','Before relying on the shared library','Design system owner and engineering','Check which links and package are current. If sources conflict, get a decision rather than assuming.'],
 'figma-access':['Can we use the shared Figma library?','Before relying on the Figma library','Design system owner','Check the shared library and authorized access first. If it’s unavailable, ask its owner; don’t claim that the library was checked.'],
 'design-review':['Who has signed off on the starter design system?','Before building or sharing the starter system','Design and engineering leads','Get explicit sign-off on design and engineering fit. Until then, keep the work provisional.']
};

export function openQuestions(issues=[]){
 const groups=new Map();
 for(const issue of issues){
  const id=issue.contact||'step-'+issue.step;
  const info=Object.hasOwn(shapes,id)?shapes[id]:[issue.text,'Before the work that depends on it','Project team','Check relevant project evidence and ask the appropriate owner only if needed.'];
  const previous=groups.get(id);
  const context=[...new Set([...(previous?.context||[]),issue.text])];
  groups.set(id,{id,step:previous?.step??issue.step,contact:issue.contact,question:info[0],due:info[1],owner:info[2],verify:info[3],restrictsScope:!!(issue.blocking||previous?.restrictsScope),context});
 }
 return [...groups.values()].sort((a,b)=>Number(b.restrictsScope)-Number(a.restrictsScope));
}
export function questionLedger(questions){
 const safe=value=>String(value??'').replace(/[\r\n]+/g,' ').replace(/[<>]/g,'');
 return `# Open questions

This is the list captured at export. For current questions and resolutions run node scripts/readiness.mjs status. Resolve or reopen a question in decisions.json with the record command. See policy.md for the rules and ux/initialization.md for usage.

${questions.length?questions.map(q=>`## ${safe(q.question)} [${q.id}]
- Status: Open
- Checkpoint: ${safe(q.due)}
- Who can answer: ${safe(q.owner)}
- Work affected: ${safe(q.context.join(' '))}
- How to check: ${safe(q.verify)}
- Resolution, evidence, and date: Not recorded.
`).join('\n'):'No questions were recorded at setup. Record new questions through the checker when they affect upcoming work.'}
`;
}

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderOpenQuestions(issues,{packaged=false}={}){
 const questions=openQuestions(issues);
 if(!questions.length)return '';
 const scope=questions.filter(q=>q.restrictsScope),later=questions.filter(q=>!q.restrictsScope);
 const category=step=>step===1?'Build context':step===2?'Design system':'Project setup';
 const group=(label,items)=>!items.length?'':`<div class="question-group"><h4>${label}</h4><ul>${items.map(q=>{
  const action=engineeringLink(q.contact);
  return `<li>
   <div class="question-summary"><div class="question-title"><strong>${escape(q.question)}</strong><span class="question-topic">${category(q.step)}</span></div>
   <p>${escape(q.due)} <span aria-hidden="true">·</span> ${escape(q.owner)}</p></div>
   ${action?`<div class="question-actions">${action}</div>`:''}
  </li>`;
 }).join('')}</ul></div>`;
 return `<section class="workspace-questions" aria-labelledby="open-questions-title"><div class="questions-heading"><h3 id="open-questions-title">Open questions</h3><span>${questions.length} open</span></div>
 <p>${packaged?'These questions are in your ZIP. Your AI partner should bring them up only when they affect the task.':'You can finish setup without answering these now. Each question shows when you’ll need an answer. Other work can continue.'}</p>
 ${group('Limits what you can do next',scope)}${group('Check when needed',later)}
 </section>`;
}
