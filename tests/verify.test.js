import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
