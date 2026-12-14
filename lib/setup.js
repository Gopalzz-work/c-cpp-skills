import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { install, requirePlain, requireProject } from "./project.js";

const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const stat = path => lstatSync(path, { throwIfNoEntry: false });
const hash = data => createHash("sha256").update(data).digest("hex");
// v2.0.0 (afb266d) did not store a manifest. Only migrate known, unchanged files.
const legacy = JSON.parse(readFileSync(new URL("./v2-files.json", import.meta.url), "utf8"));
const manifest = ".setup.json";
const begin = "<!-- c-cpp-setup:start -->";
const end = "<!-- c-cpp-setup:end -->";
const rules = `${begin}
For project-owned C, C++ and Arduino work, read .agents/skills/c-cpp-project/SKILL.md first. Follow its rules for edits, tests and reviews.
Skip third-party code, submodules, generated and build output, and paths in .c-cpp.json exclude. Never rewrite them to satisfy these rules.
Before completing changes, run applicable checks, fix violations and report failures or missing evidence. For review only, report findings without edits.
${end}`;

function read(path) {
  const info = stat(path);
  if (!info) return undefined;
  if (!info.isFile() || info.isSymbolicLink() || info.nlink !== 1) throw new Error(`Not a plain file: ${path}`);
  return readFileSync(path);
}

// Discovery is read-only. Do not traverse junctions, package trees or nested repositories.
function detect(root) {
  const config = JSON.parse(read(join(root, ".c-cpp.json"))?.toString() ?? "{}");
  const modules = read(join(root, ".gitmodules"))?.toString() ?? "";
  const excluded = new Set((config.exclude ?? []).map(path => path.replace(/\/$/, "").toLowerCase()));
  for (const match of modules.matchAll(/^\s*path\s*=\s*(.+)$/gmi)) {
    excluded.add(match[1].trim().replace(/^"|"$/g, "").toLowerCase());
  }
  let desktop = Boolean(config.host);
  let board = Boolean(config.boards?.length);
  const pending = [""];
  while (pending.length && !(board && desktop)) {
    const dir = pending.pop();
    for (const item of readdirSync(join(root, dir), { withFileTypes: true })) {
      const name = item.name;
      const path = dir ? `${dir}/${name}` : name;
      if (item.isSymbolicLink() || excluded.has(path.toLowerCase())) continue;
      if (item.isDirectory()) {
        if (/^(?:\.git|\.agents|\.pi|third[_-]?party|vendor|external|_deps|deps|node_modules|vcpkg_installed|build|cmake-build-.*|CMakeFiles|generated|out|\.pio)$/i.test(name)) continue;
        if (!stat(join(root, path, ".git"))) pending.push(path);
      } else if (item.isFile()) {
        if (/\.(ino|pde)$/i.test(name)) board = true;
        if (name === "CMakeLists.txt" && config.host !== false) desktop = true;
      }
    }
  }
  if (!board) return "Desktop";
  return desktop ? "Both" : "Arduino";
}

function instructions(root) {
  const docs = ["AGENTS.md", "CLAUDE.md"].filter(name => stat(join(root, name)));
  if (!docs.length) docs.push("AGENTS.md");
  return docs.map(name => {
    const path = join(root, name);
    const data = read(path);
    const original = data?.toString() ?? "";
    if (data && (!data.equals(Buffer.from(original)) || original.includes("\0"))) throw new Error(`Expected UTF-8: ${path}`);
    const newline = original.includes("\r\n") ? "\r\n" : "\n";
    const block = rules.replaceAll("\n", newline);
    const start = original.indexOf(begin);
    const stop = original.indexOf(end);
    if (start === -1 && stop === -1) {
      const gap = original && !original.endsWith("\n") ? newline : "";
      return { name, original, content: original + gap + block + newline };
    }
    if (start < 0 || stop < start || original.lastIndexOf(begin) !== start || original.lastIndexOf(end) !== stop) {
      throw new Error(`Repair the c-cpp-setup markers in ${path} first.`);
    }
    return { name, original, content: original.slice(0, start) + block + original.slice(stop + end.length) };
  });
}

function snapshot(root) {
  const target = join(root, ".agents/skills/c-cpp-project");
  for (const path of [join(root, ".agents"), join(root, ".agents/skills"), target]) {
    if (stat(path)) requirePlain(path);
  }
  const previous = read(join(target, manifest));
  const meta = previous && JSON.parse(previous.toString());
  const entry = read(join(target, "SKILL.md"))?.toString();
  if (meta && ["Desktop", "Arduino", "Both"].includes(meta.profile) && meta.files && typeof meta.version === "string") {
    return { target, meta, profile: meta.profile, action: `Update or repair ${meta.version} → ${version}` };
  }
  if (stat(target)) {
    if (previous || !entry?.match(/^name: c-cpp-project\r?$/m)) throw new Error(`Unknown snapshot: ${target}`);
    let profile = "Desktop";
    if (entry.includes("## Arduino")) profile = entry.includes("## Desktop") ? "Both" : "Arduino";
    return { target, profile, action: `Activate existing preset (keep untracked files) → ${version}` };
  }
  return { target, fresh: true, profile: detect(root), action: `Install ${version}` };
}

// Only package paths from the new stage are eligible for updates. A manifest
// cannot supply a destination. Keep local edits and all unknown files in place.
function publish(stage, { target, profile, meta, fresh = false }) {
  if (fresh && stat(target)) throw new Error(`Destination changed: ${target}`);
  if (!fresh) requirePlain(target);
  const files = {};
  const changes = [];
  const kept = [];
  for (const relative of readdirSync(stage, { recursive: true })) {
    const key = relative.replaceAll("\\", "/");
    const from = join(stage, key);
    const to = join(target, key);
    if (stat(from).isDirectory()) continue;
    files[key] = hash(readFileSync(from));
    if (fresh) continue;
    let dir = target;
    for (const name of key.split("/").slice(0, -1)) {
      dir = join(dir, name);
      if (!stat(dir)) mkdirSync(dir);
      requirePlain(dir);
    }
    const current = read(to);
    const digest = current && hash(current);
    if (digest === files[key]) continue;
    const previous = (meta?.files ?? legacy)[key];
    const unchanged = Array.isArray(previous) ? previous.includes(digest) : previous === digest;
    if (current && !unchanged) kept.push(key);
    else changes.push({ from, to });
  }
  const info = `${JSON.stringify({ version, profile, files }, null, 2)}\n`;
  writeFileSync(join(stage, manifest), info, { flag: "wx" });
  if (fresh) renameSync(stage, target);
  else {
    for (const { from, to } of changes) renameSync(from, to);
    const path = join(target, manifest);
    if (read(path)?.toString() !== info) renameSync(join(stage, manifest), path);
  }
  return kept;
}

function writeRules(root, { name, original, content }) {
  if (content === original) return;
  const path = join(root, name);
  const current = read(path);
  if ((current?.toString() ?? "") !== original) throw new Error(`${name} changed. Run setup again.`);
  if (!current) {
    writeFileSync(path, content, { flag: "wx" });
    return;
  }
  // A failed write must not truncate the user's instructions.
  const dir = mkdtempSync(join(root, ".c-cpp-rules-"));
  const temp = join(dir, name);
  try {
    writeFileSync(temp, content, { flag: "wx", mode: stat(path).mode & 0o777 });
    renameSync(temp, path);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

export async function setup(cwd, confirm) {
  const root = realpathSync(cwd);
  requireProject(root);
  const plan = snapshot(root);
  const docs = instructions(root);
  const { target, profile, action } = plan;
  const preview = [target, "Include verifier source (no build). Keep existing analyzer settings.",
    `Manage project rules: ${docs.map(doc => doc.name).join(", ")}`, "Skip dependencies and generated code."].join("\n");
  if (await confirm(`${action}: ${profile}?`, preview) !== true) return;
  requirePlain(root);
  if (JSON.stringify([plan, docs]) !== JSON.stringify([snapshot(root), instructions(root)])) {
    throw new Error("Project changed during confirmation. Run setup again.");
  }
  const policy = profile === "Arduino" ? "clang-tidy-arduino.yaml" : "clang-tidy.yaml";
  const config = readFileSync(new URL(`../skills/c-cpp/${policy}`, import.meta.url));
  let kept;
  install(root, target, profile, config, true, stage => { kept = publish(stage, plan); });
  for (const doc of docs) writeRules(root, doc);
  const note = kept.length ? ` Review local changes before building: ${kept.slice(0, 5).join(", ")} (${kept.length} kept).` : "";
  return `${profile} rules installed. Use /reload. Build the bundled verifier before use.${note}`;
}
