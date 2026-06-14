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
  const [lockedToMethod, setLockedToMethod] = useState<PreservationMethod | null>(null);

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
      category: stockForm.category,
      count: stockForm.useCount ? Number(stockForm.count) || 1 : undefined,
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

  // 量を減らす。0以下になったら削除する。
  function reduceStockQuantity(id: string, used: number) {
    setStockItems((current) =>
      current.flatMap((item) => {
        if (item.id !== id) return [item];
        const nextQuantity = item.quantity - used;
        if (nextQuantity <= 0) return [];
        return [{ ...item, quantity: Math.round(nextQuantity * 100) / 100 }];
      })
    );
  }

  // 個数を1減らす。0になったら削除する。count=1のまま保持してモードを維持する。
  function decrementStockCount(id: string) {
    setStockItems((current) =>
      current.flatMap((item) => {
        if (item.id !== id) return [item];
        const nextCount = (item.count ?? 1) - 1;
        if (nextCount <= 0) return [];
        return [{ ...item, count: nextCount }];
      })
    );
  }

  // 保存日変更時に、保存方法の賞味期限日数があれば自動で期限を計算する。
  function handleStoredAtChange(storedAt: string) {
    if (lockedToMethod?.shelfLifeDays && storedAt) {
      const date = new Date(storedAt);
      date.setDate(date.getDate() + lockedToMethod.shelfLifeDays);
      const expiresAt = date.toISOString().slice(0, 10);
      setStockForm((current) => ({ ...current, storedAt, expiresAt }));
    } else {
      setStockForm((current) => ({ ...current, storedAt }));
    }
  }

  // 保存方法を選ばずにストック追加シートを開く。
  function openStockSheet() {
    setEditingStockId(null);
    setLockedToMethod(null);
    setStockForm(initialStockForm);
    setIsOpen(true);
  }

  // 選んだ保存方法を元にストック追加シートを開く。
  function openStockSheetFromMethod(method: PreservationMethod) {
    setEditingStockId(null);
    setLockedToMethod(method);
    setStockForm(stockFormFromMethod(method));
    setIsOpen(true);
  }

  // 既存ストックの日付・量・メモを変えるための編集シートを開く。
  function openStockEditSheet(item: StockItem) {
    setEditingStockId(item.id);
    setLockedToMethod(null);
    setStockForm(stockFormFromItem(item));
    setIsOpen(true);
  }

  return {
    isOpen,
    close: () => setIsOpen(false),
    editingStockId,
    stockForm,
    lockedToMethod,
    updateStockForm,
    handleMethodSelect,
    handleStoredAtChange,
    saveStock,
    removeStock,
    reduceStockQuantity,
    decrementStockCount,
    openStockSheet,
    openStockSheetFromMethod,
    openStockEditSheet,
  };
}
