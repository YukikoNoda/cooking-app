import { BURDEN_TAG_OPTIONS } from '../../constants/recipeOptions';
import type { BurdenTag, Recipe, RecipeIngredient } from '../../types/domain';
import type { RecipeSheetRow } from '../../types/spreadsheet';
import { createIngredientForm } from './types';
import type { RecipeForm, RecipeIngredientForm, RecipeServingMultiplier } from './types';

export const RECIPE_SERVING_OPTIONS: {
  label: string;
  multiplier: RecipeServingMultiplier;
}[] = [
  { label: '0.5倍', multiplier: 0.5 },
  { label: '1倍', multiplier: 1 },
  { label: '1.5倍', multiplier: 1.5 },
  { label: '2倍', multiplier: 2 },
];

// カンマ区切りの入力を空文字なしの配列に変換する。
export function splitCommaText(text: string) {
  return text
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

// 手順入力を1行ずつの配列に変換する。先頭の番号付きプレフィックスは除去する。
function splitStepText(text: string) {
  return text
    .split('\n')
    .map((value) => value.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
}

// 材料フォームをSpreadsheetのingredientsセル形式（name|quantity|unit 改行区切り）へ変換する。
function buildIngredientsCell(ingredients: RecipeIngredientForm[]) {
  return ingredients
    .map((ingredient) => ({
      name: ingredient.name.trim(),
      quantity: Number(ingredient.quantity) || 1,
      unit: ingredient.unit.trim() || '個',
    }))
    .filter((ingredient) => ingredient.name)
    .map((ingredient) => `${ingredient.name}|${ingredient.quantity}|${ingredient.unit}`)
    .join('\n');
}

// 整数なら小数なし、小数ならそのまま見せる。
export function formatServingNumber(value: number) {
  const roundedValue = Math.round(value * 10) / 10;
  return Number.isInteger(roundedValue) ? roundedValue.toFixed(0) : roundedValue.toFixed(1);
}

// 選んだ倍率に合わせて材料量だけを調整したレシピを作る。
export function scaleRecipeIngredients(recipe: Recipe, multiplier: number): Recipe {
  const ingredients: RecipeIngredient[] = recipe.ingredients.map((ingredient) => ({
    ...ingredient,
    quantity: ingredient.quantity * multiplier,
  }));

  return {
    ...recipe,
    ingredients,
    servings: recipe.servings * multiplier,
  };
}

// フォームの値をrecipesシートへ保存できる行に変換する。
export function buildRecipeSheetRow(form: RecipeForm): RecipeSheetRow {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    servings: Number(form.servings) || 2,
    cooking_time_minutes: Number(form.cookingTimeMinutes) || 20,
    ingredients: buildIngredientsCell(form.ingredients),
    steps: splitStepText(form.steps)
      .map((step, index) => `${index + 1}. ${step}`)
      .join('\n'),
    tags: splitCommaText(form.tags).join(', '),
    burden_tags: splitBurdenTags(form.burdenTags).join(', '),
    prep_notes: splitStepText(form.prepNotes).join('\n'),
    seasoning_template: form.seasoningTemplate.trim(),
    tools: splitCommaText(form.tools).join(', '),
  };
}

// 入力文字列から既知の負担タグだけを抽出する。未知の文字列が混入しないよう絞り込む。
export function splitBurdenTags(text: string) {
  return splitCommaText(text).filter((tag): tag is BurdenTag =>
    BURDEN_TAG_OPTIONS.includes(tag as BurdenTag)
  );
}

// 選択済みなら外し、未選択なら末尾へ追加する。
export function toggleBurdenTagText(text: string, tag: BurdenTag) {
  const selectedTags = splitBurdenTags(text);
  const nextTags = selectedTags.includes(tag)
    ? selectedTags.filter((selectedTag) => selectedTag !== tag)
    : [...selectedTags, tag];

  return nextTags.join(', ');
}

// ============================================
// recipeToForm: 既存 Recipe をフォーム初期値に変換する（編集シートを開くときに使う）
//
// 処理の流れ:
//   1. 数値フィールドを文字列へ変換する（フォームは途中入力を許容するため string）
//   2. 配列フィールドをフォーム用テキストへ変換する
//   3. ingredients は formId を新たに採番した RecipeIngredientForm[] にする
//
// 注意:
// steps は "1. ..." の番号付き形式で返す。
// buildRecipeSheetRow 内の splitStepText が番号を取り除いて保存する前提。
// ============================================
export function recipeToForm(recipe: Recipe): RecipeForm {
  return {
    title: recipe.title,
    description: recipe.description,
    cookingTimeMinutes: String(recipe.cookingTimeMinutes),
    servings: String(recipe.servings),
    tags: recipe.tags.join(', '),
    burdenTags: recipe.burdenTags.join(', '),
    ingredients:
      recipe.ingredients.length > 0
        ? recipe.ingredients.map((ingredient) => ({
            formId: crypto.randomUUID(),
            name: ingredient.name,
            quantity: String(ingredient.quantity),
            unit: ingredient.unit,
          }))
        : [createIngredientForm()],
    prepNotes: recipe.prepNotes.join('\n'),
    seasoningTemplate: recipe.seasoningTemplate ?? '',
    steps: recipe.steps.map((step, index) => `${index + 1}. ${step}`).join('\n'),
    tools: recipe.tools.join(', '),
  };
}

// カンマ区切りのフォーム値を、選択順を保ったまま追加・解除する。
export function toggleCommaText(text: string, value: string) {
  const selectedTags = splitCommaText(text);
  const nextTags = selectedTags.includes(value)
    ? selectedTags.filter((selectedTag) => selectedTag !== value)
    : [...selectedTags, value];

  return nextTags.join(', ');
}
