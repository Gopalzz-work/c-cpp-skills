---
description: Check desktop C and C++ locally with clang-tidy and isolated sanitizer builds.
argument-hint: "[target or test scope]"
---
For trusted projects, prefer the local c-cpp CLI and its compact verification report. Use checks.md if unavailable.
Check the requested desktop targets without editing sources or release settings.
Run the normal tests and clang-tidy. Run ASan plus UBSan in a separate host build.
For concurrent code, run TSan in another build. Report evidence and coverage gaps by target.
Apply coding rules only to project-owned code. Skip dependencies, generated code and paths in .c-cpp.json exclude.
Scope: ${@:-affected desktop targets}
