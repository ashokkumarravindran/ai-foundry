# Test report

Seven Node tests passed: sample Grove source fallback and registry; two different project/persona exports; downloadable ZIP validity/extraction; readiness instructions; blocked unsafe profile inputs and ZIP paths; synthetic portal logic; local app routes and simulated provider integration. See `tests/app.test.mjs`.

The real npm package was installed successfully with lifecycle scripts disabled; exact version 2.12.1 and MIT metadata plus package exports and distribution component selectors were inspected. Public Storybook and guidelines requests returned HTTP 403; verified package/repository fallback is shown.

No live AI provider key or Claude Code CLI was present. Neither live provider analysis nor native Claude Code initialization is claimed as passed. No token savings have been benchmarked. Other target runtimes, Figma writes, and arbitrary-source crawling are outside this POC.

Browser verification on managed Chrome: the app rejected an empty starting profile, loaded the benefits sample, navigated all six steps, displayed Grove package fallback evidence, accepted a custom skill and explicit slice approval, showed the changed file preview, and downloaded a ZIP. The browser-downloaded ZIP passed `unzip -tq` and includes native Claude Code instruction, skill and agent files.

The benefits demo filtered programs to Housing, selected Bridge Rent Support, accepted both quick-check inputs and displayed “Possible match in this scenario.” Chrome confirmed the Grove stylesheet was loaded and the native `grove-divider` custom element registered. This is a functional browser smoke test, not an axe audit or an independent mobile browser test. Screenshots are in `evidence/`.

## Editable demo update
Eleven Node tests passed. In Chrome, the original NJ configuration advanced from opening to export using only Next. A second pass changed scope, target runtime, output, design system, package, governance, response preferences and skill selections. Back and visited-step navigation preserved the changes. Recommendations and the export updated; the ZIP contained the selected Codex-style instructions and retained the edited scope and skills. The browser download passed unzip integrity verification. Reset restored the initial project, Grove evidence, Strict policy and skill defaults; Undo restored the edited draft and its position. This did not validate native startup inside Codex or make a live provider call.

## Guided intake and review iteration (December 13)
- 17 automated tests pass. Includes generic extraction from a labeled requirements document, source validation, credential guard, multi-row success measures, provenance on resume, role guidance, and ZIP tests.
- Cloud Chrome: landing and both launch options; full pre-filled journey; edit from review, copy prompt, actual download, reset and undo reset; blank launch with no NJ project data; synthetic PDF and DOCX uploads; replacement confirmation; imported stack/repo/reference; conditional Figma control; copy-and-paste of the engineering message; review edit survives into an actual ZIP. The custom design-system export contains no approved Grove entries.
- Verified downloaded ZIP integrity and contents. No live provider analysis, Claude Code import/session, external design-system link lookup or OCR test.

## Business-brief-only walkthrough

Role-played the missing-context paths in Chrome as a designer without an engineering brief or design-library access. This is an expert walkthrough, not a study with recruited participants.

- The initial guided screen showed two questions, two large help cards, and competing ways forward. Kept one main action for each question and moved the engineering request behind a clearly labeled action.
- Enter build details is the default. The required, sourced product and device choices remain visible in both routes. A designer who says they have the project code link now gets a field and a specific recovery message if they leave it blank.
- Reviewed a sample engineering reply before applying HTML, CSS, JavaScript, and a confirmed no-repository state. Continued to Design System with no references present. Applied sample team references into editable rows, analyzed, edited, and reanalyzed; a new link reached the downloaded package.
- A captured but unverified Figma link did not unlock normal continuation. Mockup scope retained the link for later and did not export approved components or authorize code. Changing the scope was an explicit decision.
- A confirmed absence of a shared library collected a starting approach and reviewer, leading to a planning-only result instead of a waiting state.
- Downloaded and inspected the grounded and mockup ZIPs. Local model responses are scripted; team messages are prepared but not sent; the preview does not verify live private-source access or downstream runtime behavior.

## Unified Build Context and starter-system flow

- Checked project analysis with the real application header still in view above the blocking dialog; focus stayed in the dialog and the page stayed locked. In Chrome the header ended at 72 px and the dialog started at exactly 72 px.
- Walked the single Build Context form without a technical brief. Checked the pale-yellow missing-details notice and keyboard-openable field help. Verified all four Git repository outcomes, missing-link recovery, and the continued ability to review a sample engineering reply without navigating away. Checked the inset select chevron.
- Walked the no-shared-system route without choosing a plan or reviewer. Reviewed the generated stack-aware plan, checked Edit → Cancel recovery, and downloaded a planning ZIP. The missing-access route remained explicitly mockup-only rather than assuming no system.
