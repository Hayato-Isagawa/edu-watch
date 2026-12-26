# EduWatch JP

学校教員・教育関係者向けに、教育ニュースを一次情報から追う姉妹サイト(news.edu-evidence.org)。Astro 7 + React 19 + Tailwind 4 + TypeScript。

対象読者は ADR 0018 で「学校教員・教育関係者」に統一済み。保護者向けの私的関心(中学受験・習い事ランキング・幼児教育のおすすめ等)は対象外、保護者向け一次情報でも教員視点で関連するもの(家庭との連携・情報モラル指導・経済格差と学習機会など)は採用する。

- **サイト名・ブランド名**: EduWatch JP
- **リポジトリ / 技術名**: edu-watch

## ブランド

モチーフ(左右非対称の双葉)・アクセント色(ディープネイビー `#1e4a6e`)・wordmark・ロゴの実装の規約は [`docs/BRAND.md`](docs/BRAND.md)、双葉の構図の理由は ADR 0001。ロゴの色は、SVG でなく呼び出し側の `color:` / `text-` クラスで変える。

## 環境

Node.js は `.tool-versions` で固定。[mise](https://mise.jdx.dev/) 前提。Node の下限は `package.json` の `engines.node`。

```bash
mise install               # .tool-versions の Node を導入
npm ci                     # 依存復元
npm run prepare            # Git フックを有効化(clone ごとに 1 回。.npmrc の ignore-scripts=true で npm ci は prepare を走らせない)
npm run dev                # 開発サーバー(localhost:4323。ファミリー各リポで固定・4321 は未設定プロジェクト用に空けている)
npm run build              # 本番ビルド
npm run lint               # oxlint(correctness ルール。warning でも止める。.astro は frontmatter と <script> を見る)
npm run format             # oxfmt で整形(.ts/.js/.json 等。.astro / .md / .yml / .css / .html / wrangler.jsonc / src/data/articles は対象外。ADR 0069)
npm run format:check       # 同上の差分検査(CI はこちら)
npm run check              # Astro 型チェック
npm run check:all          # 手元用の一括実行。build・E2E・VRT は含まない
npm run test:e2e           # Playwright E2E テスト(先に build が要る)
npm run vrt                # ビジュアルリグレッションテスト(現 dist を撮影・比較。権威ある比較は CI、後述)
npm run test:workflows     # workflow の判定・配線、VRT の配線、digest の中身検査、収集時の重複排除などの回帰テスト(下限つき・check:all に含む)
npm run test:hooks         # .claude/hooks/ の回帰テスト(下限つき)
```

**Node の版、`package.json` の `packageManager`、Workers Builds の設定(ビルド変数・Worker Previews への切り替え)を変えるときは、先に [`docs/node-upgrade.md`](docs/node-upgrade.md) を読む。** Cloudflare のビルドの版は `.tool-versions` では決まらず、ビルド変数 `NODE_VERSION` で決まる。順序を誤ると本番のビルドが落ちうる。版上げの途中には、手で `main` に入れない期間がある(ほかの PR も同じ。期間は同じ文書)。

### workflow・検査・テストを変えるとき

- workflow は、壊れても job が緑のまま、通知・purge・検査だけが消えるものが多い。変える前に、対応する `scripts/__tests__/*.test.mjs` のコメントを読む(何を固定しているか、素通りする形は何かが書いてある)
- workflow のテストの多くは、`run:` をワークフローから取り出して走らせる。数値や条件をテストに書き写さない(例外は各テストのコメントにある)
- `ci-summary.yml` を変えるときは、`run:` は `scripts/__tests__/fixtures/ci-summary/notify-run.sh` を、それ以外(`workflows:` の列挙を含む)はテストの期待値を、コピーで直す
- workflow の権限・`id`・`if:`・`continue-on-error` などの判定を足すときは、字面でなく、共通部分 `scripts/__tests__/workflow-yaml.mjs` でパースした結果で見る(`ambiguousYaml` は 2026-11 に姉妹リポから写した)。足した判定は、発火することを fixture で確かめる。例外は Dependabot の自動マージの job の `if:` で、パースすると zizmor の抑止コメントが見えなくなるので、行ごと固定したままにする
- `node --test` の口は、`assert-test-files.mjs` と `assert-test-results.mjs` を通す。通さないと、0 件・空・全件 skip でも緑になる
- `AUTO_COLLECT_PAT` は、リポジトリの secret でなく、`main` だけに絞った environment `auto-collect` の secret に置く(ADR 0090)
- `test:workflows` にテストを足したら、`package.json` の下限も上げる(実測ちょうど)。テストを足す PR が並ぶと、PR の CI は緑のまま、マージ後の `main` が赤になることがある。その間に止まった PR は、下限を直しても自動では戻らない。直し方は ADR 0083
- `test:hooks` の下限は「1 ファイルを空にしても割る」境界値で、実測と離れていてよい。`--exact` は付けない(ADR 0083)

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
- **週次ダイジェストを作る・直すときは、先に [`docs/digest-workflow.md`](docs/digest-workflow.md) を読む。** 論点と本文は編集者が書き、Claude は事実の調査と清書をする。PR の前に通すゲートも同じ文書にある

**Bash での digest の書き換えは、止まらない。事後に知らされるだけ(ADR 0084)。**

| 変化 | Edit | Write | Bash |
|---|---|---|---|
| 保護値(`title` / `weekStart` / `weekEnd` / `publishedAt` / 記事 id の並び / frontmatter の URL) | 確認が出る | 確認が出る | 事後に Claude とユーザーに出る |
| 公開済みの号を変えたのに、`updatedAt` を更新していない・値が誤っている(ADR 0071) | 確認が出る | 確認が出る | 事後に Claude とユーザーに出る |
| 本文の URL | 確認が出る | どこにも出ない | 事後に Claude にだけ出る |
| そのほかの 2 桁以上の数値 | 事後に Claude にだけ出る | どこにも出ない | 事後に Claude にだけ出る |

- 表の「本文の URL」と「数値」は、変わった範囲の文字の並びから拾う近似で、書き換え方によってはどこにも出ない(例: Edit で「35 件」の「5 件」だけを「6 件」に変える)
- 表の `updatedAt` の行も、`updatedAt` がすでに今日の日付の号では、確認や知らせが出ないことがある(例: `updatedAt` の行を消す、Edit で値の一部だけを変える)
- `run_in_background` の Bash では照合が空振りし、その変化は以後どこにも出ない。同じ Bash の中で作った worktree の号の書き換えも出ない
- 並列の tool call・別セッション・git の切り替えによる変化も、その Bash の変化として出る(安全側の誤報)。ただし、origin/main と同じ中身になった号で出るのは、保護値の差だけ
- Edit 側の 2 本(`pre-edit-frontmatter-immutable.cjs` と `post-edit-roundtrip-spot-check.cjs`)は触らない。ユーザー環境のディスパッチャが sha256 で固定している。定義は `bash-frontmatter-guard.cjs` に複製してある。こちらも固定されていて、変えると、固定し直すまで、ディスパッチャ経由の Bash の照合が走らない

## ビジュアルリグレッションテスト(VRT)

`.github/workflows/vrt.yml` が main と PR を両方ビルドし、同じ Linux 環境で撮り比べる(ADR 0060 / 0068)。`npm run vrt` は手元の `dist` を撮るだけで、権威ある比較は CI 側。

- 描画に効くパスに触れた PR でだけ起動する。記事データ・ダイジェストだけの PR では走らない。パスの列挙は `vrt.yml` にあり、ここには写さない
- required check には含めない(含めると、起動しなかった PR が塞がる)。マージ可否は編集者が判断する。自動マージされる依存の更新では、結果は事後の記録にしかならない(ADR 0078)
- ベースラインの PNG はコミットしない
- テンプレートを足したら、`vrt/targets.mjs` に代表 URL を 1 行足す。`/changelog` は入れない(理由は同ファイルの冒頭)
- ベースラインは「main のコード × PR のコンテンツ」で撮る。コンテンツ側の値の**描画幅**をわざと変えるときは、Actions から VRT を `workflow_dispatch` で `neutral: false` にして手動実行する
- 閾値を緩めない(ADR 0068)・リトライを入れない(理由は `playwright.vrt.config.ts`)
- `vrt/pages.spec.ts` に、`toHaveScreenshot` の引数の上書き・実行時の `test.skip`・`emulateMedia` を足さず、`shotOptions` の import 元も差し替えない。比較が効かなくなっても、検査は赤にならない(理由は同ファイルの冒頭)

## ホスティング

Cloudflare Workers の静的アセット配信(Workers Builds が GitHub main を監視して自動デプロイ)。
設定は `wrangler.jsonc`。2026-08-05 に Cloudflare Pages から移行した(edu-evidence ADR 0032)。
`public/_headers` のセキュリティヘッダーは Workers でもそのまま解釈される。
ドメイン: **news.edu-evidence.org**(edu-evidence.org のサブドメイン。Workers のカスタムドメイン)。
メール: Cloudflare Email Routing で `news@edu-evidence.org` を運営専用の Gmail に転送。

`mailto:` が生のアドレスで出るのは不具合ではなく、受容すると決めている(Workers では Cloudflare のメールアドレス難読化が効かない。edu-evidence ADR 0032)。

## コンテキスト管理

Claude Code とのセッションは context 圧縮 / `/clear` / セッション終了を跨ぐことがある。重要な決定と進行状態は会話ではなくファイルに残す方針:

- **主要な意思決定** → [`docs/decisions/`](docs/decisions/)(ADR、不変)
- **現在のセッションの作業状態** → `.claude/state/active.md`(生きたチェックポイント、git 追跡外)
- **運用方針の全体** → [`docs/context-management.md`](docs/context-management.md)

圧縮の前に `.claude/hooks/pre-compact.sh` が active.md の先頭を要約への指示として渡す。圧縮の後の `post-compact.sh` の出力は、自動の圧縮では Claude に届かない。圧縮の後は、自動でも手動でも、自分で active.md の先頭の「直近の状態」を読む。
