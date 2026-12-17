# c-cpp-skills

Check a C or C++ project on your own computer. Run tests, find memory errors, or compile Arduino code without uploading it. The checker is written in C11. **No AI account is required.**

[Start here](QUICKSTART.md) · [Commands](skills/c-cpp/verification.md) · [Agent setup](skills/c-cpp/agents.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Build results][actions]

[actions]: https://github.com/Gopalzz-work/c-cpp-skills/actions/workflows/verify.yml

## Try it in one command

Open a terminal in the source folder. You need CMake 3.22+, Ninja and a C compiler. Run:

```sh
cmake -P start.cmake
```

The demo builds the checker and tests [a small example](examples/hello/hello.c). Look for **Success!** and the checker path. It does not change your project.

| I want to… | Start with… |
| --- | --- |
| Find a missing tool | `c-cpp doctor` |
| Run my tests | `c-cpp test --project my-project` |
| Check one changed file | `c-cpp focus --file src/main.c` |
| Check for leaks | [Memory and ownership](skills/c-cpp/advanced.md) |
| Set timing or stack limits | [Button lab](examples/lab/README.md) |
| Use a coding agent | In Pi, run `/c-cpp-setup` from your project root. |

Use the printed checker path in place of `c-cpp` until you add the checker folder to PATH. Only run checks on trusted projects. See the [release notes](CHANGELOG.md) for changes.

## Set up a project in Pi

With the Pi package loaded (see **Optional Pi adapter** below), open your project root and run:

```text
/c-cpp-setup
```

Check the detected preset and paths. Confirm once. Use `/reload` or restart your agent to load the rules. Setup copies the skill and native verifier source, not a binary. It never builds the project or installs tools. Build the checker as shown under **Verification CLI** before first use and rebuild it after an update.

- Desktop: a CMake project or configured host. Arduino: a sketch or configured board. Both: evidence of both. Without a board signal, setup defaults to Desktop. Use the manual installer first for another choice.
- Setup manages one marked section in each existing root `AGENTS.md` and `CLAUDE.md`. If neither exists, it creates `AGENTS.md`. Put personal rules outside the markers. Agents that load these instructions must use the project preset, fix violations before completing changes and report missing checks. No Git hooks or CI changes.
- Rerun to repair missing files or update the installed preset. Setup uses checksums in the skill's `.setup.json` to keep local edits. It preserves unrecognized files in older snapshots. Review any reported differences before building.
- Setup keeps the analyzer profile inside the snapshot so dependencies do not inherit a new root policy. Existing analyzer settings stay in place.

### Third-party code

Apply coding rules only to project-owned files. Dependencies still build and link. The verifier skips common dependency directories, Git submodules, generated and build trees. Add nonstandard paths to the existing root `.c-cpp.json`, for example:

```json
{ "exclude": ["libs/legacy-sdk", "drivers/vendor-sdk"] }
```

See [scope and limits](skills/c-cpp/verification.md). This setting does not change your editor, build system or separate analyzer runs.

## Manual installation

From your project root, clone the bundle alongside your project. Review the source before running the installer.

```sh
git clone https://github.com/Gopalzz-work/c-cpp-skills.git ../c-cpp-skills
bun ../c-cpp-skills/install.js
```

You can also run `node ../c-cpp-skills/install.js` with a current Node.js release. No package installation is necessary. For another project, reuse the checkout. For disconnected machines, transfer the reviewed checkout instead of cloning it.

1. Select **Desktop**, **Arduino** or **Both** in your terminal.
2. Choose a root `.clang-tidy` profile or **Skip** to keep inherited settings. Existing files are preserved without a prompt.
3. Choose **Skip**, **CLI only** or **CLI and templates**. Review the displayed paths. The optional templates add missing .clang-format, .clangd, .editorconfig and, for a compatible CMake project without presets, CMakePresets.json.
4. Type `INSTALL` to confirm or press Enter to cancel.
5. Restart your agent or reload its skills.

The installer creates `.agents/skills/c-cpp-project/` under the current directory. By default it copies guidance, licenses and a clang-tidy profile. The two CLI options copy C11 source and tests. They do not build or run code. All internal references are relative. Share this directory in the project if you want the team to use the same snapshot. It remains usable after you move the project or remove the checkout.

The manual installer refuses to replace the project skill. Use `/c-cpp-setup` to activate it in Pi. To update manually, preserve your changes, move the previous snapshot outside skill discovery and run the installer again. Compare the versions before removing the old copy.

### Agent support

- **Agents with project skill discovery:** use `.agents/skills/c-cpp-project/SKILL.md`. Only one skill entry is installed.
- **Agents with another skills directory:** place the entire generated `c-cpp-project` folder in that directory instead. Keep its references together.
- **Agents that read project instructions:** add this line to the project's instruction file, such as `AGENTS.md` or `CLAUDE.md`:

  > For project-owned C, C++ or Arduino tasks, read .agents/skills/c-cpp-project/SKILL.md first. Skip dependencies, generated code and paths in `.c-cpp.json` `exclude`.

The manual installer does not change your instruction files, compiler settings or CI. It has no automatic install hook or noninteractive mode. The terminal command rejects piped input and arguments. Interactive confirmation prevents unattended use through these interfaces. It is not a security boundary against software that controls your terminal or files.

## Verification CLI

Build the native C11 verifier once with CMake 3.22+ and Ninja. No JavaScript runtime is needed for verification. Use an external build directory.

```sh
cmake -S ../c-cpp-skills/cli -B ../c-cpp-build -G Ninja
cmake --build ../c-cpp-build
ctest --test-dir ../c-cpp-build --output-on-failure
../c-cpp-build/c-cpp doctor
../c-cpp-build/c-cpp check
../c-cpp-build/c-cpp verify --json
```

For the installed source, replace `../c-cpp-skills/cli` with `.agents/skills/c-cpp-project/tools`. Add the build directory to PATH to use `c-cpp`. Rebuild after moving the source tree. See [design limits](cli/SAFETY.md). This is a host aid, not a certified safety tool.

For performance work, use [paired benchmarks](skills/c-cpp/benchmarks.md) and `c-cpp compare`. It checks supplied results, median and p95 times, and peak memory. A 100× goal is a test threshold, not a promise.

A CMake project with CTest works without a configuration file. Add `.c-cpp.json` to select host threading, coverage, fuzzing, complexity limits and Arduino boards. See the [command and configuration guide](skills/c-cpp/verification.md) and [test design notes](skills/c-cpp/testing.md). Each run produces a short summary, a JSON report and local logs. Run only reviewed builds: disconnected settings do not sandbox project scripts.

## Verification profiles

Run `c-cpp local` at the project root. It defaults to full verification. A host-only CMake project may opt in to `{"verification":"github-hosted"}` in `.c-cpp.json`. Then the local command runs only the normal build and CTest. Rebuild the checker after updating an existing snapshot.

The project must provide and require its own GitHub-hosted checks. Run `c-cpp verify` for the full pipeline on a supported runner. A local pass is **not** a merge result. Setup does not create workflows or change repository settings. See the [scope and reporting rules](skills/c-cpp/verification.md).

## Presets and checks

| Preset | Focus |
| --- | --- |
| Desktop | Ownership, native builds, clang-tidy, ASan + UBSan and separate TSan checks for threaded code |
| Arduino | Board and core selection, bounded loops, interrupts, memory, timer rollover and compilation without upload |
| Both | Host and board checks with separate evidence for shared code |

### Project .clang-tidy

Choose the analyzer policy independently of the skill preset. The installer offers the matching profile first (Desktop for Both). All profiles treat warnings as errors and check recursion, return values and the 60-line function limit.

- [Desktop](skills/c-cpp/clang-tidy.yaml): concurrency, special member functions, moves and overrides.
- [Arduino](skills/c-cpp/clang-tidy-arduino.yaml): C-style heap allocation, braces and nesting depth.
- [Safety-critical](skills/c-cpp/clang-tidy-safety-critical.yaml): stricter nesting, discarded results, assertions and mutable globals. Manual safety review is still required.

Already installed? If the project has no policy, copy one profile to `.clang-tidy` at the project root. Run `clang-tidy --config-file=.clang-tidy --verify-config`. Normal runs discover the file automatically. Keep the root file with the project.

Use sanitizers only in host test builds, never in firmware or release binaries. The [check guide](skills/c-cpp/checks.md) gives commands. The [diagnostic notes](skills/c-cpp/diagnostics.md) explain what the checks can miss. The [offline reference](skills/c-cpp/offline.md) covers local API evidence, ownership, data boundaries and timing.

The bundle does not include compilers, board packages, models or project dependencies. Install those separately. For fully disconnected work, use a local model and a host configuration that does not require network services.

## Optional Pi adapter

To try the reviewed checkout from the project root:

```sh
pi --offline --no-mcp -e ../c-cpp-skills
```

For a persistent Pi package, run `pi install git:github.com/Gopalzz-work/c-cpp-skills`. Use `/reload` after updating. Disable duplicate standalone copies of the same skills. The adapter registers interactive commands, not model tools.

| Pi command | Purpose |
| --- | --- |
| `/c-cpp-setup` | Detect the preset, install or update the verifier source, and activate project rules with one confirmation. |
| `/c-cpp-install` | In the terminal UI, choose and confirm a project preset. No RPC, print, JSON or automatic installation. |
| `/skill:c-cpp` | Use the full desktop and Arduino guide. |
| `/skill:secure-c` | Review C with the local CERT index. |
| `/skill:portable-c` | Port modules to ISO C11. |
| `/c-cpp-check parser` | Run desktop checks on the selected target. |
| `/c-cpp-review src/` | Review without edits. |
| `/arduino-check Blink arduino:avr:uno` | Compile without uploading. |

## GitHub Actions

The [Verify workflow](.github/workflows/verify.yml) runs on Windows, Linux and macOS. It checks the beginner demo, builds, installer, sanitizer tests, parser fuzzing and examples with deliberate failures. It uses read-only repository permissions. The hosted runners download tools. Your local project does not need GitHub or a network connection.

## Test locally

- `bun test tests` checks presets, refusal paths, result parsing, license copies and project isolation.
- `c-cpp check --project tests/fixture` builds the sample project. For a full Linux run, use `CC=clang CXX=clang++ c-cpp verify --project tests/fixture` with the matching LLVM tools and runtimes.
- `bash tests/offline.sh` checks the optional Pi adapter, CERT index and clang-tidy behavior. It needs Pi, Git, jq, Bash, standard shell utilities and clang-tidy. It uses a temporary profile and makes no model request.

## License

Original project files use **GPL-2.0-only WITH Linux-syscall-note**. See [COPYING](COPYING), [GPL version 2](LICENSE) and the [Linux syscall note](Linux-syscall-note). Third-party CERT excerpts retain their original licenses.

## Sources and limits

- [Power of Ten and MISRA guidance](skills/c-cpp/review.md): engineering checks based on Gerard J. Holzmann's *The Power of Ten: Rules for Developing Safety-Critical Code*, IEEE Computer, 2006, DOI 10.1109/MC.2006.212. The C++ guidance is an adaptation, not NASA certification.
- [CERT C](skills/secure-c/references/index.md): 181 abridged local entries from Carnegie Mellon University's Software Engineering Institute. See the [attribution and licenses](skills/secure-c/NOTICE.md).
- The package does not include proprietary MISRA standards. Formal assessment requires your licensed rules, project policy and compliance evidence.
