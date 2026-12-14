import test from 'node:test';
import assert from 'node:assert/strict';
import {analyze,sample,workspace} from '../dist/core.mjs';
import {openQuestions,questionFile,renderOpenQuestions} from '../dist/open-questions.mjs';
import evidence from '../dist/grove-evidence.mjs';

test('review and export carry the same open questions with task checkpoints',()=>{
 for(const runtime of ['Claude Code','ChatGPT Codex (not validated)','Kiro (not validated)','VS Code (not validated)']){
  const profile={...sample,runtime,repoStatus:'none'};
  const bundle=workspace(profile,analyze(profile,evidence),[]);
  assert.equal(bundle.readiness.level,'design');
  const questions=openQuestions(bundle.readiness.issues);
  assert.deepEqual(questions.map(q=>q.due),['Before editing project code','Before importing components']);
  const manifest=JSON.parse(bundle.files['workspace.manifest.json']);
  assert.equal(manifest.openQuestionLedger,questionFile);
  for(const q of questions){
   assert.ok(bundle.files[questionFile].includes(q.question));
   assert.ok(renderOpenQuestions(bundle.readiness.issues).includes(q.question));
  }
  assert.match(bundle.files['ux/governance/policy.md'],/Try authorized read-only verification first/);
  assert.match(bundle.files[questionFile],/Resolution, evidence, and date/);
  assert.match(bundle.files[bundle.entry],/Pause only the affected work/);
  assert.match(bundle.files['BOOTSTRAP.md'],/open-questions\.md/);
 }
});
test('blocking and deferred questions are distinct and equivalent issues are not repeated',()=>{
 const issues=[{step:1,text:'Missing stack',contact:'stack',blocking:true},{step:2,text:'Starter needs a stack',contact:'stack',blocking:true},{step:2,text:'Check installed version',contact:'version',blocking:false}];
 const qs=openQuestions(issues);
 assert.equal(qs.length,2);
 assert.equal(qs[0].restrictsScope,true);
 assert.deepEqual(qs[0].context,['Missing stack','Starter needs a stack']);
 const html=renderOpenQuestions(issues,{packaged:true});
 assert.match(html,/Limits what you can do next/);
 assert.match(html,/Check when needed/);
 assert.match(html,/data-engineering-request="version"/);
 for(const opts of [{},{packaged:true}]){
  const view=renderOpenQuestions(issues,opts);
  assert.match(view,/<span class="question-topic">Build context<\/span>/);
  assert.match(view,/<span class="question-topic">Design system<\/span>/);
  assert.doesNotMatch(view,/data-edit=|>Build context<\/button>|>Design system<\/button>/);
  assert.match(view,/data-engineering-request="version"/);
 }
});
