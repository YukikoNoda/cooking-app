import styles from '../../../App.module.css';
import pageStyles from '../Preservation.module.css';
import BottomSheet from '../../../components/BottomSheet';
import type { PreservationMethod } from '../../../types/domain';
import type { StorageLocation } from '../../../types/domain';
import { locations, stockCategories, units } from '../types';
import type { StockForm } from '../types';

type Props = {
  editingStockId: string | null;
  stockForm: StockForm;
  lockedToMethod: PreservationMethod | null;
  preservationMethods: PreservationMethod[];
  onMethodSelect: (methodId: string) => void;
  onStockFormChange: (value: Partial<StockForm>) => void;
  onStoredAtChange: (storedAt: string) => void;
  onSave: () => void;
  onRemove: (id: string) => void;
  onClose: () => void;
};

// ストックの追加・編集シートを表示する。
function StockSheet({
  editingStockId,
  stockForm,
  lockedToMethod,
  preservationMethods,
  onMethodSelect,
  onStockFormChange,
  onStoredAtChange,
  onSave,
  onRemove,
  onClose,
}: Props) {
  return (
    <BottomSheet
      ariaLabel="ストックを追加・編集"
      title={editingStockId ? 'ストックを編集' : 'ストックを追加'}
      onClose={onClose}
    >
      <div className={styles.formStack}>
        {editingStockId ? (
          // 編集モード: メモのみ編集可
          <>
            <div className={pageStyles.stockLockedInfo}>
              <span className={pageStyles.stockLockedName}>{stockForm.ingredientName}</span>
              <span className={pageStyles.stockLockedMeta}>
                {stockForm.label} ・ {stockForm.location}
              </span>
            </div>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>種類</span>
              <select
                className={styles.input}
                value={stockForm.category}
                onChange={(event) =>
                  onStockFormChange({ category: event.target.value as StockForm['category'] })
                }
              >
                {stockCategories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>メモ</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder="例：1袋分、下味は薄め"
                value={stockForm.memo}
                onChange={(event) => onStockFormChange({ memo: event.target.value })}
              />
            </label>
            <button className={styles.btnPrimary} type="button" onClick={onSave}>
              更新する
            </button>
            <button
              className={pageStyles.deleteButton}
              type="button"
              onClick={() => {
                if (
                  window.confirm(`${stockForm.ingredientName} ${stockForm.label}を削除しますか？`)
                )
                  onRemove(editingStockId);
              }}
            >
              このストックを削除
            </button>
          </>
        ) : (
          // 追加モード: 全フィールド表示
          <>
            {lockedToMethod ? (
              <>
                <div className={pageStyles.stockLockedInfo}>
                  <span className={pageStyles.stockLockedName}>
                    {lockedToMethod.ingredientName}
                  </span>
                  <span className={pageStyles.stockLockedMeta}>
                    {lockedToMethod.methodName} ・ {lockedToMethod.location}
                  </span>
                </div>
                <label className={styles.fieldStack}>
                  <span className={styles.inputLabel}>種類</span>
                  <select
                    className={styles.input}
                    value={stockForm.category}
                    onChange={(event) =>
                      onStockFormChange({ category: event.target.value as StockForm['category'] })
                    }
                  >
                    {stockCategories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className={styles.fieldStack}>
                  <span className={styles.inputLabel}>保存方法</span>
                  <select
                    className={styles.input}
                    value={stockForm.methodId}
                    onChange={(event) => onMethodSelect(event.target.value)}
                  >
                    <option value="">保存方法を選ばない</option>
                    {preservationMethods.map((method) => (
                      <option key={method.id} value={method.id}>
                        {method.ingredientName} / {method.methodName}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.fieldStack}>
                  <span className={styles.inputLabel}>食材名</span>
                  <input
                    className={styles.input}
                    placeholder="例：鶏むね肉"
                    value={stockForm.ingredientName}
                    onChange={(event) => onStockFormChange({ ingredientName: event.target.value })}
                  />
                </label>
                <label className={styles.fieldStack}>
                  <span className={styles.inputLabel}>状態・切り方</span>
                  <input
                    className={styles.input}
                    placeholder="例：そぎ切り冷凍"
                    value={stockForm.label}
                    onChange={(event) => onStockFormChange({ label: event.target.value })}
                  />
                </label>
                <label className={styles.fieldStack}>
                  <span className={styles.inputLabel}>種類</span>
                  <select
                    className={styles.input}
                    value={stockForm.category}
                    onChange={(event) =>
                      onStockFormChange({ category: event.target.value as StockForm['category'] })
                    }
                  >
                    {stockCategories.map((category) => (
                      <option key={category}>{category}</option>
                    ))}
                  </select>
                </label>
                <label className={styles.fieldStack}>
                  <span className={styles.inputLabel}>保存場所</span>
                  <select
                    className={styles.input}
                    value={stockForm.location}
                    onChange={(event) =>
                      onStockFormChange({ location: event.target.value as StorageLocation })
                    }
                  >
                    {locations.map((location) => (
                      <option key={location}>{location}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <div className={styles.formRow}>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>
                  {stockForm.useCount ? '量（1個あたり）' : '量'}
                </span>
                <input
                  className={styles.input}
                  placeholder="例：150"
                  type="number"
                  value={stockForm.quantity}
                  onChange={(event) => onStockFormChange({ quantity: event.target.value })}
                />
              </label>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>単位</span>
                <select
                  className={styles.input}
                  value={stockForm.unit}
                  onChange={(event) => onStockFormChange({ unit: event.target.value })}
                >
                  {units.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className={pageStyles.stockCountToggle}>
              <input
                type="checkbox"
                checked={stockForm.useCount}
                onChange={(event) => onStockFormChange({ useCount: event.target.checked })}
              />
              <span>個数で管理する（袋・パックを1個ずつ使う）</span>
            </label>
            {stockForm.useCount && (
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>個数</span>
                <input
                  className={styles.input}
                  placeholder="例：3"
                  type="number"
                  min="1"
                  value={stockForm.count}
                  onChange={(event) => onStockFormChange({ count: event.target.value })}
                />
              </label>
            )}
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>保存日</span>
              <input
                className={styles.input}
                type="date"
                value={stockForm.storedAt}
                onChange={(event) => onStoredAtChange(event.target.value)}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>
                期限
                {lockedToMethod?.shelfLifeDays ? `（目安 ${lockedToMethod.shelfLifeDays}日）` : ''}
              </span>
              <input
                className={styles.input}
                type="date"
                value={stockForm.expiresAt}
                onChange={(event) => onStockFormChange({ expiresAt: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>メモ</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder="例：1袋分、下味は薄め"
                value={stockForm.memo}
                onChange={(event) => onStockFormChange({ memo: event.target.value })}
              />
            </label>
            <button className={styles.btnPrimary} type="button" onClick={onSave}>
              追加する
            </button>
          </>
        )}
      </div>
    </BottomSheet>
  );
}

export default StockSheet;
