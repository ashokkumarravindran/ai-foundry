import test from 'node:test';
import assert from 'node:assert/strict';
import {buildGuideSummary,designPending,engineeringRequest,recordFallback} from '../dist/setup-paths.mjs';
import {analyze,sample,workspace} from '../dist/core.mjs';
import {noProjectRepository} from '../dist/technology.mjs';

test('a confirmed stack and no-repo decision do not generate busywork',()=>{
 const p={...sample,techDecision:noProjectRepository};
 assert.equal(engineeringRequest(p),null);
 assert.equal(buildGuideSummary(p).stackKnown,true);
 assert.equal(buildGuideSummary(p).repoKnown,true);
});
test('engineering message separates know-how, decisions, and access',()=>{
 const p={...sample,stack:'React'};
 const access=engineeringRequest(p,{repo:'exists'});
 assert.match(access,/request access/);
 assert.doesNotMatch(access,/framework/);
 const unknown=engineeringRequest({...p,stack:'',techDecision:noProjectRepository},{stack:'undecided'});
 assert.match(unknown,/Who should decide/);
 assert.doesNotMatch(unknown,/repository link/);
});
test('waiting for access stays a draft with a distinct export instruction',()=>{
 const p={...sample,designSystem:'',package:'',storybook:'',repo:'',guidelines:'',designDecision:designPending,repoStatus:'exists'};
 const out=workspace(p,analyze(p),[]);
 assert.equal(out.readiness.level,'draft');
 assert.match(out.files['ux/foundations/design-system.md'],/Design references pending/);
 assert.match(out.files['ux/context/project.md'],/Get the existing repository link and request access/);
});
test('no shared system requires a plan and reviewer and never exports an approved catalog',()=>{
 assert.equal(recordFallback('starter',''),'');
 const p={...sample,designSystem:'',package:'',storybook:'',repo:'',guidelines:'',designDecision:recordFallback('starter','both')};
 const out=workspace(p,analyze(p),[]);
 assert.equal(out.readiness.level,'planning');
 assert.match(out.files['ux/foundations/design-system.md'],/Review with Design and engineering leads/);
 assert.deepEqual(JSON.parse(out.files['ux/foundations/component-registry.json']).approved,[]);
});

test('mockup choice is enforced in the ZIP, even when the requested output included working code', async()=>{
 const {mockupDecision}=await import('../dist/setup-paths.mjs');
 const p={...sample,output:'Working code\nReusable UI designs\nUser journey maps',designDecision:mockupDecision,approved:true};
 const evidence=(await import('../dist/grove-evidence.mjs')).default;
 const out=workspace(p,analyze(p,evidence),[]);
 const manifest=JSON.parse(out.files['workspace.manifest.json']);
 assert.equal(manifest.readiness.level,'mockup');
 assert.deepEqual(manifest.scope.approved,[]);
 assert.deepEqual(manifest.deliverables,['User journey maps']);
 assert.deepEqual(JSON.parse(out.files['ux/foundations/component-registry.json']).approved,[]);
 assert.match(out.files['ux/governance/policy.md'],/Do not generate working or production code/);
 assert.match(out.filename,/-mockup-workspace.zip$/);
});

test('starter system plan follows confirmed stack and stays provisional in the export',async()=>{
 const {starterSystemPlan}=await import('../dist/setup-paths.mjs');
 const decision=recordFallback('starter','both');
 const p={...sample,stack:'React, TypeScript',designSystem:'',storybook:'',package:'',repo:'',guidelines:'',output:'Working code\nDesign prototypes',designDecision:decision};
 const out=workspace(p,analyze(p),[]);
 assert.match(out.files['ux/foundations/starter-design-system.md'],/React, TypeScript/);
 assert.match(out.files['ux/foundations/starter-design-system.md'],/typed variants/);
 assert.match(starterSystemPlan({...p,stack:'HTML, CSS, JavaScript'}).implementation,/reusable CSS styles/);
 assert.match(out.files['ux/foundations/starter-design-system.md'],/Do not publish a shared standard or generate production code/);
 assert.deepEqual(JSON.parse(out.files['workspace.manifest.json']).deliverables,['Design prototypes']);
 assert.equal(starterSystemPlan({...p,stack:''}).ready,false);
 assert.equal(starterSystemPlan({...p,stack:'React, unconfirmed tool'}).ready,false);
 assert.equal(workspace({...p,designDecision:designPending},analyze({...p,designDecision:designPending}),[]).files['ux/foundations/starter-design-system.md'],undefined);
});

test('project design system adapts to the selected stack and handles missing technology',()=>{
 const draft=stack=>{
  const p={...sample,stack,designDecision:recordFallback('starter','both')};
  return workspace(p,analyze(p),[]).files['ux/foundations/starter-design-system.md'];
 };
 assert.match(draft('React, TypeScript'),/typed variants/);
 assert.match(draft('Flutter'),/ThemeData/);
 assert.equal(draft(''),undefined);
 const p={...sample,stack:'',designDecision:recordFallback('starter','both')};
 assert.equal(workspace(p,analyze(p),[]).readiness.level,'draft');
});
