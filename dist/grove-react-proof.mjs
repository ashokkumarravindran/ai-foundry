// Scoped to the actual client-only build exercised in evidence/grove-react.
export const groveReactProof=Object.freeze({
  package:'@newjersey/njwds',
  version:'2.12.1',
  react:'19.3.1',
  bridge:'@lit/react@1.0.8',
  bundler:'Vite 8.4.2',
  typescript:'7.0.2',
  node:'24.24.0',
  source:'https://github.com/newjersey/njwds#using-grove-in-react'
});
const compatible=new Set(['React 19','TypeScript','CSS Modules','HTML','CSS','JavaScript','Grove Web Components']);
export function matchesGroveReact(profile,evidence,tech){
 return evidence.version===groveReactProof.version&&
   String(profile.package||'').trim().toLowerCase()===groveReactProof.package+'@'+groveReactProof.version&&
   tech.picked.includes('React 19')&&tech.picked.includes('TypeScript')&&
   !tech.unmatched.length&&tech.picked.every(x=>compatible.has(x));
}
export function reactGroveComponents(components){
 const tested=new Set(['GroveDivider','Button','Card']);
 return components.filter(x=>tested.has(x.name)).map(x=>x.name==='GroveDivider'
  ?{...x,import:'@newjersey/njwds/react',namedExport:'GroveDivider',usage:'Use the official React wrapper, backed by the real Grove custom element.'}
  :{...x,usage:'Use Grove CSS and the documented HTML structure rendered through React. This is not a named React export.'});
}
export function groveReactHandoff(){
 const p=groveReactProof;
 return `# Grove with React

This is the fictional demo’s verified integration path, not a claim about the NJDOL project’s setup.

- Front end: React 19 and TypeScript. Use CSS Modules for local layout and Grove styles for shared patterns.
- Preview and build: Vite with TypeScript module resolution set to \`bundler\`.
- Tested together: React and React DOM ${p.react}, Grove ${p.version}, ${p.bridge}, TypeScript ${p.typescript}, and ${p.bundler} on Node ${p.node}.
- How to import: load \`@newjersey/njwds/dist/css/styles.css\` once. Use \`import { GroveDivider } from "@newjersey/njwds/react"\` for the divider. For the card and button, use the Grove HTML structure with \`usa-card\` and \`usa-button\` classes in JSX. Do not invent named exports for them.
- Evidence: the sample typechecked, built, and rendered the official Grove divider and card in Chrome. A keyboard-activated button opened and closed sample details.
- Before adding production code: verify the target repository, its installed versions and team conventions, then request approval. For a new app, propose Vite first. Do not assume an existing router, test suite, or verification command. Add those only when the team needs or approves them.
- Check other components individually. This test doesn’t certify the entire catalog, a private source, or a production build.

Official source: ${p.source}
`;
}
