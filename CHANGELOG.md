# Changelog

## [Unreleased]

### Added

- Added `c-cpp local` and an opt-in `github-hosted` verification profile for host-only CMake projects. Explicit full verification is unchanged.

## [2.0.0] - 2026-12-14

### Added

- Run `cmake -P start.cmake` to build the C11 verifier and check an example. See QUICKSTART.md.
- Select one source with `focus --file`. Use a shared agent guide and a portable project skill.
- Check a host process with Valgrind, measure a time budget, inspect GCC frame reports and compare a supplied mutant with its reference.
- Check a C harness with CBMC or Frama-C Eva. Use an optional seed directory for libFuzzer.
- GitHub Actions checks Windows and Linux, including negative tests for incomplete evidence.

### Changed

- Running the checker without arguments prints help and exits successfully. Scripts must select a command explicitly.
- Existing v1 settings remain supported. Additional checks are opt-in. Once configured, they are required for `verify`.
- Rebuild the CLI and refresh any installed source snapshot to use the new commands.

## [1.3.0] - 2026-12-14

### Added

- Native C11 verification CLI for Windows and Linux. Build with CMake 3.22 or later and Ninja. Run `c-cpp doctor` to check local tools.
- Separate checks for tests, static analysis, formatting, host sanitizers, coverage and fuzzing. Arduino checks compile only and report flash and static RAM.
- Local JSON reports and logs. Use `c-cpp compare` to check paired output hashes, timing and peak memory measurements.
- Optional CLI source and project templates in the interactive installer. Select **Skip** to keep the guidance-only setup.

### Changed

- Original project files now use GPL-2.0-only WITH Linux-syscall-note. Third-party notices and licenses still apply.
- Existing installations stay intact. See the README for update instructions and the CLI safety limits.

## [1.2.0] - 2026-12-14

### Added

- Desktop, Arduino and safety-critical clang-tidy profiles. Detailed review guides load on demand.
