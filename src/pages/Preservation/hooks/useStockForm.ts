import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { PreservationMethod, StockItem } from '../../../types/domain';
import { stockFormFromItem, stockFormFromMethod } from '../preservationUtils';
import { initialStockForm } from '../types';
import type { StockForm } from '../types';

// ストックフォームの状態とハンドラーをまとめる。
export function useStockForm(
  preservationMethods: PreservationMethod[],
  setStockItems: Dispatch<SetStateAction<StockItem[]>>
) {
  const [isOpen, setIsOpen] = useState(false);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockForm, setStockForm] = useState<StockForm>(initialStockForm);

  // ストックフォームの一部だけを更新する。
  function updateStockForm(value: Partial<StockForm>) {
    setStockForm((current) => ({ ...current, ...value }));
  }

  // 保存方法選択時に、ストック登録で忘れやすい切り方・量・単位を引き継ぐ。
  function handleMethodSelect(methodId: string) {
    const method = preservationMethods.find((item) => item.id === methodId);
    if (!method) {
      updateStockForm({ methodId });
      return;
    }
    setStockForm((current) => ({ ...current, ...stockFormFromMethod(method) }));
  }

  // ストックを追加または更新する。
  function saveStock() {
    if (!stockForm.ingredientName || !stockForm.label || !stockForm.storedAt) return;

    const nextStock: StockItem = {
      id: editingStockId || crypto.randomUUID(),
      methodId: stockForm.methodId || undefined,
      ingredientName: stockForm.ingredientName,
      label: stockForm.label,
      location: stockForm.location,
      quantity: Number(stockForm.quantity) || 1,
      unit: stockForm.unit,
      storedAt: stockForm.storedAt,
      expiresAt: stockForm.expiresAt || undefined,
      memo: stockForm.memo,
    };

    setStockItems((current) => {
      if (!editingStockId) return [...current, nextStock];
      return current.map((item) => (item.id === editingStockId ? nextStock : item));
    });
    setStockForm(initialStockForm);
    setEditingStockId(null);
    setIsOpen(false);
  }

  // ストックを削除する。
  function removeStock(id: string) {
    setStockItems((current) => current.filter((item) => item.id !== id));
  }

  // 保存方法を選ばずにストック追加シートを開く。
  function openStockSheet() {
    setEditingStockId(null);
    setStockForm(initialStockForm);
    setIsOpen(true);
  }

  // 選んだ保存方法を元にストック追加シートを開く。
  function openStockSheetFromMethod(method: PreservationMethod) {
    setEditingStockId(null);
    setStockForm(stockFormFromMethod(method));
    setIsOpen(true);
  }

  // 既存ストックの日付・量・メモを変えるための編集シートを開く。
  function openStockEditSheet(item: StockItem) {
    setEditingStockId(item.id);
    setStockForm(stockFormFromItem(item));
    setIsOpen(true);
  }

  return {
    isOpen,
    close: () => setIsOpen(false),
    editingStockId,
    stockForm,
    updateStockForm,
    handleMethodSelect,
    saveStock,
    removeStock,
    openStockSheet,
    openStockSheetFromMethod,
    openStockEditSheet,
  };
}
