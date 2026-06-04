import type { RecipeSheetRow } from '../types/spreadsheet';

const GAS_URL = import.meta.env.VITE_GAS_URL;
const TOKEN = import.meta.env.VITE_GAS_TOKEN;
const CACHE_TTL_MS = 1000 * 60 * 30;
const CACHE_PREFIX = 'cache_';

type GasParams = Record<string, string | number | boolean | null | undefined>;

type CachedResult<T> = {
  cached: T | null;
  fresh: Promise<T | null>;
};

export type GasRecipesResponse =
  | RecipeSheetRow[]
  | {
      data?: RecipeSheetRow[];
      recipes?: RecipeSheetRow[];
      success?: boolean;
    };

// URLSearchParamsに渡す前に、null/undefinedだけ取り除く。
function toQueryParams(params: GasParams = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== null && value !== undefined)
  ) as Record<string, string | number | boolean>;
}

// GASのWebアプリURLを組み立てる。全APIでtokenを必ず付与する。
function buildGasUrl(action: string, params: GasParams = {}) {
  const query = new URLSearchParams({
    action,
    token: TOKEN ?? '',
    ...Object.fromEntries(
      Object.entries(toQueryParams(params)).map(([key, value]) => [key, String(value)])
    ),
  });

  return `${GAS_URL}?${query}`;
}

// localStorage上のキャッシュキーはprefixを付け、通常の保存値と区別する。
function getCacheStorageKey(key: string) {
  return `${CACHE_PREFIX}${key}`;
}

// ============================================
// gasGet: GASへのGETリクエスト
//
// 処理の流れ:
//   1. action/token/paramsからGAS WebアプリのURLを作る
//   2. GETで取得し、JSONとして返す
//   3. 通信失敗時はnullにして画面側でフォールバックできるようにする
//
// 注意:
// GAS Webアプリの都合に合わせ、読み取り・書き込みともGETで扱う方針。
// ============================================
async function gasGet<T>(action: string, params: GasParams = {}) {
  if (!GAS_URL || !TOKEN) return null;

  try {
    const res = await fetch(buildGasUrl(action, params));
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function readCache<T>(key: string) {
  try {
    const raw = localStorage.getItem(getCacheStorageKey(key));
    if (!raw) return null;

    const { data, savedAt } = JSON.parse(raw) as { data: T; savedAt: number };
    if (Date.now() - savedAt > CACHE_TTL_MS) return null;

    return data;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T) {
  try {
    localStorage.setItem(getCacheStorageKey(key), JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // localStorageが使えない/満杯の場合も、通信結果の表示は続ける。
  }
}

// キャッシュ付き読み取りは、呼び出し側がcachedを即表示し、freshの完了後に差し替える前提で返す。
function gasGetCached<T>(action: string, params: GasParams, cacheKey: string): CachedResult<T> {
  const cached = readCache<T>(cacheKey);
  const fresh = gasGet<T>(action, params).then((data) => {
    if (data) writeCache(cacheKey, data);
    return data;
  });

  return { cached, fresh };
}

// ============================================
// api: 外部から使うAPIのインターフェース
//
// 各コンポーネントはこのapiオブジェクトを通じてGASと通信する。
// 直接gasGetを呼ばずにapiを使うことで、通信方法が変わっても呼び出し側を変えなくて済む。
// ============================================
export const api = {
  getRecipes: () => gasGetCached<GasRecipesResponse>('getRecipes', {}, 'recipes'),
};
