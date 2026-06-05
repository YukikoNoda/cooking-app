import { IconChevronDown } from '@tabler/icons-react';
import styles from '../../../App.module.css';
import {
  BURDEN_TAG_OPTIONS,
  RECIPE_TAG_GROUPS,
  TOOL_OPTIONS,
} from '../../../constants/recipeOptions';
import type { RecipeFilterController } from '../hooks/useRecipeFilter';
import recipeStyles from '../Recipes.module.css';

type Props = {
  controller: RecipeFilterController;
};

// レシピ一覧のフィルターアコーディオン。タグ・時間・材料・道具の4条件を切り替える。
export default function RecipeFilterSection({ controller }: Props) {
  const {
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
  } = controller;

  return (
    <div className={recipeStyles.filterAccordion}>
      {/* タグ */}
      <div className={recipeStyles.filterGroup}>
        <button
          className={recipeStyles.filterGroupToggle}
          type="button"
          onClick={() => toggleFilterSection('tags')}
        >
          <span>タグ</span>
          <IconChevronDown
            size={16}
            className={`${recipeStyles.filterChevron} ${filterSectionOpen.tags ? recipeStyles.filterChevronOpen : ''}`}
          />
        </button>
        {filterSectionOpen.tags && (
          <div className={recipeStyles.filterGroupBody}>
            <div className={recipeStyles.tagGroupList}>
              {RECIPE_TAG_GROUPS.map((group) => (
                <div className={recipeStyles.tagGroup} key={group.label}>
                  <span className={recipeStyles.tagGroupLabel}>{group.label}</span>
                  <div className={styles.pillSelect}>
                    {group.options.map((tag) => (
                      <button
                        key={tag}
                        className={`${styles.pill} ${selectedFilterTags.includes(tag) ? styles.selected : ''}`}
                        type="button"
                        aria-pressed={selectedFilterTags.includes(tag)}
                        onClick={() => toggleFilterTag(tag)}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className={recipeStyles.tagGroup}>
                <span className={recipeStyles.tagGroupLabel}>負担タグ</span>
                <div className={styles.pillSelect}>
                  {BURDEN_TAG_OPTIONS.map((tag) => (
                    <button
                      key={tag}
                      className={`${styles.pill} ${selectedFilterTags.includes(tag) ? styles.selected : ''}`}
                      type="button"
                      aria-pressed={selectedFilterTags.includes(tag)}
                      onClick={() => toggleFilterTag(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 調理時間 */}
      <div className={recipeStyles.filterGroup}>
        <button
          className={recipeStyles.filterGroupToggle}
          type="button"
          onClick={() => toggleFilterSection('time')}
        >
          <span>調理時間</span>
          <IconChevronDown
            size={16}
            className={`${recipeStyles.filterChevron} ${filterSectionOpen.time ? recipeStyles.filterChevronOpen : ''}`}
          />
        </button>
        {filterSectionOpen.time && (
          <div className={recipeStyles.filterGroupBody}>
            <div className={styles.pillSelect}>
              {[15, 30, 45, 60].map((time) => (
                <button
                  key={time}
                  className={`${styles.pill} ${filterMaxTime === time ? styles.selected : ''}`}
                  type="button"
                  aria-pressed={filterMaxTime === time}
                  onClick={() => setFilterMaxTime(filterMaxTime === time ? null : time)}
                >
                  {time}分以内
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 材料 */}
      <div className={recipeStyles.filterGroup}>
        <button
          className={recipeStyles.filterGroupToggle}
          type="button"
          onClick={() => toggleFilterSection('ingredient')}
        >
          <span>材料</span>
          <IconChevronDown
            size={16}
            className={`${recipeStyles.filterChevron} ${filterSectionOpen.ingredient ? recipeStyles.filterChevronOpen : ''}`}
          />
        </button>
        {filterSectionOpen.ingredient && (
          <div className={recipeStyles.filterGroupBody}>
            <input
              className={styles.input}
              placeholder="食材名で絞り込む"
              value={filterIngredient}
              onChange={(event) => setFilterIngredient(event.target.value)}
            />
          </div>
        )}
      </div>

      {/* 道具 */}
      <div className={recipeStyles.filterGroup}>
        <button
          className={recipeStyles.filterGroupToggle}
          type="button"
          onClick={() => toggleFilterSection('tools')}
        >
          <span>道具</span>
          <IconChevronDown
            size={16}
            className={`${recipeStyles.filterChevron} ${filterSectionOpen.tools ? recipeStyles.filterChevronOpen : ''}`}
          />
        </button>
        {filterSectionOpen.tools && (
          <div className={recipeStyles.filterGroupBody}>
            <div className={styles.pillSelect}>
              {TOOL_OPTIONS.map((tool) => (
                <button
                  key={tool}
                  className={`${styles.pill} ${selectedFilterTools.includes(tool) ? styles.selected : ''}`}
                  type="button"
                  aria-pressed={selectedFilterTools.includes(tool)}
                  onClick={() => toggleFilterTool(tool)}
                >
                  {tool}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
