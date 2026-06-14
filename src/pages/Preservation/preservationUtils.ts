import type {
  PreservationMethod,
  StockCategory,
  StockItem,
  StorageLocation,
} from '../../types/domain';
import type { MethodEntryForm, MethodForm, MethodGroup, MethodKind, StockForm } from './types';
import { stockCategories } from './types';

// 期限の近さをCSSクラスへ変換する。
export function expiryTone(days: number) {
  if (days <= 1) return 'danger';
  if (days <= 3) return 'warning';
  return 'fresh';
}

// 新しい保存方法フォーム行を作る。uiIdは未保存行の開閉や並び替えに使う。
export function createMethodEntry(): MethodEntryForm {
  return {
    ingredientName: '',
    category: 'その他',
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
    id: '',
    kind: '冷凍保存',
    uiId: crypto.randomUUID(),
  };
}

// 数値入力が空のときはundefinedへ寄せ、任意項目として保存する。
export function optionalNumber(value: string) {
  const parsedValue = Number(value);
  if (!value || Number.isNaN(parsedValue)) return undefined;
  return parsedValue;
}

// 既存データや保存方法から、ストック種類の初期値をゆるく推定する。
export function resolveStockCategory(
  value: string | undefined,
  ingredientName = ''
): StockCategory {
  if (value && stockCategories.includes(value as StockCategory)) return value as StockCategory;

  if (/[肉鶏豚牛]/.test(ingredientName)) return '肉';
  if (/[魚鮭鯖鯵鰯鱈]/.test(ingredientName)) return '魚';
  if (/[卵玉子牛乳チーズバター]/.test(ingredientName)) return '卵・乳';
  if (/[醤油味噌塩砂糖酢油みりん酒ソース]/.test(ingredientName)) return '調味料';
  if (/[菜葱ねぎ玉ねぎ人参にんじん芋じゃがいも小松菜白菜キャベツ]/.test(ingredientName))
    return '野菜';

  return 'その他';
}

// 保存方法からストック登録フォームの初期値を作る。
export function stockFormFromMethod(method: PreservationMethod): StockForm {
  return {
    methodId: method.id,
    ingredientName: method.ingredientName,
    label: method.methodName,
    location: method.location,
    quantity: method.portionQuantity ? String(method.portionQuantity) : '',
    unit: method.portionUnit || 'g',
    category: resolveStockCategory(method.category, method.ingredientName),
    useCount: false,
    count: '1',
    storedAt: '',
    expiresAt: '',
    memo: '',
  };
}

// 既存ストックを編集フォームへ変換する。
export function stockFormFromItem(item: StockItem): StockForm {
  return {
    methodId: item.methodId || '',
    ingredientName: item.ingredientName,
    label: item.label,
    location: item.location,
    quantity: String(item.quantity),
    unit: item.unit,
    category: resolveStockCategory(item.category ?? item.memo, item.ingredientName),
    useCount: item.count !== undefined,
    count: String(item.count ?? 1),
    storedAt: item.storedAt,
    expiresAt: item.expiresAt || '',
    memo: item.memo,
  };
}

// 既存の保存方法を編集フォームへ変換する。
export function methodFormFromMethod(method: PreservationMethod): MethodForm {
  return {
    ingredientName: method.ingredientName,
    category: resolveStockCategory(method.category, method.ingredientName),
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
export function methodEntryFromMethod(method: PreservationMethod): MethodEntryForm {
  return {
    ...methodFormFromMethod(method),
    id: method.id,
    kind: methodKindFromMethod(method),
    uiId: method.id,
  };
}

// フォーム行から保存方法データを作る。
export function methodFromEntry(
  entry: MethodEntryForm,
  ingredientName: string,
  category: StockCategory
): PreservationMethod {
  return {
    id: entry.id || crypto.randomUUID(),
    ingredientName,
    category,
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
export function methodKindFromMethod(method: PreservationMethod): MethodKind {
  if (method.location === '冷蔵') return '冷蔵保存';
  if (method.location === '常温') return '常温保存';
  if (method.seasoning && method.seasoning !== 'なし') return '下味冷凍';
  return '冷凍保存';
}

// 保存タイプを保存場所へ変換する。
export function locationFromMethodKind(kind: MethodKind): StorageLocation {
  if (kind === '冷蔵保存') return '冷蔵';
  if (kind === '常温保存') return '常温';
  return '冷凍';
}

// 保存方法を食材名ごとにまとめる。
export function groupMethodsByIngredient(methods: PreservationMethod[]) {
  const groups = new Map<string, PreservationMethod[]>();

  methods.forEach((method) => {
    const currentMethods = groups.get(method.ingredientName) || [];
    groups.set(method.ingredientName, [...currentMethods, method]);
  });

  return [...groups.entries()]
    .map(
      ([ingredientName, groupedMethods]): MethodGroup => ({
        category: resolveStockCategory(groupedMethods[0]?.category, ingredientName),
        ingredientName,
        methods: groupedMethods,
      })
    )
    .sort((a, b) => a.ingredientName.localeCompare(b.ingredientName));
}
