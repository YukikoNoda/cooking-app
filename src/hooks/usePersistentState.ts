import { useEffect, useState } from 'react';

type UsePersistentStateOptions<T> = {
  fallbackValue: T;
  storageKey: string;
};

// 保存済みデータをJSONとして読み込む。壊れている場合は初期値へ戻す。
function readStoredValue<T>(storageKey: string, fallbackValue: T) {
  if (typeof window === 'undefined') return fallbackValue;

  try {
    const rawValue = window.localStorage.getItem(storageKey);
    if (rawValue === null) return fallbackValue;
    return JSON.parse(rawValue) as T;
  } catch {
    return fallbackValue;
  }
}

// ============================================
// usePersistentState: localStorageへ状態を保存する
//
// 処理の流れ:
//   1. 初期表示時にlocalStorageから保存済みデータを読む
//   2. 保存済みデータがなければサンプルデータを初期値にする
//   3. 状態が変わるたびにJSONとしてlocalStorageへ保存する
//
// 注意:
// GASへ移行する前のローカル保存用。保存データが壊れても画面が落ちないよう初期値へ戻す。
// ============================================
export function usePersistentState<T>({ fallbackValue, storageKey }: UsePersistentStateOptions<T>) {
  const [value, setValue] = useState<T>(() => readStoredValue(storageKey, fallbackValue));

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value));
    } catch {
      // 保存容量不足やprivate modeでも、画面操作自体は続けられるようにする。
    }
  }, [storageKey, value]);

  return [value, setValue] as const;
}
