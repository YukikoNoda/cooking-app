# AGENTS.md

このファイルはAIエージェント向けの作業指示です。

- `AGENTS.md`: AIが間違えないための短い設計指示、作業ルール、判断基準を書く
- `README.md`: 人間が理解・運用するための詳しい説明、セットアップ、運用手順を書く

人間向けの詳しい説明を追加したい場合は、原則 `README.md` に書いてください。
設計判断・実装時の注意・AIに守ってほしいルールは `AGENTS.md` に書いてください。

## 作業ルール

- `src/styles/reset.css` には何も追加しない。
- `AGENTS.md` だけを根拠にせず、変更前に必ず該当ファイルを読む。
- 既存の設計・命名・CSS・API層の使い方に合わせる。
- 変更後は原則 `npm run check` を実行する。
- 技術スタック、ディレクトリ構成、データ構造、API方針を変えた場合は、`AGENTS.md` と `README.md` の更新要否を確認する。
- 小さなUI調整や一時的な実験だけなら、ドキュメント更新は必須ではない。
- ユーザーの未コミット変更を勝手に戻さない。

## Git ルール

- コミットメッセージは英語で書き、Conventional Commits（`feat:` / `fix:` / `refactor:` / `docs:` など）に合わせる。
  - 1行目は何を変えたかがわかる短い文にする（例: `fix: show error when stock form is incomplete`）。
- この repo は公開しているため、コード・ドキュメント・コミットメッセージに個人がわかる言葉（家族やパートナーなど）を書かない。
- バグや改善は README に書かず、GitHub Issue で管理する。

## 現在の技術スタック

| レイヤー       | 技術                |
| -------------- | ------------------- |
| フロントエンド | React 19 + Vite     |
| 言語           | TypeScript / TSX    |
| スタイル       | CSS Modules         |
| ルーティング   | react-router-dom v7 |
| PWA            | vite-plugin-pwa     |
| 整形           | Prettier            |
| CSS検証        | stylelint           |

## アプリ方針

このアプリは料理レシピアプリとして作る。

主な機能予定:

- 今日の料理決定: 今日画面では手動フィルターを置かず、ストックの食材や作りやすさからおすすめを最大3品提案し、作る量に合わせて分量を調整する。
- 食材ストック: 冷蔵・冷凍・常温の食材、数量、単位、保存日、期限を管理する。
- 保存方法: 食材ごとの保存方法・解凍方法をテンプレートとして管理し、実際のストックは量・保存日・期限を個別に管理する。
- マイレシピ: 自分のレシピを登録・閲覧・編集する。
- 買い出しリスト: 選んだレシピや不足食材から買い物リストを作る。

実装は、まずローカル保存で動く形を作り、必要になった段階でGAS / Spreadsheetなどの外部保存へ移行する。

- レシピ本文などの簡易マークアップは、対応済みの記法だけを表示処理する。人間向けの使い方説明はREADMEに書く。

## 導入予定・導入時の方針

- アイコンライブラリを導入した場合は、既存ライブラリのアイコンを優先し、独自SVGを安易に増やさない。
- GAS / Spreadsheetを導入した場合は、通信処理を `src/api/` に集約し、コンポーネントから直接通信しない。

## 重要なディレクトリ方針

```txt
src/
  pages/
  components/
  hooks/
  api/
  constants/
  types/
  utils/
```

- ページ本体は `src/pages/` に置く。
- ページが大きくなったら、`src/pages/Home/` のようにページディレクトリ化する。
  - 基本構成は `index.tsx`, `*.module.css`, `types.ts`, `*Utils.ts`, `components/`。
  - `index.tsx` は状態管理、API呼び出し、画面配置を中心にする。
  - 表示部品は `components/`、ページ内だけの型は `types.ts`、ページ内だけの計算処理は `*Utils.ts` に分ける。
- 1ページ内でのみ使う部品は、そのページ配下の `components/` に置く。
- 複数ページで使う汎用部品だけ `src/components/` に置く。
- 複数ページで使う基礎処理は `src/utils/` に置く。
- アプリ共通のCSS変数は `src/styles/variables.css` に置く。
- アプリ全体のベーススタイルは `src/styles/base.css` に置く。
- `src/styles/reset.css` はリセット専用。変数やアプリ固有スタイルは追加しない。
- コンポーネントやページ固有のスタイルは `*.module.css` に置く。通常の `.css` は `src/styles/` のリセット・変数・ベース用途に限定する。
- 複数ページで使う共通スタイルは `src/App.module.css` に置く。1ページだけで使うスタイルはそのページの `*.module.css` に分ける。
  - ページ側では `import styles from '../App.module.css'` と `import pageStyles from './PageName.module.css'` の2インポートを使い分ける。
  - descendant selector（`.softNotice .noticeLabel` など）は参照先クラスと同じモジュール内に置かないと CSS Modules のハッシュが合わなくなるため、移動不可。
- 特定ページや特定ドメインの事情を強く知る部品は、複数画面から呼ばれていても安易に `src/components/` へ移さない。

## GAS/API方針

- GAS / Spreadsheetを導入した場合は、以下の方針に従う。
- GAS通信は必ず `src/api/` のAPI層経由で行う。
- コンポーネントから `gasGet` / `gasWrite` を直接呼ばない。
- GAS通信は読み取りをGET、書き込みをPOSTで使い分ける。
  - 読み取りは `doGet` / `api.getRecipes()` を使う。
  - 書き込みは長文レシピのURL長制限を避けるため `doPost` を使い、`Content-Type: text/plain;charset=utf-8` のJSON bodyで `action`, `token`, `data` を送る。
  - GAS側の `doPost` は `e.postData.contents` をJSON.parseし、必ず `respond({ success: true })` または `respond({ success: false, error })` を返す。
- 書き込み後のキャッシュ削除は `gasWriteDirect` / `invalidateCache` の既存設計に合わせる。
- キャッシュ付きAPIは「cachedを先に表示し、freshで上書き」する方針。
- 現在のGAS入口は `src/api/gas.ts`。レシピ取得は `api.getRecipes()` を使う。
- `getRecipes` はSpreadsheet由来の `RecipeSheetRow[]` を返す想定。画面で使う前に `src/utils/recipeSheetUtils.ts` で `Recipe[]` へ変換する。
- recipesはGAS / Spreadsheetを正とし、localStorageへ保存しない。
- recipesの`id`はGAS側で `yyyyMMddHHmmssSSS` 形式の日時ベースIDを生成する。フロントからは新規作成時に`id`を送らない。
- 月や年を素早く切り替える画面では、古いレスポンスが後から画面を上書きしないよう `requestId` 等で最新リクエストだけ反映する。

## Spreadsheet / settings 方針

- Spreadsheetのシート構成・カラム定義・区切り文字ルールは `SCHEMA.md` を確認する。
- Spreadsheetのカラム名は `snake_case`、フロントエンドのTypeScript型は `camelCase` にし、意味と語順はなるべく同じにする。
- スキーマを変更した場合は、`SCHEMA.md` と `README.md` の更新要否を確認する。

## CSS構成規約

### CSS変数

- 共通の色・角丸・影・border・motion・z-index・アプリ幅などは `src/styles/variables.css` のCSS変数を優先して使う。
- 色は意味のある名前で定義し、薄い色は可能な限り `--*-rgb` と `rgb(var(--*-rgb) / N%)` から作る。
- 似た色が増えたら、新しい色を足す前に既存変数へ統一できるか確認する。
- よく使う `font-size` / `font-weight` は `src/styles/variables.css` のタイポグラフィ変数を優先して使う。
- 用途別のフォント変数は、複数箇所で同じ意味を持つ場合だけ追加する。
- ページ固有・一度きりの値まで無理に変数化しない。
- 新しい共通変数を追加したら、既存の命名粒度に合わせる。

### セクション分けとコメント

CSSファイルやCSS Modulesファイルが長くなったら、関連するセレクターをまとめて `/* === */` コメントで区切る。

```css
/* ============================================
  セクション名
 ============================================ */
```

- セクション見出しだけで意図が伝わりにくい場合、関連するセレクター群や役割の切り替わりの前に1行コメントを付ける。
- CSSコメントは「何の見た目か」だけでなく、「なぜそのCSSが必要か」「何の役割か」を優先する。
- `.title` や `.label` など名前だけで十分に分かるセレクターへ、機械的にコメントを付けすぎない。

### セレクターの並び順

セレクターは画面上の配置（DOM順）に合わせて上から順に並べる。

```
1. ページ全体（.page など）
2. ヘッダー / ナビゲーション
3. コンテンツ本体（画面上から下の順）
4. インタラクション状態（:hover / :focus / :active / .active / .disabled / .selected）
5. モーダル / オーバーレイ
6. @keyframes（使用しているセクションの直後。複数セクションで使う共通アニメーションだけ末尾）
7. @media（メディアクエリ）
```

### セレクター記述ルール

- 既存CSSにこの規約と異なる箇所があっても、関連する変更範囲だけ段階的に直す。
- 要素セレクターの入れ子（`.nav a` など）は使わない。要素には個別のクラス名をつける。
  - 避ける例: `.monthNav button { ... }`
  - 良い例: `.monthNavBtn { ... }`
- 外部ライブラリやSVG内部などクラスを直接付けにくい要素を調整する場合だけ、影響範囲が狭い入れ子を例外的に許可する。
- 疑似クラス（`:hover`, `:focus`, `:disabled` など）は、対象クラスの直後に並べる。
- 状態クラス（`.active`, `.selected`, `.warning` など）も対象クラスの直後に並べる。
- `@keyframes` は、原則として `animation` / `animation-name` を指定している関連セクションのすぐ後に書く。

## コーディング規約

- `any` は使わない。型が不明なら `unknown` を検討する。
- ページ内専用Props型は、そのページ配下の `types.ts` に定義する。
- 複数画面で使う料理・食材・買い出しリストなどの共有データ型は `src/types/domain.ts` に定義する。
- ファイル名は、コンポーネントはPascalCase、それ以外はcamelCaseを基本にする。
- CSS Modulesのクラス名はcamelCaseにする。
- CSSはstylelintのルールとプロパティ順に合わせる。自動修正できる場合は `npm run lint:css:fix` を使う。
- コード整形はPrettierに合わせる。まとめて整形する場合は `npm run format` を使う。
- 大きなコンポーネントは、状態管理・データ取得・表示部品が混ざりすぎたら分割する。

## コメント規約

- コメントは日本語で書く。
- コメントは「何をしているか」だけでなく、「なぜその形にしているか」を優先する。
- 複雑な関数・コンポーネントには、必要に応じて区切り線付きコメントをつける。
  - 目安は状態管理、API通信、日付計算、表示分岐などが混ざり、意図が読み取りにくいもの。
  - 形式は以下を基本にする。

```ts
// ============================================
// 関数名またはコンポーネント名: 概要
//
// 処理の流れ:
//   1. 入力値や前提条件を確認する
//   2. 表示用データやAPI送信用データを作る
//   3. 状態更新やAPI通信を行う
//
// 注意:
// なぜこの順番・条件・例外処理が必要なのかを書く。
// ============================================
```

- すべての関数には、関数の直前に1行コメントをつける（複雑な関数は区切り線付きコメントに昇格）。
  - ヘルパー関数・イベントハンドラー・コンポーネント内関数も含む。

```ts
// 今日の日付を "YYYY-MM-DD" 形式で返す。
function today() {}
```

- JSX内コメントは、UIの意図や表示条件が分かりにくい箇所だけに使う。
- 単にコードを読み上げるコメントは書かない。
  - 避ける例: `// amountをnumberに変換する`
  - 良い例: `// GAS由来の金額は文字列の場合があるため、計算前にnumberへ寄せる。`
- リファクタリング時にコメントが古くなったら、コードと一緒に必ず更新する。

## 検証

変更後は原則以下を実行する。

```bash
npm run check
```

個別に確認する場合は以下を実行する。

```bash
npm run lint
npm run typecheck
npm run lint:css
npm run format:check
npm run build
```

## READMEとの分担

READMEに書くもの:

- アプリ概要
- ローカル開発手順
- 環境変数
- GAS / Spreadsheet の運用手順
- デプロイ手順
- 人間向けの詳しい画面説明
- トラブルシューティング

AGENTSに書くもの:

- AIが実装時に守るべき設計方針
- 変更時の判断基準
- 間違えやすいデータ名・API方針
- コード配置ルール
