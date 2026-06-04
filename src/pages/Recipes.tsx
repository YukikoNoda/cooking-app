import { useState } from 'react';
import { api } from '../api/gas';
import BottomSheet from '../components/BottomSheet';
import type { BurdenTag, FridgeItem, Recipe } from '../types/domain';
import type { RecipesPageProps } from '../types/pageProps';
import type { RecipeSheetRow } from '../types/spreadsheet';
import {
  addMissingIngredientsToShopping,
  findMissingIngredients,
  formatIngredientText,
} from '../utils/shoppingUtils';

type RecipeForm = {
  title: string;
  description: string;
  cookingTimeMinutes: string;
  servings: string;
  tags: string;
  burdenTags: string;
  needs: string;
  prepNotes: string;
  seasoningTemplate: string;
  steps: string;
  tools: string;
};

const initialRecipeForm: RecipeForm = {
  title: '',
  description: '',
  cookingTimeMinutes: '20',
  servings: '2',
  tags: '',
  burdenTags: '',
  needs: '',
  prepNotes: '',
  seasoningTemplate: '',
  steps: '',
  tools: '',
};

const burdenTagOptions: BurdenTag[] = [
  '包丁なし',
  '10分以内',
  'ワンパン',
  'レンジ',
  '洗い物少ない',
  '切る食材少ない',
  '味付け固定',
  '彼向けOK',
];

// カンマ区切りの入力を空文字なしの配列に変換する。
function splitCommaText(text: string) {
  return text
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
}

// 手順入力を1行ずつの配列に変換する。
function splitStepText(text: string) {
  return text
    .split('\n')
    .map((value) => value.replace(/^\d+\.\s*/, '').trim())
    .filter(Boolean);
}

// 現在の簡易フォームでは数量・単位を細かく聞かず、まずSpreadsheetへ保存できる行に寄せる。
function buildRecipeSheetRow(form: RecipeForm): RecipeSheetRow {
  const ingredientNames = splitCommaText(form.needs);

  return {
    title: form.title.trim(),
    description: form.description.trim(),
    servings: Number(form.servings) || 2,
    cooking_time_minutes: Number(form.cookingTimeMinutes) || 20,
    ingredients: ingredientNames.map((name) => `${name}|1|個`).join('\n'),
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

function RecipeSupportDetails({ recipe }: { recipe: Recipe }) {
  const prepNotes = recipe.prepNotes ?? [];
  const tools = recipe.tools ?? [];

  if (prepNotes.length === 0 && tools.length === 0 && !recipe.seasoningTemplate) {
    return null;
  }

  return (
    <div className="supportGrid">
      {recipe.seasoningTemplate && (
        <section className="supportBlock">
          <div className="sectionLabel">味付けテンプレ</div>
          <p className="supportText">{recipe.seasoningTemplate}</p>
        </section>
      )}
      {tools.length > 0 && (
        <section className="supportBlock">
          <div className="sectionLabel">道具</div>
          <div className="chipRow">
            {tools.map((tool) => (
              <span className="chip" key={tool}>
                {tool}
              </span>
            ))}
          </div>
        </section>
      )}
      {prepNotes.length > 0 && (
        <section className="supportBlock">
          <div className="sectionLabel">下準備メモ</div>
          <ul className="miniList">
            {prepNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function RecipeFridgeCheck({ fridgeItems, recipe }: { fridgeItems: FridgeItem[]; recipe: Recipe }) {
  const missingIngredients = findMissingIngredients(recipe, fridgeItems);
  const missingNames = new Set(missingIngredients.map((ingredient) => ingredient.name));
  const availableIngredients = recipe.ingredients.filter(
    (ingredient) => !missingNames.has(ingredient.name)
  );

  return (
    <div className="availabilityGrid">
      {availableIngredients.length > 0 && (
        <section className="ingredientGroup">
          <div className="sectionLabel">冷蔵庫にある</div>
          <div className="chipRow">
            {availableIngredients.map((ingredient) => (
              <span className="chip availableChip" key={ingredient.name}>
                {formatIngredientText(ingredient)}
              </span>
            ))}
          </div>
        </section>
      )}
      <section className="ingredientGroup">
        <div className="sectionLabel">足りない</div>
        {missingIngredients.length > 0 ? (
          <div className="chipRow">
            {missingIngredients.map((ingredient) => (
              <span className="chip missingChip" key={ingredient.name}>
                {formatIngredientText(ingredient)}
              </span>
            ))}
          </div>
        ) : (
          <p className="supportText">冷蔵庫にある食材で作れそうです。</p>
        )}
      </section>
    </div>
  );
}

// 入力された負担タグを既知のタグだけに絞る。
function splitBurdenTags(text: string) {
  return splitCommaText(text).filter((tag): tag is BurdenTag =>
    burdenTagOptions.includes(tag as BurdenTag)
  );
}

function RecipesPage({
  fridgeItems,
  reloadRecipes,
  recipes,
  setShoppingItems,
  shoppingItems,
}: RecipesPageProps) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(initialRecipeForm);
  const [shoppingStatus, setShoppingStatus] = useState('');
  const [recipeFormStatus, setRecipeFormStatus] = useState('');
  const [isSavingRecipe, setIsSavingRecipe] = useState(false);

  function updateForm(value: Partial<RecipeForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  function openAddSheet() {
    setRecipeFormStatus('');
    setIsAddOpen(true);
  }

  async function addRecipe() {
    if (!form.title) return;

    setIsSavingRecipe(true);
    setRecipeFormStatus('');

    const result = await api.addRecipe(buildRecipeSheetRow(form));

    if (!result.success) {
      setRecipeFormStatus(result.error || 'レシピを保存できませんでした');
      setIsSavingRecipe(false);
      return;
    }

    await reloadRecipes();
    setForm(initialRecipeForm);
    setIsSavingRecipe(false);
    setIsAddOpen(false);
  }

  function openRecipe(recipe: Recipe) {
    setShoppingStatus('');
    setSelectedRecipe(recipe);
  }

  function addSelectedMissingToShopping() {
    if (!selectedRecipe) return;

    const result = addMissingIngredientsToShopping(shoppingItems, selectedRecipe, fridgeItems);
    setShoppingItems(result.nextShoppingItems);

    if (result.addedCount > 0) {
      setShoppingStatus(`不足食材を${result.addedCount}件追加しました`);
      return;
    }

    setShoppingStatus(
      result.missingCount > 0
        ? '不足食材はすでに買い出しリストにあります'
        : '冷蔵庫にある食材で作れそうです'
    );
  }

  return (
    <div>
      <header className="screenHeader">
        <div className="screenDate">MY RECIPES</div>
        <h1 className="screenTitle">レシピ帳</h1>
      </header>

      <section className="section">
        <button className="btnPrimary" type="button" onClick={openAddSheet}>
          + レシピを登録
        </button>
      </section>

      <section className="section">
        {recipes.map((recipe) => (
          <button
            className="card recipeSummaryCard"
            key={recipe.id}
            type="button"
            onClick={() => openRecipe(recipe)}
          >
            <span className="cardRow">
              <span className="cardTitle">{recipe.title}</span>
              <span className="monoText">{recipe.cookingTimeMinutes}min</span>
            </span>
            <span className="cardDescription">{recipe.description}</span>
            <span className="cardMeta">
              足りない食材 {findMissingIngredients(recipe, fridgeItems).length}件
            </span>
            <span className="chipRow">
              {[...recipe.tags, ...recipe.burdenTags].slice(0, 5).map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </span>
          </button>
        ))}
      </section>

      {selectedRecipe && (
        <BottomSheet
          ariaLabel={`${selectedRecipe.title}の詳細`}
          onClose={() => setSelectedRecipe(null)}
        >
          <div className="modalHeader">
            <div>
              <h2 className="modalTitle">{selectedRecipe.title}</h2>
              <p className="modalDescription">{selectedRecipe.description}</p>
            </div>
            <div className="recipeStats">
              <span className="monoText">{selectedRecipe.cookingTimeMinutes}min</span>
              <span>{selectedRecipe.servings}人分</span>
            </div>
          </div>
          <div className="chipRow sheetChips">
            {[...selectedRecipe.tags, ...selectedRecipe.burdenTags].map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <RecipeSupportDetails recipe={selectedRecipe} />
          <div className="sheetSection">
            <RecipeFridgeCheck fridgeItems={fridgeItems} recipe={selectedRecipe} />
          </div>
          <button
            className="btnPrimary sheetAction"
            type="button"
            onClick={addSelectedMissingToShopping}
          >
            足りない食材を買い出しへ追加
          </button>
          {shoppingStatus && <p className="copyStatus">{shoppingStatus}</p>}
          <div className="sectionLabel">手順</div>
          <ol className="stepList">
            {selectedRecipe.steps.map((step, index) => (
              <li className="stepItem" key={step}>
                <span className="stepNumber">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {selectedRecipe.needs.length > 0 && (
            <div className="sheetSection">
              <div className="sectionLabel">使う食材</div>
              <div className="chipRow">
                {selectedRecipe.needs.map((name) => (
                  <span className="chip" key={name}>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </BottomSheet>
      )}

      {isAddOpen && (
        <BottomSheet
          ariaLabel="レシピを登録"
          title="レシピを登録"
          onClose={() => setIsAddOpen(false)}
        >
          <div className="formStack">
            <input
              className="input"
              placeholder="料理名"
              value={form.title}
              onChange={(event) => updateForm({ title: event.target.value })}
            />
            <input
              className="input"
              placeholder="一言メモ（例：シンプルで満足感のある定番）"
              value={form.description}
              onChange={(event) => updateForm({ description: event.target.value })}
            />
            <div className="formRow">
              <label className="fieldStack">
                <span className="inputLabel">調理時間（分）</span>
                <input
                  className="input"
                  type="number"
                  value={form.cookingTimeMinutes}
                  onChange={(event) => updateForm({ cookingTimeMinutes: event.target.value })}
                />
              </label>
              <label className="fieldStack">
                <span className="inputLabel">何人分</span>
                <input
                  className="input"
                  type="number"
                  value={form.servings}
                  onChange={(event) => updateForm({ servings: event.target.value })}
                />
              </label>
            </div>
            <input
              className="input"
              placeholder="タグ（カンマ区切り：和食, 時短, 簡単）"
              value={form.tags}
              onChange={(event) => updateForm({ tags: event.target.value })}
            />
            <input
              className="input"
              placeholder="負担タグ（例：ワンパン, 味付け固定, 彼向けOK）"
              value={form.burdenTags}
              onChange={(event) => updateForm({ burdenTags: event.target.value })}
            />
            <input
              className="input"
              placeholder="使う食材（カンマ区切り：鶏もも肉, 玉ねぎ）"
              value={form.needs}
              onChange={(event) => updateForm({ needs: event.target.value })}
            />
            <input
              className="input"
              placeholder="味付けテンプレ（例：醤油・みりん・酒 = 1:1:1）"
              value={form.seasoningTemplate}
              onChange={(event) => updateForm({ seasoningTemplate: event.target.value })}
            />
            <input
              className="input"
              placeholder="道具（カンマ区切り：フライパン, スライサー）"
              value={form.tools}
              onChange={(event) => updateForm({ tools: event.target.value })}
            />
            <label className="fieldStack">
              <span className="inputLabel">下準備メモ</span>
              <textarea
                className="input textarea"
                placeholder={'玉ねぎはスライサーで薄切り\n鶏肉はキッチンバサミで切ってOK'}
                rows={3}
                value={form.prepNotes}
                onChange={(event) => updateForm({ prepNotes: event.target.value })}
              />
            </label>
            <label className="fieldStack">
              <span className="inputLabel">手順</span>
              <textarea
                className="input textarea"
                placeholder={'1. 玉ねぎを薄切りにする\n2. 油を熱して炒める\n3. 味付けして完成'}
                rows={5}
                value={form.steps}
                onChange={(event) => updateForm({ steps: event.target.value })}
              />
            </label>
            <button
              className="btnPrimary"
              type="button"
              disabled={isSavingRecipe}
              onClick={addRecipe}
            >
              {isSavingRecipe ? '保存中...' : '登録する'}
            </button>
            {recipeFormStatus && <p className="copyStatus">{recipeFormStatus}</p>}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default RecipesPage;
