// assert-test-results.mjs の `--exact`(pass が下限とちょうど一致しなければ落とす)を固定する。
//
// `test:workflows` の下限は「実測ちょうど」だが、判定器が下限以上を通すだけだと、テストを足す
// PR が 2 本並んだときに同じ行の書き換えが squash で消え、下限が実測より低いまま残る(#944 と
// #946 で起きた。#949)。判定器自身が壊れても `test:workflows` は緑のままなので、一時ディレクトリに
// テストを置いて判定器を直接走らせ、exit を見る。

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..", "..");
const CHECKER = path.join(ROOT, "scripts", "assert-test-results.mjs");

const dirs = [];
after(() => {
  for (const dir of dirs) fs.rmSync(dir, { recursive: true, force: true });
});

/** pass するテストを `n` 件(と `extra`)持つファイルを一時ディレクトリに置き、その glob を返す。 */
function fixture(n, extra = "") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "assert-results-"));
  dirs.push(dir);
  const body = Array.from(
    { length: n },
    (_, i) => `test("t${i}", () => {});`
  ).join("\n");
  fs.writeFileSync(
    path.join(dir, "a.test.mjs"),
    `import test, { after, before, describe } from "node:test";\nimport assert from "node:assert/strict";\n${body}\n${extra}\n`
  );
  return path.join(dir, "*.test.mjs");
}

function run(args) {
  // `node --test` の配下で継承すると、内側の `node --test` が再帰呼び出しとして 0 件実行になる
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  delete env.NODE_TEST_WORKER_ID;
  return spawnSync(process.execPath, [CHECKER, ...args], {
    encoding: "utf8",
    env,
  });
}

test("--exact: pass が下限より多いと落とす", () => {
  const r = run(["--exact", "1", fixture(2)]);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /pass 2 件が下限 1 より多い/);
});

test("--exact: pass が下限と一致すれば通す", () => {
  const r = run(["--exact", "2", fixture(2)]);
  assert.equal(r.status, 0, r.stderr);
});

test("--exact: pass が下限を下回っても落とす", () => {
  const r = run(["--exact", "3", fixture(2)]);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /pass 2 件が下限 3 を下回る/);
});

test("--exact なしは、pass が下限より多くても通す(test:hooks の境界値の下限)", () => {
  const r = run(["1", fixture(2)]);
  assert.equal(r.status, 0, r.stderr);
});

// 時間切れのテストは `# fail` でなく `# cancelled` に数えられ、pass は下限を満たしたままになる。
// `before` が時間切れになると、その describe のテストがまとめて `# cancelled` になる。
test("時間切れで打ち切られたテストがあると、pass が下限を満たしていても落とす", () => {
  const slow = "() => new Promise((r) => setTimeout(r, 2000))";
  const timedOut = run([
    "1",
    fixture(1, `test("slow", { timeout: 20 }, ${slow});`),
  ]);
  assert.equal(timedOut.status, 1, timedOut.stderr);
  assert.match(timedOut.stderr, /\] 1 件が時間切れなどで打ち切られた$/m);

  const hook = run([
    "1",
    fixture(
      1,
      `describe("s", () => {
  before(${slow}, { timeout: 20 });
  test("a", () => { assert.equal(1 + 1, 2); });
  test("b", () => { assert.equal(1 + 1, 2); });
});`
    ),
  ]);
  assert.equal(hook.status, 1, hook.stderr);
  assert.match(hook.stderr, /\] 2 件が時間切れなどで打ち切られた$/m);
});

// `describe` の中の `after` の失敗は、`# fail` にも `# cancelled` にも数えられず、終了コードにだけ出る。
test("describe の after が失敗していれば、集計が全部通過でも落とす", () => {
  const r = run([
    "1",
    fixture(
      1,
      `describe("s", () => {
  after(() => { throw new Error("after"); });
  test("a", () => { assert.equal(1 + 1, 2); });
});`
    ),
  ]);
  assert.match(r.stdout, /^# fail 0\n# cancelled 0$/m);
  assert.equal(r.status, 1, r.stderr);
  assert.match(
    r.stderr,
    /\] 集計に出ない失敗で node --test が終了コード 1 で終わった$/m
  );
});

// テストの出力も、TAP では `# ` の付いた行になって集計より前に出る。
test("テストが集計行と同じ形の行を出しても、本物の集計で判定する", () => {
  const printing = (line, rest = "") =>
    run([
      "1",
      fixture(1, `test("print", () => { console.log("${line}"); });\n${rest}`),
    ]);
  const slow = printing(
    "cancelled 0",
    `test("slow", { timeout: 20 }, () => new Promise((r) => setTimeout(r, 2000)));`
  );
  assert.equal(slow.status, 1, slow.stderr);
  assert.match(slow.stderr, /\] 1 件が時間切れなどで打ち切られた$/m);
  const failed = printing(
    "fail 0",
    `test("ng", () => { assert.equal(1, 2); });`
  );
  assert.equal(failed.status, 1, failed.stderr);
  assert.match(failed.stderr, /\] 1 件が失敗$/m);
  for (const line of ["cancelled 1", "fail 1"]) {
    const passed = printing(line);
    assert.equal(passed.status, 0, `${line}: ${passed.stderr}`);
  }
});

test("test:workflows は --exact で、test:hooks は付けずに判定器を通す", () => {
  const scripts = JSON.parse(
    fs.readFileSync(path.join(ROOT, "package.json"), "utf8")
  ).scripts;
  assert.match(
    scripts["test:workflows"],
    / && node scripts\/assert-test-results\.mjs --exact \d+ 'scripts\/__tests__\/\*\.test\.mjs'$/
  );
  assert.match(
    scripts["test:hooks"],
    / && node scripts\/assert-test-results\.mjs \d+ '\.claude\/hooks\/__tests__\/\*\.test\.cjs'$/
  );
});
