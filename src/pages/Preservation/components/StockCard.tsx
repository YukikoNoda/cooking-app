import styles from '../../../App.module.css';
import pageStyles from '../Preservation.module.css';
import type { StockItem } from '../../../types/domain';
import { daysUntilExpiry, expiryLabel } from '../../../utils/dateUtils';
import { expiryTone } from '../preservationUtils';

type Props = {
  item: StockItem;
  onEdit: (item: StockItem) => void;
  onRemove: (id: string) => void;
};

// ストックカードを表示する。
function StockCard({ item, onEdit, onRemove }: Props) {
  const days = item.expiresAt ? daysUntilExpiry(item.expiresAt) : 999;
  const tone = expiryTone(days);

  return (
    <article className={`${styles.card} ${styles.compactCard}`}>
      <div className={pageStyles.cardHeader}>
        <div>
          <div className={styles.cardTitle}>{item.ingredientName}</div>
          <div className={styles.cardMeta}>
            {item.label} ・ {item.location} ・ {item.quantity}
            {item.unit}
          </div>
        </div>
        <div className={pageStyles.stockActions}>
          <button className={styles.btnGhost} type="button" onClick={() => onEdit(item)}>
            日付変更
          </button>
          <button
            className={styles.iconButton}
            type="button"
            aria-label={`${item.ingredientName} ${item.label}を削除`}
            onClick={() => {
              if (window.confirm(`${item.ingredientName} ${item.label}を削除しますか？`))
                onRemove(item.id);
            }}
          >
            ×
          </button>
        </div>
      </div>
      <div className={pageStyles.dateRow}>
        <span>{item.storedAt ? `保存日 ${item.storedAt}` : '保存日未設定'}</span>
        <span className={`${pageStyles.expiryText} ${pageStyles[tone]}`}>
          {item.expiresAt ? expiryLabel(days) : '期限なし'}
        </span>
      </div>
      {item.memo && <p className={pageStyles.detailText}>{item.memo}</p>}
    </article>
  );
}

export default StockCard;
