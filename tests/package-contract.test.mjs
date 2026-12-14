import {seedReviewed} from './fixtures/design-cycle.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {analyze,sample,workspace,zip} from '../dist/core.mjs';
import {decisionFile} from '../dist/package-contract.mjs';
import evidence from '../dist/grove-evidence.mjs';
import {mockupDecision} from '../dist/setup-paths.mjs';

const now='2026-12-14T02:45:00Z';
const start='Benefits discovery', later='Application submission';
function bundle(p={}){
 const profile={...sample,repoStatus:'none',output:'Personas\nUser journey maps\nWorking code',...p};
 const report=analyze(profile,evidence);
 return workspace(profile,report,report.skills,now);
}
const script='scripts/readiness.mjs';
const decision=(id,action,target,extra={})=>({id,action,target,at:now,by:'Demo design lead',source:'Synthetic review transcript, line 12 (fixture)',note:'Confirmed for the scoped demo check.',...extra});
async function fromZip(t,out=bundle()){
 const folder=await mkdtemp(join(tmpdir(),'foundry-contract-')),root=join(folder,'work');
 t.after(()=>rm(folder,{force:true,recursive:true}));
 await mkdir(root);await writeFile(join(folder,'export.zip'),zip(out.files));
 execFileSync('unzip',['-q',join(folder,'export.zip'),'-d',root]);
 const put=async(path,value)=>{const name=join(root,path);await mkdir(dirname(name),{recursive:true});await writeFile(name,typeof value==='string'?value:JSON.stringify(value));};
 const get=async path=>JSON.parse(await readFile(join(root,path),'utf8'));
 const run=(...args)=>{
  const r=spawnSync(process.execPath,[join(root,script),...args],{encoding:'utf8',cwd:folder});
  assert.ok(r.stdout,r.stderr);return {exit:r.status,...JSON.parse(r.stdout)};
 };
 const input=async(cmd,value)=>{await put('request.json',value);return run(cmd,'request.json');};
 return {files:out.files,root,put,get,run,input};
}
test('fresh sessions use one canonical approval record and respect checkpoints, revocation, and reopen',async t=>{
 const x=await fromZip(t);
 const snapshot=await x.get('workspace.manifest.json');
 assert.deepEqual(x.run('status').scope.approved,[]);
 assert.equal((await x.input('preflight',{task:'design',scope:start})).exit,0);
 const emptyBuild=await x.input('preflight',{task:'implementation',scope:start});
 assert.equal(emptyBuild.exit,1);
 assert.match(emptyBuild.errors.join(),/not approved/);
 assert.deepEqual(emptyBuild.blockingQuestions.map(q=>q.id),['repo-setup']);
 await seedReviewed({scope:start,put:x.put,record:e=>x.input('record',e)});
 assert.equal((await x.input('record',decision('D-001','approve-scope',start))).exit,0);
 assert.deepEqual(x.run('status').scope.approved,[start]);
 assert.deepEqual(await x.get('workspace.manifest.json'),snapshot);
 assert.equal((await x.input('preflight',{task:'implementation',scope:later})).exit,1);
 assert.equal((await x.input('record',decision('D-002','resolve-question','repo-setup'))).exit,0);
 assert.equal((await x.input('preflight',{task:'implementation',scope:start})).exit,0);
 const reuse={task:'component-import',scope:start,components:['Card'],tokens:['$theme-color-primary-family']};
 let blocked=await x.input('preflight',reuse);
 assert.deepEqual(blocked.blockingQuestions.map(q=>q.id),['version']);
 assert.match(blocked.errors.join(),/not verified locally/);
 assert.equal((await x.input('record',decision('D-003','resolve-question','version'))).exit,0);
 await x.put('node_modules/@newjersey/njwds/package.json',{name:'@newjersey/njwds',version:'0.0.1'});
 assert.match((await x.input('preflight',reuse)).errors.join(),/0\.0\.1/);
 await x.put('node_modules/@newjersey/njwds/package.json',{name:'@newjersey/njwds',version:'2.12.1'});
 assert.equal((await x.input('preflight',reuse)).exit,0);
 assert.match((await x.input('preflight',{...reuse,task:'implementation',components:['MadeUpButton'],tokens:['invented']})).errors.join(),/Unverified component: MadeUpButton.*Unverified token: invented/);
 assert.equal((await x.input('record',decision('D-004','reopen-question','repo-setup'))).exit,0);
 assert.deepEqual((await x.input('preflight',{task:'implementation',scope:start})).blockingQuestions.map(q=>q.id),['repo-setup']);
 assert.equal((await x.input('record',decision('D-005','revoke-scope',start))).exit,0);
 assert.deepEqual(x.run('status').scope.approved,[]);
 assert.equal((await x.input('preflight',{task:'design',scope:start})).exit,0);
});
test('an evolving, relevant question gates only its named feature and checkpoint',async t=>{
 const x=await fromZip(t);
 const add=decision('D-010','add-question','discovery-wording',{
  question:{title:'Who approves wording for eligibility?',due:'Before relied-on designs',owner:'UX lead',verify:'Compare wording with written policy.',scope:start,checkpoints:['design']}
 });
 assert.equal((await x.input('record',add)).exit,0);
 assert.equal((await x.input('record',add)).exit,1);
 assert.deepEqual((await x.input('preflight',{task:'design',scope:start})).blockingQuestions.map(q=>q.id),['discovery-wording']);
 assert.equal((await x.input('preflight',{task:'design',scope:later})).exit,0);
 assert.equal((await x.input('record',decision('D-011','resolve-question','discovery-wording'))).exit,0);
 assert.equal((await x.input('preflight',{task:'design',scope:start})).exit,0);
 assert.match(x.run().resolvedQuestions[0].source,/Synthetic review transcript/);
});
test('checker catches the drift Claude found and fails closed with corrupt or missing state',async t=>{
 const x=await fromZip(t);
 const m=await x.get('workspace.manifest.json');
 await x.put('workspace.manifest.json',{...m,governance:'Exploratory',scope:{...m.scope,approved:[later]}});
 assert.match(x.run().errors.join(),/manifest.json differs/);
 await x.put('workspace.manifest.json',x.files['workspace.manifest.json']);
 await x.put('ux/governance/policy.md',x.files['ux/governance/policy.md'].replace('Strict','Exploratory'));
 assert.match(x.run().errors.join(),/policy.md differs/);
 await x.put('ux/governance/policy.md',x.files['ux/governance/policy.md']);
 const reg=await x.get('ux/foundations/component-registry.json');reg.approved.push({name:'MadeUpButton'});
 await x.put('ux/foundations/component-registry.json',reg);
 assert.match(x.run().errors.join(),/component-registry.json differs/);
 await x.put('ux/foundations/component-registry.json',x.files['ux/foundations/component-registry.json']);
 const d=await x.get(decisionFile);d.configuration.questions=[];
 await x.put(decisionFile,d);
 assert.match(x.run().errors.join(),/setup in decisions.json differs/);
 await x.put(decisionFile,x.files[decisionFile]);
 assert.match((await x.input('record',decision('D-12','approve-scope',start,{by:'Named designer',source:''}))).errors.join(),/traceable source/);
 assert.match((await x.input('record',decision('D-13','change-policy','Flexible'))).errors.join(),/Policy changes require/);
 assert.deepEqual(x.run().scope.approved,[]);
 await rm(join(x.root,decisionFile));
 assert.equal(x.run().exit,1);
 assert.deepEqual(x.run().missing,[decisionFile]);
 assert.match(x.run().guidance.nextStep,/recover its decision history from a backup/);
});
test('a mockup workspace stays design only even after someone records scope approval',async t=>{
 const x=await fromZip(t,bundle({designDecision:mockupDecision}));
 assert.equal((await x.input('record',decision('D-1','approve-scope',start))).exit,0);
 const status=await x.input('preflight',{task:'implementation',scope:start});
 assert.equal(status.exit,1);assert.match(status.errors.join(),/limits work to design/);
 assert.equal((await x.input('preflight',{task:'design',scope:start})).exit,0);
});
const journey={
 type:'journey',scope:start,title:'Find a program and understand how to proceed',summary:'A draft journey for a resident starting on mobile.',
 scenario:'A resident looks for food support during a short break.',
 successMeasure:'The resident can identify a plausible program and explain the next step.',
 stages:[
  {name:'Choose a need',goal:'Find relevant food programs',action:'Choose the food support category',painPoint:'The user may not recognize program names',
   opportunity:'Describe outcomes in plain words',recovery:'Provide a way back to all categories',basis:'hypothesis',nextCheck:'Ask two participants to find food support without using a program name'},
  {name:'Read a result',goal:'Understand next steps',action:'Open a result',painPoint:'Unclear next action',
   opportunity:'Separate program information and any application link',recovery:'Return to results without losing the selected need',basis:'observed',evidence:'Business requirements.md, Success measures: residents should understand the next step'}
 ]
};
const persona={
 type:'persona',scope:start,title:'Resident checking benefits between errands',summary:'Provisional persona; no participant research was provided.',
 userGroup:'Residents seeking immediate assistance',goals:['Find relevant benefits'],needs:['A clear next step on a phone'],barriers:['Short interruptions'],
 claims:[{claim:'Time pressure may make long explanations hard to use',basis:'hypothesis',nextCheck:'Observe how residents interpret two versions of the summary in mobile sessions'}]
};
test('run a real journey and persona through the extracted checker, then remove evidence',async t=>{
 const x=await fromZip(t);
 assert.equal((await x.input('deliverable',journey)).exit,0);
 assert.equal((await x.input('deliverable',persona)).exit,0);
 const malformed=structuredClone(journey);
 delete malformed.stages[0].recovery;delete malformed.stages[0].nextCheck;
 malformed.stages[1].evidence='Research';
 const result=await x.input('deliverable',malformed);
 assert.equal(result.exit,1);assert.equal(result.errors.length,3);
 assert.match(result.errors.join(),/recovery.*next check.*specific evidence/);
 const badPersona=structuredClone(persona);badPersona.claims[0].basis='fact';
 assert.match((await x.input('deliverable',badPersona)).errors.join(),/label as observed/);
 const contracts=await x.get('ux/context/output-contracts.json');
 for(const entry of Object.values(contracts)){
  const rawTemplate=await x.get(entry.template);assert.ok(rawTemplate.scope);
  assert.equal((await x.input('deliverable',rawTemplate)).exit,1,'do not deliver unfilled templates');
 }
});
test('one design partner and bounded reviewer: all targets include the offline checker',async t=>{
 for(const runtime of ['Claude Code','ChatGPT Codex (not validated)','Kiro (not validated)','VS Code (not validated)']){
  const out=bundle({runtime}),x=await fromZip(t,out);
  assert.equal(x.run().exit,0);
  assert.match(x.files[out.entry],/designer’s single AI partner/);
  assert.match(x.files[out.entry],/ux\/initialization.md/);
  assert.doesNotMatch(x.files[out.entry],/workspace\.manifest\.json.*approved/i);
  assert.equal(x.files['ux/project-state.json'],undefined);
  assert.equal(x.files['ux/governance/decision-log.md'],undefined);
  const ux=Object.entries(x.files).find(([k])=>k.endsWith('ux-architect/SKILL.md'))?.[1];
  assert.match(ux,/## Done when/);
  if(runtime==='Claude Code'&&x.files['.claude/agents/ux-reviewer.md']){
   assert.match(x.files['.claude/agents/ux-reviewer.md'],/tools: Read, Grep, Glob/);
   assert.doesNotMatch(x.files['.claude/agents/ux-reviewer.md'],/tools:.*(?:Write|Bash|Edit)/);
  }
 }
});
