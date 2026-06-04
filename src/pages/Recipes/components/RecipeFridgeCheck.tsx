import styles from '../../../App.module.css';
import type { FridgeItem, Recipe } from '../../../types/domain';
import { findMissingIngredients, formatIngredientText } from '../../../utils/shoppingUtils';

export default function RecipeFridgeCheck({
  fridgeItems,
  recipe,
}: {
  fridgeItems: FridgeItem[];
  recipe: Recipe;
}) {
  const missingIngredients = findMissingIngredients(recipe, fridgeItems);
  const missingNames = new Set(missingIngredients.map((ingredient) => ingredient.name));
  const availableIngredients = recipe.ingredients.filter(
    (ingredient) => !missingNames.has(ingredient.name)
  );

  return (
    <div className={styles.availabilityGrid}>
      {availableIngredients.length > 0 && (
        <section className={styles.ingredientGroup}>
          <div className={styles.sectionLabel}>冷蔵庫にある</div>
          <div className={styles.chipRow}>
            {availableIngredients.map((ingredient) => (
              <span className={`${styles.chip} ${styles.availableChip}`} key={ingredient.name}>
                {formatIngredientText(ingredient)}
              </span>
            ))}
          </div>
        </section>
      )}
      <section className={styles.ingredientGroup}>
        <div className={styles.sectionLabel}>足りない</div>
        {missingIngredients.length > 0 ? (
          <div className={styles.chipRow}>
            {missingIngredients.map((ingredient) => (
              <span className={`${styles.chip} ${styles.missingChip}`} key={ingredient.name}>
                {formatIngredientText(ingredient)}
              </span>
            ))}
          </div>
        ) : (
          <p className={styles.supportText}>冷蔵庫にある食材で作れそうです。</p>
        )}
      </section>
    </div>
  );
}
