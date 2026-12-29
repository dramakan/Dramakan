const fs = require("fs");
const path = require("path");

const repoRoot = path.resolve(__dirname, "..");
const targetDir = path.join(__dirname, "site");
const legacyWwwDir = path.join(__dirname, "www");

const EXCLUDED_NAMES = new Set([
  ".git", ".github", ".vscode", ".idea", ".jdk",
  "desktop-win", "android-apk", "node_modules", "dist",
  "package.json", "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
  "BUILD_WINDOWS_EXE.bat", "BUILD_VYBE_WINDOWS.bat", "BUILD_VYBE_ANDROID_APK.bat",
  "README_WINDOWS_EXE.txt", "README_VYBE_BUILD.txt"
]);

const EXCLUDED_EXTENSIONS = new Set([
  ".exe", ".msi", ".apk", ".aab", ".zip", ".rar", ".7z", ".bat", ".cmd"
]);

function copyRecursive(src, dest, isRoot = false) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (isRoot && EXCLUDED_NAMES.has(entry.name)) continue;
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "package.json" || entry.name === "package-lock.json") continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (entry.isFile() && EXCLUDED_EXTENSIONS.has(ext)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) copyRecursive(srcPath, destPath, false);
    else if (entry.isFile()) fs.copyFileSync(srcPath, destPath);
  }
}

if (fs.existsSync(legacyWwwDir)) fs.rmSync(legacyWwwDir, { recursive: true, force: true });
if (fs.existsSync(targetDir)) fs.rmSync(targetDir, { recursive: true, force: true });
fs.mkdirSync(targetDir, { recursive: true });
copyRecursive(repoRoot, targetDir, true);
console.log("[sync-web] Done.");
