import { useMemo, useState } from 'react';
import styles from '../App.module.css';
import pageStyles from './TodayMeal.module.css';
import BottomSheet from '../components/BottomSheet';
import { BURDEN_TAG_OPTIONS } from '../constants/recipeOptions';
import type { BurdenTag, Recipe } from '../types/domain';
import type { TodayMealPageProps } from '../types/pageProps';
import { daysUntilExpiry } from '../utils/dateUtils';
import {
  addMissingIngredientsToShopping,
  findMissingIngredients,
  formatIngredientText,
} from '../utils/shoppingUtils';

const peopleOptions = [1, 2];
const timeOptions = [10, 20, 30, 45];

type SuggestedRecipe = Recipe & {
  urgentMatchCount: number;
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

// 期限が近い食材を使えるレシピほど優先して提案する。
function suggestRecipe(
  recipes: Recipe[],
  urgentIngredientNames: string[],
  maxTime: number,
  selectedBurdenTags: BurdenTag[]
) {
  const filteredRecipes = recipes.filter(
    (recipe) =>
      recipe.cookingTimeMinutes <= maxTime &&
      selectedBurdenTags.every((tag) => recipe.burdenTags.includes(tag))
  );
  const scoredRecipes: SuggestedRecipe[] = filteredRecipes.map((recipe) => ({
    ...recipe,
    urgentMatchCount: recipe.needs.filter((name) => urgentIngredientNames.includes(name)).length,
  }));

  scoredRecipes.sort((a, b) => b.urgentMatchCount - a.urgentMatchCount);

  return scoredRecipes[0] ?? null;
}

// 今日のおすすめをそのままLINEなどに貼れる短い文へ整える。
function buildTodayShareText(recipe: Recipe, fridgeItems: TodayMealPageProps['fridgeItems']) {
  const missingText = findMissingIngredients(recipe, fridgeItems)
    .map(formatIngredientText)
    .join('、');
  const burdenText = recipe.burdenTags.slice(0, 4).join(' / ');

  return [
    '今日のごはん候補',
    '',
    `・${recipe.title}`,
    `目安: ${recipe.cookingTimeMinutes}分 / ${recipe.servings}人分`,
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
  const [time, setTime] = useState(20);
  const [selectedBurdenTags, setSelectedBurdenTags] = useState<BurdenTag[]>([]);
  const [suggestedRecipe, setSuggestedRecipe] = useState<SuggestedRecipe | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  const [shoppingStatus, setShoppingStatus] = useState('');

  const urgentIngredientNames = useMemo(
    () =>
      fridgeItems
        .filter((item) => item.expiresAt && daysUntilExpiry(item.expiresAt) <= 2)
        .map((item) => item.name),
    [fridgeItems]
  );

  function handleSuggest() {
    setSuggestedRecipe(suggestRecipe(recipes, urgentIngredientNames, time, selectedBurdenTags));
  }

  function toggleBurdenTag(tag: BurdenTag) {
    setSelectedBurdenTags((current) =>
      current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]
    );
  }

  function addSuggestedToShopping() {
    if (!suggestedRecipe) return;

    const result = addMissingIngredientsToShopping(shoppingItems, suggestedRecipe, fridgeItems);
    setShoppingItems(result.nextShoppingItems);
    setShoppingStatus(
      result.addedCount > 0
        ? `不足食材を${result.addedCount}件追加しました`
        : '追加できる不足食材はありません'
    );
  }

  async function copySuggestedText() {
    if (!suggestedRecipe) return;

    try {
      await navigator.clipboard.writeText(buildTodayShareText(suggestedRecipe, fridgeItems));
      setCopyStatus('コピーしました');
    } catch {
      setCopyStatus('コピーできませんでした');
    }
  }

  return (
    <div>
      <header className={styles.screenHeader}>
        <div className={styles.screenDate}>2026.06.03 WED</div>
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
        <div className={styles.sectionLabel}>人数</div>
        <div className={styles.pillSelect}>
          {peopleOptions.map((option) => (
            <button
              key={option}
              className={option === people ? `${styles.pill} ${styles.selected}` : styles.pill}
              type="button"
              onClick={() => setPeople(option)}
            >
              {option}人分
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionLabel}>使える時間</div>
        <div className={styles.pillSelect}>
          {timeOptions.map((option) => (
            <button
              key={option}
              className={option === time ? `${styles.pill} ${styles.selected}` : styles.pill}
              type="button"
              onClick={() => setTime(option)}
            >
              {option}分
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionLabel}>作りやすさの条件</div>
        <div className={styles.pillSelect}>
          {BURDEN_TAG_OPTIONS.map((tag) => (
            <button
              key={tag}
              className={
                selectedBurdenTags.includes(tag) ? `${styles.pill} ${styles.selected}` : styles.pill
              }
              type="button"
              onClick={() => toggleBurdenTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <button className={styles.btnPrimary} type="button" onClick={handleSuggest}>
          レシピを提案してもらう
        </button>
      </section>

      {suggestedRecipe && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>おすすめ</div>
          <article className={`${styles.card} ${styles.recipeSummaryCard} ${styles.emphasized}`}>
            <div className={styles.cardRow}>
              <div className={styles.cardTitle}>{suggestedRecipe.title}</div>
              <span className={styles.monoText}>{suggestedRecipe.cookingTimeMinutes}min</span>
            </div>
            <div className={styles.cardDescription}>{suggestedRecipe.description}</div>
            {suggestedRecipe.urgentMatchCount > 0 && (
              <span className={pageStyles.urgentBadge}>期限近い食材を使えます</span>
            )}
            <div className={styles.chipRow}>
              {[...suggestedRecipe.tags, ...suggestedRecipe.burdenTags].slice(0, 6).map((tag) => (
                <span className={styles.chip} key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <div className={styles.buttonStack}>
              <button
                className={`${styles.btnPrimary} ${pageStyles.inlineAction}`}
                type="button"
                onClick={addSuggestedToShopping}
              >
                買い出しリストへ追加
              </button>
              <button
                className={`${styles.btnGhost} ${pageStyles.inlineAction}`}
                type="button"
                onClick={() => setIsDetailOpen(true)}
              >
                詳細を見る
              </button>
              <button
                className={`${styles.btnGhost} ${pageStyles.inlineAction}`}
                type="button"
                onClick={copySuggestedText}
              >
                共有文をコピー
              </button>
              {shoppingStatus && <span className={pageStyles.inlineStatus}>{shoppingStatus}</span>}
              {copyStatus && <span className={pageStyles.inlineStatus}>{copyStatus}</span>}
            </div>
          </article>
        </section>
      )}

      {isDetailOpen && suggestedRecipe && (
        <BottomSheet
          ariaLabel={`${suggestedRecipe.title}の詳細`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div className={styles.modalHeader}>
            <div>
              <h2 className={styles.modalTitle}>{suggestedRecipe.title}</h2>
              <p className={styles.modalDescription}>{suggestedRecipe.description}</p>
            </div>
            <span className={styles.monoText}>{suggestedRecipe.cookingTimeMinutes}min</span>
          </div>
          <div className={`${styles.chipRow} ${styles.sheetChips}`}>
            {[...suggestedRecipe.tags, ...suggestedRecipe.burdenTags].map((tag) => (
              <span className={styles.chip} key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <RecipeSupportDetails recipe={suggestedRecipe} />
          <RecipePrepNotes recipe={suggestedRecipe} />
          <div className={styles.sectionLabel}>手順</div>
          <ol className={styles.stepList}>
            {suggestedRecipe.steps.map((step, index) => (
              <li className={styles.stepItem} key={step}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {suggestedRecipe.seasoningTemplate && (
            <div className={styles.sheetSection}>
              <RecipeSeasoningMemo recipe={suggestedRecipe} />
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  );
}

export default TodayMealPage;
