import { useMemo, useState } from 'react';
import styles from '../../App.module.css';
import pageStyles from './Preservation.module.css';
import type { PreservationPageProps } from '../../types/pageProps';
import MethodGroupCard from './components/MethodGroupCard';
import MethodGroupSheet from './components/MethodGroupSheet';
import StockCard from './components/StockCard';
import StockSheet from './components/StockSheet';
import { useMethodGroupForm } from './hooks/useMethodGroupForm';
import { useStockForm } from './hooks/useStockForm';
import { groupMethodsByIngredient } from './preservationUtils';
import type { ActiveView } from './types';

// ============================================
// PreservationPage: 保存方法テンプレートと実ストックを管理する
//
// 処理の流れ:
//   1. 保存方法は食材ごとの知識として登録する
//   2. ストックは保存方法を選んで、実際の数量・日付・期限を持たせる
//   3. 期限順に並べて、使うべきストックを見つけやすくする
//
// 注意:
// 保存方法とストックを分けることで、同じ食材の切り方・下味・保存場所違いを扱いやすくする。
// ============================================
function PreservationPage({
  preservationMethods,
  setPreservationMethods,
  setStockItems,
  stockItems,
}: PreservationPageProps) {
  const [activeView, setActiveView] = useState<ActiveView>('stocks');

  const methodGroupForm = useMethodGroupForm(
    preservationMethods,
    setPreservationMethods,
    setStockItems
  );
  const stockForm = useStockForm(preservationMethods, setStockItems);

  const methodGroups = useMemo(
    () => groupMethodsByIngredient(preservationMethods),
    [preservationMethods]
  );

  const sortedStocks = useMemo(
    () =>
      [...stockItems].sort((a, b) => {
        const aTime = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      }),
    [stockItems]
  );

  return (
    <div>
      <header className={styles.screenHeader}>
        <h1 className={styles.screenTitle}>食材ストック</h1>
      </header>

      <section className={styles.section}>
        <div className={pageStyles.segmentedControl} aria-label="食材ストックの表示切り替え">
          <button
            className={
              activeView === 'stocks'
                ? `${pageStyles.segmentButton} ${pageStyles.selected}`
                : pageStyles.segmentButton
            }
            type="button"
            onClick={() => setActiveView('stocks')}
          >
            ストック
          </button>
          <button
            className={
              activeView === 'methods'
                ? `${pageStyles.segmentButton} ${pageStyles.selected}`
                : pageStyles.segmentButton
            }
            type="button"
            onClick={() => setActiveView('methods')}
          >
            保存方法
          </button>
        </div>
      </section>

      <section className={styles.section}>
        <button
          className={activeView === 'methods' ? pageStyles.secondaryAddButton : styles.btnPrimary}
          type="button"
          onClick={
            activeView === 'methods' ? methodGroupForm.openMethodSheet : stockForm.openStockSheet
          }
        >
          {activeView === 'methods' ? '+ 保存方法を追加' : '+ ストックを追加'}
        </button>
      </section>

      {activeView === 'methods' && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>食材別の保存方法 {methodGroups.length}件</div>
          {methodGroups.map((group) => (
            <MethodGroupCard
              key={group.ingredientName}
              group={group}
              onEdit={methodGroupForm.openMethodGroupEditSheet}
              onAddStock={stockForm.openStockSheetFromMethod}
            />
          ))}
        </section>
      )}

      {activeView === 'stocks' && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>ストック {sortedStocks.length}件</div>
          {sortedStocks.map((item) => (
            <StockCard
              key={item.id}
              item={item}
              onEdit={stockForm.openStockEditSheet}
              onRemove={stockForm.removeStock}
              onDecrement={stockForm.decrementStockCount}
              onReduceQuantity={stockForm.reduceStockQuantity}
            />
          ))}
        </section>
      )}

      {methodGroupForm.isOpen && (
        <MethodGroupSheet
          editingIngredientName={methodGroupForm.editingIngredientName}
          groupIngredientName={methodGroupForm.groupIngredientName}
          methodEntries={methodGroupForm.methodEntries}
          expandedMethodEntryIds={methodGroupForm.expandedMethodEntryIds}
          draggingEntryId={methodGroupForm.draggingEntryId}
          dragOverEntryId={methodGroupForm.dragOverEntryId}
          onIngredientNameChange={methodGroupForm.setGroupIngredientName}
          onToggleEntry={methodGroupForm.toggleMethodEntry}
          onRemoveEntry={methodGroupForm.removeMethodEntry}
          onUpdateEntry={methodGroupForm.updateMethodEntry}
          onAddEntry={methodGroupForm.addMethodEntry}
          onSave={methodGroupForm.saveMethodGroup}
          onDelete={methodGroupForm.deleteEditingMethodGroup}
          onClose={methodGroupForm.close}
          onEntryPointerDown={methodGroupForm.handleEntryPointerDown}
          onEntryPointerMove={methodGroupForm.handleEntryPointerMove}
          onEntryPointerEnd={methodGroupForm.handleEntryPointerEnd}
        />
      )}

      {stockForm.isOpen && (
        <StockSheet
          editingStockId={stockForm.editingStockId}
          stockForm={stockForm.stockForm}
          lockedToMethod={stockForm.lockedToMethod}
          preservationMethods={preservationMethods}
          onMethodSelect={stockForm.handleMethodSelect}
          onStockFormChange={stockForm.updateStockForm}
          onStoredAtChange={stockForm.handleStoredAtChange}
          onSave={stockForm.saveStock}
          onRemove={stockForm.removeStock}
          onClose={stockForm.close}
        />
      )}
    </div>
  );
}

export default PreservationPage;
