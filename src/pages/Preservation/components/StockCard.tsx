import styles from '../../../App.module.css';
import pageStyles from '../Preservation.module.css';
import type { StockItem } from '../../../types/domain';
import { daysUntilExpiry, expiryLabel } from '../../../utils/dateUtils';
import { expiryTone } from '../preservationUtils';

type Props = {
  item: StockItem;
  onEdit: (item: StockItem) => void;
  onRemove: (id: string) => void;
  onDecrement: (id: string) => void;
  onReduceQuantity: (id: string, used: number) => void;
};

// ストックカードを表示する。
function StockCard({ item, onEdit, onRemove, onDecrement, onReduceQuantity }: Props) {
  const days = item.expiresAt ? daysUntilExpiry(item.expiresAt) : 999;
  const tone = expiryTone(days);
  const count = item.count;

  function handleUsed() {
    if (item.count !== undefined) {
      // 個数管理モード: 1個ずつ減らす
      if (item.count <= 1) {
        if (window.confirm(`${item.ingredientName} ${item.label}を削除しますか？`))
          onRemove(item.id);
      } else {
        onDecrement(item.id);
      }
      return;
    }
    // 量管理モード: 使った量を入力して残量を減らす
    const input = window.prompt(`使った量を入力してください（現在: ${item.quantity}${item.unit}）`);
    if (input === null) return;
    const used = parseFloat(input);
    if (Number.isNaN(used) || used <= 0) return;
    if (item.quantity - used <= 0) {
      if (window.confirm(`${item.ingredientName} ${item.label}を削除しますか？`)) onRemove(item.id);
    } else {
      onReduceQuantity(item.id, used);
    }
  }

  return (
    <article className={`${styles.card} ${styles.compactCard}`}>
      <div className={pageStyles.cardHeader}>
        <div>
          <div className={styles.cardTitle}>{item.ingredientName}</div>
          <div className={styles.cardMeta}>
            {item.label} ・ {item.location} ・ {item.quantity}
            {item.unit}
            {count !== undefined ? ` × ${count}個` : ''}
          </div>
        </div>
        <div className={pageStyles.stockActions}>
          <button className={styles.btnGhost} type="button" onClick={handleUsed}>
            使った
          </button>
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
