import { useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import {
  IconChevronDown,
  IconClock,
  IconGripVertical,
  IconPencil,
  IconUser,
} from '@tabler/icons-react';
import { api } from '../../api/gas';
import styles from '../../App.module.css';
import BottomSheet from '../../components/BottomSheet';
import {
  BURDEN_TAG_OPTIONS,
  INGREDIENT_UNIT_SUGGESTIONS,
  RECIPE_TAG_GROUPS,
  TOOL_OPTIONS,
} from '../../constants/recipeOptions';
import type { BurdenTag, Recipe, RecipeIngredient } from '../../types/domain';
import type { RecipesPageProps } from '../../types/pageProps';
import { addIngredientToShopping, findMissingIngredients } from '../../utils/shoppingUtils';
import {
  filterPrefixSuggestions,
  uniqueSuggestionsByName,
  type PrefixSuggestion,
} from '../../utils/suggestionUtils';
import RecipeFridgeCheck from './components/RecipeFridgeCheck';
import RecipePrepNotes from './components/RecipePrepNotes';
import RecipeSeasoningMemo from './components/RecipeSeasoningMemo';
import {
  buildRecipeSheetRow,
  formatServingNumber,
  recipeToForm,
  RECIPE_SERVING_OPTIONS,
  scaleRecipeIngredients,
  splitBurdenTags,
  splitCommaText,
  toggleBurdenTagText,
  toggleCommaText,
} from './recipesUtils';
import recipeStyles from './Recipes.module.css';
import {
  createIngredientForm,
  createRecipeForm,
  type ActiveIngredientSuggestion,
  type RecipeForm,
  type RecipeIngredientForm,
  type RecipeServingMultiplier,
} from './types';

type IngredientDragState = {
  currentOverId: string | null;
  ghost: HTMLElement;
  ingredientId: string;
  offsetY: number;
};

// ============================================
// RecipesPage: レシピ帳の一覧・登録・詳細閲覧を担う画面
//
// 処理の流れ:
//   1. レシピ一覧を表示し、タップで詳細シートを開く
//   2. 詳細シートでは冷蔵庫との食材照合・買い出しリスト追加を行う
//   3. 登録ボタンからフォームシートを開き、APIへ保存する
//
// 注意:
// レシピのIDはGAS側で採番するため、新規保存後は必ず reloadRecipes を呼んで
// Spreadsheetの最新データを再取得する。
// ============================================
function RecipesPage({
  fridgeItems,
  reloadRecipes,
  recipes,
  setShoppingItems,
  shoppingItems,
}: RecipesPageProps) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [selectedServingMultiplier, setSelectedServingMultiplier] =
    useState<RecipeServingMultiplier>(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [form, setForm] = useState(createRecipeForm);
  const [shoppingStatus, setShoppingStatus] = useState('');
  const [recipeFormStatus, setRecipeFormStatus] = useState('');
  const [isSavingRecipe, setIsSavingRecipe] = useState(false);
  const [activeIngredientSuggestion, setActiveIngredientSuggestion] =
    useState<ActiveIngredientSuggestion | null>(null);
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);
  const [filterSectionOpen, setFilterSectionOpen] = useState({
    tags: false,
    time: false,
    ingredient: false,
    tools: false,
  });
  const [filterMaxTime, setFilterMaxTime] = useState<number | null>(null);
  const [filterIngredient, setFilterIngredient] = useState('');
  const [selectedFilterTools, setSelectedFilterTools] = useState<string[]>([]);
  const [draggingIngredientId, setDraggingIngredientId] = useState<string | null>(null);
  const [dragOverIngredientId, setDragOverIngredientId] = useState<string | null>(null);
  const ingredientDragRef = useRef<IngredientDragState | null>(null);

  // 詳細シートでは選んだ倍率に合わせて、材料量だけを調整したレシピを使う。
  const adjustedSelectedRecipe = useMemo(
    () =>
      selectedRecipe ? scaleRecipeIngredients(selectedRecipe, selectedServingMultiplier) : null,
    [selectedRecipe, selectedServingMultiplier]
  );

  // 冷蔵庫の食材と登録済みレシピの食材を合わせてサジェスト候補を作る。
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

  // ============================================
  // filteredRecipes: 4つのフィルター条件をANDで適用する
  //
  // タグ・道具はOR条件（どれかに一致）、時間・材料はAND条件（全て満たす）。
  // ============================================
  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      if (
        selectedFilterTags.length > 0 &&
        !selectedFilterTags.some((tag) => [...recipe.tags, ...recipe.burdenTags].includes(tag))
      ) {
        return false;
      }
      if (filterMaxTime !== null && recipe.cookingTimeMinutes > filterMaxTime) {
        return false;
      }
      if (
        filterIngredient.trim() &&
        !recipe.ingredients.some((i) => i.name.includes(filterIngredient.trim()))
      ) {
        return false;
      }
      if (
        selectedFilterTools.length > 0 &&
        !selectedFilterTools.some((tool) => recipe.tools.includes(tool))
      ) {
        return false;
      }
      return true;
    });
  }, [recipes, selectedFilterTags, filterMaxTime, filterIngredient, selectedFilterTools]);

  // フォームの特定フィールドだけを差分更新する。
  function updateForm(value: Partial<RecipeForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  // 指定インデックスの材料フィールドを差分更新する。
  function updateIngredient(index: number, value: Partial<RecipeIngredientForm>) {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? { ...ingredient, ...value } : ingredient
      ),
    }));
  }

  // onBlur直後にサジェスト選択ボタンのonClickが発火するよう、遅延してから非表示にする。
  function hideIngredientSuggestions() {
    window.setTimeout(() => setActiveIngredientSuggestion(null), 150);
  }

  // 負担タグの選択・解除を切り替える。
  function toggleBurdenTag(tag: BurdenTag) {
    updateForm({ burdenTags: toggleBurdenTagText(form.burdenTags, tag) });
  }

  // タグの選択・解除を切り替える。
  function toggleRecipeTag(tag: string) {
    updateForm({ tags: toggleCommaText(form.tags, tag) });
  }

  // 道具の選択・解除を切り替える。
  function toggleTool(tool: string) {
    updateForm({ tools: toggleCommaText(form.tools, tool) });
  }

  // 材料リストに空の入力行を追加する。
  function addIngredient() {
    setForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, createIngredientForm()],
    }));
  }

  // 指定インデックスの材料行を削除する。
  function removeIngredient(index: number) {
    setForm((current) => ({
      ...current,
      // 最後の1行は削除ではなく空行にリセットする。
      ingredients:
        current.ingredients.length === 1
          ? [createIngredientForm()]
          : current.ingredients.filter((_, ingredientIndex) => ingredientIndex !== index),
    }));
  }

  // 材料行を指定した別の材料行の位置へ移動する。
  function moveIngredientToTarget(ingredientId: string, targetIngredientId: string) {
    if (ingredientId === targetIngredientId) return;

    setForm((current) => {
      const fromIndex = current.ingredients.findIndex(
        (ingredient) => ingredient.formId === ingredientId
      );
      const toIndex = current.ingredients.findIndex(
        (ingredient) => ingredient.formId === targetIngredientId
      );
      if (fromIndex === -1 || toIndex === -1) return current;

      const nextIngredients = [...current.ingredients];
      const [movedIngredient] = nextIngredients.splice(fromIndex, 1);
      if (!movedIngredient) return current;

      nextIngredients.splice(toIndex, 0, movedIngredient);
      return { ...current, ingredients: nextIngredients };
    });
    setActiveIngredientSuggestion(null);
  }

  // 現在のポインタ位置の下にある材料カードを、ドロップ候補として記録する。
  function updateIngredientDropTarget(clientX: number, clientY: number) {
    const dragState = ingredientDragRef.current;
    if (!dragState) return;

    dragState.ghost.style.visibility = 'hidden';
    const element = document.elementFromPoint(clientX, clientY);
    dragState.ghost.style.visibility = 'visible';

    const targetCard = element?.closest<HTMLElement>('[data-ingredient-id]');
    const overId = targetCard?.dataset.ingredientId ?? null;
    const nextOverId = overId === dragState.ingredientId ? null : overId;

    if (nextOverId !== dragState.currentOverId) {
      dragState.currentOverId = nextOverId;
      setDragOverIngredientId(nextOverId);
    }
  }

  // 材料カードのコピーを作り、ドラッグ中の見た目としてbody直下へ置く。
  function startIngredientDrag(event: PointerEvent<HTMLButtonElement>, ingredientId: string) {
    const card = event.currentTarget.closest<HTMLElement>('[data-ingredient-id]');
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const ghost = card.cloneNode(true) as HTMLElement;

    Object.assign(ghost.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      opacity: '0.9',
      zIndex: '300',
      pointerEvents: 'none',
      boxShadow: '0 12px 32px rgb(0 0 0 / 18%)',
      transform: 'scale(1.02)',
      borderRadius: '10px',
      margin: '0',
      cursor: 'grabbing',
      transition: 'none',
    });
    document.body.appendChild(ghost);

    ingredientDragRef.current = {
      currentOverId: null,
      ghost,
      ingredientId,
      offsetY: event.clientY - rect.top,
    };
    setDraggingIngredientId(ingredientId);
    updateIngredientDropTarget(event.clientX, event.clientY);
  }

  // ハンドルを押した瞬間に、材料カードのドラッグを開始する。
  function handleIngredientPointerDown(
    event: PointerEvent<HTMLButtonElement>,
    ingredientId: string
  ) {
    if (form.ingredients.length <= 1) return;
    if (!event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startIngredientDrag(event, ingredientId);
  }

  // ハンドルを動かした位置へghostを追従させ、ドロップ候補を更新する。
  function handleIngredientPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const dragState = ingredientDragRef.current;
    if (!dragState) return;

    event.preventDefault();
    dragState.ghost.style.top = `${event.clientY - dragState.offsetY}px`;
    updateIngredientDropTarget(event.clientX, event.clientY);
  }

  // 並び替え操作が終わったらghostと一時状態をすべて戻す。
  function resetIngredientPointerDrag() {
    ingredientDragRef.current?.ghost.remove();
    ingredientDragRef.current = null;
    setDraggingIngredientId(null);
    setDragOverIngredientId(null);
  }

  // pointer終了時に候補があれば並び替えを確定し、captureを外す。
  function handleIngredientPointerEnd(event: PointerEvent<HTMLButtonElement>) {
    const dragState = ingredientDragRef.current;
    if (!dragState) return;

    if (dragState.currentOverId) {
      moveIngredientToTarget(dragState.ingredientId, dragState.currentOverId);
    }

    event.currentTarget.releasePointerCapture?.(event.pointerId);
    resetIngredientPointerDrag();
  }

  // 新規登録フォームシートを開く。前回のエラーとフォームをリセットする。
  function openAddSheet() {
    setRecipeFormStatus('');
    setForm(createRecipeForm());
    setEditingRecipe(null);
    setIsFormOpen(true);
  }

  // 編集フォームシートを開く。詳細シートを閉じてからフォームに既存データを流し込む。
  function openEditSheet(recipe: Recipe) {
    setSelectedRecipe(null);
    setRecipeFormStatus('');
    setForm(recipeToForm(recipe));
    setEditingRecipe(recipe);
    setIsFormOpen(true);
  }

  // ============================================
  // saveRecipe: フォームの内容をスプレッドシートへ保存する（新規追加 / 更新）
  //
  // 処理の流れ:
  //   1. タイトル未入力なら早期リターン
  //   2. editingRecipe が設定されていれば updateRecipe、なければ addRecipe を呼ぶ
  //   3. 成功後はレシピ一覧を再取得し、フォームをリセットしてシートを閉じる
  //
  // 注意:
  // 新規追加時は ID を送らない（GAS 側で採番）。
  // 更新時は editingRecipe.id を送ることで GAS 側が対象行を特定する。
  // ============================================
  async function saveRecipe() {
    if (!form.title) return;

    setIsSavingRecipe(true);
    setRecipeFormStatus('');

    const row = buildRecipeSheetRow(form);
    const result = editingRecipe
      ? await api.updateRecipe(editingRecipe.id, row)
      : await api.addRecipe(row);

    if (!result.success) {
      setRecipeFormStatus(result.error || 'レシピを保存できませんでした');
      setIsSavingRecipe(false);
      return;
    }

    await reloadRecipes();
    setForm(createRecipeForm());
    setEditingRecipe(null);
    setIsSavingRecipe(false);
    setIsFormOpen(false);
  }

  // フィルタータグの選択・解除を切り替える。
  function toggleFilterTag(tag: string) {
    setSelectedFilterTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]
    );
  }

  // フィルター道具の選択・解除を切り替える。
  function toggleFilterTool(tool: string) {
    setSelectedFilterTools((current) =>
      current.includes(tool) ? current.filter((t) => t !== tool) : [...current, tool]
    );
  }

  // フィルターセクションの開閉を切り替える。
  function toggleFilterSection(section: keyof typeof filterSectionOpen) {
    setFilterSectionOpen((current) => ({ ...current, [section]: !current[section] }));
  }

  // レシピ詳細シートを開く前に前回の買い出しステータスをリセットする。
  function openRecipe(recipe: Recipe) {
    setShoppingStatus('');
    setSelectedServingMultiplier(1);
    setSelectedRecipe(recipe);
  }

  // 表の行から選んだ不足食材だけを買い出しリストへ追加する。
  function addIngredientFromRecipeToShopping(ingredient: RecipeIngredient) {
    const result = addIngredientToShopping(shoppingItems, ingredient);
    setShoppingItems(result.nextShoppingItems);

    if (result.added) {
      setShoppingStatus(`${ingredient.name}を買い出しリストへ追加しました`);
      return;
    }

    setShoppingStatus(`${ingredient.name}はすでに買い出しリストにあります`);
  }

  return (
    <div>
      <header className={styles.screenHeader}>
        <h1 className={styles.screenTitle}>レシピ帳</h1>
      </header>

      <section className={styles.section}>
        <button className={styles.btnPrimary} type="button" onClick={openAddSheet}>
          + レシピを登録
        </button>
      </section>

      <section className={styles.section}>
        <div className={recipeStyles.filterAccordion}>
          {/* タグ */}
          <div className={recipeStyles.filterGroup}>
            <button
              className={recipeStyles.filterGroupToggle}
              type="button"
              onClick={() => toggleFilterSection('tags')}
            >
              <span>タグ</span>
              <IconChevronDown
                size={16}
                className={`${recipeStyles.filterChevron} ${filterSectionOpen.tags ? recipeStyles.filterChevronOpen : ''}`}
              />
            </button>
            {filterSectionOpen.tags && (
              <div className={recipeStyles.filterGroupBody}>
                <div className={recipeStyles.tagGroupList}>
                  {RECIPE_TAG_GROUPS.map((group) => (
                    <div className={recipeStyles.tagGroup} key={group.label}>
                      <span className={recipeStyles.tagGroupLabel}>{group.label}</span>
                      <div className={styles.pillSelect}>
                        {group.options.map((tag) => (
                          <button
                            key={tag}
                            className={`${styles.pill} ${selectedFilterTags.includes(tag) ? styles.selected : ''}`}
                            type="button"
                            aria-pressed={selectedFilterTags.includes(tag)}
                            onClick={() => toggleFilterTag(tag)}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className={recipeStyles.tagGroup}>
                    <span className={recipeStyles.tagGroupLabel}>負担タグ</span>
                    <div className={styles.pillSelect}>
                      {BURDEN_TAG_OPTIONS.map((tag) => (
                        <button
                          key={tag}
                          className={`${styles.pill} ${selectedFilterTags.includes(tag) ? styles.selected : ''}`}
                          type="button"
                          aria-pressed={selectedFilterTags.includes(tag)}
                          onClick={() => toggleFilterTag(tag)}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 調理時間 */}
          <div className={recipeStyles.filterGroup}>
            <button
              className={recipeStyles.filterGroupToggle}
              type="button"
              onClick={() => toggleFilterSection('time')}
            >
              <span>調理時間</span>
              <IconChevronDown
                size={16}
                className={`${recipeStyles.filterChevron} ${filterSectionOpen.time ? recipeStyles.filterChevronOpen : ''}`}
              />
            </button>
            {filterSectionOpen.time && (
              <div className={recipeStyles.filterGroupBody}>
                <div className={styles.pillSelect}>
                  {[15, 30, 45, 60].map((time) => (
                    <button
                      key={time}
                      className={`${styles.pill} ${filterMaxTime === time ? styles.selected : ''}`}
                      type="button"
                      aria-pressed={filterMaxTime === time}
                      onClick={() => setFilterMaxTime(filterMaxTime === time ? null : time)}
                    >
                      {time}分以内
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 材料 */}
          <div className={recipeStyles.filterGroup}>
            <button
              className={recipeStyles.filterGroupToggle}
              type="button"
              onClick={() => toggleFilterSection('ingredient')}
            >
              <span>材料</span>
              <IconChevronDown
                size={16}
                className={`${recipeStyles.filterChevron} ${filterSectionOpen.ingredient ? recipeStyles.filterChevronOpen : ''}`}
              />
            </button>
            {filterSectionOpen.ingredient && (
              <div className={recipeStyles.filterGroupBody}>
                <input
                  className={styles.input}
                  placeholder="食材名で絞り込む"
                  value={filterIngredient}
                  onChange={(event) => setFilterIngredient(event.target.value)}
                />
              </div>
            )}
          </div>

          {/* 道具 */}
          <div className={recipeStyles.filterGroup}>
            <button
              className={recipeStyles.filterGroupToggle}
              type="button"
              onClick={() => toggleFilterSection('tools')}
            >
              <span>道具</span>
              <IconChevronDown
                size={16}
                className={`${recipeStyles.filterChevron} ${filterSectionOpen.tools ? recipeStyles.filterChevronOpen : ''}`}
              />
            </button>
            {filterSectionOpen.tools && (
              <div className={recipeStyles.filterGroupBody}>
                <div className={styles.pillSelect}>
                  {TOOL_OPTIONS.map((tool) => (
                    <button
                      key={tool}
                      className={`${styles.pill} ${selectedFilterTools.includes(tool) ? styles.selected : ''}`}
                      type="button"
                      aria-pressed={selectedFilterTools.includes(tool)}
                      onClick={() => toggleFilterTool(tool)}
                    >
                      {tool}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={styles.section}>
        {filteredRecipes.map((recipe) => {
          const missingCount = findMissingIngredients(recipe, fridgeItems).length;

          return (
            <button
              className={`${styles.card} ${styles.recipeSummaryCard}`}
              key={recipe.id}
              type="button"
              onClick={() => openRecipe(recipe)}
            >
              <span className={styles.cardRow}>
                <span className={styles.cardTitle}>{recipe.title}</span>
                <span className={recipeStyles.recipeTime}>
                  <IconClock size={12} stroke={2} aria-hidden="true" />
                  {recipe.cookingTimeMinutes}min
                </span>
              </span>
              <span className={styles.cardDescription}>{recipe.description}</span>
              <span className={styles.cardMeta}>
                足りない食材 :{' '}
                <span style={{ color: missingCount > 0 ? 'var(--accent)' : undefined }}>
                  {missingCount}件
                </span>
              </span>
              <span className={styles.chipRow}>
                {[...recipe.tags, ...recipe.burdenTags].slice(0, 5).map((tag) => (
                  <span className={styles.chip} key={tag}>
                    {tag}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
        {filteredRecipes.length === 0 && selectedFilterTags.length > 0 && (
          <p className={styles.cardMeta}>該当するレシピがありません</p>
        )}
      </section>

      {selectedRecipe && adjustedSelectedRecipe && (
        <BottomSheet
          ariaLabel={`${selectedRecipe.title}の詳細`}
          onClose={() => setSelectedRecipe(null)}
        >
          <div className={recipeStyles.detailHeader}>
            <button
              className={recipeStyles.recipeEditButton}
              type="button"
              aria-label={`${selectedRecipe.title}を編集`}
              onClick={() => openEditSheet(selectedRecipe)}
            >
              <IconPencil size={24} stroke={1.5} />
            </button>
            <h2 className={styles.modalTitle}>{selectedRecipe.title}</h2>
            <p className={styles.modalDescription}>{selectedRecipe.description}</p>
            <p className={styles.recipeInfoText}>
              <IconClock size={14} stroke={2} aria-hidden="true" />
              <span>{selectedRecipe.cookingTimeMinutes}分</span>
              <span aria-hidden="true">・</span>
              <IconUser size={14} stroke={2} aria-hidden="true" />
              <span>{selectedRecipe.servings}人分</span>
            </p>
          </div>
          <div className={`${styles.chipRow} ${styles.sheetChips}`}>
            {[...selectedRecipe.tags, ...selectedRecipe.burdenTags].map((tag, index) => (
              <span className={styles.chip} key={`${tag}-${index}`}>
                {tag}
              </span>
            ))}
          </div>
          <div className={styles.sheetSection}>
            <div className={styles.sectionLabel}>材料量</div>
            <div className={recipeStyles.servingSelector}>
              {RECIPE_SERVING_OPTIONS.map((option) => {
                const selected = selectedServingMultiplier === option.multiplier;

                return (
                  <button
                    className={`${recipeStyles.servingButton} ${
                      selected ? recipeStyles.selected : ''
                    }`}
                    type="button"
                    key={option.multiplier}
                    aria-pressed={selected}
                    onClick={() => setSelectedServingMultiplier(option.multiplier)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className={recipeStyles.servingNote}>
              基準{selectedRecipe.servings}人分の
              {formatServingNumber(selectedServingMultiplier)}倍（約
              {formatServingNumber(selectedRecipe.servings * selectedServingMultiplier)}人分）
            </p>
          </div>
          <div className={styles.sheetSection}>
            <RecipeFridgeCheck
              fridgeItems={fridgeItems}
              onAddIngredient={addIngredientFromRecipeToShopping}
              recipe={adjustedSelectedRecipe}
              shoppingItems={shoppingItems}
            />
          </div>
          {selectedRecipe.tools.length > 0 && (
            <div className={styles.toolTextRow}>
              <span className={`${styles.sectionLabel} ${styles.toolTextLabel}`}>道具</span>
              <span className={styles.toolText}>{selectedRecipe.tools.join('、')}</span>
            </div>
          )}
          {shoppingStatus && <p className={styles.copyStatus}>{shoppingStatus}</p>}
          {selectedRecipe.prepNotes.length > 0 && (
            <div className={styles.sheetSection}>
              <RecipePrepNotes recipe={selectedRecipe} />
            </div>
          )}
          <div className={styles.sheetSection}>
            <div className={styles.sectionLabel}>手順</div>
            <ol className={styles.stepList}>
              {selectedRecipe.steps.map((step, index) => (
                <li className={styles.stepItem} key={step}>
                  <span className={styles.stepNumber}>{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
          {selectedRecipe.seasoningTemplate && (
            <div className={styles.sheetSection}>
              <RecipeSeasoningMemo recipe={selectedRecipe} />
            </div>
          )}
        </BottomSheet>
      )}

      {isFormOpen && (
        <BottomSheet
          ariaLabel={editingRecipe ? 'レシピを編集' : 'レシピを登録'}
          title={editingRecipe ? 'レシピを編集' : 'レシピを登録'}
          onClose={() => {
            setIsFormOpen(false);
            setEditingRecipe(null);
          }}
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
                    <div
                      className={[
                        recipeStyles.ingredientFormRow,
                        draggingIngredientId === ingredient.formId ? recipeStyles.dragging : '',
                        dragOverIngredientId === ingredient.formId ? recipeStyles.dragOver : '',
                      ].join(' ')}
                      data-ingredient-id={ingredient.formId}
                      key={ingredient.formId}
                    >
                      <button
                        className={recipeStyles.ingredientDragHandle}
                        type="button"
                        aria-label={`${ingredient.name || '材料'}を並び替え`}
                        disabled={form.ingredients.length <= 1}
                        onPointerDown={(event) =>
                          handleIngredientPointerDown(event, ingredient.formId)
                        }
                        onPointerMove={handleIngredientPointerMove}
                        onPointerUp={handleIngredientPointerEnd}
                        onPointerCancel={handleIngredientPointerEnd}
                      >
                        <IconGripVertical size={18} aria-hidden="true" />
                      </button>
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
                      <div className={recipeStyles.ingredientAmountRow}>
                        <label className={recipeStyles.compactField}>
                          <span className={recipeStyles.compactLabel}>量</span>
                          <input
                            className={`${styles.input} ${recipeStyles.ingredientQuantityInput}`}
                            inputMode="decimal"
                            placeholder="1"
                            type="number"
                            value={ingredient.quantity}
                            onChange={(event) =>
                              updateIngredient(index, { quantity: event.target.value })
                            }
                          />
                        </label>
                        <label className={recipeStyles.compactField}>
                          <span className={recipeStyles.compactLabel}>単位</span>
                          <div className={recipeStyles.inputWrap}>
                            <input
                              className={`${styles.input} ${recipeStyles.ingredientUnitInput}`}
                              placeholder="個"
                              value={ingredient.unit}
                              onChange={(event) => {
                                updateIngredient(index, { unit: event.target.value });
                                setActiveIngredientSuggestion({ field: 'unit', index });
                              }}
                              onFocus={() =>
                                setActiveIngredientSuggestion({ field: 'unit', index })
                              }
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
                        </label>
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
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>味付けメモ（任意）</span>
              <input
                className={styles.input}
                placeholder="材料に書ききれない味付けの考え方だけ"
                value={form.seasoningTemplate}
                onChange={(event) => updateForm({ seasoningTemplate: event.target.value })}
              />
            </label>
            <button
              className={styles.btnPrimary}
              type="button"
              disabled={isSavingRecipe}
              onClick={saveRecipe}
            >
              {isSavingRecipe ? '保存中...' : editingRecipe ? '更新する' : '登録する'}
            </button>
            {recipeFormStatus && <p className={styles.copyStatus}>{recipeFormStatus}</p>}
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default RecipesPage;
