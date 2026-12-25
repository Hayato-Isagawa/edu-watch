# EduWatch JP

学校教員・教育関係者向けに、教育ニュースを一次情報から追う姉妹サイト(news.edu-evidence.org)。Astro 7 + React 19 + Tailwind 4 + TypeScript。

対象読者は ADR 0018 で「学校教員・教育関係者」に統一済み。保護者向けの私的関心(中学受験・習い事ランキング・幼児教育のおすすめ等)は対象外、保護者向け一次情報でも教員視点で関連するもの(家庭との連携・情報モラル指導・経済格差と学習機会など)は採用する。

- **サイト名・ブランド名**: EduWatch JP
- **リポジトリ / 技術名**: edu-watch

## ブランド

- **モチーフ**: 双葉(cotyledon、**左右非対称**)。右葉が先行して広がり、左葉がやや遅れて開く構図で「成長の瞬間・動き」を表現する。姉妹サイト EduEvidence JP の「成熟した葉(左右対称)」と対になり、ストック型 vs フロー型の性格を視覚的に区別
- **アクセント色**: ディープネイビー `#1e4a6e`(`--color-accent`)
- **wordmark**: `EduWatch <accent>JP</accent>`(末尾の `JP` のみアクセント色。edu-evidence と統一パターン)
- **ロゴ実装**: `src/components/Logo.astro` が inline SVG + `currentColor` 継承。色を変えたい時は呼び出し側の `color:` / Tailwind の `text-` クラスを変えるだけで済み、SVG を直接編集する必要なし

## 環境

Node.js は `.tool-versions` で固定(`nodejs 26.15.1`)。[mise](https://mise.jdx.dev/) 前提。

```bash
mise install               # Node 26 を導入
npm ci                     # 依存復元
npm run prepare            # Git フックを有効化(clone ごとに 1 回。.npmrc の ignore-scripts=true で npm ci は prepare を走らせない)
npm run dev                # 開発サーバー(localhost:4323。ファミリー各リポで固定・4321 は未設定プロジェクト用に空けている)
npm run build              # 本番ビルド
npm run lint               # oxlint(correctness ルール。warning でも止める。.astro は frontmatter と <script> を見る)
npm run format             # oxfmt で整形(.ts/.js/.json 等。.astro / .md / .yml / .css / .html / wrangler.jsonc / src/data/articles は対象外。ADR 0069)
npm run format:check       # 同上の差分検査(CI はこちら)
npm run check              # Astro 型チェック
npm run vrt                # ビジュアルリグレッションテスト(現 dist を撮影・比較。権威ある比較は CI、後述)
npm run test:workflows     # link-check.yml の通知分岐・VRT の配線・ci-summary.yml の通知判定・digest の中身検査・収集時の重複排除(ADR 0077)・Dependabot の自動マージ判定(ADR 0078)・cf-purge のビルドの扱い・`AUTO_COLLECT_PAT` を置く environment(ADR 0090)・下限の完全一致を見る判定器の回帰テスト(下限つき・check:all に含む)
npm run test:hooks         # .claude/hooks/ の回帰テスト(下限つき)
```

`package.json` の `engines.node` は `>=26.0.0`。

**Node の版を上げるときは、Cloudflare 側のビルド変数 `NODE_VERSION` も同じ値に上げる。** Workers Builds は `.tool-versions` を読むが、その版ではビルドしない(2026-11-12 実測: 24.22.2 を指定しても既定の 24.22.1 で走った)。ビルドの版を決めるのは Worker `edu-watch` の `NODE_VERSION` で、`.node-version` より優先される(2026-11-13 実測: `.node-version` に 26.13.1 を置いても `NODE_VERSION` の 24.22.3 で走った)。ビルド変数は本番(`main`)とプレビュー(それ以外のブランチ)で別々に持つ。変えたら Cloudflare の API `GET /accounts/{account_id}/builds/workers/{Worker のタグ}` を読み、`production_settings.environment_variables` と `previews_base_config.environment_variables` の両方で `NODE_VERSION` が新しい版になったことを確かめる(2026-12-11 時点で Worker `edu-watch` は `previews_enabled: false`。Worker Previews に切り替えたら、この確かめ方が当てはまるかを実測してから、この段落を直す)。出たばかりの版は、Workers Builds のツールのインストール段階でビルドが落ちる(2026-11 の 24.22.3 は通るまで 1 日以上かかった)。Workers Builds の npm は `package.json` の `packageManager` でしか変わらず、無ければ既定の 10.9.2 になる。新しい Node に同梱の npm の版(nodejs.org の `dist/index.json` の `npm` 欄)に合わせる(edu-evidence ADR 0046 / 0047)。このため次の順で上げる。

1. ダッシュボードで `NODE_VERSION` を新しい版にし、上の API で本番とプレビューの両方の値を確かめる
2. `.tool-versions` と、`package.json` の `packageManager` を上げる PR を出し、プレビュービルドのログの `Detected the following tools from environment:` に `nodejs@<新しい版>` と `npm@<同梱の版>` が出て、成功するのを確かめる。プレビュービルドが落ちたら(段は問わない)、または版上げをやめたら(PR を出す前でも後でも)、`NODE_VERSION` を元の版に戻し、上の API で両方の値が元の版に戻ったことを確かめる。ビルドが取り消された・走らなかった・出た版が違うときは、その場でビルドをやり直して確かめるか、同じく戻す。インストールの段で落ちたなら、戻したうえで、時間を置いて手順 1 からやり直す
3. CI も通ったら PR をマージする

手順 1 から手順 2 の確認までの間に `main` へ入った変更(Dependabot と、fetch-news・recheck-nikkyo-membership の workflow の自動マージを含む)は、そのビルドも新しい版で走り、入らない版なら落ちる(デプロイのコマンドまで進まないので、配信は前のビルドのまま残る)。この間は手で `main` に入れない。

### `test:workflows` — link-check の通知分岐と VRT のベースライン配線・ci-summary の通知判定・digest の中身検査

`link-check.yml` に埋め込まれた「検出をどう届けるか」の判定を固定する。**壊れても静かに壊れる** —
lychee は走り、レポートもアーティファクトに残り、job も緑のまま**通知だけ**が消える。姉妹リポ
okinawa-in-data では open な link-check Issue があると後続の検出を捨てており、2026-08-17 に
見つかった 404 が 2 日間どこにも出なかった(塞いだ後の形は同リポの `.github/workflows/link-check.yml`。このリポも同じコードを
共有していた)。

テストはワークフローから `run:` ブロックを取り出して bash で走らせ、`gh` をスタブして渡された
引数を全部記録する。**写しを置かないので、ワークフロー側を変えるとテスト対象も変わる** —
数値や条件をテストに書き写さないこと(上限バイト数とレポートのファイル名はワークフローから
読み取っている)。シェルからは見えない YAML の配線も併せて固定している:

- 通知ステップに `continue-on-error` が**無い**こと(付くと `gh` の失敗が job に伝わらない)
- `Run lychee` に `id: lychee` が**ある**こと(消えると `exit_code` が空文字になり毎週 Issue が立つ)
- `Upload report` が job を落とさないこと(落ちると通知ステップの暗黙の `success()` が偽になる)
- `output:` とシェルが読むファイル名が一致していること

権限・`id`・`continue-on-error` は、字面ではなく `yaml` でパースした結果で、対象の job / ステップに束縛して見る
(`"continue-on-error":` や `? continue-on-error` のような等価な書き方を素通りさせない。job 直下の
`continue-on-error` も見る。#920)。共通部分は `scripts/__tests__/workflow-yaml.mjs`。マージキー(`<<:`)は
GitHub Actions が展開しないので(actions/runner#1182)、`merge: false` で読み、使っていること自体を違反にする。

通知は 3 分岐。タイトルが実態と食い違わないようにしてある:

| 状況 | タイトル |
| --- | --- |
| 検出あり | `Link check found problems` |
| レポートを出せず終了 | `Link check could not produce a report` |
| 1 本も見なかった | `Link check found no links to check` |

同じ口に `vrt-baseline.test.mjs` が同居している。VRT のベースラインを「main のコード ×
PR のコンテンツ」で撮る配線(ADR 0068)も、**壊れても CI は緑のまま**だから — 運ぶ素材を 1 つ
落としても、テストは走り、多くのページは通る。一番腐りやすいのは運ぶ素材の allowlist なので、
`src/` の実ディレクトリを走査して「運ぶ・`paths` で監視する・描画に入らないと明言する」の
三択を強制している。**テストを足したら `package.json` の下限(現在 312、実測ちょうど)も上げること。**

`vrt-targets.test.mjs` も同じ口にある。VRT の撮影が**静かに減る**経路(対象を消す・ループを絞る・
projects を削る・skip に落とす・`fullPage` を落とす・比較設定を緩める・比較ステップを撮り直しにする・
`use` や撮影コマンドの CLI フラグで断面を潰す・ステップを skip する・起動条件を狭める)は、
VRT 自身では捕まえられない — VRT は `paths` に載る PR でしか起動せず、減った残りは緑のまま通る。
撮影対象は `vrt/targets.mjs` にデータとして持ち、spec とテストが同じ配列を読む。件数は
`playwright test --list` の実出力と突き合わせ、`src/pages/` のテンプレートと 1 対 1 で対応することを
要求する(`/changelog` だけ除外)。**残る穴は spec の書き方そのもの**(`toHaveScreenshot` の第 2 引数での
上書き・実行時 `test.skip(条件)`・import 元の差し替え・`emulateMedia` でのテーマ上書き)で、`vrt/pages.spec.ts` 冒頭に注意書きがある。
同じファイルで e2e(`playwright.config.ts`)の `webServer` も固定している。e2e と VRT は同じ 4174 を使い、
ローカルでも既存のサーバーを再利用しない(`reuseExistingServer: false`)。e2e は `use.baseURL` も固定し、
project 側に `baseURL` を置くことも許さない。CI では `!process.env.CI` が false に見えて固定値と一致するので、
`PATH` と `VRT_DIST` 以外の環境変数をすべて空にした読み直しと、`CI` / `GITHUB_ACTIONS` を立てた読み直しの
両方で確かめている。読み直しで跨げるキャッシュは config 本体だけなので、**最初の読み込みを前者の環境で行い**、
共有モジュールや `globalThis` に置いた分岐も CI と違う側の値で固める。config の `import` 文と
`import(` / `require(` は `@playwright/test` 以外を止めている(コメントは除いて判定する)。**素通りする形**は、
共有モジュールや `globalThis` を経由して CI の側でだけ値がずれる分岐と、変数の有無(`in` / `=== undefined`)で
分岐させた形で、どちらも意図して書かない限り出てこないとして受け入れている(理由と塞ぎ方はテストのコメント)。

`ci-summary-workflow.test.mjs` も同じ口。`ci-summary.yml`(PR の Actions が全部成功したときだけ PR に
@メンション付きコメントを 1 件付け、GitHub Mobile の通知を 1 回にまとめる。方針は ADR 0085(edu-law ADR 0036 のミラー))は失敗時に何もしない設計なので、
判定が崩れて通知が消えても workflow は exit 0 のまま。link-check と同じく `run:` を取り出して bash で
走らせ、`gh` はスタブに差し替える。`--jq` のフィルタは**実 jq に通す** — `.app.slug == "github-actions"` の
絞り込みが無いと Cloudflare の check-run(`workflow_run` を起こさない)を待ち続けて通知が消えるので、
フィルタを素通りさせると退行を検出できない。重複防止の印は github-actions[bot] のコメントからだけ拾うことも見る(公開リポなので、誰でも印を先に書ける)。印を探す取得と照合の 3 行は完全一致で固定し、gh のスタブが記録した呼び出しでも、投稿を除く gh の呼び出しが決まった列(check-runs の取得、PR 番号を pulls から引くときはその取得、`--jq` が同じ式のコメント一覧の取得)であることを、3 つの経路(PR 番号がイベントにある・別の sha の bot コメントがある・PR 番号を pulls から引く)で見る(fixture に例を並べるだけでは、fixture に無い項目や組み合わせで絞り込みを緩める・狭める書き換えを塞ぎきれない)。これ以外の条件で分岐させた取得と、スタブを通らない取得(`curl` や絶対パスの gh など)は、経路を走らせる検査では見えない。そこで写しを置かない原則の例外として、パースした workflow 全体を期待値と丸ごと比べ、通知の run は `scripts/__tests__/fixtures/ci-summary/notify-run.sh`(1 文字も違わない写し)と比べる。テストが走らせる本文も同じ写しと比べる。上の形や、固定した 3 行を死んだコードにして別の変数で照合し直す形、ステップの外で job や workflow 直下に `defaults`・`env`・`concurrency`・別の job を足す形や、`types`・`branches` を変える形も、これで赤になる(経路を写す方式では閉じなかった。Hayato-Isagawa/edu-law#401)。**`ci-summary.yml` を変えるときは、run は fixture を、それ以外(`workflows:` の列挙を含む)はテストの期待値を、コピーで直すこと。**YAML 側は `workflows:` の列挙が「`on:` に `pull_request` を
持つ workflow の `name:`」と過不足なく一致することも見る(PR 起動の workflow を足したのに列挙し忘れると、
その完了では再判定が走らない)。権限の置き場所・job と step の `if:`・notify の `if:` の式・通知ステップの env の値・`concurrency`
(workflow 直下の値と、job に置かないこと)・テストが走らせる本文が通知ステップの `run` と一致することは、字面ではなく
`yaml` でパースした結果で見る(`"permissions":` や `? permissions` のような等価な書き方を素通りさせない。#723 / #920)。
マージキーは使っていること自体を違反にする。
`workflows:` の列挙と、それと突き合わせる各 workflow のトリガー・`name:` もパース結果で読み(`triggerNames`)、`on:` が読めない形は落とす。
実ファイルでは違反 0 しか見えないので、規則ごとに発火することを fixture で確かめている。

3 つ目は `lychee-action` の `failIfEmpty`(既定 true)の経路。**lychee の終了コードを 0 のまま残して
action だけが exit 1 する**ので、`exit_code` だけを見ていると通知が skip され、`continue-on-error`
で job も緑になる＝週次チェックが恒久的に no-op になる。`steps.lychee.outcome` は
`continue-on-error` 適用**前**の結果なので、そこで拾っている。

`check-digest-articles.test.mjs` も同じ口。`npm run check:digest-articles`(ADR 0075)は、digest の frontmatter が
壊れて節や記事 id がビルドを通ったまま消える形(節の消失・記事データに無い id・本文への落ち込み・キーや id のコメントアウト・
値への吸い込み・行区切りに似た文字)を止める。**壊れても静かに壊れる**ので、一時ディレクトリに最小のリポを作って
検査ごとに 1 か所ずつ壊し、exit を見ている。

`mext-chukyo-twins.test.mjs` も同じ口。中教審は文科省の RSS を絞った派生ソースで、同じ資料が文科省の記事と対になる
(ADR 0077)。収集時に文科省側を落とす `dropMextTwinsOfChukyo` と、文科省の RSS を 1 回の収集で 1 度だけ取って
中教審と共有すること(`parseURL` を差し替えてネットワークに出ずに確かめる)、`fetch-news.ts` がその関数を
通していることを見る。同じソースの日付違いの出し直しはまとめない(落とさないことも見ている)。

`dependabot-auto-merge-workflow.test.mjs` も同じ口。`dependabot-auto-merge.yml` は major・判定できない更新・
0.x の本番依存の minor 更新を自動マージせず、理由を PR にコメントする(ADR 0078)。判定が自動マージ側に崩れても
人が見る側に崩れても何も赤くならないので、link-check と同じく `run:` を取り出して bash で走らせ、`gh` はスタブに
差し替える。グループ PR の 2 件目以降の依存、空や `v` 付きのバージョン、空の JSON(jq が何も出さず exit 0 になる)も見る。
`gh` の失敗(自動マージの有効化・コメントの取得と投稿)で job が落ちることと、push し直しても同じ理由のコメントは
1 PR に 1 度しか付かないこと(理由が変われば付け直す。照合するのは github-actions[bot] のコメントだけ)と、
同じ PR の run を PR 番号の `concurrency` で直列化していることも固定している。
job の `if:`(作成者・head のリポ・actor の 3 条件と、zizmor の `bot-conditions` を理由つきで抑止するコメント)は
`run:` の外なので行ごと固定する。判定ステップに `if:` が無いこと、どの job・ステップにも `continue-on-error` が
無いこと、`concurrency`(workflow 直下の値と job に置かないこと)・判定ステップの env の値・テストが走らせる
本文が判定ステップの `run` と一致することは、パース結果で見る(#920 / #940)。抑止は条件を書き換えても残るので、actor だけの判定に戻しても zizmor は何も出さない(1.31.1 で実測)。

`cf-purge-workflow.test.mjs` も同じ口。`cf-purge.yml` は Workers Builds の `build_outcome` を見て purge するかを決める。
case 文が知らない終端値は以前「待つ」に落ち、2026-10-23 に `terminated` のビルドを 10 分待って exit 0 で終わった
(job は緑、purge もせず)。`skipped` の後は置き換えた新しいビルドを追い、ビルドを確かめられないときは purge してから赤で
終わる(ADR 0081 / 0082)。`run:` を取り出して bash で走らせ、`curl`・`sleep`・`date` をスタブに、jq は実物に通して、
終端値ごとの exit と purge の有無、追う先の選び方、API のエラーの分け方、経過時間での期限、`timeout-minutes` が
期限を越えうる最大の時間より長いことを固定している。期限・間隔・回数はステップの `env` から読む。

`zizmor-workflow.test.mjs` も同じ口。`run:` を走らせず、`yaml` でパースした `zizmor.yml` を見る。zizmor-action に
渡すのが `advanced-security: false`・CI 用の空の設定(`rules: {}`)を指す `config:`・`collect: all` の 3 つだけである
こと、その設定を action の前の step で書くこと、トリガーが `pull_request`・週 1 回の `schedule`・`workflow_dispatch`
であること、マージキーを使っていないこと、そして workflow 全体が決まった形であること(`env` の `ZIZMOR_OFFLINE`・
`continue-on-error`・`if`・Checkout の中身も足せない)。どれが崩れても job は緑のまま検査だけが効かなくなる。
`uses:` は Dependabot が上げるので形だけを見る(同じ action の古い SHA への差し替えは通る)。

`pat-environment.test.mjs` も同じ口。`AUTO_COLLECT_PAT` は、deployment branch policy を `main` だけにした environment
`auto-collect` の secret に置く(ADR 0090)。`.github/workflows/` の全部の workflow に、PAT を参照する job は
この environment を持つこと、この environment を使う workflow は schedule と入力なしの `workflow_dispatch` でしか
起動しないこと、式の中で `secrets` を `.名前` 以外の形(添字・`toJSON(secrets)` など)で使わないこと、environment の
名前を式で書かないこと、reusable workflow を呼ばないことを当てる。secret の参照は、パースした値の中の `${{ }}` 式と `if:` の
値で見る(生のソースに当てると、yaml のエスケープや式の中の改行を見落とし、コメントを誤って拾う)。ブランチの規則が
照合するのは run の ref なので、main の ref で走るイベントからこの environment を使わせないことはこのテストで持つ。
判定が空振りしないことは書き方ごとの fixture で確かめる。

共通部分の `scripts/__tests__/workflow-yaml.mjs` には、手元の yaml と GitHub の runner で読みが食い違いうる
書き方を拾う `ambiguousYaml` もある(2026-11 に姉妹リポから写した)。拾うのは、行区切りに使われうる単独の CR・
U+0085・U+2028・U+2029、タブ・LF・CR 以外の制御文字(C0・DEL・C1。行区切りとして読まれる U+0085 を除くと、読みが食い違うのは NUL で、
ほかは workflow で使わないので一緒に落とす)、yaml のエラーと警告(未知のタグ・未知のディレクティブなど)、明示したタグ、`%YAML` と既定と違う
`%TAG` のディレクティブ、マップや列をキーにした形(`[x]: 1`)、文字列でないキー(null・数値・真偽値。runner はキーを
.NET の書式で文字列にしてから重複を判定するので、`null:` と `"":` のような組が食い違う)、エイリアスをキーにした形
(yaml はエイリアスのキーの重複を検出せず、runner はアンカーを拒むか、読み直したうえで重複として拒む)、キーの重複(runner は
大文字小文字を区別せずに重複を判定するので、大文字小文字をそろえて比べる)。どれも yaml が同じ値に読むと、
パース結果で比べる全体の固定(ci-summary・zizmor)を
素通りしうる(Hayato-Isagawa/edu-evidence#868。`runs-on: !foo ubuntu-latest` が素通りした。行区切りの文字は
zizmor では先に拾っていたが、ci-summary では素通りしていた)。GitHub 側で読みが変わって挙動が変わるかは、
actions/runner と YamlDotNet 5.3.0 のソースを読んで確かめただけで、実行はしていない。判定は `.github/workflows/` の全部の workflow に当て(テストが読む workflow
だけに当てると漏れる)、判定自体が no-op に落ちていないことは書き方ごとの fixture で確かめる。マージキーの判定
`mergeKeyPaths` も、書き方ごとの fixture で確かめる(`!!merge` のタグの条件は、yaml 2.9.1 では別の条件と重なって
いて単独では固定できない)。この 3 本のテストは `zizmor-workflow.test.mjs` の末尾にある。

`test:workflows` / `test:hooks` は `assert-test-files.mjs` / `assert-test-results.mjs` を通している。
`node --test` は「glob が 0 件」「中身が空」「全件 skip」のどれでも exit 0 で終わるので、守って
いるつもりのガードが no-op に落ちても気づけないため。

**下限の決め方は口ごとに違う。** `test:workflows` は実測ちょうど(余裕ゼロ)で、判定器に `--exact` を
渡しているので pass が下限より多くても落ちる(ADR 0083)。**テストを足したら下限も上げること**。
テストを足す PR が並ぶと、同じ下限の行の書き換えが squash で消えて下限が実測より低く残る(#944 / #946)。
このとき PR の CI は緑のまま通り、マージ後の main の `checks.yml` が赤になって気づく。
**赤の間に CI が走った PR(記事収集などの自動マージを含む)も必須チェックで止まり、下限を直しても自動では戻らない**
(re-run は古いマージ結果で走るので効かない)。下限を直す PR を出し、止まった PR は push し直すか close / reopen する(ADR 0083)。
判定器のこの分岐は `assert-test-results.test.mjs` が一時ディレクトリのテストで固定している。
`test:hooks` の下限は実数追随ではなく「1 ファイルを空にしても割る」境界値なので、
`--exact` を付けず、実測と離れていてよい。

## プロジェクト構造

- `src/content/digests/` — 週次ダイジェスト(Markdown コレクション、本サイトの主コンテンツ)
- `src/pages/` — index(トップ) / digest(一覧・詳細) / archive / categories / sources / search / about / changelog / 404 / og / rss.xml.ts / design-tokens.json.ts
- `src/layouts/Layout.astro` — 共通レイアウト(edu-evidence と統一のデザイントークン)
- `src/styles/global.css` — デザインシステム(edu-evidence から持ち込み、その後サイトごとに分かれた。ADR 0086)
- `public/_headers` — セキュリティヘッダー
- `docs/PRD.md` — v1.0 承認済みのプロダクト要件

## 姉妹サイトとの関係

- **edu-evidence.org**(本家): 戦略 74 本・コラム 31 本のストック型エビデンスポータル
- **news.edu-evidence.org**(本サイト): 日次の教育ニュース + 週次ダイジェスト(フロー型)

Layout / styles / OG 画像ユーティリティ / セキュリティヘッダーは edu-evidence からコピー持ち込み(ADR 0002。glossary.ts と remark-glossary.mjs は持ち込んでいない)。2026-11 の再評価で、別リポジトリのまま続けると決めた(ADR 0086)。

## 現状

Sprint 1〜4(基盤構築・RSS 自動収集パイプライン・フロント実装・週次ダイジェスト)は完了し、現在は週次ダイジェストの継続運用フェーズ。直近の作業状態は `.claude/state/active.md`、要件の経緯は `docs/PRD.md` を参照。

## 編集ポリシー(PRD §6 抜粋)

- 一次情報リンクを冒頭に必須配置
- タイトル改変なし(引用は原文のまま)
- 日次記事に編集者の意見は加えない
- 週次ダイジェストに限り論点整理を付与

**Bash での digest の書き換えは Edit の hook を通らない(ADR 0084)。** digest の frontmatter の保護値(`title` / `weekStart` /
`weekEnd` / `publishedAt` / 記事 id の並び / URL)と公開済みの号の `updatedAt` は、Edit / Write のとき
`pre-edit-frontmatter-immutable.cjs` が確認を出し、数値・URL の変化は `post-edit-roundtrip-spot-check.cjs` が
Claude に知らせる。ところが digest への書き込みは実際には Bash(`cp` / `sed > 新ファイル` / python)で行われていて、
この 2 本は働いていなかった(2026-11 の調査で直近 30 日の Edit / Write は 0 回)。`.claude/hooks/bash-frontmatter-guard.cjs`
が Bash の前後で同じ判定を当て、**事後に知らせる(止めない)**:

- Pre で全 worktree の digest の全文を控え、Post / PostToolUseFailure で変わった号に保護値の差・`updatedAt` の規則
  (控えにあった値が消えたときも)・roundtrip(変わった範囲どうしのトークンの差。Claude にだけ)を当てる。
  新しく置かれた号と、消えた公開済みの号は 1 行ずつ出す
- 公開済みかどうかと origin/main と同じ中身かどうかは、`git ls-tree origin/main` 1 回と blob の SHA-1 で決める。
  pull・`git checkout origin/main -- …` で origin/main と同じ中身になった号では `updatedAt` と roundtrip を出さない
- コマンド文字列で止める事前 ask は持たない(書くたびに確認が出て止まるため)。そのため `run_in_background` の Bash は
  照合が空振りし、その変化は以後どこにも出ない。並列の tool call・別セッション・git の切り替えによる変化も、
  その Bash の変化として出る(安全側の誤報)。同じ Bash の中で作った worktree の号の書き換えは出ない
- Edit 側の 2 本はユーザー環境のディスパッチャが sha256 で固定しているので触らず、定義を複製している。一致はテストが
  宣言の文字列・実データ全件・同じ表の入力で固定している。何が起きても exit 0(ディスパッチャ経由では exit 2 が全 Bash の停止になる)

## ビジュアルリグレッションテスト(VRT)

共有レイアウト・コンポーネント・`global.css` の改修による視覚回帰を、目視に頼らず差分画像で検出する仕組み(ADR 0060、edu-evidence ADR 0024 のミラー)。機能テスト(`e2e/`)とは別系統で併走する:

- **設定**: `playwright.vrt.config.ts`(`testDir: vrt/`、desktop 1280 / mobile 390 × light / dark の 4 projects(テーマは `colorScheme` のエミュレーションで与える。理由は同ファイルのコメント)、`threshold: 0` + `maxDiffPixels: 0`、`retries: 0`、アニメーション無効、port 4174)
- **閾値は実測で決めている**。同一ビルド同士の撮り比べは差分 0(閾値 0 で 24 件全通過 × 2 回)。
  一方 `h2` の `letter-spacing` を 0.06em 変える実験では、旧閾値 0.01 だと 24 件中 3 件しか
  落ちなかった(0.001 では 8 件)。**全画面撮影に対して 1% は緩すぎる**。
  その後 ADR 0068 で比率そのものをやめた — 許容量がページの長さに比例して長いページほど甘く、
  pixelmatch の既定 `threshold: 0.2` 未満の色差は比率を下げても数えられないため(edu-law の実測)
- **リトライは入れない**。差分が実測 0 なら、リトライは間欠的な問題を握り潰すだけになる
- **対象**: `vrt/targets.mjs` の 12 URL(トップ / ダイジェスト一覧・詳細 / アーカイブ一覧・詳細 / カテゴリ一覧・詳細 / ソース一覧・詳細 / about / 検索 / 404)を `vrt/pages.spec.ts` がフルページ撮影(`src/pages/` のテンプレート 13 本と 1 対 1)。テンプレートを追加したら代表 URL を 1 行追記する — 忘れると `test:workflows` が赤にする。ダーク断面は #655 で追加(それまで 1 枚も撮っていなかった)。**`/changelog` は入れない** — PR ごとに先頭へ 1 件増えるので、内容の追加だけで必ず差分が出て本当の崩れが埋もれる(理由は同ファイル冒頭。`.github/workflows/vrt.yml` の `paths` でも `!src/pages/changelog.astro` で除外している。ADR 0060 の対象列挙からの訂正は ADR 0068 の「ADR 0060 の訂正」の表)
- **ゲート**: `.github/workflows/vrt.yml` が `pull_request` の `paths` で描画に効くパスに限定起動する。記事データ・ダイジェストだけの PR では走らない(`workflow_dispatch` で手動実行可)。依存 bump(`package-lock.json`)では走るが、auto-merge は required しか待たないので、自動マージされる bump では事後の記録にしかならない(major と 0.x の本番依存の minor は人が見る。ADR 0078)。**列挙の正典は同ファイルで、ここには写さない** — 写すと片方だけが古くなる
- **比較方式(案A + コンテンツ中立)**: CI 内で main と PR を両方ビルドし、同一 Linux 環境で撮影・比較する。ベースライン PNG はコミットしない(`vrt/__screenshots__/` は gitignore)。システムフォント描画の macOS↔Linux 差を回避するため。
  **main 側は「main のコード × PR のコンテンツ」でビルドする**(`src/content` / `src/data` / `src/content.config.ts` を運ぶ)。記事の自動収集で一覧が伸びただけの赤を消すため(ADR 0068)。運ぶ素材の allowlist と degraded 経路は `scripts/__tests__/vrt-baseline.test.mjs` が固定している(`test:workflows` の口)
- **逃がし**: コンテンツ側の値の描画幅をわざと変えるときは、Actions から VRT を `workflow_dispatch` で `neutral: false` にして手動実行し、素の main ベースラインと撮り比べる
- **ローカル**: `npm run vrt` で現在の `dist` を撮影・比較できる。権威ある 2 ビルド差分は CI 側
- **required check 非対象**: `paths` で限定起動するため required には含めない(required にすると起動しなかった PR が塞がる)。マージ可否は編集者判断

## ホスティング

Cloudflare Workers の静的アセット配信(Workers Builds が GitHub main を監視して自動デプロイ)。
設定は `wrangler.jsonc`。2026-08-05 に Cloudflare Pages から移行した(edu-evidence ADR 0032)。
`public/_headers` のセキュリティヘッダーは Workers でもそのまま解釈される。
ドメイン: **news.edu-evidence.org**(edu-evidence.org のサブドメイン。Workers のカスタムドメイン)。
メール: Cloudflare Email Routing で `news@edu-evidence.org` を運営専用の Gmail に転送。

**Cloudflare のメールアドレス難読化は Workers では効かない**。Pages 配信時は `mailto:`
が `/cdn-cgi/l/email-protection#…` に置換されていたが、Workers では生のアドレスが出る。
不具合ではなく Scrape Shield の仕様で、受容すると決めている(edu-evidence ADR 0032)。

## コンテキスト管理

Claude Code とのセッションは context 圧縮 / `/clear` / セッション終了を跨ぐことがある。重要な決定と進行状態は会話ではなくファイルに残す方針:

- **主要な意思決定** → [`docs/decisions/`](docs/decisions/)(ADR、不変)
- **現在のセッションの作業状態** → `.claude/state/active.md`(生きたチェックポイント、git 追跡外)
- **運用方針の全体** → [`docs/context-management.md`](docs/context-management.md)

`.claude/hooks/pre-compact.sh` と `post-compact.sh` が圧縮時に active.md を dump / 再読込リマインダーを出すよう登録されている(`.claude/settings.json`)。
