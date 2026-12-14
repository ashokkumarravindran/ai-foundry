export function resultMark(label){
 const safe=String(label).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 return `<span class="result-mark"><svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path stroke-linecap="round" stroke-linejoin="round" d="m6 10 2.6 2.6L14 7.8"/></svg>${safe}</span>`;
}
