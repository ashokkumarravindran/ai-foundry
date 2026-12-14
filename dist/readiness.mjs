import {designPending,mockupDecision,noSharedLibrary,starterSystemPlan} from './setup-paths.mjs';
import {buildContext} from './technology.mjs';

const match=(value,re)=>re.test(String(value||'').trim());
export function designIdentity(refs={}){
 const packageGrove=match(refs.package,/^@newjersey\/njwds(?:@[\w.^~-]+)?$/i);
 const repoGrove=match(refs.repo,/^https:\/\/github\.com\/newjersey\/njwds\/?$/i);
 const docsGrove=[refs.storybook,refs.guidelines].some(v=>match(v,/^https:\/\/(?:storybook\.)?grove\.nj\.gov(?:[/?#]|$)/i));
 if(refs.package&&!packageGrove)return '';
 return packageGrove||repoGrove||docsGrove?'NJ Grove':'';
}
export function workspaceState(profile,report={}){
 const tech=buildContext(profile);
 const mockups=profile.designDecision===mockupDecision;
 const fallback=noSharedLibrary(profile.designDecision);
 const starterReady=fallback&&starterSystemPlan(profile).ready;
 const catalog=report.grove&&!!report.components?.length;
 const fit=catalog&&(report.reactFit===true||tech.picked.includes('HTML')&&tech.picked.includes('JavaScript')&&!tech.picked.some(x=>/React|Next\.js|Vue|Nuxt|Angular|Svelte|Astro|Flutter|SwiftUI|Android|Salesforce|ServiceNow|Power Apps|WordPress/.test(x)));
 const issues=[];
 const add=(step,text,blocking,contact)=>issues.push({step,text,blocking,...(contact?{contact}:{})});
 const conflicts=report.inputConflicts||[];
 if(conflicts.some(k=>['stack','projectRepo','techDecision'].includes(k)))add(1,'Resolve conflicting build details in the project files.',true,'stack-conflict');
 if(conflicts.some(k=>['designSystem','package','repo','storybook','figma','guidelines'].includes(k)))add(2,'Resolve conflicting design-system details in the project files.',true,'design-conflict');
 if(!tech.picked.length)add(1,profile.stackStatus==='undecided'?'Have engineering decide the build stack before implementation.':'Confirm at least one build technology with engineering.',true,'stack');
 if(tech.unmatched.length)add(1,'Confirm the technologies or versions that Foundry could not match.',true,'stack');
 if(tech.noRepo)add(1,'Set up a project repository before integrating production code.',false,'repo-setup');
 else if(!tech.repository)add(1,profile.repoStatus==='exists'?'Get the existing repository link and request access.':'Confirm where the project code lives or whether a repository needs to be created.',false,profile.repoStatus==='exists'?'repo-access':'repo-location');
 else add(1,'Verify repository access and project conventions in the AI tool before editing code.',false,'repo-access');
 if(!catalog&&!fallback)add(2,(profile.designDecision===designPending||mockups)?'Get the approved design-system references or access before relying on a library.':'Verify an approved component library and its code mapping before relying on it.',true,'components');
 if(catalog&&tech.picked.length&&!fit)add(2,'Confirm that the component package works with the selected build technologies.',true,'compatibility');
 if(catalog&&fit&&!mockups&&!fallback)add(2,'Confirm which component package version the project uses before importing components.',false,'version');
 if(profile.figma&&!mockups&&!fallback)add(2,'Check Figma library access before relying on designs from that file.',false,'figma-access');
 if(fallback&&!starterReady)add(2,'Confirm the front-end stack before creating a starter design system.',true,'stack');
 if(starterReady)add(2,'Review the draft design system with design and engineering leads before implementation.',false,'design-review');
 const level=mockups?'mockup':starterReady&&!conflicts.some(k=>['designSystem','package','repo','storybook','figma','guidelines'].includes(k))?'planning':issues.some(i=>i.blocking)?'draft':!tech.repository?'design':'verify';
 const labels={mockup:'Mockups and user flows only',draft:'Draft · needs confirmation',planning:'Ready for planning',design:'Ready for design',verify:'Ready for your first AI session'};
 const descriptions={
  mockup:'Explore layouts and user flows. This workspace isn’t ready to build or reuse approved components.',
  draft:'Keep planning and resolve the open checks before building.',
  planning:'Start with a draft design system. Review it with your team before building or sharing it.',
  design:'Start designing with your confirmed references. Check where the code lives before editing it.',
  verify:'Open the workspace so AI can check the code and library. Building still needs your approval.'
 };
 const handoff={mockup:'Work only on non-production mockups and user flows. Do not create implementation code, integrate with a repository, or claim library approval.',draft:'Resolve the build and reuse blockers listed below before implementation.',planning:'Review the draft in ux/foundations/starter-design-system.md with design and engineering leads before implementation.',design:'Start design and confirm where code will live before integration.',verify:'Verify the actual target environment before making any changes.'};
 return {level,label:labels[level],description:descriptions[level],handoff:handoff[level],issues,catalog:!!catalog,fit:!!fit,fallback,starterReady};
}
