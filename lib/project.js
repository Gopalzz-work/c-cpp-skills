import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { homedir, userInfo } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const bundle = fileURLToPath(new URL("../", import.meta.url));
const profiles = ["Desktop", "Arduino", "Both"];
const policies = {
  Desktop: "clang-tidy.yaml",
  Arduino: "clang-tidy-arduino.yaml",
  "Safety-critical": "clang-tidy-safety-critical.yaml",
};
const stat = path => lstatSync(path, { throwIfNoEntry: false });

export function requireProject(root) {
  const homes = [process.env.HOME, homedir(), userInfo().homedir];
  if (dirname(root) === root || homes.some(home =>
    home && existsSync(home) && !relative(realpathSync(home), root))) {
    throw new Error("Start in a project, not the home or drive root.");
  }
}

export function requirePlain(path) {
  const info = stat(path);
  if (!info?.isDirectory() || info.isSymbolicLink() || relative(path, realpathSync(path))) {
    throw new Error("Not a plain directory: " + path);
  }
  return info;
}

function requireAbsent(target) {
  if (stat(target)) throw new Error("Already exists. No replacement: " + target);
}

// Only the top-level project entry should appear in a skill picker.
function copyGuides(source, dest) {
  const info = lstatSync(source);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error("Invalid reference directory: " + source);
  mkdirSync(dest);
  for (const item of readdirSync(source, { withFileTypes: true })) {
    const path = join(source, item.name);
    if (item.isSymbolicLink()) throw new Error("Linked reference: " + path);
    if (item.isDirectory()) {
      copyGuides(path, join(dest, item.name));
    } else if (item.isFile() && item.name.endsWith(".md")) {
      const guide = item.name === "SKILL.md";
      const contents = readFileSync(path, "utf8");
      writeFileSync(join(dest, guide ? "guide.md" : item.name),
        guide ? contents.replaceAll("/SKILL.md)", "/guide.md)") : contents, { flag: "wx" });
    }
  }
}

const notices = ["COPYING", "LICENSE", "Linux-syscall-note"];

function optionalFiles(root, extras) {
  if (extras !== "CLI and templates") return [];
  const names = [".clangd", ".editorconfig"];
  if (!stat(join(root, "_clang-format"))) names.push(".clang-format");
  if (stat(join(root, "CMakeLists.txt")) && !stat(join(root, "CMakeUserPresets.json"))) {
    names.push("CMakePresets.json");
  }
  return names.filter(name => !stat(join(root, name)));
}

function copyCli(stage) {
  const tools = join(stage, "tools");
  const source = join(bundle, "cli");
  const files = [
    "CMakeLists.txt", "src/verify.h", "src/json.c", "src/config.c", "src/evidence.c",
    "src/assurance.c", "src/checks.c", "src/trials.c",
    "src/main.c", "src/compare.c", "src/host.c", "src/firmware.c", "src/platform/platform.h",
    "src/platform/paths.c", "src/platform/posix.c", "src/platform/win32.c",
    "tests/test.c", "tests/fuzz.c", "tests/board.c", "tests/boundaries.sh", "SAFETY.md",
  ];
  mkdirSync(join(tools, "src", "platform"), { recursive: true });
  mkdirSync(join(tools, "tests"));
  for (const file of files) {
    const path = join(source, file);
    if (!lstatSync(path).isFile() || relative(path, realpathSync(path))) {
      throw new Error("Not a plain CLI source: " + file);
    }
    writeFileSync(join(tools, file), readFileSync(path), { flag: "wx" });
  }
}

export function install(root, target, profile, config, includeCli, publish) {
  const preset = name => readFileSync(join(bundle, "presets", name + ".md"), "utf8").trim();
  const sections = profile === "Both" ? ["desktop", "arduino"] : [profile.toLowerCase()];
  const parts = [preset("common"), ...sections.map(preset)];
  if (includeCli) {
    parts.push("For trusted builds, build the [native CLI](references/c-cpp/verification.md) in tools/. Run `c-cpp local` at the project root. Default: full verification. With `github-hosted` in .c-cpp.json, run only functional tests locally. Require separate hosted verification before merge. Read only failed logs.");
  }
  const entry = parts.join("\n\n") + "\n";

  // Assemble outside skill discovery. Publish the complete snapshot in one rename.
  const stage = mkdtempSync(join(root, ".c-cpp-stage-"));
  const original = requirePlain(stage);
  try {
    for (const name of notices) writeFileSync(join(stage, name), readFileSync(join(bundle, name)), { flag: "wx" });
    if (includeCli) copyCli(stage);
    const refs = join(stage, "references");
    mkdirSync(refs);
    for (const name of ["c-cpp", "secure-c", "portable-c"]) {
      copyGuides(join(bundle, "skills", name), join(refs, name));
    }
    writeFileSync(join(refs, "c-cpp", "clang-tidy.yaml"), config, { flag: "wx" });
    writeFileSync(join(stage, "SKILL.md"), entry, { flag: "wx" });
    const agents = join(root, ".agents");
    const skills = join(agents, "skills");
    for (const dir of [agents, skills]) {
      requirePlain(dirname(dir));
      if (!stat(dir)) mkdirSync(dir);
      requirePlain(dir);
    }
    requirePlain(agents);
    requirePlain(skills);
    if (publish) {
      publish(stage);
      return;
    }
    requireAbsent(target);
    renameSync(stage, target);
  } finally {
    const current = stat(stage);
    if (current?.dev === original.dev && current.ino === original.ino && !current.isSymbolicLink()) {
      rmSync(stage, { recursive: true, force: true });
    }
  }
}

export async function askToInstall({ cwd, select, confirm }) {
  const root = realpathSync(cwd);
  requireProject(root);
  const target = join(root, ".agents", "skills", "c-cpp-project");
  requireAbsent(target);
  const profile = await select("Project preset", [...profiles]);
  if (!profiles.includes(profile)) return;

  const file = join(root, ".clang-tidy");
  const preferred = profile === "Arduino" ? "Arduino" : "Desktop";
  const choices = [preferred, ...Object.keys(policies).filter(p => p !== preferred), "Skip"];
  const existing = stat(file);
  const choice = existing ? "Skip" : await select("Root .clang-tidy profile", choices);
  if (!choices.includes(choice)) return;
  const action = existing ? "Keep existing" : choice === "Skip" ? "Skip" : "Create " + choice;
  const options = ["Skip", "CLI only", "CLI and templates"];
  const extras = await select("Optional project files", [...options]);
  if (!options.includes(extras)) return;
  const templates = optionalFiles(root, extras);
  const summary = [target, action + ": " + file];
  if (extras !== "Skip") summary.push("Copy C11 verification source: tools/CMakeLists.txt, src/ and tests/ (no build)");
  if (templates.length) summary.push("Create: " + templates.join(", "));
  if (await confirm(profile, summary.join("\n")) !== true) return;

  const policy = choice === "Skip" ? preferred : choice;
  const config = readFileSync(join(bundle, "skills", "c-cpp", policies[policy]), "utf8");
  requirePlain(root);
  const additions = templates.map(name => [
    join(root, name), readFileSync(join(bundle, "presets", name.replace(/^\./, ""))),
  ]);
  if (choice !== "Skip") additions.push([file, config]);
  install(root, target, profile, config, extras !== "Skip");
  for (const [path, content] of additions) {
    if (stat(path)) continue;
    try {
      requirePlain(root);
      writeFileSync(path, content, { flag: "wx" });
    } catch (error) {
      if (error.code !== "EEXIST") throw new Error("Skill installed, but cannot create " + path + ": " + error.message);
    }
  }
  return target;
}
