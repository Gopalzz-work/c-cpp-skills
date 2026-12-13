---
description: Check desktop C and C++ locally with clang-tidy and isolated sanitizer builds.
argument-hint: "[target or test scope]"
---
Read the c-cpp skill and its local checks.md. Use local references only.
Check the requested desktop targets without editing sources or release settings.
Run the normal tests and clang-tidy. Run ASan plus UBSan in a separate host build.
For concurrent code, run TSan in another build. Report evidence and coverage gaps by target.
Scope: ${@:-affected desktop targets}
