---
description: Check an Arduino sketch and its host logic offline. Compile without upload.
argument-hint: "[sketch and FQBN]"
---
Use c-cpp firmware for trusted, configured boards. Otherwise follow the local checks.md. Use installed board packages only.
Identify the board and options before compiling. Never upload or reset a board.
Separate board compilation, host checks and hardware evidence. Report memory totals and any missing checks.
Scope: ${@:-the current project and its configured boards}
