import {buildContext} from './technology.mjs';
import {identifySource} from './design-check.mjs';
import {containsCredential} from './core.mjs';

export function normalizeDesignReference(value){
 const text=String(value??'').trim();
 return /^(?:[a-z0-9-]+\.)+(?:com|org|net|gov|edu|io|dev|app|design)(?:[/?#]|$)/i.test(text)?'https://'+text:text;
}

export function mapDesignLinks(value){
 if(containsCredential(value))throw Error('Remove passwords, keys, or access tokens before adding links.');
 const fields={figma:'',storybook:'',repo:'',package:'',guidelines:''}, extra=[];
 const rows=[...new Set(String(value??'').split(/[\n\t ]+/).filter(Boolean).map(x=>normalizeDesignReference(x.replace(/[;,]+$/,''))))];
 if(rows.length>16)throw Error('Add up to 16 links or package names.');
 for(const row of rows){
  const link=row;
  if(row.length>350)throw Error('One of these links is too long. Use the original share link without tracking information.');
  if(/^https:/i.test(link)){
   let u;try{u=new URL(link);}catch{throw Error('Check that each reference is a complete web link or package name.');}
   if(!u.hostname.includes('.')||u.username||u.password||[...u.searchParams.keys()].some(k=>/^(?:key|token|password|secret|api[_-]?key|access[_-]?token|signature|sig|x-amz-.*)$/i.test(k)))throw Error('Use a share link without embedded credentials.');
  }else if(!/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:@[a-zA-Z0-9.^~_-]+)?$/.test(link)){
   throw Error('Use full links (https://…) or package names such as @team/ui.');
  }
  const kind=identifySource(link);
  if(!kind)throw Error('Check that the references are full web links or package names.');
  if(!fields[kind])fields[kind]=link;
  else if(fields[kind]!==link)extra.push(link);
 }
 return {...fields,designExtras:extra.join('\n')};
}

export function techniqueMessage(profile){
 const {picked,unmatched,repository,noRepo}=buildContext(profile);
 const missing=[
  !repository&&!noRepo&&(profile.entry==='existing'?'the link to the current project repo and its setup instructions':'the app repo, or whether one still needs to be created'),
  !picked.length&&'the framework or platform, component libraries, and any version constraints',
  unmatched.length&&('which of these technologies or versions are approved: '+unmatched.join(', ')),
  !profile.devices&&'the devices and browsers we need to support'
 ].filter(Boolean);
 const requests=missing.length?missing:['whether the project details and stack described in the brief are still current','any implementation constraints or review requirements I should plan for'];
 return 'Hi! I’m setting up an AI design workspace'+(profile.name?' for '+profile.name:'')+'. Could you share or confirm:\n'+requests.map(x=>'• '+x).join('\n')+'\n\nA link to the README or setup notes is perfect. Thanks!';
}
