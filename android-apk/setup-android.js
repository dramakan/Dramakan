const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const rootDir = __dirname;
const repoRoot = path.resolve(rootDir, "..");
const androidDir = path.join(rootDir, "android");
const resDir = path.join(androidDir, "app", "src", "main", "res");
const iconsSrcDir = path.join(rootDir, "icons");
const splashSrc = path.join(rootDir, "splash.png");

function run(cmd) {
  console.log(`[vybe-android] > ${cmd}`);
  execSync(cmd, { cwd: rootDir, stdio: "inherit" });
}

if (!fs.existsSync(androidDir)) {
  run("npx cap add android");
} else {
  run("npx cap sync android");
}

// 1. Copy original-logo launcher icons into every mipmap folder
const densities = ["mipmap-mdpi", "mipmap-hdpi", "mipmap-xhdpi", "mipmap-xxhdpi", "mipmap-xxxhdpi"];
for (const density of densities) {
  const srcFolder = path.join(iconsSrcDir, density);
  const dstFolder = path.join(resDir, density);
  if (!fs.existsSync(srcFolder)) continue;
  fs.mkdirSync(dstFolder, { recursive: true });
  for (const existing of fs.readdirSync(dstFolder)) {
    if (existing.startsWith("ic_launcher") && existing.endsWith(".webp")) {
      fs.unlinkSync(path.join(dstFolder, existing));
    }
  }
  for (const file of fs.readdirSync(srcFolder)) {
    fs.copyFileSync(path.join(srcFolder, file), path.join(dstFolder, file));
  }
}

// 2. Replace default Capacitor splash screens with dark VYBE splash
if (fs.existsSync(splashSrc) && fs.existsSync(resDir)) {
  for (const entry of fs.readdirSync(resDir, { withFileTypes: true })) {
    if (entry.isDirectory() && entry.name.startsWith("drawable")) {
      const targetSplash = path.join(resDir, entry.name, "splash.png");
      if (fs.existsSync(targetSplash)) fs.copyFileSync(splashSrc, targetSplash);
    }
  }
}

// 3. Dark adaptive icon background + status/nav bar
const valuesDir = path.join(resDir, "values");
fs.mkdirSync(valuesDir, { recursive: true });
fs.writeFileSync(
  path.join(valuesDir, "ic_launcher_background.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#09090C</color>\n</resources>\n`,
  "utf-8"
);

const stylesPath = path.join(valuesDir, "styles.xml");
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, "utf-8");
  if (!styles.includes("android:statusBarColor")) {
    styles = styles.replace(
      /<style name="AppTheme\.NoActionBar"[^>]*>/,
      `$&\n        <item name="android:statusBarColor">#09090C</item>\n        <item name="android:navigationBarColor">#09090C</item>\n        <item name="android:windowBackground">#09090C</item>`
    );
    fs.writeFileSync(stylesPath, styles, "utf-8");
  }
}

// 4. Patch AndroidManifest.xml with POST_NOTIFICATIONS + REQUEST_INSTALL_PACKAGES + cleartext
const manifestPath = path.join(androidDir, "app", "src", "main", "AndroidManifest.xml");
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, "utf-8");
  if (!manifest.includes("android.permission.POST_NOTIFICATIONS")) {
    manifest = manifest.replace(
      "<application",
      '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n\n    <application'
    );
  }
  if (!manifest.includes("android:usesCleartextTraffic")) {
    manifest = manifest.replace(
      "<application",
      '<application android:usesCleartextTraffic="true" android:hardwareAccelerated="true"'
    );
  }
  fs.writeFileSync(manifestPath, manifest, "utf-8");
}

// 5. Install native MainActivity.java (Native Android Notifications + Direct APK Updater + JS Bridge)
const mainActDst = path.join(androidDir, "app", "src", "main", "java", "com", "vybe", "app", "MainActivity.java");
const mainActSrc = path.join(rootDir, "MainActivity.java.tpl");
if (fs.existsSync(mainActSrc)) {
  fs.mkdirSync(path.dirname(mainActDst), { recursive: true });
  fs.copyFileSync(mainActSrc, mainActDst);
  console.log("[vybe-android] Installed native MainActivity.java (Notifications + Direct APK Updater).");
}

// 6. Optional: Auto-copy Firebase google-services.json for FCM push notifications if user added it
for (const candidate of [
  path.join(repoRoot, "google-services.json"),
  path.join(rootDir, "google-services.json")
]) {
  if (fs.existsSync(candidate)) {
    fs.copyFileSync(candidate, path.join(androidDir, "app", "google-services.json"));
    console.log(`[vybe-android] Enabled Firebase FCM using: ${candidate}`);
    break;
  }
}

console.log("[vybe-android] Setup complete.");
