import {buildContext} from './technology.mjs';

const requests={
 stack:['Not sure? See what to ask engineering','Confirm the front-end stack'],
 'stack-conflict':['Ask engineering to confirm the build details','Resolve conflicting build details'],
 'repo-access':['Ask for the Git link or access','Get the Git link or access'],
 'repo-location':['Ask where the code will live','Confirm the project’s Git repository'],
 'repo-setup':['Ask about repository setup','Plan Git repository setup'],
 components:['Ask which component library to use','Confirm the component library'],
 compatibility:['Ask which package works with this stack','Confirm compatibility'],
 version:['Ask which version to use','Confirm the component package version'],
 'design-conflict':['Ask which references to use','Resolve conflicting design references'],
 'figma-access':['Ask for Figma library access','Confirm access to the Figma library'],
 'design-review':['Ask for a starter-system review','Request starter-system review']
};

export function engineeringMessage(key,profile={}){
 const request=Object.hasOwn(requests,key)?requests[key]:null;
 if(!request)return null;
 const ctx=buildContext(profile);
 const stack=ctx.picked.join(', ');
 const library=profile.designSystem||'the design system';
 const packageName=profile.package||'the component package';
 const project=profile.name?' for '+profile.name:' for this project';
 const questions={
  stack:'I need the confirmed front-end setup so our AI workspace follows the project’s code and reuse rules. Could you reply in plain text or attach a Markdown (.md) file with these details?\n\nFront end: language or framework, version, and styling approach'+(ctx.unmatched.length?' (please confirm: '+ctx.unmatched.join(', ')+')':'')+'.',
  'stack-conflict':'The project files disagree about the build setup. Could you confirm the front-end stack, the Git repository link, and whether the repo is already set up? Please point me to the current source of truth.',
  'repo-access':ctx.repository?'Could you confirm who can grant access to the project’s Git repository ('+ctx.repository+') and share any setup or contribution instructions?':'Could you send the project’s Git repository link and let me know how to request access?',
  'repo-location':'Has a Git repository been created for this project? If so, could you send the link and tell me how to request access?',
  'repo-setup':'Who will set up the project’s Git repository, and is there a starter repo or contribution guide we should use?',
  components:'Which approved component package or repository should we use'+(stack?' with '+stack:'')+'? Could you share the matching design guidance or Storybook and tell me how to request access if needed?',
  compatibility:'Can you confirm whether '+packageName+' supports '+(stack||'our front-end stack')+'? If so, which version and integration guide should we use? If not, what’s the approved alternative?',
  version:'Which version of '+packageName+' should we use for '+library+'? Could you point me to the version in the project or the team’s current guidance?',
  'design-conflict':'The project files point to different design-system references. Could you confirm the approved package or component repository and the matching design guidelines?',
  'figma-access':'Could you confirm the approved shared Figma library, who can grant access, and whether there’s a matching code library?',
  'design-review':'Could you review the draft starter design system for '+(stack||'our front-end stack')+' and flag any components or styling that should change before we use it?'
 };
 return {label:request[0],title:request[1],body:'Hi! I’m setting up a design workspace'+project+'. '+questions[key]+(key==='stack'?'\n\nThanks!':' Thanks!')};
}
export function engineeringLink(key){
 return (Object.hasOwn(requests,key))?`<button type="button" class="inline-help-link" data-engineering-request="${key}">${requests[key][0]}</button>`:'';
}
