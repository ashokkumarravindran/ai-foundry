export const technologies=[
 ['HTML','Web foundations','html5'],['CSS','Web foundations','css3'],['JavaScript','Web foundations','js ecmascript'],
 ['TypeScript','Web foundations','ts'],['CSS Modules','Styling','cssmodules'],['Grove Web Components','Component libraries','nj grove njwds @newjersey/njwds grove web components'],
 ['Web Components','Component libraries','custom elements'],['Material UI','Component libraries','mui'],['Radix UI','Component libraries','radix'],
 ['shadcn/ui','Component libraries','shadcn'],['Tailwind CSS','Component libraries','tailwind'],['Bootstrap','Component libraries',''],
 ['React','Frameworks & platforms','reactjs react.js'],['React 19','Frameworks & platforms','react19 reactv19'],['Next.js','Frameworks & platforms','next nextjs'],['Vue','Frameworks & platforms','vuejs vue.js'],
 ['Nuxt','Frameworks & platforms','nuxtjs nuxt.js'],['Angular','Frameworks & platforms','angularjs'],['Svelte','Frameworks & platforms',''],
 ['SvelteKit','Frameworks & platforms','svelte kit'],['Astro','Frameworks & platforms',''],['Lit','Frameworks & platforms','lit-element'],
 ['React Native','Frameworks & platforms','react-native expo'],['Flutter','Frameworks & platforms','dart'],['SwiftUI','Frameworks & platforms','swift ios'],
 ['Android Jetpack Compose','Frameworks & platforms','kotlin android compose'],['Salesforce Lightning Web Components','Frameworks & platforms','salesforce lwc'],
 ['ServiceNow','Frameworks & platforms',''],['Microsoft Power Apps','Frameworks & platforms','powerapps'],['WordPress','Frameworks & platforms','wp']
];
const norm=value=>String(value||'').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
export function parseTechnology(value){
 const picked=[], unmatched=[];
 for(const raw of String(value||'').split(/[,;\n]|\s+[+/&]\s+|\s+and\s+/i).map(v=>v.trim()).filter(Boolean)){
  const exact=norm(raw),term=norm(raw.replace(/\s+v?\d+(?:\.\d+)*(?:\.x)?$/i,''));
  const versionedReact=/^react(?:\.js)?[ @-]*v?19(?:\.\d+)*(?:\.x)?$/i.test(raw);
  const lookup=q=>technologies.find(([name,,aliases])=>[name,...aliases.split(' '),aliases].some(x=>x&&norm(x)===q));
  const match=versionedReact?technologies.find(([name])=>name==='React 19'):lookup(exact)||lookup(term);
  if(match){if(!picked.includes(match[0]))picked.push(match[0]);}
  else unmatched.push(raw);
 }
 return {picked,unmatched};
}
export function stackValidation(value){
 const {picked,unmatched}=parseTechnology(value);
 const base=picked.some(name=>['HTML','JavaScript','TypeScript','Web Components'].includes(name)||technologies.some(([tech,group])=>tech===name&&group==='Frameworks & platforms'));
 if(!base)return 'Add a front-end language, framework, or platform to continue.';
 if(unmatched.length)return 'Confirm or remove unrecognized technologies before continuing.';
 return '';
}

export function suggestTechnology(input,selected=[]){
 const q=norm(input);
 return technologies.filter(([name,group,aliases])=>!selected.includes(name)&&(!q||[name,group,aliases].some(x=>norm(x).includes(q)))).slice(0,8);
}

export const noProjectRepository='The workspace does not have an app repository yet.';
export const sampleEngineeringReply='Front end: HTML, CSS, JavaScript\nProject repository: Not created yet';
export function parseEngineeringReply(value){
 const text=String(value||'');
 const stack=text.match(/^\s*(?:front[ -]?end(?: technology| stack)?|stack|build technologies)\s*:\s*([^\r\n]+)/im)?.[1]?.trim()||'';
 const {picked,unmatched}=parseTechnology(stack);
 const raw=text.match(/^\s*(?:project (?:repository|repo|code(?: link)?)|repository|repo)\s*:\s*([^\r\n]+)/im)?.[1]?.trim()||'';
 const repository=validProjectRepo(raw)?raw:'';
 const noRepo=/^(?:not created(?: yet)?|none yet|no repository yet)\.?$/i.test(raw);
 return {picked,unmatched,repository,noRepo};
}
export function validProjectRepo(value){
 try{
  const u=new URL(String(value||'').trim());
  return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname.includes('.');
 }catch{return false;}
}
export function repositoryChoice(profile){
 const answer=profile.repoStatus;
 return ['link','exists','none','unknown'].includes(answer)?answer:'';
}
export function repositoryAnswer(profile){
 const choice=repositoryChoice(profile);
 if(choice)return choice;
 if(profile.projectRepo?.trim())return 'link';
 return profile.techDecision===noProjectRepository?'none':'';
}
export function buildContext(profile){
 const {picked,unmatched}=parseTechnology(profile.stack);
 const rawRepo=String(profile.projectRepo||'').trim();
 const repository=validProjectRepo(rawRepo)?rawRepo:'';
 const noRepo=!rawRepo&&repositoryAnswer(profile)==='none';
 const checks=[];
 if(!picked.length)checks.push(profile.stackStatus==='undecided'?'Have engineering decide what to build with before implementation.':'Confirm what the project should be built with before starting implementation.');
 if(unmatched.length)checks.push('Confirm these technologies or versions with engineering: '+unmatched.join(', ')+'.');
 if(!repository&&!noRepo)checks.push(rawRepo?'Use a full HTTP(S) link to the project code, without sign-in credentials in the URL.':profile.repoStatus==='exists'?'Get the existing repository link and request access.':'Confirm where the project code lives, or whether a repository still needs to be created.');
 return {picked,unmatched,repository,noRepo,invalidRepo:!!rawRepo&&!repository,checks};
}
