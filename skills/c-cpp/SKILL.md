---
name: c-cpp
description: C/C++ changes, checks and reviews for desktop or Arduino. Prefer the installed c-cpp-project preset when present.
---

# C/C++ offline

Use project rules, local headers and installed tools. No downloads. Preserve the ABI and dialect.
Read callers and tests. Reproduce failures first. For a review, report findings without edits.

- Check bounds, overflow, ownership, error paths and shutdown. Bound retries and hidden work.
- For firmware or critical code, use fixed capacity after initialization. Apply the [Power of Ten and MISRA review](review.md). A clean analyzer run cannot establish compliance.
- Build and test with strict warnings. Run clang-tidy with the project's configuration and matching compile database.
- Run ASan + UBSan in host tests only. Run TSan separately for threads. Compile firmware for the actual board without uploading.
- Report failures and gaps by target. Keep instrumentation out of release builds.

Open only what you need: [check commands](checks.md), [examples](offline.md), [CERT C](../secure-c/SKILL.md), [C11 ports](../portable-c/SKILL.md).
