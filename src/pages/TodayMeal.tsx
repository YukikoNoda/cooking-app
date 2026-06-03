import { useMemo, useState } from 'react';
import type { Recipe } from '../types/domain';
import type { TodayMealPageProps } from '../types/pageProps';
import { daysUntilExpiry } from '../utils/dateUtils';

const peopleOptions = [1, 2];
const timeOptions = [10, 20, 30, 45];

type SuggestedRecipe = Recipe & {
  urgentMatchCount: number;
};

// 期限が近い食材を使えるレシピほど優先して提案する。
function suggestRecipe(recipes: Recipe[], urgentIngredientNames: string[], maxTime: number) {
  const filteredRecipes = recipes.filter((recipe) => recipe.cookingTimeMinutes <= maxTime);
  const scoredRecipes: SuggestedRecipe[] = filteredRecipes.map((recipe) => ({
    ...recipe,
    urgentMatchCount: recipe.needs.filter((name) => urgentIngredientNames.includes(name)).length,
  }));

  scoredRecipes.sort((a, b) => b.urgentMatchCount - a.urgentMatchCount);

  return scoredRecipes[0] ?? null;
}

function TodayMealPage({ fridgeItems, recipes }: TodayMealPageProps) {
  const [people, setPeople] = useState(1);
  const [time, setTime] = useState(20);
  const [suggestedRecipe, setSuggestedRecipe] = useState<SuggestedRecipe | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const urgentIngredientNames = useMemo(
    () =>
      fridgeItems
        .filter((item) => item.expiresAt && daysUntilExpiry(item.expiresAt) <= 2)
        .map((item) => item.name),
    [fridgeItems]
  );

  function handleSuggest() {
    setSuggestedRecipe(suggestRecipe(recipes, urgentIngredientNames, time));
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
        <button className="btnPrimary" type="button" onClick={handleSuggest}>
          レシピを提案してもらう
        </button>
      </section>

      {suggestedRecipe && (
        <section className="section">
          <div className="sectionLabel">おすすめ</div>
          <button
            className="card recipeSummaryCard emphasized"
            type="button"
            onClick={() => setIsDetailOpen(true)}
          >
            <span className="cardRow">
              <span className="cardTitle">{suggestedRecipe.title}</span>
              <span className="monoText">{suggestedRecipe.cookingTimeMinutes}min</span>
            </span>
            <span className="cardDescription">{suggestedRecipe.description}</span>
            {suggestedRecipe.urgentMatchCount > 0 && (
              <span className="urgentBadge">期限近い食材を使えます</span>
            )}
            <span className="chipRow">
              {suggestedRecipe.tags.map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </span>
          </button>
        </section>
      )}

      {isDetailOpen && suggestedRecipe && (
        <div className="modalOverlay" role="presentation" onClick={() => setIsDetailOpen(false)}>
          <section
            className="bottomSheet"
            aria-label={`${suggestedRecipe.title}の詳細`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modalHandle" />
            <div className="modalHeader">
              <div>
                <h2 className="modalTitle">{suggestedRecipe.title}</h2>
                <p className="modalDescription">{suggestedRecipe.description}</p>
              </div>
              <span className="monoText">{suggestedRecipe.cookingTimeMinutes}min</span>
            </div>
            <div className="chipRow sheetChips">
              {suggestedRecipe.tags.map((tag) => (
                <span className="chip" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <div className="sectionLabel">手順</div>
            <ol className="stepList">
              {suggestedRecipe.steps.map((step, index) => (
                <li className="stepItem" key={step}>
                  <span className="stepNumber">{index + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}

export default TodayMealPage;
