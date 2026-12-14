import {sample, skillDefs, containsCredential} from './core.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const approvals=new Set(['name','goal','audience','userGroups','personas','success','constraints','backlog','scope','entry','brief','existing','type','devices','stack','projectRepo','runtime','output','designSystem','storybook','repo','package','figma','guidelines','designExtras','techDecision','designDecision','governance']);
export const demoStorageKey='foundry:setup:v7';
export function freshDemo(){return {profile:clone(sample),step:0,max:0,overrides:{},fieldSources:{},conflicts:{},documents:[{id:'sample',name:'NJ Citizen Benefits Portal · Sample brief',detail:'Fictional project brief',keys:[]}]};}
export function freshBlank(){
 const profile=clone(sample);
 for(const key of ['name','goal','audience','userGroups','personas','success','constraints','backlog','scope','brief','existing','type','devices','stack','projectRepo','runtime','output','designSystem','storybook','repo','package','figma','guidelines','designExtras','techDecision','designDecision'])profile[key]='';
 profile.entry='';profile.governance='Flexible';profile.assist=[];profile.approved=false;
 return {kind:'blank',profile,step:0,max:0,overrides:{},visited:[0],imports:[],fieldSources:{},conflicts:{},artifact:''};
}
export function revise(state,key,value){
 if(!Object.hasOwn(sample,key)||state.profile[key]===value)return false;
 state.profile[key]=value;
 if(approvals.has(key))state.profile.approved=false;
 return true;
}
export function restored(raw){
 try{
  const saved=JSON.parse(raw),next=saved?.kind==='blank'?freshBlank():freshDemo();
  if(!saved||!Number.isInteger(saved.step)||!Number.isInteger(saved.max)||saved.step<0||saved.max>5||saved.max<saved.step)return next;
  for(const [key,value] of Object.entries(saved.profile||{})){
   if(!Object.hasOwn(sample,key))continue;
   const baseline=sample[key];
   if(typeof baseline==='string'&&typeof value==='string'&&value.length<=30000&&!containsCredential(value))next.profile[key]=value;
   else if(typeof baseline==='boolean'&&typeof value==='boolean')next.profile[key]=value;
   else if(Array.isArray(baseline)&&Array.isArray(value)&&value.length<=8&&value.every(x=>typeof x==='string'&&x.length<100))next.profile[key]=value;
  }
  if(['','new','existing','poc'].includes(saved.profile?.entry)) next.profile.entry=saved.profile.entry;
  else if(next.kind!=='blank')next.profile.entry='poc';
  next.fieldSources={};next.conflicts={};
  for(const [k,v] of Object.entries(saved.fieldSources||{}))if(Object.hasOwn(sample,k)&&Array.isArray(v))next.fieldSources[k]=v.filter(x=>typeof x==='string'&&x.length<=70).slice(0,6);
  for(const [k,v] of Object.entries(saved.conflicts||{}))if(Object.hasOwn(sample,k)&&v===true)next.conflicts[k]=true;
  if(['direct','guided'].includes(saved.activeBuildPath))next.activeBuildPath=saved.activeBuildPath;
  if(['enter','find','none'].includes(saved.activeDesignPath))next.activeDesignPath=saved.activeDesignPath;
  if(saved.fallbackDraft){
   next.fallbackDraft={};
   if(['','existing','starter'].includes(saved.fallbackDraft.plan))next.fallbackDraft.plan=saved.fallbackDraft.plan;
   if(['','design','engineering','both'].includes(saved.fallbackDraft.reviewer))next.fallbackDraft.reviewer=saved.fallbackDraft.reviewer;
  }
  if(saved.designEvidenceV2===true)next.designEvidenceV2=true;
  if(typeof saved.designDraft==='string'&&saved.designDraft.length<6500&&!containsCredential(saved.designDraft))next.designDraft=saved.designDraft;
  if(typeof saved.noLibraryDraft==='boolean')next.noLibraryDraft=saved.noLibraryDraft;
  if(typeof saved.contextDone==='boolean')next.contextDone=saved.contextDone;
  if(Array.isArray(saved.removedSampleFiles))next.removedSampleFiles=saved.removedSampleFiles.filter(x=>['demo-01-project-brief.md','demo-02-technical-requirements.md','demo-03-design-system-notes.md'].includes(x));
  if(saved.contextDoneBefore===true)next.contextDoneBefore=true;
  if(['know','ask'].includes(saved.techRoute))next.techRoute=saved.techRoute;
  if(['links','ask'].includes(saved.designRoute))next.designRoute=saved.designRoute;
  if(typeof saved.techReviewed==='string'&&saved.techReviewed.length<1600&&!containsCredential(saved.techReviewed))next.techReviewed=saved.techReviewed;
  if(Number.isInteger(saved.contextFacts)&&saved.contextFacts>=0&&saved.contextFacts<60)next.contextFacts=saved.contextFacts;
  const validVerdict=v=>{const strList=(a,n,len)=>Array.isArray(a)&&a.length<=n&&a.every(x=>typeof x==='string'&&x.length<=len);return v&&typeof v==='object'&&typeof v.ready==='boolean'&&typeof v.summary==='string'&&v.summary.length<=160&&!containsCredential(v.summary)&&strList(v.gaps,5,80)&&strList(v.conflicts,5,100);};
  if(validVerdict(saved.contextVerdict))next.contextVerdict=saved.contextVerdict;
  if(validVerdict(saved.stackVerdict))next.stackVerdict=saved.stackVerdict;
  if(validVerdict(saved.designVerdict))next.designVerdict=saved.designVerdict;
  const validObserved=o=>o&&typeof o==='object'&&Object.entries(o).every(([k,v])=>['repo','package'].includes(k)&&v&&typeof v.detail==='string'&&v.detail.length<=400&&!containsCredential(v.detail));
  if(validObserved(saved.designObserved))next.designObserved=saved.designObserved;
  if(Array.isArray(saved.designNeedsSetup)&&saved.designNeedsSetup.length<=6&&saved.designNeedsSetup.every(x=>['figma','storybook','guidelines','extra'].includes(x)))next.designNeedsSetup=saved.designNeedsSetup;
  if(typeof saved.designReviewed==='string'&&saved.designReviewed.length<6500&&!containsCredential(saved.designReviewed))next.designReviewed=saved.designReviewed;
  if(['upload','paste'].includes(saved.intakeRoute))next.intakeRoute=saved.intakeRoute;
  if(Array.isArray(saved.documents))next.documents=saved.documents.filter(d=>d&&typeof d.id==='string'&&typeof d.name==='string'&&!containsCredential(d.name)).slice(0,6).map(d=>({id:d.id.slice(0,70),name:d.name.slice(0,150),detail:String(d.detail||'').slice(0,80),keys:Array.isArray(d.keys)?d.keys.filter(k=>Object.hasOwn(sample,k)):[]}));
  else if(saved.artifact&&!containsCredential(saved.artifact))next.documents=[{id:'legacy',name:saved.artifact,detail:'Imported brief',keys:saved.imports||[]}];
  next.step=saved.step;next.max=saved.max;
  if(saved.kind==='demo')next.kind='demo';
  if(typeof saved.workspaceId==='string'&&/^[a-f0-9-]{36}$/.test(saved.workspaceId))next.workspaceId=saved.workspaceId;
  for(const key of ['sources','visited','imports'])if(Array.isArray(saved[key]))next[key]=saved[key].filter(x=>key==='visited'?Number.isInteger(x)&&x>=0&&x<6:typeof x==='string'&&x.length<80).slice(0,30);
  if(typeof saved.artifact==='string'&&saved.artifact.length<=150&&!containsCredential(saved.artifact))next.artifact=saved.artifact;
  if(['known','none'].includes(saved.systemMode))next.systemMode=saved.systemMode;
  for(const [k,v] of Object.entries(saved.overrides||{}))if(Object.hasOwn(skillDefs,k)&&typeof v==='boolean')next.overrides[k]=v;
  return next;
 }catch{return freshDemo();}
}
export function forStorage(state){
 if(containsCredential(state.designDraft)||Object.values(state.profile).some(v=>typeof v==='string'&&containsCredential(v)))return null;
 return JSON.stringify(state);
}
