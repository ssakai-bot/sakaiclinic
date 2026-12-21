# 6. 元のアプリとの対応表

`index.html` の関数が、新しいアプリの**どのファイルに移ったか**の一覧です。
新しいアプリのコードのコメントにも「元のアプリの ○○ と同じ」と書いてあるので、`○○` で検索すると見つかります。

```bash
# 例：元の doUse を移した所を探す
grep -rn "doUse" web/lib web/components web/app
```

## 6.1 地図 — 1つのファイルが、どこに分かれたか

```mermaid
flowchart LR
  subgraph Z["index.html"]
    Z1["データ<br/>seed・load・save"]
    Z2["在庫の計算<br/>agg・pstate・doUse<br/>doReceive・cancelGroup"]
    Z3["画面を作る<br/>vHome・vStock・vHist<br/>vAdmin・vStats …"]
    Z4["シート<br/>shDetail・shUse・shReq<br/>shRecv・shExp …"]
    Z5["CSV・QR<br/>quoteRows・parseCsv<br/>planQuote・qrSvg・scanHit"]
  end
  subgraph W["web/"]
    W1["lib/demo/<br/>lib/store/store.tsx"]
    W2["lib/domain/<br/>stock.ts・actions.ts"]
    W3["lib/view/（画面用の形）<br/>＋ app/（画面）"]
    W4["components/app/sheets/"]
    W5["lib/domain/quote.ts・qr.ts<br/>components/app/qr-*.tsx"]
  end
  Z1 --> W1
  Z2 --> W2
  Z3 --> W3
  Z4 --> W4
  Z5 --> W5
```

元のアプリでは、1つの関数が「計算」と「HTML 作り」を両方していることがよくありました（例：`vStats` は統計の計算と表の HTML を作る）。
新しいアプリでは、**計算は `lib/view/` か `lib/domain/`、HTML（見た目）は `app/` か `components/`** に分けています。

## 6.2 データ・保存

| 元の関数 | 何をしていたか | 新しい場所 | 補足 |
|---|---|---|---|
| `seed` `mkProduct` `syncMaster` | 例のデータ・物品の台帳を作る | `lib/demo/demo-state.json`・`lib/demo/state.ts` | `seed()` を実行した**結果**を JSON にして持つ（関数そのものは移していない） |
| `load` `save` | localStorage を読む・書く | `lib/supabase/shared.ts` の `loadShared()`・`applyChanges()`（呼ぶのは `lib/store/store.tsx`） | ログインを使わないときだけ `loadSaved()` と localStorage（キー `saito-zaiko-web`） |
| グローバル変数 `S` | 今のデータ | `lib/store/store.tsx` の `state`（`useStore()` で読む） | |
| グローバル変数 `U` | 画面の状態（選んだタブ・検索の文字など） | 各画面の部品の中の `React.useState` | 画面ごとに持つ |

## 6.3 在庫の計算・操作

| 元の関数 | 新しい場所 | 補足 |
|---|---|---|
| `agg` | `lib/domain/stock.ts` の `totals()` | 出入りを足して、物品ごと・ロットごとの数 |
| `pstate` | `lib/domain/stock.ts` の `stockState()` | 発注中 → 目安なし → 少ない → 足りている |
| `openOrders` | `lib/domain/stock.ts` の `isOpen()` | 発注済み・一部納品 |
| `getLot` `addMove` | `lib/domain/actions.ts` の中（ロットを探す・作る、`makeMove()`） | |
| `doUse` | `lib/domain/actions.ts` の `recordUse()` | 期限の近いロットから減らす |
| `doReceive` | `lib/domain/actions.ts` の `recordReceive()` | 同じ期限のロットに足す。発注の届いた数も増やす |
| `syncOrder` | `lib/domain/actions.ts` の `syncOrder()` | 届いた数で状態を決め直す |
| `cancelGroup` | `lib/domain/actions.ts` の `cancelGroup()` | 逆の数の「取り消し」を足す |
| `cancelOrder` | `lib/domain/actions.ts` の `cancelOrder()` | |
| `expSave`（`shExp` の中） | `lib/domain/actions.ts` の `expiryOps()`・`recordExpiryOps()` | 「棚卸し調整」（メモ：期限の登録） |
| `stChanges` `stEntered` | `lib/view/stocktake.ts` の `stocktakeChanges()`・`isCounted()` | 確定は `lib/domain/actions.ts` の `recordStocktake()` |
| `commitProd` | `lib/domain/master.ts` の `saveProduct()` | 物品の追加・編集 |
| `isSimple` | `lib/domain/simple.ts` の `isSimple()`・画面では `useSimple()`（`lib/store/store.tsx`） | シンプル表示。設定に項目が無いときもオン |
| `reqDefault` | `lib/domain/actions.ts` の `defaultOrderQty()` | シンプル表示では定数を見ず、通常の発注数 |
| `expDone` | `lib/domain/actions.ts` の `recordUsedUp()`（ストアの `addUsedUp()`） | 期限間近の「なくなった」。「棚卸し調整」（メモ：使い切り（期限））なので取り消せる |
| 管理の各保存 | `lib/domain/master.ts` の `patch*`・`add*` | 分類・卸業者・使う人・設定 |

## 6.4 画面

| 元の関数 | 元の画面 | 新しい場所 |
|---|---|---|
| `render` | 画面全体を作り直す | なし（React が、データが変わった部品だけを描き直す） |
| `homeData` `vHome` | ホーム | `lib/view/home.ts` の `buildHomeView()`・`app/(app)/_components/home-screen.tsx` |
| `orderGroups` `orderRowSimple` | 発注済みのカード | `lib/view/home.ts`・`components/app/order-lists.tsx` |
| `vProducts` `searchBlock` `plistBlock` `fillPList` | 物品（タブ） | ホームの検索欄と分類の札に入れた（`home-search.tsx`・`home-screen.tsx`）。独立した画面にするかは未定（[../DESIGN.md](../DESIGN.md) §6 の段階3） |
| `vOrders` | 発注（タブ） | ホームの「発注済み」のまとめ。納品済みは物品の詳細と履歴。独立した画面にするかは未定（同上） |
| `vMore` `backBar` | その他 | `app/(app)/more/`・上の帯のメニュー（`components/app/app-header.tsx`・`more-menu.ts`） |
| `vStock` `updStBar` | 棚卸し | `lib/view/stocktake.ts`・`app/(app)/stocktake/` |
| `histEntries` `vHist` | 履歴 | `lib/view/history.ts`・`app/(app)/history/` |
| `vAdmin` | 管理 | `lib/view/admin.ts`・`app/(app)/admin/`（タブごとにファイルを分けた） |
| `histCalc` `vStats` | 購入の統計 | `lib/view/stats.ts`・`app/(app)/admin/_components/admin-stats.tsx` |
| `quoteRows` `vExport` `downloadCsv` | 見積依頼データの出力 | `lib/domain/quote.ts`・`app/(app)/admin/_components/admin-export.tsx`（管理のタブ） |
| `parseCsv` `readText` `readQuoteFiles` `planQuote` `vImport` `loadImport` | 見積の取り込み | `lib/domain/quote.ts`・`app/(app)/admin/_components/admin-import.tsx`（管理のタブ） |
| `qrSvg` `vQr` | QRラベルの印刷 | `components/app/qr-svg.tsx`・`app/(app)/qr/` |
| `vFav` | よく注文 | `lib/view/catalog.ts` の `buildFavorites()`・`app/(app)/fav/` |
| `vByWh` | 卸ごとの商品 | `lib/view/catalog.ts` の `buildByWholesaler()`・`app/(app)/by-wholesaler/`（卸の切り替えは `ToggleGroup` を等分の帯にした） |
| `thumb` | 物品の写真 | `components/app/product-thumb.tsx` |
| `toast` | お知らせ | `sonner` の `toast()`（決まりは [../DESIGN.md](../DESIGN.md) §4.1） |

## 6.5 シート

| 元の関数 | シート | 新しい場所（`components/app/sheets/`） |
|---|---|---|
| `openSheet` `hideSheet` `closeSheet` | シートを開く・閉じる | `sheet-host.tsx`（出す場所）・`sheets-context.ts`（`useSheets()`） |
| `shConfirm` | 確認の窓 | `useSheets().confirm()`（`sheet-host.tsx`） |
| `shDetail` | 物品の詳細 | `detail-sheet.tsx` ＋ `lib/view/product.ts` の `buildProductDetail()` |
| `shUse` `updStockAfter` | 使用の登録 | `use-sheet.tsx` ＋ `sheet-product.tsx`（「いま → 使用後」） |
| `shReq` `reqPriceText` `updReqPrice` | 発注 | `order-sheet.tsx` ＋ `lib/view/product.ts` の `buildOrderForm()` |
| `shRecv` | 納品・入荷の登録 | `receive-sheet.tsx` ＋ `buildReceiveForm()` |
| `shPickRecv` | どれが届きましたか（発注を選ぶ） | なし。ホームの発注済みのカードの行ごとに「納品登録」ボタンを置いたので、選ぶ手間がなくなった |
| `shPickProd` | 物品を選ぶ（発注によらない入荷） | `pick-product-sheet.tsx` |
| `shCopy` | 発注リスト | `order-list-sheet.tsx` ＋ `buildOrderListText()` |
| `shExp` | 使用期限の登録 | `expiry-sheet.tsx` ＋ `buildExpiryForm()` |
| `shEditProd` `loadPhoto` | 物品の編集 | `product-edit-sheet.tsx` |
| `shUsers` | 使う人の切り替え | `users-sheet.tsx`（ログインを使わないときだけ。ログインは `components/app/auth-gate.tsx`） |

## 6.6 QR

| 元の関数 | 新しい場所 | 補足 |
|---|---|---|
| `qrToId` | `lib/domain/qr.ts` の `qrToId()` | アドレスの形（`?use=P-001`）と古い形（`SAITO-ZAIKO:P-001`）の両方を読む |
| `scanOpen` `scanClose` `scanHit` `scanMsg` `scanLogRender` | `components/app/qr-scanner.tsx` | BarcodeDetector があれば使い、なければ jsQR |
| 起動時の `?use=` の処理 | `components/app/qr-use-handler.tsx` ＋ `sheets/used-by-qr-sheet.tsx` | 保存したデータを読み終えてから記録する |

## 6.7 新しいアプリで足した物

元のアプリにはなく、新しいアプリで足した物です。

| 足した物 | 場所 | 理由 |
|---|---|---|
| データの形の定義（型） | `lib/domain/types.ts` | 書いた時点で形の誤りを見つける |
| 日本時間の日付の計算 | `lib/domain/dates.ts` | サーバー（UTC）で描いても日付がずれない |
| 役割によるページの守り | `components/app/role-gate.tsx` | アドレスを直接開いたときのため |
| 見た目の決まりの確認ページ | `app/design-system/` | 色・部品の見え方を1ページで確かめる |
| PC・タブレットの形 | `components/app/sidebar-layout.tsx` など | 広い画面で使いやすく |
