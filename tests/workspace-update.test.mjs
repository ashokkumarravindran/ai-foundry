import {seedReviewed} from './fixtures/design-cycle.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,rmSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {sample,analyze,workspace,zip} from '../dist/core.mjs';
import evidence from '../dist/grove-evidence.mjs';
import {starterSystemPlan,recordFallback} from '../dist/setup-paths.mjs';

const when='2026-12-14T03:10:00.000Z';
const id='2b56ea24-d563-4dfe-bc47-8e475a17be31',other='8899ca71-4b89-45c0-b9ac-3699a067bd96';
const ledger='ux/governance/decisions.json';
const checker='scripts/readiness.mjs';
const updater='scripts/update-workspace.mjs';
const guard='scripts/guard.mjs';
const profile={...sample,stack:'React 19, TypeScript, CSS Modules',package:'@newjersey/njwds@2.12.1',repoStatus:'link',projectRepo:'https://example.org/benefits/web',runtime:'Claude Code',output:'User journey maps\nWorking code'};
function generic(runtime='Claude Code'){
 return {...profile,name:'Harbor Library Pickup',goal:'Help readers find and collect reserved books.',audience:'Library members',userGroups:'Mobile readers and caregivers',success:'Readers can find their pickup time.',personas:'',constraints:'No personal data in prototypes.',backlog:'Find pickup time\nChange pickup branch',scope:'Find pickup time',brief:'Public library pickup guidance.',stack:'Vue, TypeScript',projectRepo:'https://example.org/harbor/web',
  runtime,designSystem:'',package:'',storybook:'',guidelines:'',repo:'',figma:'',designExtras:'',designDecision:recordFallback('starter','both'),fallbackPlan:'starter',fallbackReviewer:'both'};
}
function out(extra={},identity=id,stamp=when){
 const p={...profile,...extra};
 return workspace(p,analyze(p,evidence),['ux-architect','qa-reviewer'],stamp,identity);
}
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'foundry-next-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 function install(name,files){
  const archive=join(dir,name+'.zip'),root=join(dir,name);
  writeFileSync(archive,zip(files));mkdirSync(root);execFileSync('unzip',['-q',archive,'-d',root]);return root;
 }
 return {dir,install};
}
function cmd(root,script,args=[],input){
 const r=spawnSync(process.execPath,[join(root,script),...args],{cwd:root,input:input?JSON.stringify(input):undefined,encoding:'utf8'});
 return {exit:r.status,...(r.stdout.trim()?JSON.parse(r.stdout):{}),stderr:r.stderr};
}
const read=(root,file)=>JSON.parse(readFileSync(join(root,file),'utf8'));
function event(root,eid,action,target){
 writeFileSync(join(root,'record-request.json'),JSON.stringify({id:eid,action,target,by:'Fixture reviewer',source:'Synthetic decision #'+eid,note:'Approved or verified in the rehearsal',at:when}));
 return cmd(root,checker,['record','record-request.json']);
}
function plan(base,previous,...flags){return cmd(base,updater,['preview',previous,...flags]);}
function apply(base,previous,p,...flags){return cmd(base,updater,['apply',previous,'--plan',p.plan,...flags]);}

test('updating Grove references preserves real project files and scope but reopens the version check',t=>{
 const {install}=fixture(t);
 const prev=install('before',out().files);
 const next=install('after',out({guidelines:'https://grove.nj.gov/usage'},id,'2026-12-15T03:10:00.000Z').files);
 assert.equal(event(prev,'D1','approve-scope','Benefits discovery').exit,0);
 assert.equal(event(prev,'R1','resolve-question','repo-access').exit,0);
 assert.equal(event(prev,'V1','resolve-question','version').exit,0);
 mkdirSync(join(prev,'ux/research'));writeFileSync(join(prev,'ux/research/journey.md'),'Designer-created journey.');
 mkdirSync(join(prev,'src'));writeFileSync(join(prev,'src/portal.js'),'const design = "draft";');
 const p=plan(next,prev);
 assert.equal(p.exit,0,p.error);assert.equal(p.applied,false);
 assert.deepEqual(p.retainedApprovals,['Benefits discovery']);
 assert.deepEqual(p.approvalsToReview,[]);
 assert.ok(p.questionsToReview.includes('version'));
 assert.equal(p.changes.designSystem,true);assert.equal(p.changes.repository,false);
 assert.equal(read(prev,ledger).history,undefined);
 const a=apply(next,prev,p);
 assert.equal(a.exit,0,a.error);assert.equal(a.applied,true);
 assert.equal(readFileSync(join(prev,'ux/research/journey.md'),'utf8'),'Designer-created journey.');
 assert.equal(readFileSync(join(prev,'src/portal.js'),'utf8'),'const design = "draft";');
 const status=cmd(prev,checker,['status']);assert.equal(status.exit,0,status.stderr);
 assert.deepEqual(status.scope.approved,['Benefits discovery']);
 assert.deepEqual(status.openQuestions.map(x=>x.id),['version']);
 assert.equal(read(prev,ledger).history[0].events.length,3);
 assert.ok(existsSync(join(prev,a.backup,ledger)));
});

test('unrelated Codex/Vue workspace retains its own history without NJ data and rejects cross-project updates',t=>{
 const {install}=fixture(t), harbor=generic('ChatGPT Codex (not validated)');
 assert.equal(starterSystemPlan(harbor).ready,true);
 const prev=install('harbor-old',out(harbor,other).files);
 const next=install('harbor-new',out({...harbor,format:'Bullets'},other,'2026-12-15T03:10:00.000Z').files);
 const nj=install('nj',out().files);
 assert.equal(event(prev,'H1','approve-scope','Find pickup time').exit,0);
 writeFileSync(join(prev,'pickup-study.md'),'Use the library research, not samples.');
 const mismatch=plan(nj,prev);assert.equal(mismatch.exit,1);assert.match(mismatch.error,/Different projects|AI tool is different/);
 const disguised=install('same-id-different-project',out({...harbor,name:'Downtown Bike Repair'},other).files);
 assert.match(plan(disguised,prev).error,/Different projects/);
 const p=plan(next,prev);assert.equal(p.exit,0,p.error);assert.deepEqual(p.retainedApprovals,['Find pickup time']);
 assert.equal(apply(next,prev,p).exit,0);
 const status=cmd(prev,checker,['status']);assert.deepEqual(status.scope.approved,['Find pickup time']);
 assert.match(readFileSync(join(prev,'ux/foundations/starter-design-system.md'),'utf8'),/Vue/);
 assert.doesNotMatch(readFileSync(join(prev,'ux/context/project.md'),'utf8'),/NJ Grove|NJ Citizen Benefits Portal/);
 assert.equal(readFileSync(join(prev,'pickup-study.md'),'utf8'),'Use the library research, not samples.');
 assert.ok(existsSync(join(prev,'AGENTS.md')));assert.ok(!existsSync(join(prev,guard)));
});

test('material changes require reapproval; stale plans and hand-edited generated files are not overwritten',t=>{
 const {install}=fixture(t);
 const prev=install('old',out().files);
 const next=install('new',out({goal:'Review existing application status only.'}).files);
 assert.equal(event(prev,'D1','approve-scope','Benefits discovery').exit,0);
 const p=plan(next,prev);assert.deepEqual(p.approvalsToReview,['Benefits discovery']);
 writeFileSync(join(prev,'README.md'),'Custom handbook.');
 assert.equal(apply(next,prev,p).exit,1);
 assert.equal(readFileSync(join(prev,'README.md'),'utf8'),'Custom handbook.');
 writeFileSync(join(prev,'README.md'),out().files['README.md']);
 assert.equal(event(prev,'D2','resolve-question','repo-access').exit,0);
 assert.match(apply(next,prev,p).error,/Preview again|preview again/);
 const p2=plan(next,prev);assert.equal(apply(next,prev,p2).exit,0);
 assert.deepEqual(cmd(prev,checker).scope.approved,[]);
 assert.deepEqual(cmd(prev,checker).updateReview,['Benefits discovery']);
});

test('legacy history requires explicit project confirmation and remains archived without silently grandfathering approval',t=>{
 const {install}=fixture(t);
 const prev=install('legacy',out().files);
 const next=install('next',out({format:'Bullets'}).files);
 assert.equal(event(prev,'D1','approve-scope','Benefits discovery').exit,0);
 rmSync(join(prev,'ux/governance/export-inventory.json'));
 const manifest=read(prev,'workspace.manifest.json');manifest.schemaVersion=2;delete manifest.workspaceId;
 writeFileSync(join(prev,'workspace.manifest.json'),JSON.stringify(manifest));
 assert.equal(plan(next,prev).exit,1);
 const confirm=['--confirm-project',profile.name],p=plan(next,prev,...confirm);
 assert.equal(p.exit,0,p.error);assert.deepEqual(p.approvalsToReview,['Benefits discovery']);
 const a=apply(next,prev,p,...confirm);assert.equal(a.exit,0,a.error);
 assert.equal(read(prev,ledger).history[0].events[0].id,'D1');
 assert.deepEqual(cmd(prev,checker).scope.approved,[]);
});

test('the opt-in guard needs an external signed permit, protects control paths, and checks committed paths',async t=>{
 const {install,dir}=fixture(t);
 const root=install('project',out().files),trust=join(dir,'reviewer-only');
 assert.ok(!existsSync(join(root,'.claude/settings.json')));
 assert.equal(cmd(root,guard,['init',trust]).exit,0);
 const native=read(trust,'settings.json');
 assert.equal(native.hooks.PreToolUse[0].matcher,'*');
 const file='src/benefits.ts',bad='src/not-approved.ts';
 const request=(tool,target=file)=>({hook_event_name:'PreToolUse',tool_name:tool,cwd:root,tool_input:{file_path:join(root,target)}});
 const hook=(tool,target)=>cmd(trust,'guard.mjs',['hook',trust],request(tool,target)).hookSpecificOutput;
 assert.equal(hook('Read','README.md'),undefined);
 assert.match(cmd(trust,'guard.mjs',['hook',trust],{...request('Read'),tool_input:{file_path:join(trust,'reviewer-private.pem')}}).hookSpecificOutput.permissionDecisionReason,/outside the workspace/);
 assert.match(hook('Edit').permissionDecisionReason,/authorize/);
 assert.match(hook('Bash').permissionDecisionReason,/trusted terminal/);
 await seedReviewed({
  scope:'Benefits discovery',
  put(name,data){mkdirSync(join(root,'ux/work'),{recursive:true});writeFileSync(join(root,name),typeof data==='string'?data:JSON.stringify(data));},
  record(e){writeFileSync(join(root,'record-request.json'),JSON.stringify(e));return cmd(root,checker,['record','record-request.json']);}
 });
 assert.equal(event(root,'G1','approve-scope','Benefits discovery').exit,0);
 assert.match(cmd(root,guard,['approve',trust,'Benefits discovery',file]).error,/access/i);
 assert.equal(event(root,'G2','resolve-question','repo-access').exit,0);
 assert.equal(cmd(root,guard,['approve',trust,'Application submission',file]).exit,1);
 assert.equal(cmd(root,guard,['approve',trust,'Benefits discovery',file]).exit,0);
 assert.equal(hook('Edit'),undefined);
 assert.equal(hook('Write',bad).permissionDecision,'deny');
 assert.equal(hook('Write','scripts/readiness.mjs').permissionDecision,'deny');
 const permit=read(trust,'permit.json');writeFileSync(join(trust,'permit.json'),JSON.stringify({...permit,signature:'fabricated'}));
 assert.match(hook('Edit').permissionDecisionReason,/signature/);
 writeFileSync(join(trust,'permit.json'),JSON.stringify(permit));
 mkdirSync(join(root,'src'));symlinkSync(join(trust,'reviewer-private.pem'),join(root,file));
 assert.match(hook('Write').permissionDecisionReason,/linked/);
 rmSync(join(root,file));
 const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
 git('init','-q');git('config','user.email','fixture@example.org');git('config','user.name','Fixture reviewer');
 git('add','.');git('commit','-qm','Baseline');
 const base=git('rev-parse','HEAD');
 writeFileSync(join(root,file),'export const supported = true;');git('add',file);git('commit','-qm','Approved path');
 assert.equal(cmd(trust,'guard.mjs',['merge-check',trust,base]).exit,0);
 writeFileSync(join(root,bad),'export const outOfScope = true;');git('add',bad);git('commit','-qm','Unexpected path');
 assert.match(cmd(trust,'guard.mjs',['merge-check',trust,base]).error,/outside the signed approval/);
 assert.equal(event(root,'G3','revoke-scope','Benefits discovery').exit,0);
 assert.match(hook('Edit').permissionDecisionReason,/decisions changed/);
});
