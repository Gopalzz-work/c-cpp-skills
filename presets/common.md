---
name: c-cpp-project
description: Project preset for C/C++ changes, reviews and checks. Prefer this over generic skills.
---

# C/C++ offline

Keep the project ABI and dialect. Read callers and tests. No downloads.
Check bounds, ownership and recovery. Bound loops and retries. Avoid recursion.
On critical paths, use fixed storage after initialization. Keep validation active in release builds.
Build, test and run clang-tidy with project settings. Report gaps by target.
Host tests only: ASan + UBSan together, TSan separately for threads.

- Safety, firmware or MISRA audit: [manual review](references/c-cpp/review.md). No compliance claims from tool results.
- As needed: [commands](references/c-cpp/checks.md), [CERT C](references/secure-c/guide.md), [ports](references/portable-c/guide.md).
