import styles from '../../../App.module.css';
import type { Recipe } from '../../../types/domain';

export default function RecipeSeasoningMemo({ recipe }: { recipe: Recipe }) {
  if (!recipe.seasoningTemplate) return null;

  return (
    <section className={styles.plainMemoSection}>
      <div className={styles.sectionLabel}>味付けメモ</div>
      <p className={styles.supportText}>{recipe.seasoningTemplate}</p>
    </section>
  );
}
