import styles from '../../../App.module.css';
import recipeStyles from '../Recipes.module.css';
import { IconCheck } from '@tabler/icons-react';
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
    <div className={recipeStyles.ingredientTable}>
      <div className={recipeStyles.ingredientTableHeader}>
        <span className={recipeStyles.ingredientTableHeading}>材料</span>
        <span
          className={`${recipeStyles.ingredientTableHeading} ${recipeStyles.ingredientTableCenter}`}
        >
          冷蔵庫
        </span>
        <span
          className={`${recipeStyles.ingredientTableHeading} ${recipeStyles.ingredientTableCenter}`}
        >
          買い出し
        </span>
      </div>
      {recipe.ingredients.map((ingredient) => {
        const isMissing = missingNames.has(ingredient.name);
        const isAdded = hasShoppingItem(shoppingItems, ingredient.name);

        return (
          <div className={recipeStyles.ingredientTableRow} key={ingredient.name}>
            <span className={recipeStyles.ingredientTableName}>
              {formatIngredientText(ingredient)}
            </span>
            <span
              className={`${recipeStyles.ingredientTableStatus} ${
                isMissing ? recipeStyles.missingStatus : recipeStyles.availableStatus
              }`}
              aria-label={isMissing ? '冷蔵庫にない' : '冷蔵庫にある'}
            >
              {isMissing ? (
                '不足'
              ) : (
                <IconCheck
                  className={recipeStyles.ingredientStatusIcon}
                  size={16}
                  stroke={2.4}
                  aria-hidden="true"
                />
              )}
            </span>
            {isMissing ? (
              <button
                className={recipeStyles.ingredientAddButton}
                type="button"
                disabled={isAdded}
                onClick={() => onAddIngredient(ingredient)}
              >
                {isAdded ? '追加済' : '追加'}
              </button>
            ) : (
              <span className={recipeStyles.ingredientTableEmpty}>-</span>
            )}
          </div>
        );
      })}
      {missingIngredients.length === 0 && (
        <p className={`${styles.supportText} ${recipeStyles.ingredientTableMessage}`}>
          冷蔵庫にある食材で作れそうです。
        </p>
      )}
    </div>
  );
}
