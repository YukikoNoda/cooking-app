import { useMemo, useState } from 'react'
import { sampleRecipes } from '../constants/sampleData'
import type { CookingTimeRange } from '../types/domain'

const servingOptions = [1, 2, 3]
const timeOptions: CookingTimeRange[] = ['15分以内', '30分以内', '60分以内']

const timeLimitByRange: Record<CookingTimeRange, number> = {
  '15分以内': 15,
  '30分以内': 30,
  '60分以内': 60,
}

// 選択した人数と時間に近いレシピを返す。
function findSuggestedRecipe(servings: number, timeRange: CookingTimeRange) {
  const timeLimit = timeLimitByRange[timeRange]

  return (
    sampleRecipes.find(
      (recipe) =>
        recipe.servings <= servings && recipe.cookingTimeMinutes <= timeLimit,
    ) ?? sampleRecipes[0]
  )
}

function TodayMealPage() {
  const [servings, setServings] = useState(2)
  const [timeRange, setTimeRange] = useState<CookingTimeRange>('30分以内')

  const suggestedRecipe = useMemo(
    () => findSuggestedRecipe(servings, timeRange),
    [servings, timeRange],
  )

  return (
    <>
      <section className="pageHeader">
        <span className="pageEyebrow">今日の料理決定</span>
        <h2 className="pageTitle">人数と時間から、今日作るものを選ぶ</h2>
        <p className="pageLead">
          まずはローカルのサンプルレシピから提案します。冷蔵庫データとの照合は次の段階で追加します。
        </p>
      </section>

      <div className="toolGrid">
        <section className="panel" aria-labelledby="meal-condition-title">
          <div className="panelHeader">
            <h3 className="panelTitle" id="meal-condition-title">
              条件
            </h3>
            <p className="panelDescription">食べる人数と調理時間を選びます。</p>
          </div>
          <div className="panelBody">
            <div className="fieldGroup">
              <span className="fieldLabel">人数</span>
              <div className="segmentedControl" role="group" aria-label="人数">
                {servingOptions.map((option) => (
                  <button
                    key={option}
                    className={
                      option === servings ? 'optionButton selected' : 'optionButton'
                    }
                    type="button"
                    onClick={() => setServings(option)}
                  >
                    {option}人
                  </button>
                ))}
              </div>
            </div>

            <div className="fieldGroup">
              <span className="fieldLabel">調理時間</span>
              <div className="segmentedControl" role="group" aria-label="調理時間">
                {timeOptions.map((option) => (
                  <button
                    key={option}
                    className={
                      option === timeRange ? 'optionButton selected' : 'optionButton'
                    }
                    type="button"
                    onClick={() => setTimeRange(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="panel" aria-labelledby="suggestion-title">
          <div className="recipeResult">
            <div className="resultHero">
              <div className="resultTagList">
                {suggestedRecipe.tags.map((tag) => (
                  <span className="tag" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="panelTitle" id="suggestion-title">
                {suggestedRecipe.title}
              </h3>
              <div className="metaList" aria-label="レシピ情報">
                <span className="metaItem">{suggestedRecipe.servings}人分</span>
                <span className="metaItem">
                  {suggestedRecipe.cookingTimeMinutes}分
                </span>
              </div>
            </div>
            <button className="primaryButton" type="button">
              このレシピで買い出しリストを作る
            </button>
          </div>
        </section>
      </div>
    </>
  )
}

export default TodayMealPage
