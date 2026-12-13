import { askToInstall } from "../lib/project.js";

export default function register(pi) {
  pi.registerCommand("c-cpp-install", {
    description: "Install an offline C/C++ preset in this project (interactive only)",
    async handler(args, ctx) {
      if (ctx.mode !== "tui" || !ctx.hasUI) return;
      if (args.trim()) return ctx.ui.notify("Use /c-cpp-install without arguments.", "warning");
      try {
        const path = await askToInstall({
          cwd: ctx.cwd,
          select: choices => ctx.ui.select("C/C++ project preset", choices),
          confirm: (profile, target) => ctx.ui.confirm("Install " + profile + "?", "Create an offline skill in:\n" + target),
        });
        if (path) ctx.ui.notify("Installed in " + path + ". Use /reload.", "info");
      } catch (error) {
        ctx.ui.notify("Cannot install C/C++ preset: " + String(error), "error");
      }
    },
  });
}
