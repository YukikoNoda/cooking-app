import { useMemo, useState } from 'react';
import styles from '../App.module.css';
import pageStyles from './Fridge.module.css';
import BottomSheet from '../components/BottomSheet';
import type { FridgeItem } from '../types/domain';
import type { FridgePageProps } from '../types/pageProps';
import { daysUntilExpiry, expiryLabel } from '../utils/dateUtils';

const categories = ['野菜', '肉', '魚', '卵・乳', '大豆', '調味料', 'その他'];
const units = ['個', '本', '枚', 'g', 'kg', 'ml', '袋', '丁', 'パック'];

type FridgeForm = {
  name: string;
  quantity: string;
  unit: string;
  category: string;
  expiresAt: string;
};

const initialForm: FridgeForm = {
  name: '',
  quantity: '',
  unit: '個',
  category: '野菜',
  expiresAt: '',
};

// 期限の近さをCSSクラスへ変換する。
function expiryTone(days: number) {
  if (days <= 1) return 'danger';
  if (days <= 3) return 'warning';
  return 'fresh';
}

function FridgePage({ fridgeItems, setFridgeItems }: FridgePageProps) {
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(initialForm);

  const sortedItems = useMemo(
    () =>
      [...fridgeItems].sort((a, b) => {
        const aTime = a.expiresAt ? new Date(a.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.expiresAt ? new Date(b.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      }),
    [fridgeItems]
  );

  function updateForm(value: Partial<FridgeForm>) {
    setForm((current) => ({ ...current, ...value }));
  }

  function addItem() {
    if (!form.name || !form.expiresAt) return;

    const newItem: FridgeItem = {
      id: crypto.randomUUID(),
      name: form.name,
      quantity: Number(form.quantity) || 1,
      unit: form.unit,
      category: form.category,
      expiresAt: form.expiresAt,
    };

    setFridgeItems((current) => [...current, newItem]);
    setForm(initialForm);
    setIsAddOpen(false);
  }

  function removeItem(id: string) {
    setFridgeItems((current) => current.filter((item) => item.id !== id));
  }

  return (
    <div>
      <header className={styles.screenHeader}>
        <div className={styles.screenDate}>FRIDGE</div>
        <h1 className={styles.screenTitle}>冷蔵庫の中身</h1>
      </header>

      <section className={styles.section}>
        <button className={styles.btnPrimary} type="button" onClick={() => setIsAddOpen(true)}>
          + 食材を追加
        </button>
      </section>

      <section className={styles.section}>
        {sortedItems.map((item) => {
          const days = item.expiresAt ? daysUntilExpiry(item.expiresAt) : 999;
          const tone = expiryTone(days);

          return (
            <div className={`${styles.card} ${styles.compactCard}`} key={item.id}>
              <div className={styles.cardRow}>
                <div className={styles.itemIdentity}>
                  <span className={`${pageStyles.expiryDot} ${pageStyles[tone]}`} />
                  <div>
                    <div className={styles.cardTitle}>{item.name}</div>
                    <div className={styles.cardMeta}>
                      {item.quantity}
                      {item.unit} ・ {item.category}
                    </div>
                  </div>
                </div>
                <div className={pageStyles.rowEnd}>
                  <div className={pageStyles.expiryBlock}>
                    <div className={`${pageStyles.expiryText} ${pageStyles[tone]}`}>
                      {item.expiresAt ? expiryLabel(days) : '期限なし'}
                    </div>
                    <div className={pageStyles.dateText}>{item.expiresAt}</div>
                  </div>
                  <button
                    className={styles.iconButton}
                    type="button"
                    aria-label={`${item.name}を削除`}
                    onClick={() => removeItem(item.id)}
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {isAddOpen && (
        <BottomSheet ariaLabel="食材を追加" title="食材を追加" onClose={() => setIsAddOpen(false)}>
          <div className={styles.formStack}>
            <input
              className={styles.input}
              placeholder="食材名（例：鶏もも肉）"
              value={form.name}
              onChange={(event) => updateForm({ name: event.target.value })}
            />
            <div className={styles.formRow}>
              <input
                className={styles.input}
                placeholder="量"
                type="number"
                value={form.quantity}
                onChange={(event) => updateForm({ quantity: event.target.value })}
              />
              <select
                className={styles.input}
                value={form.unit}
                onChange={(event) => updateForm({ unit: event.target.value })}
              >
                {units.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </div>
            <select
              className={styles.input}
              value={form.category}
              onChange={(event) => updateForm({ category: event.target.value })}
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
            <label className={styles.fieldStack}>
              <span className={styles.inputLabel}>賞味期限</span>
              <input
                className={styles.input}
                type="date"
                value={form.expiresAt}
                onChange={(event) => updateForm({ expiresAt: event.target.value })}
              />
            </label>
            <button className={styles.btnPrimary} type="button" onClick={addItem}>
              追加する
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}

export default FridgePage;
