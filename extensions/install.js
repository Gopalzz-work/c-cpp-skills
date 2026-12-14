import { askToInstall } from "../lib/project.js";
import { setup } from "../lib/setup.js";

export default function register(pi) {
  pi.registerCommand("c-cpp-setup", {
    description: "Detect, activate or update project C/C++ rules (interactive only)",
    async handler(args, ctx) {
      if (ctx.mode !== "tui" || !ctx.hasUI) return;
      if (args.trim()) return ctx.ui.notify("Use /c-cpp-setup without arguments.", "warning");
      try {
        const result = await setup(ctx.cwd, (title, summary) => ctx.ui.confirm(title, summary));
        if (result) ctx.ui.notify(result, "info");
      } catch (error) {
        ctx.ui.notify(`Cannot set up C/C++: ${error}`, "error");
      }
    },
  });
  pi.registerCommand("c-cpp-install", {
    description: "Install an offline C/C++ preset in this project (interactive only)",
    async handler(args, ctx) {
      if (ctx.mode !== "tui" || !ctx.hasUI) return;
      if (args.trim()) return ctx.ui.notify("Use /c-cpp-install without arguments.", "warning");
      try {
        const path = await askToInstall({
          cwd: ctx.cwd,
          select: (title, choices) => ctx.ui.select(title, choices),
          confirm: (profile, summary) => ctx.ui.confirm("Install " + profile + "?", "Create an offline skill in:\n" + summary),
        });
        if (path) ctx.ui.notify("Installed in " + path + ". Use /reload.", "info");
      } catch (error) {
        ctx.ui.notify("Cannot install C/C++ preset: " + String(error), "error");
      }
    },
  });
}
