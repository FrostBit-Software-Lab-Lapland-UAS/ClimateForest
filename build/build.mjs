// Precompile build: turns in-browser-Babel HTML apps into production HTML
// with the JSX precompiled to plain JS (no Babel CDN, no runtime transform).
// Usage: node build.mjs <srcDir> <outDir>
// Requires babel.min.js (@babel/standalone 7.24.7) next to this script.
import fs from "fs";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
if (!fs.existsSync(new URL("./babel.min.js", import.meta.url))) {
  const res = await fetch("https://unpkg.com/@babel/standalone@7.24.7/babel.min.js");
  if (!res.ok) throw new Error("failed to download @babel/standalone: " + res.status);
  fs.writeFileSync(new URL("./babel.min.js", import.meta.url), Buffer.from(await res.arrayBuffer()));
}
const Babel = require("./babel.min.js");

const [srcDir = "../src", outDir = "../dist"] = process.argv.slice(2);
const BABEL_CDN_RE = /<script src="https:\/\/unpkg\.com\/@babel\/standalone[^"]*"><\/script>\s*\n?/;
const BUILD_MARKER_RE = /<!--\s*build:\s*([a-z0-9-]+)\s+(\d+)\s+\((\d{4}-\d{2}-\d{2})\)\s*-->/;

const isVrDir = path.basename(path.resolve(srcDir)).toLowerCase() === "vr";

function build(file) {
  const html = fs.readFileSync(path.join(srcDir, file), "utf8");
  const bm = html.match(BUILD_MARKER_RE);
  if (!bm) throw new Error(file + ": missing standardized <!-- build: <page> <N> (YYYY-MM-DD) --> marker");
  const basePage = file.replace(/\.html$/i, "");
  const expectedPage = isVrDir && !basePage.endsWith("-vr") ? `${basePage}-vr` : basePage;
  if (bm[1] !== expectedPage)
    throw new Error(`${file}: build marker page "${bm[1]}" does not match filename "${expectedPage}"`);
  const m = html.match(/<script type="text\/babel" data-type="module">([\s\S]*?)<\/script>/);
  if (!m) throw new Error(file + ": no text/babel module found");
  const src = m[1];

  const out = Babel.transform(src, {
    filename: file + ".jsx",
    presets: [["react", { runtime: "classic" }]],
    sourceType: "module",
    compact: false,
    comments: true,
  }).code;

  let result = html.replace(m[0], '<script type="module">\n' + out + "\n</script>");
  // remove the Babel CDN tag
  result = result.replace(BABEL_CDN_RE, "<!-- JSX precompiled at build time (build/tools/build.mjs, @babel/standalone 7.24.7) -->\n");
  if (!result.includes("<!-- JSX precompiled"))
    throw new Error(file + ": Babel CDN script tag not found/removed");
  if (/text\/babel/.test(result)) throw new Error(file + ": babel script left over");

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, file), result);
  return {
    file,
    build: `${bm[1]} ${bm[2]} (${bm[3]})`,
    jsxBytes: Buffer.byteLength(src),
    jsBytes: Buffer.byteLength(out),
    htmlIn: Buffer.byteLength(html),
    htmlOut: Buffer.byteLength(result),
  };
}

const files = fs.readdirSync(srcDir).filter((f) => f.endsWith(".html"));
const report = files.map(build);
// Copy companion ES modules (e.g. vr/vr-shared.js) alongside compiled VR pages
if (isVrDir) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const jsFile of fs.readdirSync(srcDir).filter((f) => /\.(m?js)$/i.test(f))) {
    fs.copyFileSync(path.join(srcDir, jsFile), path.join(outDir, jsFile));
  }
}
console.table(report);
