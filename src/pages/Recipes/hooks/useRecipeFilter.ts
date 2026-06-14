import { useMemo, useState } from 'react';
import { RECIPE_TAG_GROUPS, TOOL_OPTIONS } from '../../../constants/recipeOptions';
import type { Recipe } from '../../../types/domain';

type FilterSectionKey = 'burden' | 'ingredient' | 'tags' | 'time' | 'tools';

const knownRecipeTags = new Set<string>(RECIPE_TAG_GROUPS.flatMap((group) => group.options));

// ============================================
// useRecipeFilter: レシピ一覧のフィルター状態と絞り込み結果を管理するフック
//
// 処理の流れ:
//   1. タグ・時間・材料・道具の各フィルター条件を state で保持する
//   2. filteredRecipes は4条件をANDで適用して算出する
//
// 注意:
// タグ・作りやすさ・道具は各カテゴリ内ではOR条件、カテゴリ同士はAND条件で絞り込む。
// ============================================
export function useRecipeFilter(recipes: Recipe[]) {
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);
  const [selectedFilterBurdenTags, setSelectedFilterBurdenTags] = useState<string[]>([]);
  const [filterSectionOpen, setFilterSectionOpen] = useState({
    burden: false,
    ingredient: false,
    tags: false,
    time: false,
    tools: false,
  });
  const [filterMaxTime, setFilterMaxTime] = useState<number | null>(null);
  const [filterIngredient, setFilterIngredient] = useState('');
  const [selectedFilterTools, setSelectedFilterTools] = useState<string[]>([]);

  const extraFilterTags = useMemo(() => {
    const tags = recipes
      .flatMap((recipe) => recipe.tags)
      .filter((tag) => !knownRecipeTags.has(tag));

    return [...new Set(tags)].sort((a, b) => a.localeCompare(b, 'ja'));
  }, [recipes]);

  const filterToolOptions = useMemo(() => {
    const tools = [...TOOL_OPTIONS, ...recipes.flatMap((recipe) => recipe.tools)];

    return [...new Set(tools)].sort((a, b) => a.localeCompare(b, 'ja'));
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      if (
        selectedFilterTags.length > 0 &&
        !selectedFilterTags.some((tag) => recipe.tags.includes(tag))
      ) {
        return false;
      }
      if (
        selectedFilterBurdenTags.length > 0 &&
        !selectedFilterBurdenTags.some((tag) =>
          recipe.burdenTags.some((burdenTag) => burdenTag === tag)
        )
      ) {
        return false;
      }
      if (
        filterMaxTime !== null &&
        (recipe.cookingTimeMinutes === undefined || recipe.cookingTimeMinutes > filterMaxTime)
      ) {
        return false;
      }
      if (
        filterIngredient.trim() &&
        !recipe.ingredients.some((i) => i.name.includes(filterIngredient.trim()))
      ) {
        return false;
      }
      if (
        selectedFilterTools.length > 0 &&
        !selectedFilterTools.some((tool) => recipe.tools.includes(tool))
      ) {
        return false;
      }
      return true;
    });
  }, [
    recipes,
    selectedFilterTags,
    selectedFilterBurdenTags,
    filterMaxTime,
    filterIngredient,
    selectedFilterTools,
  ]);

  const activeFilterCount =
    selectedFilterTags.length +
    selectedFilterBurdenTags.length +
    selectedFilterTools.length +
    (filterMaxTime === null ? 0 : 1) +
    (filterIngredient.trim() ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  // フィルタータグの選択・解除を切り替える。
  function toggleFilterTag(tag: string) {
    setSelectedFilterTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]
    );
  }

  // 作りやすさタグの選択・解除を切り替える。
  function toggleFilterBurdenTag(tag: string) {
    setSelectedFilterBurdenTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]
    );
  }

  // フィルター道具の選択・解除を切り替える。
  function toggleFilterTool(tool: string) {
    setSelectedFilterTools((current) =>
      current.includes(tool) ? current.filter((t) => t !== tool) : [...current, tool]
    );
  }

  // フィルターセクションの開閉を切り替える。
  function toggleFilterSection(section: FilterSectionKey) {
    setFilterSectionOpen((current) => ({ ...current, [section]: !current[section] }));
  }

  // すべての絞り込み条件を初期状態に戻す。
  function clearFilters() {
    setSelectedFilterTags([]);
    setSelectedFilterBurdenTags([]);
    setSelectedFilterTools([]);
    setFilterMaxTime(null);
    setFilterIngredient('');
  }

  return {
    activeFilterCount,
    clearFilters,
    extraFilterTags,
    filteredRecipes,
    filterIngredient,
    filterMaxTime,
    filterSectionOpen,
    filterToolOptions,
    hasActiveFilters,
    selectedFilterBurdenTags,
    selectedFilterTags,
    selectedFilterTools,
    setFilterIngredient,
    setFilterMaxTime,
    toggleFilterBurdenTag,
    toggleFilterSection,
    toggleFilterTag,
    toggleFilterTool,
  };
}

export type RecipeFilterController = ReturnType<typeof useRecipeFilter>;
