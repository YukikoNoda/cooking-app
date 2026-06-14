import { BURDEN_TAG_OPTIONS } from '../constants/recipeOptions';
import type { BurdenTag, Recipe, RecipeIngredient } from '../types/domain';
import type { RecipeSheetRow, SpreadsheetCellValue } from '../types/spreadsheet';

// Spreadsheet由来のセル値を、表示・パースしやすい文字列へ寄せる。
function toCellText(value: SpreadsheetCellValue) {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

// 数値セルや数値文字列をnumberへ変換し、空欄や不正値は既定値にする。
function toNumberValue(value: SpreadsheetCellValue, fallbackValue: number) {
  const text = toCellText(value);
  if (!text) return fallbackValue;

  const numberValue = Number(text);
  return Number.isFinite(numberValue) ? numberValue : fallbackValue;
}

// 任意の数値セルは、空欄や不正値ならundefinedへ寄せる。
function toOptionalNumberValue(value: SpreadsheetCellValue) {
  const text = toCellText(value);
  if (!text) return undefined;

  const numberValue = Number(text);
  return Number.isFinite(numberValue) ? numberValue : undefined;
}

// カンマ区切りのセルを空要素なしの配列にする。
export function splitCommaCell(value: SpreadsheetCellValue) {
  return toCellText(value)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

// 複数行セルを空行なしの配列にする。
export function splitMultilineCell(value: SpreadsheetCellValue) {
  return toCellText(value)
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

// 手順セルは、入力された改行や明示番号をそのまま表示できる自由テキストとして扱う。
export function splitStepCell(value: SpreadsheetCellValue) {
  return toCellText(value);
}

// burden_tagsは既知のタグだけを採用し、入力ゆれでアプリ側の型を壊さないようにする。
export function parseBurdenTags(value: SpreadsheetCellValue) {
  return splitCommaCell(value).filter((tag): tag is BurdenTag =>
    BURDEN_TAG_OPTIONS.includes(tag as BurdenTag)
  );
}

// ingredientsセルの1行を RecipeIngredient に変換する。
function parseIngredientLine(line: string): RecipeIngredient | null {
  const parts = line.split('|').map((item) => item.trim());
  const hasMemo = parts.length >= 5;
  const hasGroupName = parts.length === 4 || hasMemo;
  const [rawName, rawQuantity, rawUnit] = hasGroupName ? parts.slice(1, 4) : parts;
  const rawGroupName = hasGroupName ? parts[0] : '';
  const rawMemo = hasMemo ? parts.slice(4).join('|').trim() : '';
  if (!rawName) return null;

  const quantityText = rawQuantity || '1';

  return {
    ...(rawGroupName ? { groupName: rawGroupName } : {}),
    ...(rawMemo ? { memo: rawMemo } : {}),
    name: rawName,
    quantity: quantityText,
    unit: rawUnit ?? '',
  };
}

// ingredientsセルを1行1材料としてパースする。
export function parseIngredientsCell(value: SpreadsheetCellValue) {
  return splitMultilineCell(value)
    .map(parseIngredientLine)
    .filter((ingredient): ingredient is RecipeIngredient => ingredient !== null);
}

// ============================================
// recipeSheetRowToRecipe: recipesシートの1行をアプリ内Recipeへ変換する
//
// 処理の流れ:
//   1. Spreadsheet由来の空欄・数値文字列を扱いやすい値へ正規化する
//   2. 複数値セルを配列や材料オブジェクトへ変換する
//   3. ingredientsのnameからneedsを作り、不足食材判定で使える形にする
//
// 注意:
// Spreadsheetでは入力ゆれが起きやすいため、空欄には既定値を入れて画面を壊さない。
// ============================================
export function recipeSheetRowToRecipe(row: RecipeSheetRow): Recipe {
  const ingredients = parseIngredientsCell(row.ingredients);
  const title = toCellText(row.title) || '無題のレシピ';
  const seasoningTemplate = toCellText(row.seasoning_template);
  const lastCookedAt = toCellText(row.last_cooked_at);
  const createdAt = toCellText(row.created_at);
  const updatedAt = toCellText(row.updated_at);

  return {
    id: toCellText(row.id) || title,
    title,
    description: toCellText(row.description),
    servings: toNumberValue(row.servings, 1),
    cookingTimeMinutes: toOptionalNumberValue(row.cooking_time_minutes),
    ingredients,
    steps: splitStepCell(row.steps),
    tags: splitCommaCell(row.tags),
    needs: ingredients.map((ingredient) => ingredient.name),
    burdenTags: parseBurdenTags(row.burden_tags),
    prepNotes: splitMultilineCell(row.prep_notes),
    referenceSources: splitMultilineCell(row.reference_sources),
    seasoningTemplate: seasoningTemplate || undefined,
    tools: splitCommaCell(row.tools),
    lastCookedAt: lastCookedAt || undefined,
    createdAt: createdAt || undefined,
    updatedAt: updatedAt || undefined,
  };
}

// recipesシートの複数行をまとめてRecipe配列へ変換する。
export function recipeSheetRowsToRecipes(rows: RecipeSheetRow[]) {
  return rows.map(recipeSheetRowToRecipe);
}
