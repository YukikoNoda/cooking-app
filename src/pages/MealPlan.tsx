import { useMemo, useState } from 'react';
import styles from '../App.module.css';
import pageStyles from './MealPlan.module.css';
import BottomSheet from '../components/BottomSheet';
import type {
  StockItem,
  MealAudience,
  MealPlanItem,
  MealPlanStatus,
  Recipe,
} from '../types/domain';
import type { MealPlanPageProps } from '../types/pageProps';
import {
  addMissingIngredientsForRecipes,
  findMissingIngredients,
  formatIngredientText,
} from '../utils/shoppingUtils';

type PlanForm = {
  audience: MealAudience;
  label: string;
  recipeId: string;
  status: MealPlanStatus;
};

const initialPlanForm: PlanForm = {
  audience: '自分',
  label: '今日',
  recipeId: '',
  status: '候補',
};

const labelOptions = ['今日', '明日', '今週末', '未定'];
const audienceOptions: MealAudience[] = ['自分', '彼と一緒', '未定'];
const statusOptions: MealPlanStatus[] = ['候補', '予定'];

// 共有するときに、相手が見ても分かる短い献立文を作る。
function buildShareText(
  plans: MealPlanItem[],
  recipeMap: Map<string, Recipe>,
  stockItems: StockItem[]
) {
  const planned = plans.filter((plan) => plan.status === '予定');
  const candidates = plans.filter((plan) => plan.status === '候補');
  const lines = ['今日〜今週のごはん候補', ''];

  function pushPlanLine(plan: MealPlanItem) {
    const recipe = recipeMap.get(plan.recipeId);
    if (!recipe) {
      lines.push(`・${plan.label}: 未選択（${plan.audience}）`);
      return;
    }

    const missingText = findMissingIngredients(recipe, stockItems)
      .map(formatIngredientText)
      .join('、');
    const burdenText = recipe.burdenTags.slice(0, 3).join(' / ');
    const timeText =
      recipe.cookingTimeMinutes === undefined ? '' : `${recipe.cookingTimeMinutes}分 / `;

    lines.push(`・${plan.label}: ${recipe.title}（${plan.audience}）`);
    lines.push(`  目安: ${timeText}${recipe.servings}人分`);
    if (burdenText) lines.push(`  負担: ${burdenText}`);
    lines.push(`  足りないもの: ${missingText || 'なし'}`);
  }

  if (planned.length > 0) {
    lines.push('予定');
    planned.forEach(pushPlanLine);
    lines.push('');
  }

  if (candidates.length > 0) {
    lines.push('候補');
    candidates.forEach(pushPlanLine);
  }

  return lines.join('\n').trim();
}

function MealPlanPage({
  stockItems,
  mealPlans,
  recipes,
  setMealPlans,
  setShoppingItems,
  shoppingItems,
}: MealPlanPageProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState<PlanForm>({
    ...initialPlanForm,
    recipeId: recipes[0]?.id ?? '',
  });
  const [copyStatus, setCopyStatus] = useState('');
  const [shoppingStatus, setShoppingStatus] = useState('');

  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);
  const plannedMeals = mealPlans.filter((plan) => plan.status === '予定');
  const candidateMeals = mealPlans.filter((plan) => plan.status === '候補');
  const shareText = buildShareText(mealPlans, recipeMap, stockItems);

  function updateForm(value: Partial<PlanForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  function addPlan() {
    if (!form.recipeId) return;

    const newPlan: MealPlanItem = {
      id: crypto.randomUUID(),
      recipeId: form.recipeId,
      label: form.label,
      audience: form.audience,
      status: form.status,
    };

    setMealPlans((current) => [...current, newPlan]);
    setForm({ ...initialPlanForm, recipeId: recipes[0]?.id ?? '' });
    setIsAddOpen(false);
  }

  function removePlan(id: string) {
    setMealPlans((current) => current.filter((plan) => plan.id !== id));
  }

  function toggleStatus(id: string) {
    setMealPlans((current) =>
      current.map((plan) =>
        plan.id === id
          ? {
              ...plan,
              status: plan.status === '候補' ? '予定' : '候補',
            }
          : plan
      )
    );
  }

  async function copyShareText() {
    if (!shareText) return;

    try {
      await navigator.clipboard.writeText(shareText);
      setCopyStatus('コピーしました');
    } catch {
      setCopyStatus('コピーできませんでした');
    }
  }

  function addPlansToShopping() {
    const plannedRecipeIds = new Set(mealPlans.map((plan) => plan.recipeId));
    const targetRecipes = recipes.filter((recipe) => plannedRecipeIds.has(recipe.id));
    const result = addMissingIngredientsForRecipes(shoppingItems, targetRecipes, stockItems);

    setShoppingItems(result.nextShoppingItems);
    setShoppingStatus(
      result.addedCount > 0
        ? `不足食材を${result.addedCount}件追加しました`
        : '追加できる不足食材はありません'
    );
  }

  function renderPlanCard(plan: MealPlanItem) {
    const recipe = recipes.find((item) => item.id === plan.recipeId);
    const recipeTitle = recipe?.title ?? '未選択';

    return (
      <article
        className={`${styles.card} ${styles.compactCard} ${pageStyles.planCard}`}
        key={plan.id}
      >
        <div className={styles.cardRow}>
          <div>
            <div className={styles.cardTitle}>{recipeTitle}</div>
            <div className={styles.cardMeta}>
              {plan.label} ・ {plan.audience}
            </div>
          </div>
          <button className={styles.btnGhost} type="button" onClick={() => toggleStatus(plan.id)}>
            {plan.status === '候補' ? '予定へ' : '候補へ'}
          </button>
        </div>
        {recipe && (
          <div className={`${styles.chipRow} ${pageStyles.planChips}`}>
            {recipe.burdenTags.slice(0, 4).map((tag) => (
              <span className={styles.chip} key={tag}>
                {tag}
              </span>
            ))}
          </div>
        )}
        <button
          className={pageStyles.textButton}
          type="button"
          onClick={() => {
            if (window.confirm('このメモを消しますか？')) removePlan(plan.id);
          }}
        >
          このメモを消す
        </button>
      </article>
    );
  }

  return (
    <div>
      <header className={styles.screenHeader}>
        <h1 className={styles.screenTitle}>献立メモ</h1>
      </header>

      <section className={styles.section}>
        <div className={`${styles.noticeCard} ${styles.softNotice}`}>
          <div className={styles.noticeLabel}>未来の自分のための置き場</div>
          <p className={styles.noticeText}>
            完璧な献立表ではなく、今日・明日・彼と食べる日の候補だけを軽く置いておきます。
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <button className={styles.btnPrimary} type="button" onClick={() => setIsAddOpen(true)}>
          + 献立候補を追加
        </button>
      </section>

      {plannedMeals.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>予定</div>
          {plannedMeals.map(renderPlanCard)}
        </section>
      )}

      {candidateMeals.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>まだ決めない候補</div>
          {candidateMeals.map(renderPlanCard)}
        </section>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHeaderRow}>
          <div className={`${styles.sectionLabel} ${styles.flush}`}>共有文</div>
          <button className={styles.btnGhost} type="button" onClick={copyShareText}>
            コピー
          </button>
        </div>
        <pre className={pageStyles.sharePreview}>{shareText}</pre>
        {copyStatus && <p className={styles.copyStatus}>{copyStatus}</p>}
      </section>

      <section className={styles.section}>
        <button className={styles.btnPrimary} type="button" onClick={addPlansToShopping}>
          献立から買い出しリストを作る
        </button>
        {shoppingStatus && <p className={styles.copyStatus}>{shoppingStatus}</p>}
      </section>

      {isAddOpen && (
        <BottomSheet
          ariaLabel="献立候補を追加"
          title="献立候補を追加"
          onClose={() => setIsAddOpen(false)}
        >
          <div className={styles.formStack}>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>いつ作る？</span>
              <select
                className={styles.input}
                value={form.label}
                onChange={(event) => updateForm({ label: event.target.value })}
              >
                {labelOptions.map((label) => (
                  <option key={label}>{label}</option>
                ))}
              </select>
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>誰と食べる？</span>
              <select
                className={styles.input}
                value={form.audience}
                onChange={(event) => updateForm({ audience: event.target.value as MealAudience })}
              >
                {audienceOptions.map((audience) => (
                  <option key={audience}>{audience}</option>
                ))}
              </select>
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>レシピ</span>
              <select
                className={styles.input}
                value={form.recipeId}
                onChange={(event) => updateForm({ recipeId: event.target.value })}
              >
                {recipes.map((recipe) => (
                  <option key={recipe.id} value={recipe.id}>
                    {recipe.title}
                  </option>
                ))}
              </select>
            </label>
            <div className={styles.fieldStack}>
              <span className={styles.inputLabel}>扱い</span>
              <div className={styles.pillSelect}>
                {statusOptions.map((status) => (
                  <button
                    key={status}
                    className={
                      form.status === status ? `${styles.pill} ${styles.selected}` : styles.pill
                    }
                    type="button"
                    onClick={() => updateForm({ status })}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
            <button className={styles.btnPrimary} type="button" onClick={addPlan}>
              追加する
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default MealPlanPage;
