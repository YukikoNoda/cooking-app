import type { FridgeItem, MealPlanItem, Recipe, ShoppingItem } from '../types/domain';

export const sampleRecipes: Recipe[] = [
  {
    id: 'oyakodon',
    title: '親子丼',
    description: 'シンプルで満足感のある定番',
    servings: 2,
    cookingTimeMinutes: 20,
    ingredients: [
      { name: '鶏もも肉', quantity: 300, unit: 'g' },
      { name: '玉ねぎ', quantity: 1, unit: '個' },
      { name: '卵', quantity: 2, unit: '個' },
    ],
    steps: [
      '玉ねぎを薄切りにする',
      'だし、醤油、みりんで煮る',
      '鶏肉を加えて火を通す',
      '卵でとじてご飯にかける',
    ],
    tags: ['丼', '和食', '簡単'],
    needs: ['鶏もも肉', '玉ねぎ', '卵'],
    burdenTags: ['味付け固定', '彼向けOK', 'ワンパン'],
    prepNotes: ['玉ねぎはスライサーで薄切りにすると早い', '鶏肉はキッチンバサミで切ってもOK'],
    seasoningTemplate: '醤油・みりん・酒 = 1:1:1',
    tools: ['フライパン', 'スライサー', 'キッチンバサミ'],
  },
  {
    id: 'miso-soup',
    title: 'にんじんと豆腐の味噌汁',
    description: '毎日飲めるやさしい味',
    servings: 2,
    cookingTimeMinutes: 10,
    ingredients: [
      { name: 'にんじん', quantity: 0.5, unit: '本' },
      { name: '豆腐', quantity: 0.5, unit: '丁' },
      { name: '味噌', quantity: 1, unit: '大さじ' },
    ],
    steps: ['にんじんを薄切りにする', '豆腐を角切りにする', 'だし汁で煮て味噌を溶く'],
    tags: ['汁物', '和食', '時短'],
    needs: ['にんじん', '豆腐', '味噌'],
    burdenTags: ['10分以内', '洗い物少ない', '味付け固定'],
    prepNotes: ['にんじんは薄切りにすると火が通りやすい', '豆腐は手で崩してもOK'],
    seasoningTemplate: '味噌は最後に溶く',
    tools: ['小鍋'],
  },
  {
    id: 'komatsuna-egg',
    title: '小松菜と卵の炒め物',
    description: '5分でできる栄養おかず',
    servings: 1,
    cookingTimeMinutes: 8,
    ingredients: [
      { name: '小松菜', quantity: 100, unit: 'g' },
      { name: '卵', quantity: 1, unit: '個' },
    ],
    steps: ['小松菜を3cm幅に切る', '油を熱して卵を炒める', '小松菜を加えて塩こしょうで味付けする'],
    tags: ['炒め物', '時短', '1人分'],
    needs: ['小松菜', '卵'],
    burdenTags: ['10分以内', 'ワンパン', '切る食材少ない'],
    prepNotes: ['小松菜はキッチンバサミで3cm幅に切れる', '卵は先に溶いておく'],
    seasoningTemplate: '塩こしょう + しょうゆ少し',
    tools: ['フライパン', 'キッチンバサミ'],
  },
];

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

export const sampleMealPlans: MealPlanItem[] = [
  {
    id: 'tonight',
    recipeId: 'oyakodon',
    label: '今日',
    audience: '彼と一緒',
    status: '予定',
  },
  {
    id: 'tomorrow',
    recipeId: 'miso-soup',
    label: '明日',
    audience: '自分',
    status: '候補',
  },
];
