import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../cli", import.meta.url));
const build = mkdtempSync(join(tmpdir(), "native cli "));
const suffix = process.platform === "win32" ? ".exe" : "";
const cli = join(build, "c-cpp" + suffix);
const fake = join(build, "board-stub" + suffix);

function must(tool, args) {
  const result = spawnSync(tool, args, { encoding: "utf8", timeout: 60000 });
  if (result.status !== 0) throw Error(result.stdout + result.stderr);
}
beforeAll(() => {
  must("cmake", ["-S", source, "-B", build, "-G", "Ninja"]);
  must("cmake", ["--build", build]);
  must("ctest", ["--test-dir", build, "--output-on-failure"]);
}, 120000);
afterAll(() => rmSync(build, { recursive: true, force: true }));

const scratch = [];
afterEach(() => {
  for (const dir of scratch.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function run(command, config, extra = {}) {
  const cwd = mkdtempSync(join(tmpdir(), "verify project "));
  scratch.push(cwd);
  const file = command === "compare" ? ".c-cpp-bench.json" : ".c-cpp.json";
  if (config) writeFileSync(join(cwd, file), typeof config === "string" ? config : JSON.stringify(config));
  const result = spawnSync(cli, [command, "--project", cwd, "--json"], { env: { ...process.env, ...extra }, encoding: "utf8", timeout: 20000 });
  expect(readdirSync(cwd)).toEqual(config ? [file] : []);
  const report = JSON.parse(result.stdout);
  if (report.directory) {
    expect(JSON.parse(readFileSync(join(report.directory, "report.json"), "utf8"))).toEqual(report);
    expect(report.directory.replaceAll("\\", "/")).toMatch(/\/c-cpp-[a-zA-Z0-9-]+$/);
    scratch.push(report.directory);
  }
  return { status: result.status, report };
}

test("local selects functional tests only by explicit opt-in, never weakens verify", () => {
  const cwd = mkdtempSync(join(tmpdir(), "hosted policy "));
  scratch.push(cwd);
  const config = join(cwd, ".c-cpp.json");
  const host = join(cwd, "demo");
  mkdirSync(host);
  writeFileSync(join(host, "main.c"), "int main(void) { return 0; }\n");
  const cmake = ["cmake_minimum_required(VERSION 3.22)", "project(sample C)",
    "add_executable(sample main.c)", "enable_testing()"].join("\n");
  const project = join(host, "CMakeLists.txt");
  writeFileSync(project, `${cmake}\nadd_test(NAME functional COMMAND sample)\n`);
  function check(command, expected) {
    const child = spawnSync(cli, [command, "--project", cwd, "--json"], { encoding: "utf8", timeout: 90000 });
    if (child.error) throw child.error;
    const report = JSON.parse(child.stdout);
    if (report.directory) scratch.push(report.directory);
    if (expected !== null) expect(child.status).toBe(expected);
    expect(report.ok).toBe(child.status === 0);
    expect(report.command).toBe(command);
    expect(JSON.parse(readFileSync(join(report.directory, "report.json"), "utf8"))).toEqual(report);
    return report;
  }
  writeFileSync(config, JSON.stringify({ host: "demo", verification: "github-hosted", threaded: true }));
  const local = check("local", 0);
  expect(local.pipeline).toBe("test");
  expect(local.results.map(s => s.name)).toEqual(["normal", "TEST", "GITHUB-HOSTED"]);
  expect(local.results[2]).toMatchObject({ status: "SKIPPED", required: false });
  const full = check("verify", null);
  expect(full.results.some(s => s.name === "CLANG-TIDY")).toBe(true);
  expect(full.results.some(s => s.name === "asan")).toBe(true);
  expect(full.results.some(s => s.name === "GITHUB-HOSTED")).toBe(false);
  writeFileSync(project, `${cmake}\n`);
  expect(check("local", 1).results[1].status).toBe("FAIL");
  writeFileSync(project, `${cmake}\nadd_test(NAME broken COMMAND \${CMAKE_COMMAND} -E false)\n`);
  expect(check("local", 1).results[1].status).toBe("FAIL");
}, 180000);

test("local defaults to verify and rejects ambiguous profiles", () => {
  for (const config of [undefined, { verification: "local" }]) {
    const { status, report } = run("local", config);
    expect(status).toBe(1);
    expect(report.pipeline).toBe("verify");
    expect(report.results.some(s => s.name === "POWER OF TEN")).toBe(true);
  }
  for (const verification of ["", "github", true, 1, null, {}]) {
    expect(run("local", { verification }).status).toBe(2);
  }
  expect(run("local", { host: false, verification: "github-hosted" }).status).toBe(2);
  expect(run("local", { host: "missing", verification: "github-hosted" }).status).toBe(1);
  expect(run("local", { host: ".", verification: "github-hosted",
    boards: [{ fqbn: "arduino:avr:uno", sketch: "blink" }] }).status).toBe(2);
}, 30000);

test("performance requires matching work, median, p95 and peak memory", () => {
  const sample = (us, kib) => ({ us, kib, digest: "1".repeat(64) });
  const pairs = Array.from({ length: 31 }, () => ({
    baseline: sample(100000, 2048), candidate: sample(1000, 1024),
  }));
  const measure = () => run("compare", { minSpeedup: 100, maxKiB: 1024, pairs });
  expect(measure().status).toBe(0);
  pairs[0].candidate.digest = "0".repeat(64);
  expect(measure().status).toBe(1);
  pairs[0].candidate = sample(1000, 1025);
  expect(measure().status).toBe(1);
  pairs[0].candidate = sample(1001, 1024);
  pairs[1].candidate = sample(1001, 1024);
  expect(measure().status).toBe(1);
  pairs.pop();
  expect(measure().status).toBe(1);
}, 30000);

test("unconfigured specialist checks cannot pass", () => {
  for (const command of ["memory", "profile", "prove", "simulate", "mutate"]) {
    expect(run(command).status).toBe(1);
  }
  for (const config of [
    { host: ".", memory: "../bad" }, { proof: { source: "x.c", engine: "anything" } },
    { host: ".", profile: { binary: "x", expect: "1", maxMs: 0 } },
    { host: ".", simulate: { binary: "x", maxFrame: 0, expect: "x", maxMs: 10 } },
    { host: ".", mutation: { baseline: "a", mutant: "../a" } },
    { host: ".", fuzz: { target: "x", binary: "x", corpus: "../seeds" } },
  ]) expect(run("verify", config).status).toBe(2);
}, 30000);

test("exclude accepts only bounded project-relative paths", () => {
  expect(run("verify", { exclude: ["libs/sdk", "legacy/file.c"] }).status).toBe(1);
  for (const exclude of ["vendor", [1], [""], ["."], ["../x"], ["./x"], ["/x"], ["a//b"],
    ["C:/x"], ["src/."], ["src/**"], Array(33).fill("x")]) {
    expect(run("verify", { exclude }).status).toBe(2);
  }
}, 30000);

test("host builds dependencies but only checks owned files", () => {
  const cwd = mkdtempSync(join(tmpdir(), "owned sources "));
  scratch.push(cwd);
  const sources = ["vendor", "nested/third_party", "third-party", "external", "sdk/old", "build",
    "generated", "_deps", "modules/sample", "libs/unusual", "vendor_api", "sdk/older"];
  writeFileSync(join(cwd, ".c-cpp.json"), JSON.stringify({ exclude: ["sdk/old"] }));
  writeFileSync(join(cwd, ".gitmodules"), '[submodule "sdk"]\n path = modules/sample\n');
  for (const [i, dir] of sources.entries()) {
    mkdirSync(join(cwd, dir), { recursive: true });
    writeFileSync(join(cwd, dir, "unit.c"), `int unit${i}(void) { return ${i}; }\n`);
  }
  writeFileSync(join(cwd, "vendor/issue.h"), "static int vendor_issue(void) { int a[2] = {0}; return a[3]; }\n");
  writeFileSync(join(cwd, "libs/unusual/issue.h"), "static int sub_issue(void) { int a[2] = {0}; return a[4]; }\n");
  writeFileSync(join(cwd, "vendor_api/unit.c"), [
    '#include "../vendor/issue.h"', '#include "../libs/unusual/issue.h"', "int wrapper(void) { return 0; }",
  ].join("\n"));
  writeFileSync(join(cwd, "libs/unusual/.git"), "gitdir: ../somewhere");
  writeFileSync(join(cwd, "CMakeLists.txt"), [
    "cmake_minimum_required(VERSION 3.22)", "project(scope C)",
    `add_library(sample STATIC ${sources.map(dir => `${dir}/unit.c`).join(" ")})`,
  ].join("\n"));
  function lint() {
    const result = spawnSync(cli, ["lint", "--project", cwd, "--json"], { encoding: "utf8", timeout: 90000 });
    if (result.error) throw result.error;
    const report = JSON.parse(result.stdout);
    if (report.directory) scratch.push(report.directory);
    return report;
  }
  const report = lint();
  expect(report.results[0].detail).toBe("2 source entries");
  const filtered = JSON.parse(readFileSync(join(report.directory, "owned/compile_commands.json"), "utf8"));
  expect(filtered.map(item => item.file.split("/").slice(-2).join("/")).sort()).toEqual(["older/unit.c", "vendor_api/unit.c"]);
  const full = JSON.parse(readFileSync(join(report.directory, "normal/compile_commands.json"), "utf8"));
  expect(full.length).toBe(sources.length);
  if (spawnSync("cppcheck", ["--version"]).status === 0) {
    const step = report.results.find(item => item.name === "CPPCHECK");
    if (step.status !== "PASS") throw new Error(readFileSync(step.log, "utf8"));
    expect(readFileSync(step.log, "utf8")).toContain("issue.h");
    writeFileSync(join(cwd, "sdk/older/unit.c"), "int owned(void) { int a[2] = {0}; return a[4]; }\n");
    writeFileSync(join(cwd, "CMakeLists.txt"), [
      "cmake_minimum_required(VERSION 3.22)", "project(scope C)", "add_library(sample STATIC sdk/older/unit.c)",
    ].join("\n"));
    const failed = lint();
    expect(failed.results.find(item => item.name === "CPPCHECK").status).toBe("FAIL");
  }
}, 190000);

test("excluded-only projects can build and run CTest but cannot prove an excluded file", () => {
  const cwd = mkdtempSync(join(tmpdir(), "excluded project "));
  scratch.push(cwd);
  writeFileSync(join(cwd, ".c-cpp.json"), JSON.stringify({
    exclude: ["lib.c"], proof: { engine: "eva", source: "lib.c" },
  }));
  writeFileSync(join(cwd, "lib.c"), "int main(void) { return 0; }\n");
  writeFileSync(join(cwd, "CMakeLists.txt"), [
    "cmake_minimum_required(VERSION 3.22)", "project(dependency C)", "enable_testing()",
    "add_executable(dependency lib.c)", "add_test(NAME smoke COMMAND dependency)",
  ].join("\n"));
  for (const command of ["test", "prove"]) {
    const result = spawnSync(cli, [command, "--project", cwd, "--json"], { encoding: "utf8", timeout: 60000 });
    const report = JSON.parse(result.stdout);
    scratch.push(report.directory);
    if (command === "test") {
      expect(result.status).toBe(0);
      expect(report.results[0].detail).toBe("0 source entries");
      expect(report.results[1].status).toBe("PASS");
    } else {
      expect(result.status).toBe(1);
      expect(report.results[0].detail).toContain("excluded");
    }
  }
}, 90000);

test("a single-file check requires an explicit source", () => {
  expect(run("focus").status).toBe(2);
});

test("doctor reports optional tools without requiring a project", () => {
  const { status, report } = run("doctor");
  expect(status).toBe(0);
  expect(report.results.some(r => r.name === "clang-tidy")).toBe(true);
  expect(report.results.some(r => r.name === "arduino-cli")).toBe(true);
}, 30000);

test("unknown flags, unsafe paths and invalid budgets stop before builds", () => {
  expect(run("upload").status).toBe(2);
  for (const config of [{ host: "../external" }, { threaded: "yes" }, { command: "anything" },
    { boards: [{ sketch: ".", fqbn: "--upload", ram: 0 }] },
    { coverage: { binaries: ["../bad"] } }, { fuzz: { target: "f", binary: "/bad" } }]) {
    expect(run("verify", config).status).toBe(2);
  }
}, 20000);

test("no target or unconfigured check cannot pass", () => {
  for (const command of ["verify", "firmware", "test", "coverage", "fuzz"]) {
    expect(run(command).status).toBe(1);
  }
}, 15000);

test("reject duplicate keys, invalid JSON, oversized limits and deep nesting", () => {
  for (const raw of ['{"host":false,"host":"."}', '{"host":false,}', '{"host":"a\\u0000"}',
    '{"complexity":4294967297}', '{"host":"."}\0', "[".repeat(33) + "]".repeat(33),
    {host: ".", fuzz: {target: "x", binary: "x", runs: 1000001}},
    {host: ".", coverage: {binaries: Array(9).fill("file")}}]) {
    expect(run("verify", raw).status).toBe(2);
  }
}, 30000);

test("missing local indexes stop compilation; compile only and enforce budgets", () => {
  const data = mkdtempSync(join(tmpdir(), "index "));
  scratch.push(data);
  const env = { ARDUINO_CLI: fake, FAKE_DATA: data };
  const board = { sketch: ".", fqbn: "arduino:avr:uno", flash: 444, ram: 9 };
  const check = () => run("firmware", { boards: [board] }, env);
  expect(check().status).toBe(1);
  expect(readdirSync(data)).toEqual([]);
  for (const file of ["package_index.json", "library_index.json"]) writeFileSync(join(data, file), "{}");
  expect(check().status).toBe(0);
  expect(readdirSync(data)).toContain("compiled");
  board.ram = 8;
  expect(check().status).toBe(1);
}, 30000);
