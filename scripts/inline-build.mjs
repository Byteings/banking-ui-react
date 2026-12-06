import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
const out = process.argv[3];

let html = fs.readFileSync(path.join(dir, "index.html"), "utf8");

html = html.replace(/\s*<link rel="icon"[^>]*>/g, "");

const jsMatch = html.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/);
const cssMatch = html.match(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);

const read = (url) => fs.readFileSync(path.join(dir, url.replace(/^\//, "")), "utf8");

// Always use replacer functions: bundle code contains $ patterns that would
// otherwise be interpreted by String.replace.
if (cssMatch) {
  const css = read(cssMatch[1]);
  html = html.replace(cssMatch[0], () => `<style>\n${css}\n</style>`);
}

if (jsMatch) {
  const js = read(jsMatch[1]).replace(/<\/script/gi, () => "<\\/script");
  html = html.replace(jsMatch[0], () => "");
  html = html.replace("</body>", () => `<script type="module">\n${js}\n</script>\n  </body>`);
}

fs.writeFileSync(out, html, "utf8");
console.log("wrote", out, fs.statSync(out).size, "bytes");
