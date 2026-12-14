import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTechnology,suggestTechnology} from '../dist/technology.mjs';
import {analyze,sample,workspace} from '../dist/core.mjs';
import {freshDemo,restored,forStorage} from '../dist/demo-state.mjs';
test('brief technologies become canonical tags while unmatched entries remain distinguishable',()=>{
 assert.deepEqual(parseTechnology('HTML, JavaScript, Grove web components; reactjs and React 19; Internal toolkit'),
  {picked:['HTML','JavaScript','Grove Web Components','React','React 19'],unmatched:['Internal toolkit']});
});
test('lookup excludes already selected values and never turns an unknown query into a tag',()=>{
 assert.deepEqual(suggestTechnology('typescript',[]).map(([name])=>name),['TypeScript']);
 assert.deepEqual(suggestTechnology('typescript',['TypeScript']),[]);
 assert.deepEqual(suggestTechnology('my custom typed value'),[]);
});
test('custom skill instructions and named trigger appear in the manifest and export',()=>{
 const p={...sample,customName:'Form clarity review',custom:'When reviewing a form, flag unclear field labels.'};
 const r=workspace(p,analyze(p),['ux-architect']);
 assert.deepEqual(JSON.parse(r.files['workspace.manifest.json']).skills,['ux-architect','custom-design-method']);
 assert.match(r.files['.claude/skills/custom-design-method/SKILL.md'],/description: "Form clarity review: When reviewing a form/);
 assert.doesNotMatch(JSON.stringify(workspace({...p,custom:''},analyze(p),[]).files),/custom-design-method/);
});
test('edited reference draft survives reload without being mistaken for analyzed findings',()=>{
 const draft=freshDemo();draft.designDraft='https://design.example.org/guidelines';draft.profile.customName='Form clarity review';
 assert.equal(restored(forStorage(draft)).designDraft,draft.designDraft);
 assert.equal(restored(forStorage(draft)).designReviewed,undefined);
 assert.equal(restored(forStorage(draft)).profile.customName,'Form clarity review');
});

test('build checks distinguish an unknown repository from an intentionally new one',async()=>{
 const {buildContext,noProjectRepository}=await import('../dist/technology.mjs');
 const unknown=buildContext({...sample,stack:'React, internal library',projectRepo:'',techDecision:''});
 assert.deepEqual(unknown.picked,['React']);
 assert.match(unknown.checks.join(' '),/internal library.*where the project code lives/);
 assert.deepEqual(buildContext({...sample,projectRepo:'',techDecision:noProjectRepository}).checks,[]);
 const p={...sample,stack:'',projectRepo:'',techDecision:''};
 assert.match(workspace(p,analyze(p),[]).files['ux/context/project.md'],/Stack: Not confirmed[\s\S]*before starting implementation/);
});
test('both project lists are required and an empty persona is accepted',async()=>{
 const {validateStep}=await import('../dist/core.mjs');
 assert.equal(validateStep(0,{...sample,userGroups:' \n '}),'Add at least one user group.');
 assert.equal(validateStep(0,{...sample,success:' \n '}),'Add at least one success measure.');
 assert.equal(validateStep(0,{...sample,personas:''}),'');
 assert.match(validateStep(1,{...sample,stack:'',projectRepo:'',techDecision:''}),/Add a front-end/);
});
test('engineering reply labels retain multiple technologies and the repository link',async()=>{
 const {extractSetup}=await import('../dist/brief-import.mjs');
 const data=extractSetup('Framework: React and TypeScript\nProject repository: https://github.com/example/design-demo');
 assert.deepEqual(parseTechnology(data.stack).picked,['React','TypeScript']);
 assert.equal(data.projectRepo,'https://github.com/example/design-demo');
});

test('guided reply parses individual suggested tags and records a confirmed new repository state',async()=>{
 const {parseEngineeringReply,sampleEngineeringReply}=await import('../dist/technology.mjs');
 assert.deepEqual(parseEngineeringReply(sampleEngineeringReply),{picked:['HTML','CSS','JavaScript'],unmatched:[],repository:'',noRepo:true});
 assert.deepEqual(parseEngineeringReply('Front end: React, InternalLib\nProject repository: I’ll ask.'),{picked:['React'],unmatched:['InternalLib'],repository:'',noRepo:false});
 const {validateStep}=await import('../dist/core.mjs');
 assert.match(validateStep(1,{...sample,devices:''}),/prioritize/);
 assert.match(validateStep(1,{...sample,type:''}),/designing/);
 assert.match(validateStep(1,{...sample,repoStatus:'link',projectRepo:''}),/Add the project code link/);
});

test('Build Context requires a recognizable front-end stack and an explicit Git answer, not a repository',async()=>{
 const {validateStep}=await import('../dist/core.mjs');
 assert.match(validateStep(1,{...sample,stack:'CSS, Material UI'}),/Add a front-end/);
 assert.match(validateStep(1,{...sample,stack:'React, Unknown tooling'}),/remove unrecognized/);
 const base={...sample,stack:'HTML, CSS, JavaScript',projectRepo:'',repoStatus:''};
 assert.match(validateStep(1,base),/Choose an answer/);
 for(const repoStatus of ['exists','none','unknown'])assert.equal(validateStep(1,{...base,repoStatus}),'');
 const projectRepo='https://github.com/team/project';
 assert.match(validateStep(1,{...base,projectRepo}),/Choose an answer/);
 assert.match(validateStep(1,{...base,techDecision:'The workspace does not have an app repository yet.'}),/Choose an answer/);
 assert.equal(validateStep(1,{...base,repoStatus:'link',projectRepo}),'');
});

test('preserves an explicit React 19 selection and CSS Modules from the brief',()=>{
 assert.deepEqual(parseTechnology('React 19.3.1, TypeScript, CSS Modules').picked,['React 19','TypeScript','CSS Modules']);
 assert.deepEqual(parseTechnology('React 18').picked,['React']);
});

test('saved stack guidance follows the tools actually selected and covers the catalog',async()=>{
 const {describeStack}=await import('../dist/stack-guide.mjs');
 const {technologies}=await import('../dist/technology.mjs');
 for(const [name] of technologies){
  assert.equal(describeStack(name).length,1,name);
  assert.doesNotMatch(describeStack(name)[0].purpose,/Confirm its role/,name);
 }
 const example=describeStack('React 19, TypeScript, CSS Modules');
 assert.deepEqual(example.map(t=>t.name),['React 19','TypeScript','CSS Modules']);
 assert.match(example[0].purpose,/reusable pieces/);
 assert.match(example[1].purpose,/catch mistakes/);
 assert.match(example[2].purpose,/styles/);
 assert.deepEqual(describeStack('Vue, Unknown framework').map(t=>t.name),['Vue']);
});
