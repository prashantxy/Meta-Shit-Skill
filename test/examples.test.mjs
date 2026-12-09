// Checks that examples and evals stay complete and in sync. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(p, "utf8");
const dirs = (p) => readdirSync(p).filter((n) => statSync(join(p, n)).isDirectory() && n !== "results");

const examplesDir = join(root, "examples");
const evalsDir = join(root, "evals");

test("each example has code and a README with symptom, try-it and answer key", () => {
  for (const name of dirs(examplesDir)) {
    const dir = join(examplesDir, name);
    const code = readdirSync(dir).filter((f) => /\.(m?js|ts|py)$/.test(f));
    assert.ok(code.length > 0, `${name} has a code file`);
    const readme = read(join(dir, "README.md"));
    for (const heading of ["## Symptom", "## Try it", "## What the skill should find"]) {
      assert.ok(readme.includes(heading), `${name}/README.md has "${heading}"`);
    }
    const findings = readme.split("## What the skill should find")[1].match(/^\d+\. /gm) ?? [];
    assert.ok(findings.length >= 5, `${name} answer key lists at least 5 findings (has ${findings.length})`);
  }
});

test("example code parses as JavaScript", async () => {
  const { execFileSync } = await import("node:child_process");
  for (const name of dirs(examplesDir)) {
    for (const f of readdirSync(join(examplesDir, name)).filter((f) => f.endsWith(".js"))) {
      execFileSync(process.execPath, ["--check", "--input-type=module"], {
        input: read(join(examplesDir, name, f)),
      });
    }
  }
});

test("examples index lists every example", () => {
  const index = read(join(examplesDir, "README.md"));
  for (const name of dirs(examplesDir)) assert.ok(index.includes(`](${name})`), `examples/README.md lists ${name}`);
});

test("each eval case has a prompt, an LLM grader and a skill-used grader", () => {
  const cases = dirs(evalsDir);
  assert.ok(cases.length >= 10, `at least 10 eval cases (has ${cases.length})`);
  for (const name of cases) {
    const dir = join(evalsDir, name);
    const prompt = read(join(dir, "prompt.md"));
    assert.match(prompt, /^---\n[\s\S]*?\n---\n\s*\S/, `${name}/prompt.md has frontmatter and a body`);
    assert.match(prompt, /plugins: \["\.\.\/\.\."\]/, `${name} loads the plugin`);
    const graders = readdirSync(join(dir, "graders"));
    assert.ok(graders.includes("criteria.md"), `${name} has graders/criteria.md`);
    assert.match(read(join(dir, "graders", "skill-used.md")), /type: tool_used\ntool: Skill/, `${name} checks the skill fired`);
  }
});

test("code-review evals embed the current example code", () => {
  const map = {
    "review-webhook": "whatsapp-webhook/webhook.js",
    "review-embedded-signup": "embedded-signup/connect.js",
    "review-capi-sender": "capi-sender/sender.js",
    "review-lead-ads": "lead-ads-webhook/leadgen.js",
  };
  for (const [evalName, file] of Object.entries(map)) {
    const prompt = read(join(evalsDir, evalName, "prompt.md"));
    assert.ok(
      prompt.includes(read(join(examplesDir, file))),
      `evals/${evalName} is out of date with examples/${file}; regenerate it`
    );
  }
});

test("every use case has a matching eval", () => {
  const useCases = read(join(examplesDir, "use-cases.md")).match(/^## \d+\./gm) ?? [];
  const nonCode = dirs(evalsDir).filter((n) => !n.startsWith("review-"));
  assert.equal(nonCode.length, useCases.length, "one eval per use case in examples/use-cases.md");
});
