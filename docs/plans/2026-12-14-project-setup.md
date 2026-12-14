# Project setup - plan

Spec: ../specs/2026-12-14-project-setup.md. Baseline: afb266d (clean).

1. Exercise Pi registration (extensions/install.js:5) and the staging boundary (lib/project.js:98) through tests/install.test.js. Add setup detection, managed instructions and update logic in lib/setup.js (new). Check cancellation, all presets, legacy installs, custom edits, redirects and repeat runs with bun test tests/install.test.js. Keep the prior snapshot recoverable during updates; never remove an unknown destination.
2. Exercise settings (cli/src/config.c:202) and source selection (cli/src/host.c:132) via tests/verify.test.js. Add shared ownership checks for compiler entries and Arduino diagnostics. Test invalid paths, nested dependencies, included headers and similarly named owned paths with bun test tests/verify.test.js. Verify strict C11 and sanitizer builds with CTest.
3. Update presets/common.md, the agent guides, prompts, README and tests/offline.sh. Run bun test tests, the fixture, offline checks and available Linux checks. Check live Pi command discovery without starting a model. Check interactive behavior via the registered command handler.
