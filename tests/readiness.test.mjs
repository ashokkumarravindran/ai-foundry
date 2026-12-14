import test from 'node:test';
import assert from 'node:assert/strict';
import evidence from '../dist/grove-evidence.mjs';
import {sample,analyze,workspace,validateStep} from '../dist/core.mjs';
import {designIdentity,workspaceState} from '../dist/readiness.mjs';
import {noProjectRepository} from '../dist/technology.mjs';

const make=(patch={})=>({...sample,...patch});
const report=(p)=>analyze(p,evidence);
test('grounded design can proceed before a repo exists, but must not authorize code',()=>{
 const p=make({techDecision:noProjectRepository,approved:true});
 const out=workspace(p,report(p),[]);
 assert.equal(out.readiness.level,'design');
 assert.match(out.files['ux/governance/open-questions.md'],/Before editing project code/);
 assert.deepEqual(JSON.parse(out.files['workspace.manifest.json']).scope.approved,[]);
});
test('no stack creates an explicit draft and incompatible stacks cannot export approved mappings',()=>{
 for(const stack of ['', 'React, TypeScript']){
  const p=make({stack});
  const out=workspace(p,report(p),[]);
  assert.equal(out.readiness.level,'draft');
  assert.match(out.filename,/-draft-workspace.zip$/);
  assert.match(out.files['ux/governance/policy.md'],/Keep work in planning and evidence review/);
  assert.deepEqual(JSON.parse(out.files['ux/foundations/component-registry.json']).approved,[]);
 }
});
test('replacing Grove source links does not retain its identity or catalog',()=>{
 const refs={figma:'https://www.figma.com/design/example',storybook:'',guidelines:'',package:'',repo:''};
 const p=make({...refs,designSystem:designIdentity(refs)});
 assert.equal(p.designSystem,'');
 assert.equal(workspaceState(p,report(p)).level,'draft');
 assert.deepEqual(report(p).components,[]);
 assert.equal(designIdentity({package:'@newjersey/njwds'}),'NJ Grove');
});
test('explicit no-library decision still requires a plan; repo link alone only enables verification',()=>{
 const fallback=make({package:'',repo:'',techDecision:noProjectRepository,designDecision:'Team confirmed there is no shared library.'});
 assert.equal(workspaceState(fallback,report(fallback)).level,'planning');
 const linked=make({projectRepo:'https://github.com/team/project'});
 assert.equal(workspaceState(linked,report(linked)).level,'verify');
 assert.match(workspaceState(linked,report(linked)).issues.map(i=>i.text).join(' '),/Verify repository access/);
 assert.equal(validateStep(3,{...linked,runtime:''}),'Choose the AI tool where you will open the workspace.');
});
