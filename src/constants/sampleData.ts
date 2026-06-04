import type { FridgeItem, MealPlanItem, ShoppingItem } from '../types/domain';

export const sampleFridgeItems: FridgeItem[] = [
  {
    id: 'chicken',
    name: '鶏もも肉',
    quantity: 300,
    unit: 'g',
    category: '肉',
    expiresAt: '2026-06-04',
  },
  {
    id: 'onion',
    name: '玉ねぎ',
    quantity: 2,
    unit: '個',
    category: '野菜',
    expiresAt: '2026-06-08',
  },
  {
    id: 'carrot',
    name: 'にんじん',
    quantity: 1,
    unit: '本',
    category: '野菜',
    expiresAt: '2026-06-05',
  },
  {
    id: 'egg',
    name: '卵',
    quantity: 4,
    unit: '個',
    category: '卵・乳',
    expiresAt: '2026-06-10',
  },
  {
    id: 'tofu',
    name: '豆腐',
    quantity: 1,
    unit: '丁',
    category: '大豆',
    expiresAt: '2026-06-03',
  },
  {
    id: 'komatsuna',
    name: '小松菜',
    quantity: 100,
    unit: 'g',
    category: '野菜',
    expiresAt: '2026-06-04',
  },
];

export const sampleShoppingItems: ShoppingItem[] = [
  { id: 'miso', name: '味噌', quantity: 1, unit: '袋', checked: false },
  { id: 'soy-sauce', name: '醤油', quantity: 1, unit: '本', checked: false },
  { id: 'rice', name: 'ご飯（冷凍）', quantity: 3, unit: 'パック', checked: true },
];

export const sampleMealPlans: MealPlanItem[] = [];
