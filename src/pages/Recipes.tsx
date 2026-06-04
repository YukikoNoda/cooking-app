import { useMemo, useState } from 'react';
import { api } from '../api/gas';
import styles from '../App.module.css';
import BottomSheet from '../components/BottomSheet';
import {
  BURDEN_TAG_OPTIONS,
  INGREDIENT_UNIT_SUGGESTIONS,
  RECIPE_TAG_GROUPS,
  TOOL_OPTIONS,
} from '../constants/recipeOptions';
import recipeStyles from './Recipes.module.css';
import type { BurdenTag, FridgeItem, Recipe } from '../types/domain';
import type { RecipesPageProps } from '../types/pageProps';
import type { RecipeSheetRow } from '../types/spreadsheet';
import {
  addMissingIngredientsToShopping,
  findMissingIngredients,
  formatIngredientText,
} from '../utils/shoppingUtils';
import {
  filterPrefixSuggestions,
  uniqueSuggestionsByName,
  type PrefixSuggestion,
} from '../utils/suggestionUtils';

type RecipeForm = {
  title: string;
  description: string;
  cookingTimeMinutes: string;
  servings: string;
  tags: string;
  burdenTags: string;
  ingredients: RecipeIngredientForm[];
  prepNotes: string;
  seasoningTemplate: string;
  steps: string;
  tools: string;
};

type RecipeIngredientForm = {
  name: string;
  quantity: string;
  unit: string;
};

type ActiveIngredientSuggestion = {
  field: 'name' | 'unit';
  index: number;
};

const initialIngredientForm: RecipeIngredientForm = {
  name: '',
  quantity: '1',
  unit: '個',
};

const initialRecipeForm: RecipeForm = {
  title: '',
  description: '',
  cookingTimeMinutes: '20',
  servings: '2',
  tags: '',
  burdenTags: '',
  ingredients: [initialIngredientForm],
  prepNotes: '',
  seasoningTemplate: '',
  steps: '',
  tools: '',
};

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

// 材料フォームをSpreadsheetのingredientsセル形式へ変換する。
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

// フォームの値をrecipesシートへ保存できる行に寄せる。
function buildRecipeSheetRow(form: RecipeForm): RecipeSheetRow {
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

function RecipeSupportDetails({ recipe }: { recipe: Recipe }) {
  const tools = recipe.tools ?? [];

  if (tools.length === 0) {
    return null;
  }

  return (
    <div className={styles.supportGrid}>
      {tools.length > 0 && (
        <section className={styles.supportBlock}>
          <div className={styles.sectionLabel}>道具</div>
          <div className={styles.chipRow}>
            {tools.map((tool) => (
              <span className={styles.chip} key={tool}>
                {tool}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function RecipeSeasoningMemo({ recipe }: { recipe: Recipe }) {
  if (!recipe.seasoningTemplate) return null;

  return (
    <section className={styles.supportBlock}>
      <div className={styles.sectionLabel}>味付けメモ</div>
      <p className={styles.supportText}>{recipe.seasoningTemplate}</p>
    </section>
  );
}

function RecipePrepNotes({ recipe }: { recipe: Recipe }) {
  const prepNotes = recipe.prepNotes ?? [];

  if (prepNotes.length === 0) return null;

  return (
    <section className={styles.supportBlock}>
      <div className={styles.sectionLabel}>下準備メモ</div>
      <ul className={styles.miniList}>
        {prepNotes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </section>
  );
}

function RecipeFridgeCheck({ fridgeItems, recipe }: { fridgeItems: FridgeItem[]; recipe: Recipe }) {
  const missingIngredients = findMissingIngredients(recipe, fridgeItems);
  const missingNames = new Set(missingIngredients.map((ingredient) => ingredient.name));
  const availableIngredients = recipe.ingredients.filter(
    (ingredient) => !missingNames.has(ingredient.name)
  );

  return (
    <div className={styles.availabilityGrid}>
      {availableIngredients.length > 0 && (
        <section className={styles.ingredientGroup}>
          <div className={styles.sectionLabel}>冷蔵庫にある</div>
          <div className={styles.chipRow}>
            {availableIngredients.map((ingredient) => (
              <span className={`${styles.chip} ${styles.availableChip}`} key={ingredient.name}>
                {formatIngredientText(ingredient)}
              </span>
            ))}
          </div>
        </section>
      )}
      <section className={styles.ingredientGroup}>
        <div className={styles.sectionLabel}>足りない</div>
        {missingIngredients.length > 0 ? (
          <div className={styles.chipRow}>
            {missingIngredients.map((ingredient) => (
              <span className={`${styles.chip} ${styles.missingChip}`} key={ingredient.name}>
                {formatIngredientText(ingredient)}
              </span>
            ))}
          </div>
        ) : (
          <p className={styles.supportText}>冷蔵庫にある食材で作れそうです。</p>
        )}
      </section>
    </div>
  );
}

// 入力された負担タグを既知のタグだけに絞る。
function splitBurdenTags(text: string) {
  return splitCommaText(text).filter((tag): tag is BurdenTag =>
    BURDEN_TAG_OPTIONS.includes(tag as BurdenTag)
  );
}

// 選択済みなら外し、未選択なら末尾へ追加する。
function toggleBurdenTagText(text: string, tag: BurdenTag) {
  const selectedTags = splitBurdenTags(text);
  const nextTags = selectedTags.includes(tag)
    ? selectedTags.filter((selectedTag) => selectedTag !== tag)
    : [...selectedTags, tag];

  return nextTags.join(', ');
}

// カンマ区切りのフォーム値を、選択順を保ったまま追加・解除する。
function toggleCommaText(text: string, value: string) {
  const selectedTags = splitCommaText(text);
  const nextTags = selectedTags.includes(value)
    ? selectedTags.filter((selectedTag) => selectedTag !== value)
    : [...selectedTags, value];

  return nextTags.join(', ');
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
  const [activeIngredientSuggestion, setActiveIngredientSuggestion] =
    useState<ActiveIngredientSuggestion | null>(null);

  const ingredientSuggestions = useMemo(() => {
    const fridgeSuggestions: PrefixSuggestion[] = fridgeItems.map((item) => ({
      kana: '',
      name: item.name,
    }));
    const recipeSuggestions: PrefixSuggestion[] = recipes.flatMap((recipe) =>
      recipe.ingredients.map((ingredient) => ({
        kana: '',
        name: ingredient.name,
      }))
    );

    return uniqueSuggestionsByName([...fridgeSuggestions, ...recipeSuggestions]);
  }, [fridgeItems, recipes]);

  function updateForm(value: Partial<RecipeForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  function updateIngredient(index: number, value: Partial<RecipeIngredientForm>) {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? { ...ingredient, ...value } : ingredient
      ),
    }));
  }

  function hideIngredientSuggestions() {
    window.setTimeout(() => setActiveIngredientSuggestion(null), 150);
  }

  function toggleBurdenTag(tag: BurdenTag) {
    updateForm({ burdenTags: toggleBurdenTagText(form.burdenTags, tag) });
  }

  function toggleRecipeTag(tag: string) {
    updateForm({ tags: toggleCommaText(form.tags, tag) });
  }

  function toggleTool(tool: string) {
    updateForm({ tools: toggleCommaText(form.tools, tool) });
  }

  function addIngredient() {
    setForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, { ...initialIngredientForm }],
    }));
  }

  function removeIngredient(index: number) {
    setForm((current) => ({
      ...current,
      ingredients:
        current.ingredients.length === 1
          ? [{ ...initialIngredientForm }]
          : current.ingredients.filter((_, ingredientIndex) => ingredientIndex !== index),
    }));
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
      <header className={styles.screenHeader}>
        <div className={styles.screenDate}>MY RECIPES</div>
        <h1 className={styles.screenTitle}>レシピ帳</h1>
      </header>

      <section className={styles.section}>
        <button className={styles.btnPrimary} type="button" onClick={openAddSheet}>
          + レシピを登録
        </button>
      </section>

      <section className={styles.section}>
        {recipes.map((recipe) => (
          <button
            className={`${styles.card} ${styles.recipeSummaryCard}`}
            key={recipe.id}
            type="button"
            onClick={() => openRecipe(recipe)}
          >
            <span className={styles.cardRow}>
              <span className={styles.cardTitle}>{recipe.title}</span>
              <span className={styles.monoText}>{recipe.cookingTimeMinutes}min</span>
            </span>
            <span className={styles.cardDescription}>{recipe.description}</span>
            <span className={styles.cardMeta}>
              足りない食材 {findMissingIngredients(recipe, fridgeItems).length}件
            </span>
            <span className={styles.chipRow}>
              {[...recipe.tags, ...recipe.burdenTags].slice(0, 5).map((tag) => (
                <span className={styles.chip} key={tag}>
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
          <div className={styles.modalHeader}>
            <div>
              <h2 className={styles.modalTitle}>{selectedRecipe.title}</h2>
              <p className={styles.modalDescription}>{selectedRecipe.description}</p>
            </div>
            <div className={styles.recipeStats}>
              <span className={styles.monoText}>{selectedRecipe.cookingTimeMinutes}min</span>
              <span>{selectedRecipe.servings}人分</span>
            </div>
          </div>
          <div className={`${styles.chipRow} ${styles.sheetChips}`}>
            {[...selectedRecipe.tags, ...selectedRecipe.burdenTags].map((tag) => (
              <span className={styles.chip} key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <RecipeSupportDetails recipe={selectedRecipe} />
          {selectedRecipe.needs.length > 0 && (
            <div className={styles.sheetSection}>
              <div className={styles.sectionLabel}>使う食材</div>
              <div className={styles.chipRow}>
                {selectedRecipe.needs.map((name) => (
                  <span className={styles.chip} key={name}>
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className={styles.sheetSection}>
            <RecipeFridgeCheck fridgeItems={fridgeItems} recipe={selectedRecipe} />
          </div>
          <button
            className={`${styles.btnPrimary} ${styles.sheetAction}`}
            type="button"
            onClick={addSelectedMissingToShopping}
          >
            足りない食材を買い出しへ追加
          </button>
          {shoppingStatus && <p className={styles.copyStatus}>{shoppingStatus}</p>}
          <RecipePrepNotes recipe={selectedRecipe} />
          <div className={styles.sectionLabel}>手順</div>
          <ol className={styles.stepList}>
            {selectedRecipe.steps.map((step, index) => (
              <li className={styles.stepItem} key={step}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {selectedRecipe.seasoningTemplate && (
            <div className={styles.sheetSection}>
              <RecipeSeasoningMemo recipe={selectedRecipe} />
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
          <div className={styles.formStack}>
            <input
              className={styles.input}
              placeholder="料理名"
              value={form.title}
              onChange={(event) => updateForm({ title: event.target.value })}
            />
            <input
              className={styles.input}
              placeholder="一言メモ（例：シンプルで満足感のある定番）"
              value={form.description}
              onChange={(event) => updateForm({ description: event.target.value })}
            />
            <div className={styles.formRow}>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>調理時間（分）</span>
                <input
                  className={styles.input}
                  type="number"
                  value={form.cookingTimeMinutes}
                  onChange={(event) => updateForm({ cookingTimeMinutes: event.target.value })}
                />
              </label>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>何人分</span>
                <input
                  className={styles.input}
                  type="number"
                  value={form.servings}
                  onChange={(event) => updateForm({ servings: event.target.value })}
                />
              </label>
            </div>
            <div className={styles.fieldStack}>
              <span className={styles.inputLabel}>タグ</span>
              <div className={recipeStyles.tagGroupList}>
                {RECIPE_TAG_GROUPS.map((group) => (
                  <div className={recipeStyles.tagGroup} key={group.label}>
                    <span className={recipeStyles.tagGroupLabel}>{group.label}</span>
                    <div className={styles.pillSelect}>
                      {group.options.map((tag) => {
                        const selected = splitCommaText(form.tags).includes(tag);

                        return (
                          <button
                            className={`${styles.pill} ${selected ? styles.selected : ''}`}
                            type="button"
                            key={tag}
                            aria-pressed={selected}
                            onClick={() => toggleRecipeTag(tag)}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.fieldStack}>
              <span className={styles.inputLabel}>負担タグ</span>
              <div className={styles.pillSelect}>
                {BURDEN_TAG_OPTIONS.map((tag) => {
                  const selected = splitBurdenTags(form.burdenTags).includes(tag);

                  return (
                    <button
                      className={`${styles.pill} ${selected ? styles.selected : ''}`}
                      type="button"
                      key={tag}
                      aria-pressed={selected}
                      onClick={() => toggleBurdenTag(tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className={styles.fieldStack}>
              <span className={styles.inputLabel}>材料</span>
              <div className={recipeStyles.ingredientFormList}>
                {form.ingredients.map((ingredient, index) => {
                  const nameSuggestions = filterPrefixSuggestions(
                    ingredient.name,
                    ingredientSuggestions
                  );
                  const unitSuggestions = filterPrefixSuggestions(
                    ingredient.unit,
                    INGREDIENT_UNIT_SUGGESTIONS
                  );
                  const showNameSuggestions =
                    activeIngredientSuggestion?.index === index &&
                    activeIngredientSuggestion.field === 'name' &&
                    nameSuggestions.length > 0;
                  const showUnitSuggestions =
                    activeIngredientSuggestion?.index === index &&
                    activeIngredientSuggestion.field === 'unit' &&
                    unitSuggestions.length > 0;

                  return (
                    <div className={recipeStyles.ingredientFormRow} key={index}>
                      <div
                        className={`${recipeStyles.inputWrap} ${recipeStyles.ingredientNameWrap}`}
                      >
                        <input
                          className={`${styles.input} ${recipeStyles.ingredientNameInput}`}
                          placeholder="食材名"
                          value={ingredient.name}
                          onChange={(event) => {
                            updateIngredient(index, { name: event.target.value });
                            setActiveIngredientSuggestion({ field: 'name', index });
                          }}
                          onFocus={() => setActiveIngredientSuggestion({ field: 'name', index })}
                          onBlur={hideIngredientSuggestions}
                        />
                        {showNameSuggestions && (
                          <div className={recipeStyles.suggestions}>
                            {nameSuggestions.map((suggestion) => (
                              <button
                                className={recipeStyles.suggestion}
                                key={suggestion.name}
                                type="button"
                                onMouseDown={(event) => {
                                  event.preventDefault();
                                  updateIngredient(index, { name: suggestion.name });
                                  setActiveIngredientSuggestion(null);
                                }}
                              >
                                {suggestion.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <input
                        className={`${styles.input} ${recipeStyles.ingredientQuantityInput}`}
                        inputMode="decimal"
                        placeholder="量"
                        type="number"
                        value={ingredient.quantity}
                        onChange={(event) =>
                          updateIngredient(index, { quantity: event.target.value })
                        }
                      />
                      <div className={recipeStyles.inputWrap}>
                        <input
                          className={`${styles.input} ${recipeStyles.ingredientUnitInput}`}
                          placeholder="単位"
                          value={ingredient.unit}
                          onChange={(event) => {
                            updateIngredient(index, { unit: event.target.value });
                            setActiveIngredientSuggestion({ field: 'unit', index });
                          }}
                          onFocus={() => setActiveIngredientSuggestion({ field: 'unit', index })}
                          onBlur={hideIngredientSuggestions}
                        />
                        {showUnitSuggestions && (
                          <div className={recipeStyles.suggestions}>
                            {unitSuggestions.map((suggestion) => (
                              <button
                                className={recipeStyles.suggestion}
                                key={suggestion.name}
                                type="button"
                                onMouseDown={(event) => {
                                  event.preventDefault();
                                  updateIngredient(index, { unit: suggestion.name });
                                  setActiveIngredientSuggestion(null);
                                }}
                              >
                                {suggestion.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        className={`${styles.iconButton} ${recipeStyles.ingredientRemoveButton}`}
                        type="button"
                        aria-label={`${ingredient.name || '材料'}を削除`}
                        onClick={() => removeIngredient(index)}
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
              <button className={styles.btnGhost} type="button" onClick={addIngredient}>
                + 材料を追加
              </button>
            </div>
            <div className={styles.fieldStack}>
              <span className={styles.inputLabel}>道具</span>
              <div className={styles.pillSelect}>
                {TOOL_OPTIONS.map((tool) => {
                  const selected = splitCommaText(form.tools).includes(tool);

                  return (
                    <button
                      className={`${styles.pill} ${selected ? styles.selected : ''}`}
                      type="button"
                      key={tool}
                      aria-pressed={selected}
                      onClick={() => toggleTool(tool)}
                    >
                      {tool}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>味付けメモ（任意）</span>
              <input
                className={styles.input}
                placeholder="材料に書ききれない味付けの考え方だけ"
                value={form.seasoningTemplate}
                onChange={(event) => updateForm({ seasoningTemplate: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>下準備メモ（任意）</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder={'玉ねぎはスライサーで薄切り\n鶏肉はキッチンバサミで切ってOK'}
                rows={3}
                value={form.prepNotes}
                onChange={(event) => updateForm({ prepNotes: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>手順</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder={
                  '1. 玉ねぎをスライサーで薄切りにする\n2. 鶏肉をキッチンバサミで切る\n3. 油を熱して炒める\n4. 味付けして完成'
                }
                rows={5}
                value={form.steps}
                onChange={(event) => updateForm({ steps: event.target.value })}
              />
            </label>
            <button
              className={styles.btnPrimary}
              type="button"
              disabled={isSavingRecipe}
              onClick={addRecipe}
            >
              {isSavingRecipe ? '保存中...' : '登録する'}
            </button>
            {recipeFormStatus && <p className={styles.copyStatus}>{recipeFormStatus}</p>}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default RecipesPage;
