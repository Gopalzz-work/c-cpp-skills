#!/usr/bin/env node
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { askToInstall } from "./lib/project.js";

async function main() {
  if (!stdin.isTTY || !stdout.isTTY || process.argv.length !== 2) {
    throw new Error("Use an interactive terminal without arguments. No unattended installation.");
  }
  const ui = createInterface({ input: stdin, output: stdout });
  try {
    const path = await askToInstall({
      cwd: process.cwd(),
      async select(title, choices) {
        const menu = choices.map((choice, i) => (i + 1) + ". " + choice).join("\n");
        const answer = await ui.question(title + "\n" + menu + "\nSelect a number or press Enter to cancel: ");
        return choices[Number(answer) - 1];
      },
      async confirm(profile, summary) {
        const answer = await ui.question("Install " + profile + " in " + summary + "\nType INSTALL to confirm: ");
        return answer === "INSTALL";
      },
    });
    stdout.write(path ? "Installed: " + path + "\n" : "Cancelled.\n");
  } finally {
    ui.close();
  }
}

main().catch(error => {
  process.stderr.write(String(error) + "\n");
  process.exitCode = 1;
});
