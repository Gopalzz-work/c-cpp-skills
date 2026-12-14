---
description: Check an Arduino sketch and its host logic offline. Compile without upload.
argument-hint: "[sketch and FQBN]"
---
Use c-cpp firmware for trusted, configured boards. Otherwise follow the local checks.md. Use installed board packages only.
Identify the board and options before compiling. Never upload or reset a board.
Separate board compilation, host checks and hardware evidence. Report memory totals and any missing checks.
Apply coding rules only to project-owned code. Skip dependencies, generated code and paths in .c-cpp.json exclude.
Scope: ${@:-the current project and its configured boards}
