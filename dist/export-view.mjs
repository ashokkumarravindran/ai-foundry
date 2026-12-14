import {resultMark} from './result-status.mjs';
import {renderOpenQuestions} from './open-questions.mjs';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({
 '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
}[c]));

const svg = (path, cls='') => `<svg class="${cls}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
const icons = {
 check:svg('<path d="m5 12 4 4L19 6"/>'),
 zip:svg('<path d="M6 3h8l4 4v14H6zM14 3v5h4M11 7h1m-1 3h1m-1 3h1m-1 3h1"/>'),
 folder:svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/>'),
 prompt:svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>'),
 file:svg('<path d="M6 3h8l4 4v14H6zM14 3v5h4"/>'),
};

export function fileTree(paths){
 const root=new Map();
 for(const path of paths){
  let dir=root;
  for(const part of path.split('/').slice(0,-1)){
   if(!dir.has(part))dir.set(part,new Map());
   dir=dir.get(part);
  }
  dir.set(path.split('/').at(-1),path);
 }
 return root;
}

function renderTree(tree, entry, root=true){
 return `<ul class="bundle-branch${root?' bundle-root':''}">${[...tree].map(([name,node])=>node instanceof Map
  ? `<li><details open><summary>${icons.folder}<span>${escape(name)}</span></summary>${renderTree(node,entry,false)}</details></li>`
  : `<li><button type="button" data-file="${escape(node)}" aria-label="Preview ${escape(node)}" aria-pressed="${node===entry}">${icons.file}<span>${escape(name)}</span></button></li>`).join('')}</ul>`;
}

export function renderExport(out,p,adapter){
 const keys=Object.keys(out.files);
 const skills=keys.filter(k=>k.startsWith(adapter.skills+'/')&&k.endsWith('/SKILL.md')).length;
 const runtime=p.runtime.replace(/ \(not validated\)$/,'');
 const readiness=out.readiness;
 const draft=readiness?.level==='draft', mockup=readiness?.level==='mockup';
 const start=readiness?.handoff||'Review the suggested starting point before requesting implementation.';
 return `<section class="handoff-ready" aria-labelledby="step-title">
 ${resultMark('Workspace packaged')} <span class="context-source">${escape(readiness?.label||'')}</span>
 <h2 id="step-title" tabindex="-1">${mockup?'Your mockup workspace is packaged.':draft?'Your draft workspace is packaged.':'Your workspace is packaged.'}</h2>
 <p class="export-project"><strong>${escape(p.name)}</strong> <span aria-hidden="true">·</span> ${escape(runtime)}</p>
 <p>The ZIP has your project details, reuse rules, open questions, and instructions for working with AI. Keep the files together.</p>
 <div class="export-actions"><button class="primary" id="download" type="button">${mockup?'Download mockup ZIP':draft?'Download draft ZIP':'Download workspace ZIP'}</button><button class="secondary" id="copy" type="button">Copy starter prompt</button></div>
 <span class="bundle-count">${keys.length} files · ${skills} ${skills===1?'skill':'skills'}</span>
 <p class="status" role="status" id="export-status"></p>
 </section>
 ${renderOpenQuestions(readiness?.issues,{packaged:true})}
 <section class="handoff-next" aria-labelledby="handoff-title">
 <h3 id="handoff-title">Start your first session in ${escape(runtime)}</h3>
 <ol class="handoff-flow">
  <li><span class="flow-icon">${icons.zip}</span><strong>1. Unzip the workspace</strong><p>Unzip it into a new folder so you don’t overwrite existing files.</p></li>
  <li><span class="flow-icon">${icons.folder}</span><strong>2. Open the folder</strong><p>Open the folder containing <code>${escape(out.entry)}</code> in ${escape(runtime)}.</p></li>
  <li><span class="flow-icon">${icons.prompt}</span><strong>3. Paste the starter prompt</strong><p>Copy the starter prompt above, or find it in <code>BOOTSTRAP.md</code>.</p></li>
 </ol>

 <p class="handoff-note"><strong>${mockup?"What this workspace can do:":"Before you ask AI to build:"}</strong> ${escape(start)}</p>
 ${adapter.manual?`<p class="handoff-note">The setup hasn’t been tested in ${escape(runtime)}. Check how the tool loads the instructions before starting.</p>`:''}
 ${p.entry==='existing'?'<p class="handoff-note">Review the files before merging. Keep your existing project instructions.</p>':''}
 </section>
 <details class="bundle-section" id="bundle-details">
 <summary>Preview files in the ZIP</summary>
 <p>Preview any file below. Every file shown here is included in the same download.</p>
 <div class="bundle-browser">
  <nav aria-label="Workspace ZIP files">${renderTree(fileTree(keys),out.entry)}</nav>
  <section class="bundle-preview" aria-label="File preview">
   <div class="preview-label" id="file-path">${escape(out.entry)}</div>
   <pre id="file-preview" tabindex="0" aria-labelledby="file-path">${escape(out.files[out.entry])}</pre>
  </section>
 </div>
 </details><p class="export-end"><button class="link" id="export-review" type="button">← Back to review</button></p>`;
}
