# Cooking App

料理レシピアプリです。まずはローカルで動く形を作り、必要になった段階で保存先やPWAなどを追加します。

## 機能予定

- 今日の料理決定: ストックの食材や作りやすさからおすすめを最大3品提案し、作る量に合わせて分量を調整する。
- 食材ストック: 冷蔵・冷凍・常温の食材、数量、単位、保存日、期限を管理する。
- 保存方法: 食材ごとの保存方法・解凍方法を管理し、実際のストック登録に使う。
- マイレシピ: 自分のレシピを登録・閲覧・編集する。
- 買い出しリスト: 選んだレシピや不足食材から買い物リストを作る。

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

レシピはGASの `getRecipes` から取得します。読み取りはGET、追加・更新・削除・作った日の登録はGASの `doPost` へJSON bodyで送信します。
レシピ一覧は `last_cooked_at`、`updated_at`、`created_at` の中で一番新しい日付を使い、最近動いた順に表示します。

## 使えるマークアップ

レシピの手順・下準備では、以下の簡易マークアップが使えます。

| 表示       | 書き方               |
| ---------- | -------------------- |
| 太字       | `**強調したい文字**` |
| 取り消し線 | `~~消したい文字~~`   |

## 材料の入力

`適量`、`適宜`、`少々` は材料の「量」に入力し、「単位」は空欄にします。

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
- CSS Modules
- Prettier
- stylelint

## データ保存

現在、レシピはGAS / Spreadsheetから取得します。

以下はブラウザの `localStorage` に保存します。

保存対象:

- 保存方法メモ
- 保存ストック
- 献立メモ
- 買い出しリスト

保存ストックは保存場所（冷蔵・冷凍・常温）を主軸にし、種類（野菜・肉・魚など）で絞り込める形で管理します。保存方法も同じ種類を持ち、種類別のアコーディオンで表示します。

localStorageに保存しているデータは、ブラウザや端末を変えると共有されません。必要になった段階でGAS / Spreadsheetへ移行します。

## Spreadsheetの構成

詳細なカラム定義や区切り文字ルールは [SCHEMA.md](./SCHEMA.md) を参照してください。

| シート名  | 役割                                                                   |
| --------- | ---------------------------------------------------------------------- |
| `recipes` | マイレシピ一覧。料理名、材料、手順、タグ、調理負担メモなどを管理する。 |

`recipes` シートには、最後に作った日時を保存する `last_cooked_at` カラムを用意します。

## PWA

アプリ名は `myクッキング` です。PWAのmanifest、Service Worker、ホーム画面用アイコンは `vite-plugin-pwa` で生成します。

主な設定:

- 更新方式: `autoUpdate`
- テーマカラー: `#c45e2a`
- 背景色: `#fafaf8`
- 表示形式: `standalone`
- 向き: `portrait`
- アイコン: `public/icon-192.png`, `public/icon-512.png`
