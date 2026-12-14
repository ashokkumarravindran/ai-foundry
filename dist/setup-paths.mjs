import {buildContext,stackValidation} from './technology.mjs';

export const mockupDecision='Mockups and user flows only. Approved design references are still missing or inaccessible. Do not write implementation code or invent approved components.';
export const designPending='Design references pending. Ask the team which design and code sources are approved; do not assume any library is approved.';
const noShared='Team confirmed there is no shared library.';
export const noSharedLibrary=decision=>decision===noShared||String(decision||'').startsWith(noShared+' ');
export const fallbackPlans={
 existing:'Review existing product patterns before proposing anything new.',
 starter:'Propose a project-local starter design system based on the confirmed front-end stack; keep all foundations provisional.'
};
export const reviewerRoles={
 design:'Design lead',
 engineering:'Engineering lead',
 both:'Design and engineering leads'
};
export function recordFallback(plan,reviewer){
 return Object.hasOwn(fallbackPlans,plan)&&Object.hasOwn(reviewerRoles,reviewer)
  ?noShared+' '+fallbackPlans[plan]+' Review with '+reviewerRoles[reviewer]+'. Do not create a shared component library without approval.'
  :'';
}
export function engineeringRequest(profile,answers={}){
 const c=buildContext(profile), questions=[];
 if(!c.picked.length){
  if(answers.stack==='undecided')questions.push('Who should decide the front-end stack and component library, and when should we expect that decision?');
  else if(answers.stack==='chosen')questions.push('What tools will we use to build the interface? Please name the front-end technology (e.g. React or HTML and JavaScript).');
  else questions.push('Has the team chosen how to build the interface? If yes, could you share the front-end framework or platform (e.g. React or HTML and JavaScript)?');
 }
 if(c.unmatched.length)questions.push('Can you confirm the correct names or versions for '+c.unmatched.join(', ')+'?');
 if(!c.repository&&!c.noRepo)questions.push(answers.repo==='exists'?'Could you share the project repository link and tell me how to request access?':'Where will the project code live? Please share the repository link if it already exists.');
 if(!questions.length)return null;
 return 'Hi! I’m setting up an AI design workspace'+(profile.name?' for '+profile.name:'')+'. Could you help confirm the details below?\n\n'+questions.join('\n')+'\n\nThanks!';
}
export function buildGuideSummary(profile,answers={}){
 const c=buildContext(profile);
 return {
  stackKnown:c.picked.length>0,repoKnown:!!c.repository||c.noRepo,
  stackStatus:!c.picked.length?({chosen:'Engineering chose a stack; I need the details.',undecided:'Engineering hasn’t decided on a stack yet.',unknown:'I don’t know whether engineering chose a stack.'}[answers.stack]||''): '',
  repoStatus:!c.repository&&!c.noRepo&&answers.repo==='exists'?'I’m waiting for the Git repository link or access.':'',
  request:engineeringRequest(profile,answers)
 };
}

export function starterSystemPlan(profile){
 const tech=buildContext(profile);
 const stack=tech.picked.join(', ');
 const ready=!stackValidation(profile.stack);
 const implementation=tech.picked.some(x=>['React','React 19','Next.js'].includes(x))?'Reusable React components and shared style values.':
  tech.picked.some(x=>['Vue','Nuxt'].includes(x))?'Reusable Vue components with shared styles.':
  tech.picked.includes('Angular')?'Reusable Angular components with shared styles.':
  tech.picked.includes('SwiftUI')?'Reusable SwiftUI views that support text scaling.':
  tech.picked.includes('Flutter')?'Reusable Flutter widgets and app theme settings.':
  tech.picked.includes('HTML')?'Accessible HTML patterns and reusable CSS styles.':
  'Use the selected stack’s own component and styling conventions.';
 return {
  stack,technologies:tech.picked,ready,implementation,
  lead:ready?'Based on your front-end stack: '+stack+'.':'Confirm the front-end technologies in Build context first.',
  scope:'Colors, typography, spacing, and accessible components for the first user flow.'
 };
}
