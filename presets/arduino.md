## Arduino

Use the configured FQBN and core. Treat sketches as C++. Bound each loop and ISR.
Check timer rollover, flash, RAM and stack. Compile with all warnings. Never upload without permission.
Run clang-tidy and ASan + UBSan on shared host logic. Use separate TSan tests for host threads.
Do not instrument firmware or claim hardware coverage from host tests.
