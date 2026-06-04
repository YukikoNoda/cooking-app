import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { api } from './api/gas';
import styles from './App.module.css';
import { sampleFridgeItems, sampleMealPlans, sampleShoppingItems } from './constants/sampleData';
import { storageKeys } from './constants/storageKeys';
import { usePersistentState } from './hooks/usePersistentState';
import FridgePage from './pages/Fridge';
import MealPlanPage from './pages/MealPlan';
import RecipesPage from './pages/Recipes';
import ShoppingPage from './pages/Shopping';
import TodayMealPage from './pages/TodayMeal';
import type { GasRecipesResponse } from './api/gas';
import type { Recipe } from './types/domain';
import type { RecipeSheetRow } from './types/spreadsheet';
import { recipeSheetRowsToRecipes } from './utils/recipeSheetUtils';

const navItems = [
  { path: '/', icon: '✦', label: '今日' },
  { path: '/plan', icon: '◇', label: '献立' },
  { path: '/fridge', icon: '❄', label: '冷蔵庫' },
  { path: '/recipes', icon: '◎', label: 'レシピ' },
  { path: '/shopping', icon: '□', label: '買い出し' },
];

function extractRecipeRows(response: GasRecipesResponse | null) {
  if (!response) return null;
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.recipes)) return response.recipes;
  if (Array.isArray(response.data)) return response.data;
  return null;
}

// Spreadsheet行をRecipeへ変換する。シートが空ならレシピ一覧も空にする。
function toRecipesFromSheetRows(rows: RecipeSheetRow[] | null) {
  if (!rows) return null;
  return recipeSheetRowsToRecipes(rows);
}

// ============================================
// App: モバイルアプリ風レイアウトと画面遷移
//
// 処理の流れ:
//   1. レシピはGASから取得し、Spreadsheet行からRecipeへ変換する
//   2. 冷蔵庫・献立・買い出しはlocalStorageから保存済みデータを復元する
//   3. BrowserRouterで各タブ相当のURLへ切り替える
//
// 注意:
// recipesはSpreadsheetを正にする。localStorageへ保存せず、GAS未設定時は空配列にする。
// ============================================
function App() {
  const [fridgeItems, setFridgeItems] = usePersistentState({
    fallbackValue: sampleFridgeItems,
    storageKey: storageKeys.fridgeItems,
  });
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [shoppingItems, setShoppingItems] = usePersistentState({
    fallbackValue: sampleShoppingItems,
    storageKey: storageKeys.shoppingItems,
  });
  const [mealPlans, setMealPlans] = usePersistentState({
    fallbackValue: sampleMealPlans,
    storageKey: storageKeys.mealPlans,
  });

  const loadRecipes = useCallback(async () => {
    const { cached, fresh } = api.getRecipes();

    function applyRecipeResponse(response: GasRecipesResponse | null) {
      const nextRecipes = toRecipesFromSheetRows(extractRecipeRows(response));
      if (!nextRecipes) return;
      setRecipes(nextRecipes);
    }

    applyRecipeResponse(cached);
    applyRecipeResponse(await fresh);
  }, []);

  useEffect(() => {
    let canceled = false;

    async function loadInitialRecipes() {
      if (canceled) return;
      await loadRecipes();
    }

    loadInitialRecipes();
    return () => {
      canceled = true;
    };
  }, [loadRecipes]);

  return (
    <BrowserRouter>
      <div className={styles.appFrame}>
        <div className={styles.appContent}>
          <Routes>
            <Route
              path="/"
              element={
                <TodayMealPage
                  fridgeItems={fridgeItems}
                  recipes={recipes}
                  setShoppingItems={setShoppingItems}
                  shoppingItems={shoppingItems}
                />
              }
            />
            <Route
              path="/plan"
              element={
                <MealPlanPage
                  fridgeItems={fridgeItems}
                  mealPlans={mealPlans}
                  recipes={recipes}
                  setMealPlans={setMealPlans}
                  setShoppingItems={setShoppingItems}
                  shoppingItems={shoppingItems}
                />
              }
            />
            <Route
              path="/fridge"
              element={<FridgePage fridgeItems={fridgeItems} setFridgeItems={setFridgeItems} />}
            />
            <Route
              path="/recipes"
              element={
                <RecipesPage
                  fridgeItems={fridgeItems}
                  recipes={recipes}
                  reloadRecipes={loadRecipes}
                  setShoppingItems={setShoppingItems}
                  shoppingItems={shoppingItems}
                />
              }
            />
            <Route
              path="/shopping"
              element={
                <ShoppingPage shoppingItems={shoppingItems} setShoppingItems={setShoppingItems} />
              }
            />
          </Routes>
        </div>

        <nav className={styles.tabBar} aria-label="主要ナビゲーション">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              className={({ isActive }) =>
                isActive ? `${styles.tabItem} ${styles.active}` : styles.tabItem
              }
              to={item.path}
            >
              <span className={styles.tabIcon} aria-hidden="true">
                {item.icon}
              </span>
              <span className={styles.tabLabel}>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </BrowserRouter>
  );
}

export default App;
