import { useMemo, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { IconPencil } from '@tabler/icons-react';
import styles from '../App.module.css';
import pageStyles from './Preservation.module.css';
import BottomSheet from '../components/BottomSheet';
import type { PreservationMethod, StockItem, StorageLocation } from '../types/domain';
import type { PreservationPageProps } from '../types/pageProps';
import { daysUntilExpiry, expiryLabel } from '../utils/dateUtils';

const locations: StorageLocation[] = ['冷凍', '冷蔵', '常温'];
const units = ['個', '本', '枚', 'g', 'kg', 'ml', '袋', '丁', 'パック'];

type ActiveView = 'methods' | 'stocks';

type MethodForm = {
  ingredientName: string;
  methodName: string;
  location: StorageLocation;
  preparation: string;
  seasoning: string;
  portionQuantity: string;
  portionUnit: string;
  shelfLifeDays: string;
  thawing: string;
  suitedDishes: string;
  memo: string;
};

type StockForm = {
  methodId: string;
  ingredientName: string;
  label: string;
  location: StorageLocation;
  quantity: string;
  unit: string;
  storedAt: string;
  expiresAt: string;
  memo: string;
};

const initialMethodForm: MethodForm = {
  ingredientName: '',
  methodName: '',
  location: '冷凍',
  preparation: '',
  seasoning: '',
  portionQuantity: '',
  portionUnit: 'g',
  shelfLifeDays: '',
  thawing: '',
  suitedDishes: '',
  memo: '',
};

const initialStockForm: StockForm = {
  methodId: '',
  ingredientName: '',
  label: '',
  location: '冷凍',
  quantity: '',
  unit: 'g',
  storedAt: '',
  expiresAt: '',
  memo: '',
};

// 期限の近さをCSSクラスへ変換する。
function expiryTone(days: number) {
  if (days <= 1) return 'danger';
  if (days <= 3) return 'warning';
  return 'fresh';
}

// 数値入力が空のときはundefinedへ寄せ、任意項目として保存する。
function optionalNumber(value: string) {
  const parsedValue = Number(value);
  if (!value || Number.isNaN(parsedValue)) return undefined;
  return parsedValue;
}

// 保存方法からストック登録フォームの初期値を作る。
function stockFormFromMethod(method: PreservationMethod): StockForm {
  return {
    methodId: method.id,
    ingredientName: method.ingredientName,
    label: method.methodName,
    location: method.location,
    quantity: method.portionQuantity ? String(method.portionQuantity) : '',
    unit: method.portionUnit || 'g',
    storedAt: '',
    expiresAt: '',
    memo: '',
  };
}

// 既存ストックを編集フォームへ変換する。
function stockFormFromItem(item: StockItem): StockForm {
  return {
    methodId: item.methodId || '',
    ingredientName: item.ingredientName,
    label: item.label,
    location: item.location,
    quantity: String(item.quantity),
    unit: item.unit,
    storedAt: item.storedAt,
    expiresAt: item.expiresAt || '',
    memo: item.memo,
  };
}

// 既存の保存方法を編集フォームへ変換する。
function methodFormFromMethod(method: PreservationMethod): MethodForm {
  return {
    ingredientName: method.ingredientName,
    methodName: method.methodName,
    location: method.location,
    preparation: method.preparation,
    seasoning: method.seasoning,
    portionQuantity: method.portionQuantity ? String(method.portionQuantity) : '',
    portionUnit: method.portionUnit || 'g',
    shelfLifeDays: method.shelfLifeDays ? String(method.shelfLifeDays) : '',
    thawing: method.thawing,
    suitedDishes: method.suitedDishes,
    memo: method.memo,
  };
}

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
  const [isMethodOpen, setIsMethodOpen] = useState(false);
  const [isStockOpen, setIsStockOpen] = useState(false);
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [methodForm, setMethodForm] = useState(initialMethodForm);
  const [stockForm, setStockForm] = useState(initialStockForm);

  const sortedMethods = useMemo(
    () =>
      [...preservationMethods].sort((a, b) =>
        `${a.ingredientName}${a.methodName}`.localeCompare(`${b.ingredientName}${b.methodName}`)
      ),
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

  // 保存方法フォームの一部だけを更新する。
  function updateMethodForm(value: Partial<MethodForm>) {
    setMethodForm((current) => ({ ...current, ...value }));
  }

  // ストックフォームの一部だけを更新する。
  function updateStockForm(value: Partial<StockForm>) {
    setStockForm((current) => ({ ...current, ...value }));
  }

  // 保存方法選択時に、ストック登録で忘れやすい切り方・量・単位を引き継ぐ。
  function handleMethodSelect(methodId: string) {
    const method = preservationMethods.find((item) => item.id === methodId);
    if (!method) {
      updateStockForm({ methodId });
      return;
    }
    setStockForm((current) => ({ ...current, ...stockFormFromMethod(method) }));
  }

  // 保存方法テンプレートを追加または更新する。
  function saveMethod() {
    if (!methodForm.ingredientName || !methodForm.methodName) return;

    const nextMethod: PreservationMethod = {
      id: editingMethodId || crypto.randomUUID(),
      ingredientName: methodForm.ingredientName,
      methodName: methodForm.methodName,
      location: methodForm.location,
      preparation: methodForm.preparation,
      seasoning: methodForm.seasoning,
      portionQuantity: optionalNumber(methodForm.portionQuantity),
      portionUnit: methodForm.portionUnit,
      shelfLifeDays: optionalNumber(methodForm.shelfLifeDays),
      thawing: methodForm.thawing,
      suitedDishes: methodForm.suitedDishes,
      memo: methodForm.memo,
    };

    setPreservationMethods((current) => {
      if (!editingMethodId) return [...current, nextMethod];
      return current.map((method) => (method.id === editingMethodId ? nextMethod : method));
    });
    setMethodForm(initialMethodForm);
    setEditingMethodId(null);
    setIsMethodOpen(false);
  }

  // 編集中の保存方法を削除する。既存ストックは実物記録として残す。
  function deleteEditingMethod() {
    if (!editingMethodId) return;

    setPreservationMethods((current) => current.filter((method) => method.id !== editingMethodId));
    setStockItems((current) =>
      current.map((item) =>
        item.methodId === editingMethodId ? { ...item, methodId: undefined } : item
      )
    );
    setMethodForm(initialMethodForm);
    setEditingMethodId(null);
    setIsMethodOpen(false);
  }

  // ストックを追加または更新する。
  function saveStock() {
    if (!stockForm.ingredientName || !stockForm.label || !stockForm.storedAt) return;

    const nextStock: StockItem = {
      id: editingStockId || crypto.randomUUID(),
      methodId: stockForm.methodId || undefined,
      ingredientName: stockForm.ingredientName,
      label: stockForm.label,
      location: stockForm.location,
      quantity: Number(stockForm.quantity) || 1,
      unit: stockForm.unit,
      storedAt: stockForm.storedAt,
      expiresAt: stockForm.expiresAt || undefined,
      memo: stockForm.memo,
    };

    setStockItems((current) => {
      if (!editingStockId) return [...current, nextStock];
      return current.map((item) => (item.id === editingStockId ? nextStock : item));
    });
    setStockForm(initialStockForm);
    setEditingStockId(null);
    setIsStockOpen(false);
  }

  // ストックを削除する。
  function removeStock(id: string) {
    setStockItems((current) => current.filter((item) => item.id !== id));
  }

  // 空のフォームで保存方法追加シートを開く。
  function openMethodSheet() {
    setEditingMethodId(null);
    setMethodForm(initialMethodForm);
    setIsMethodOpen(true);
  }

  // 保存方法を選ばずにストック追加シートを開く。
  function openStockSheet() {
    setEditingStockId(null);
    setStockForm(initialStockForm);
    setIsStockOpen(true);
  }

  // 選んだ保存方法を元にストック追加シートを開く。
  function openStockSheetFromMethod(method: PreservationMethod) {
    setEditingStockId(null);
    setStockForm(stockFormFromMethod(method));
    setIsStockOpen(true);
  }

  // 保存方法カード右上の編集ボタンから、テンプレート編集シートを開く。
  function openMethodEditSheet(event: MouseEvent<HTMLButtonElement>, method: PreservationMethod) {
    event.stopPropagation();
    setEditingMethodId(method.id);
    setMethodForm(methodFormFromMethod(method));
    setIsMethodOpen(true);
  }

  // 既存ストックの日付・量・メモを変えるための編集シートを開く。
  function openStockEditSheet(item: StockItem) {
    setEditingStockId(item.id);
    setStockForm(stockFormFromItem(item));
    setIsStockOpen(true);
  }

  // 保存方法カードをキーボード操作でもストック追加へ進められるようにする。
  function handleMethodCardKeyDown(event: KeyboardEvent<HTMLElement>, method: PreservationMethod) {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    openStockSheetFromMethod(method);
  }

  // 保存方法カードを表示する。
  function renderMethod(method: PreservationMethod) {
    return (
      <article
        className={`${styles.card} ${styles.compactCard} ${pageStyles.methodCard}`}
        key={method.id}
        role="button"
        tabIndex={0}
        onClick={() => openStockSheetFromMethod(method)}
        onKeyDown={(event) => handleMethodCardKeyDown(event, method)}
      >
        <div className={pageStyles.cardHeader}>
          <div>
            <div className={styles.cardTitle}>{method.ingredientName}</div>
            <div className={styles.cardMeta}>
              {method.methodName} ・ {method.location}
            </div>
          </div>
          <button
            className={pageStyles.methodEditButton}
            type="button"
            aria-label={`${method.ingredientName} ${method.methodName}を編集`}
            onClick={(event) => openMethodEditSheet(event, method)}
          >
            <IconPencil size={22} stroke={1.7} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.chipRow}>
          {method.portionQuantity && method.portionUnit && (
            <span className={styles.chip}>
              1回 {method.portionQuantity}
              {method.portionUnit}
            </span>
          )}
          {method.shelfLifeDays && (
            <span className={styles.chip}>目安 {method.shelfLifeDays}日</span>
          )}
          {method.seasoning && method.seasoning !== 'なし' && (
            <span className={styles.chip}>下味あり</span>
          )}
        </div>
        <div className={pageStyles.detailGrid}>
          {method.preparation && (
            <div>
              <span className={pageStyles.detailLabel}>下処理</span>
              <p className={pageStyles.detailText}>{method.preparation}</p>
            </div>
          )}
          {method.thawing && (
            <div>
              <span className={pageStyles.detailLabel}>解凍</span>
              <p className={pageStyles.detailText}>{method.thawing}</p>
            </div>
          )}
          {method.suitedDishes && (
            <div>
              <span className={pageStyles.detailLabel}>向いている料理</span>
              <p className={pageStyles.detailText}>{method.suitedDishes}</p>
            </div>
          )}
          {method.memo && (
            <div>
              <span className={pageStyles.detailLabel}>メモ</span>
              <p className={pageStyles.detailText}>{method.memo}</p>
            </div>
          )}
        </div>
      </article>
    );
  }

  // ストックカードを表示する。
  function renderStock(item: StockItem) {
    const days = item.expiresAt ? daysUntilExpiry(item.expiresAt) : 999;
    const tone = expiryTone(days);

    return (
      <article className={`${styles.card} ${styles.compactCard}`} key={item.id}>
        <div className={pageStyles.cardHeader}>
          <div>
            <div className={styles.cardTitle}>{item.ingredientName}</div>
            <div className={styles.cardMeta}>
              {item.label} ・ {item.location} ・ {item.quantity}
              {item.unit}
            </div>
          </div>
          <div className={pageStyles.stockActions}>
            <button
              className={styles.btnGhost}
              type="button"
              onClick={() => openStockEditSheet(item)}
            >
              日付変更
            </button>
            <button
              className={styles.iconButton}
              type="button"
              aria-label={`${item.ingredientName} ${item.label}を削除`}
              onClick={() => removeStock(item.id)}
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
          className={styles.btnPrimary}
          type="button"
          onClick={activeView === 'methods' ? openMethodSheet : openStockSheet}
        >
          {activeView === 'methods' ? '+ 保存方法を追加' : '+ ストックを追加'}
        </button>
      </section>

      {activeView === 'methods' && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>保存方法 {sortedMethods.length}件</div>
          {sortedMethods.map(renderMethod)}
        </section>
      )}

      {activeView === 'stocks' && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>ストック {sortedStocks.length}件</div>
          {sortedStocks.map(renderStock)}
        </section>
      )}

      {isMethodOpen && (
        <BottomSheet
          ariaLabel={editingMethodId ? '保存方法を編集' : '保存方法を追加'}
          title={editingMethodId ? '保存方法を編集' : '保存方法を追加'}
          onClose={() => setIsMethodOpen(false)}
        >
          <div className={styles.formStack}>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>食材名</span>
              <input
                className={styles.input}
                placeholder="例：鶏むね肉"
                value={methodForm.ingredientName}
                onChange={(event) => updateMethodForm({ ingredientName: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>保存名</span>
              <input
                className={styles.input}
                placeholder="例：そぎ切り冷凍"
                value={methodForm.methodName}
                onChange={(event) => updateMethodForm({ methodName: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>保存場所</span>
              <select
                className={styles.input}
                value={methodForm.location}
                onChange={(event) =>
                  updateMethodForm({ location: event.target.value as StorageLocation })
                }
              >
                {locations.map((location) => (
                  <option key={location}>{location}</option>
                ))}
              </select>
            </label>
            <div className={styles.formRow}>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>1回分</span>
                <input
                  className={styles.input}
                  placeholder="例：150"
                  type="number"
                  value={methodForm.portionQuantity}
                  onChange={(event) => updateMethodForm({ portionQuantity: event.target.value })}
                />
              </label>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>単位</span>
                <select
                  className={styles.input}
                  value={methodForm.portionUnit}
                  onChange={(event) => updateMethodForm({ portionUnit: event.target.value })}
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
                value={methodForm.shelfLifeDays}
                onChange={(event) => updateMethodForm({ shelfLifeDays: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>下処理・切り方</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder="例：そぎ切りにして1回分ずつ平たく包む"
                value={methodForm.preparation}
                onChange={(event) => updateMethodForm({ preparation: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>下味</span>
              <input
                className={styles.input}
                placeholder="例：醤油・酒・しょうが"
                value={methodForm.seasoning}
                onChange={(event) => updateMethodForm({ seasoning: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>解凍方法</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder="例：冷蔵庫で半日。急ぐ時は流水で解凍する"
                value={methodForm.thawing}
                onChange={(event) => updateMethodForm({ thawing: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>向いている料理</span>
              <input
                className={styles.input}
                placeholder="例：炒め物、照り焼き、スープ"
                value={methodForm.suitedDishes}
                onChange={(event) => updateMethodForm({ suitedDishes: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>メモ</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder="例：平たくすると解凍が早い"
                value={methodForm.memo}
                onChange={(event) => updateMethodForm({ memo: event.target.value })}
              />
            </label>
            <button className={styles.btnPrimary} type="button" onClick={saveMethod}>
              {editingMethodId ? '更新する' : '追加する'}
            </button>
            {editingMethodId && (
              <button
                className={pageStyles.deleteButton}
                type="button"
                onClick={deleteEditingMethod}
              >
                保存方法を削除
              </button>
            )}
          </div>
        </BottomSheet>
      )}

      {isStockOpen && (
        <BottomSheet
          ariaLabel="ストックを追加・編集"
          title={editingStockId ? 'ストックを編集' : 'ストックを追加'}
          onClose={() => setIsStockOpen(false)}
        >
          <div className={styles.formStack}>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>保存方法</span>
              <select
                className={styles.input}
                value={stockForm.methodId}
                onChange={(event) => handleMethodSelect(event.target.value)}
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
                onChange={(event) => updateStockForm({ ingredientName: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>状態・切り方</span>
              <input
                className={styles.input}
                placeholder="例：そぎ切り冷凍"
                value={stockForm.label}
                onChange={(event) => updateStockForm({ label: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>保存場所</span>
              <select
                className={styles.input}
                value={stockForm.location}
                onChange={(event) =>
                  updateStockForm({ location: event.target.value as StorageLocation })
                }
              >
                {locations.map((location) => (
                  <option key={location}>{location}</option>
                ))}
              </select>
            </label>
            <div className={styles.formRow}>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>量</span>
                <input
                  className={styles.input}
                  placeholder="例：150"
                  type="number"
                  value={stockForm.quantity}
                  onChange={(event) => updateStockForm({ quantity: event.target.value })}
                />
              </label>
              <label className={styles.fieldStack}>
                <span className={styles.inputLabel}>単位</span>
                <select
                  className={styles.input}
                  value={stockForm.unit}
                  onChange={(event) => updateStockForm({ unit: event.target.value })}
                >
                  {units.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>保存日</span>
              <input
                className={styles.input}
                type="date"
                value={stockForm.storedAt}
                onChange={(event) => updateStockForm({ storedAt: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>期限</span>
              <input
                className={styles.input}
                type="date"
                value={stockForm.expiresAt}
                onChange={(event) => updateStockForm({ expiresAt: event.target.value })}
              />
            </label>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>メモ</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                placeholder="例：1袋分、下味は薄め"
                value={stockForm.memo}
                onChange={(event) => updateStockForm({ memo: event.target.value })}
              />
            </label>
            <button className={styles.btnPrimary} type="button" onClick={saveStock}>
              {editingStockId ? '更新する' : '追加する'}
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default PreservationPage;
