# Workspace Foundry — package review

## What it does

Foundry creates a portable working agreement for a design project. The incoming brief and component registry are reference evidence. The decision ledger holds what the designer approved. Working preferences and the relevant skill guide how the agent carries out the task.

## Hands-on review

I walked through the NJ Citizen Benefits Portal sample, selected Claude Code, and downloaded the ZIP. The review used the extracted files and separate invocations of the packaged checker. It did not depend on a chat transcript or the Foundry source tree.

| Challenge | Observed result |
| --- | --- |
| Pick up the exported project | Status reported Strict, no approvals, and the repository and version questions. |
| Approve Benefits discovery only using a synthetic decision | A fresh process recovered that approval from the ledger without changing the manifest. |
| Request implementation of Application submission | Rejected: no approval for that feature. |
| Try approved code work without resolving repository setup | Blocked at the repository checkpoint. The same benefits-discovery design work passed preflight. |
| Check a draft journey for residents looking for utility support | The evidence-labeled draft passed. Changing a hypothesis to an observed finding without a source failed. |
| Quietly change Strict to Exploratory and add approved scope in the manifest | The checker rejected drift instead of reporting a pass. |

Regression coverage also checks missing/corrupt state, reopening questions, revoking approvals, changes that affect only a single feature, fake components and tokens, package-version mismatch, mockup-only limits, and offline ZIP generation for the four target layouts.

## Strengths

The project state survives a session change. Developers can inspect what blocked a task without holding up unrelated design work. More specific skill instructions, reusable templates, and structured artifact checks make expected outputs clearer while leaving UX judgment with the designer. The startup file points to the relevant policy and skill instead of repeating all the rules.

## What it still cannot promise

- The checker only runs when called. A local tool cannot authenticate a human approver or stop arbitrary agent edits; a controlled build or merge needs required CI, protected approvals, and appropriate tool permissions.
- It validates declared features, components, tokens, local package version, and evidence fields, not unreported imports, research truth, or the actual diff. A person still owns substantive design and accessibility review.
- Demo analysis and Grove evidence remain bounded to the supplied examples. This review did not run a live Claude session, confirm runtime skill discovery, or benchmark token usage.

## Round 2 follow-up: re-export continuity and runtime pilot

**Browser-to-ZIP:** The original NJ/React/Grove sample exported to Claude Code. In the same wizard, I removed the sample brief, uploaded a synthetic library pickup brief, and separately exported Vue/TypeScript with no shared system to Codex. No NJ references or approved Grove components carried over.

**Hands-on update:** I put a journey map and a recorded Harbor scope approval into the extracted Harbor workspace, re-exported the same setup with a different response preference, previewed the update and applied the exact plan. The preference changed; the artifact and current approval survived; the old decision also remained in the archived update history. The updater rejected combining those separate projects. In separate regression exercises, changed Grove references reopened the version check without discarding scope, changed project goals required reapproval, local generated-file conflicts stopped the update, and a legacy export required explicit identity confirmation with reapproval.

**Guard pilot:** Synthetic Claude Code tool events were evaluated using the exported opt-in hook. Covered direct edits denied missing or invalid signatures, unexpected paths, linked targets and stale decisions. Ordinary reads inside the project still worked. A local Git rehearsal passed a signed changed path and rejected an extra committed path. This did not run in a live Claude Code session or set a protected branch requirement. The guard depends on an externally protected signer, hook copy and policy; it cannot attest the meaning of the diff or control a different process.

## Guided design cycle

From a freshly downloaded NJ workspace, the checker allowed exploration without approval, suggested real backlog items, and rejected a design deliverable before confirmation. A no-research discovery record labeled assumptions and compared approaches. After direction confirmation, I recorded a review of the structured outcome and actual local design representation. Presentation preflight passed, but code preflight stayed blocked. Accepted feedback made presentation fail again; a revised design and a fresh review restored it.

Regression cases cover an unrelated library project in Codex format, uncertain feedback, review freshness after file edits and workspace updates, open questions, and the separately signed build guard. These exercises sent synthetic decisions and reviews through the extracted checker. They did not run a live Claude/Codex conversation or authenticate reviewer independence.
