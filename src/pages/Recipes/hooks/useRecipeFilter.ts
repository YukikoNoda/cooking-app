import { useMemo, useState } from 'react';
import type { Recipe } from '../../../types/domain';

type FilterSectionKey = 'ingredient' | 'tags' | 'time' | 'tools';

// ============================================
// useRecipeFilter: レシピ一覧のフィルター状態と絞り込み結果を管理するフック
//
// 処理の流れ:
//   1. タグ・時間・材料・道具の各フィルター条件を state で保持する
//   2. filteredRecipes は4条件をANDで適用して算出する
//
// 注意:
// タグ・道具はOR条件（どれかに一致）、時間・材料はAND条件（全て満たす）。
// ============================================
export function useRecipeFilter(recipes: Recipe[]) {
  const [selectedFilterTags, setSelectedFilterTags] = useState<string[]>([]);
  const [filterSectionOpen, setFilterSectionOpen] = useState({
    ingredient: false,
    tags: false,
    time: false,
    tools: false,
  });
  const [filterMaxTime, setFilterMaxTime] = useState<number | null>(null);
  const [filterIngredient, setFilterIngredient] = useState('');
  const [selectedFilterTools, setSelectedFilterTools] = useState<string[]>([]);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      if (
        selectedFilterTags.length > 0 &&
        !selectedFilterTags.some((tag) => [...recipe.tags, ...recipe.burdenTags].includes(tag))
      ) {
        return false;
      }
      if (filterMaxTime !== null && recipe.cookingTimeMinutes > filterMaxTime) {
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
  }, [recipes, selectedFilterTags, filterMaxTime, filterIngredient, selectedFilterTools]);

  // フィルタータグの選択・解除を切り替える。
  function toggleFilterTag(tag: string) {
    setSelectedFilterTags((current) =>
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

  return {
    filteredRecipes,
    filterIngredient,
    filterMaxTime,
    filterSectionOpen,
    selectedFilterTags,
    selectedFilterTools,
    setFilterIngredient,
    setFilterMaxTime,
    toggleFilterSection,
    toggleFilterTag,
    toggleFilterTool,
  };
}

export type RecipeFilterController = ReturnType<typeof useRecipeFilter>;
