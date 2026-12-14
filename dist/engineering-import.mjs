import {parseTechnology,technologies} from './technology.mjs';

export const maxEngineeringChars=12000;
const front=/^(?:front[ -]?end(?: (?:tech(?:nology)?|stack|technologies))?|ui(?: stack)?|tech(?:nology)? stack|build technologies|framework|languages?|styling)$/i;
const uncertain=/\b(?:TBD|TBC|undecided|not confirmed|not sure|probably|maybe|possibly|evaluating|considering|either|instead of|rather than|not (?:using|use|chosen|decided|going with)|or)\b/i;
const base=tech=>['HTML','JavaScript','TypeScript','Web Components'].includes(tech)||technologies.some(([name,group])=>name===tech&&group==='Frameworks & platforms');
const unique=x=>[...new Set(x)];

function replyFields(text){
 const frontLines=[],other=[];
 let active='';
 for(const raw of text.split(/\r?\n/)){
  const line=raw.replace(/^\s*(?:#{1,6}\s+|[-*•]\s+)?/,'').replace(/\*\*|`/g,'').trim();
  if(!line||/^~~~|^```/.test(raw.trim()))continue;
  const label=/^([\w /-]{2,40}):\s*(.*)$/.exec(line);
  const heading=/^\s*#/.test(raw);
  if(label||heading||front.test(line)){
   const topic=label?label[1].trim():line;
   active=front.test(topic)?'front':'other';
   const content=label?.[2]||'';
   if(content&&active==='front')frontLines.push(content);
   continue;
  }
  if(active==='front')frontLines.push(line);
  else if(!active)other.push(line);
 }
 return {frontLines,other};
}
function detectFront(line){
 const sorted=[...technologies].sort(([a],[b])=>b.length-a.length);
 const candidates=[];
 let search=line;
 const find=(name,re)=>{
  if(re.test(search)){candidates.push(name);search=search.replace(re,' ');}
 };
 find('React 19',/\bReact(?:\.js)?\s*[@v]?\s*19(?:\.\d+)*(?:\.x)?\b/gi);
 find('CSS Modules',/\bCSS[- ]Modules\b/gi);
 for(const [name,,aliases] of sorted){
  if(name==='React 19'||name==='CSS Modules')continue;
  const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  find(name,new RegExp('(?<![\\w-])'+escaped+'(?![\\w-])','gi'));
 }
 const direct=parseTechnology(line);
 return unique([...candidates,...direct.picked]);
}

export function scanFrontEndNotes(text){
 const {frontLines,other}=replyFields(String(text||'').slice(0,maxEngineeringChars));
 const candidates=frontLines.length?frontLines:other;
 const flagged=candidates.some(line=>uncertain.test(line)&&detectFront(line).length);
 const picked=unique(candidates.filter(line=>!uncertain.test(line)).flatMap(detectFront))
  .filter((name,_,items)=>name!=='React'||!items.includes('React 19'));
 const primary=picked.filter(n=>technologies.some(([a,g])=>a===n&&g==='Frameworks & platforms')&&n!=='Lit');
 const conflicting=primary.length>1&&!primary.every(x=>['React','React 19','Next.js'].includes(x))&&!primary.every(x=>['Vue','Nuxt'].includes(x))&&!primary.every(x=>['Svelte','SvelteKit'].includes(x));
 if(conflicting)return {stack:[],reason:'The notes mention more than one framework. Confirm which one the team chose, then try again.'};
 if(flagged)return {stack:[],reason:'The notes don’t say which front-end tools are confirmed. Check with engineering, then try again.'};
 if(!picked.some(base))return {stack:[],reason:'Add the confirmed front-end language or framework to the notes, then try again.'};
 return {stack:picked,reason:''};
}
