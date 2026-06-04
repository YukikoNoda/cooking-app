import styles from '../../../App.module.css';
import type { Recipe } from '../../../types/domain';

export default function RecipeSupportDetails({ recipe }: { recipe: Recipe }) {
  const tools = recipe.tools ?? [];

  if (tools.length === 0) {
    return null;
  }

  return (
    <div className={styles.supportGrid}>
      <section className={styles.supportBlock}>
        <div className={styles.sectionLabel}>道具</div>
        <div className={styles.chipRow}>
          {tools.map((tool) => (
            <span className={styles.chip} key={tool}>
              {tool}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
