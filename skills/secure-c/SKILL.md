---
name: secure-c
description: Write and review C code to the SEI CERT C Coding Standard. Use for every task that writes, changes, ports or reviews C source or headers, including small functions and fixes. Use also for security audits of C code, buffer, integer or memory bugs, and questions about a CERT rule ID such as STR31-C.
---

# Secure C (SEI CERT C)

Use the bundled CERT index and examples offline. Source URLs identify the original material. Do not fetch them.
This skill applies the SEI CERT C Coding Standard to C code that you write or review.
CERT C has 122 rules and 183 recommendations. A rule violation can cause undefined behavior or an exploitable defect.

For C changes and reviews, also read [c-cpp](../c-cpp/SKILL.md) once. Apply its Power of Ten limits before you use a pattern.
For example, use structured cleanup instead of `goto`. Keep heap allocation out of critical paths after initialization.
For C11 module layout and porting, also use `portable-c`.

## Files

- `references/patterns.md`: compliant C idioms for the most frequent hazards. Read it before you write C.
- `references/index.md`: all 122 rules and the 59 L1 and L2 recommendations, with severity and level.
- `references/cert/<ID>.md`: the CERT text for one ID, with noncompliant and compliant examples.
  Read one file when a hazard is not clear to you. Do not read all files.

## When you write C

1. Read `references/patterns.md`.
2. For each function, identify the external data: arguments, file and network input, environment variables, return values.
   Treat external data as hostile until the code checks it.
3. Write the code with the patterns. Each pattern names its CERT rule.
4. Do the self-review in "Review checklist". Fix each finding before you show the code.
5. Compile with warnings as errors. Run clang-tidy and separate host checks per [C/C++ checks](../c-cpp/checks.md).
   Use sanitizers only in test builds. Report missing compilers, runtimes or checks.
6. In the reply, list the CERT IDs that apply to the decisions in the code. Use one line for each ID.

Do not add comments that only cite a CERT ID. A comment explains a decision that the code does not show.

## When you review C

1. Read the code and its callers. Identify the trust boundary.
2. Read each function line by line and record each defect that you find.
   Then do each step of "Review checklist" to find more defects. The checklist does not replace the line-by-line read.
3. Find the ID for each finding in `references/index.md`.
4. Report each finding in this format:

```
<file>:<line>  <CERT ID> (<level>)  <defect in one sentence>
  Failure: <input or state> -> <result>
  Fix: <code change>
```

5. Sort the findings by impact: memory corruption and code execution first, then crashes, then other defects.
   Use the CERT level only to sort findings with the same impact. The level includes the cost of the fix, so it does not show impact.
6. Report only defects that you can show. If a finding depends on a caller that you cannot see, mark it "possible".

## Review checklist

Examine each item for every function. The ID in brackets is the main rule.

1. **Integers** [INT30-C, INT31-C, INT32-C, INT33-C]
   - Each `+`, `-` and `*` on a size, count or index cannot wrap or overflow.
   - Each conversion between signed and unsigned types, and to a narrower type, keeps the value.
   - Each `/` and `%` has a nonzero divisor. The code does not divide `INT_MIN` by `-1`.
   - Each shift count is less than the width of the type. The code does not shift a negative value.
2. **Bounds** [ARR30-C, ARR38-C, STR31-C]
   - Each index and each pointer stays inside its object. Check the index before the access.
   - Each `memcpy`, `memset` and `strncpy` length is not more than the size of the destination.
   - Each string buffer has space for the null terminator.
3. **Strings** [STR32-C, STR34-C, STR37-C, STR38-C]
   - Each character array that goes to a string function has a null terminator.
   - `char` values go to `<ctype.h>` functions only after a cast to `unsigned char`.
   - The code does not use `gets`, `strcpy`, `strcat` or `sprintf` with data from outside. [MSC24-C]
4. **Memory** [MEM30-C, MEM31-C, MEM34-C, MEM35-C, MEM36-C]
   - The code checks each allocation result for `NULL`. [ERR33-C]
   - The code checks the size for `malloc` for overflow. It uses `sizeof *p`.
   - The code frees each object exactly once on every path, including the error paths.
   - The code does not use a pointer after `free`. `realloc` does not lose the old pointer when it fails.
   - The code frees only memory that `malloc`, `calloc` or `realloc` returned.
5. **Initialization and lifetime** [EXP33-C, DCL30-C, EXP34-C]
   - Each variable has a value before the code reads it.
   - No function returns the address of a local variable.
   - The code checks each pointer that can be `NULL` before the dereference.
6. **Error handling** [ERR30-C, ERR33-C, ERR34-C]
   - The code checks the return value of each library call that can fail.
   - The code sets `errno` to 0 before a call that reports errors through `errno`, and reads it only after a failure.
   - The code does not use `atoi`, `atol` or `atof`. It uses `strtol` and checks `endptr`, `errno` and the range.
7. **Format strings** [FIO30-C, FIO47-C]
   - The format string is a string literal. The code does not pass external data as the format.
   - Each conversion specifier matches the type of its argument.
8. **Input/output** [FIO34-C, FIO37-C, FIO42-C, FIO46-C]
   - `getc` results go into an `int`, and the code compares them with `EOF`.
   - The code does not assume that `fgets` returns a string with a newline or a nonzero length.
   - The code closes each open file on every path. It does not use a `FILE *` after `fclose`.
9. **Expressions** [EXP30-C, EXP39-C, EXP42-C, EXP45-C]
   - No variable changes twice between sequence points.
   - The code does not access an object through a pointer to an incompatible type.
   - The code does not use `memcmp` to compare structures.
   - No assignment occurs where the code expects a comparison.
10. **Concurrency and signals** [CON31-C, CON43-C, SIG30-C, SIG31-C]
    - Shared data has a lock or atomic access on every path.
    - A signal handler calls only async-signal-safe functions and writes only `volatile sig_atomic_t` variables.
11. **Environment and processes** [ENV32-C, ENV33-C, ENV34-C, POS36-C, POS54-C]
    - The code does not use `system()`. It uses `execve` or `posix_spawn` with an argument array.
    - The code copies the result of `getenv` before the next call to `getenv`.
    - The code drops group privileges before user privileges, and checks each result.
12. **Sensitive data** [MSC32-C, MEM06-C, MSC41-C]
    - Random numbers for security come from the OS CSPRNG, not from `rand`.
    - Passwords and keys are not in the source. The code clears them from memory with a call that the compiler cannot remove.

## Priorities

The CERT level tells you which defects to fix first.

- L1 (priority 12 to 27): the defect is likely, severe and cheap to fix. Fix it in every case.
- L2 (priority 6 to 9): fix it in new code. In old code, fix it when you change the function.
- L3 (priority 1 to 4): fix it in new code. In old code, report it.

Do not change code that the task does not include only to fix L3 findings. Report the findings instead.

## Limits

- The CERT text in `references/cert/` is an abridged copy from October 2026. If a rule ID is not in the index, say so.
- A compiler, sanitizers and a static analyzer find defects that a review does not find. Say which tools did not run.
- CERT C covers C11 and C17 and part of C23. For C89 or a compiler extension, say which rules do not apply.

Source: SEI CERT C Coding Standard, https://github.com/cmu-sei/secure-coding-standards.
Text CC BY 4.0, code examples MIT.
