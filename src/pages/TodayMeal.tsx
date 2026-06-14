import { useMemo, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { IconClock, IconCopy, IconUser } from '@tabler/icons-react';
import styles from '../App.module.css';
import pageStyles from './TodayMeal.module.css';
import BottomSheet from '../components/BottomSheet';
import RecipeReferences from '../components/RecipeReferences';
import StepText from '../components/StepText';
import RecipeStockCheck from './Recipes/components/RecipeStockCheck';
import RecipePrepNotes from './Recipes/components/RecipePrepNotes';
import RecipeSeasoningMemo from './Recipes/components/RecipeSeasoningMemo';
import recipeStyles from './Recipes/Recipes.module.css';
import { formatServingNumber, scaleRecipeIngredients } from './Recipes/recipesUtils';
import type { Recipe } from '../types/domain';
import type { TodayMealPageProps } from '../types/pageProps';
import { daysUntilExpiry } from '../utils/dateUtils';
import {
  addIngredientToShopping,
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

// おすすめ理由を、今あるレシピ・ストック情報だけで短く作る。
function buildRecommendationReasons(
  recipe: Recipe,
  urgentMatchCount: number,
  missingCount: number
) {
  const reasons: string[] = [];

  if (urgentMatchCount > 0) reasons.push('期限近い食材を使えます');
  if (missingCount === 0) reasons.push('買い足しなしで作れそう');
  if (missingCount > 0 && missingCount <= 2) reasons.push('買い足し少なめ');
  if (recipe.cookingTimeMinutes !== undefined && recipe.cookingTimeMinutes <= 15)
    reasons.push('短時間で作れます');
  if (recipe.burdenTags.length > 0) reasons.push(recipe.burdenTags.slice(0, 2).join(' / '));

  return reasons.slice(0, 3);
}

// 今日画面では絞り込みをせず、今あるレシピから作りやすそうな3品を並べる。
function suggestRecipes(
  recipes: Recipe[],
  stockItems: TodayMealPageProps['stockItems'],
  urgentIngredientNames: string[]
) {
  const scoredRecipes: SuggestedRecipe[] = recipes.map((recipe) => {
    const missingCount = findMissingIngredients(recipe, stockItems).length;
    const urgentMatchCount = recipe.needs.filter((name) =>
      urgentIngredientNames.includes(name)
    ).length;
    const quickBonus =
      recipe.cookingTimeMinutes === undefined
        ? 0
        : recipe.cookingTimeMinutes <= 15
          ? 2
          : recipe.cookingTimeMinutes <= 30
            ? 1
            : 0;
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
    return (
      (a.cookingTimeMinutes ?? Number.MAX_SAFE_INTEGER) -
      (b.cookingTimeMinutes ?? Number.MAX_SAFE_INTEGER)
    );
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
  stockItems: TodayMealPageProps['stockItems'],
  targetPeople: number
) {
  const missingText = findMissingIngredients(recipe, stockItems)
    .map(formatIngredientText)
    .join('、');
  const burdenText = recipe.burdenTags.slice(0, 4).join(' / ');

  return [
    '今日のごはん候補',
    '',
    `・${recipe.title}`,
    `目安: ${
      recipe.cookingTimeMinutes === undefined ? '' : `${recipe.cookingTimeMinutes}分 / `
    }${formatServingNumber(targetPeople)}人分`,
    burdenText ? `負担: ${burdenText}` : '',
    `足りないもの: ${missingText || 'なし'}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function TodayMealPage({
  stockItems,
  recipes,
  setShoppingItems,
  shoppingItems,
}: TodayMealPageProps) {
  const [people, setPeople] = useState(1);
  const [peopleInput, setPeopleInput] = useState('1');
  const [selectedRecipe, setSelectedRecipe] = useState<SuggestedRecipe | null>(null);
  const [copyStatus, setCopyStatus] = useState<ActionStatus | null>(null);
  const [shoppingStatus, setShoppingStatus] = useState<ActionStatus | null>(null);

  const urgentIngredientNames = useMemo(
    () =>
      stockItems
        .filter((item) => item.expiresAt && daysUntilExpiry(item.expiresAt) <= 2)
        .map((item) => item.ingredientName),
    [stockItems]
  );

  const suggestedRecipes = useMemo(
    () => suggestRecipes(recipes, stockItems, urgentIngredientNames),
    [stockItems, recipes, urgentIngredientNames]
  );

  const adjustedSelectedRecipe = useMemo(
    () => (selectedRecipe ? adjustRecipeForPeople(selectedRecipe, people) : null),
    [people, selectedRecipe]
  );

  // 作る人数はフィルターではなく、提案後の材料量調整だけに使う。
  function updatePeople(value: string) {
    setPeopleInput(value);

    if (value === '') return;

    const nextPeople = Number(value);
    if (Number.isNaN(nextPeople) || nextPeople < 1) return;

    setPeople(nextPeople);
  }

  // 空欄のまま離れた場合は、直前の有効な人数を入力欄へ戻す。
  function restorePeopleInput() {
    if (peopleInput !== '') return;

    setPeopleInput(formatServingNumber(people));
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

  // カード全体を詳細表示の入口にする。
  function openRecipe(recipe: SuggestedRecipe) {
    setSelectedRecipe(recipe);
  }

  // role="button" のカードをキーボードでも開けるようにする。
  function handleRecommendationKeyDown(event: KeyboardEvent<HTMLElement>, recipe: SuggestedRecipe) {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    openRecipe(recipe);
  }

  // おすすめカードの共有文も、入力人数に合わせた材料量で作る。
  async function copySuggestedText(event: MouseEvent<HTMLButtonElement>, recipe: SuggestedRecipe) {
    event.stopPropagation();
    const adjustedRecipe = adjustRecipeForPeople(recipe, people);

    try {
      await navigator.clipboard.writeText(buildTodayShareText(adjustedRecipe, stockItems, people));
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
            value={peopleInput}
            onChange={(event) => updatePeople(event.target.value)}
            onBlur={restorePeopleInput}
          />
        </label>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionLabel}>今日のおすすめ</div>
        <div className={pageStyles.recommendationList}>
          {suggestedRecipes.map((recipe) => (
            <article
              className={`${styles.card} ${styles.recipeSummaryCard}`}
              key={recipe.id}
              role="button"
              tabIndex={0}
              onClick={() => openRecipe(recipe)}
              onKeyDown={(event) => handleRecommendationKeyDown(event, recipe)}
            >
              <div className={styles.cardRow}>
                <div className={styles.cardTitle}>{recipe.title}</div>
                <div className={pageStyles.recommendationMeta}>
                  <span className={styles.monoText}>
                    {recipe.cookingTimeMinutes === undefined
                      ? `${formatServingNumber(people)}人分`
                      : `${recipe.cookingTimeMinutes}min / ${formatServingNumber(people)}人分`}
                  </span>
                  <button
                    className={pageStyles.copyButton}
                    type="button"
                    aria-label={`${recipe.title}の共有文をコピー`}
                    onClick={(event) => copySuggestedText(event, recipe)}
                  >
                    <IconCopy size={16} stroke={2} aria-hidden="true" />
                  </button>
                </div>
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
              {copyStatus?.recipeId === recipe.id && (
                <span className={pageStyles.inlineStatus}>{copyStatus.text}</span>
              )}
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
          <div className={`${recipeStyles.detailHeader} ${recipeStyles.detailHeaderPlain}`}>
            <h2 className={styles.modalTitle}>{selectedRecipe.title}</h2>
            <p className={styles.modalDescription}>{selectedRecipe.description}</p>
            <p className={styles.recipeInfoText}>
              {selectedRecipe.cookingTimeMinutes !== undefined && (
                <>
                  <IconClock size={14} stroke={2} aria-hidden="true" />
                  <span>{selectedRecipe.cookingTimeMinutes}分</span>
                  <span aria-hidden="true">・</span>
                </>
              )}
              <IconUser size={14} stroke={2} aria-hidden="true" />
              <span>{formatServingNumber(people)}人分</span>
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
            <p className={recipeStyles.servingNote}>
              基準{formatServingNumber(selectedRecipe.servings)}人分を
              {formatServingNumber(people)}人分に調整
            </p>
          </div>
          <div className={styles.sheetSection}>
            <RecipeStockCheck
              stockItems={stockItems}
              onAddIngredient={addIngredientFromSuggestedToShopping}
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
          {shoppingStatus?.recipeId === selectedRecipe.id && (
            <p className={styles.copyStatus}>{shoppingStatus.text}</p>
          )}
          {selectedRecipe.prepNotes.length > 0 && (
            <div className={styles.sheetSection}>
              <RecipePrepNotes recipe={selectedRecipe} />
            </div>
          )}
          <div className={styles.sheetSection}>
            <div className={styles.sectionLabel}>手順</div>
            <StepText text={selectedRecipe.steps} />
          </div>
          {selectedRecipe.seasoningTemplate && (
            <div className={styles.sheetSection}>
              <RecipeSeasoningMemo recipe={selectedRecipe} />
            </div>
          )}
          {selectedRecipe.referenceSources.length > 0 && (
            <div className={styles.sheetSection}>
              <div className={styles.sectionLabel}>参考</div>
              <RecipeReferences references={selectedRecipe.referenceSources} />
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  );
}

export default TodayMealPage;
