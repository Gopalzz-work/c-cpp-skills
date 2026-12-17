---
description: Run the project’s selected local C/C++ verification profile.
argument-hint: "[target or test scope]"
---
For trusted projects, prefer the local c-cpp CLI and its compact verification report. Use checks.md if unavailable.
Check the requested desktop targets without editing sources or release settings.
Run c-cpp local --json from the project root. The default is full verification.
For github-hosted, run only normal builds and functional tests locally. Report missing hosted results separately.
For full verification run clang-tidy, ASan plus UBSan and separate TSan for concurrent code. Report gaps by target.
Apply coding rules only to project-owned code. Skip dependencies, generated code and paths in .c-cpp.json exclude.
Scope: ${@:-affected desktop targets}
