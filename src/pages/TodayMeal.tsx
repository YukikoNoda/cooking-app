import { useMemo, useState } from 'react';
import styles from '../App.module.css';
import pageStyles from './TodayMeal.module.css';
import BottomSheet from '../components/BottomSheet';
import RecipeFridgeCheck from './Recipes/components/RecipeFridgeCheck';
import { formatServingNumber, scaleRecipeIngredients } from './Recipes/recipesUtils';
import type { Recipe } from '../types/domain';
import type { TodayMealPageProps } from '../types/pageProps';
import { daysUntilExpiry } from '../utils/dateUtils';
import {
  addIngredientToShopping,
  addMissingIngredientsToShopping,
  findMissingIngredients,
  formatIngredientText,
} from '../utils/shoppingUtils';

const recommendationLimit = 3;

type SuggestedRecipe = Recipe & {
  missingCount: number;
  reasons: string[];
  score: number;
  urgentMatchCount: number;
};

type ActionStatus = {
  recipeId: string;
  text: string;
};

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

// おすすめ理由を、今あるレシピ・冷蔵庫情報だけで短く作る。
function buildRecommendationReasons(
  recipe: Recipe,
  urgentMatchCount: number,
  missingCount: number
) {
  const reasons: string[] = [];

  if (urgentMatchCount > 0) reasons.push('期限近い食材を使えます');
  if (missingCount === 0) reasons.push('買い足しなしで作れそう');
  if (missingCount > 0 && missingCount <= 2) reasons.push('買い足し少なめ');
  if (recipe.cookingTimeMinutes <= 15) reasons.push('短時間で作れます');
  if (recipe.burdenTags.length > 0) reasons.push(recipe.burdenTags.slice(0, 2).join(' / '));

  return reasons.slice(0, 3);
}

// 今日画面では絞り込みをせず、今あるレシピから作りやすそうな3品を並べる。
function suggestRecipes(
  recipes: Recipe[],
  fridgeItems: TodayMealPageProps['fridgeItems'],
  urgentIngredientNames: string[]
) {
  const scoredRecipes: SuggestedRecipe[] = recipes.map((recipe) => {
    const missingCount = findMissingIngredients(recipe, fridgeItems).length;
    const urgentMatchCount = recipe.needs.filter((name) =>
      urgentIngredientNames.includes(name)
    ).length;
    const quickBonus =
      recipe.cookingTimeMinutes <= 15 ? 2 : recipe.cookingTimeMinutes <= 30 ? 1 : 0;
    const easyBonus = recipe.burdenTags.length > 0 ? 1 : 0;

    return {
      ...recipe,
      missingCount,
      reasons: buildRecommendationReasons(recipe, urgentMatchCount, missingCount),
      score: urgentMatchCount * 5 - missingCount * 2 + quickBonus + easyBonus,
      urgentMatchCount,
    };
  });

  scoredRecipes.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.cookingTimeMinutes - b.cookingTimeMinutes;
  });

  return scoredRecipes.slice(0, recommendationLimit);
}

// 人数入力に合わせて、レシピの材料量だけを調整する。
function adjustRecipeForPeople(recipe: Recipe, people: number) {
  const baseServings = recipe.servings || people;

  return scaleRecipeIngredients(recipe, people / baseServings);
}

// 表示用のおすすめ理由を、理由が空の場合も読みやすく返す。
function recommendationReasons(recipe: SuggestedRecipe) {
  return recipe.reasons.length > 0 ? recipe.reasons : ['今日の候補に入れておきたい一品'];
}

// 今日のおすすめをそのままLINEなどに貼れる短い文へ整える。
function buildTodayShareText(
  recipe: Recipe,
  fridgeItems: TodayMealPageProps['fridgeItems'],
  targetPeople: number
) {
  const missingText = findMissingIngredients(recipe, fridgeItems)
    .map(formatIngredientText)
    .join('、');
  const burdenText = recipe.burdenTags.slice(0, 4).join(' / ');

  return [
    '今日のごはん候補',
    '',
    `・${recipe.title}`,
    `目安: ${recipe.cookingTimeMinutes}分 / ${formatServingNumber(targetPeople)}人分`,
    burdenText ? `負担: ${burdenText}` : '',
    `足りないもの: ${missingText || 'なし'}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function TodayMealPage({
  fridgeItems,
  recipes,
  setShoppingItems,
  shoppingItems,
}: TodayMealPageProps) {
  const [people, setPeople] = useState(1);
  const [selectedRecipe, setSelectedRecipe] = useState<SuggestedRecipe | null>(null);
  const [copyStatus, setCopyStatus] = useState<ActionStatus | null>(null);
  const [shoppingStatus, setShoppingStatus] = useState<ActionStatus | null>(null);

  const urgentIngredientNames = useMemo(
    () =>
      fridgeItems
        .filter((item) => item.expiresAt && daysUntilExpiry(item.expiresAt) <= 2)
        .map((item) => item.name),
    [fridgeItems]
  );

  const suggestedRecipes = useMemo(
    () => suggestRecipes(recipes, fridgeItems, urgentIngredientNames),
    [fridgeItems, recipes, urgentIngredientNames]
  );

  const adjustedSelectedRecipe = useMemo(
    () => (selectedRecipe ? adjustRecipeForPeople(selectedRecipe, people) : null),
    [people, selectedRecipe]
  );

  // 作る人数はフィルターではなく、提案後の材料量調整だけに使う。
  function updatePeople(value: string) {
    const nextPeople = Number(value);
    if (Number.isNaN(nextPeople)) return;

    setPeople(Math.max(1, nextPeople));
  }

  // おすすめカードの不足食材を、入力人数に合わせた量で買い出しリストへ追加する。
  function addSuggestedToShopping(recipe: SuggestedRecipe) {
    const adjustedRecipe = adjustRecipeForPeople(recipe, people);
    const result = addMissingIngredientsToShopping(shoppingItems, adjustedRecipe, fridgeItems);

    setShoppingItems(result.nextShoppingItems);
    setShoppingStatus({
      recipeId: recipe.id,
      text:
        result.addedCount > 0
          ? `不足食材を${result.addedCount}件追加しました`
          : '追加できる不足食材はありません',
    });
  }

  // 詳細内の材料表から、人数調整済みの不足食材を1件だけ買い出しリストへ追加する。
  function addIngredientFromSuggestedToShopping(ingredient: Recipe['ingredients'][number]) {
    if (!selectedRecipe) return;

    const result = addIngredientToShopping(shoppingItems, ingredient);
    setShoppingItems(result.nextShoppingItems);

    if (result.added) {
      setShoppingStatus({
        recipeId: selectedRecipe.id,
        text: `${ingredient.name}を買い出しリストへ追加しました`,
      });
      return;
    }

    setShoppingStatus({
      recipeId: selectedRecipe.id,
      text: `${ingredient.name}はすでに買い出しリストにあります`,
    });
  }

  // おすすめカードの共有文も、入力人数に合わせた材料量で作る。
  async function copySuggestedText(recipe: SuggestedRecipe) {
    const adjustedRecipe = adjustRecipeForPeople(recipe, people);

    try {
      await navigator.clipboard.writeText(buildTodayShareText(adjustedRecipe, fridgeItems, people));
      setCopyStatus({ recipeId: recipe.id, text: 'コピーしました' });
    } catch {
      setCopyStatus({ recipeId: recipe.id, text: 'コピーできませんでした' });
    }
  }

  return (
    <div>
      <header className={styles.screenHeader}>
        <h1 className={styles.screenTitle}>今日、何つくる？</h1>
      </header>

      {urgentIngredientNames.length > 0 && (
        <section className={styles.section}>
          <div className={styles.noticeCard}>
            <div className={styles.noticeLabel}>もうすぐ期限切れ</div>
            <p className={styles.noticeText}>
              {urgentIngredientNames.join('、')} を早めに使いましょう
            </p>
          </div>
        </section>
      )}

      <section className={styles.section}>
        <label className={styles.fieldStack}>
          <span className={styles.sectionLabel}>作る量</span>
          <input
            className={`${styles.input} ${pageStyles.peopleInput}`}
            inputMode="decimal"
            min="1"
            step="0.5"
            type="number"
            value={people}
            onChange={(event) => updatePeople(event.target.value)}
          />
        </label>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionLabel}>今日のおすすめ</div>
        <div className={pageStyles.recommendationList}>
          {suggestedRecipes.map((recipe) => (
            <article
              className={`${styles.card} ${styles.recipeSummaryCard} ${styles.emphasized}`}
              key={recipe.id}
            >
              <div className={styles.cardRow}>
                <div className={styles.cardTitle}>{recipe.title}</div>
                <span className={styles.monoText}>
                  {recipe.cookingTimeMinutes}min / {formatServingNumber(people)}人分
                </span>
              </div>
              <div className={styles.cardDescription}>{recipe.description}</div>
              <ul className={pageStyles.reasonList}>
                {recommendationReasons(recipe).map((reason) => (
                  <li className={pageStyles.reasonItem} key={reason}>
                    {reason}
                  </li>
                ))}
              </ul>
              <div className={styles.chipRow}>
                {[...recipe.tags, ...recipe.burdenTags].slice(0, 6).map((tag, index) => (
                  <span className={styles.chip} key={`${tag}-${index}`}>
                    {tag}
                  </span>
                ))}
              </div>
              <div className={styles.buttonStack}>
                <button
                  className={`${styles.btnPrimary} ${pageStyles.inlineAction}`}
                  type="button"
                  onClick={() => addSuggestedToShopping(recipe)}
                >
                  買い出しリストへ追加
                </button>
                <button
                  className={`${styles.btnGhost} ${pageStyles.inlineAction}`}
                  type="button"
                  onClick={() => setSelectedRecipe(recipe)}
                >
                  詳細を見る
                </button>
                <button
                  className={`${styles.btnGhost} ${pageStyles.inlineAction}`}
                  type="button"
                  onClick={() => copySuggestedText(recipe)}
                >
                  共有文をコピー
                </button>
                {shoppingStatus?.recipeId === recipe.id && (
                  <span className={pageStyles.inlineStatus}>{shoppingStatus.text}</span>
                )}
                {copyStatus?.recipeId === recipe.id && (
                  <span className={pageStyles.inlineStatus}>{copyStatus.text}</span>
                )}
              </div>
            </article>
          ))}
        </div>
        {recipes.length === 0 && <p className={styles.cardMeta}>レシピがまだありません</p>}
      </section>

      {selectedRecipe && adjustedSelectedRecipe && (
        <BottomSheet
          ariaLabel={`${selectedRecipe.title}の詳細`}
          onClose={() => setSelectedRecipe(null)}
        >
          <div className={styles.modalHeader}>
            <div>
              <h2 className={styles.modalTitle}>{selectedRecipe.title}</h2>
              <p className={styles.modalDescription}>{selectedRecipe.description}</p>
            </div>
            <span className={styles.monoText}>
              {selectedRecipe.cookingTimeMinutes}min / {formatServingNumber(people)}人分
            </span>
          </div>
          <div className={`${styles.chipRow} ${styles.sheetChips}`}>
            {[...selectedRecipe.tags, ...selectedRecipe.burdenTags].map((tag, index) => (
              <span className={styles.chip} key={`${tag}-${index}`}>
                {tag}
              </span>
            ))}
          </div>
          <RecipeSupportDetails recipe={selectedRecipe} />
          <RecipePrepNotes recipe={selectedRecipe} />
          <div className={styles.sheetSection}>
            <div className={styles.sectionLabel}>材料</div>
            <p className={pageStyles.servingNote}>
              基準{formatServingNumber(selectedRecipe.servings)}人分を
              {formatServingNumber(people)}人分に調整
            </p>
            <RecipeFridgeCheck
              fridgeItems={fridgeItems}
              onAddIngredient={addIngredientFromSuggestedToShopping}
              recipe={adjustedSelectedRecipe}
              shoppingItems={shoppingItems}
            />
          </div>
          <div className={styles.sectionLabel}>手順</div>
          <ol className={styles.stepList}>
            {selectedRecipe.steps.map((step, index) => (
              <li className={styles.stepItem} key={step}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {shoppingStatus?.recipeId === selectedRecipe.id && (
            <p className={styles.copyStatus}>{shoppingStatus.text}</p>
          )}
          {selectedRecipe.seasoningTemplate && (
            <div className={styles.sheetSection}>
              <RecipeSeasoningMemo recipe={selectedRecipe} />
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  );
}

export default TodayMealPage;
