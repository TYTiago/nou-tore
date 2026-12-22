# 素材の出典とライセンス

このサイトで使う画像・フォント・効果音などの素材を記録します。
自作か、商用利用可能なライセンスの素材のみ使います。素材を追加・削除したら必ずこの表を更新してください。

| 素材 | 種類 | 使用箇所（ファイル） | 作者・出典（URL） | ライセンス | 確認日 |
|---|---|---|---|---|---|
| 仮アイコン（青地に白い円） | 画像（PNG） | `public/icons/icon-192.png`、`icon-512.png`、`icon-maskable-512.png` | 自作（プログラムで生成） | 自作のため制限なし | 2026-12-19 |
| ファビコン（同上の図形） | 画像（SVG） | `public/favicon.svg` | 自作 | 自作のため制限なし | 2026-12-19 |
| おみせの絵（めいろ） | 画像（SVG。コードで描画） | `src/games/maze/components/MazeShopIcon.vue` | 自作 | 自作のため制限なし | 2026-12-20 |
| じゃんけんの手の絵（グー・チョキ・パー） | 画像（WebP） | `public/img/janken/`（`JankenHandIcon.vue` で表示。トップ画面の絵にも使う） | ユーザーが ChatGPT（OpenAI）の画像生成で作成（元の画像から手だけを切り出して WebP にした） | OpenAI は生成物の権利を利用者に譲渡する（[利用規約](https://openai.com/policies/row-terms-of-use/) 2026-01-01 版で確認）。使い方の責任は利用者にある。人が描いたものと偽らない | 2026-12-22 |
| 時計の絵（とけいよみ） | 画像（SVG。コードで描画） | `src/games/clock-reading/components/ClockFace.vue` | 自作 | 自作のため制限なし | 2026-12-22 |
| まちがいさがしの絵（18 組・A と B で 36 まい） | 画像（WebP） | `public/img/spot-the-difference/`（トップ画面の絵にも `easy/1-a.webp`・`1-b.webp` を使う） | ユーザーが Gemini（Google）の画像生成で作成（元の画像はリポジトリの外で保管し、A・B のパネルを切り出して WebP にした） | Google は生成物の所有権を主張しない（Gemini の規約）。使い方の責任は利用者にある | 2026-12-22 |
| トップ画面のゲームの絵（各ゲームの問題画面を簡単にした絵） | 画像（SVG。コードで描画） | `src/games/<ゲームID>/<Name>Picture.vue` | 自作（時計・お金・おみせ・点図形は、上の各行の自作の絵を使い回す。じゃんけんの手は上の行の画像） | 自作のため制限なし | 2026-12-22 |
| てんびんの絵（棒・皿・支え） | 画像（SVG・CSS。コードで描画） | `src/games/balance-scale/`（`BalanceBoard.vue`・`BalanceScalePicture.vue`） | 自作 | 自作のため制限なし | 2026-12-22 |
| 品物の絵（しわけ。くだもの・道具・部品など 37 個） | 画像（SVG。コードで描画） | `src/games/item-sort/itemShapes.ts`（`ItemIcon.vue` で表示。トップ画面の絵にも使う） | 自作 | 自作のため制限なし | 2026-12-22 |
| お札・硬貨の絵（おかいもの けいさん。本物の図柄はまねない） | 画像（SVG。コードで描画） | `src/games/money-calc/components/MoneyPieceIcon.vue` | 自作 | 自作のため制限なし | 2026-12-22 |

## メモ

- フォントは端末の標準フォント（Android では Noto Sans CJK JP）を使う。フォントファイルは同梱しない。変更した場合はここに記録する
- 記号（▶ ○ △ ◀）は文字として表示しており、画像素材ではない
- めいろのくだもの（🍎 🍊 🍇 🍑 🍌 🍓 🍉 🍒 🍈 🍍）と、てんびんの物（`src/games/balance-scale/data.ts` の 19 個。🚂 🐘 🚗 など）、絵あわせの絵（`src/games/picture-match/data.ts` の 22 個。🍎 🐶 ☂️ など）は端末の絵文字フォント（Android では Noto Color Emoji）で表示しており、フォントファイルや画像は同梱しない
- npm パッケージのライセンスは `package.json` の依存関係で管理し、ここには記載しない
