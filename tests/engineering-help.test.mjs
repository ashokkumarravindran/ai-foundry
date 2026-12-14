import test from 'node:test';
import assert from 'node:assert/strict';
import {engineeringLink,engineeringMessage} from '../dist/engineering-help.mjs';
import {analyze,sample,workspace} from '../dist/core.mjs';
import {extractSetup} from '../dist/brief-import.mjs';
import {workspaceState,designIdentity} from '../dist/readiness.mjs';
import {mapDesignLinks} from '../dist/guided-analysis.mjs';
import {exampleDesignReferences} from '../dist/design-intake.mjs';
import evidence from '../dist/grove-evidence.mjs';
import {readFile} from 'node:fs/promises';

test('one engineering dialog supports context-specific questions',()=>{
 const profile={...sample,stack:'React, TypeScript',projectRepo:'https://github.com/example/app'};
 assert.match(engineeringMessage('stack',profile).body,/plain text or attach a Markdown/);
 assert.match(engineeringMessage('repo-access',profile).body,/https:\/\/github\.com\/example\/app/);
 assert.match(engineeringMessage('compatibility',profile).body,/React, TypeScript/);
 assert.match(engineeringMessage('version',profile).body,/@newjersey\/njwds/);
 assert.match(engineeringLink('version'),/data-engineering-request="version"/);
 assert.equal(engineeringLink('arbitrary-text'),'');
});

test('the fresh Grove sample matches catalog reuse; changing the stack surfaces the real gap',async()=>{
 const doc=extractSetup(await readFile(new URL('../dist/demo/01-project-brief.md',import.meta.url),'utf8'));
 const refs=mapDesignLinks(exampleDesignReferences.map(([,x])=>x).join('\n'));
 const profile={...sample,...doc,...refs,designSystem:designIdentity(refs)};
 const green=workspaceState(profile,analyze(profile,evidence));
 assert.equal(green.fit,true);
 const bundle=workspace(profile,analyze(profile,evidence),[]);
 assert.match(bundle.files['ux/foundations/grove-react.md'],/@newjersey\/njwds\/react/);
 const reg=JSON.parse(bundle.files['ux/foundations/component-registry.json']);
 assert.deepEqual(reg.approved.map(x=>x.name),['GroveDivider','Button','Card']);
 assert.equal(reg.approved[0].namedExport,'GroveDivider');
 assert.equal(workspaceState({...profile,package:'@newjersey/njwds'},analyze({...profile,package:'@newjersey/njwds'},evidence)).fit,false);
 assert.equal(green.issues.some(x=>x.blocking),false);
 assert.ok(green.issues.some(x=>x.contact==='version'&&!x.blocking));
 const other={...profile,stack:'React, TypeScript'};
 const gap=workspaceState(other,analyze(other,evidence));
 assert.equal(gap.fit,false);
 assert.ok(gap.issues.some(x=>x.contact==='compatibility'&&x.blocking));
});
