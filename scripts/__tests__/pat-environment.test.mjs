// AUTO_COLLECT_PAT を main だけに絞った environment `auto-collect` に置く形(ADR 0090)を固定する。
// environment のブランチの規則が照合するのは run の GITHUB_REF なので、守れるのは「既定ブランチ以外の ref で
// 起こした run に PAT を渡さない」ことまで。main の ref で走るイベント(pull_request_target・workflow_run など)や
// reusable workflow からこの environment を使わせないことは、ここで持つ。崩れても workflow は緑のまま動くので、
// `.github/workflows/` の全部の workflow に判定を当て、判定が空振りしないことを書き方ごとの fixture で確かめる。
//
// secret の参照は、パースした値の中の `${{ }}` 式(と `if:` の値)で見る。生のソースに当てると、yaml のエスケープ
// (`\x5b`)や、式の中の改行を見落とし、コメントや bash の配列を誤って拾う。`secrets` を `.名前` 以外の形
// (`toJSON(secrets)`・`(secrets)`・添字・`secrets || x`)で使う式は、名前で拾えないので落とす。environment の名前を
// 式で書いた job も、名前を比べられないので落とす。secret 名と environment 名は、GitHub が大文字小文字を区別しない
// ので、そろえて比べる。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  mergeKeyPaths,
  parseWorkflow,
  replaceOnce,
  triggerNames,
} from "./workflow-yaml.mjs";

const DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  ".github",
  "workflows"
);
const ENVIRONMENT = "auto-collect";
const ALLOWED_TRIGGERS = new Set(["schedule", "workflow_dispatch"]);
const PAT_REF = /\bsecrets\s*\.\s*auto_collect_pat\b/i;
const SECRETS_NOT_BY_NAME = /(?<![.\w-])secrets\b(?!\s*\.\s*[A-Za-z_])/i;

// 文字列から `${{ … }}` の中身を取り出す。runner と同じく `'…'` の中(`''` は引用符 1 つ)の `}}` は終わりと
// 見ない。取り出した中身の文字列リテラルは空にして返す(`'no secrets'` のような文言を参照と読まないため)
function expressionBodies(str) {
  const out = [];
  let i = str.indexOf("${{");
  while (i !== -1) {
    let body = "";
    let inString = false;
    let k = i + 3;
    for (; k < str.length; k++) {
      const c = str[k];
      if (inString) {
        if (c === "'" && str[k + 1] === "'") k++;
        else if (c === "'") {
          inString = false;
          body += "''";
        }
        continue;
      }
      if (c === "'") inString = true;
      else if (c === "}" && str[k + 1] === "}") break;
      else body += c;
    }
    out.push(body);
    i = str.indexOf("${{", k + 2);
  }
  return out;
}

// 値の中の式を集める。GitHub と同じく、`${{` を含む値は `${{ … }}` の中だけを式として読む。`if:` は `${{ }}` を
// 省けるので、`${{` を含まない `if:` の値だけは値ごと式として扱う
function expressions(node, key = null, out = []) {
  if (typeof node === "string") {
    out.push(...expressionBodies(node));
    if (key === "if" && !node.includes("${{"))
      out.push(...expressionBodies(`\${{${node}}}`));
  } else if (Array.isArray(node)) {
    for (const v of node) expressions(v, null, out);
  } else if (node !== null && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      expressions(k, null, out);
      expressions(v, k, out);
    }
  }
  return out;
}

const refersToPat = (node) => expressions(node).some((e) => PAT_REF.test(e));

// 違反を文字列の列で返す(空なら違反なし)
function patViolations(src) {
  const out = [];
  if (mergeKeyPaths(src).length > 0) out.push("マージキーを使っている");
  const doc = parseWorkflow(src);
  if (expressions(doc).some((e) => SECRETS_NOT_BY_NAME.test(e)))
    out.push("secrets を名前以外の形で参照している");
  const jobs =
    doc?.jobs !== null && typeof doc?.jobs === "object" ? doc.jobs : {};
  const outside = { ...doc };
  delete outside.jobs;
  if (refersToPat(outside)) out.push("job の外で PAT を参照している");
  let usesEnvironment = false;
  for (const [id, job] of Object.entries(jobs)) {
    if (job?.uses !== undefined)
      out.push(`${id}: reusable workflow を呼んでいる`);
    const env = job?.environment;
    let name = null;
    const raw = env !== null && typeof env === "object" ? env.name : env;
    if (typeof raw === "string" && raw.includes("${{"))
      out.push(`${id}: environment の名前を式で書いている`);
    else if (typeof raw === "string") name = raw.trim().toLowerCase();
    if (name === ENVIRONMENT) usesEnvironment = true;
    if (refersToPat(job) && name !== ENVIRONMENT)
      out.push(
        `${id}: PAT を参照するのに environment が ${ENVIRONMENT} でない`
      );
  }
  if (usesEnvironment) {
    const triggers = triggerNames(doc?.on);
    if (triggers === null) out.push("起動を読めない");
    else
      for (const t of triggers)
        if (!ALLOWED_TRIGGERS.has(t))
          out.push(`${ENVIRONMENT} を使う workflow が ${t} で起動する`);
    const dispatch = doc?.on?.workflow_dispatch;
    if (
      dispatch !== null &&
      typeof dispatch === "object" &&
      dispatch.inputs !== undefined
    )
      out.push("workflow_dispatch に inputs がある");
  }
  return out;
}

const files = fs.readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f));
const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8");

test("全部の workflow が、PAT と environment の規則を守る", () => {
  assert.ok(files.length > 0);
  const found = files.flatMap((f) =>
    patViolations(read(f)).map((v) => `${f}: ${v}`)
  );
  assert.deepEqual(found, []);
});

test("PAT を参照する job が 1 つ以上ある(判定が空振りしていない)", () => {
  const jobs = files.flatMap((f) =>
    Object.values(parseWorkflow(read(f))?.jobs ?? {}).filter(refersToPat)
  );
  assert.ok(jobs.length > 0);
});

const BASE = `name: t
on:
  schedule:
    - cron: "0 0 * * 0"
  workflow_dispatch:
jobs:
  publish:
    environment: auto-collect
    runs-on: ubuntu-latest
    steps:
      - run: echo
        env:
          GH_TOKEN: \${{ secrets.AUTO_COLLECT_PAT }}
`;
const swap = (from, to) => replaceOnce(BASE, from, to);
const NO_ENV = "    environment: auto-collect\n";

const accepted = {
  そのままの形: BASE,
  "environment を {name:} で大文字": swap(
    "environment: auto-collect",
    "environment:\n      name: AUTO-COLLECT"
  ),
  "式の外の bash の配列 secrets[@]": swap(
    "      - run: echo\n",
    '      - run: |\n          secrets=(a b)\n          echo "${secrets[@]}"\n      - run: echo\n'
  ),
  "outputs.secrets と文字列の中の secrets": swap(
    "      - run: echo\n",
    "      - run: echo ${{ 'no secrets' }}\n        if: steps.x.outputs.secrets != ''\n      - run: echo\n"
  ),
  "environment の url を式で書く": swap(
    "environment: auto-collect",
    "environment:\n      name: auto-collect\n      url: ${{ steps.d.outputs.url }}"
  ),
  "コメントの中の toJSON(secrets)": swap(
    "    steps:\n",
    "    # toJSON(secrets) は使わない\n    steps:\n"
  ),
};
for (const [label, src] of Object.entries(accepted))
  test(`通る: ${label}`, () => assert.deepEqual(patViolations(src), []));

const rejected = {
  "environment が無い": swap(NO_ENV, ""),
  "別の environment": swap("environment: auto-collect", "environment: other"),
  "小文字の参照で environment が無い": replaceOnce(
    swap(NO_ENV, ""),
    "secrets.AUTO_COLLECT_PAT",
    "secrets.auto_collect_pat"
  ),
  "式の中の改行をはさむ参照で environment が無い": replaceOnce(
    swap(NO_ENV, ""),
    "GH_TOKEN: ${{ secrets.AUTO_COLLECT_PAT }}",
    "GH_TOKEN: ${{ secrets.\n            AUTO_COLLECT_PAT }}"
  ),
  添字の参照: swap("secrets.AUTO_COLLECT_PAT", "secrets['AUTO_COLLECT_PAT']"),
  "yaml のエスケープで書いた添字": swap(
    "GH_TOKEN: ${{ secrets.AUTO_COLLECT_PAT }}",
    "GH_TOKEN: \"${{ secrets\\x5b'AUTO_COLLECT_PAT'] }}\""
  ),
  "toJSON((secrets))": swap("secrets.AUTO_COLLECT_PAT", "toJSON((secrets))"),
  "secrets || 0": swap("secrets.AUTO_COLLECT_PAT", "toJSON(secrets || 0)"),
  "environment を式で書く": swap(
    "environment: auto-collect",
    "environment: ${{ 'auto-collect' }}"
  ),
  "environment の name を式で書く": swap(
    "environment: auto-collect",
    "environment:\n      name: ${{ vars.ENV_NAME }}"
  ),
  "PAT を参照しない job の environment を式で書く": replaceOnce(
    swap("environment: auto-collect", "environment: ${{ 'auto-collect' }}"),
    "          GH_TOKEN: ${{ secrets.AUTO_COLLECT_PAT }}\n",
    "          GH_TOKEN: x\n"
  ),
  "if の中の参照で environment が無い": replaceOnce(
    swap(NO_ENV, ""),
    "        env:\n          GH_TOKEN: ${{ secrets.AUTO_COLLECT_PAT }}\n",
    "        if: secrets.AUTO_COLLECT_PAT != ''\n"
  ),
  "文字列の中の }} の後ろの参照で environment が無い": replaceOnce(
    swap(NO_ENV, ""),
    "${{ secrets.AUTO_COLLECT_PAT }}",
    "${{ '}}' && secrets.AUTO_COLLECT_PAT }}"
  ),
  "文字列の中の }} の後ろの toJSON(secrets)": swap(
    "${{ secrets.AUTO_COLLECT_PAT }}",
    "${{ '}}' && toJSON(secrets) }}"
  ),
  "名前が if の入力の値で ' の後ろにある参照(environment なし)": replaceOnce(
    swap(NO_ENV, ""),
    "      - run: echo\n",
    '      - uses: actions/github-script@v7\n        with:\n          if: "it\'s ${{ secrets.AUTO_COLLECT_PAT }}"\n      - run: echo\n'
  ),
  "名前が if の変数の値で ' の後ろにある toJSON(secrets)": swap(
    "      - run: echo\n",
    '      - run: echo\n        env:\n          if: "it\'s ${{ toJSON(secrets) }}"\n      - run: echo\n'
  ),
  "workflow 直下の env": swap(
    "jobs:\n",
    "env:\n  T: ${{ secrets.AUTO_COLLECT_PAT }}\njobs:\n"
  ),
  pull_request_target: swap(
    "  workflow_dispatch:\n",
    "  workflow_dispatch:\n  pull_request_target:\n"
  ),
  "workflow_dispatch の inputs": swap(
    "  workflow_dispatch:\n",
    "  workflow_dispatch:\n    inputs:\n      ref:\n        type: string\n"
  ),
  起動を読めない: swap(
    'on:\n  schedule:\n    - cron: "0 0 * * 0"\n  workflow_dispatch:\n',
    "on: []\n"
  ),
  "reusable workflow の呼び出し": swap(
    "jobs:\n",
    "jobs:\n  call:\n    uses: ./.github/workflows/x.yml\n"
  ),
  マージキー: swap(
    "    runs-on: ubuntu-latest\n",
    "    <<: {runs-on: ubuntu-latest}\n"
  ),
};
for (const [label, src] of Object.entries(rejected))
  test(`落ちる: ${label}`, () => assert.notDeepEqual(patViolations(src), []));
