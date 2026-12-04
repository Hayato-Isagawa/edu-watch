# Architecture Decision Records (ADR)

本ディレクトリは EduWatch JP の主要な意思決定の不変記録を集めたものです。なぜその決定に至ったか、どの選択肢が却下されたか、何が起きたら見直すかを時系列で残し、半年後・1 年後の自分や新しい貢献者が意思決定の背景を辿れるようにします。

## 運用方針

- 決定が確定したら新規 ADR を追加(連番 4 桁)
  - 番号は、`git fetch` の後に `git ls-tree origin/main docs/decisions/` と開いている ADR の PR を見てから決める(並行する PR が同じ番号を取り、後からマージした側を #55 で付け直したことがある) 先にほかの ADR が `main` に入ったら、マージの前に番号を取り直す。
- **決定そのものは改変しない。** 誤植修正・メタデータのバックフィル(`関連 PR: TBD` の解決など)・セキュリティ上の伏せ字・下記のリポジトリ外パスの伏せ字・下記の状態の追記は改変にあたらない。後続 ADR が本文の更新を決定事項として宣言することもある(0046 §決定(2) → 0040 §C-7)
- 決定を覆す(一部だけ上書きする場合を含む)ときは新規 ADR を起こし、**新旧どちらの状態にも上書き関係を書く**
  - **新 ADR**: `採用(NNNN を上書き)` / 一部なら `採用(NNNN の〈何を〉を上書き)`。範囲を具体に書く
  - **旧 ADR**: 新 ADR へのリンクを状態に書き足す(実例は 0034)。旧 ADR だけを開いた読者が古い手順に従わずに済むようにするため。**決定本文は変えない**
  - **状態の置き場所は 2 通りある。** 0037 / 0038 / 0054 / 0057 の 4 本は `## Status` 見出しの下、ほかは `- 状態:` 行。どちらでも同じことを書く
  - **`NNNN` は自リポの ADR を指す。** 姉妹リポを指すときは `edu-evidence ADR 0011` のようにリポ名を前置する(本文の慣行に合わせる)
  - **上書き関係が末尾の `## 更新` 節にしか書かれていないことがある。** そこに書いても、状態だけを見た読者には届かない。1 本が複数の ADR に上書きされている場合もあるので、気づいた時点で必要なぶんだけ状態に足してよい
  - **`## 更新` 節は上書き以外も記す。** 0046 のそれは「撤回トリガーに到達し 0057 D4 が実装した」記録で、0046 の決定は上書きされていない。**上書きでなくても相互参照は要る**(0046 の状態はその形)。状態に写す前に**新旧どちらの本文も引き直す**
- **ADR には `memory rule N` / `ルール N` という、リポジトリ外の個人メモを指す番号参照が残っている(直近では 0064)。** 番号そのものは第三者が辿れない。上の「改変にあたらない」に言い換えは含まれないので、既存の ADR に残った番号はそのままにする(参照の多くは同じ行か同じファイルの参照リストに規範の内容が併記してあり、番号を辿れなくても趣旨は読める)。**新規 ADR では番号で参照しない** — 規範の内容を本文に書き切るか、リポジトリ内の文書を指す
- **リポジトリ外の個人パス(運営者のホーム配下の計画メモ等)も第三者は辿れない。** 番号参照と違いパスは伏せ字にできるので、**ADR でも** `<運営者ローカルの計画メモ>` のような placeholder に置き換えてよい(上の「改変にあたらない」に含める)。**新規 ADR では最初から書かない**
- 対象: ブランド体系、技術選定、ソース選定、運用ポリシー、ガバナンス

## 対象外

- コードの実装方針 → コードコメント / PR 本文 / `docs/sprint-2-design.md`
- セッション中の作業状態 → `.claude/state/active.md`
- 日々のソース追加判断 → 当該 PR
- 個人の作業嗜好 → メモリ(リポジトリ外)

## 姉妹サイトとの整合

EduEvidence JP と共通の運営方針(植物モチーフブランド体系 / Node の LTS / 公開氏名 / 本体非営利 + SaaS 分離)は、edu-evidence の `docs/decisions/0001` `0002` `0004` `0005` `0046` `0047` を参照し、本リポジトリには edu-watch 固有の判断のみを置く。

## テンプレート

```markdown
# NNNN. タイトル

- 状態: 採用 / 採用(NNNN を上書き) / 撤回(NNNN で上書き) / 撤回(理由)
  (一部だけ上書きされた側は合成する。例: `採用 / 〈範囲〉は ADR NNNN で上書き`)
- 日付: YYYY-MM-DD
- 関連 PR: #N, #M

## 背景
## 検討した選択肢
## 決定
## 帰結
## 撤回 / 再検討の条件
```

詳細な運用方針は [`../context-management.md`](../context-management.md) を参照。

## 索引

- [0001. 双葉(cotyledon)非対称ロゴで芽吹きを表現](0001-cotyledon-asymmetric-logo.md)
- [0002. モノレポ化せず別リポジトリで運用](0002-separate-repository.md)
- [0003. 3 層ソース構成と日経除外](0003-three-tier-source-policy.md)
- [0004. Cloudflare ブロック対象ソース(OECD / EEF)の運用](0004-cloudflare-blocked-source-handling.md)
- [0005. X 統一運用と Email Routing 3 エイリアス](0005-x-unified-and-email-routing.md)
- [0006. vite major アップデートを Dependabot で ignore](0006-vite-major-pin.md)
- [0007. 第 2 層を大手紙の教育面から教育専門紙へ転換](0007-tier2-shift-to-specialty-press.md)
- [0008. 引用範囲遵守ポリシーと削除依頼窓口](0008-citation-scope-policy.md)
- [0009. fetch-news ワークフローを PR フロー化、cron を日次 2 回へ削減](0009-fetch-news-pr-flow-and-twice-daily.md)
- [0010. mergeDay は既存 id をスキップし collectedAt を初観測時刻で固定する](0010-dedupe-skip-existing-id.md)
- [0011. UI 状態はセマンティック属性(aria-* / data-*)で管理する](0011-semantic-attribute-state-management.md)
- [0012. NIER ソースを RSS から HTML スクレイピングへ切り替え](0012-nier-html-scraping.md)
- [0013. 日本教育新聞の会員限定記事を判別し、UI 上で予告する](0013-nikkyo-membership-detection.md)
- [0014. categorize ロジックの改善と既存記事の再カテゴライズ](0014-categorize-overhaul-and-recategorization.md)
- [0015. mext 教育スコープフィルタ導入と既存データのリンク切れ・重複クリーンアップ](0015-mext-education-scope-filter-and-data-cleanup.md)
- [0016. 直線 3px アクセントバーは角張ったリスト要素のみに適用する](0016-linear-accent-bar-scope.md)
- [0017. 週次ダイジェストに事実検証サブエージェント digest-fact-checker を導入する](0017-digest-fact-checker-agent.md)
- [0018. 対象読者を学校教員・教育関係者に統一する](0018-teacher-focused-audience.md)
- [0019. 対象読者の遡及適用とリセマム NG ワード再設計](0019-retroactive-audience-cleanup-and-resemom-filter.md)
- [0020. 削除した記事 ID の永続追跡 + 再取り込み防止](0020-persistent-article-denylist.md)
- [0021. nikkyo paywall 判別マーカーの OR 化と表現の正確化](0021-nikkyo-membership-detection-robustness.md)
- [0022. nikkyo paywall 後付け化への追従(再判定 cron)](0022-recheck-nikkyo-membership.md)
- [0023. ヒーロー領域を縦積みレイアウトに統一(edu-evidence ADR 0009 ミラー)](0023-stacked-hero-with-large-h1.md)
- [0024. ADR 0019 取りこぼしの予防的封じ込め](0024-residual-resemom-cleanup.md)
- [0025. 本文フォントはシステムフォントスタックに統一し Web フォントを廃止する](0025-system-font-stack-no-webfont.md)
- [0026. ダークモードはシステム追従デフォルト + 手動切替トグル(`data-theme` 属性)で提供する](0026-dark-mode-data-theme-with-system-default.md)
- [0027. 投稿系ページ(ダイジェスト)のメタ配置を姉妹サイトで統一する](0027-posts-meta-layout-unified.md)
- [0028. ダークモードのトークン値を可読性重視に再調整する](0028-dark-mode-readability-tuning.md)
- [0029. 本文タイポグラフィを可読性重視にチューニングする](0029-prose-typography-readability-tuning.md)
- [0030. ダーク本文 ink を react.dev の gray-15(`#D0D3DC`)に再微調整する](0030-ink-token-react-dev-gray-15.md)
- [0031. ダイジェスト個別ページに動的 OG 画像生成を導入(フォントは同梱)](0031-og-image-dynamic-with-bundled-font.md)
- [0032. 静的 default OG 画像を整備し、個別 OG を持たないページのフォールバックとする](0032-static-default-og-image.md)
- [0033. ダイジェスト markdown に textlint 日本語校正を導入する(姉妹サイト構成のミラー)](0033-textlint-japanese-linting.md)
- [0034. OG 画像キャッシュ更新ポリシー(姉妹サイト ADR の edu-watch 適用)](0034-og-cache-refresh-policy.md)
- [0035. kyodo を Tier 1/2 自動収集から Tier 3 参考のみへ降格](0035-kyodo-tier3-demotion.md)
- [0036. Tier 1 採用基準の緩和と OECD 公式ブログ feed の Tier 1 採用](0036-tier1-source-criteria-expansion.md)
- [0037. 木の部位体系 5 サイト拡張を edu-watch にミラーする](0037-mirror-tree-system-5-sites.md)
- [0038. 本番 HTTP ステータス監視ワークフローの追加](0038-prod-http-status-monitor.md)(撤回)
- [0039. kkn / resemom のノイズフィルター強化](0039-source-noise-filters-kkn-resemom.md)
- [0040. AI 補助 PDF 要約と編集者最終監修の運用](0040-ai-assisted-summary-with-editor-supervision.md)(撤回)
- [0041. Dependabot patch/minor 自動マージ運用と main ブランチ保護](0041-dependabot-auto-merge-policy.md)
- [0042. fetch-news の token を Fine-grained PAT に切り替えて auto-collect PR の required CI を発火させる](0042-fetch-news-token-elevation.md)
- [0043. fetch-news の JST 18:00 cron を JST 19:30 へ微調整(GitHub Actions ピーク帯遅延緩和)](0043-fetch-news-cron-jst-1930-shift.md)
- [0044. fetch-news の PAT 失効を週次 cron で事前検知(silent fail 構造への防御)](0044-fetch-news-pat-expiry-monitoring.md)
- [0045. fact-check retry の入力ソースを LLM map summary から raw chunk text へ切替](0045-retry-input-source-switch-to-raw-chunk.md)(撤回)
- [0046. retry input source のデフォルトを raw chunk text 化(ADR 0040 §C-7 Phase 2 正式採用)](0046-promote-raw-chunk-retry-to-phase-2.md)(撤回)
- [0047. digest sections に articleIds: string[] を採用し、N 記事 1 統合コメントを既定構造とする](0047-digest-sections-multi-article.md)
- [0048. digest 本文(`<Content />`)を撤回し summary 単一化する](0048-digest-drop-content-body.md)
- [0049. recheck-nikkyo-membership の token を Fine-grained PAT に切り替えて再判定 PR の required CI を発火させる](0049-recheck-nikkyo-token-elevation.md)
- [0050. W-1 AI 要約パイプライン MVP(registry 駆動 + per-chunk raw retry + pattern hardening)](0050-w1-ai-summary-mvp.md)(撤回)
- [0051. リセマム include 方式 教員視点キーワードフィルター(NG_PATTERNS との AND ゲート)](0051-resemom-include-keyword-filter.md)
- [0052. e2e workflow に Playwright ブラウザキャッシュを導入](0052-e2e-playwright-browser-cache.md)
- [0053. EDUCATION_PATTERNS 拡充: 情報モラル / ネットパトロール / キャリア教育](0053-edu-patterns-info-moral-career.md)
- [0054. W-2 strict recovery judgment for LLM hallucination detection (with rawChunkSources page-marker lookup fix)](0054-w2-strict-recovery-judgment.md)(撤回)
- [0055. リンクチェックから kknews.co.jp を除外する](0055-exclude-kknews-from-link-check.md)
- [0056. リンクチェックから MEXT 採用公告（非常勤職員）を除外する](0056-exclude-mext-recruitment-from-link-check.md)
- [0057. AI summary honesty gate（canonical 限定の公開可否ゲート・strict 降格・retry 循環回収遮断）](0057-ai-summary-honest-gate.md)(撤回)
- [0058. changelog の文体(敬体)と粒度をファミリー統一する(edu-law ADR 0022 ミラー)](0058-unify-changelog-register-and-granularity.md)
- [0059. ダイジェストの関連リンクを姉妹サイト横断(evi + law)へ拡張する](0059-digest-related-links-cross-family.md)
- [0060. ビジュアルリグレッションテスト(VRT)を視覚変更 PR に限定して導入する(edu-evidence ADR 0024 ミラー)](0060-visual-regression-testing.md)
- [0061. W-1 推論ホストで Flash Attention を有効化(gemma3:12b の CPU 退避解消)](0061-w1-ollama-flash-attention.md)(撤回)
- [0062. Cloudflare Web Analytics を手動スニペット方式で導入し CSP を最小限緩和する(edu-evidence ADR 0026 ミラー)](0062-web-analytics-beacon-and-csp.md)
- [0063. Astro 7 へ移行し XSS advisory 3 件を解消する(edu-evidence ADR 0027 ミラー・edu-watch 差分あり)](0063-astro-7-migration.md)
- [0064. 公開後の訂正を changelog で可視化し、書き換えた文の再照合を後段検証ゲートに加える](0064-post-publication-correction-policy.md)
- [0065. bot PR の滞留を検知する。監視の起点はラベルに置き、全 job に timeout を宣言する](0065-bot-pr-stall-detection.md)
- [0066. リンクチェックで kyoiku-press.com だけレート制限を掛ける](0066-link-check-host-backoff.md)
- [0067. 動的 OG のキャッシュバスティングを単一の版数定数で行う](0067-og-cache-version-source.md)
- [0068. VRT のベースラインを「main のコード × PR のコンテンツ」で撮り、判定を `threshold: 0` にする](0068-content-neutral-vrt-baseline-and-exact-threshold.md)
- [0069. lint と整形に oxlint / oxfmt を採用する(edu-evidence ADR 0037 ミラー)](0069-oxlint-and-oxfmt.md)
- [0070. 印刷スタイルを global.css の 1 ブロックで提供する(edu-law ADR 0029 ミラー)](0070-print-stylesheet.md)
- [0071. Organization JSON-LD に姉妹サイトの関係を書かず、digest の更新日を `updatedAt` で持つ](0071-jsonld-no-sister-relation-and-digest-updated-at.md)
- [0072. AI 補助 PDF 要約の運用を休止する](0072-pause-ai-summary.md)(撤回)
- [0073. AI 補助 PDF 要約を撤去する](0073-remove-ai-summary.md)
- [0074. 使われなくなった `experiments/` の除外設定を撤去する](0074-drop-experiments-ignore.md)
- [0075. digest の frontmatter の壊れを、スキーマと CI の中身検査で止める](0075-digest-structure-check.md)
- [0076. 原典が出ないまま持ち越した claim を直すとき、changelog 行の書き方を読み替える](0076-correction-line-without-source.md)
- [0077. 中教審と同じ URL の文科省記事を落とし、中教審の 1 件にする](0077-drop-mext-twins-of-chukyo.md)
- [0078. 0.x の本番依存の minor 更新を自動マージから外し、OG の描画を E2E で検査する](0078-hold-zero-major-production-deps-and-og-render-check.md)
- [0079. bot の収集と push を別 job に分け、PAT を依存のコードから隔てる](0079-split-bot-collect-and-push-jobs.md)
- [0080. cf-purge は、ビルドが本番に出なかったときに赤で終わる](0080-cf-purge-terminal-build-outcomes.md)
- [0081. cf-purge は、置き換えた新しいビルドを追い、確かめられないときは purge して赤で終わる](0081-cf-purge-follow-superseding-build.md)
- [0082. cf-purge は 429 の待ちに下限を付け、429 のまま期限に届いたら purge して赤で終わる](0082-cf-purge-rate-limit-floor-and-deadline.md)
- [0083. test:workflows は pass が下限とちょうど一致しないと落とす](0083-test-workflows-exact-bound.md)
- [0084. digest を Bash で書き換えたときは、事後に知らせて止めない](0084-bash-digest-guard-notify-after.md)
- [0085. PR の Actions が全部成功したときだけ、PR に 1 回だけ通知する(ci-summary・追認記録。edu-law ADR 0036 ミラー)](0085-ci-summary-notify-once-on-success.md)
- [0086. 別リポジトリとコピー持ち込みを続け、CI の共有は別に検討する(ADR 0002 の半年後の再評価)](0086-reevaluate-separate-repositories.md)
- [0087. CI は共有せずコピーのまま、ファミリーの workflow のずれを自動で見つける](0087-detect-ci-drift-instead-of-sharing.md)
- [0088. 本文のリンクは平常時も下線で示す(edu-evidence ADR 0049 ミラー)](0088-underline-body-links.md)
- [0089. テーマの切替で OS と同じ色へ戻したら、OS の設定に従う状態へ戻す](0089-theme-follows-os-again.md)
- [0090. AUTO_COLLECT_PAT を main だけに絞った environment に移し、既定ブランチ以外の run から PAT を外す](0090-move-auto-collect-pat-to-main-only-environment.md)
