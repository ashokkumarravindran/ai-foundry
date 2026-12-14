import test from 'node:test';
import assert from 'node:assert/strict';
import {identifySource,designFindings,checkPublicSources,storybookIndex} from '../dist/design-check.mjs';
import {analyze,sample,workspace} from '../dist/core.mjs';
import evidence from '../dist/grove-evidence.mjs';
import {extractSetup,mergeSetup} from '../dist/brief-import.mjs';
test('several briefs retain feature order and keep groups separate from personas',()=>{
 const a=extractSetup('Project name: Harbor\nFeatures:\n- Search\n- Browse\nUser groups:\n- First-time readers\nPersonas:\n- Mobile borrower\nDeliverables:\n- UX documentation\n- Working web prototype');
 const b=extractSetup('Project name: Later name\nFeatures:\n- Browse\n- Reserve\nUser groups: Returning readers');
 const result=mergeSetup([a,b]);
 assert.equal(result.name,'Harbor');
 assert.equal(result.backlog,'Search\nBrowse\nReserve');
 assert.equal(result.userGroups,'First-time readers\nReturning readers');
 assert.equal(result.personas,'Mobile borrower');
 assert.equal(result.output,'UX documentation\nWorking web prototype');
});
test('Figma-only input asks for a code match and never claims a component gap',()=>{
 const p={...sample,designSystem:'Other',figma:'https://www.figma.com/design/123/example',repo:'',storybook:'',package:'',guidelines:''};
 const r=analyze(p,evidence);
 assert.equal(identifySource(p.figma),'figma');
 assert.equal(identifySource('https://storybook.example.com/'),'storybook');
 assert.equal(identifySource('https://fakegithub.com/team/ui'),'guidelines');
 assert.equal(identifySource('javascript:alert(1)'),null);
 assert.match(designFindings(p,r).question,/Which code library/);
 assert.equal(r.components.length,0);
});
test('public checks only contact fixed trusted endpoints and do not mark components approved',async()=>{
 const observed=[];
 const mock=async (url,init)=>{
  observed.push(url);assert.equal(init.credentials,'omit');assert.equal(init.redirect,'error');
  return {ok:true,json:async()=>url.includes('github')?{full_name:'team/ui',default_branch:'main'}:{name:'@team/ui',version:'1.0.0'}};
 };
 const reports=await checkPublicSources({repo:'https://github.com/team/ui',package:'@team/ui',figma:'https://127.0.0.1/x'},mock);
 assert.deepEqual(observed,['https://api.github.com/repos/team/ui','https://registry.npmjs.org/%40team%2Fui/latest']);
 assert.match(reports.repo.detail,/approval status were not checked/);
 assert.match(reports.package.detail,/version 1\.0\.0/);
 assert.deepEqual(await checkPublicSources({repo:'https://github.com.evil.test/team/ui',storybook:'https://127.0.0.1/x'},mock),{});
});
test('Storybook index suggests candidates by name and exports defensible findings',()=>{
 const fixture=JSON.stringify({entries:{d:{type:'docs',title:'Docs'},a:{title:'Search/Results'},b:{title:'Search/Results'},c:{title:'Navigation/Tabs'}}});
 const inventory=storybookIndex(fixture,['Search for books']);
 assert.deepEqual(inventory,{count:2,matches:['Search/Results']});
 const p={...sample,designSystem:'Other',storybook:'https://storybook.example.com',repo:'',package:'',guidelines:'',output:'Functional web app\nUX documentation'};
 const r=analyze(p,evidence);r.designCheck=designFindings(p,r,{storybook:{inventory}});
 const bundle=workspace(p,r,r.skills);
 assert.match(bundle.files['ux/foundations/design-system.md'],/Possible starting points by name/);
 assert.deepEqual(JSON.parse(bundle.files['workspace.manifest.json']).deliverables,['Functional web app','UX documentation']);
});

import { mapDesignLinks, techniqueMessage } from '../dist/guided-analysis.mjs';
test('batched references infer types, accept unrecognized safe links and preserve duplicates by type',()=>{
 const r=mapDesignLinks('https://www.figma.com/design/123/library\nhttps://storybook.example.com/ https://github.com/team/ui\n@team/ui https://example.com/guidance\nhttps://github.com/team/other https://github.com/team/ui');
 assert.equal(r.figma,'https://www.figma.com/design/123/library');
 assert.equal(r.storybook,'https://storybook.example.com/');
 assert.equal(r.repo,'https://github.com/team/ui');
 assert.equal(r.package,'@team/ui');
 assert.equal(r.guidelines,'https://example.com/guidance');
 assert.equal(r.designExtras,'https://github.com/team/other');
 assert.throws(()=>mapDesignLinks('https://example.com/?access_token=123'),/credentials/);
 assert.throws(()=>mapDesignLinks('javascript:alert(1)'),/full links/);
});
test('engineering outreach is tailored to the unknowns',()=>{
 const msg=techniqueMessage({name:'Harbor',entry:'existing',projectRepo:'',stack:'React',devices:'Mobile first'});
 assert.match(msg,/Harbor/);
 assert.match(msg,/current project repo/);
 assert.doesNotMatch(msg,/the framework|the devices/);
});

import { readFile } from 'node:fs/promises';
import {sampleProjectFiles,exampleDesignReferences,referenceReviewReady,referencePasteRows} from '../dist/design-intake.mjs';
test('business brief supplies the sample stack without assuming a repository or shared design library',async()=>{
 const files=await Promise.all(sampleProjectFiles.map(([n])=>readFile(new URL('../dist/demo/'+n,import.meta.url),'utf8')));
 const merged=mergeSetup(files.map(extractSetup));
 assert.match(merged.name,/NJ Citizen Benefits Portal/);
 assert.equal(files.length,1);
 assert.equal(merged.type,'Responsive web app');
 assert.equal(merged.devices,'Mobile first');
 assert.equal(merged.stack,'React 19, TypeScript, CSS Modules');
 for(const k of ['projectRepo','techDecision'])assert.equal(merged[k],undefined);
 for(const k of ['designSystem','package','repo','storybook','figma','guidelines'])assert.equal(merged[k],undefined);
 assert.equal(merged.entry,'New project');
 assert.equal(merged.scope,'Benefits discovery\nEligibility assessment');
 assert.match(merged.constraints,/synthetic data/);
 const suppliedNotes=extractSetup(await readFile(new URL('./fixtures/design-system-notes.md',import.meta.url),'utf8'));
 assert.equal(suppliedNotes.package,'@newjersey/njwds');
 assert.match(suppliedNotes.constraints,/new shared component/);
});
test('copyable example references are valid inputs and use the ordinary mapping path',()=>{
 const refs=referencePasteRows(exampleDesignReferences.map(([,v])=>v).join('\r\n'));
 assert.equal(refs.length,3);
 const mapped=mapDesignLinks(refs.join('\n'));
 assert.equal(mapped.package,'@newjersey/njwds@2.12.1');
 assert.equal(mapped.guidelines,'https://grove.nj.gov/');
});
test('opening reference edits blocks stale results until cancel or reanalysis',()=>{
 assert.equal(referenceReviewReady('checked','checked',null,null,false),true);
 assert.equal(referenceReviewReady('checked','checked','',null,false),false);
 assert.equal(referenceReviewReady('checked','checked','same input',null,false),false);
 assert.equal(referenceReviewReady('old','new',null,null,false),false);
 assert.equal(referenceReviewReady('checked','checked',null,true,false),false);
});
test('tool-neutral outcomes generate specific workspace guidance without approving work',()=>{
 const profile={...sample,output:'Service blueprints\nUser journey maps\nReusable UI designs',approved:false};
 const report=analyze(profile,evidence);
 const result=workspace(profile,report,report.skills);
 const guidance=result.files['ux/context/deliverables.md'];
 assert.match(guidance,/behind-the-scenes operations/);
 assert.match(guidance,/pain points/);
 assert.doesNotMatch(guidance,/Reusable UI designs/);
 assert.deepEqual(JSON.parse(result.files['workspace.manifest.json']).deliverables,['Service blueprints','User journey maps']);
 assert.doesNotMatch(guidance,/Figma/);
 assert.deepEqual(JSON.parse(result.files['workspace.manifest.json']).scope.approved,[]);
});

test('bare design domains are normalized as web references, not npm packages',()=>{
 const result=mapDesignLinks('storybook.team.dev/components\n@team/ui\nwww.figma.com/design/123/library');
 assert.equal(result.storybook,'https://storybook.team.dev/components');
 assert.equal(result.figma,'https://www.figma.com/design/123/library');
 assert.equal(result.package,'@team/ui');
});

test('Grove defaults are suggestions only for fresh sample reference entry',async()=>{
 const {referenceEditorValues}=await import('../dist/design-intake.mjs');
 assert.equal(referenceEditorValues([],true,false).length,3);
 assert.deepEqual(referenceEditorValues([],false,false),[]);
 assert.deepEqual(referenceEditorValues([],true,true),[]);
 assert.deepEqual(referenceEditorValues(['https://example.org/guidelines'],true,false),['https://example.org/guidelines']);
});
