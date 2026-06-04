# Cooking App スキーマ定義

Google Spreadsheetを使ったDBの構造と、各カラムがアプリ内の型にどう対応するかを記録します。

---

## シート構成

| シート名  | 役割                                                                               |
| --------- | ---------------------------------------------------------------------------------- |
| `recipes` | マイレシピ一覧。1行1レシピ。料理名、材料、手順、タグ、調理負担メモなどを管理する。 |

今は `recipes` 1シートから始めます。材料の数量計算や買い出し集計が複雑になったら、将来的に `recipe_ingredients` シートへ分離することを検討します。

---

## 命名方針

- Spreadsheetのカラム名は `snake_case` にする。
- フロントエンドのTypeScript型は `camelCase` にする。
- Spreadsheetとフロントエンドで、意味と語順はなるべく同じにする。

例:

| Spreadsheet            | フロントエンド       |
| ---------------------- | -------------------- |
| `cooking_time_minutes` | `cookingTimeMinutes` |
| `burden_tags`          | `burdenTags`         |
| `prep_notes`           | `prepNotes`          |
| `seasoning_template`   | `seasoningTemplate`  |

カラム名は少し長くなっても、GASやフロントエンドで対応関係が分かりやすい名前を優先します。

---

## recipes シート

自分でまとめたレシピの元データ。Spreadsheetで追加・編集し、アプリ側では閲覧、提案、買い出しリスト作成に使います。

| カラム名               | 型      | 例                                 | アプリ内の対応              | 説明                                                                            |
| ---------------------- | ------- | ---------------------------------- | --------------------------- | ------------------------------------------------------------------------------- |
| `id`                   | string  | `20260529161452086`                | `Recipe.id`                 | 一意なID。GAS側で日時ベースのIDを自動生成する。フロントでは文字列IDとして扱う。 |
| `title`                | string  | `小松菜と卵の炒め物`               | `Recipe.title`              | レシピ名。                                                                      |
| `description`          | string  | `5分でできる栄養おかず`            | `Recipe.description`        | 一覧や詳細に表示する短い説明。                                                  |
| `servings`             | integer | `2`                                | `Recipe.servings`           | 基準人数。                                                                      |
| `cooking_time_minutes` | integer | `8`                                | `Recipe.cookingTimeMinutes` | 調理時間の目安。                                                                |
| `ingredients`          | string  | `小松菜\|1\|袋`                    | `Recipe.ingredients`        | 材料。1行1材料で、`名前\|数量\|単位` の形で書く。                               |
| `steps`                | string  | `小松菜を3cm幅に切る`              | `Recipe.steps`              | 手順。1行1手順。番号は書いても書かなくてもよい。                                |
| `tags`                 | string  | `炒め物, 時短`                     | `Recipe.tags`               | レシピ分類タグ。カンマ区切り。                                                  |
| `burden_tags`          | string  | `ワンパン, 冷凍食材OK`             | `Recipe.burdenTags`         | 調理負担タグ。カンマ区切り。使える値は下の一覧を参照。                          |
| `prep_notes`           | string  | `小松菜はキッチンバサミでも切れる` | `Recipe.prepNotes`          | 下準備や負担を減らすメモ。1行1メモ。                                            |
| `seasoning_template`   | string  | `塩こしょうだけ`                   | `Recipe.seasoningTemplate`  | 味付けテンプレ。空欄可。                                                        |
| `tools`                | string  | `フライパン, キッチンバサミ`       | `Recipe.tools`              | 使う道具。カンマ区切り。                                                        |
| `image_url`            | string  | `https://...`                      | 将来の `Recipe.imageUrl`    | 将来用の画像URL。今は空欄でよい。                                               |
| `created_at`           | string  | `2026-06-04T10:00:00+09:00`        | 将来の `Recipe.createdAt`   | 作成日時。GASで自動付与してもよい。                                             |
| `updated_at`           | string  | `2026-06-04T10:00:00+09:00`        | 将来の `Recipe.updatedAt`   | 更新日時。GASで自動付与してもよい。                                             |

---

## 区切り文字ルール

Spreadsheet上で編集しやすく、GASでパースしやすい形に寄せます。

### 配列カラム

以下はカンマ区切りで管理します。

| カラム名      | 例                                 | 変換先        |
| ------------- | ---------------------------------- | ------------- |
| `tags`        | `炒め物, 時短, 卵`                 | `string[]`    |
| `burden_tags` | `ワンパン, 冷凍食材OK, 彼と食べる` | `BurdenTag[]` |
| `tools`       | `フライパン, キッチンバサミ`       | `string[]`    |

空白はGASまたはフロント側で `trim()` して扱います。空要素は無視します。

### 複数行カラム

以下は1セル内の改行区切りで管理します。

| カラム名     | 例                                                           | 変換先     |
| ------------ | ------------------------------------------------------------ | ---------- |
| `steps`      | `小松菜を切る`<br>`卵を炒める`<br>`小松菜を戻して味付けする` | `string[]` |
| `prep_notes` | `小松菜はキッチンバサミでも切れる`<br>`卵は先に溶いておく`   | `string[]` |

手順の先頭に `1. ` のような番号があっても、表示時には番号を除去して扱ってよいです。

### ingredients カラム

`ingredients` は1セル内に、1行1材料で書きます。各行は `名前|数量|単位` の形にします。

```txt
小松菜|1|袋
卵|2|個
塩こしょう|1|少々
```

アプリ内では以下の形に変換します。

```ts
type RecipeIngredient = {
  name: string;
  quantity: number;
  unit: string;
};
```

数量が厳密でない材料は、いったん `1` として入れ、単位に `少々` や `適量` を入れて扱います。

---

## burden_tags の値

`burden_tags` は、アプリ内の `BurdenTag` 型に合わせます。

| 値             | 意味                                    |
| -------------- | --------------------------------------- |
| `包丁なし`     | 包丁を使わずに作れる。                  |
| `ワンパン`     | フライパンや鍋1つで作れる。             |
| `レンジ`       | 電子レンジ中心で作れる。                |
| `冷凍食材OK`   | 冷凍野菜や冷凍肉を使いやすい。          |
| `作り置き向け` | 多めに作って翌日以降にも使いやすい。    |
| `材料3つ以内`  | 主な材料が3つ以内で、判断負担が少ない。 |
| `彼と食べる`   | 彼と食べる日にも選びやすい。            |

`10分以内` は `cooking_time_minutes`、`味付け固定` は `seasoning_template` から判断できるため、`burden_tags` では管理しません。

---

## アプリ内型との対応

現在の `src/types/domain.ts` の `Recipe` 型とは以下のように対応します。

| Spreadsheet               | アプリ内型                  |
| ------------------------- | --------------------------- |
| `id`                      | `Recipe.id`                 |
| `title`                   | `Recipe.title`              |
| `description`             | `Recipe.description`        |
| `servings`                | `Recipe.servings`           |
| `cooking_time_minutes`    | `Recipe.cookingTimeMinutes` |
| `ingredients`             | `Recipe.ingredients`        |
| `steps`                   | `Recipe.steps`              |
| `tags`                    | `Recipe.tags`               |
| `ingredients.name` の一覧 | `Recipe.needs`              |
| `burden_tags`             | `Recipe.burdenTags`         |
| `prep_notes`              | `Recipe.prepNotes`          |
| `seasoning_template`      | `Recipe.seasoningTemplate`  |
| `tools`                   | `Recipe.tools`              |
| `image_url`               | 将来の `Recipe.imageUrl`    |
| `created_at`              | 将来の `Recipe.createdAt`   |
| `updated_at`              | 将来の `Recipe.updatedAt`   |

`needs` はSpreadsheetに独立した列を持たせず、`ingredients` の `name` から作ります。買い出しリストの不足判定で使います。

---

## フロントエンド側の変換処理

Spreadsheet由来の行データは、以下のファイルでアプリ内の `Recipe` 型へ変換します。

| ファイル                        | 役割                                                     |
| ------------------------------- | -------------------------------------------------------- |
| `src/types/spreadsheet.ts`      | recipesシートの1行を表す `RecipeSheetRow` 型を定義する。 |
| `src/utils/recipeSheetUtils.ts` | `RecipeSheetRow` を `Recipe` に変換する。                |

---

## 注意事項

- `id` はGAS側で自動生成する。形式は `yyyyMMddHHmmssSSS` を基本にする。
- アプリへ返す時点では、`id` を必ず入れる。
- `servings` と `cooking_time_minutes` は数値として扱う。空欄の場合はGASまたはフロント側で既定値を入れる。
- `ingredients` の区切りには `|` を使う。材料名に `|` は含めない。
- `image_url` は将来用。今は空欄でよい。
- Spreadsheetの列名はこのドキュメントと完全一致させる。
