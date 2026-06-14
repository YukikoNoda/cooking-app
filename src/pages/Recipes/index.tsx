import { useMemo, useState } from 'react';
import { IconClock } from '@tabler/icons-react';
import { api } from '../../api/gas';
import styles from '../../App.module.css';
import type { Recipe, RecipeIngredient } from '../../types/domain';
import type { RecipesPageProps } from '../../types/pageProps';
import { addIngredientToShopping, findMissingIngredients } from '../../utils/shoppingUtils';
import { uniqueSuggestionsByName, type PrefixSuggestion } from '../../utils/suggestionUtils';
import RecipeDetailSheet from './components/RecipeDetailSheet';
import RecipeFilterSection from './components/RecipeFilterSection';
import RecipeFormSheet from './components/RecipeFormSheet';
import { useRecipeFilter } from './hooks/useRecipeFilter';
import { useRecipeForm } from './hooks/useRecipeForm';
import recipeStyles from './Recipes.module.css';
import {
  formatRecipeActivity,
  scaleRecipeIngredients,
  sortRecipesByRecentActivity,
} from './recipesUtils';
import type { RecipeServingMultiplier } from './types';

// ============================================
// RecipesPage: レシピ帳の一覧・登録・詳細閲覧を担う画面
//
// 処理の流れ:
//   1. レシピ一覧を表示し、タップで詳細シートを開く
//   2. 詳細シートではストックとの食材照合・買い出しリスト追加を行う
//   3. 登録ボタンからフォームシートを開き、APIへ保存する
//
// 注意:
// レシピのIDはGAS側で採番するため、新規保存後は必ず reloadRecipes を呼んで
// Spreadsheetの最新データを再取得する。
// ============================================
function RecipesPage({
  stockItems,
  reloadRecipes,
  recipes,
  isLoadingRecipes,
  setShoppingItems,
  shoppingItems,
}: RecipesPageProps) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [selectedServingMultiplier, setSelectedServingMultiplier] =
    useState<RecipeServingMultiplier>(1);
  const [cookingRecipeId, setCookingRecipeId] = useState<string | null>(null);
  const [shoppingStatus, setShoppingStatus] = useState('');

  const recipeFilter = useRecipeFilter(recipes);
  const recipeForm = useRecipeForm({ reloadRecipes });
  const hasNoRecipes = recipes.length === 0 && !isLoadingRecipes;

  // 詳細シートでは選んだ倍率に合わせて、材料量だけを調整したレシピを使う。
  const adjustedSelectedRecipe = useMemo(
    () =>
      selectedRecipe ? scaleRecipeIngredients(selectedRecipe, selectedServingMultiplier) : null,
    [selectedRecipe, selectedServingMultiplier]
  );

  // レシピ一覧は、作った日・更新日・作成日の中で最新の動きがあった順に並べる。
  const sortedFilteredRecipes = useMemo(
    () => sortRecipesByRecentActivity(recipeFilter.filteredRecipes),
    [recipeFilter.filteredRecipes]
  );

  // ストックの食材と登録済みレシピの食材を合わせてサジェスト候補を作る。
  const ingredientSuggestions = useMemo(() => {
    const stockSuggestions: PrefixSuggestion[] = stockItems.map((item) => ({
      kana: '',
      name: item.ingredientName,
    }));
    const recipeSuggestions: PrefixSuggestion[] = recipes.flatMap((recipe) =>
      recipe.ingredients.map((ingredient) => ({
        kana: '',
        name: ingredient.name,
      }))
    );

    return uniqueSuggestionsByName([...stockSuggestions, ...recipeSuggestions]);
  }, [stockItems, recipes]);

  // レシピ詳細シートを開く前に前回の買い出しステータスをリセットする。
  function openRecipe(recipe: Recipe) {
    setShoppingStatus('');
    setSelectedServingMultiplier(1);
    setSelectedRecipe(recipe);
  }

  // 詳細シートを閉じてから編集フォームを開く。
  function handleEditRecipe(recipe: Recipe) {
    setSelectedRecipe(null);
    recipeForm.openEditSheet(recipe);
  }

  // 作った日をGASへ送り、一覧の並び替えに使うlastCookedAtを更新する。
  async function handleCookRecipe(recipe: Recipe, cookedAt: string) {
    setCookingRecipeId(recipe.id);
    setShoppingStatus('');

    const result = await api.cookRecipe(recipe.id, cookedAt);
    if (!result.success) {
      setShoppingStatus(result.error || '作った日の登録に失敗しました');
      setCookingRecipeId(null);
      return;
    }

    setSelectedRecipe({ ...recipe, lastCookedAt: cookedAt });
    setShoppingStatus('作った日を登録しました');
    await reloadRecipes();
    setCookingRecipeId(null);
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
        <button className={styles.btnPrimary} type="button" onClick={recipeForm.openAddSheet}>
          + レシピを登録
        </button>
      </section>

      <section className={styles.section}>
        <RecipeFilterSection controller={recipeFilter} />
      </section>

      <section className={styles.section}>
        {sortedFilteredRecipes.map((recipe) => {
          const missingCount = findMissingIngredients(recipe, stockItems).length;

          return (
            <button
              className={`${styles.card} ${styles.recipeSummaryCard}`}
              key={recipe.id}
              type="button"
              onClick={() => openRecipe(recipe)}
            >
              <span className={styles.cardRow}>
                <span className={styles.cardTitle}>{recipe.title}</span>
                {recipe.cookingTimeMinutes !== undefined && (
                  <span className={recipeStyles.recipeTime}>
                    <IconClock size={12} stroke={2} aria-hidden="true" />
                    {recipe.cookingTimeMinutes}min
                  </span>
                )}
              </span>
              <span className={styles.cardDescription}>{recipe.description}</span>
              <span className={styles.cardMeta}>
                足りない食材 :{' '}
                <span style={{ color: missingCount > 0 ? 'var(--accent)' : undefined }}>
                  {missingCount}件
                </span>
              </span>
              <span className={styles.cardMeta}>{formatRecipeActivity(recipe)}</span>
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
        {isLoadingRecipes && recipes.length === 0 && (
          <p className={styles.cardMeta}>レシピを読み込み中...</p>
        )}
        {hasNoRecipes && <p className={styles.cardMeta}>レシピがまだありません</p>}
        {!hasNoRecipes && sortedFilteredRecipes.length === 0 && recipeFilter.hasActiveFilters && (
          <p className={styles.cardMeta}>該当するレシピがありません</p>
        )}
      </section>

      {selectedRecipe && adjustedSelectedRecipe && (
        <RecipeDetailSheet
          adjustedRecipe={adjustedSelectedRecipe}
          stockItems={stockItems}
          recipe={selectedRecipe}
          selectedServingMultiplier={selectedServingMultiplier}
          shoppingItems={shoppingItems}
          shoppingStatus={shoppingStatus}
          onAddIngredient={addIngredientFromRecipeToShopping}
          onClose={() => setSelectedRecipe(null)}
          onCook={handleCookRecipe}
          onEdit={handleEditRecipe}
          onServingMultiplierChange={setSelectedServingMultiplier}
          isCooking={cookingRecipeId === selectedRecipe.id}
        />
      )}

      {recipeForm.isFormOpen && (
        <RecipeFormSheet
          controller={recipeForm}
          ingredientSuggestions={ingredientSuggestions}
          onClose={recipeForm.closeForm}
        />
      )}
    </div>
  );
}

export default RecipesPage;
