import { sampleRecipes } from '../constants/sampleData';

function RecipesPage() {
  return (
    <>
      <section className="pageHeader">
        <span className="pageEyebrow">マイレシピ</span>
        <h2 className="pageTitle">自分の定番レシピをためる</h2>
        <p className="pageLead">
          レシピの登録・閲覧・編集の入口です。まずはカード一覧として構成します。
        </p>
      </section>

      <div className="cardGrid">
        {sampleRecipes.map((recipe) => (
          <article className="recipeCard" key={recipe.id}>
            <div className="resultTagList">
              {recipe.tags.slice(0, 2).map((tag) => (
                <span className="tag" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
            <h3 className="recipeCardTitle">{recipe.title}</h3>
            <div className="metaList">
              <span className="metaItem">{recipe.servings}人分</span>
              <span className="metaItem">{recipe.cookingTimeMinutes}分</span>
            </div>
            <button className="secondaryButton" type="button">
              詳細を見る
            </button>
          </article>
        ))}
      </div>
    </>
  );
}

export default RecipesPage;
