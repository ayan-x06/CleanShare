import { readFile, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = fileURLToPath(new URL("../", import.meta.url));
const distDirectory = resolve(projectDirectory, "dist");
const indexPath = resolve(distDirectory, "index.html");

function resolveBundledAsset(publicPath) {
  const localPath = decodeURIComponent(publicPath.split(/[?#]/, 1)[0]).replace(/^(?:\.\/|\/)+/, "");
  if (!localPath || isAbsolute(localPath)) throw new Error("Expected a local bundled asset.");
  const absolutePath = resolve(distDirectory, localPath);
  const fromDist = relative(distDirectory, absolutePath);
  if (fromDist.startsWith("..") || isAbsolute(fromDist)) throw new Error("Build asset escaped the output folder.");
  return absolutePath;
}

let html = await readFile(indexPath, "utf8");

const scripts = [...html.matchAll(/<script\b(?=[^>]*\bsrc="([^"]+)")[^>]*>\s*<\/script>/gi)];
for (const match of scripts) {
  const scriptPath = resolveBundledAsset(match[1]);
  const script = (await readFile(scriptPath, "utf8")).replace(/<\/script/gi, "<\\/script");
  html = html.replace(match[0], () => '<script type="module">' + script + "</script>");
}

const stylesheets = [...html.matchAll(/<link\b(?=[^>]*\brel="stylesheet")(?=[^>]*\bhref="([^"]+)")[^>]*\/?>/gi)];
for (const match of stylesheets) {
  const cssPath = resolveBundledAsset(match[1]);
  const css = await readFile(cssPath, "utf8");
  html = html.replace(match[0], () => "<style>" + css + "</style>");
}

const markupWithoutInlineScript = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "<script></script>");
if (/<script\b[^>]*\bsrc=|<link\b[^>]*\bhref=/i.test(markupWithoutInlineScript)) {
  throw new Error("The standalone HTML still contains an external asset reference.");
}

await writeFile(indexPath, html, "utf8");
await writeFile(resolve(projectDirectory, "CleanShare.html"), html, "utf8");

