import {
  existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync,
} from "node:fs";
import { homedir, userInfo } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const bundle = fileURLToPath(new URL("../", import.meta.url));
const profiles = ["Desktop", "Arduino", "Both"];
const stat = path => lstatSync(path, { throwIfNoEntry: false });

function requireProject(root) {
  const homes = [process.env.HOME, homedir(), userInfo().homedir];
  if (dirname(root) === root || homes.some(home =>
    home && existsSync(home) && !relative(realpathSync(home), root))) {
    throw new Error("Start in a project, not the home or drive root.");
  }
}

function requirePlain(path) {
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
    } else if (item.isFile() && /\.(md|yaml)$/.test(item.name)) {
      const guide = item.name === "SKILL.md";
      const contents = readFileSync(path, "utf8");
      writeFileSync(join(dest, guide ? "guide.md" : item.name),
        guide ? contents.replaceAll("/SKILL.md)", "/guide.md)") : contents, { flag: "wx" });
    }
  }
}

function install(root, target, profile) {
  const preset = name => readFileSync(join(bundle, "presets", name + ".md"), "utf8").trim();
  const sections = profile === "Both" ? ["desktop", "arduino"] : [profile.toLowerCase()];
  const entry = [preset("common"), ...sections.map(preset)].join("\n\n") + "\n";

  // Assemble outside skill discovery. Publish the complete snapshot in one rename.
  const stage = mkdtempSync(join(root, ".c-cpp-stage-"));
  const original = requirePlain(stage);
  try {
    const refs = join(stage, "references");
    mkdirSync(refs);
    for (const name of ["c-cpp", "secure-c", "portable-c"]) {
      copyGuides(join(bundle, "skills", name), join(refs, name));
    }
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
    requireAbsent(target);
    renameSync(stage, target);
  } catch (error) {
    const current = stat(stage);
    if (current?.dev === original.dev && current.ino === original.ino && !current.isSymbolicLink()) {
      rmSync(stage, { recursive: true, force: true });
    }
    throw error;
  }
}

export async function askToInstall({ cwd, select, confirm }) {
  const root = realpathSync(cwd);
  requireProject(root);
  const target = join(root, ".agents", "skills", "c-cpp-project");
  requireAbsent(target);
  const profile = await select([...profiles]);
  if (!profiles.includes(profile)) return;
  if (await confirm(profile, target) !== true) return;
  requirePlain(root);
  install(root, target, profile);
  return target;
}
