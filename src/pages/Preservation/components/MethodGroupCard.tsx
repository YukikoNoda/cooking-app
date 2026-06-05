import type { MouseEvent } from 'react';
import { IconPencil } from '@tabler/icons-react';
import styles from '../../../App.module.css';
import pageStyles from '../Preservation.module.css';
import type { PreservationMethod } from '../../../types/domain';
import type { MethodGroup } from '../types';
import { methodKindFromMethod } from '../preservationUtils';

type Props = {
  group: MethodGroup;
  onEdit: (event: MouseEvent<HTMLButtonElement>, group: MethodGroup) => void;
  onAddStock: (method: PreservationMethod) => void;
};

// 食材ごとの保存方法カードを表示する。
function MethodGroupCard({ group, onEdit, onAddStock }: Props) {
  return (
    <article className={`${styles.card} ${styles.compactCard} ${pageStyles.methodCard}`}>
      <div className={pageStyles.cardHeader}>
        <div>
          <div className={styles.cardTitle}>{group.ingredientName}</div>
          <div className={styles.cardMeta}>保存方法 {group.methods.length}件</div>
        </div>
        <button
          className={pageStyles.methodEditButton}
          type="button"
          aria-label={`${group.ingredientName}の保存方法を編集`}
          onClick={(event) => onEdit(event, group)}
        >
          <IconPencil size={22} stroke={1.7} aria-hidden="true" />
        </button>
      </div>
      <div className={pageStyles.methodSummaryList}>
        {group.methods.map((method) => (
          <div className={pageStyles.methodSummaryRow} key={method.id}>
            <div>
              <span className={pageStyles.methodSummaryKind}>{methodKindFromMethod(method)}</span>
              <span className={pageStyles.methodSummaryName}>{method.methodName}</span>
            </div>
            <button
              className={pageStyles.methodStockButton}
              type="button"
              onClick={() => onAddStock(method)}
            >
              ストック追加
            </button>
          </div>
        ))}
      </div>
    </article>
  );
}

export default MethodGroupCard;
