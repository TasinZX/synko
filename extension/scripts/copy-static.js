import { cpSync, copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

cpSync(resolve(root, "public/icons"), resolve(root, "dist/icons"), { recursive: true });
copyFileSync(resolve(root, "manifest.json"), resolve(root, "dist/manifest.json"));

mkdirSync(resolve(root, "dist/content"), { recursive: true });
copyFileSync(resolve(root, "static/content/bridge.js"), resolve(root, "dist/content/bridge.js"));

mkdirSync(resolve(root, "dist/popup"), { recursive: true });
const srcPopup = resolve(root, "dist/src/popup/index.html");
if (existsSync(srcPopup)) {
  let html = readFileSync(srcPopup, "utf-8");
  html = html.replace(/\.\.\/\.\.\/js\//g, "../js/");
  html = html.replace(/\.\.\/\.\.\/assets\//g, "../assets/");
  writeFileSync(resolve(root, "dist/popup/index.html"), html);
}

console.log("Static files copied to dist/");
