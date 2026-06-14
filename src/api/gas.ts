import type { RecipeSheetRow } from '../types/spreadsheet';

const GAS_URL = import.meta.env.VITE_GAS_URL;
const TOKEN = import.meta.env.VITE_GAS_TOKEN;
const CACHE_TTL_MS = 1000 * 60 * 30;
const CACHE_PREFIX = 'cache_';
const GAS_CONFIG_ERROR = 'GAS_URLまたはGAS_TOKENが設定されていません';
const WRITE_TIMEOUT_MS = 15000;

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

export type ApiWriteResult = {
  success?: boolean;
  error?: string;
  [key: string]: unknown;
};

type WriteBody = Record<string, unknown>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toApiWriteResult(value: unknown): ApiWriteResult {
  if (!isRecord(value)) return { success: false, error: String(value) };

  return {
    ...value,
    success: typeof value.success === 'boolean' ? value.success : undefined,
    error: typeof value.error === 'string' ? value.error : undefined,
  };
}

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

// GASがエラーページなどJSON以外を返した場合も、呼び出し側で扱える形に寄せる。
function parseJsonText(text: string): ApiWriteResult {
  try {
    return toApiWriteResult(JSON.parse(text));
  } catch {
    return { success: false, error: text };
  }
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
// 読み取りはGETで扱う。長文レシピの書き込みはURL長を避けるためPOSTに分ける。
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
// invalidateCache: 書き込み後にキャッシュを無効化する
//
// キャッシュを全削除する
// 書き込み操作（追加・削除・編集）後に呼び出す
// 古いキャッシュが表示されないようにするため
// ============================================
function invalidateCache() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(CACHE_PREFIX))
    .forEach((k) => localStorage.removeItem(k));
}

// ============================================
// gasWrite: 書き込み系のPOSTリクエスト
//
// addRecipe・updateRecipe・deleteRecipe などの書き込み操作に使用する。
//
// 注意:
// レシピの手順・参考元が長くなってもURL長制限に当たらないよう、bodyへJSONとして送る。
// GAS側では doPost(e) で e.postData.contents をJSON.parseする前提。
// ============================================
async function gasWrite(action: string, data: WriteBody = {}): Promise<ApiWriteResult> {
  if (!GAS_URL || !TOKEN) return { success: false, error: GAS_CONFIG_ERROR };

  const abortController = new AbortController();
  const timeoutId = window.setTimeout(() => abortController.abort(), WRITE_TIMEOUT_MS);

  try {
    const res = await fetch(GAS_URL, {
      method: 'POST',
      redirect: 'follow',
      signal: abortController.signal,
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        token: TOKEN,
        data,
      }),
    });
    const text = await res.text();
    return parseJsonText(text);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return {
        success: false,
        error:
          'GASの応答が遅いため保存待ちを中止しました。Spreadsheetに反映済みなら再読み込みしてください。',
      };
    }

    return {
      success: false,
      error:
        'GASへの保存リクエストに失敗しました。doPostのデプロイ状態やアクセス権を確認してください。',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

// ============================================
// gasWriteDirect: GASへ直接書き込む。
//
// 書き込み後は、関連する月と年間集計のキャッシュを削除する。
// GAS側は書き込み後にmonthly_summaryを更新するため、古いcacheを残すと画面がずれる。
// ============================================
async function gasWriteDirect(action: string, body: WriteBody = {}) {
  const result = await gasWrite(action, body);
  invalidateCache();
  return result;
}

// ============================================
// api: 外部から使うAPIのインターフェース
//
// 各コンポーネントはこのapiオブジェクトを通じてGASと通信する。
// 直接gasGetを呼ばずにapiを使うことで、通信方法が変わっても呼び出し側を変えなくて済む。
// ============================================
export const api = {
  getRecipes: () => gasGetCached<GasRecipesResponse>('getRecipes', {}, 'recipes'),

  addRecipe: (data: RecipeSheetRow) => gasWriteDirect('addRecipe', data),

  // id はGAS側で行を特定するために使う。新規追加と違い、フロントから送る必要がある。
  updateRecipe: (id: string, data: RecipeSheetRow) =>
    gasWriteDirect('updateRecipe', { id, ...data }),

  // idを指定してレシピを削除する
  deleteRecipe: (id: string) => gasWriteDirect('deleteRecipe', { id }),

  // 作った日としてlast_cooked_atだけをGAS側で更新する。
  cookRecipe: (id: string, cookedAt: string) => gasWriteDirect('cookRecipe', { cookedAt, id }),
};
