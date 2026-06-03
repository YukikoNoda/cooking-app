import type { FridgeItem, Recipe, ShoppingItem } from '../types/domain';

export const sampleRecipes: Recipe[] = [
  {
    id: 'tomato-pasta',
    title: 'トマトとツナの時短パスタ',
    servings: 2,
    cookingTimeMinutes: 20,
    ingredients: [
      { name: 'パスタ', quantity: 180, unit: 'g' },
      { name: 'トマト缶', quantity: 1, unit: '缶' },
      { name: 'ツナ', quantity: 1, unit: '缶' },
    ],
    steps: ['パスタを茹でる', 'トマト缶とツナを温める', '茹でたパスタと合わせる'],
    tags: ['時短', '買い足し少なめ', '平日向け'],
  },
  {
    id: 'chicken-rice',
    title: '鶏むね肉のレモン照り焼き',
    servings: 2,
    cookingTimeMinutes: 30,
    ingredients: [
      { name: '鶏むね肉', quantity: 1, unit: '枚' },
      { name: 'レモン', quantity: 0.5, unit: '個' },
      { name: 'しょうゆ', quantity: 1, unit: '大さじ' },
    ],
    steps: ['鶏むね肉をそぎ切りにする', '調味料をからめて焼く', 'レモンを添える'],
    tags: ['高たんぱく', 'お弁当', '作り置き'],
  },
  {
    id: 'vegetable-soup',
    title: '残り野菜の具だくさんスープ',
    servings: 3,
    cookingTimeMinutes: 25,
    ingredients: [
      { name: 'にんじん', quantity: 1, unit: '本' },
      { name: '玉ねぎ', quantity: 1, unit: '個' },
      { name: 'コンソメ', quantity: 1, unit: '個' },
    ],
    steps: ['野菜を切る', '鍋で軽く炒める', '水とコンソメを入れて煮る'],
    tags: ['冷蔵庫整理', '野菜多め', '朝食'],
  },
];

export const sampleFridgeItems: FridgeItem[] = [
  { id: 'egg', name: '卵', quantity: 6, unit: '個', expiresAt: '2026-06-08' },
  {
    id: 'milk',
    name: '牛乳',
    quantity: 1,
    unit: '本',
    expiresAt: '2026-06-06',
  },
  {
    id: 'carrot',
    name: 'にんじん',
    quantity: 2,
    unit: '本',
    expiresAt: '2026-06-12',
  },
];

export const sampleShoppingItems: ShoppingItem[] = [
  { id: 'pasta', name: 'パスタ', quantity: 1, unit: '袋', checked: false },
  {
    id: 'tomato-can',
    name: 'トマト缶',
    quantity: 2,
    unit: '缶',
    checked: false,
  },
  { id: 'lemon', name: 'レモン', quantity: 1, unit: '個', checked: true },
];
