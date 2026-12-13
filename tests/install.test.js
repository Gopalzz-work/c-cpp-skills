import { afterEach, expect, test } from "bun:test";
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { dirname, join, parse, resolve } from "node:path";
import register from "../extensions/install.js";

const roots = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function project() {
  const cwd = mkdtempSync(join(tmpdir(), "c cpp project "));
  roots.push(cwd);
  const target = join(cwd, ".agents", "skills", "c-cpp-project");
  let run;
  register({
    registerCommand(name, { handler }) {
      expect(name).toBe("c-cpp-install");
      run = handler;
    },
  });
  const messages = [];
  const invoke = (options = {}) => run(options.args ?? "", {
    cwd: options.cwd ?? cwd, mode: options.mode ?? "tui", hasUI: options.hasUI ?? true,
    ui: {
      select: async (title, choices) => {
        if (title === "Optional project files") return "extras" in options ? options.extras : "Skip";
        if (!title.includes("clang-tidy")) return options.profile;
        return "policy" in options ? options.policy : choices[0];
      },
      confirm: options.onConfirm ?? (async () => options.confirm),
      notify: (message) => messages.push(message),
    },
  });
  return { cwd, target, invoke, messages };
}

test("the standalone command refuses piped answers and non-interactive flags", () => {
  const { cwd } = project();
  const cli = fileURLToPath(new URL("../install.js", import.meta.url));
  for (const args of [[], ["--yes"]]) {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd, input: "1\nINSTALL\n", encoding: "utf8", timeout: 5000,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("interactive terminal");
    expect(readdirSync(cwd)).toEqual([]);
  }
});

test("registration, automation, cancellation and arguments never install", async () => {
  const { cwd, invoke } = project();
  const yes = { profile: "Both", confirm: true };
  for (const mode of ["rpc", "json", "print", "unknown"]) await invoke({ ...yes, mode });
  await invoke({ ...yes, hasUI: false });
  await invoke({ ...yes, args: "--yes" });
  await invoke({ ...yes, profile: undefined });
  await invoke({ ...yes, profile: "../escape" });
  await invoke({ ...yes, policy: undefined });
  await invoke({ ...yes, policy: "../escape" });
  await invoke({ ...yes, extras: undefined });
  await invoke({ ...yes, confirm: false });
  await invoke({ ...yes, confirm: undefined });
  expect(readdirSync(cwd)).toEqual([]);
});

for (const profile of ["Desktop", "Arduino", "Both"]) {
  test(profile + ": portable, small, complete snapshot without nested skill commands", async () => {
    const { cwd, target, invoke } = project();
    await invoke({ profile, confirm: true });
    const skill = readFileSync(join(target, "SKILL.md"), "utf8");
    expect(skill.length < 1300).toBe(true);
    expect(existsSync(join(target, "LICENSE"))).toBe(true);
    expect(existsSync(join(target, "COPYING"))).toBe(true);
    expect(existsSync(join(target, "Linux-syscall-note"))).toBe(true);
    expect(existsSync(join(target, "tools"))).toBe(false);
    expect(skill.includes("## Desktop")).toBe(profile !== "Arduino");
    expect(skill.includes("## Arduino")).toBe(profile !== "Desktop");
    expect(skill.includes(cwd)).toBe(false);
    expect(readdirSync(cwd).sort()).toEqual([".agents", ".clang-tidy"]);
    const config = readFileSync(join(cwd, ".clang-tidy"), "utf8");
    expect(config.startsWith(profile === "Arduino" ? "# Arduino" : "# Desktop")).toBe(true);
    expect(config).toBe(readFileSync(join(target, "references/c-cpp/clang-tidy.yaml"), "utf8"));
    const files = readdirSync(target, { recursive: true }).map(f => f.replaceAll("\\", "/"));
    expect(files.filter(f => f.endsWith("SKILL.md"))).toEqual(["SKILL.md"]);
    expect(files.filter(f => f.includes("/cert/")).length).toBe(181);
    expect(files.includes("references/secure-c/NOTICE.md")).toBe(true);
    expect(files.includes("references/c-cpp/clang-tidy.yaml")).toBe(true);
    for (const f of files.filter(f => f.endsWith(".md"))) {
      const doc = join(target, f);
      for (const [, link] of readFileSync(doc, "utf8").matchAll(/\]\(([^)]+)\)/g)) {
        if (!link.startsWith("https:")) expect(existsSync(resolve(dirname(doc), link))).toBe(true);
      }
    }
  });
}

test("Safety-critical can apply to either target and appears in the confirmation", async () => {
  const { cwd, invoke } = project();
  let preview;
  await invoke({ profile: "Arduino", policy: "Safety-critical", onConfirm: async (_, message) => {
    preview = message;
    return true;
  } });
  expect(preview).toContain("Safety-critical");
  expect(preview).toContain(".clang-tidy");
  expect(readFileSync(join(cwd, ".clang-tidy"), "utf8")).toContain("# Safety-critical");
});

test("preserve .clang-tidy before or during installation", async () => {
  for (const existing of [true, false]) {
    const { cwd, target, invoke } = project();
    const file = join(cwd, ".clang-tidy");
    if (existing) writeFileSync(file, "original");
    await invoke({ profile: "Both", onConfirm: async () => {
      if (!existing) writeFileSync(file, "original");
      return true;
    } });
    expect(readFileSync(file, "utf8")).toBe("original");
    expect(existsSync(join(target, "SKILL.md"))).toBe(true);
  }
});

test("skip preserves inherited policies without creating a root file", async () => {
  const { cwd, target, invoke } = project();
  await invoke({ profile: "Desktop", policy: "Skip", confirm: true });
  expect(existsSync(join(cwd, ".clang-tidy"))).toBe(false);
  expect(existsSync(join(target, "SKILL.md"))).toBe(true);
});

test("the demo refuses a cache path that CMake would split", () => {
  const { cwd } = project();
  const variable = process.platform === "win32" ? "LOCALAPPDATA" : "HOME";
  const script = fileURLToPath(new URL("../start.cmake", import.meta.url));
  const result = spawnSync("cmake", ["-P", script], {
    cwd, encoding: "utf8", timeout: 10000,
    env: { ...process.env, [variable]: join(cwd, "prefix;other") },
  });
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("semicolon");
  expect(existsSync(join(cwd, "prefix"))).toBe(false);
}, 15000);

test("optional CLI is portable and templates preserve existing project settings", async () => {
  const { cwd, target, invoke } = project();
  writeFileSync(join(cwd, ".clang-format"), "BasedOnStyle: LLVM");
  writeFileSync(join(cwd, "CMakeLists.txt"), "# fixture");
  let preview;
  await invoke({ profile: "Desktop", extras: "CLI and templates", onConfirm: async (_, text) => {
    preview = text;
    return true;
  } });
  expect(preview).toContain("tools/CMakeLists.txt");
  expect(preview).toContain(".editorconfig");
  expect(readFileSync(join(cwd, ".clang-format"), "utf8")).toBe("BasedOnStyle: LLVM");
  expect(existsSync(join(cwd, "CMakePresets.json"))).toBe(true);
  expect(existsSync(join(cwd, ".clangd"))).toBe(true);
  const original = fileURLToPath(new URL("../cli/", import.meta.url));
  for (const file of readdirSync(original, { recursive: true })) {
    const path = join(original, file);
    if (lstatSync(path).isFile()) {
      expect(readFileSync(join(target, "tools", file))).toEqual(readFileSync(path));
    }
  }
  const build = join(cwd, "native build");
  for (const args of [["-S", join(target, "tools"), "-B", build, "-G", "Ninja"], ["--build", build]]) {
    const result = spawnSync("cmake", args, { encoding: "utf8", timeout: 60000 });
    if (result.status !== 0) throw Error(result.stdout + result.stderr);
  }
  const exe = join(build, process.platform === "win32" ? "c-cpp.exe" : "c-cpp");
  const cmd = spawnSync(exe, ["--help"], { cwd, encoding: "utf8" });
  expect(cmd.status).toBe(0);
  expect(cmd.stdout).toContain("verify");
  expect(cmd.stdout).toContain("references/c-cpp/verification.md");
  expect(cmd.stdout).toContain("focus");
  expect(cmd.stdout).toContain("doctor");
  const version = spawnSync(exe, ["--version"], { cwd, encoding: "utf8" });
  const metadata = JSON.parse(readFileSync(fileURLToPath(new URL("../package.json", import.meta.url)), "utf8"));
  expect(version.status).toBe(0);
  expect(version.stdout.startsWith("c-cpp " + metadata.version + " ")).toBe(true);
}, 120000);

test("reject the drive root and an alternate HOME before prompting", async () => {
  const { cwd, invoke, messages } = project();
  const home = process.env.HOME;
  try {
    process.env.HOME = cwd;
    for (const path of [cwd, parse(cwd).root]) {
      await invoke({ cwd: path });
      expect(messages.at(-1)).toContain("home or drive root");
    }
    expect(readdirSync(cwd)).toEqual([]);
  } finally {
    if (home === undefined) delete process.env.HOME;
    else process.env.HOME = home;
  }
});

test("a destination created during confirmation stays untouched", async () => {
  const { cwd, target, invoke } = project();
  await invoke({ profile: "Both", onConfirm: async () => {
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, "keep"), "mine");
    return true;
  } });
  expect(readdirSync(target)).toEqual(["keep"]);
  expect(readdirSync(cwd)).toEqual([".agents"]);
});

test("preserve existing files and refuse redirecting directories", async () => {
  const { cwd, target, invoke } = project();
  const yes = { profile: "Desktop", confirm: true };
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, "SKILL.md"), "keep me");
  await invoke(yes);
  expect(readFileSync(join(target, "SKILL.md"), "utf8")).toBe("keep me");
  expect(readdirSync(target)).toEqual(["SKILL.md"]);
  const other = project();
  symlinkSync(cwd, join(other.cwd, ".agents"), process.platform === "win32" ? "junction" : "dir");
  await other.invoke(yes);
  expect(existsSync(join(cwd, "skills"))).toBe(false);
  expect(existsSync(join(other.cwd, ".clang-tidy"))).toBe(false);
});
