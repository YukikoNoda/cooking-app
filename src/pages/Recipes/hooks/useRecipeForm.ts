import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { api } from '../../../api/gas';
import type { BurdenTag, Recipe } from '../../../types/domain';
import {
  buildRecipeSheetRow,
  recipeToForm,
  toggleBurdenTagText,
  toggleCommaText,
} from '../recipesUtils';
import {
  createIngredientForm,
  createRecipeForm,
  type ActiveIngredientSuggestion,
  type RecipeForm,
  type RecipeIngredientForm,
} from '../types';

type IngredientDragState = {
  currentOverId: string | null;
  ghost: HTMLElement;
  ingredientId: string;
  lastClientX: number;
  lastClientY: number;
  offsetY: number;
  scrollContainer: HTMLElement | null;
  scrollFrameId: number | null;
};

type UseRecipeFormOptions = {
  reloadRecipes: () => Promise<void>;
};

// ============================================
// useRecipeForm: レシピ登録・編集フォームの状態と材料ドラッグ操作を管理するフック
//
// 処理の流れ:
//   1. フォームの各フィールド・保存状態・編集対象レシピを state で保持する
//   2. 材料行はポインターイベントでゴースト要素を使ったドラッグ並び替えを行う
//   3. saveRecipe で API へ保存し、成功後にフォームを閉じてレシピ一覧を再取得する
//
// 注意:
// IngredientDragState.ghost は body に直接追加するため、必ず cleanup で remove する。
// ============================================
export function useRecipeForm({ reloadRecipes }: UseRecipeFormOptions) {
  const initialForm = createRecipeForm();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [form, setForm] = useState(initialForm);
  const [baselineForm, setBaselineForm] = useState(initialForm);
  const [recipeFormStatus, setRecipeFormStatus] = useState('');
  const [isSavingRecipe, setIsSavingRecipe] = useState(false);
  const [isDeletingRecipe, setIsDeletingRecipe] = useState(false);
  const [activeIngredientSuggestion, setActiveIngredientSuggestion] =
    useState<ActiveIngredientSuggestion | null>(null);
  const [draggingIngredientId, setDraggingIngredientId] = useState<string | null>(null);
  const [dragOverIngredientId, setDragOverIngredientId] = useState<string | null>(null);
  const ingredientDragRef = useRef<IngredientDragState | null>(null);

  // フォームの特定フィールドだけを差分更新する。
  function updateForm(value: Partial<RecipeForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  // 指定インデックスの材料フィールドを差分更新する。
  function updateIngredient(index: number, value: Partial<RecipeIngredientForm>) {
    setForm((current) => ({
      ...current,
      ingredients: current.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? { ...ingredient, ...value } : ingredient
      ),
    }));
  }

  // onBlur直後にサジェスト選択ボタンのonClickが発火するよう、遅延してから非表示にする。
  function hideIngredientSuggestions() {
    window.setTimeout(() => setActiveIngredientSuggestion(null), 150);
  }

  // 負担タグの選択・解除を切り替える。
  function toggleBurdenTag(tag: BurdenTag) {
    updateForm({ burdenTags: toggleBurdenTagText(form.burdenTags, tag) });
  }

  // タグの選択・解除を切り替える。
  function toggleRecipeTag(tag: string) {
    updateForm({ tags: toggleCommaText(form.tags, tag) });
  }

  // 道具の選択・解除を切り替える。
  function toggleTool(tool: string) {
    updateForm({ tools: toggleCommaText(form.tools, tool) });
  }

  // 材料リストに空の入力行を追加する。
  function addIngredient() {
    setForm((current) => ({
      ...current,
      ingredients: [...current.ingredients, createIngredientForm()],
    }));
  }

  // 指定インデックスの材料行を削除する。
  function removeIngredient(index: number) {
    setForm((current) => ({
      ...current,
      // 最後の1行は削除ではなく空行にリセットする。
      ingredients:
        current.ingredients.length === 1
          ? [createIngredientForm()]
          : current.ingredients.filter((_, ingredientIndex) => ingredientIndex !== index),
    }));
  }

  // 材料行を指定した別の材料行の位置へ移動する。
  function moveIngredientToTarget(ingredientId: string, targetIngredientId: string) {
    if (ingredientId === targetIngredientId) return;

    setForm((current) => {
      const fromIndex = current.ingredients.findIndex(
        (ingredient) => ingredient.formId === ingredientId
      );
      const toIndex = current.ingredients.findIndex(
        (ingredient) => ingredient.formId === targetIngredientId
      );
      if (fromIndex === -1 || toIndex === -1) return current;

      const nextIngredients = [...current.ingredients];
      const [movedIngredient] = nextIngredients.splice(fromIndex, 1);
      if (!movedIngredient) return current;

      nextIngredients.splice(toIndex, 0, movedIngredient);
      return { ...current, ingredients: nextIngredients };
    });
    setActiveIngredientSuggestion(null);
  }

  // ドラッグ中に動かすスクロール領域を、材料カードの親から探す。
  function findScrollableParent(element: HTMLElement) {
    let current: HTMLElement | null = element.parentElement;

    while (current) {
      const style = window.getComputedStyle(current);
      const canScroll = /(auto|scroll)/.test(style.overflowY);
      if (canScroll && current.scrollHeight > current.clientHeight) return current;
      current = current.parentElement;
    }

    return null;
  }

  // 現在のポインタ位置の下にある材料カードを、ドロップ候補として記録する。
  function updateIngredientDropTarget(clientX: number, clientY: number) {
    const dragState = ingredientDragRef.current;
    if (!dragState) return;

    dragState.ghost.style.visibility = 'hidden';
    const element = document.elementFromPoint(clientX, clientY);
    dragState.ghost.style.visibility = 'visible';

    const targetCard = element?.closest<HTMLElement>('[data-ingredient-id]');
    const overId = targetCard?.dataset.ingredientId ?? null;
    const nextOverId = overId === dragState.ingredientId ? null : overId;

    if (nextOverId !== dragState.currentOverId) {
      dragState.currentOverId = nextOverId;
      setDragOverIngredientId(nextOverId);
    }
  }

  // シート端までドラッグした時、指を置いたまま材料リストをスクロールさせる。
  function updateIngredientAutoScroll() {
    const dragState = ingredientDragRef.current;
    if (!dragState?.scrollContainer) return;
    if (dragState.scrollFrameId !== null) return;

    const scrollStep = () => {
      const currentState = ingredientDragRef.current;
      if (!currentState?.scrollContainer) return;

      const { scrollContainer, lastClientX, lastClientY } = currentState;
      const rect = scrollContainer.getBoundingClientRect();
      const edgeThreshold = 72;
      const maxScrollSpeed = 16;
      let scrollDelta = 0;

      if (lastClientY < rect.top + edgeThreshold) {
        scrollDelta = -Math.round(
          ((rect.top + edgeThreshold - lastClientY) / edgeThreshold) * maxScrollSpeed
        );
      } else if (lastClientY > rect.bottom - edgeThreshold) {
        scrollDelta = Math.round(
          ((lastClientY - (rect.bottom - edgeThreshold)) / edgeThreshold) * maxScrollSpeed
        );
      }

      if (scrollDelta === 0) {
        currentState.scrollFrameId = null;
        return;
      }

      scrollContainer.scrollBy({ top: scrollDelta });
      currentState.ghost.style.top = `${lastClientY - currentState.offsetY}px`;
      updateIngredientDropTarget(lastClientX, lastClientY);
      currentState.scrollFrameId = window.requestAnimationFrame(scrollStep);
    };

    dragState.scrollFrameId = window.requestAnimationFrame(scrollStep);
  }

  // 材料カードのコピーを作り、ドラッグ中の見た目としてbody直下へ置く。
  function startIngredientDrag(event: PointerEvent<HTMLButtonElement>, ingredientId: string) {
    const card = event.currentTarget.closest<HTMLElement>('[data-ingredient-id]');
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const ghost = card.cloneNode(true) as HTMLElement;

    Object.assign(ghost.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      opacity: '0.9',
      zIndex: '300',
      pointerEvents: 'none',
      boxShadow: '0 12px 32px rgb(0 0 0 / 18%)',
      transform: 'scale(1.02)',
      borderRadius: '10px',
      margin: '0',
      cursor: 'grabbing',
      transition: 'none',
    });
    document.body.appendChild(ghost);

    ingredientDragRef.current = {
      currentOverId: null,
      ghost,
      ingredientId,
      lastClientX: event.clientX,
      lastClientY: event.clientY,
      offsetY: event.clientY - rect.top,
      scrollContainer: findScrollableParent(card),
      scrollFrameId: null,
    };
    setDraggingIngredientId(ingredientId);
    updateIngredientDropTarget(event.clientX, event.clientY);
  }

  // ハンドルを押した瞬間に、材料カードのドラッグを開始する。
  function handleIngredientPointerDown(
    event: PointerEvent<HTMLButtonElement>,
    ingredientId: string
  ) {
    if (form.ingredients.length <= 1) return;
    if (!event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startIngredientDrag(event, ingredientId);
  }

  // ハンドルを動かした位置へghostを追従させ、ドロップ候補を更新する。
  function handleIngredientPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const dragState = ingredientDragRef.current;
    if (!dragState) return;

    event.preventDefault();
    dragState.lastClientX = event.clientX;
    dragState.lastClientY = event.clientY;
    dragState.ghost.style.top = `${event.clientY - dragState.offsetY}px`;
    updateIngredientDropTarget(event.clientX, event.clientY);
    updateIngredientAutoScroll();
  }

  // 並び替え操作が終わったらghostと一時状態をすべて戻す。
  function resetIngredientPointerDrag() {
    const dragState = ingredientDragRef.current;
    if (dragState?.scrollFrameId != null) window.cancelAnimationFrame(dragState.scrollFrameId);
    dragState?.ghost.remove();
    ingredientDragRef.current = null;
    setDraggingIngredientId(null);
    setDragOverIngredientId(null);
  }

  // pointer終了時に候補があれば並び替えを確定し、captureを外す。
  function handleIngredientPointerEnd(event: PointerEvent<HTMLButtonElement>) {
    const dragState = ingredientDragRef.current;
    if (!dragState) return;

    if (dragState.currentOverId) {
      moveIngredientToTarget(dragState.ingredientId, dragState.currentOverId);
    }

    event.currentTarget.releasePointerCapture?.(event.pointerId);
    resetIngredientPointerDrag();
  }

  // 新規登録フォームシートを開く。前回のエラーとフォームをリセットする。
  function openAddSheet() {
    const nextForm = createRecipeForm();
    setRecipeFormStatus('');
    setForm(nextForm);
    setBaselineForm(nextForm);
    setEditingRecipe(null);
    setIsFormOpen(true);
  }

  // 編集フォームシートを開く。フォームに既存データを流し込む。
  // 詳細シートを閉じる処理は呼び出し元が担う。
  function openEditSheet(recipe: Recipe) {
    const nextForm = recipeToForm(recipe);
    setRecipeFormStatus('');
    setForm(nextForm);
    setBaselineForm(nextForm);
    setEditingRecipe(recipe);
    setIsFormOpen(true);
  }

  // フォームシートを閉じ、編集状態をリセットする。
  function closeForm() {
    setIsFormOpen(false);
    setEditingRecipe(null);
  }

  // ============================================
  // saveRecipe: フォームの内容をスプレッドシートへ保存する（新規追加 / 更新）
  //
  // 処理の流れ:
  //   1. タイトル未入力なら早期リターン
  //   2. editingRecipe が設定されていれば updateRecipe、なければ addRecipe を呼ぶ
  //   3. 成功後はフォームをリセットしてシートを閉じ、レシピ一覧は裏で再取得する
  //
  // 注意:
  // 新規追加時は ID を送らない（GAS 側で採番）。
  // 更新時は editingRecipe.id を送ることで GAS 側が対象行を特定する。
  // ============================================
  async function saveRecipe() {
    if (!form.title) return;

    setIsSavingRecipe(true);
    setRecipeFormStatus('');

    const row = buildRecipeSheetRow(form);
    const result = editingRecipe
      ? await api.updateRecipe(editingRecipe.id, row)
      : await api.addRecipe(row);

    if (!result.success) {
      setRecipeFormStatus(result.error || 'レシピを保存できませんでした');
      setIsSavingRecipe(false);
      return;
    }

    const nextForm = createRecipeForm();
    setForm(nextForm);
    setBaselineForm(nextForm);
    setEditingRecipe(null);
    setIsSavingRecipe(false);
    setIsFormOpen(false);
    void reloadRecipes();
  }

  // ============================================
  // deleteRecipe: 編集中のレシピをスプレッドシートから削除する
  //
  // 処理の流れ:
  //   1. 編集中レシピがなければ何もしない
  //   2. confirmで意図しない削除を防ぐ
  //   3. 成功後はフォームを閉じ、レシピ一覧は裏で再取得する
  //
  // 注意:
  // 削除は元に戻せないため、保存ボタンとは別の削除中状態を持つ。
  // ============================================
  async function deleteRecipe() {
    if (!editingRecipe) return;

    const confirmed = window.confirm(`${editingRecipe.title}を削除しますか？`);
    if (!confirmed) return;

    setIsDeletingRecipe(true);
    setRecipeFormStatus('');

    const result = await api.deleteRecipe(editingRecipe.id);

    if (!result.success) {
      setRecipeFormStatus(result.error || 'レシピを削除できませんでした');
      setIsDeletingRecipe(false);
      return;
    }

    setForm(createRecipeForm());
    setEditingRecipe(null);
    setIsDeletingRecipe(false);
    setIsFormOpen(false);
    void reloadRecipes();
  }

  return {
    activeIngredientSuggestion,
    dragOverIngredientId,
    draggingIngredientId,
    editingRecipe,
    form,
    hasFormChanges: JSON.stringify(form) !== JSON.stringify(baselineForm),
    isDeletingRecipe,
    isFormOpen,
    isSavingRecipe,
    recipeFormStatus,
    addIngredient,
    closeForm,
    deleteRecipe,
    handleIngredientPointerDown,
    handleIngredientPointerEnd,
    handleIngredientPointerMove,
    hideIngredientSuggestions,
    openAddSheet,
    openEditSheet,
    removeIngredient,
    saveRecipe,
    setActiveIngredientSuggestion,
    toggleBurdenTag,
    toggleRecipeTag,
    toggleTool,
    updateForm,
    updateIngredient,
  };
}

export type RecipeFormController = ReturnType<typeof useRecipeForm>;
