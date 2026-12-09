// Structure checks for the skill and plugin. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const skillDir = join(root, "skills", "meta-business");
const refsDir = join(skillDir, "references");
const read = (p) => readFileSync(p, "utf8");

function frontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(m, "file starts with a --- frontmatter block");
  const out = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2];
  }
  return out;
}

function walk(dir, ext, skip = ["node_modules", ".git", "results"]) {
  return readdirSync(dir).flatMap((name) => {
    if (skip.includes(name)) return [];
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walk(p, ext, skip);
    return p.endsWith(ext) ? [p] : [];
  });
}

test("plugin.json and marketplace.json are valid and agree", () => {
  const plugin = JSON.parse(read(join(root, ".claude-plugin", "plugin.json")));
  const market = JSON.parse(read(join(root, ".claude-plugin", "marketplace.json")));
  assert.equal(plugin.name, "meta-business");
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.equal(plugin.license, "CC-BY-4.0");
  assert.ok(market.plugins.some((p) => p.name === plugin.name), "marketplace lists the plugin");
  assert.ok(existsSync(join(root, "LICENSE")), "LICENSE exists");
});

test("SKILL.md frontmatter is valid", () => {
  const fm = frontmatter(read(join(skillDir, "SKILL.md")));
  assert.equal(fm.name, "meta-business", "name matches the folder");
  assert.ok(fm.description, "has a description");
  assert.ok(fm.description.length <= 1024, `description is ${fm.description.length} chars; keep it <= 1024`);
  assert.equal(fm.license, "CC-BY-4.0");
});

test("SKILL.md links every reference file, and every link resolves", () => {
  const skill = read(join(skillDir, "SKILL.md"));
  for (const file of readdirSync(refsDir).filter((f) => f.endsWith(".md"))) {
    assert.ok(skill.includes(`references/${file}`), `SKILL.md links references/${file}`);
  }
});

test("every relative markdown link in the repo resolves", () => {
  const broken = [];
  for (const file of walk(root, ".md")) {
    for (const [, target] of read(file).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/i.test(target)) continue;
      if (!existsSync(resolve(dirname(file), target))) broken.push(`${file.replace(root, ".")} -> ${target}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("every topic reference ends with official Meta sources", () => {
  const exempt = ["client-guides.md", "meta-docs.md", "triage.md"];
  for (const file of readdirSync(refsDir).filter((f) => f.endsWith(".md") && !exempt.includes(f))) {
    const text = read(join(refsDir, file));
    assert.match(text, /## Official references/, `${file} has an Official references section`);
    const section = text.slice(text.indexOf("## Official references"));
    assert.match(section, /https:\/\/(developers|www)\.facebook\.com\//, `${file} links Meta's docs`);
  }
});

test("no secrets or tokens are committed", () => {
  const patterns = [
    [/EAA[A-Za-z0-9]{30,}/, "Meta access token"],
    [/\b[a-f0-9]{32}\b/, "32-char hex (looks like an app secret)"],
    [/sk-[A-Za-z0-9]{20,}/, "API key"],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key"],
  ];
  const files = [...walk(root, ".md"), ...walk(root, ".js"), ...walk(root, ".mjs"), ...walk(root, ".json")];
  for (const file of files) {
    const text = read(file);
    for (const [re, what] of patterns) {
      assert.ok(!re.test(text), `${file.replace(root, ".")} contains something like a ${what}`);
    }
  }
});
