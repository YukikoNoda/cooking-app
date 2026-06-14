import { BURDEN_TAG_OPTIONS } from '../constants/recipeOptions';

export type BurdenTag = (typeof BURDEN_TAG_OPTIONS)[number];

export type MealAudience = '自分' | '彼と一緒' | '未定';

export type MealPlanStatus = '候補' | '予定';

export type IngredientQuantity = number | string;

export type RecipeIngredient = {
  groupName?: string;
  memo?: string;
  name: string;
  quantity: IngredientQuantity;
  unit: string;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  servings: number;
  cookingTimeMinutes?: number;
  ingredients: RecipeIngredient[];
  steps: string;
  tags: string[];
  needs: string[];
  burdenTags: BurdenTag[];
  prepNotes: string[];
  referenceSources: string[];
  seasoningTemplate?: string;
  tools: string[];
  lastCookedAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type StorageLocation = '冷蔵' | '冷凍' | '常温';

export type StockCategory = '野菜' | '肉' | '魚' | '卵・乳' | '調味料' | '常備菜' | 'その他';

export type PreservationMethod = {
  id: string;
  ingredientName: string;
  category?: StockCategory;
  methodName: string;
  location: StorageLocation;
  preparation: string;
  seasoning: string;
  portionQuantity?: number;
  portionUnit?: string;
  shelfLifeDays?: number;
  thawing: string;
  suitedDishes: string;
  memo: string;
};

export type StockItem = {
  id: string;
  methodId?: string;
  ingredientName: string;
  label: string;
  location: StorageLocation;
  quantity: number;
  unit: string;
  category?: StockCategory;
  count?: number;
  storedAt: string;
  expiresAt?: string;
  memo: string;
};

export type ShoppingItem = {
  id: string;
  name: string;
  quantity?: IngredientQuantity;
  unit?: string;
  checked: boolean;
};

export type MealPlanItem = {
  id: string;
  recipeId: string;
  label: string;
  audience: MealAudience;
  status: MealPlanStatus;
};
