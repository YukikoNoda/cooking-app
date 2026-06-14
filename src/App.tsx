import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { api } from './api/gas';
import styles from './App.module.css';
import {
  sampleMealPlans,
  samplePreservationMethods,
  sampleShoppingItems,
  sampleStockItems,
} from './constants/sampleData';
import { storageKeys } from './constants/storageKeys';
import { usePersistentState } from './hooks/usePersistentState';
import MealPlanPage from './pages/MealPlan';
import PreservationPage from './pages/Preservation';
import RecipesPage from './pages/Recipes';
import ShoppingPage from './pages/Shopping';
import TodayMealPage from './pages/TodayMeal';
import type { GasRecipesResponse } from './api/gas';
import type { Recipe, StockItem } from './types/domain';
import type { RecipeSheetRow } from './types/spreadsheet';
import { recipeSheetRowsToRecipes } from './utils/recipeSheetUtils';

const navItems = [
  { path: '/', icon: '✦', label: '今日' },
  { path: '/plan', icon: '◇', label: '献立' },
  { path: '/stock', icon: '◌', label: 'ストック' },
  { path: '/recipes', icon: '◎', label: 'レシピ' },
  { path: '/shopping', icon: '□', label: '買い出し' },
];

const legacyFridgeStorageKey = 'my-cooking:fridge-items';
const legacyFridgeMigrationKey = 'my-cooking:fridge-items-migrated-to-stock';

type LegacyFridgeItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  expiresAt?: string;
};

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

// 旧冷蔵庫データをlocalStorageから読む。壊れたデータなら移行しない。
function readLegacyFridgeItems() {
  if (typeof window === 'undefined') return [];

  try {
    const rawValue = window.localStorage.getItem(legacyFridgeStorageKey);
    if (!rawValue) return [];
    const parsedValue = JSON.parse(rawValue) as unknown;
    if (!Array.isArray(parsedValue)) return [];

    return parsedValue.filter((item): item is LegacyFridgeItem => {
      if (typeof item !== 'object' || item === null) return false;
      const candidate = item as Record<string, unknown>;
      return (
        typeof candidate.id === 'string' &&
        typeof candidate.name === 'string' &&
        typeof candidate.quantity === 'number' &&
        typeof candidate.unit === 'string' &&
        typeof candidate.category === 'string'
      );
    });
  } catch {
    return [];
  }
}

// 冷蔵庫データを冷蔵ストックへ変換する。保存日は不明なので空にして期限だけ引き継ぐ。
function legacyFridgeItemToStockItem(item: LegacyFridgeItem): StockItem {
  return {
    id: `legacy-fridge-${item.id}`,
    ingredientName: item.name,
    label: '冷蔵ストック',
    location: '冷蔵',
    quantity: item.quantity,
    unit: item.unit,
    category: 'その他',
    storedAt: '',
    expiresAt: item.expiresAt,
    memo: item.category ? `旧冷蔵庫カテゴリ: ${item.category}` : '',
  };
}

// ============================================
// App: モバイルアプリ風レイアウトと画面遷移
//
// 処理の流れ:
//   1. レシピはGASから取得し、Spreadsheet行からRecipeへ変換する
//   2. ストック・献立・買い出しはlocalStorageから保存済みデータを復元する
//   3. BrowserRouterで各タブ相当のURLへ切り替える
//
// 注意:
// recipesはSpreadsheetを正にする。localStorageへ保存せず、GAS未設定時は空配列にする。
// ============================================
function App() {
  const [stockItems, setStockItems] = usePersistentState({
    fallbackValue: sampleStockItems,
    storageKey: storageKeys.stockItems,
  });
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoadingRecipes, setIsLoadingRecipes] = useState(true);
  const [shoppingItems, setShoppingItems] = usePersistentState({
    fallbackValue: sampleShoppingItems,
    storageKey: storageKeys.shoppingItems,
  });
  const [mealPlans, setMealPlans] = usePersistentState({
    fallbackValue: sampleMealPlans,
    storageKey: storageKeys.mealPlans,
  });
  const [preservationMethods, setPreservationMethods] = usePersistentState({
    fallbackValue: samplePreservationMethods,
    storageKey: storageKeys.preservationMethods,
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
      if (!canceled) setIsLoadingRecipes(false);
    }

    loadInitialRecipes();
    return () => {
      canceled = true;
    };
  }, [loadRecipes]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.localStorage.getItem(legacyFridgeMigrationKey)) return;

    const legacyItems = readLegacyFridgeItems();
    if (legacyItems.length > 0) {
      setStockItems((current) => {
        const currentIds = new Set(current.map((item) => item.id));
        const migratedItems = legacyItems
          .map(legacyFridgeItemToStockItem)
          .filter((item) => !currentIds.has(item.id));

        return [...current, ...migratedItems];
      });
    }

    window.localStorage.setItem(legacyFridgeMigrationKey, '1');
  }, [setStockItems]);

  return (
    <BrowserRouter>
      <div className={styles.appFrame}>
        <div className={styles.appContent}>
          <Routes>
            <Route
              path="/"
              element={
                <TodayMealPage
                  stockItems={stockItems}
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
                  stockItems={stockItems}
                  mealPlans={mealPlans}
                  recipes={recipes}
                  setMealPlans={setMealPlans}
                  setShoppingItems={setShoppingItems}
                  shoppingItems={shoppingItems}
                />
              }
            />
            <Route
              path="/stock"
              element={
                <PreservationPage
                  preservationMethods={preservationMethods}
                  setPreservationMethods={setPreservationMethods}
                  setStockItems={setStockItems}
                  stockItems={stockItems}
                />
              }
            />
            <Route path="/fridge" element={<Navigate replace to="/stock" />} />
            <Route path="/preservation" element={<Navigate replace to="/stock" />} />
            <Route
              path="/recipes"
              element={
                <RecipesPage
                  stockItems={stockItems}
                  recipes={recipes}
                  isLoadingRecipes={isLoadingRecipes}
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
