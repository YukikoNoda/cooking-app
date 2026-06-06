import styles from '../App.module.css';

type Props = {
  references: string[];
};

// 参考元がURLならリンクとして表示し、本やページ番号などは通常テキストで表示する。
function isReferenceUrl(reference: string) {
  return /^https?:\/\//.test(reference);
}

// レシピの参考URL・参考書籍メモを一覧表示する。
export default function RecipeReferences({ references }: Props) {
  if (references.length === 0) return null;

  return (
    <div className={styles.referenceList}>
      {references.map((reference) =>
        isReferenceUrl(reference) ? (
          <a
            className={styles.referenceItem}
            href={reference}
            key={reference}
            target="_blank"
            rel="noreferrer"
          >
            {reference}
          </a>
        ) : (
          <span className={styles.referenceItem} key={reference}>
            {reference}
          </span>
        )
      )}
    </div>
  );
}
