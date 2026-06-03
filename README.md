# Cooking App

料理レシピアプリです。まずはローカルで動く形を作り、必要になった段階で保存先やPWAなどを追加します。

## 機能予定

- 今日の料理決定: 人数・調理時間からレシピを提案する。
- 冷蔵庫管理: 食材、数量、単位、賞味期限を管理する。
- マイレシピ: 自分のレシピを登録・閲覧・編集する。
- 買い出しリスト: 選んだレシピや不足食材から買い物リストを作る。

## ローカル開発

```bash
npm install
npm run dev
```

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
- 通常CSS
- Prettier
- stylelint
