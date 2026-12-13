# Native verification plan

Baseline b33906e. See ../specs/2026-12-14-verification.md. Replace the unpublished JS runner, not the installer.

1. Pin failure cases in cli/tests and tests/verify.test.js. Build cli/CMakeLists.txt with C11 and warnings as errors.
2. In cli/src, implement a fixed-capacity JSON reader, strict config and evidence checks. Reject malformed, incomplete and over-limit input.
3. Isolate process and path APIs in src/platform. Use absolute programs, no shell, bounded waits and unique output trees. Test paths with spaces and invalid roots.
4. Add host and firmware pipelines. Test CMake/CTest, lint and format, separate sanitizer runs, LLVM coverage, bounded fuzz, local Arduino indexes and budget failures. Never upload.
5. Update lib/project.js, package metadata and guides. Test installed source builds and no overwrite. Remove superseded draft scripts.
6. Add an offline comparison gate in cli/src/compare.c and tests/verify.test.js. Require 31 matching output pairs. Check the median, p95 and memory cap. Document a controlled baseline and candidate test. Add a Clang-only parser fuzz target.
7. Review all edits and host exceptions. Run CTest, Bun tests, tests/offline.sh, Windows and Linux builds, static analysis and host-only sanitizer tests. No push or deployment.
