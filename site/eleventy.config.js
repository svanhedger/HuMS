import { load as yamlLoad } from "js-yaml";
import markdownIt from "markdown-it";

const md = markdownIt({ html: true, linkify: false, typographer: true });

export default function (eleventyConfig) {
  eleventyConfig.addDataExtension("yml", (c) => yamlLoad(c));
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "static": "." });

  eleventyConfig.addFilter("md", (s) => md.render(s || ""));
  eleventyConfig.addFilter("mdi", (s) => md.renderInline(s || ""));
  eleventyConfig.addShortcode("year", () => String(new Date().getFullYear()));

  return { dir: { input: "src", includes: "_includes", output: "_site" }, templateFormats: ["njk"], htmlTemplateEngine: "njk" };
}
