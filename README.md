# のうトレ（nou-tore）

作業療法（OT）のリハビリで使う、高齢の方向けの脳トレ Web サイトです。
脳トレ・リハビリの補助として使うもので、医療的な効果をうたうものではありません。

- 端末：横向きの Android タブレット（Chrome）
- アカウント・データベース・サーバー処理なしの静的サイト（GitHub Pages で公開）
- 成績はブラウザの `sessionStorage` にだけ保存し、タブを閉じると消えます

## 開発

Node.js 22.18 以上が必要です。

```bash
npm install
npm run dev          # 開発サーバー（http://localhost:5173/nou-tore/）
npm run test         # テスト
npm run type-check   # 型チェック
npm run lint         # Lint（自動修正は npm run lint:fix）
npm run build        # 本番ビルド（dist/）
npm run preview      # ビルド結果の確認
```

開発のルールと進め方は [CLAUDE.md](CLAUDE.md)、全体の要件は [docs/requirements/00-overview.md](docs/requirements/00-overview.md) を参照してください。

## 公開

`main` ブランチに push すると、GitHub Actions（`.github/workflows/deploy.yml`）がチェックとビルドを行い、GitHub Pages に公開します。
初回のみ、GitHub のリポジトリの Settings → Pages → Build and deployment の Source を「GitHub Actions」にしてください。
