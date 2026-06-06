import { IconClock, IconPencil, IconUser } from '@tabler/icons-react';
import styles from '../../../App.module.css';
import BottomSheet from '../../../components/BottomSheet';
import RecipeReferences from '../../../components/RecipeReferences';
import StepText from '../../../components/StepText';
import type { StockItem, Recipe, RecipeIngredient, ShoppingItem } from '../../../types/domain';
import { formatServingNumber, RECIPE_SERVING_OPTIONS } from '../recipesUtils';
import recipeStyles from '../Recipes.module.css';
import type { RecipeServingMultiplier } from '../types';
import RecipeStockCheck from './RecipeStockCheck';
import RecipePrepNotes from './RecipePrepNotes';
import RecipeSeasoningMemo from './RecipeSeasoningMemo';

type Props = {
  adjustedRecipe: Recipe;
  stockItems: StockItem[];
  recipe: Recipe;
  selectedServingMultiplier: RecipeServingMultiplier;
  shoppingItems: ShoppingItem[];
  shoppingStatus: string;
  onAddIngredient: (ingredient: RecipeIngredient) => void;
  onClose: () => void;
  onEdit: (recipe: Recipe) => void;
  onServingMultiplierChange: (multiplier: RecipeServingMultiplier) => void;
};

// レシピ詳細のボトムシート。ストック照合・買い出し追加・手順確認を行う。
export default function RecipeDetailSheet({
  adjustedRecipe,
  stockItems,
  recipe,
  selectedServingMultiplier,
  shoppingItems,
  shoppingStatus,
  onAddIngredient,
  onClose,
  onEdit,
  onServingMultiplierChange,
}: Props) {
  return (
    <BottomSheet ariaLabel={`${recipe.title}の詳細`} onClose={onClose}>
      <div className={recipeStyles.detailHeader}>
        <button
          className={recipeStyles.recipeEditButton}
          type="button"
          aria-label={`${recipe.title}を編集`}
          onClick={() => onEdit(recipe)}
        >
          <IconPencil size={24} stroke={1.5} />
        </button>
        <h2 className={styles.modalTitle}>{recipe.title}</h2>
        <p className={styles.modalDescription}>{recipe.description}</p>
        <p className={styles.recipeInfoText}>
          <IconClock size={14} stroke={2} aria-hidden="true" />
          <span>{recipe.cookingTimeMinutes}分</span>
          <span aria-hidden="true">・</span>
          <IconUser size={14} stroke={2} aria-hidden="true" />
          <span>{recipe.servings}人分</span>
        </p>
      </div>
      <div className={`${styles.chipRow} ${styles.sheetChips}`}>
        {[...recipe.tags, ...recipe.burdenTags].map((tag, index) => (
          <span className={styles.chip} key={`${tag}-${index}`}>
            {tag}
          </span>
        ))}
      </div>
      <div className={styles.sheetSection}>
        <div className={styles.sectionLabel}>材料量</div>
        <div className={recipeStyles.servingSelector}>
          {RECIPE_SERVING_OPTIONS.map((option) => {
            const selected = selectedServingMultiplier === option.multiplier;

            return (
              <button
                className={`${recipeStyles.servingButton} ${selected ? recipeStyles.selected : ''}`}
                type="button"
                key={option.multiplier}
                aria-pressed={selected}
                onClick={() => onServingMultiplierChange(option.multiplier)}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className={recipeStyles.servingNote}>
          基準{recipe.servings}人分の{formatServingNumber(selectedServingMultiplier)}倍（約
          {formatServingNumber(recipe.servings * selectedServingMultiplier)}人分）
        </p>
      </div>
      <div className={styles.sheetSection}>
        <RecipeStockCheck
          stockItems={stockItems}
          onAddIngredient={onAddIngredient}
          recipe={adjustedRecipe}
          shoppingItems={shoppingItems}
        />
      </div>
      {recipe.tools.length > 0 && (
        <div className={styles.toolTextRow}>
          <span className={`${styles.sectionLabel} ${styles.toolTextLabel}`}>道具</span>
          <span className={styles.toolText}>{recipe.tools.join('、')}</span>
        </div>
      )}
      {shoppingStatus && <p className={styles.copyStatus}>{shoppingStatus}</p>}
      {recipe.prepNotes.length > 0 && (
        <div className={styles.sheetSection}>
          <RecipePrepNotes recipe={recipe} />
        </div>
      )}
      <div className={styles.sheetSection}>
        <div className={styles.sectionLabel}>手順</div>
        <StepText text={recipe.steps} />
      </div>
      {recipe.seasoningTemplate && (
        <div className={styles.sheetSection}>
          <RecipeSeasoningMemo recipe={recipe} />
        </div>
      )}
      {recipe.referenceSources.length > 0 && (
        <div className={styles.sheetSection}>
          <div className={styles.sectionLabel}>参考</div>
          <RecipeReferences references={recipe.referenceSources} />
        </div>
      )}
    </BottomSheet>
  );
}
