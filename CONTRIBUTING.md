# Contributing

Start with [the example](QUICKSTART.md) and reproduce the problem on a small trusted project. Include the OS, compiler and `c-cpp --version`. Remove private paths, tokens and company data from reports.

1. Work on a branch. Add a regression for both the correct result and the failure it must catch.
2. Keep all verification decisions in C11. The installer and prompts are adapters. Keep platform calls in `cli/src/platform`. Review [the safety boundaries](cli/SAFETY.md).
3. Keep normal builds free of sanitizer flags. Never add a firmware upload, an automatic install or a network dependency to the local verifier.
4. Run the local commands in the [README](README.md). On Linux run `bash tests/advanced.sh /path/to/c-cpp` with GCC, Clang, clang-tidy, jq, Valgrind and CBMC. Run `bash tests/corpus.sh /path/to/c-cpp` with Clang and libFuzzer. State which checks were not available.
5. Include new native sources in both CMake and the installer manifest. Keep references usable in a disconnected snapshot. Do not commit binaries, reports or tool downloads.

GitHub Actions checks pushes to main and feature branches, pull requests and manual runs. It uses read-only repository permissions. The hosted runners download test tools. Local verification does not depend on GitHub.

## Pull request approvals

For authorized AI changes, use a dedicated GitHub App to push the feature branch and open the PR. Do not use the human reviewer's login as a fallback. Keep the App key outside repositories, CI and chat.

Require independent human approval and passing CI for the latest PR revision.
