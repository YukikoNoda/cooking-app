import type { Dispatch, SetStateAction } from 'react';
import type { AppData, FridgeItem, MealPlanItem, Recipe, ShoppingItem } from './domain';

export type TodayMealPageProps = {
  fridgeItems: FridgeItem[];
  recipes: Recipe[];
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
  shoppingItems: ShoppingItem[];
};

export type FridgePageProps = {
  fridgeItems: FridgeItem[];
  setFridgeItems: Dispatch<SetStateAction<FridgeItem[]>>;
};

export type RecipesPageProps = {
  fridgeItems: FridgeItem[];
  recipes: Recipe[];
  setRecipes: Dispatch<SetStateAction<Recipe[]>>;
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
  shoppingItems: ShoppingItem[];
};

export type ShoppingPageProps = {
  shoppingItems: ShoppingItem[];
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
};

export type MealPlanPageProps = {
  fridgeItems: FridgeItem[];
  mealPlans: MealPlanItem[];
  recipes: Recipe[];
  setMealPlans: Dispatch<SetStateAction<MealPlanItem[]>>;
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
  shoppingItems: ShoppingItem[];
};

export type DataPageProps = {
  appData: AppData;
  setFridgeItems: Dispatch<SetStateAction<FridgeItem[]>>;
  setMealPlans: Dispatch<SetStateAction<MealPlanItem[]>>;
  setRecipes: Dispatch<SetStateAction<Recipe[]>>;
  setShoppingItems: Dispatch<SetStateAction<ShoppingItem[]>>;
};
