import { sampleShoppingItems } from '../constants/sampleData'

function ShoppingPage() {
  return (
    <>
      <section className="pageHeader">
        <span className="pageEyebrow">買い出しリスト</span>
        <h2 className="pageTitle">足りない食材を買い物用にまとめる</h2>
        <p className="pageLead">
          選んだレシピと冷蔵庫の在庫から不足食材を作る予定です。今はリスト表示の土台です。
        </p>
      </section>

      <section className="panel" aria-labelledby="shopping-list-title">
        <div className="panelHeader">
          <h3 className="panelTitle" id="shopping-list-title">
            今回の買い出し
          </h3>
          <p className="panelDescription">チェック状態は次の段階で保存します。</p>
        </div>
        <div className="panelBody">
          <div className="checkList">
            {sampleShoppingItems.map((item) => (
              <label className="checkItem" key={item.id}>
                <input
                  className="checkBox"
                  type="checkbox"
                  defaultChecked={item.checked}
                />
                <span className="dataName">{item.name}</span>
                <span className="dataMeta">
                  {item.quantity}
                  {item.unit}
                </span>
              </label>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default ShoppingPage
