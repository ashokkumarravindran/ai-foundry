import test from 'node:test';
import assert from 'node:assert/strict';
import {scanFrontEndNotes} from '../dist/engineering-import.mjs';
import {engineeringMessage} from '../dist/engineering-help.mjs';

test('front-end request explains why and asks for a Markdown or plain-text reply without examples',()=>{
 const text=engineeringMessage('stack',{name:'Sample'}).body;
 assert.match(text,/workspace follows the project’s code and reuse rules/);
 assert.match(text,/Markdown \(\.md\)/);
 assert.match(text,/Front end:.*styling approach/);
 assert.doesNotMatch(text,/React|For example|Git repository/);
});
test('reads a Markdown reply without returning the repository, preview tooling, or testing tools',()=>{
 const reply='## Engineering\n- **UI:** React 19 and TypeScript, with CSS Modules and shared design tokens.\n- **Preview app:** Vite with React Router 7.\n- **Testing:** Vitest with jsdom.\n## Project Git repository\nhttps://github.com/example/benefits-app';
 assert.deepEqual(scanFrontEndNotes(reply),{stack:['React 19','CSS Modules','TypeScript'],reason:''});
});
test('a pasted stack alone is a complete import, and a Git-only reply is not',()=>{
 assert.deepEqual(scanFrontEndNotes('We use React 19 and TypeScript.'),{stack:['React 19','TypeScript'],reason:''});
 assert.match(scanFrontEndNotes('Project Git repository: https://github.com/team/project').reason,/front-end language or framework/);
});
test('does not apply an unconfirmed stack or resolve competing frameworks by guessing',()=>{
 const unresolved=scanFrontEndNotes('Front end: React or Vue, not confirmed');
 const competing=scanFrontEndNotes('Front end: React 19, Angular and TypeScript');
 assert.deepEqual(unresolved.stack,[]);
 assert.match(unresolved.reason,/don’t say/);
 assert.deepEqual(competing.stack,[]);
 assert.match(competing.reason,/more than one/);
});
