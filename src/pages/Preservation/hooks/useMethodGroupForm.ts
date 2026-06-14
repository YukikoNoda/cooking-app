import { useRef, useState } from 'react';
import type { Dispatch, MouseEvent, PointerEvent, SetStateAction } from 'react';
import type { PreservationMethod, StockCategory, StockItem } from '../../../types/domain';
import type { MethodEntryForm, MethodGroup } from '../types';
import {
  createMethodEntry,
  locationFromMethodKind,
  methodEntryFromMethod,
  methodFromEntry,
} from '../preservationUtils';

type EntryDragState = {
  currentOverId: string | null;
  entryId: string;
  ghost: HTMLElement;
  offsetY: number;
};

// ============================================
// useMethodGroupForm: 保存方法グループのフォーム状態とハンドラーをまとめる。
//
// 処理の流れ:
//   1. 追加・編集シートの開閉とフォーム初期化を担う
//   2. 行単位の更新・削除・ドラッグ並び替えを管理する
//   3. 保存時は既存グループを置き換え、削除されたメソッドに紐づくストックのmethodIdをクリアする
//
// 注意:
// EntryDragState.ghost は body に直接追加するため、必ず cleanup で remove する。
// ============================================
export function useMethodGroupForm(
  preservationMethods: PreservationMethod[],
  setPreservationMethods: Dispatch<SetStateAction<PreservationMethod[]>>,
  setStockItems: Dispatch<SetStateAction<StockItem[]>>
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingIngredientName, setEditingIngredientName] = useState<string | null>(null);
  const [groupIngredientName, setGroupIngredientName] = useState('');
  const [groupCategory, setGroupCategory] = useState<StockCategory>('その他');
  const [methodEntries, setMethodEntries] = useState<MethodEntryForm[]>(() => [
    createMethodEntry(),
  ]);
  const [expandedMethodEntryIds, setExpandedMethodEntryIds] = useState<string[]>([]);
  const [draggingEntryId, setDraggingEntryId] = useState<string | null>(null);
  const [dragOverEntryId, setDragOverEntryId] = useState<string | null>(null);
  const entryDragRef = useRef<EntryDragState | null>(null);

  // フォームをリセットしてシートを閉じる。
  function resetAndClose() {
    const nextEmptyEntry = createMethodEntry();
    setGroupIngredientName('');
    setGroupCategory('その他');
    setMethodEntries([nextEmptyEntry]);
    setExpandedMethodEntryIds([nextEmptyEntry.uiId]);
    setEditingIngredientName(null);
    setIsOpen(false);
  }

  // 保存方法フォームの指定行を更新する。
  function updateMethodEntry(index: number, value: Partial<MethodEntryForm>) {
    setMethodEntries((current) =>
      current.map((entry, entryIndex) => {
        if (entryIndex !== index) return entry;
        const nextEntry = { ...entry, ...value };
        if (value.kind) {
          nextEntry.location = locationFromMethodKind(value.kind);
          nextEntry.seasoning =
            value.kind === '下味冷凍' && nextEntry.seasoning === 'なし' ? '' : nextEntry.seasoning;
        }
        return nextEntry;
      })
    );
  }

  // 同じ食材に保存方法フォームを1件追加する。
  function addMethodEntry() {
    const nextEntry = createMethodEntry();
    setMethodEntries((current) => [...current, nextEntry]);
    setExpandedMethodEntryIds((current) => [...current, nextEntry.uiId]);
  }

  // 指定した保存方法フォームを削除する。最低1件は入力欄を残す。
  function removeMethodEntry(index: number) {
    setMethodEntries((current) => {
      if (current.length <= 1) return current;
      const removedEntry = current[index];
      setExpandedMethodEntryIds((ids) => ids.filter((id) => id !== removedEntry.uiId));
      return current.filter((_, entryIndex) => entryIndex !== index);
    });
  }

  // 保存方法フォーム行を開閉する。
  function toggleMethodEntry(uiId: string) {
    setExpandedMethodEntryIds((current) => {
      if (current.includes(uiId)) return current.filter((id) => id !== uiId);
      return [...current, uiId];
    });
  }

  // ドラッグ元の行を指定した別の行の位置へ移動する。
  function moveEntryToTarget(entryId: string, targetEntryId: string) {
    if (entryId === targetEntryId) return;

    setMethodEntries((current) => {
      const fromIndex = current.findIndex((entry) => entry.uiId === entryId);
      const toIndex = current.findIndex((entry) => entry.uiId === targetEntryId);
      if (fromIndex === -1 || toIndex === -1) return current;

      const nextEntries = [...current];
      const [movedEntry] = nextEntries.splice(fromIndex, 1);
      if (!movedEntry) return current;

      nextEntries.splice(toIndex, 0, movedEntry);
      return nextEntries;
    });
  }

  // 現在のポインタ位置の下にある行をドロップ候補として記録する。
  function updateEntryDropTarget(clientX: number, clientY: number) {
    const dragState = entryDragRef.current;
    if (!dragState) return;

    dragState.ghost.style.visibility = 'hidden';
    const element = document.elementFromPoint(clientX, clientY);
    dragState.ghost.style.visibility = 'visible';

    const targetCard = element?.closest<HTMLElement>('[data-entry-id]');
    const overId = targetCard?.dataset.entryId ?? null;
    const nextOverId = overId === dragState.entryId ? null : overId;

    if (nextOverId !== dragState.currentOverId) {
      dragState.currentOverId = nextOverId;
      setDragOverEntryId(nextOverId);
    }
  }

  // 行のコピーをゴースト要素としてbody直下へ置き、ドラッグを開始する。
  function startEntryDrag(event: PointerEvent<HTMLButtonElement>, entryId: string) {
    const card = event.currentTarget.closest<HTMLElement>('[data-entry-id]');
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

    entryDragRef.current = {
      currentOverId: null,
      entryId,
      ghost,
      offsetY: event.clientY - rect.top,
    };
    setDraggingEntryId(entryId);
    updateEntryDropTarget(event.clientX, event.clientY);
  }

  // ハンドルを押した瞬間にドラッグを開始する。
  function handleEntryPointerDown(event: PointerEvent<HTMLButtonElement>, entryId: string) {
    if (!event.isPrimary) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    startEntryDrag(event, entryId);
  }

  // ハンドルを動かした位置へゴーストを追従させ、ドロップ候補を更新する。
  function handleEntryPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const dragState = entryDragRef.current;
    if (!dragState) return;

    event.preventDefault();
    dragState.ghost.style.top = `${event.clientY - dragState.offsetY}px`;
    updateEntryDropTarget(event.clientX, event.clientY);
  }

  // ゴーストと一時状態をすべて戻す。
  function resetEntryPointerDrag() {
    entryDragRef.current?.ghost.remove();
    entryDragRef.current = null;
    setDraggingEntryId(null);
    setDragOverEntryId(null);
  }

  // pointer終了時に候補があれば並び替えを確定し、captureを外す。
  function handleEntryPointerEnd(event: PointerEvent<HTMLButtonElement>) {
    const dragState = entryDragRef.current;
    if (!dragState) return;

    if (dragState.currentOverId) {
      moveEntryToTarget(dragState.entryId, dragState.currentOverId);
    }

    event.currentTarget.releasePointerCapture?.(event.pointerId);
    resetEntryPointerDrag();
  }

  // 食材ごとの保存方法をまとめて追加または更新する。
  function saveMethodGroup() {
    const nextIngredientName = groupIngredientName.trim();
    if (!nextIngredientName) return;

    const nextMethods = methodEntries
      .filter((entry) => entry.methodName.trim())
      .map((entry) => methodFromEntry(entry, nextIngredientName, groupCategory));
    if (nextMethods.length === 0) return;

    const nextMethodIds = new Set(nextMethods.map((method) => method.id));

    setPreservationMethods((current) => {
      const methodsOutsideGroup = editingIngredientName
        ? current.filter((method) => method.ingredientName !== editingIngredientName)
        : current;
      return [...methodsOutsideGroup, ...nextMethods];
    });
    setStockItems((current) =>
      current.map((item) => {
        if (!item.methodId) return item;
        const wasInEditingGroup = preservationMethods.some(
          (method) => method.id === item.methodId && method.ingredientName === editingIngredientName
        );
        if (!wasInEditingGroup || nextMethodIds.has(item.methodId)) return item;
        return { ...item, methodId: undefined };
      })
    );
    resetAndClose();
  }

  // 編集中の食材に紐づく保存方法をまとめて削除する。
  function deleteEditingMethodGroup() {
    if (!editingIngredientName) return;

    const deletingMethodIds = new Set(
      preservationMethods
        .filter((method) => method.ingredientName === editingIngredientName)
        .map((method) => method.id)
    );

    setPreservationMethods((current) =>
      current.filter((method) => method.ingredientName !== editingIngredientName)
    );
    setStockItems((current) =>
      current.map((item) =>
        item.methodId && deletingMethodIds.has(item.methodId)
          ? { ...item, methodId: undefined }
          : item
      )
    );
    resetAndClose();
  }

  // 空のフォームで保存方法追加シートを開く。
  function openMethodSheet() {
    const nextEmptyEntry = createMethodEntry();
    setEditingIngredientName(null);
    setGroupIngredientName('');
    setGroupCategory('その他');
    setMethodEntries([nextEmptyEntry]);
    setExpandedMethodEntryIds([nextEmptyEntry.uiId]);
    setIsOpen(true);
  }

  // 食材カード右上の編集ボタンから、その食材の保存方法編集シートを開く。
  function openMethodGroupEditSheet(event: MouseEvent<HTMLButtonElement>, group: MethodGroup) {
    event.stopPropagation();
    const entries = group.methods.map(methodEntryFromMethod);
    setEditingIngredientName(group.ingredientName);
    setGroupIngredientName(group.ingredientName);
    setGroupCategory(group.category);
    setMethodEntries(entries);
    setExpandedMethodEntryIds(entries[0] ? [entries[0].uiId] : []);
    setIsOpen(true);
  }

  return {
    isOpen,
    close: () => setIsOpen(false),
    editingIngredientName,
    groupIngredientName,
    groupCategory,
    setGroupIngredientName,
    setGroupCategory,
    methodEntries,
    expandedMethodEntryIds,
    draggingEntryId,
    dragOverEntryId,
    updateMethodEntry,
    addMethodEntry,
    removeMethodEntry,
    toggleMethodEntry,
    handleEntryPointerDown,
    handleEntryPointerMove,
    handleEntryPointerEnd,
    saveMethodGroup,
    deleteEditingMethodGroup,
    openMethodSheet,
    openMethodGroupEditSheet,
  };
}
