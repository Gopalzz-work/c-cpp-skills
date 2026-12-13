# Your first check

Start with the included example. It does not change your own code, install software or contact a board. You do not need an AI account.

## Tools

Use **CMake 3.22 or later**, **Ninja** and a **C compiler** such as GCC or Clang. You can check for them with `cmake --version`, `ninja --version` and `gcc --version` or `clang --version`.

- Windows: use a terminal where your compiler, CMake and Ninja work. For MSYS2, use the UCRT64 terminal, not the plain MSYS terminal.
- Linux: use your distribution's compiler, cmake and ninja-build packages.
- You only need Bun or Node.js if you want to copy the optional agent skill into a project.

## Try the example

1. Use a checkout that contains `start.cmake`, or extract the source ZIP from a [release](https://github.com/Gopalzz-work/c-cpp-skills/releases) at version 2.0 or later. Open a terminal in the folder that contains `start.cmake`.
2. Run one command:

   ```sh
   cmake -P start.cmake
   ```

3. Look for **Success!** and **Checker:**. The example checks that two plus three equals five. If the check fails, read the first error above the report path. The path after **Checker:** is your new program.
4. To try a failure, change `!= 5` to `!= 6` in `examples/hello/hello.c`. Run the command again. Look for **TEST FAIL**. Undo the change.

## Check your project

Use the full checker path from step 3 instead of `c-cpp` below. Put quotes around paths with spaces. In PowerShell, put `&` before a quoted program path.

```sh
c-cpp doctor
c-cpp test --project "path/to/your/project"
```

**doctor** lists tools. A missing optional tool is not an error. **test** builds a trusted project that has a CMakeLists.txt file and tests registered with CTest. Builds can run project code. Do not run them on unknown downloads.

- **PASS:** the step succeeded. It does not prove that all code is safe.
- **FAIL:** open the specified log. Check the first error, correct it and retry.
- **SKIPPED:** there is no evidence for this check.
- **No applicable project:** select the folder that contains CMakeLists.txt, or configure a board in .c-cpp.json.

Each demo creates a fresh checker folder in your local user cache. Each check creates a separate temporary report folder. Keep the source folder for the default lint policy. Remove only the printed folders you no longer need.

For agent installation and Arduino, see the [README](README.md). See the [command guide](skills/c-cpp/verification.md) for advanced checks.
