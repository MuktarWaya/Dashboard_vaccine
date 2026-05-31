import { createRequire } from "node:module";
import { copyFile, mkdir } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { build } = require("esbuild");
const staffMode = process.argv.includes("--staff");

await mkdir("dist", { recursive: true });

await build({
  entryPoints: ["src/main.ts"],
  outfile: "dist/Code.js",
  bundle: true,
  format: "iife",
  target: "es2020",
  define: {
    __DASHBOARD_DEPLOYMENT_MODE__: JSON.stringify(staffMode ? "STAFF" : "PUBLIC"),
  },
  banner: {
    js: "// Dashboard Vaccine Apps Script bundle",
  },
});

await copyFile(staffMode ? "appsscript.staff.json" : "appsscript.json", "dist/appsscript.json");
await copyFile("src/ui/adminBaseline.html", "dist/adminBaseline.html");
await copyFile("src/ui/publicDashboard.html", "dist/publicDashboard.html");
await copyFile("src/ui/staffAccess.html", "dist/staffAccess.html");
