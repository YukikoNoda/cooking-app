import { useMemo, useState } from 'react';
import { IconChevronDown } from '@tabler/icons-react';
import styles from '../../App.module.css';
import pageStyles from './Preservation.module.css';
import type { StockCategory, StorageLocation } from '../../types/domain';
import type { PreservationPageProps } from '../../types/pageProps';
import MethodGroupCard from './components/MethodGroupCard';
import MethodGroupSheet from './components/MethodGroupSheet';
import StockCard from './components/StockCard';
import StockSheet from './components/StockSheet';
import { useMethodGroupForm } from './hooks/useMethodGroupForm';
import { useStockForm } from './hooks/useStockForm';
import { groupMethodsByIngredient, resolveStockCategory } from './preservationUtils';
import { locations, stockCategories } from './types';
import type { ActiveView } from './types';

type StockCategoryFilter = StockCategory | 'すべて';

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
  const [openStockLocations, setOpenStockLocations] = useState<Record<StorageLocation, boolean>>({
    冷蔵: true,
    冷凍: true,
    常温: true,
  });
  const [openMethodCategories, setOpenMethodCategories] = useState<Record<StockCategory, boolean>>({
    野菜: true,
    肉: true,
    魚: true,
    '卵・乳': true,
    調味料: true,
    常備菜: true,
    その他: true,
  });
  const [activeStockCategory, setActiveStockCategory] = useState<StockCategoryFilter>('すべて');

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

  // 保存方法は種類ごとにまとめ、探したい食材カテゴリから開けるようにする。
  const methodGroupsByCategory = useMemo(() => {
    return Object.fromEntries(
      stockCategories.map((category) => [
        category,
        methodGroups.filter((group) => group.category === category),
      ])
    ) as Record<StockCategory, typeof methodGroups>;
  }, [methodGroups]);

  // 種類フィルターを適用した上で、保存場所ごとに期限が近い順でまとめる。
  const stocksByLocation = useMemo(() => {
    const filteredStocks = stockItems
      .filter((item) => {
        if (activeStockCategory === 'すべて') return true;
        return (
          resolveStockCategory(item.category ?? item.memo, item.ingredientName) ===
          activeStockCategory
        );
      })
      .sort((a, b) => {
        const aTime = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        if (aTime !== bTime) return aTime - bTime;

        const aStoredTime = a.storedAt ? new Date(a.storedAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bStoredTime = b.storedAt ? new Date(b.storedAt).getTime() : Number.MAX_SAFE_INTEGER;
        if (aStoredTime !== bStoredTime) return aStoredTime - bStoredTime;

        return a.ingredientName.localeCompare(b.ingredientName, 'ja');
      });

    return Object.fromEntries(
      locations.map((location) => [
        location,
        filteredStocks.filter((item) => item.location === location),
      ])
    ) as Record<StorageLocation, typeof stockItems>;
  }, [activeStockCategory, stockItems]);

  // 保存場所セクションの開閉を切り替える。
  function toggleStockLocation(location: StorageLocation) {
    setOpenStockLocations((current) => ({ ...current, [location]: !current[location] }));
  }

  // 保存方法の種類別セクションを開閉する。
  function toggleMethodCategory(category: StockCategory) {
    setOpenMethodCategories((current) => ({ ...current, [category]: !current[category] }));
  }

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
          <div className={pageStyles.stockAccordionList}>
            {stockCategories.map((category) => {
              const categoryGroups = methodGroupsByCategory[category];
              const isOpen = openMethodCategories[category];

              return (
                <div className={pageStyles.stockAccordionGroup} key={category}>
                  <button
                    className={pageStyles.stockAccordionHeader}
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleMethodCategory(category)}
                  >
                    <span className={pageStyles.stockAccordionTitle}>{category}</span>
                    <span className={pageStyles.stockAccordionMeta}>{categoryGroups.length}件</span>
                    <IconChevronDown
                      className={
                        isOpen
                          ? `${pageStyles.stockAccordionChevron} ${pageStyles.open}`
                          : pageStyles.stockAccordionChevron
                      }
                      size={18}
                      stroke={2}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className={pageStyles.stockAccordionBody}>
                      {categoryGroups.map((group) => (
                        <MethodGroupCard
                          key={group.ingredientName}
                          group={group}
                          onEdit={methodGroupForm.openMethodGroupEditSheet}
                          onAddStock={stockForm.openStockSheetFromMethod}
                        />
                      ))}
                      {categoryGroups.length === 0 && (
                        <p className={styles.cardMeta}>この種類の保存方法はありません</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeView === 'stocks' && (
        <section className={styles.section}>
          <div className={pageStyles.stockCategoryScroller} aria-label="食材の種類">
            {(['すべて', ...stockCategories] as StockCategoryFilter[]).map((category) => (
              <button
                className={
                  activeStockCategory === category
                    ? `${pageStyles.stockCategoryChip} ${pageStyles.selected}`
                    : pageStyles.stockCategoryChip
                }
                type="button"
                key={category}
                onClick={() => setActiveStockCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
          <div className={pageStyles.stockAccordionList}>
            {locations.map((location) => {
              const locationStocks = stocksByLocation[location];
              const isOpen = openStockLocations[location];

              return (
                <div className={pageStyles.stockAccordionGroup} key={location}>
                  <button
                    className={pageStyles.stockAccordionHeader}
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleStockLocation(location)}
                  >
                    <span className={pageStyles.stockAccordionTitle}>{location}</span>
                    <span className={pageStyles.stockAccordionMeta}>{locationStocks.length}件</span>
                    <IconChevronDown
                      className={
                        isOpen
                          ? `${pageStyles.stockAccordionChevron} ${pageStyles.open}`
                          : pageStyles.stockAccordionChevron
                      }
                      size={18}
                      stroke={2}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className={pageStyles.stockAccordionBody}>
                      {locationStocks.map((item) => (
                        <StockCard
                          key={item.id}
                          item={item}
                          onEdit={stockForm.openStockEditSheet}
                          onRemove={stockForm.removeStock}
                          onDecrement={stockForm.decrementStockCount}
                          onReduceQuantity={stockForm.reduceStockQuantity}
                        />
                      ))}
                      {locationStocks.length === 0 && (
                        <p className={styles.cardMeta}>この条件のストックはありません</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {stockItems.length === 0 && <p className={styles.cardMeta}>ストックがまだありません</p>}
        </section>
      )}

      {methodGroupForm.isOpen && (
        <MethodGroupSheet
          editingIngredientName={methodGroupForm.editingIngredientName}
          groupIngredientName={methodGroupForm.groupIngredientName}
          groupCategory={methodGroupForm.groupCategory}
          methodEntries={methodGroupForm.methodEntries}
          expandedMethodEntryIds={methodGroupForm.expandedMethodEntryIds}
          draggingEntryId={methodGroupForm.draggingEntryId}
          dragOverEntryId={methodGroupForm.dragOverEntryId}
          onIngredientNameChange={methodGroupForm.setGroupIngredientName}
          onCategoryChange={methodGroupForm.setGroupCategory}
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
