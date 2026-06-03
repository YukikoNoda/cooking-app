import { sampleFridgeItems } from '../constants/sampleData';

function FridgePage() {
  return (
    <>
      <section className="pageHeader">
        <span className="pageEyebrow">冷蔵庫管理</span>
        <h2 className="pageTitle">食材と賞味期限を見渡す</h2>
        <p className="pageLead">
          食材登録と期限管理の土台です。次の段階で追加フォームと保存処理を入れます。
        </p>
      </section>

      <section className="panel" aria-labelledby="fridge-list-title">
        <div className="panelHeader">
          <h3 className="panelTitle" id="fridge-list-title">
            登録済み食材
          </h3>
          <p className="panelDescription">数量と賞味期限を確認します。</p>
        </div>
        <div className="panelBody">
          <div className="dataList">
            {sampleFridgeItems.map((item) => (
              <div className="dataRow" key={item.id}>
                <div>
                  <div className="dataName">{item.name}</div>
                  <div className="dataMeta">
                    {item.quantity}
                    {item.unit}
                  </div>
                </div>
                <span className="tag">{item.expiresAt ?? '期限なし'}</span>
              </div>
            ))}
          </div>
          <button className="primaryButton" type="button">
            食材を追加
          </button>
        </div>
      </section>
    </>
  );
}

export default FridgePage;
