# Grove React compatibility check

Run `npm ci`, then `npm run verify`. This is a client-only test of the pinned packages, not the app that Foundry generates. It checks the official GroveDivider React wrapper and uses Grove stylesheet classes on a native card and button. The production build can be served by a static preview. In Chrome, the registered divider rendered its shadow content, Grove CSS styled the card and button, and keyboard activation toggled the example details.

See [Using Grove in React](https://github.com/newjersey/njwds#using-grove-in-react). This does not verify any private NJDOL project, a full catalog, or server rendering.
