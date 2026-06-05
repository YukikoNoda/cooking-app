import { useState } from 'react';
import type { Dispatch, MouseEvent, SetStateAction } from 'react';
import type { PreservationMethod, StockItem } from '../../../types/domain';
import type { MethodEntryForm, MethodGroup } from '../types';
import {
  createMethodEntry,
  locationFromMethodKind,
  methodEntryFromMethod,
  methodFromEntry,
} from '../preservationUtils';

// ============================================
// useMethodGroupForm: 保存方法グループのフォーム状態とハンドラーをまとめる。
//
// 処理の流れ:
//   1. 追加・編集シートの開閉とフォーム初期化を担う
//   2. 行単位の更新・削除・並び替えを管理する
//   3. 保存時は既存グループを置き換え、削除されたメソッドに紐づくストックのmethodIdをクリアする
// ============================================
export function useMethodGroupForm(
  preservationMethods: PreservationMethod[],
  setPreservationMethods: Dispatch<SetStateAction<PreservationMethod[]>>,
  setStockItems: Dispatch<SetStateAction<StockItem[]>>
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingIngredientName, setEditingIngredientName] = useState<string | null>(null);
  const [groupIngredientName, setGroupIngredientName] = useState('');
  const [methodEntries, setMethodEntries] = useState<MethodEntryForm[]>(() => [
    createMethodEntry(),
  ]);
  const [expandedMethodEntryIds, setExpandedMethodEntryIds] = useState<string[]>([]);

  // フォームをリセットしてシートを閉じる。
  function resetAndClose() {
    const nextEmptyEntry = createMethodEntry();
    setGroupIngredientName('');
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

  // 保存方法フォーム行を上下へ移動する。
  function moveMethodEntry(index: number, direction: -1 | 1) {
    setMethodEntries((current) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= current.length) return current;
      const nextEntries = [...current];
      [nextEntries[index], nextEntries[targetIndex]] = [
        nextEntries[targetIndex],
        nextEntries[index],
      ];
      return nextEntries;
    });
  }

  // 食材ごとの保存方法をまとめて追加または更新する。
  function saveMethodGroup() {
    const nextIngredientName = groupIngredientName.trim();
    if (!nextIngredientName) return;

    const nextMethods = methodEntries
      .filter((entry) => entry.methodName.trim())
      .map((entry) => methodFromEntry(entry, nextIngredientName));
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
    setMethodEntries(entries);
    setExpandedMethodEntryIds(entries[0] ? [entries[0].uiId] : []);
    setIsOpen(true);
  }

  return {
    isOpen,
    close: () => setIsOpen(false),
    editingIngredientName,
    groupIngredientName,
    setGroupIngredientName,
    methodEntries,
    expandedMethodEntryIds,
    updateMethodEntry,
    addMethodEntry,
    removeMethodEntry,
    toggleMethodEntry,
    moveMethodEntry,
    saveMethodGroup,
    deleteEditingMethodGroup,
    openMethodSheet,
    openMethodGroupEditSheet,
  };
}
