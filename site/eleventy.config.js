import { load as yamlLoad } from "js-yaml";
import markdownIt from "markdown-it";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

// The corpus spreadsheet in the repo (one level up from site/).
const CORPUS_CSV = "../HuMS/HuMS-Complete.csv";
const md = markdownIt({ html: true, linkify: false, typographer: true });

// Minimal RFC 4180 CSV parser (quoted fields may contain commas and quotes).
function parseCsv(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
      else f += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f !== "" || row.length) { row.push(f); rows.push(row); }
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}

export default function (eleventyConfig) {
  eleventyConfig.addDataExtension("yml", (c) => yamlLoad(c));
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "static": "." });

  eleventyConfig.addFilter("md", (s) => md.render(s || ""));
  eleventyConfig.addFilter("mdi", (s) => md.renderInline(s || ""));
  // The Customize page loads the full corpus table as JSON: {cols, rows}, values kept as in the CSV.
  eleventyConfig.addWatchTarget(CORPUS_CSV);
  eleventyConfig.on("eleventy.after", ({ dir }) => {
    const [cols, ...rows] = parseCsv(readFileSync(CORPUS_CSV, "utf8").replace(/^\uFEFF/, ""));
    mkdirSync(`${dir.output}/data`, { recursive: true });
    writeFileSync(`${dir.output}/data/hums.json`, JSON.stringify({ cols, rows }));
  });
  eleventyConfig.addPassthroughCopy({ "node_modules/fflate/umd/index.js": "assets/fflate.js" });

  eleventyConfig.addShortcode("year", () => String(new Date().getFullYear()));

  return { dir: { input: "src", includes: "_includes", output: "_site" }, templateFormats: ["njk"], htmlTemplateEngine: "njk" };
}
