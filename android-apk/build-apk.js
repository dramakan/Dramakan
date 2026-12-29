const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const rootDir = __dirname;
const androidDir = path.join(rootDir, "android");
const distDir = path.join(rootDir, "dist");
const isWin = process.platform === "win32";

const gradlew = path.join(androidDir, isWin ? "gradlew.bat" : "gradlew");
if (!isWin) fs.chmodSync(gradlew, 0o755);

console.log("[vybe-android] Building APK via Gradle...");
execSync(isWin ? "gradlew.bat assembleDebug" : "./gradlew assembleDebug", {
  cwd: androidDir,
  stdio: "inherit",
  env: process.env
});

const builtApk = path.join(androidDir, "app", "build", "outputs", "apk", "debug", "app-debug.apk");
if (!fs.existsSync(builtApk)) throw new Error("APK not found at " + builtApk);

fs.mkdirSync(distDir, { recursive: true });
const outApk = path.join(distDir, "VYBE-Android-1.0.0.apk");
fs.copyFileSync(builtApk, outApk);
console.log(`[vybe-android] SUCCESS! APK saved to: ${outApk}`);
