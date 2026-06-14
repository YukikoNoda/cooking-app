import type { PreservationMethod, StockCategory, StorageLocation } from '../../types/domain';
import { INGREDIENT_UNITS } from '../../constants/ingredientOptions';

export const locations: StorageLocation[] = ['冷蔵', '冷凍', '常温'];
export const units = INGREDIENT_UNITS;
export const stockCategories: StockCategory[] = [
  '野菜',
  '肉',
  '魚',
  '卵・乳',
  '調味料',
  '常備菜',
  'その他',
];

export type ActiveView = 'methods' | 'stocks';

export type MethodKind = '冷蔵保存' | '冷凍保存' | '下味冷凍' | '常温保存';

export const methodKinds: MethodKind[] = ['冷蔵保存', '冷凍保存', '下味冷凍', '常温保存'];

export const methodFormCopy: Record<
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

export type MethodForm = {
  ingredientName: string;
  category: StockCategory;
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

export type StockForm = {
  methodId: string;
  ingredientName: string;
  label: string;
  location: StorageLocation;
  quantity: string;
  unit: string;
  category: StockCategory;
  useCount: boolean;
  count: string;
  storedAt: string;
  expiresAt: string;
  memo: string;
};

export type MethodGroup = {
  category: StockCategory;
  ingredientName: string;
  methods: PreservationMethod[];
};

export type MethodEntryForm = MethodForm & {
  id: string;
  kind: MethodKind;
  uiId: string;
};

export const initialMethodForm: MethodForm = {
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
};

export const initialStockForm: StockForm = {
  methodId: '',
  ingredientName: '',
  label: '',
  location: '冷蔵',
  quantity: '',
  unit: 'g',
  category: 'その他',
  useCount: false,
  count: '1',
  storedAt: '',
  expiresAt: '',
  memo: '',
};
