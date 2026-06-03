import { useState } from 'react';
import BottomSheet from '../components/BottomSheet';
import type { BurdenTag, Recipe } from '../types/domain';
import type { RecipesPageProps } from '../types/pageProps';

type RecipeForm = {
  title: string;
  description: string;
  cookingTimeMinutes: string;
  servings: string;
  tags: string;
  burdenTags: string;
  needs: string;
  steps: string;
};

const initialRecipeForm: RecipeForm = {
  title: '',
  description: '',
  cookingTimeMinutes: '20',
  servings: '2',
  tags: '',
  burdenTags: '',
  needs: '',
  steps: '',
};

const burdenTagOptions: BurdenTag[] = [
  '包丁なし',
  '10分以内',
  'ワンパン',
  'レンジ',
  '洗い物少ない',
  '切る食材少ない',
  '味付け固定',
  '彼向けOK',
];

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

// 入力された負担タグを既知のタグだけに絞る。
function splitBurdenTags(text: string) {
  return splitCommaText(text).filter((tag): tag is BurdenTag =>
    burdenTagOptions.includes(tag as BurdenTag)
  );
}

function RecipesPage({ recipes, setRecipes }: RecipesPageProps) {
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(initialRecipeForm);

  function updateForm(value: Partial<RecipeForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  function addRecipe() {
    if (!form.title) return;

    const ingredients = splitCommaText(form.needs).map((name) => ({
      name,
      quantity: 1,
      unit: '個',
    }));

    const newRecipe: Recipe = {
      id: crypto.randomUUID(),
      title: form.title,
      description: form.description,
      cookingTimeMinutes: Number(form.cookingTimeMinutes) || 20,
      servings: Number(form.servings) || 2,
      ingredients,
      steps: splitStepText(form.steps),
      tags: splitCommaText(form.tags),
      needs: splitCommaText(form.needs),
      burdenTags: splitBurdenTags(form.burdenTags),
    };

    setRecipes((current) => [...current, newRecipe]);
    setForm(initialRecipeForm);
    setIsAddOpen(false);
  }

  return (
    <div>
      <header className="screenHeader">
        <div className="screenDate">MY RECIPES</div>
        <h1 className="screenTitle">レシピ帳</h1>
      </header>

      <section className="section">
        <button className="btnPrimary" type="button" onClick={() => setIsAddOpen(true)}>
          + レシピを登録
        </button>
      </section>

      <section className="section">
        {recipes.map((recipe) => (
          <button
            className="card recipeSummaryCard"
            key={recipe.id}
            type="button"
            onClick={() => setSelectedRecipe(recipe)}
          >
            <span className="cardRow">
              <span className="cardTitle">{recipe.title}</span>
              <span className="monoText">{recipe.cookingTimeMinutes}min</span>
            </span>
            <span className="cardDescription">{recipe.description}</span>
            <span className="chipRow">
              {[...recipe.tags, ...recipe.burdenTags].slice(0, 5).map((tag) => (
                <span className="chip" key={tag}>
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
          <div className="modalHeader">
            <div>
              <h2 className="modalTitle">{selectedRecipe.title}</h2>
              <p className="modalDescription">{selectedRecipe.description}</p>
            </div>
            <div className="recipeStats">
              <span className="monoText">{selectedRecipe.cookingTimeMinutes}min</span>
              <span>{selectedRecipe.servings}人分</span>
            </div>
          </div>
          <div className="chipRow sheetChips">
            {[...selectedRecipe.tags, ...selectedRecipe.burdenTags].map((tag) => (
              <span className="chip" key={tag}>
                {tag}
              </span>
            ))}
          </div>
          <div className="sectionLabel">手順</div>
          <ol className="stepList">
            {selectedRecipe.steps.map((step, index) => (
              <li className="stepItem" key={step}>
                <span className="stepNumber">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {selectedRecipe.needs.length > 0 && (
            <div className="sheetSection">
              <div className="sectionLabel">使う食材</div>
              <div className="chipRow">
                {selectedRecipe.needs.map((name) => (
                  <span className="chip" key={name}>
                    {name}
                  </span>
                ))}
              </div>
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
          <div className="formStack">
            <input
              className="input"
              placeholder="料理名"
              value={form.title}
              onChange={(event) => updateForm({ title: event.target.value })}
            />
            <input
              className="input"
              placeholder="一言メモ（例：シンプルで満足感のある定番）"
              value={form.description}
              onChange={(event) => updateForm({ description: event.target.value })}
            />
            <div className="formRow">
              <label className="fieldStack">
                <span className="inputLabel">調理時間（分）</span>
                <input
                  className="input"
                  type="number"
                  value={form.cookingTimeMinutes}
                  onChange={(event) => updateForm({ cookingTimeMinutes: event.target.value })}
                />
              </label>
              <label className="fieldStack">
                <span className="inputLabel">何人分</span>
                <input
                  className="input"
                  type="number"
                  value={form.servings}
                  onChange={(event) => updateForm({ servings: event.target.value })}
                />
              </label>
            </div>
            <input
              className="input"
              placeholder="タグ（カンマ区切り：和食, 時短, 簡単）"
              value={form.tags}
              onChange={(event) => updateForm({ tags: event.target.value })}
            />
            <input
              className="input"
              placeholder="負担タグ（例：ワンパン, 味付け固定, 彼向けOK）"
              value={form.burdenTags}
              onChange={(event) => updateForm({ burdenTags: event.target.value })}
            />
            <input
              className="input"
              placeholder="使う食材（カンマ区切り：鶏もも肉, 玉ねぎ）"
              value={form.needs}
              onChange={(event) => updateForm({ needs: event.target.value })}
            />
            <label className="fieldStack">
              <span className="inputLabel">手順</span>
              <textarea
                className="input textarea"
                placeholder={'1. 玉ねぎを薄切りにする\n2. 油を熱して炒める\n3. 味付けして完成'}
                rows={5}
                value={form.steps}
                onChange={(event) => updateForm({ steps: event.target.value })}
              />
            </label>
            <button className="btnPrimary" type="button" onClick={addRecipe}>
              登録する
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default RecipesPage;
