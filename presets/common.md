---
name: c-cpp-project
description: Use this project's offline preset for C/C++ changes, reviews and checks. Prefer this entry to generic C/C++ skills.
---

# C/C++ project rules

Use local files and installed tools only. No downloads. Keep the project ABI, dialect and build settings.
Read callers and tests. Test the failure or boundary first. For reviews, do not edit.
Use bounded loops, structured control flow, fixed capacity after initialization and small functions.
Check inputs, arithmetic, lifetimes, invariants and results. Avoid recursion and hidden allocation.
Keep checks active in release builds. Keep sanitizers in test builds only.

Read only the relevant local guide:

- Critical code or MISRA review: [Power of Ten and MISRA](references/c-cpp/guide.md). Never infer compliance.
- C: [CERT C](references/secure-c/guide.md). For C11 ports: [portable C](references/portable-c/guide.md).
- Build or test: [commands](references/c-cpp/checks.md). Prefer project settings over [fallback clang-tidy](references/c-cpp/clang-tidy.yaml).
- For a specific hazard: [examples](references/c-cpp/offline.md).

Report actual checks, failures and gaps by target. Do not claim a skipped check passed.
