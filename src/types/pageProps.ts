import type { Dispatch, SetStateAction } from 'react';
import type { MealPlanItem, PreservationMethod, Recipe, ShoppingItem, StockItem } from './domain';

export type TodayMealPageProps = {
  stockItems: StockItem[];
  recipes: Recipe[];
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
  shoppingItems: ShoppingItem[];
};

export type RecipesPageProps = {
  stockItems: StockItem[];
  recipes: Recipe[];
  isLoadingRecipes: boolean;
  reloadRecipes: () => Promise<void>;
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
  shoppingItems: ShoppingItem[];
};

export type ShoppingPageProps = {
  shoppingItems: ShoppingItem[];
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
};

export type PreservationPageProps = {
  preservationMethods: PreservationMethod[];
  setPreservationMethods: Dispatch<SetStateAction<PreservationMethod[]>>;
  setStockItems: Dispatch<SetStateAction<StockItem[]>>;
  stockItems: StockItem[];
};

export type MealPlanPageProps = {
  stockItems: StockItem[];
  mealPlans: MealPlanItem[];
  recipes: Recipe[];
  setMealPlans: Dispatch<SetStateAction<MealPlanItem[]>>;
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
  shoppingItems: ShoppingItem[];
};
