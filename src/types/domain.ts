export type CookingTimeRange = '15分以内' | '30分以内' | '60分以内';

export type RecipeIngredient = {
  name: string;
  quantity: number;
  unit: string;
};

export type Recipe = {
  id: string;
  title: string;
  servings: number;
  cookingTimeMinutes: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
};

export type FridgeItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  expiresAt?: string;
};

export type ShoppingItem = {
  id: string;
  name: string;
  quantity?: number;
  unit?: string;
  checked: boolean;
};
