import { useEffect } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { api } from './api/gas';
import {
  sampleFridgeItems,
  sampleMealPlans,
  sampleRecipes,
  sampleShoppingItems,
} from './constants/sampleData';
import { storageKeys } from './constants/storageKeys';
import { usePersistentState } from './hooks/usePersistentState';
import DataPage from './pages/Data';
import FridgePage from './pages/Fridge';
import MealPlanPage from './pages/MealPlan';
import RecipesPage from './pages/Recipes';
import ShoppingPage from './pages/Shopping';
import TodayMealPage from './pages/TodayMeal';
import type { GasRecipesResponse } from './api/gas';
import type { RecipeSheetRow } from './types/spreadsheet';
import { recipeSheetRowsToRecipes } from './utils/recipeSheetUtils';

const navItems = [
  { path: '/', icon: '✦', label: '今日' },
  { path: '/plan', icon: '◇', label: '献立' },
  { path: '/fridge', icon: '❄', label: '冷蔵庫' },
  { path: '/recipes', icon: '◎', label: 'レシピ' },
  { path: '/shopping', icon: '□', label: '買い出し' },
  { path: '/data', icon: '≡', label: 'データ' },
];

function extractRecipeRows(response: GasRecipesResponse | null) {
  if (!response) return null;
  if (Array.isArray(response)) return response;
  if (Array.isArray(response.recipes)) return response.recipes;
  if (Array.isArray(response.data)) return response.data;
  return null;
}

// Spreadsheet行をRecipeへ変換し、空配列なら既存レシピを保持する。
function toRecipesFromSheetRows(rows: RecipeSheetRow[] | null) {
  if (!rows || rows.length === 0) return null;
  return recipeSheetRowsToRecipes(rows);
}

// ============================================
// App: モバイルアプリ風レイアウトと画面遷移
//
// 処理の流れ:
//   1. localStorageから保存済みデータを復元する
//   2. BrowserRouterで各タブ相当のURLへ切り替える
//   3. 各画面の編集結果をlocalStorageへ保存する
//
// 注意:
// 参考UIに合わせて、まずは1画面完結のローカル状態で操作感を作る。
// GASへ移行するときは、usePersistentStateの利用箇所をAPI層へ置き換える。
// ============================================
function App() {
  const [fridgeItems, setFridgeItems] = usePersistentState({
    fallbackValue: sampleFridgeItems,
    storageKey: storageKeys.fridgeItems,
  });
  const [recipes, setRecipes] = usePersistentState({
    fallbackValue: sampleRecipes,
    storageKey: storageKeys.recipes,
  });
  const [shoppingItems, setShoppingItems] = usePersistentState({
    fallbackValue: sampleShoppingItems,
    storageKey: storageKeys.shoppingItems,
  });
  const [mealPlans, setMealPlans] = usePersistentState({
    fallbackValue: sampleMealPlans,
    storageKey: storageKeys.mealPlans,
  });

  useEffect(() => {
    let canceled = false;
    const { cached, fresh } = api.getRecipes();

    function applyRecipeResponse(response: GasRecipesResponse | null) {
      const nextRecipes = toRecipesFromSheetRows(extractRecipeRows(response));
      if (!nextRecipes || canceled) return;
      setRecipes(nextRecipes);
    }

    applyRecipeResponse(cached);
    fresh.then(applyRecipeResponse);

    return () => {
      canceled = true;
    };
  }, [setRecipes]);

  return (
    <BrowserRouter>
      <div className="appFrame">
        <div className="appContent">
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
                  setRecipes={setRecipes}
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
            <Route
              path="/data"
              element={
                <DataPage
                  appData={{
                    fridgeItems,
                    mealPlans,
                    recipes,
                    shoppingItems,
                  }}
                  setFridgeItems={setFridgeItems}
                  setMealPlans={setMealPlans}
                  setRecipes={setRecipes}
                  setShoppingItems={setShoppingItems}
                />
              }
            />
          </Routes>
        </div>

        <nav className="tabBar" aria-label="主要ナビゲーション">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              className={({ isActive }) => (isActive ? 'tabItem active' : 'tabItem')}
              to={item.path}
            >
              <span className="tabIcon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="tabLabel">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </BrowserRouter>
  );
}

export default App;
