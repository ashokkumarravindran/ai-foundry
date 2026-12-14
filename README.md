# Workspace Foundry
A guided setup for portable AI design workspaces. Foundry packages project context, reuse evidence, approval rules, ways of working, and on-demand skills. It does not create screens, deploy code, verify private links, or grant permission to implement.

## Walkthrough
1. Open **Try the sample scenario**. Start a new project with two editable fictional NJ Citizen Benefits Portal source files. Add or remove files (PDF, DOCX, Markdown, or TXT), then **Analyze project files**. The browser reads supported text and matches recognizable headings locally.
2. Review project essentials. Project name, design goal, a user group, and a success measure are required. Outcomes are tool-neutral; research notes and personas are optional.
3. Confirm build context. Select technologies from the catalog and add the project code link if known. No repo is different from a repo whose location is unknown. Switch between direct entry and two guided prompts that explain where to find the tools and code link and accept the answers without changing views. The guide can draft a message for unresolved questions; it does not send it or require a reply.
4. Find design-system references. The mock starts with no design-system notes or prefilled links. Use the guidance or copy the sample Grove references into the real editor. Analyze, review the findings, and use Edit references to make changes and reanalyze. An unverified link is not a missing component. Changing sources clears previous findings and re-evaluates the library identity. Choose whether you have references, need help finding them, or have confirmed there is no shared system. Missing access can be saved as pending; confirmed absence needs a reuse plan and reviewer, not invented approvals.
5. Pick an AI tool and ways of working. Review readiness and open checks, optionally customize skills, then generate the workspace. Missing build technologies or unverified reuse evidence produce a clearly labeled draft, not build approval.
6. Download the single ZIP. Extract it, open the folder in the selected tool, and paste the starter instructions. Actual access, package installation, and tool loading still need verification before implementation.

## Evidence and limits
The hosted walkthrough uses deterministic rules, simulated progress, and a bundled Grove evidence snapshot. It does not send forms, call a model, or open pasted URLs. The snapshot was based on `@newjersey/njwds@2.12.1`; a catalog record is not evidence of installation or approval in a particular project. Figma/Storybook links without direct evidence stay unverified. Claude Code project paths are included, but a downstream session and production component build have not been run. Other tool exports are not validated integrations.

The local dev server can enable optional provider review only when securely configured with `ANTHROPIC_API_KEY`. Without it the sample does not make AI calls. Use synthetic data for rehearsal. Keep access tokens and passwords out of artifacts.

## Development
Run `npm run dev` to serve locally. Tests: `npm test`. The hosted build is static under `dist/`. Browser setup is saved in this tab; refresh can resume completed edits. Reset restores the fictional inputs. Scanned PDFs need OCR before import.
