import { execSync } from "child_process";
import { existsSync, readdirSync } from "fs";
import path from "path";

const root = "/vercel/share/v0-project";

console.log("Installing dependencies...");
execSync("npm install", { cwd: root, stdio: "inherit" });

console.log("\nRunning build...");
execSync("npm run build", { cwd: root, stdio: "inherit" });

const distDir = path.join(root, "dist");
if (existsSync(distDir)) {
  console.log("\nBuild output (dist/):");
  readdirSync(distDir).forEach(f => console.log(" ", f));
} else {
  console.log("\nNo dist/ folder found — build may have failed.");
}
