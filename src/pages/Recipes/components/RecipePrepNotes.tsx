import styles from '../../../App.module.css';
import InlineMarkedText from '../../../components/InlineMarkedText';
import type { Recipe } from '../../../types/domain';

export default function RecipePrepNotes({ recipe }: { recipe: Recipe }) {
  const prepNotes = recipe.prepNotes ?? [];

  if (prepNotes.length === 0) return null;

  return (
    <section className={styles.plainMemoSection}>
      <div className={styles.sectionLabel}>下準備</div>
      <ul className={styles.miniList}>
        {prepNotes.map((note) => (
          <li key={note}>
            <InlineMarkedText text={note} />
          </li>
        ))}
      </ul>
    </section>
  );
}
