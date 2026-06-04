const DEFAULT_SUGGESTION_LIMIT = 5;

export type PrefixSuggestion = {
  name: string;
  kana: string;
};

// 候補検索用に表記ゆれを減らす。全角/半角や空白差で候補が漏れるのを防ぐ。
export function normalizeSuggestionText(value: string) {
  return value.normalize('NFKC').replace(/\s/g, '').trim();
}

// 候補名の重複をなくし、同じ食材が複数ソースにあっても1件だけ出す。
export function uniqueSuggestionsByName<T extends PrefixSuggestion>(suggestions: T[]) {
  const seenNames = new Set<string>();

  return suggestions.filter((suggestion) => {
    const normalizedName = normalizeSuggestionText(suggestion.name);
    if (!normalizedName || seenNames.has(normalizedName)) return false;

    seenNames.add(normalizedName);
    return true;
  });
}

// ============================================
// filterPrefixSuggestions: 前方一致の候補絞り込み
//
// 処理の流れ:
//   1. 入力値と候補の表記ゆれを正規化する
//   2. name/kanaの前方一致で候補を絞る
//   3. 入力中に邪魔にならない件数へ制限する
//
// 注意:
// kanaが未設定の候補は空文字で持たせ、食材名だけの候補も同じ型で扱えるようにする。
// ============================================
export function filterPrefixSuggestions<T extends PrefixSuggestion>(
  value: string,
  suggestions: T[],
  limit = DEFAULT_SUGGESTION_LIMIT
) {
  const query = normalizeSuggestionText(value);
  if (query.length < 1) return [];

  return suggestions
    .filter((suggestion) => {
      return (
        normalizeSuggestionText(suggestion.name).startsWith(query) ||
        normalizeSuggestionText(suggestion.kana).startsWith(query)
      );
    })
    .slice(0, limit);
}
