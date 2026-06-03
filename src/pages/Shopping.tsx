import { useState } from 'react';
import type { ShoppingItem } from '../types/domain';
import type { ShoppingPageProps } from '../types/pageProps';

const units = ['個', '本', '枚', 'g', 'kg', '袋', '丁', 'パック'];

type ShoppingForm = {
  name: string;
  quantity: string;
  unit: string;
};

const initialShoppingForm: ShoppingForm = {
  name: '',
  quantity: '',
  unit: '個',
};

function ShoppingPage({ shoppingItems, setShoppingItems }: ShoppingPageProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(initialShoppingForm);

  const remainingItems = shoppingItems.filter((item) => !item.checked);
  const doneItems = shoppingItems.filter((item) => item.checked);

  function updateForm(value: Partial<ShoppingForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  function toggleItem(id: string) {
    setShoppingItems((current) =>
      current.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  }

  function addItem() {
    if (!form.name) return;

    const newItem: ShoppingItem = {
      id: crypto.randomUUID(),
      name: form.name,
      quantity: Number(form.quantity) || 1,
      unit: form.unit,
      checked: false,
    };

    setShoppingItems((current) => [...current, newItem]);
    setForm(initialShoppingForm);
    setIsAddOpen(false);
  }

  function clearDone() {
    setShoppingItems((current) => current.filter((item) => !item.checked));
  }

  function renderShoppingItem(item: ShoppingItem) {
    return (
      <button
        className={item.checked ? 'card shoppingCard checked' : 'card shoppingCard'}
        key={item.id}
        type="button"
        onClick={() => toggleItem(item.id)}
      >
        <span className="itemIdentity">
          <span className="customCheckbox">{item.checked && <span>✓</span>}</span>
          <span className="shoppingName">{item.name}</span>
        </span>
        <span className="monoText">
          {item.quantity}
          {item.unit}
        </span>
      </button>
    );
  }

  return (
    <div>
      <header className="screenHeader">
        <div className="screenDate">SHOPPING</div>
        <h1 className="screenTitle">買い出しリスト</h1>
      </header>

      <section className="section">
        <button className="btnPrimary" type="button" onClick={() => setIsAddOpen(true)}>
          + アイテムを追加
        </button>
      </section>

      {remainingItems.length > 0 && (
        <section className="section">
          <div className="sectionLabel">残り {remainingItems.length}件</div>
          {remainingItems.map(renderShoppingItem)}
        </section>
      )}

      {doneItems.length > 0 && (
        <section className="section">
          <div className="sectionHeaderRow">
            <div className="sectionLabel flush">購入済み {doneItems.length}件</div>
            <button className="btnGhost" type="button" onClick={clearDone}>
              クリア
            </button>
          </div>
          {doneItems.map(renderShoppingItem)}
        </section>
      )}

      {isAddOpen && (
        <div className="modalOverlay" role="presentation" onClick={() => setIsAddOpen(false)}>
          <section
            className="bottomSheet"
            aria-label="アイテムを追加"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modalHandle" />
            <h2 className="modalTitle sheetTitle">アイテムを追加</h2>
            <div className="formStack">
              <input
                className="input"
                placeholder="アイテム名"
                value={form.name}
                onChange={(event) => updateForm({ name: event.target.value })}
              />
              <div className="formRow">
                <input
                  className="input"
                  placeholder="量"
                  type="number"
                  value={form.quantity}
                  onChange={(event) => updateForm({ quantity: event.target.value })}
                />
                <select
                  className="input"
                  value={form.unit}
                  onChange={(event) => updateForm({ unit: event.target.value })}
                >
                  {units.map((unit) => (
                    <option key={unit}>{unit}</option>
                  ))}
                </select>
              </div>
              <button className="btnPrimary" type="button" onClick={addItem}>
                追加する
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default ShoppingPage;
