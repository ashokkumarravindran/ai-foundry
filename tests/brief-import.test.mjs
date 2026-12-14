import test from 'node:test';
import assert from 'node:assert/strict';
import {extractSetup,readProjectArtifact} from '../dist/brief-import.mjs';
import {freshBlank,restored,forStorage} from '../dist/demo-state.mjs';
import {sample,roleGuides,workspace,analyze,validateStep} from '../dist/core.mjs';
const fixture=`# Harbor Library
Goal: Help people reserve books.
Audience: Residents and librarians
Success criteria
1. Find a book quickly
2. Understand pickup instructions
Features:
- Browse books
- Reserve books
Initial scope:
- Browse books
Constraints: No personal data in prototypes
Technology stack: React
Project repository: https://example.org/harbor
Design system: Harbor UI
Storybook: https://example.org/storybook
Component package: @harbor/ui
## Miscellaneous
Not a requirement.`;
test('brief import fills generic project fields and preserves separate success measures',()=>{
 const x=extractSetup(fixture);
 assert.equal(x.name,'Harbor Library');
 assert.equal(x.goal,'Help people reserve books.');
 assert.equal(x.audience,'Residents and librarians');
 assert.equal(x.success,'Find a book quickly\nUnderstand pickup instructions');
 assert.equal(x.backlog,'Browse books\nReserve books');
 assert.equal(x.scope,'Browse books');
 assert.equal(x.constraints,'No personal data in prototypes');
 assert.equal(x.stack,'React');
 assert.equal(x.projectRepo,'https://example.org/harbor');
 assert.equal(x.storybook,'https://example.org/storybook');
 assert.equal(x.designSystem,'Harbor UI');
 assert.equal(x.package,'@harbor/ui');
 assert.doesNotMatch(JSON.stringify(x),/Grove|Benefits|Miscellaneous/);
});
test('brief import rejects apparent credentials and unrelated or unsafe link types',()=>{
 assert.throws(()=>extractSetup('API key: '+'x'.repeat(23)),/password, key, or token/);
 assert.equal(extractSetup('Repository: javascript:alert(1)').projectRepo,undefined);
 assert.equal(extractSetup('Storybook: https://user:pass@example.com/').storybook,undefined);
});
test('blank project has no NJ data and resume retains mode and provenance',()=>{
 const s=freshBlank(); s.profile.name='My project';s.imports=['name'];s.systemMode='known';s.sources=['figma'];s.documents=[{id:'test',name:'My brief.docx',detail:'Uploaded document',keys:['name']}];s.intakeRoute='upload';
 assert.equal(s.profile.brief,'');assert.equal(s.profile.goal,'');assert.equal(s.profile.package,'');
 assert.equal(validateStep(0,s.profile),'Add a project name and a design goal.');
 assert.deepEqual(restored(forStorage(s)),s);
});
test('reviewed facts and role guidance are in the workspace ZIP content',()=>{
 const p={...sample,...extractSetup(fixture),role:'Design lead',brief:'',runtime:'Claude Code'};
 const r=analyze(p,{}),o=workspace(p,r,r.skills);
 assert.match(o.files['ux/context/designer.json'],new RegExp(roleGuides['Design lead'].slice(0,26)));
 assert.match(o.files['ux/context/project.md'],/Project repository: https:\/\/example.org\/harbor/);
 assert.match(o.files['ux/context/project.md'],/- Find a book quickly\n- Understand pickup instructions/);
 assert.match(o.files['ux/experience/scope.md'],/Browse books/);
 assert.doesNotMatch(o.files['ux/context/project.md'],/Miscellaneous/);
});
test('import size bounds, text fixtures and unsupported type',async()=>{
 assert.equal(await readProjectArtifact({name:'brief.md',size:12,text:async()=>fixture}),fixture);
 await assert.rejects(()=>readProjectArtifact({name:'huge.pdf',size:11*1024*1024}),/under 10 MB/);
 await assert.rejects(()=>readProjectArtifact({name:'legacy.doc',size:15}),/Word \(\.docx\)/);
});

test('sample defaults select all outcomes and assistance only on first analysis of the built-in brief',async()=>{
 const {sampleProjectFiles,sampleSetupDefaults}=await import('../dist/design-intake.mjs');
 const outputs=['Design prototypes','Design documentation','Service blueprints','Personas','User journey maps','Working code'];
 const assistance=['Proactive guidance','Constructive critique','Mentorship','Product thinking','Technical assistance','Continuous UX review'];
 const seed={documents:[{id:'demo-'+sampleProjectFiles[0][0]}],outputs,assistance};
 assert.deepEqual(sampleSetupDefaults(seed),{output:outputs.join('\n'),repoStatus:'unknown',runtime:'Claude Code',assist:assistance});
 assert.equal(sampleSetupDefaults({...seed,alreadyStarted:true}),null);
 assert.equal(sampleSetupDefaults({...seed,documents:[{id:'uploaded-brief',name:'Business requirements.md'}]}),null);
 const merged=sampleSetupDefaults({...seed,projectRepo:'https://example.org/team/project',runtime:'Kiro (not validated)'});
 assert.equal(merged.repoStatus,'link');assert.equal(merged.runtime,'Kiro (not validated)');
});
