import { useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { IconArrowDown, IconArrowUp, IconChevronDown, IconPencil } from '@tabler/icons-react';
import styles from '../App.module.css';
import pageStyles from './Preservation.module.css';
import BottomSheet from '../components/BottomSheet';
import type { PreservationMethod, StockItem, StorageLocation } from '../types/domain';
import type { PreservationPageProps } from '../types/pageProps';
import { daysUntilExpiry, expiryLabel } from '../utils/dateUtils';

const locations: StorageLocation[] = ['冷凍', '冷蔵', '常温'];
const units = ['個', '本', '枚', 'g', 'kg', 'ml', '袋', '丁', 'パック'];

type ActiveView = 'methods' | 'stocks';

type MethodKind = '冷蔵保存' | '冷凍保存' | '下味冷凍' | '常温保存';

const methodKinds: MethodKind[] = ['冷蔵保存', '冷凍保存', '下味冷凍', '常温保存'];

const methodFormCopy: Record<
  MethodKind,
  {
    methodPlaceholder: string;
    preparationLabel: string;
    preparationPlaceholder: string;
    thawingLabel: string;
    thawingPlaceholder: string;
  }
> = {
  冷蔵保存: {
    methodPlaceholder: '例：茹でて冷蔵',
    preparationLabel: '冷蔵前の下処理',
    preparationPlaceholder: '例：茹でて裂く、洗って水気を切る',
    thawingLabel: '使い方',
    thawingPlaceholder: '例：そのまま加熱する、汁物に入れる',
  },
  冷凍保存: {
    methodPlaceholder: '例：そぎ切り冷凍',
    preparationLabel: '冷凍前の切り方・包み方',
    preparationPlaceholder: '例：そぎ切りにして1回分ずつ平たく包む',
    thawingLabel: '解凍方法',
    thawingPlaceholder: '例：冷蔵庫で半日。急ぐ時は流水で解凍する',
  },
  下味冷凍: {
    methodPlaceholder: '例：しょうが醤油の下味冷凍',
    preparationLabel: '切り方・漬け方',
    preparationPlaceholder: '例：1食分に分けて調味料を揉み込む',
    thawingLabel: '解凍・加熱方法',
    thawingPlaceholder: '例：冷蔵庫で半日。凍ったままなら弱火でほぐす',
  },
  常温保存: {
    methodPlaceholder: '例：乾物の小分け保存',
    preparationLabel: '保存前の下処理',
    preparationPlaceholder: '例：密閉袋に小分けする',
    thawingLabel: '使い方',
    thawingPlaceholder: '例：水で戻してから加熱する',
  },
};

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

type MethodGroup = {
  ingredientName: string;
  methods: PreservationMethod[];
};

type MethodEntryForm = MethodForm & {
  id: string;
  kind: MethodKind;
  uiId: string;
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

// 新しい保存方法フォーム行を作る。uiIdは未保存行の開閉や並び替えに使う。
function createMethodEntry(): MethodEntryForm {
  return {
    ...initialMethodForm,
    id: '',
    kind: '冷凍保存',
    uiId: crypto.randomUUID(),
  };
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

// 保存方法を複数編集用のフォーム行へ変換する。
function methodEntryFromMethod(method: PreservationMethod): MethodEntryForm {
  return {
    ...methodFormFromMethod(method),
    id: method.id,
    kind: methodKindFromMethod(method),
    uiId: method.id,
  };
}

// フォーム行から保存方法データを作る。
function methodFromEntry(entry: MethodEntryForm, ingredientName: string): PreservationMethod {
  return {
    id: entry.id || crypto.randomUUID(),
    ingredientName,
    methodName: entry.methodName,
    location: locationFromMethodKind(entry.kind),
    preparation: entry.preparation,
    seasoning: entry.kind === '下味冷凍' ? entry.seasoning : 'なし',
    portionQuantity: optionalNumber(entry.portionQuantity),
    portionUnit: entry.portionUnit,
    shelfLifeDays: optionalNumber(entry.shelfLifeDays),
    thawing: entry.thawing,
    suitedDishes: entry.suitedDishes,
    memo: entry.memo,
  };
}

// 保存方法の内容から、フォームで選ぶ保存タイプを推定する。
function methodKindFromMethod(method: PreservationMethod): MethodKind {
  if (method.location === '冷蔵') return '冷蔵保存';
  if (method.location === '常温') return '常温保存';
  if (method.seasoning && method.seasoning !== 'なし') return '下味冷凍';
  return '冷凍保存';
}

// 保存タイプを保存場所へ変換する。
function locationFromMethodKind(kind: MethodKind): StorageLocation {
  if (kind === '冷蔵保存') return '冷蔵';
  if (kind === '常温保存') return '常温';
  return '冷凍';
}

// 保存方法を食材名ごとにまとめる。
function groupMethodsByIngredient(methods: PreservationMethod[]) {
  const groups = new Map<string, PreservationMethod[]>();

  methods.forEach((method) => {
    const currentMethods = groups.get(method.ingredientName) || [];
    groups.set(method.ingredientName, [...currentMethods, method]);
  });

  return [...groups.entries()]
    .map(
      ([ingredientName, groupedMethods]): MethodGroup => ({
        ingredientName,
        methods: groupedMethods,
      })
    )
    .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName));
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
  const [isMethodGroupOpen, setIsMethodGroupOpen] = useState(false);
  const [isStockOpen, setIsStockOpen] = useState(false);
  const [editingIngredientName, setEditingIngredientName] = useState<string | null>(null);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [groupIngredientName, setGroupIngredientName] = useState('');
  const [methodEntries, setMethodEntries] = useState<MethodEntryForm[]>(() => [
    createMethodEntry(),
  ]);
  const [expandedMethodEntryIds, setExpandedMethodEntryIds] = useState<string[]>([]);
  const [stockForm, setStockForm] = useState(initialStockForm);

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

  // ストックフォームの一部だけを更新する。
  function updateStockForm(value: Partial<StockForm>) {
    setStockForm((current) => ({ ...current, ...value }));
  }

  // 保存方法フォームの指定行を更新する。
  function updateMethodEntry(index: number, value: Partial<MethodEntryForm>) {
    setMethodEntries((current) =>
      current.map((entry, entryIndex) => {
        if (entryIndex !== index) return entry;

        const nextEntry = { ...entry, ...value };
        if (value.kind) {
          nextEntry.location = locationFromMethodKind(value.kind);
          nextEntry.seasoning =
            value.kind === '下味冷凍' && nextEntry.seasoning === 'なし' ? '' : nextEntry.seasoning;
        }

        return nextEntry;
      })
    );
  }

  // 同じ食材に保存方法フォームを1件追加する。
  function addMethodEntry() {
    const nextEntry = createMethodEntry();
    setMethodEntries((current) => [...current, nextEntry]);
    setExpandedMethodEntryIds((current) => [...current, nextEntry.uiId]);
  }

  // 指定した保存方法フォームを削除する。最低1件は入力欄を残す。
  function removeMethodEntry(index: number) {
    setMethodEntries((current) => {
      if (current.length <= 1) return current;
      const removedEntry = current[index];
      setExpandedMethodEntryIds((ids) => ids.filter((id) => id !== removedEntry.uiId));
      return current.filter((_, entryIndex) => entryIndex !== index);
    });
  }

  // 保存方法フォーム行を開閉する。
  function toggleMethodEntry(uiId: string) {
    setExpandedMethodEntryIds((current) => {
      if (current.includes(uiId)) return current.filter((id) => id !== uiId);
      return [...current, uiId];
    });
  }

  // 保存方法フォーム行を上下へ移動する。
  function moveMethodEntry(index: number, direction: -1 | 1) {
    setMethodEntries((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;

      const nextEntries = [...current];
      [nextEntries[index], nextEntries[targetIndex]] = [
        nextEntries[targetIndex],
        nextEntries[index],
      ];
      return nextEntries;
    });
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

  // 食材ごとの保存方法をまとめて追加または更新する。
  function saveMethodGroup() {
    const nextIngredientName = groupIngredientName.trim();
    if (!nextIngredientName) return;

    const nextMethods = methodEntries
      .filter((entry) => entry.methodName.trim())
      .map((entry) => methodFromEntry(entry, nextIngredientName));
    if (nextMethods.length === 0) return;

    const nextMethodIds = new Set(nextMethods.map((method) => method.id));

    setPreservationMethods((current) => {
      const methodsOutsideGroup = editingIngredientName
        ? current.filter((method) => method.ingredientName !== editingIngredientName)
        : current;

      return [...methodsOutsideGroup, ...nextMethods];
    });
    setStockItems((current) =>
      current.map((item) => {
        if (!item.methodId) return item;
        const wasInEditingGroup = preservationMethods.some(
          (method) => method.id === item.methodId && method.ingredientName === editingIngredientName
        );
        if (!wasInEditingGroup || nextMethodIds.has(item.methodId)) return item;
        return { ...item, methodId: undefined };
      })
    );
    const nextEmptyEntry = createMethodEntry();
    setGroupIngredientName('');
    setMethodEntries([nextEmptyEntry]);
    setExpandedMethodEntryIds([nextEmptyEntry.uiId]);
    setEditingIngredientName(null);
    setIsMethodGroupOpen(false);
  }

  // 編集中の食材に紐づく保存方法をまとめて削除する。
  function deleteEditingMethodGroup() {
    if (!editingIngredientName) return;

    const deletingMethodIds = new Set(
      preservationMethods
        .filter((method) => method.ingredientName === editingIngredientName)
        .map((method) => method.id)
    );

    setPreservationMethods((current) =>
      current.filter((method) => method.ingredientName !== editingIngredientName)
    );
    setStockItems((current) =>
      current.map((item) =>
        item.methodId && deletingMethodIds.has(item.methodId)
          ? { ...item, methodId: undefined }
          : item
      )
    );
    const nextEmptyEntry = createMethodEntry();
    setGroupIngredientName('');
    setMethodEntries([nextEmptyEntry]);
    setExpandedMethodEntryIds([nextEmptyEntry.uiId]);
    setEditingIngredientName(null);
    setIsMethodGroupOpen(false);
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
    const nextEmptyEntry = createMethodEntry();
    setEditingIngredientName(null);
    setGroupIngredientName('');
    setMethodEntries([nextEmptyEntry]);
    setExpandedMethodEntryIds([nextEmptyEntry.uiId]);
    setIsMethodGroupOpen(true);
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

  // 食材カード右上の編集ボタンから、その食材の保存方法編集シートを開く。
  function openMethodGroupEditSheet(event: MouseEvent<HTMLButtonElement>, group: MethodGroup) {
    event.stopPropagation();
    const entries = group.methods.map(methodEntryFromMethod);
    setEditingIngredientName(group.ingredientName);
    setGroupIngredientName(group.ingredientName);
    setMethodEntries(entries);
    setExpandedMethodEntryIds(entries[0] ? [entries[0].uiId] : []);
    setIsMethodGroupOpen(true);
  }

  // 既存ストックの日付・量・メモを変えるための編集シートを開く。
  function openStockEditSheet(item: StockItem) {
    setEditingStockId(item.id);
    setStockForm(stockFormFromItem(item));
    setIsStockOpen(true);
  }

  // 食材ごとの保存方法カードを表示する。
  function renderMethodGroup(group: MethodGroup) {
    return (
      <article
        className={`${styles.card} ${styles.compactCard} ${pageStyles.methodCard}`}
        key={group.ingredientName}
      >
        <div className={pageStyles.cardHeader}>
          <div>
            <div className={styles.cardTitle}>{group.ingredientName}</div>
            <div className={styles.cardMeta}>保存方法 {group.methods.length}件</div>
          </div>
          <button
            className={pageStyles.methodEditButton}
            type="button"
            aria-label={`${group.ingredientName}の保存方法を編集`}
            onClick={(event) => openMethodGroupEditSheet(event, group)}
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
                onClick={() => openStockSheetFromMethod(method)}
              >
                ストック追加
              </button>
            </div>
          ))}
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
          className={activeView === 'methods' ? pageStyles.secondaryAddButton : styles.btnPrimary}
          type="button"
          onClick={activeView === 'methods' ? openMethodSheet : openStockSheet}
        >
          {activeView === 'methods' ? '+ 保存方法を追加' : '+ ストックを追加'}
        </button>
      </section>

      {activeView === 'methods' && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>食材別の保存方法 {methodGroups.length}件</div>
          {methodGroups.map(renderMethodGroup)}
        </section>
      )}

      {activeView === 'stocks' && (
        <section className={styles.section}>
          <div className={styles.sectionLabel}>ストック {sortedStocks.length}件</div>
          {sortedStocks.map(renderStock)}
        </section>
      )}

      {isMethodGroupOpen && (
        <BottomSheet
          ariaLabel={editingIngredientName ? '保存方法を編集' : '保存方法を追加'}
          title={editingIngredientName ? '保存方法を編集' : '保存方法を追加'}
          onClose={() => setIsMethodGroupOpen(false)}
        >
          <div className={styles.formStack}>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>食材名</span>
              <input
                className={styles.input}
                placeholder="例：鶏むね肉"
                value={groupIngredientName}
                onChange={(event) => setGroupIngredientName(event.target.value)}
              />
            </label>
            {methodEntries.map((entry, index) => {
              const copy = methodFormCopy[entry.kind];
              const isExpanded = expandedMethodEntryIds.includes(entry.uiId);
              const entryTitle = entry.methodName || '保存方法を入力';

              return (
                <div className={pageStyles.methodEditorBlock} key={entry.uiId}>
                  <div className={pageStyles.methodEditorHeader}>
                    <button
                      className={pageStyles.methodEditorToggle}
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleMethodEntry(entry.uiId)}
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
                    <div className={pageStyles.methodEditorActions}>
                      <button
                        className={pageStyles.methodEntryMoveButton}
                        type="button"
                        aria-label={`${entryTitle}を上へ移動`}
                        disabled={index === 0}
                        onClick={() => moveMethodEntry(index, -1)}
                      >
                        <IconArrowUp size={17} stroke={2} aria-hidden="true" />
                      </button>
                      <button
                        className={pageStyles.methodEntryMoveButton}
                        type="button"
                        aria-label={`${entryTitle}を下へ移動`}
                        disabled={index === methodEntries.length - 1}
                        onClick={() => moveMethodEntry(index, 1)}
                      >
                        <IconArrowDown size={17} stroke={2} aria-hidden="true" />
                      </button>
                      {methodEntries.length > 1 && (
                        <button
                          className={pageStyles.methodEntryRemoveButton}
                          type="button"
                          onClick={() => removeMethodEntry(index)}
                        >
                          削除
                        </button>
                      )}
                    </div>
                  </div>
                  {isExpanded && (
                    <div className={pageStyles.methodEditorBody}>
                      <label className={styles.fieldStack}>
                        <span className={styles.inputLabel}>保存タイプ</span>
                        <select
                          className={styles.input}
                          value={entry.kind}
                          onChange={(event) =>
                            updateMethodEntry(index, { kind: event.target.value as MethodKind })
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
                          onChange={(event) =>
                            updateMethodEntry(index, { methodName: event.target.value })
                          }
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
                              updateMethodEntry(index, { portionQuantity: event.target.value })
                            }
                          />
                        </label>
                        <label className={styles.fieldStack}>
                          <span className={styles.inputLabel}>単位</span>
                          <select
                            className={styles.input}
                            value={entry.portionUnit}
                            onChange={(event) =>
                              updateMethodEntry(index, { portionUnit: event.target.value })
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
                            updateMethodEntry(index, { shelfLifeDays: event.target.value })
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
                            updateMethodEntry(index, { preparation: event.target.value })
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
                              updateMethodEntry(index, { seasoning: event.target.value })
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
                          onChange={(event) =>
                            updateMethodEntry(index, { thawing: event.target.value })
                          }
                        />
                      </label>
                      <label className={styles.fieldStack}>
                        <span className={styles.inputLabel}>向いている料理</span>
                        <input
                          className={styles.input}
                          placeholder="例：炒め物、照り焼き、スープ"
                          value={entry.suitedDishes}
                          onChange={(event) =>
                            updateMethodEntry(index, { suitedDishes: event.target.value })
                          }
                        />
                      </label>
                      <label className={styles.fieldStack}>
                        <span className={styles.inputLabel}>メモ</span>
                        <textarea
                          className={`${styles.input} ${styles.textarea}`}
                          placeholder="例：平たくすると解凍が早い"
                          value={entry.memo}
                          onChange={(event) =>
                            updateMethodEntry(index, { memo: event.target.value })
                          }
                        />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
            <button
              className={pageStyles.secondaryAddButton}
              type="button"
              onClick={addMethodEntry}
            >
              + 保存方法を追加
            </button>
            <button className={styles.btnPrimary} type="button" onClick={saveMethodGroup}>
              {editingIngredientName ? '更新する' : '追加する'}
            </button>
            {editingIngredientName && (
              <button
                className={pageStyles.deleteButton}
                type="button"
                onClick={deleteEditingMethodGroup}
              >
                この食材の保存方法を削除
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
