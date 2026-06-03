import type { Dispatch, SetStateAction } from 'react';
import type { FridgeItem, MealPlanItem, Recipe, ShoppingItem } from './domain';

export type TodayMealPageProps = {
  fridgeItems: FridgeItem[];
  recipes: Recipe[];
};

export type FridgePageProps = {
  fridgeItems: FridgeItem[];
  setFridgeItems: Dispatch<SetStateAction<FridgeItem[]>>;
};

export type RecipesPageProps = {
  recipes: Recipe[];
  setRecipes: Dispatch<SetStateAction<Recipe[]>>;
};

export type ShoppingPageProps = {
  shoppingItems: ShoppingItem[];
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
};

export type MealPlanPageProps = {
  mealPlans: MealPlanItem[];
  recipes: Recipe[];
  setMealPlans: Dispatch<SetStateAction<MealPlanItem[]>>;
};
