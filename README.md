# c-cpp-skills

Offline C and C++ guidance for coding agents. Choose a **Desktop**, **Arduino** or **Both** preset once per project. The agent starts with one short skill and reads detailed references only when needed. Pi is optional.

## Install in a project

From your project root, clone the bundle alongside your project. Review the source before running the installer.

```sh
git clone https://github.com/Gopalzz-work/c-cpp-skills.git ../c-cpp-skills
bun ../c-cpp-skills/install.js
```

You can also run `node ../c-cpp-skills/install.js` with a current Node.js release. No package installation is necessary. For another project, reuse the checkout. For disconnected machines, transfer the reviewed checkout instead of cloning it.

1. Select **Desktop**, **Arduino** or **Both** in your terminal.
2. Choose a root `.clang-tidy` profile or **Skip** to keep inherited settings. Existing files are preserved without a prompt.
3. Check the destination and profile. Type `INSTALL` to confirm or press Enter to cancel.
4. Restart your agent or reload its skills.

The installer creates `.agents/skills/c-cpp-project/` under the current directory. It copies Markdown and a clang-tidy configuration, not executable code. All internal references are relative. Share this directory in the project if you want the team to use the same snapshot. It remains usable after you move the project or remove the checkout.

The installer refuses to replace the project skill. To update, preserve your changes, move the previous snapshot outside skill discovery and run the installer again. Compare the versions before removing the old copy.

### Agent support

- **Agents with project skill discovery:** use `.agents/skills/c-cpp-project/SKILL.md`. Only one skill entry is installed.
- **Agents with another skills directory:** place the entire generated `c-cpp-project` folder in that directory instead. Keep its references together.
- **Agents that read project instructions:** add this line to the project's instruction file, such as `AGENTS.md` or `CLAUDE.md`:

  > For C, C++ or Arduino tasks, read .agents/skills/c-cpp-project/SKILL.md first. Open only the references needed for this task.

The installer does not change your instruction files, compiler settings or CI. It has no automatic install hook or noninteractive mode. The terminal command rejects piped input and arguments. Interactive confirmation prevents unattended use through these interfaces. It is not a security boundary against software that controls your terminal or files.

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

For a persistent Pi package, run `pi install git:github.com/Gopalzz-work/c-cpp-skills`. Use `/reload` after updating. Disable duplicate standalone copies of the same skills. The adapter registers a command, not a model tool.

| Pi command | Purpose |
| --- | --- |
| `/c-cpp-install` | In the terminal UI, choose and confirm a project preset. No RPC, print, JSON or automatic installation. |
| `/skill:c-cpp` | Use the full desktop and Arduino guide. |
| `/skill:secure-c` | Review C with the local CERT index. |
| `/skill:portable-c` | Port modules to ISO C11. |
| `/c-cpp-check parser` | Run desktop checks on the selected target. |
| `/c-cpp-review src/` | Review without edits. |
| `/arduino-check Blink arduino:avr:uno` | Compile without uploading. |

## Test locally

- `bun test tests/install.test.js` checks all presets, local links, refusal paths and project isolation.
- `bash tests/offline.sh` checks the optional Pi adapter, CERT index and clang-tidy behavior. It needs Pi, Git, jq, Bash, standard shell utilities and clang-tidy. It uses a temporary profile and makes no model request.

## Sources and limits

- [Power of Ten and MISRA guidance](skills/c-cpp/review.md): engineering checks based on Gerard J. Holzmann's *The Power of Ten: Rules for Developing Safety-Critical Code*, IEEE Computer, 2006, DOI 10.1109/MC.2006.212. The C++ guidance is an adaptation, not NASA certification.
- [CERT C](skills/secure-c/references/index.md): 181 abridged local entries from Carnegie Mellon University's Software Engineering Institute. See the [attribution and licenses](skills/secure-c/NOTICE.md).
- The package does not include proprietary MISRA standards. Formal assessment requires your licensed rules, project policy and compliance evidence.
