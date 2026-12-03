# 0090. AUTO_COLLECT_PAT を main だけに絞った environment に移し、既定ブランチ以外の run から PAT を外す

- 状態: 採用(0042 のうち、PAT をリポジトリの secret に置く部分と、`Workflows` の権限を付ける部分を上書き)
- 日付: 2026-12-03
- 関連 PR: TBD
- 関連 ADR: [`ADR 0042`](0042-fetch-news-token-elevation.md) / [`ADR 0044`](0044-fetch-news-pat-expiry-monitoring.md) / [`ADR 0049`](0049-recheck-nikkyo-token-elevation.md) / [`ADR 0079`](0079-split-bot-collect-and-push-jobs.md)

## 背景

`fetch-news.yml` と `recheck-nikkyo-membership.yml` の publish job は、checkout した ref から枝を切り、`--base main` で PR を作って auto-merge を有効にする。schedule の run は main で走るが、`workflow_dispatch` は任意の ref を指定でき、その ref にある版の workflow を走らせる。main 以外の ref で起こすと、その枝と main の差分ごと PR になり、required check が通れば main に入りうる(試していない)。

workflow の中で `github.ref` を検査しても防げない。検査を足す前の版が残る枝を指定して起こせば、検査の無い版が走る。

## 決定

- `AUTO_COLLECT_PAT` を environment `auto-collect` の secret に置き、リポジトリの secret から消す。environment の deployment branch policy は branch 型の `main` だけにし、管理者のバイパスは外す
- PAT を使う 3 つの job(fetch-news と recheck の publish、pat-expiry-check の check)に `environment: auto-collect` を指定する
- 発行し直す PAT には `Workflows` の権限を付けない(`Contents` / `Pull requests` / `Issues` の Read and write と、必須の `Metadata` だけ)。publish が push するのはデータの JSON だけで、0042 が付けた理由は「将来のメンテ運用余地」だった。漏れたときに workflow を書き換えられる権限は残さない。無くても push と PR 作成が通るかは試していないので、マージ後に最初に publish が動いた回で確かめる。足りなければ PAT の権限を編集して足す
- `scripts/__tests__/pat-environment.test.mjs` が、次を固定する
  - PAT を参照する job はすべてこの environment を持つ
  - この environment を持つ workflow は、schedule と入力なしの workflow_dispatch でしか起動しない
  - どの workflow も、式の中で `secrets` を名前で拾えない形(添字・`toJSON(secrets)` など)で使わず、environment の名前を式で書かない
  - どの workflow も、reusable workflow を呼ばない(呼んだ先で environment を名乗れるため)

main 以外の ref の run は、environment を指定した版ならブランチの規則で job が止まり、指定していない古い版なら environment の secret を読めない。どちらでも PAT に届かない。ブランチの規則が照合するのは run の `GITHUB_REF` なので、main の ref で走るイベント(`pull_request_target`・`workflow_run` など)からこの environment を使わせないことを、テストの側で持つ。

## 検討した選択肢

- **workflow の中で `github.ref` を検査する(却下)**: 上の背景のとおり、検査の無い版が残る枝から起こされると効かない
- **`environment` に `deployment: false` を付けて deployment の記録を作らない(見送り)**: その形でブランチの規則が効くかを確かめていない。確かめたら再検討する
- **GitHub App に切り替える(見送り)**: 0042 / 0044 で見送った理由(初期設定の重さ)は変わらない。置き場所の問題は App のキーにも同じく残る

## 帰結

- environment を指定した job は、run ごとに deployment の記録を作る(リポジトリの Deployments に並ぶ)
- 移すときは PAT を発行し直し、移し終えたら旧 PAT を revoke する。旧 PAT は、main 以外の run に渡りえた期間の値なので残さない
- 移す順序: environment を作り、ブランチの規則と secret を入れ、管理者のバイパスを外す → 本 ADR の PR をマージ → environment に secret があることを読み取りの API で確かめ、main で `pat-expiry-check` が通ることを確かめる → リポジトリの secret を消す → main でもう一度 `pat-expiry-check` を起こして通ることを確かめる → 旧 PAT を revoke。environment に同じ名前の secret が無いと job はリポジトリの secret を読むので、main の確認だけでは environment 側の入れ忘れが見えない。リポジトリの secret を先に消すと、environment に secret を入れ忘れていた場合に定時収集が落ちる。environment の値そのものが誤っていた場合は、同じ名前なら environment の値が勝つので、マージの後の定時収集から落ちうる(マージ前に main 限定の environment の値を確かめる手段は無いので、マージの直後に main で `pat-expiry-check` を起こして確かめる)
- 再登録は `gh secret set AUTO_COLLECT_PAT --env auto-collect -R Hayato-Isagawa/edu-watch`。`pat-expiry-check.yml` の Issue の復旧手順も直した
- secret が消えたかの確認先は `repos/Hayato-Isagawa/edu-watch/environments/auto-collect/secrets` になる。0044 の背景のように `actions/secrets`(リポジトリの secret)の一覧で `AUTO_COLLECT_PAT` の有無を見る診断は、移行後は常に「無い」になるので使えない
- environment の規則は、リポジトリの管理者が設定画面から変えられる。この決定が防ぐのは、既定ブランチ以外の ref で workflow を起こすことまで

## 撤回 / 再検討の条件

- `deployment: false` でもブランチの規則が効くと確かめられたら、deployment の記録を作らない形に変えるかを再検討する
- PAT をやめて GitHub App などに移すときは、置き場所を同じ規則で決め直す

## 検証

- マージ前: environment を作った後、PR の枝を ref にして `pat-expiry-check` を起こし、ブランチの規則で job が止まることを確かめる。あわせて、読み取りの API で environment を引き、`deployment_branch_policy` と `deployment-branch-policies` の規則が branch 型の `main` 1 件であること、`can_admins_bypass` が false であることを確かめる
- マージ後: environment の secret に `AUTO_COLLECT_PAT` があることを読み取りの API で確かめ、main で `pat-expiry-check` を起こして通ること。リポジトリの secret を消した後、main でもう一度 `pat-expiry-check` が通ることと、environment を指定していない古い版が残る枝で `pat-expiry-check` を起こしてトークンが空で落ちること。次の定時収集で、新着があった回の publish が通ること(`Workflows` の権限なしで push と PR 作成が通ることの確認を兼ねる)
