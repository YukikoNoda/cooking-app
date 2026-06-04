import styles from '../../../App.module.css';
import type { FridgeItem, Recipe, RecipeIngredient, ShoppingItem } from '../../../types/domain';
import {
  findMissingIngredients,
  formatIngredientText,
  hasShoppingItem,
} from '../../../utils/shoppingUtils';

// 材料ごとに冷蔵庫の有無と買い出し追加操作を横並びで表示する。
export default function RecipeFridgeCheck({
  fridgeItems,
  onAddIngredient,
  recipe,
  shoppingItems,
}: {
  fridgeItems: FridgeItem[];
  onAddIngredient: (ingredient: RecipeIngredient) => void;
  recipe: Recipe;
  shoppingItems: ShoppingItem[];
}) {
  const missingIngredients = findMissingIngredients(recipe, fridgeItems);
  const missingNames = new Set(missingIngredients.map((ingredient) => ingredient.name));

  return (
    <div className={styles.ingredientTable}>
      <div className={styles.ingredientTableHeader}>
        <span className={styles.ingredientTableHeading}>材料</span>
        <span className={`${styles.ingredientTableHeading} ${styles.ingredientTableCenter}`}>
          冷蔵庫
        </span>
        <span className={`${styles.ingredientTableHeading} ${styles.ingredientTableCenter}`}>
          買い出し
        </span>
      </div>
      {recipe.ingredients.map((ingredient) => {
        const isMissing = missingNames.has(ingredient.name);
        const isAdded = hasShoppingItem(shoppingItems, ingredient.name);

        return (
          <div className={styles.ingredientTableRow} key={ingredient.name}>
            <span className={styles.ingredientTableName}>{formatIngredientText(ingredient)}</span>
            <span
              className={`${styles.ingredientTableStatus} ${
                isMissing ? styles.missingStatus : styles.availableStatus
              }`}
              aria-label={isMissing ? '冷蔵庫にない' : '冷蔵庫にある'}
            >
              {isMissing ? '不足' : '○'}
            </span>
            {isMissing ? (
              <button
                className={styles.ingredientAddButton}
                type="button"
                disabled={isAdded}
                onClick={() => onAddIngredient(ingredient)}
              >
                {isAdded ? '追加済' : '追加'}
              </button>
            ) : (
              <span className={styles.ingredientTableEmpty}>-</span>
            )}
          </div>
        );
      })}
      {missingIngredients.length === 0 && (
        <p className={`${styles.supportText} ${styles.ingredientTableMessage}`}>
          冷蔵庫にある食材で作れそうです。
        </p>
      )}
    </div>
  );
}
