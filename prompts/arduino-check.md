---
description: Check an Arduino sketch and its host logic offline. Compile without upload.
argument-hint: "[sketch and FQBN]"
---
Read the c-cpp skill, its local checks.md and its Arduino guidance. Use installed board packages only.
Identify the board and options before compiling. Never upload or reset a board.
Separate board compilation, host checks and hardware evidence. Report memory totals and any missing checks.
Scope: ${@:-the current project and its configured boards}
