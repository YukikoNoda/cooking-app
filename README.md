# Cooking App

献立を考える負担を減らすための、スマホ向けの料理管理アプリです。
自分で使うために開発しています（開発中）。

## できること

- **今日の料理の提案**：期限が近い食材・足りない食材の数・調理時間から、おすすめを最大3品表示。人数に合わせて材料の量も調整
- **食材ストック**：冷蔵・冷凍・常温に分けて、数量や期限を管理。期限が近い順に表示
- **保存方法**：食材ごとの保存方法を登録し、ストックの追加に使える
- **レシピ**：登録・編集・絞り込み。足りない食材も確認できる
- **献立メモ**：候補と予定を分けて管理し、共有用の文章をコピーできる
- **買い出しリスト**：献立やレシピから、足りない食材を追加できる

## これから取り組むこと

- ストック・献立・買い出しリストを Google スプレッドシートに保存し、別の端末でも使えるようにする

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
