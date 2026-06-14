import type { PointerEvent } from 'react';
import { IconChevronDown, IconGripVertical } from '@tabler/icons-react';
import styles from '../../../App.module.css';
import pageStyles from '../Preservation.module.css';
import BottomSheet from '../../../components/BottomSheet';
import { methodFormCopy, methodKinds, stockCategories, units } from '../types';
import type { StockCategory } from '../../../types/domain';
import type { MethodEntryForm, MethodKind } from '../types';

type Props = {
  editingIngredientName: string | null;
  groupIngredientName: string;
  groupCategory: StockCategory;
  methodEntries: MethodEntryForm[];
  expandedMethodEntryIds: string[];
  draggingEntryId: string | null;
  dragOverEntryId: string | null;
  onIngredientNameChange: (name: string) => void;
  onCategoryChange: (category: StockCategory) => void;
  onToggleEntry: (uiId: string) => void;
  onRemoveEntry: (index: number) => void;
  onUpdateEntry: (index: number, value: Partial<MethodEntryForm>) => void;
  onAddEntry: () => void;
  onSave: () => void;
  onDelete: () => void;
  onClose: () => void;
  onEntryPointerDown: (event: PointerEvent<HTMLButtonElement>, entryId: string) => void;
  onEntryPointerMove: (event: PointerEvent<HTMLButtonElement>) => void;
  onEntryPointerEnd: (event: PointerEvent<HTMLButtonElement>) => void;
};

// 保存方法グループの追加・編集シートを表示する。
function MethodGroupSheet({
  editingIngredientName,
  groupIngredientName,
  groupCategory,
  methodEntries,
  expandedMethodEntryIds,
  draggingEntryId,
  dragOverEntryId,
  onIngredientNameChange,
  onCategoryChange,
  onToggleEntry,
  onRemoveEntry,
  onUpdateEntry,
  onAddEntry,
  onSave,
  onDelete,
  onClose,
  onEntryPointerDown,
  onEntryPointerMove,
  onEntryPointerEnd,
}: Props) {
  return (
    <BottomSheet
      ariaLabel={editingIngredientName ? '保存方法を編集' : '保存方法を追加'}
      title={editingIngredientName ? '保存方法を編集' : '保存方法を追加'}
      onClose={onClose}
    >
      <div className={styles.formStack}>
        <label className={styles.fieldStack}>
          <span className={styles.inputLabel}>食材名</span>
          <input
            className={styles.input}
            placeholder="例：鶏むね肉"
            value={groupIngredientName}
            onChange={(event) => onIngredientNameChange(event.target.value)}
          />
        </label>
        <label className={styles.fieldStack}>
          <span className={styles.inputLabel}>種類</span>
          <select
            className={styles.input}
            value={groupCategory}
            onChange={(event) => onCategoryChange(event.target.value as StockCategory)}
          >
            {stockCategories.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        {methodEntries.map((entry, index) => {
          const copy = methodFormCopy[entry.kind];
          const isExpanded = expandedMethodEntryIds.includes(entry.uiId);
          const entryTitle = entry.methodName || '保存方法を入力';
          const isDragging = draggingEntryId === entry.uiId;
          const isDragOver = dragOverEntryId === entry.uiId;

          return (
            <div
              className={[
                pageStyles.methodEditorBlock,
                isDragging ? pageStyles.dragging : '',
                isDragOver ? pageStyles.dragOver : '',
              ]
                .filter(Boolean)
                .join(' ')}
              key={entry.uiId}
              data-entry-id={entry.uiId}
            >
              <div className={pageStyles.methodEditorHeader}>
                {methodEntries.length > 1 && (
                  <button
                    className={pageStyles.methodEntryDragHandle}
                    type="button"
                    aria-label={`${entryTitle}を並び替え`}
                    onPointerDown={(event) => onEntryPointerDown(event, entry.uiId)}
                    onPointerMove={onEntryPointerMove}
                    onPointerUp={onEntryPointerEnd}
                    onPointerCancel={onEntryPointerEnd}
                  >
                    <IconGripVertical size={17} stroke={2} aria-hidden="true" />
                  </button>
                )}
                <button
                  className={pageStyles.methodEditorToggle}
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => onToggleEntry(entry.uiId)}
                >
                  <span>
                    <span className={pageStyles.methodEditorKind}>{entry.kind}</span>
                    <span className={pageStyles.methodEditorTitle}>{entryTitle}</span>
                  </span>
                  <IconChevronDown
                    className={
                      isExpanded
                        ? `${pageStyles.methodEditorChevron} ${pageStyles.open}`
                        : pageStyles.methodEditorChevron
                    }
                    size={18}
                    stroke={2}
                    aria-hidden="true"
                  />
                </button>
              </div>
              {isExpanded && (
                <div className={pageStyles.methodEditorBody}>
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>保存タイプ</span>
                    <select
                      className={styles.input}
                      value={entry.kind}
                      onChange={(event) =>
                        onUpdateEntry(index, { kind: event.target.value as MethodKind })
                      }
                    >
                      {methodKinds.map((kind) => (
                        <option key={kind}>{kind}</option>
                      ))}
                    </select>
                  </label>
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>保存方法</span>
                    <input
                      className={styles.input}
                      placeholder={copy.methodPlaceholder}
                      value={entry.methodName}
                      onChange={(event) => onUpdateEntry(index, { methodName: event.target.value })}
                    />
                  </label>
                  <div className={styles.formRow}>
                    <label className={styles.fieldStack}>
                      <span className={styles.inputLabel}>1回分の量</span>
                      <input
                        className={styles.input}
                        placeholder="例：150"
                        type="number"
                        value={entry.portionQuantity}
                        onChange={(event) =>
                          onUpdateEntry(index, { portionQuantity: event.target.value })
                        }
                      />
                    </label>
                    <label className={styles.fieldStack}>
                      <span className={styles.inputLabel}>単位</span>
                      <select
                        className={styles.input}
                        value={entry.portionUnit}
                        onChange={(event) =>
                          onUpdateEntry(index, { portionUnit: event.target.value })
                        }
                      >
                        {units.map((unit) => (
                          <option key={unit}>{unit}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>保存目安（日数）</span>
                    <input
                      className={styles.input}
                      placeholder="例：21"
                      type="number"
                      value={entry.shelfLifeDays}
                      onChange={(event) =>
                        onUpdateEntry(index, { shelfLifeDays: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>{copy.preparationLabel}</span>
                    <textarea
                      className={`${styles.input} ${styles.textarea}`}
                      placeholder={copy.preparationPlaceholder}
                      value={entry.preparation}
                      onChange={(event) =>
                        onUpdateEntry(index, { preparation: event.target.value })
                      }
                    />
                  </label>
                  {entry.kind === '下味冷凍' && (
                    <label className={styles.fieldStack}>
                      <span className={styles.inputLabel}>下味の内容</span>
                      <input
                        className={styles.input}
                        placeholder="例：醤油・酒・しょうが"
                        value={entry.seasoning}
                        onChange={(event) =>
                          onUpdateEntry(index, { seasoning: event.target.value })
                        }
                      />
                    </label>
                  )}
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>{copy.thawingLabel}</span>
                    <textarea
                      className={`${styles.input} ${styles.textarea}`}
                      placeholder={copy.thawingPlaceholder}
                      value={entry.thawing}
                      onChange={(event) => onUpdateEntry(index, { thawing: event.target.value })}
                    />
                  </label>
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>向いている料理</span>
                    <input
                      className={styles.input}
                      placeholder="例：炒め物、照り焼き、スープ"
                      value={entry.suitedDishes}
                      onChange={(event) =>
                        onUpdateEntry(index, { suitedDishes: event.target.value })
                      }
                    />
                  </label>
                  <label className={styles.fieldStack}>
                    <span className={styles.inputLabel}>メモ</span>
                    <textarea
                      className={`${styles.input} ${styles.textarea}`}
                      placeholder="例：平たくすると解凍が早い"
                      value={entry.memo}
                      onChange={(event) => onUpdateEntry(index, { memo: event.target.value })}
                    />
                  </label>
                  {methodEntries.length > 1 && (
                    <button
                      className={pageStyles.methodEntryRemoveButton}
                      type="button"
                      onClick={() => {
                        if (window.confirm(`${entryTitle}を削除しますか？`)) onRemoveEntry(index);
                      }}
                    >
                      この保存方法を削除
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <button className={pageStyles.secondaryAddButton} type="button" onClick={onAddEntry}>
          + 保存方法を追加
        </button>
        <button className={styles.btnPrimary} type="button" onClick={onSave}>
          {editingIngredientName ? '更新する' : '追加する'}
        </button>
        {editingIngredientName && (
          <button
            className={pageStyles.deleteButton}
            type="button"
            onClick={() => {
              if (window.confirm(`${groupIngredientName}の保存方法をすべて削除しますか？`))
                onDelete();
            }}
          >
            この食材の保存方法を削除
          </button>
        )}
      </div>
    </BottomSheet>
  );
}

export default MethodGroupSheet;
