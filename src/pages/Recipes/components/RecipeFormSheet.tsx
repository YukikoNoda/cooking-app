import { IconGripVertical } from '@tabler/icons-react';
import styles from '../../../App.module.css';
import BottomSheet from '../../../components/BottomSheet';
import { INGREDIENT_UNIT_SUGGESTIONS } from '../../../constants/ingredientOptions';
import {
  BURDEN_TAG_OPTIONS,
  RECIPE_TAG_GROUPS,
  TOOL_OPTIONS,
} from '../../../constants/recipeOptions';
import { filterPrefixSuggestions, type PrefixSuggestion } from '../../../utils/suggestionUtils';
import type { RecipeFormController } from '../hooks/useRecipeForm';
import recipeStyles from '../Recipes.module.css';
import { splitBurdenTags, splitCommaText } from '../recipesUtils';

type Props = {
  controller: RecipeFormController;
  ingredientSuggestions: PrefixSuggestion[];
  onClose: () => boolean | void;
};

const qualitativeQuantities = new Set(['適量', '適宜', '少々']);

// 「適量」など単位を伴わない量かどうかを判定する。
function isQualitativeQuantity(quantity: string) {
  return qualitativeQuantities.has(quantity.trim());
}

// レシピ登録・編集のボトムシート。材料ドラッグ並び替えとタグ選択を含む。
export default function RecipeFormSheet({ controller, ingredientSuggestions, onClose }: Props) {
  const {
    activeIngredientSuggestion,
    deleteRecipe,
    dragOverIngredientId,
    draggingIngredientId,
    editingRecipe,
    form,
    hasFormChanges,
    isDeletingRecipe,
    isSavingRecipe,
    recipeFormStatus,
    addIngredient,
    handleIngredientPointerDown,
    handleIngredientPointerEnd,
    handleIngredientPointerMove,
    hideIngredientSuggestions,
    removeIngredient,
    saveRecipe,
    setActiveIngredientSuggestion,
    toggleBurdenTag,
    toggleRecipeTag,
    toggleTool,
    updateForm,
    updateIngredient,
  } = controller;

  // 入力途中のフォームを誤操作で閉じないよう、閉じる前に確認する。
  function handleClose() {
    if (isSavingRecipe || isDeletingRecipe) return false;
    if (hasFormChanges && !window.confirm('入力中の内容を破棄して閉じますか？')) {
      return false;
    }

    onClose();
    return true;
  }

  return (
    <BottomSheet
      ariaLabel={editingRecipe ? 'レシピを編集' : 'レシピを登録'}
      title={editingRecipe ? 'レシピを編集' : 'レシピを登録'}
      onClose={handleClose}
    >
      <div className={styles.formStack}>
        <input
          className={styles.input}
          placeholder="料理名"
          value={form.title}
          onChange={(event) => updateForm({ title: event.target.value })}
        />
        <input
          className={styles.input}
          placeholder="一言メモ（例：シンプルで満足感のある定番）"
          value={form.description}
          onChange={(event) => updateForm({ description: event.target.value })}
        />
        <div className={styles.formRow}>
          <label className={styles.fieldStack}>
            <span className={styles.inputLabel}>調理時間（分）</span>
            <input
              className={styles.input}
              type="number"
              value={form.cookingTimeMinutes}
              onChange={(event) => updateForm({ cookingTimeMinutes: event.target.value })}
            />
          </label>
          <label className={styles.fieldStack}>
            <span className={styles.inputLabel}>何人分</span>
            <input
              className={styles.input}
              type="number"
              value={form.servings}
              onChange={(event) => updateForm({ servings: event.target.value })}
            />
          </label>
        </div>
        <div className={styles.fieldStack}>
          <span className={styles.inputLabel}>タグ</span>
          <div className={recipeStyles.tagGroupList}>
            {RECIPE_TAG_GROUPS.map((group) => (
              <div className={recipeStyles.tagGroup} key={group.label}>
                <span className={recipeStyles.tagGroupLabel}>{group.label}</span>
                <div className={styles.pillSelect}>
                  {group.options.map((tag) => {
                    const selected = splitCommaText(form.tags).includes(tag);

                    return (
                      <button
                        className={`${styles.pill} ${selected ? styles.selected : ''}`}
                        type="button"
                        key={tag}
                        aria-pressed={selected}
                        onClick={() => toggleRecipeTag(tag)}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.fieldStack}>
          <span className={styles.inputLabel}>負担タグ</span>
          <div className={styles.pillSelect}>
            {BURDEN_TAG_OPTIONS.map((tag) => {
              const selected = splitBurdenTags(form.burdenTags).includes(tag);

              return (
                <button
                  className={`${styles.pill} ${selected ? styles.selected : ''}`}
                  type="button"
                  key={tag}
                  aria-pressed={selected}
                  onClick={() => toggleBurdenTag(tag)}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
        <div className={styles.fieldStack}>
          <span className={styles.inputLabel}>材料</span>
          <div className={recipeStyles.ingredientFormList}>
            {form.ingredients.map((ingredient, index) => {
              const nameSuggestions = filterPrefixSuggestions(
                ingredient.name,
                ingredientSuggestions
              );
              const unitSuggestions = filterPrefixSuggestions(
                ingredient.unit,
                INGREDIENT_UNIT_SUGGESTIONS
              );
              const showNameSuggestions =
                activeIngredientSuggestion?.index === index &&
                activeIngredientSuggestion.field === 'name' &&
                nameSuggestions.length > 0;
              const showUnitSuggestions =
                activeIngredientSuggestion?.index === index &&
                activeIngredientSuggestion.field === 'unit' &&
                unitSuggestions.length > 0;

              return (
                <div
                  className={[
                    recipeStyles.ingredientFormRow,
                    draggingIngredientId === ingredient.formId ? recipeStyles.dragging : '',
                    dragOverIngredientId === ingredient.formId ? recipeStyles.dragOver : '',
                  ].join(' ')}
                  data-ingredient-id={ingredient.formId}
                  key={ingredient.formId}
                >
                  <button
                    className={recipeStyles.ingredientDragHandle}
                    type="button"
                    aria-label={`${ingredient.name || '材料'}を並び替え`}
                    disabled={form.ingredients.length <= 1}
                    onPointerDown={(event) => handleIngredientPointerDown(event, ingredient.formId)}
                    onPointerMove={handleIngredientPointerMove}
                    onPointerUp={handleIngredientPointerEnd}
                    onPointerCancel={handleIngredientPointerEnd}
                  >
                    <IconGripVertical size={18} aria-hidden="true" />
                  </button>
                  <div className={`${recipeStyles.inputWrap} ${recipeStyles.ingredientNameWrap}`}>
                    <input
                      className={`${styles.input} ${recipeStyles.ingredientNameInput}`}
                      placeholder="食材名"
                      value={ingredient.name}
                      onChange={(event) => {
                        updateIngredient(index, { name: event.target.value });
                        setActiveIngredientSuggestion({ field: 'name', index });
                      }}
                      onFocus={() => setActiveIngredientSuggestion({ field: 'name', index })}
                      onBlur={hideIngredientSuggestions}
                    />
                    {showNameSuggestions && (
                      <div className={recipeStyles.suggestions}>
                        {nameSuggestions.map((suggestion) => (
                          <button
                            className={recipeStyles.suggestion}
                            key={suggestion.name}
                            type="button"
                            onMouseDown={(event) => {
                              event.preventDefault();
                              updateIngredient(index, { name: suggestion.name });
                              setActiveIngredientSuggestion(null);
                            }}
                          >
                            {suggestion.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className={recipeStyles.ingredientAmountRow}>
                    <label className={recipeStyles.compactField}>
                      <span className={recipeStyles.compactLabel}>量</span>
                      <input
                        className={`${styles.input} ${recipeStyles.ingredientQuantityInput}`}
                        inputMode="text"
                        placeholder="1/2、適量"
                        value={ingredient.quantity}
                        onChange={(event) => {
                          const quantity = event.target.value;
                          updateIngredient(
                            index,
                            isQualitativeQuantity(quantity) ? { quantity, unit: '' } : { quantity }
                          );
                        }}
                      />
                    </label>
                    <label className={recipeStyles.compactField}>
                      <span className={recipeStyles.compactLabel}>単位</span>
                      <div className={recipeStyles.inputWrap}>
                        <input
                          className={`${styles.input} ${recipeStyles.ingredientUnitInput}`}
                          placeholder="個（適量なら空）"
                          value={ingredient.unit}
                          onChange={(event) => {
                            updateIngredient(index, { unit: event.target.value });
                            setActiveIngredientSuggestion({ field: 'unit', index });
                          }}
                          onFocus={() => setActiveIngredientSuggestion({ field: 'unit', index })}
                          onBlur={hideIngredientSuggestions}
                        />
                        {showUnitSuggestions && (
                          <div className={recipeStyles.suggestions}>
                            {unitSuggestions.map((suggestion) => (
                              <button
                                className={recipeStyles.suggestion}
                                key={suggestion.name}
                                type="button"
                                onMouseDown={(event) => {
                                  event.preventDefault();
                                  updateIngredient(index, { unit: suggestion.name });
                                  setActiveIngredientSuggestion(null);
                                }}
                              >
                                {suggestion.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </label>
                  </div>
                  <input
                    className={`${styles.input} ${recipeStyles.ingredientMemoInput}`}
                    placeholder="メモ（例：小さめの一口大、脂肪を取る）"
                    value={ingredient.memo}
                    onChange={(event) => updateIngredient(index, { memo: event.target.value })}
                  />
                  <input
                    className={`${styles.input} ${recipeStyles.ingredientGroupInput}`}
                    placeholder="グループ（例：丼つゆ、A）"
                    value={ingredient.groupName}
                    onChange={(event) => updateIngredient(index, { groupName: event.target.value })}
                  />
                  <button
                    className={`${styles.iconButton} ${recipeStyles.ingredientRemoveButton}`}
                    type="button"
                    aria-label={`${ingredient.name || '材料'}を削除`}
                    onClick={() => removeIngredient(index)}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
          <button className={styles.btnGhost} type="button" onClick={addIngredient}>
            + 材料を追加
          </button>
        </div>
        <div className={styles.fieldStack}>
          <span className={styles.inputLabel}>道具</span>
          <div className={styles.pillSelect}>
            {TOOL_OPTIONS.map((tool) => {
              const selected = splitCommaText(form.tools).includes(tool);

              return (
                <button
                  className={`${styles.pill} ${selected ? styles.selected : ''}`}
                  type="button"
                  key={tool}
                  aria-pressed={selected}
                  onClick={() => toggleTool(tool)}
                >
                  {tool}
                </button>
              );
            })}
          </div>
        </div>
        <label className={styles.fieldStack}>
          <span className={styles.inputLabel}>下準備（任意）</span>
          <textarea
            className={`${styles.input} ${styles.textarea}`}
            placeholder={'玉ねぎはスライサーで薄切り\n鶏肉はキッチンバサミで切ってOK'}
            rows={3}
            value={form.prepNotes}
            onChange={(event) => updateForm({ prepNotes: event.target.value })}
          />
        </label>
        <label className={styles.fieldStack}>
          <span className={styles.inputLabel}>手順</span>
          <textarea
            className={`${styles.input} ${styles.textarea}`}
            placeholder={
              '2人分の具をつゆで煮る\n直径約20cmのフライパンに材料を入れて混ぜ、中火にかける。\n煮立ったら玉ねぎ、鶏肉を加える。'
            }
            rows={5}
            value={form.steps}
            onChange={(event) => updateForm({ steps: event.target.value })}
          />
        </label>
        <label className={styles.fieldStack}>
          <span className={styles.inputLabel}>味付けメモ（任意）</span>
          <input
            className={styles.input}
            placeholder="材料に書ききれない味付けの考え方だけ"
            value={form.seasoningTemplate}
            onChange={(event) => updateForm({ seasoningTemplate: event.target.value })}
          />
        </label>
        <label className={styles.fieldStack}>
          <span className={styles.inputLabel}>参考元（任意）</span>
          <textarea
            className={`${styles.input} ${styles.textarea}`}
            placeholder={'https://example.com/recipe\n料理本名 p.42\n雑誌名 2026年6月号'}
            rows={3}
            value={form.referenceSources}
            onChange={(event) => updateForm({ referenceSources: event.target.value })}
          />
        </label>
        <button
          className={styles.btnPrimary}
          type="button"
          disabled={isSavingRecipe || isDeletingRecipe}
          onClick={saveRecipe}
        >
          {isSavingRecipe ? '保存中...' : editingRecipe ? '更新する' : '登録する'}
        </button>
        {editingRecipe && (
          <button
            className={recipeStyles.deleteRecipeButton}
            type="button"
            disabled={isSavingRecipe || isDeletingRecipe}
            onClick={() => {
              if (window.confirm(`${editingRecipe?.title || 'このレシピ'}を削除しますか？`))
                deleteRecipe();
            }}
          >
            {isDeletingRecipe ? '削除中...' : 'このレシピを削除'}
          </button>
        )}
        {recipeFormStatus && <p className={styles.copyStatus}>{recipeFormStatus}</p>}
      </div>
    </BottomSheet>
  );
}
