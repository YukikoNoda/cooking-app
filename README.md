# Cooking App

料理レシピアプリです。まずはローカルで動く形を作り、必要になった段階で保存先やPWAなどを追加します。

## 機能予定

- 今日の料理決定: 人数・調理時間からレシピを提案する。
- 冷蔵庫管理: 食材、数量、単位、賞味期限を管理する。
- マイレシピ: 自分のレシピを登録・閲覧・編集する。
- 買い出しリスト: 選んだレシピや不足食材から買い物リストを作る。
- データ管理: localStorageの保存データをJSONで退避・復元する。

## ローカル開発

```bash
npm install
npm run dev
```

GASからレシピを取得する場合は `.env.local` に以下を設定します。

```txt
VITE_GAS_URL=https://script.google.com/macros/s/xxxxx/exec
VITE_GAS_TOKEN=your-token
```

未設定の場合、レシピはアプリ内のサンプルデータまたはlocalStorageの保存データを使います。

## 検証

```bash
npm run check
```

個別に確認する場合:

```bash
npm run lint
npm run typecheck
npm run lint:css
npm run format:check
npm run build
```

整形・CSS自動修正:

```bash
npm run format
npm run lint:css:fix
```

## 現在の構成

- React 19 + Vite
- TypeScript / TSX
- react-router-dom v7
- vite-plugin-pwa
- localStorage
- 通常CSS
- Prettier
- stylelint

## データ保存

現在はブラウザの `localStorage` に保存します。

保存対象:

- 冷蔵庫の食材
- マイレシピ
- 献立メモ
- 買い出しリスト

レシピは `VITE_GAS_URL` と `VITE_GAS_TOKEN` が設定されている場合、GASの `getRecipes` から取得した `recipes` シートの内容で上書きします。

ブラウザや端末を変えるとデータは共有されません。将来的にGAS / Spreadsheetへ移行する予定です。

`/data` のデータ管理画面から、現在の保存データをJSONとしてコピー・ファイル保存できます。
GASへ移行する前の退避や、別端末へ手動で移すときに使います。

## Spreadsheetの構成

詳細なカラム定義や区切り文字ルールは [SCHEMA.md](./SCHEMA.md) を参照してください。

| シート名  | 役割                                                                   |
| --------- | ---------------------------------------------------------------------- |
| `recipes` | マイレシピ一覧。料理名、材料、手順、タグ、調理負担メモなどを管理する。 |

## PWA

アプリ名は `myクッキング` です。PWAのmanifest、Service Worker、ホーム画面用アイコンは `vite-plugin-pwa` で生成します。

主な設定:

- 更新方式: `autoUpdate`
- テーマカラー: `#c45e2a`
- 背景色: `#fafaf8`
- 表示形式: `standalone`
- 向き: `portrait`
- アイコン: `public/icon-192.png`, `public/icon-512.png`
