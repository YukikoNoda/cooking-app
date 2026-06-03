import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import FridgePage from './pages/Fridge'
import RecipesPage from './pages/Recipes'
import ShoppingPage from './pages/Shopping'
import TodayMealPage from './pages/TodayMeal'

const navItems = [
  { path: '/', label: '今日の料理' },
  { path: '/fridge', label: '冷蔵庫' },
  { path: '/recipes', label: 'マイレシピ' },
  { path: '/shopping', label: '買い出し' },
]

// ============================================
// App: 画面遷移と共通レイアウト
//
// 処理の流れ:
//   1. BrowserRouterでアプリ全体のルーティングを有効にする
//   2. 共通ナビゲーションを表示する
//   3. URLに応じて各ページを切り替える
//
// 注意:
// まずはローカルで動く画面構成を優先し、データ保存や外部APIは後続の段階で追加する。
// ============================================
function App() {
  return (
    <BrowserRouter>
      <div className="appShell">
        <header className="appHeader">
          <div className="brandBlock">
            <p className="brandLabel">Cooking App</p>
            <h1 className="brandTitle">今日のごはんを、迷わず決める。</h1>
          </div>
          <nav className="globalNav" aria-label="主要ナビゲーション">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                className={({ isActive }) =>
                  isActive ? 'globalNavLink active' : 'globalNavLink'
                }
                to={item.path}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="appMain">
          <Routes>
            <Route path="/" element={<TodayMealPage />} />
            <Route path="/fridge" element={<FridgePage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/shopping" element={<ShoppingPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
