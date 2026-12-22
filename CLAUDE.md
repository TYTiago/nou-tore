# nou-tore（脳トレサイト）

作業療法（OT）のリハビリで使う、高齢の患者さん向けの脳トレ Web サイト。
利用者はタブレット操作に不慣れな方を含む高齢の患者さんで、セラピストが横で操作を補助することもある。
端末は Android のタブレット・スマートフォンの Chrome。縦向き・横向きのどちらでも使う。基準の端末は横向きのタブレット（約 21cm × 14cm、CSS 上 1024×768〜1280×800 程度。Chrome で開くと、上のヘッダー約 2.7cm の分だけ必ず低くなり、使えるのは約 21cm × 11.3cm（CSS 上 960×517〜1280×689 程度））で、ここでは 1 問を 1 画面に収める（ほかの端末では収まらないときだけ画面全体をスクロール。`docs/requirements/responsive-layout.md`）。アカウント・DB・サーバー処理なしの静的サイト。

## 技術スタック

- TypeScript（strict）/ Vue 3（Composition API・`<script setup lang="ts">`）/ Vite
- Vue Router（ハッシュモード `createWebHashHistory`）/ Pinia
- 成績の保存：`sessionStorage`（タブを閉じると消える）
- Vitest（ゲームの判定ロジック中心）/ ESLint + Prettier
- vite-plugin-pwa / GitHub Pages（GitHub Actions で自動公開、`base: '/nou-tore/'`）

## よく使うコマンド

```bash
npm run dev         # 開発サーバー
npm run build       # 本番ビルド
npm run preview     # ビルド結果の確認
npm run test        # テスト（Vitest、1回実行。監視モードは test:watch）
npm run lint        # oxlint + ESLint（自動修正は lint:fix）
npm run format      # Prettier
npm run type-check  # 型チェック（vue-tsc）
```

## ディレクトリ構成

```
src/
├── assets/styles/   # デザイントークン（CSS 変数）・共通スタイル
├── components/      # 共通部品（大きいボタン・問題の枠・確認ダイアログ・正誤表示）
├── composables/     # 再利用ロジック（useXxx）
├── games/           # ゲームごとのフォルダ（src/games/<ゲームID>/）と登録一覧（index.ts）
├── router/          # ルーティング
├── stores/          # Pinia（今日の成果など）
├── types/           # 共通の型
├── utils/           # UI に依存しない共通の純粋関数（乱数など）
└── views/           # 共通画面（トップ・レベル選択・出題数選択・結果・今日の成果）
docs/
├── requirements/    # 要件書（00-overview.md が全体要件）
├── design/          # 設計書
└── licenses.md      # 素材の出典とライセンス
.claude/
├── rules/           # コーディングルール（自動で読み込まれる）
├── skills/          # スラッシュコマンドと手順書
└── agents/          # サブエージェント
```

## コーディングルール

`.claude/rules/` に分けてあり、自動で読み込まれる。

- `typescript.md` — 型・純粋関数・乱数の差し替え・命名
- `vue.md` — コンポーネントの書き方・共通部品の利用
- `elderly-ui.md` — 高齢者向け UI のルール（**すべての画面で必須**）
- `testing.md` — テストの書き方
- `git.md` — コミットの前の確認（コミットしてはいけないものを対象から外す）

## 開発の流れ

機能ごとに **要件書 → 設計書 → 実装** の順で進める。前の段階の文書がない状態で次へ進まない。

1. `/requirements <機能名>` — 対話で要件を整理し `docs/requirements/<機能名>.md` を作る（コードは書かない）
2. `/design <機能名>` — 要件書から `docs/design/<機能名>.md` を作る（コードは書かない）
3. `/implement <機能名>` — 設計書どおりに実装し、レビューまで行う

ゲームの追加は `add-game` スキル、問題データ作りは `problem-data` スキル、画面のチェックは `elderly-ui-check` スキルの手順に従う。

## 守るべき制約

- **個人情報を一切扱わない**：患者さんの名前・ID・病院名・写真などをコード・データ・リポジトリに入れない
- **問題データは自作または自動生成**：市販のドリル・書籍・プリントの問題や単語リストを写さない
- **画像・フォント・効果音**は自作か商用利用可能なライセンスの素材のみ。出典とライセンスを `docs/licenses.md` に記録する
- **医療的な効果をうたわない**：「認知症予防」「治る」などは使わず「脳トレ・リハビリの補助」と表現する
- `v-html` は使わない
- API キーや秘密情報をコードに書かない
- `index.html` に `<meta name="robots" content="noindex">` を入れておく
- 対象ゲームは全体要件（`docs/requirements/00-overview.md` の 3.2）に載っているものだけ。それ以外のゲームを勝手に要件・設計・実装に含めない。新しいゲームは、ユーザーの依頼を受けて `/requirements` で要件を確認し、全体要件に追加してから進める
- 判断に迷う点は勝手に決めず、確認事項としてまとめて質問する

## 作業完了の条件

次がすべて通ること。通らないまま「完了」と報告しない。

```bash
npm run type-check && npm run lint && npm run test && npm run build
```
