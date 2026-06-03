import { useMemo, useState } from 'react';
import BottomSheet from '../components/BottomSheet';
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
const burdenOptions: BurdenTag[] = ['包丁なし', '10分以内', 'ワンパン', 'レンジ', '彼向けOK'];

type SuggestedRecipe = Recipe & {
  urgentMatchCount: number;
};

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
      <header className="screenHeader">
        <div className="screenDate">2026.06.03 WED</div>
        <h1 className="screenTitle">今日、何つくる？</h1>
      </header>

      {urgentIngredientNames.length > 0 && (
        <section className="section">
          <div className="noticeCard">
            <div className="noticeLabel">もうすぐ期限切れ</div>
            <p className="noticeText">{urgentIngredientNames.join('、')} を早めに使いましょう</p>
          </div>
        </section>
      )}

      <section className="section">
        <div className="sectionLabel">人数</div>
        <div className="pillSelect">
          {peopleOptions.map((option) => (
            <button
              key={option}
              className={option === people ? 'pill selected' : 'pill'}
              type="button"
              onClick={() => setPeople(option)}
            >
              {option}人分
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="sectionLabel">使える時間</div>
        <div className="pillSelect">
          {timeOptions.map((option) => (
            <button
              key={option}
              className={option === time ? 'pill selected' : 'pill'}
              type="button"
              onClick={() => setTime(option)}
            >
              {option}分
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="sectionLabel">避けたい負担</div>
        <div className="pillSelect">
          {burdenOptions.map((tag) => (
            <button
              key={tag}
              className={selectedBurdenTags.includes(tag) ? 'pill selected' : 'pill'}
              type="button"
              onClick={() => toggleBurdenTag(tag)}
            >
              {tag}
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <button className="btnPrimary" type="button" onClick={handleSuggest}>
          レシピを提案してもらう
        </button>
      </section>

      {suggestedRecipe && (
        <section className="section">
          <div className="sectionLabel">おすすめ</div>
          <article className="card recipeSummaryCard emphasized">
            <div className="cardRow">
              <div className="cardTitle">{suggestedRecipe.title}</div>
              <span className="monoText">{suggestedRecipe.cookingTimeMinutes}min</span>
            </div>
            <div className="cardDescription">{suggestedRecipe.description}</div>
            {suggestedRecipe.urgentMatchCount > 0 && (
              <span className="urgentBadge">期限近い食材を使えます</span>
            )}
            <div className="chipRow">
              {[...suggestedRecipe.tags, ...suggestedRecipe.burdenTags].slice(0, 6).map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <div className="buttonStack">
              <button
                className="btnPrimary inlineAction"
                type="button"
                onClick={addSuggestedToShopping}
              >
                買い出しリストへ追加
              </button>
              <button
                className="btnGhost inlineAction"
                type="button"
                onClick={() => setIsDetailOpen(true)}
              >
                詳細を見る
              </button>
              <button className="btnGhost inlineAction" type="button" onClick={copySuggestedText}>
                共有文をコピー
              </button>
              {shoppingStatus && <span className="inlineStatus">{shoppingStatus}</span>}
              {copyStatus && <span className="inlineStatus">{copyStatus}</span>}
            </div>
          </article>
        </section>
      )}

      {isDetailOpen && suggestedRecipe && (
        <BottomSheet
          ariaLabel={`${suggestedRecipe.title}の詳細`}
          onClose={() => setIsDetailOpen(false)}
        >
          <div className="modalHeader">
            <div>
              <h2 className="modalTitle">{suggestedRecipe.title}</h2>
              <p className="modalDescription">{suggestedRecipe.description}</p>
            </div>
            <span className="monoText">{suggestedRecipe.cookingTimeMinutes}min</span>
          </div>
          <div className="chipRow sheetChips">
            {[...suggestedRecipe.tags, ...suggestedRecipe.burdenTags].map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <RecipeSupportDetails recipe={suggestedRecipe} />
          <div className="sectionLabel">手順</div>
          <ol className="stepList">
            {suggestedRecipe.steps.map((step, index) => (
              <li className="stepItem" key={step}>
                <span className="stepNumber">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </BottomSheet>
      )}
    </div>
  );
}

export default TodayMealPage;
