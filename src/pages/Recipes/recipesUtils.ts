import { BURDEN_TAG_OPTIONS } from '../../constants/recipeOptions';
import type { BurdenTag, IngredientQuantity, Recipe, RecipeIngredient } from '../../types/domain';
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

// 複数行メモを1行ずつの配列に変換する。下準備メモは箇条書き表示するため配列にする。
function splitMultilineText(text: string) {
  return text
    .split('\n')
    .map((value) => value.trim())
    .filter(Boolean);
}

// 材料フォームをSpreadsheetのingredientsセル形式へ変換する。グループなしは既存形式を保つ。
function buildIngredientsCell(ingredients: RecipeIngredientForm[]) {
  return ingredients
    .map((ingredient) => ({
      groupName: ingredient.groupName.trim(),
      memo: ingredient.memo.trim(),
      name: ingredient.name.trim(),
      quantity: ingredient.quantity.trim() || '1',
      unit: ingredient.unit.trim() || '個',
    }))
    .filter((ingredient) => ingredient.name)
    .map((ingredient) => {
      const ingredientText = `${ingredient.name}|${ingredient.quantity}|${ingredient.unit}`;
      if (ingredient.memo) return `${ingredient.groupName}|${ingredientText}|${ingredient.memo}`;
      return ingredient.groupName ? `${ingredient.groupName}|${ingredientText}` : ingredientText;
    })
    .join('\n');
}

// 分数や数値文字列を倍率計算できる数値へ変換する。読めない量は null にして元の表記を保つ。
function parseQuantityNumber(quantity: IngredientQuantity) {
  if (typeof quantity === 'number') return Number.isFinite(quantity) ? quantity : null;

  const trimmedQuantity = quantity.trim();
  const fractionMatch = trimmedQuantity.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (fractionMatch) {
    const numerator = Number(fractionMatch[1]);
    const denominator = Number(fractionMatch[2]);
    if (Number.isFinite(numerator) && Number.isFinite(denominator) && denominator !== 0) {
      return numerator / denominator;
    }
  }

  const numberValue = Number(trimmedQuantity);
  return trimmedQuantity && Number.isFinite(numberValue) ? numberValue : null;
}

// 人数倍率を掛けた量を作る。数値化できない「適量」などはそのまま残す。
function scaleIngredientQuantity(quantity: IngredientQuantity, multiplier: number) {
  if (multiplier === 1) return quantity;

  const quantityNumber = parseQuantityNumber(quantity);
  if (quantityNumber === null) return quantity;

  const scaledQuantity = quantityNumber * multiplier;
  return Math.round(scaledQuantity * 100) / 100;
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
    quantity: scaleIngredientQuantity(ingredient.quantity, multiplier),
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
    steps: form.steps.trim(),
    tags: splitCommaText(form.tags).join(', '),
    burden_tags: splitBurdenTags(form.burdenTags).join(', '),
    prep_notes: splitMultilineText(form.prepNotes).join('\n'),
    reference_sources: splitMultilineText(form.referenceSources).join('\n'),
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
// steps は入力した改行をそのまま編集できるよう、単一テキストで返す。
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
            groupName: ingredient.groupName ?? '',
            memo: ingredient.memo ?? '',
            name: ingredient.name,
            quantity: String(ingredient.quantity),
            unit: ingredient.unit,
          }))
        : [createIngredientForm()],
    prepNotes: recipe.prepNotes.join('\n'),
    referenceSources: recipe.referenceSources.join('\n'),
    seasoningTemplate: recipe.seasoningTemplate ?? '',
    steps: recipe.steps,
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
