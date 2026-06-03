import { useMemo, useState } from 'react';
import {
  sampleFridgeItems,
  sampleMealPlans,
  sampleRecipes,
  sampleShoppingItems,
} from '../constants/sampleData';
import type { AppData } from '../types/domain';
import type { DataPageProps } from '../types/pageProps';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;

  return (
    Array.isArray(value.fridgeItems) &&
    Array.isArray(value.mealPlans) &&
    Array.isArray(value.recipes) &&
    Array.isArray(value.shoppingItems)
  );
}

function createFileName() {
  const today = new Date().toISOString().slice(0, 10);
  return `my-cooking-backup-${today}.json`;
}

// ============================================
// DataPage: localStorageデータの退避と復元
//
// 処理の流れ:
//   1. 現在のアプリデータをJSONとして表示する
//   2. JSONをコピーまたはファイルとして保存する
//   3. 貼り付けたJSONを検証して各状態へ反映する
//
// 注意:
// GAS移行前のバックアップ用。インポートは最低限の形だけ検証し、壊れたJSONで上書きしない。
// ============================================
function DataPage({
  appData,
  setFridgeItems,
  setMealPlans,
  setRecipes,
  setShoppingItems,
}: DataPageProps) {
  const [importText, setImportText] = useState('');
  const [status, setStatus] = useState('');

  const exportText = useMemo(() => JSON.stringify(appData, null, 2), [appData]);

  function applyData(nextData: AppData) {
    setFridgeItems(nextData.fridgeItems);
    setMealPlans(nextData.mealPlans);
    setRecipes(nextData.recipes);
    setShoppingItems(nextData.shoppingItems);
  }

  async function copyExportText() {
    try {
      await navigator.clipboard.writeText(exportText);
      setStatus('現在のデータをコピーしました');
    } catch {
      setStatus('コピーできませんでした');
    }
  }

  function downloadExportText() {
    const blob = new Blob([exportText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = createFileName();
    link.click();
    URL.revokeObjectURL(url);
    setStatus('バックアップファイルを作成しました');
  }

  function importData() {
    try {
      const parsedValue = JSON.parse(importText) as unknown;

      if (!isAppData(parsedValue)) {
        setStatus('取り込める形式ではありません');
        return;
      }

      applyData(parsedValue);
      setImportText('');
      setStatus('データを取り込みました');
    } catch {
      setStatus('JSONを読み取れませんでした');
    }
  }

  function resetData() {
    const confirmed = window.confirm('現在の保存データを初期サンプルに戻しますか？');
    if (!confirmed) return;

    applyData({
      fridgeItems: sampleFridgeItems,
      mealPlans: sampleMealPlans,
      recipes: sampleRecipes,
      shoppingItems: sampleShoppingItems,
    });
    setStatus('初期サンプルに戻しました');
  }

  return (
    <div>
      <header className="screenHeader">
        <div className="screenDate">DATA</div>
        <h1 className="screenTitle">データ管理</h1>
      </header>

      <section className="section">
        <div className="noticeCard softNotice">
          <div className="noticeLabel">GAS移行前のバックアップ</div>
          <p className="noticeText">
            今はこの端末のlocalStorageに保存しています。GASへ移す前に、JSONで退避できます。
          </p>
        </div>
      </section>

      <section className="section">
        <div className="sectionHeaderRow">
          <div className="sectionLabel flush">エクスポート</div>
          <button className="btnGhost" type="button" onClick={copyExportText}>
            コピー
          </button>
        </div>
        <pre className="sharePreview dataPreview">{exportText}</pre>
        <button className="btnPrimary dataAction" type="button" onClick={downloadExportText}>
          JSONファイルを保存
        </button>
      </section>

      <section className="section">
        <div className="sectionLabel">インポート</div>
        <textarea
          className="input textarea dataTextarea"
          placeholder="バックアップJSONを貼り付け"
          value={importText}
          onChange={(event) => setImportText(event.target.value)}
        />
        <button className="btnPrimary dataAction" type="button" onClick={importData}>
          貼り付けたJSONを取り込む
        </button>
      </section>

      <section className="section">
        <button className="dangerButton" type="button" onClick={resetData}>
          初期サンプルに戻す
        </button>
        {status && <p className="copyStatus">{status}</p>}
      </section>
    </div>
  );
}

export default DataPage;
