const fs = require("fs");
const path = require("path");
const Jimp = require("jimp");

const repoRoot = path.resolve(__dirname, "..");
const winBuildDir = path.join(repoRoot, "desktop-win", "build");
const androidIconsDir = path.join(repoRoot, "android-apk", "icons");
const androidSplashPath = path.join(repoRoot, "android-apk", "splash.png");

const LIVE_ORIGINS = ["https://itsvybe.site", "https://dramakan.site"];

const SKIP_DIRS = new Set([
  ".git", ".github", ".vscode", ".idea", ".jdk",
  "desktop-win", "android-apk", "node_modules", "dist"
]);

function isRasterImageName(name) {
  return /\.(png|jpe?g|bmp|tiff?|gif)$/i.test(name);
}

function buildIcoFromPngBuffers(entries) {
  const count = entries.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;

  for (const { size, buf } of entries) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(buf.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += buf.length;
  }

  return Buffer.concat([header, ...dirEntries, ...entries.map((e) => e.buf)]);
}

function resolveRef(rawRef, baseDir, baseOrigin) {
  if (!rawRef) return null;
  const cleaned = rawRef.trim().split("?")[0].split("#")[0];
  if (!cleaned) return null;
  if (cleaned.startsWith("data:image/")) return { type: "data", value: rawRef.trim() };
  if (/^https?:\/\//i.test(cleaned)) return { type: "url", value: rawRef.trim() };
  if (baseDir) {
    const rel = cleaned.replace(/^\/+/, "");
    const full = path.resolve(baseDir, rel);
    if (fs.existsSync(full) && fs.statSync(full).isFile()) {
      return { type: "file", value: full };
    }
  }
  if (baseOrigin) {
    try {
      return { type: "url", value: new URL(rawRef.trim(), baseOrigin).href };
    } catch {
      return null;
    }
  }
  return null;
}

function extractCandidatesFromManifest(jsonText, baseDir, baseOrigin) {
  const out = [];
  try {
    const data = JSON.parse(jsonText);
    const icons = Array.isArray(data.icons) ? data.icons : [];
    const sorted = [...icons].sort((a, b) => {
      const sa = parseInt(String(a.sizes || "0").split("x")[0], 10) || 0;
      const sb = parseInt(String(b.sizes || "0").split("x")[0], 10) || 0;
      return sb - sa;
    });
    for (const icon of sorted) {
      if (icon && icon.src) {
        const ref = resolveRef(icon.src, baseDir, baseOrigin);
        if (ref) out.push(ref);
      }
    }
  } catch {}
  return out;
}

function extractCandidatesFromHtml(html, baseDir, baseOrigin) {
  const out = [];
  if (!html) return out;

  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  const scoredLinks = [];
  for (const tag of linkTags) {
    const relMatch = tag.match(/\brel\s*=\s*["']([^"']+)["']/i);
    const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (!relMatch || !hrefMatch) continue;
    const rel = relMatch[1].toLowerCase();
    const href = hrefMatch[1];
    if (!rel.includes("icon")) continue;
    let score = 10;
    if (rel.includes("apple-touch-icon")) score += 50;
    const sizeMatch = tag.match(/\bsizes\s*=\s*["'](\d+)/i);
    if (sizeMatch) score += parseInt(sizeMatch[1], 10);
    if (/\.png(\?|$)/i.test(href)) score += 30;
    scoredLinks.push({ score, href });
  }
  scoredLinks.sort((a, b) => b.score - a.score);
  for (const item of scoredLinks) {
    const ref = resolveRef(item.href, baseDir, baseOrigin);
    if (ref) out.push(ref);
  }

  const imgTags = html.match(/<img\b[^>]*>/gi) || [];
  for (const tag of imgTags) {
    const srcMatch = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    if (!srcMatch) continue;
    if (/(logo|vybe|brand|favicon|app-icon)/i.test(tag)) {
      const ref = resolveRef(srcMatch[1], baseDir, baseOrigin);
      if (ref) out.push(ref);
    }
  }

  return out;
}

function collectLocalRepoCandidates() {
  const candidates = [];
  const overrideNames = [
    "APP_LOGO.png", "APP_LOGO.jpg", "APP_LOGO.jpeg",
    "vybe-logo.png", "vybe_logo.png", "vybe.png", "logo.png",
    "icon-512.png", "icon-512x512.png", "android-chrome-512x512.png",
    "apple-touch-icon.png", "icon.png", "favicon.png"
  ];
  for (const name of overrideNames) {
    const p = path.join(repoRoot, name);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) {
      candidates.push({ type: "file", value: p });
    }
  }

  for (const mf of ["manifest.json", "site.webmanifest", "manifest.webmanifest"]) {
    const mfPath = path.join(repoRoot, mf);
    if (fs.existsSync(mfPath)) {
      candidates.push(...extractCandidatesFromManifest(fs.readFileSync(mfPath, "utf-8"), repoRoot, LIVE_ORIGINS[0]));
    }
  }

  const indexPath = path.join(repoRoot, "index.html");
  if (fs.existsSync(indexPath)) {
    candidates.push(...extractCandidatesFromHtml(fs.readFileSync(indexPath, "utf-8"), repoRoot, LIVE_ORIGINS[0]));
  }

  const foundImages = [];
  function walk(dir, depth) {
    if (depth > 3 || !fs.existsSync(dir)) return;
    let entries = [];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
      } else if (entry.isFile() && isRasterImageName(entry.name)) {
        const lower = entry.name.toLowerCase();
        if (/(app_logo|vybe|logo|icon|favicon|brand|dramakan)/i.test(lower)) {
          let score = 0;
          if (lower.includes("app_logo")) score += 200;
          if (lower.includes("vybe")) score += 100;
          if (lower.includes("logo")) score += 80;
          if (lower.includes("512")) score += 60;
          if (lower.includes("192")) score += 40;
          if (lower.includes("apple-touch")) score += 50;
          if (lower.includes("icon")) score += 30;
          if (lower.endsWith(".png")) score += 25;
          foundImages.push({ score, path: full });
        }
      }
    }
  }
  walk(repoRoot, 0);
  foundImages.sort((a, b) => b.score - a.score);
  for (const img of foundImages) candidates.push({ type: "file", value: img.path });
  return candidates;
}

async function fetchSafe(url, asText = false) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal, headers: { "User-Agent": "Mozilla/5.0" } });
    clearTimeout(timer);
    if (!res.ok) return null;
    return asText ? await res.text() : Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

async function collectLiveSiteCandidates() {
  const candidates = [];
  for (const origin of LIVE_ORIGINS) {
    const mf = await fetchSafe(`${origin}/manifest.json`, true);
    if (mf) candidates.push(...extractCandidatesFromManifest(mf, null, origin));
    const html = await fetchSafe(`${origin}/`, true);
    if (html) candidates.push(...extractCandidatesFromHtml(html, null, origin));
    for (const rel of ["/apple-touch-icon.png", "/icon-512.png", "/logo.png", "/vybe.png", "/favicon.png"]) {
      candidates.push({ type: "url", value: `${origin}${rel}` });
    }
  }
  return candidates;
}

async function tryLoadJimp(candidate) {
  try {
    let img = null;
    if (candidate.type === "file") {
      if (!isRasterImageName(candidate.value)) return null;
      img = await Jimp.read(candidate.value);
    } else if (candidate.type === "data") {
      const m = candidate.value.match(/^data:image\/(png|jpe?g|bmp|gif);base64,(.+)$/i);
      if (!m) return null;
      img = await Jimp.read(Buffer.from(m[2], "base64"));
    } else if (candidate.type === "url") {
      const buf = await fetchSafe(candidate.value, false);
      if (!buf || buf.length < 100) return null;
      img = await Jimp.read(buf);
    }
    if (!img || img.bitmap.width < 32 || img.bitmap.height < 32) return null;
    return img;
  } catch {
    return null;
  }
}

function makeSquareCanvas(sourceImg, targetSize, innerRatio = 0.88, bgHex = 0x09090cff, transparentBg = false) {
  const canvas = new Jimp(targetSize, targetSize, transparentBg ? 0x00000000 : bgHex);
  const innerSize = Math.max(1, Math.round(targetSize * innerRatio));
  const scaled = sourceImg.clone().contain(innerSize, innerSize, Jimp.RESIZE_BICUBIC);
  const x = Math.round((targetSize - scaled.bitmap.width) / 2);
  const y = Math.round((targetSize - scaled.bitmap.height) / 2);
  canvas.composite(scaled, x, y);
  return canvas;
}

async function generateAllIcons(sourceImg, sourceLabel) {
  console.log(`[sync-logo] Using logo from: ${sourceLabel} (${sourceImg.bitmap.width}x${sourceImg.bitmap.height})`);

  fs.mkdirSync(winBuildDir, { recursive: true });
  const winMaster = makeSquareCanvas(sourceImg, 512, 0.92, 0x09090cff, false);
  await winMaster.writeAsync(path.join(winBuildDir, "icon.png"));

  const icoEntries = [];
  for (const sz of [16, 24, 32, 48, 64, 128, 256]) {
    const frame = winMaster.clone().resize(sz, sz, Jimp.RESIZE_BICUBIC);
    icoEntries.push({ size: sz, buf: await frame.getBufferAsync(Jimp.MIME_PNG) });
  }
  fs.writeFileSync(path.join(winBuildDir, "icon.ico"), buildIcoFromPngBuffers(icoEntries));

  const densities = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
  for (const [density, [launcherPx, fgPx]] of Object.entries(densities)) {
    const dDir = path.join(androidIconsDir, `mipmap-${density}`);
    fs.mkdirSync(dDir, { recursive: true });
    const sq = makeSquareCanvas(sourceImg, launcherPx, 0.86, 0x09090cff, false);
    await sq.writeAsync(path.join(dDir, "ic_launcher.png"));
    await sq.clone().circle().writeAsync(path.join(dDir, "ic_launcher_round.png"));
    const fg = makeSquareCanvas(sourceImg, fgPx, 0.58, 0x00000000, true);
    await fg.writeAsync(path.join(dDir, "ic_launcher_foreground.png"));
  }

  const splash = new Jimp(1080, 1920, 0x09090cff);
  const logoSplash = sourceImg.clone().contain(340, 340, Jimp.RESIZE_BICUBIC);
  splash.composite(logoSplash, Math.round((1080 - logoSplash.bitmap.width) / 2), Math.round((1920 - logoSplash.bitmap.height) / 2));
  await splash.writeAsync(androidSplashPath);
  console.log("[sync-logo] Updated Windows & Android icons + splash screen.");
}

async function main() {
  const seen = new Set();
  const tryAll = async (list) => {
    for (const c of list) {
      const key = `${c.type}:${c.value}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const img = await tryLoadJimp(c);
      if (img) {
        await generateAllIcons(img, c.value.length > 100 ? `${c.type} (embedded)` : c.value);
        return true;
      }
    }
    return false;
  };

  if (await tryAll(collectLocalRepoCandidates())) return;
  if (await tryAll(await collectLiveSiteCandidates())) return;

  const fallbackIcon = path.join(winBuildDir, "icon.png");
  if (fs.existsSync(fallbackIcon)) {
    await generateAllIcons(await Jimp.read(fallbackIcon), "fallback icon (drop APP_LOGO.png in D:\\Dramakan to force custom logo)");
  }
}

main().catch((err) => console.warn("[sync-logo] Warning:", err && err.message ? err.message : err));
