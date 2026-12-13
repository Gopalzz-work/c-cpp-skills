# Button lab

Imagine that a button becomes active at 128 clock ticks. The example checks 127, 128 and 129. The expected output is `off,on,on`.

Run these commands from the repository root after the [quick start](../../QUICKSTART.md). Replace `c-cpp` with the checker path.

```sh
c-cpp test --project examples/lab
c-cpp profile --project examples/lab
c-cpp mutate --project examples/lab
```

The reference and the intentional mutant disagree at 128. The mutation check should report one difference across eight inputs. A surviving mutant means these cases did not distinguish the two builds.

With GCC, try `c-cpp simulate --project examples/lab`. It checks static stack frames and runs the host model. This does not measure a microcontroller.

On Linux, try `memory` with Valgrind and `prove` with CBMC. The harness includes the same button.h as the application. It checks three tick values, not every possible input. For the full lab, use GCC, CTest, Ninja, clang-tidy, Cppcheck, ASan, UBSan, Valgrind and CBMC.

See [settings and limits](../../skills/c-cpp/advanced.md). No hardware is necessary.
