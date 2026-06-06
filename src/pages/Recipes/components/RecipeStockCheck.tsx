import { Fragment } from 'react';
import recipeStyles from '../Recipes.module.css';
import { IconCheck } from '@tabler/icons-react';
import type { StockItem, Recipe, RecipeIngredient, ShoppingItem } from '../../../types/domain';
import {
  findMissingIngredients,
  formatIngredientText,
  hasShoppingItem,
} from '../../../utils/shoppingUtils';

// 材料ごとにストックの有無と買い出し追加操作を横並びで表示する。
export default function RecipeStockCheck({
  stockItems,
  onAddIngredient,
  recipe,
  shoppingItems,
}: {
  stockItems: StockItem[];
  onAddIngredient: (ingredient: RecipeIngredient) => void;
  recipe: Recipe;
  shoppingItems: ShoppingItem[];
}) {
  const missingIngredients = findMissingIngredients(recipe, stockItems);
  const missingNames = new Set(missingIngredients.map((ingredient) => ingredient.name));

  return (
    <div className={recipeStyles.ingredientTable}>
      <div className={recipeStyles.ingredientTableHeader}>
        <span className={recipeStyles.ingredientTableHeading}>材料</span>
        <span
          className={`${recipeStyles.ingredientTableHeading} ${recipeStyles.ingredientTableCenter}`}
        >
          ストック
        </span>
        <span
          className={`${recipeStyles.ingredientTableHeading} ${recipeStyles.ingredientTableCenter}`}
        >
          買い出し
        </span>
      </div>
      {recipe.ingredients.map((ingredient, index) => {
        const groupName = ingredient.groupName?.trim();
        const previousGroupName = recipe.ingredients[index - 1]?.groupName?.trim();
        const showGroupName = groupName && groupName !== previousGroupName;
        const isMissing = missingNames.has(ingredient.name);
        const isAdded = hasShoppingItem(shoppingItems, ingredient.name);

        return (
          <Fragment key={`${ingredient.name}-${groupName ?? ''}-${index}`}>
            {showGroupName && <div className={recipeStyles.ingredientGroupName}>{groupName}</div>}
            <div
              className={`${recipeStyles.ingredientTableRow} ${
                groupName ? recipeStyles.ingredientGroupedRow : ''
              }`}
            >
              <span
                className={`${recipeStyles.ingredientTableName} ${
                  groupName ? recipeStyles.ingredientGroupedName : ''
                }`}
              >
                <span>{formatIngredientText(ingredient)}</span>
                {ingredient.memo && (
                  <span className={recipeStyles.ingredientMemo}>{ingredient.memo}</span>
                )}
              </span>
              <span
                className={`${recipeStyles.ingredientTableStatus} ${
                  isMissing ? recipeStyles.missingStatus : recipeStyles.availableStatus
                }`}
                aria-label={isMissing ? 'ストックにない' : 'ストックにある'}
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
          </Fragment>
        );
      })}
    </div>
  );
}
