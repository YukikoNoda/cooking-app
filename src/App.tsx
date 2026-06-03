import { useState } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import {
  sampleFridgeItems,
  sampleMealPlans,
  sampleRecipes,
  sampleShoppingItems,
} from './constants/sampleData';
import FridgePage from './pages/Fridge';
import MealPlanPage from './pages/MealPlan';
import RecipesPage from './pages/Recipes';
import ShoppingPage from './pages/Shopping';
import TodayMealPage from './pages/TodayMeal';

const navItems = [
  { path: '/', icon: '✦', label: '今日' },
  { path: '/plan', icon: '◇', label: '献立' },
  { path: '/fridge', icon: '❄', label: '冷蔵庫' },
  { path: '/recipes', icon: '◎', label: 'レシピ' },
  { path: '/shopping', icon: '□', label: '買い出し' },
];

// ============================================
// App: モバイルアプリ風レイアウトと画面遷移
//
// 処理の流れ:
//   1. 初期サンプルデータをアプリ状態として持つ
//   2. BrowserRouterで各タブ相当のURLへ切り替える
//   3. 下部ナビゲーションで主要画面へ移動する
//
// 注意:
// 参考UIに合わせて、まずは1画面完結のローカル状態で操作感を作る。
// 保存先の永続化は localStorage / GAS などを導入する段階でAPI層へ逃がす。
// ============================================
function App() {
  const [fridgeItems, setFridgeItems] = useState(sampleFridgeItems);
  const [recipes, setRecipes] = useState(sampleRecipes);
  const [shoppingItems, setShoppingItems] = useState(sampleShoppingItems);
  const [mealPlans, setMealPlans] = useState(sampleMealPlans);

  return (
    <BrowserRouter>
      <div className="appFrame">
        <div className="appContent">
          <Routes>
            <Route
              path="/"
              element={<TodayMealPage fridgeItems={fridgeItems} recipes={recipes} />}
            />
            <Route
              path="/plan"
              element={
                <MealPlanPage mealPlans={mealPlans} recipes={recipes} setMealPlans={setMealPlans} />
              }
            />
            <Route
              path="/fridge"
              element={<FridgePage fridgeItems={fridgeItems} setFridgeItems={setFridgeItems} />}
            />
            <Route
              path="/recipes"
              element={<RecipesPage recipes={recipes} setRecipes={setRecipes} />}
            />
            <Route
              path="/shopping"
              element={
                <ShoppingPage shoppingItems={shoppingItems} setShoppingItems={setShoppingItems} />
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
