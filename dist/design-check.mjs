const clean = v => String(v??'').trim();
const url = v => {try {const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u:null;}catch{return null;}};
export function identifySource(value){
 const u=url(value);
 if(!u)return /^(@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:@[a-zA-Z0-9.^~_-]+)?$/.test(clean(value))?'package':null;
 if(['figma.com','www.figma.com'].includes(u.hostname))return 'figma';
 if(['github.com','www.github.com','gitlab.com','bitbucket.org'].includes(u.hostname))return 'repo';
 if(/storybook/i.test(u.hostname+u.pathname)||u.searchParams.has('path'))return 'storybook';
 return 'guidelines';
}
export function designFindings(profile, report, observed={}){
 const rows=report.sources.map(s=>{
  const k=({'Storybook':'storybook','Code repository':'repo','npm package':'package','Figma':'figma','Guidelines':'guidelines'})[s.kind];
  const obscured=observed[k];
  const finding=obscured?.detail||(report.grove&&s.status!=='Unverified'&&s.status!=='Not connected'?s.detail:k==='figma'?'Design reference added. Foundry couldn’t open the library or match Figma components to code.':'Link saved. Its contents have not been checked.');
  return {label:s.kind,detail:finding};
 });
 if(report.grove&&report.components.length){
  rows.unshift({label:'Reuse evidence',detail:report.components.length+' Grove components in the available catalog. Check which version the project uses before importing them.'});
  return {rows,question:'Recommended starting point: reuse Grove.',next:'Use the Grove catalog and package as your starting references. In your AI tool, confirm the package version and check the patterns you need. If a pattern isn’t covered, follow the rules below before proposing a new one.'};
 }
 if(!rows.length)return {rows,question:'Is there a shared library your team already uses?',next:'Add one link if you have it. Otherwise continue and have the AI partner confirm how to reuse existing patterns before building.'};
 if(observed.storybook?.inventory){
  const {count,matches}=observed.storybook.inventory;
  rows.push({label:'Storybook index',detail:'The supplied index lists '+count+' story groups. '+(matches.length?'Possible starting points by name: '+matches.join(', ')+'.':'No direct name match for the starting work. This is not evidence that a component is missing.')});
 }
 const code=clean(profile.repo)||clean(profile.package);
 if(!code)return {rows,question:profile.figma?'Which code library matches this Figma library?':'What component package or repository does engineering actually use?',next:'Add the code reference if you have it. Or choose help finding the right sources to request it from your library owner.'};
 if(!clean(profile.storybook)&&!clean(profile.guidelines)&&!clean(profile.figma))return {rows,question:'Where can the AI look up approved usage and patterns?',next:'Add a Storybook, Figma library or guidelines link. A repo or package alone does not establish which components are approved.'};
 return {rows,question:'Confirm reuse with your team’s sources.',next:'Ask your AI partner to check it can open these references and map approved design patterns to the code library. An unverified link doesn’t mean a component is missing.'};
}
async function publicJson(url,fetcher){
 const res=await fetcher(url,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(4500),headers:{Accept:'application/json'}});
 return res.ok?await res.json():null;
}
export async function checkPublicSources(profile,fetcher=fetch){
 const u=url(profile.repo);
 const match=u?.hostname==='github.com'&&u.pathname.match(/^\/([a-z\d][\w.-]{0,99})\/([\w.-]{1,100})(?:\/|$)/i);
 const repo=match&&match.slice(1).every(v=>v!=='.'&&v!=='..')?match.slice(1).map(encodeURIComponent).join('/'):null;
 const pkg=clean(profile.package).match(/^((?:@[a-z0-9._-]+\/)?[a-z0-9._-]+)(?:@([a-zA-Z0-9.^~_-]+))?$/);
 const jobs=[];
 if(repo)jobs.push((async()=>{try{const data=await publicJson('https://api.github.com/repos/'+repo,fetcher);if(data?.full_name&&typeof data.default_branch==='string')return ['repo',{detail:'GitHub confirmed a public repository and its default branch ('+data.default_branch.slice(0,90)+'). Components and approval status were not checked.'}];}catch{}return ['repo',{detail:'Could not verify a public GitHub repository. The source may be private, unavailable, or rate-limited.'}];})());
 if(pkg)jobs.push((async()=>{try{
  const specification=pkg[2]?'/'+encodeURIComponent(pkg[2]):'/latest';
  const data=await publicJson('https://registry.npmjs.org/'+encodeURIComponent(pkg[1])+specification,fetcher);
  if(data?.name===pkg[1]&&typeof data.version==='string')return ['package',{detail:'Public npm confirmed version '+data.version.slice(0,90)+'. This does not verify project installation or approved components.'}];
 }catch{}return ['package',{detail:'Public npm did not confirm this package/version. Ask engineering for the exact version or registry.'}];})());
 return Object.fromEntries(await Promise.all(jobs));
}

// A Storybook index lists what the file contains, not which stories are approved.
export function storybookIndex(raw,proposed=[]){
 const parsed=JSON.parse(raw), entries=parsed?.entries||parsed?.stories;
 if(!entries||typeof entries!=='object'||Array.isArray(entries))throw Error('Select a Storybook index.json or stories.json file.');
 const items=Object.values(entries).slice(0,5000).filter(x=>x&&typeof x.title==='string'&&x.type!=='docs');
 if(!items.length)throw Error('This Storybook index does not list readable component stories.');
 const byName=[...new Set(items.map(x=>x.title.slice(0,90)))];
 const terms=new Set(proposed.join(' ').toLowerCase().match(/[a-z]{4,}/g)||[]);
 const suggested=byName.filter(name=>(name.toLowerCase().match(/[a-z]{4,}/g)||[]).some(x=>terms.has(x))).slice(0,4);
 return {count:byName.length,matches:suggested};
}
