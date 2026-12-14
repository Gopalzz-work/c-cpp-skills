---
description: Review C and C++ against the Power of Ten, local CERT C and MISRA guidance.
argument-hint: "[files or revision range]"
---
Read the c-cpp skill and its local review.md. Use local evidence only.
Review without edits. Trace affected callers and tests. Prioritize specific defects with file, line, trigger, effect and fix.
Distinguish verified violations from risks. Report Power of Ten exceptions and MISRA coverage limits.
Apply coding rules only to project-owned code. Skip dependencies, generated code and paths in .c-cpp.json exclude.
Scope: ${@:-working tree changes including new files}
