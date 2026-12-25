# Node.js の版の上げ方

**Node の版を上げるときは、Cloudflare 側のビルド変数 `NODE_VERSION` も同じ値に上げる。** Workers Builds は `.tool-versions` を読むが、その版ではビルドしない(2026-11-12 実測: 24.22.2 を指定しても既定の 24.22.1 で走った)。ビルドの版を決めるのは Worker `edu-watch` の `NODE_VERSION` で、`.node-version` より優先される(2026-11-13 実測: `.node-version` に 26.13.1 を置いても `NODE_VERSION` の 24.22.3 で走った)。ビルド変数は本番(`main`)とプレビュー(それ以外のブランチ)で別々に持つ。変えたら Cloudflare の API `GET /accounts/{account_id}/builds/workers/{Worker のタグ}` を読み、`production_settings.environment_variables` と `previews_base_config.environment_variables` の両方で `NODE_VERSION` が新しい版になったことを確かめる(2026-12-11 時点で Worker `edu-watch` は `previews_enabled: false`。Worker Previews に切り替えたら、この確かめ方が当てはまるかを実測してから、この段落を直す)。出たばかりの版は、Workers Builds のツールのインストール段階でビルドが落ちる(2026-11 の 24.22.3 は通るまで 1 日以上かかった)。Workers Builds の npm は `package.json` の `packageManager` でしか変わらず、無ければ既定の 10.9.2 になる。新しい Node に同梱の npm の版(nodejs.org の `dist/index.json` の `npm` 欄)に合わせる(edu-evidence ADR 0046 / 0047)。このため次の順で上げる。

1. ダッシュボードで `NODE_VERSION` を新しい版にし、上の API で本番とプレビューの両方の値を確かめる
2. `.tool-versions` と、`package.json` の `packageManager` を上げる PR を出し、プレビュービルドのログの `Detected the following tools from environment:` に `nodejs@<新しい版>` と `npm@<同梱の版>` が出て、成功するのを確かめる。プレビュービルドが落ちたら(段は問わない)、または版上げをやめたら(PR を出す前でも後でも)、`NODE_VERSION` を元の版に戻し、上の API で両方の値が元の版に戻ったことを確かめる。ビルドが取り消された・走らなかった・出た版が違うときは、その場でビルドをやり直して確かめるか、同じく戻す。インストールの段で落ちたなら、戻したうえで、時間を置いて手順 1 からやり直す
3. CI も通ったら PR をマージする

手順 1 から手順 2 の確認までの間に `main` へ入った変更(Dependabot と、fetch-news・recheck-nikkyo-membership の workflow の自動マージを含む)は、そのビルドも新しい版で走り、入らない版なら落ちる(デプロイのコマンドまで進まないので、配信は前のビルドのまま残る)。この間は手で `main` に入れない。
