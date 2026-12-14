# Project setup - spec (2026-12-14)

Goal: activate the C/C++ rules for project-owned code with one Pi command and one confirmation.
Non-goals: installing dependencies, running builds during setup, changing hooks, CI or third-party files.
Constraints: use the local bundle, preserve user settings and keep the advanced installer available.

## Acceptance criteria

1. /c-cpp-setup detects Desktop, Arduino or Both. No writes before interactive confirmation.
2. Add a managed pointer to existing root AGENTS.md and CLAUDE.md, or create AGENTS.md if neither exists. Require relevant checks and correction of violations before completion.
3. Reruns repair missing files without duplicate instructions. Offer updates and preserve local changes and existing analyzer settings.
4. Skip vendored, downloaded, submodule, generated and build sources and additional project-relative exclude paths for coding rules. Dependencies must still build. Build and runtime failures remain visible.

Open questions: none.
