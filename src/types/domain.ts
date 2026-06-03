export type BurdenTag =
  | '包丁なし'
  | '10分以内'
  | 'ワンパン'
  | 'レンジ'
  | '洗い物少ない'
  | '切る食材少ない'
  | '味付け固定'
  | '彼向けOK';

export type MealAudience = '自分' | '彼と一緒' | '未定';

export type MealPlanStatus = '候補' | '予定';

export type RecipeIngredient = {
  name: string;
  quantity: number;
  unit: string;
};

export type Recipe = {
  id: string;
  title: string;
  description: string;
  servings: number;
  cookingTimeMinutes: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  needs: string[];
  burdenTags: BurdenTag[];
  prepNotes: string[];
  seasoningTemplate?: string;
  tools: string[];
};

export type FridgeItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  expiresAt?: string;
};

export type ShoppingItem = {
  id: string;
  name: string;
  quantity?: number;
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

export type AppData = {
  fridgeItems: FridgeItem[];
  mealPlans: MealPlanItem[];
  recipes: Recipe[];
  shoppingItems: ShoppingItem[];
};
