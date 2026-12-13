# Changelog

## [Unreleased]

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
