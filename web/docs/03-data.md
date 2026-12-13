# 3. データの形と在庫の数え方

この章では、アプリが**何を、どんな形で覚えているか**を説明します。
形は元のアプリ（`index.html`）の localStorage の中身と**同じ**にしてあります。
決めているのは `lib/domain/types.ts` の1ファイルです。

## 3.1 全体の形（AppState）

アプリのデータは、**1つの大きなかたまり `AppState`** です。その中に、種類ごとの一覧が入っています。

```mermaid
erDiagram
  Category ||--o{ Product : "分類する"
  Wholesaler ||--o{ Product : "いつもの卸"
  Product ||--o{ Lot : "期限ごとのまとまり"
  Lot ||--o{ Move : "出入り"
  Product ||--o{ Move : "出入り"
  Product ||--o{ Order : "発注"
  Wholesaler ||--o{ Order : "発注先"
  Order ||--o{ Move : "納品の入荷"
  User ||--o{ Move : "記録した人"
  User ||--o{ Order : "発注した人"

  Product {
    string id PK "物品ID P-001"
    string name "品名"
    string jan "JANコード"
    string cat FK "分類"
    string wh FK "いつもの卸業者"
    string unit "単位 箱・本"
    number par "定数 null は目安なし"
    number oqd "通常の発注数"
    object quote "卸業者ごとの見積単価"
    boolean track "使用期限を管理するか"
    boolean active "使っているか"
    string img "写真"
  }
  Lot {
    string id PK
    string pid FK "物品"
    string exp "使用期限 null は期限なし"
  }
  Move {
    string id PK
    string at "日時"
    string user FK "記録した人"
    string pid FK "物品"
    string lotId FK "ロット"
    string type "使用 入荷 棚卸し調整 取り消し"
    number qty "増えたら正 減ったら負"
    string g "1回の操作のまとまり"
    string cancelsId "取り消した記録"
    string orderId FK "納品なら発注"
  }
  Order {
    string id PK
    string pid FK "物品"
    string wid FK "卸業者"
    number qty "発注数"
    number rec "届いた数"
    string status "発注済み 一部納品 納品済み 取り消し"
    string note "メモ"
  }
  User {
    string id PK
    string name "名前"
    string role "staff buyer admin"
    boolean active "使えるか"
  }
  Category {
    string id PK
    string name "分類の名前"
    number sort "並び順"
  }
  Wholesaler {
    string id PK
    string name "卸業者の名前"
    boolean active "使っているか"
  }
```

| 一覧 | 何か | 例のデータの件数 |
|---|---|---|
| `products` | 物品（医療材料・消耗品）の台帳 | 200 |
| `lots` | 物品ごと・使用期限ごとのまとまり | 86 |
| `moves` | 在庫の出入りの記録 | 89 |
| `orders` | 発注 | 8 |
| `categories` | 分類（注射・点滴、採血・検査 …） | 7 |
| `wholesalers` | 卸業者（アルフレッサ・メディセオ・スズケン） | 3 |
| `users` | 使う人 | 4 |
| `settings` | 設定（期限間近の日数・QR のアドレス） | — |

ほかに、見積の名前（`quoteName`）、見積依頼を出力した日時（`lastExport`）、見積の取り込みの記録（`quoteLog`）、納品書の番号と物品の対応（`noteCodes`）、購入の記録（`purchases`）があります。
件数の列は例のデータのもので、Supabase の中身はこれとは違います。

## 3.2 在庫の数は「書き換えない」— 出入りの記録を積み上げる

これがこのアプリで**いちばん大事な考え方**です（元のアプリと同じです）。

ふつうに考えると、「在庫 5箱」と書いておいて、使ったら「4箱」に書き換えればよさそうです。
しかしこのアプリは、**在庫の数そのものはどこにも書いていません**。
代わりに、**出入りの記録（Move）を消さずに積み上げ**、必要なときに足し算して今の数を出します。

### 例：シリンジ 20ml（P-001）の1週間

| 日時 | 種類（type） | 数（qty） | 記録した人 | この時点の在庫（足し算） |
|---|---|---|---|---|
| 12/1 9:00 | 入荷 | +5 | 在庫担当 | 5 |
| 12/2 10:15 | 使用 | −1 | 看護師 | 4 |
| 12/2 10:16 | 使用 | −1 | 看護師 | 3 |
| 12/2 10:17 | 取り消し（10:16 の分） | +1 | 看護師 | 4 |
| 12/5 17:00 | 棚卸し調整（数えたら3箱） | −1 | 在庫担当 | 3 |

**今の在庫 ＝ 5 − 1 − 1 + 1 − 1 ＝ 3箱**

計算しているのは `lib/domain/stock.ts` の `totals()` です。全部の Move を1回なめて、物品ごと・ロットごとに足しています。

```ts
// lib/domain/stock.ts（短くしたもの）
for (const m of moves) {
  byLot.set(m.lotId, (byLot.get(m.lotId) ?? 0) + m.qty)       // ロットごとの数
  byProduct.set(m.pid, (byProduct.get(m.pid) ?? 0) + m.qty)   // 物品ごとの数
}
```

### この形のよいところ

- **だれが・いつ・何をしたかが全部残る** → 履歴の画面は、この記録を並べるだけで作れる
- **取り消しが安全** → 記録を消さず、逆の数（+1）を足すだけ。取り消したこと自体も記録に残る
- **数が合わないときに原因を追える** → 棚卸しのずれも「棚卸し調整」として残る
- **複数の端末で同時に記録しても、ぶつかりにくい** → 「書き換え」ではなく「足す」だけなので（Supabase で共有するときに効いている。[10-supabase.md](10-supabase.md)）

> 会計の「仕訳帳」と同じ考え方です。残高を書き換えるのではなく、入出金の記録を積み上げて残高を出します。

## 3.3 ロット — 使用期限ごとのまとまり

**ロット（Lot）** は、**同じ物品・同じ使用期限の在庫のまとまり**です。
たとえば「消毒綿 期限 2027/3/31 が 2箱」「同じ消毒綿 期限 2027/6/30 が 3箱」なら、ロットは2つです。

- 期限を管理しない物品（`track: false`）は、期限なし（`exp: null`）のロット1つにまとめます。
- 出入りの記録（Move）は、必ずどれかのロットにひも付きます。

### 「使った」はどのロットから減らすか

`lib/domain/actions.ts` の `recordUse()` は、**使用期限の近いロットから順に**減らします（期限なしは最後）。

```mermaid
flowchart LR
  USE["2箱 使った"] --> A{"期限 2027/3/31<br/>のロット：1箱"}
  A -- "1箱 減らす" --> B{"期限 2027/6/30<br/>のロット：3箱"}
  B -- "残り1箱 減らす" --> DONE["Move が2つ記録される<br/>−1（3/31）と −1（6/30）<br/>同じ g（操作のまとまり）"]
```

アプリの数より多く使ったとき（棚の数とアプリの数がずれているとき）は、**止めずに**マイナスとして記録します。
現場の作業を止めないためで、ずれはあとで棚卸しで直します（元のアプリと同じ決まり）。

## 3.4 「1回の操作」のまとまり（g）と取り消し

上の例のように、1回の「使った」で Move が2つになることがあります。
そこで、**1回の操作で作った Move には同じ番号 `g`（グループ）を付けます**。
取り消しはこの `g` 単位で行います（`cancelGroup()`）。

```mermaid
sequenceDiagram
  participant N as 看護師
  participant A as アプリ
  N->>A: 2箱 使った
  A->>A: Move −1（3/31）g=G-1<br/>Move −1（6/30）g=G-1
  A-->>N: トースト「2箱 使いました」［取り消す］（7秒）
  N->>A: 取り消す（G-1）
  A->>A: Move +1（3/31）取り消し cancelsId=…<br/>Move +1（6/30）取り消し cancelsId=…
  A-->>N: 在庫は元どおり。記録は4つとも残る
```

- 取り消しの Move には、何を取り消したか（`cancelsId`）を入れます。同じ記録を2回取り消さないためです。
- 入荷（納品）を取り消したときは、発注の「届いた数」も元に戻します。

## 3.5 発注の状態

発注（Order）は、**届いた数（rec）と発注数（qty）を比べて状態が決まります**（`syncOrder()`）。

```mermaid
stateDiagram-v2
  state "発注済み" as ordered
  state "一部納品" as partial
  state "納品済み" as done
  state "取り消し" as cancelled
  [*] --> ordered: 発注する
  ordered --> partial: 一部が届いた
  ordered --> done: 全部届いた
  partial --> done: 残りが届いた
  partial --> ordered: 納品を取り消した（届いた数が0に）
  done --> partial: 納品の一部を取り消した
  ordered --> cancelled: 発注を取り消す
  partial --> cancelled: 発注を取り消す
  done --> [*]
  cancelled --> [*]
```

- 「発注済み」「一部納品」が**まだ届いていない発注**（`isOpen()`）です。ホームの「発注済み」に出ます。
- 元のアプリと同じく、「発注依頼」と「発注」を分けず、**記録した時点で発注済み**にしています。
  （卸業者への注文はアプリの外で行い、そのあとアプリに記録する流れです。注文文は「発注リスト」でコピーできます。）

## 3.6 在庫の状態（少ない・足りている …）

物品の状態は、次の順に判定します（`lib/domain/stock.ts` の `stockState()`）。

```mermaid
flowchart TB
  S["物品"] --> Q1{"まだ届いていない<br/>発注がある？"}
  Q1 -- "はい" --> REQ["発注中"]
  Q1 -- "いいえ" --> Q2{"定数（par）が<br/>決まっている？"}
  Q2 -- "いいえ" --> NONE["目安なし"]
  Q2 -- "はい" --> Q3{"在庫 < 定数？"}
  Q3 -- "はい" --> LOW["少ない"]
  Q3 -- "いいえ" --> OK["足りている"]
```

ホームの「定数以下」は、「少ない」のうち、まだ発注していない物です。

## 3.7 ID（番号）の付け方

| 種類 | 形 | 例 | 作る所 |
|---|---|---|---|
| 物品 | `P-` ＋ 3けた | `P-208` | いまある一番大きい番号の次（`nextProductId()`） |
| 出入り・ロット・発注・操作のまとまり | 頭文字 ＋ 時刻 ＋ 通し番号 | `M-mi9x2k1` | `lib/store/store.tsx` の `newId()` |

元のデータの ID（`M12` など）と重ならないよう、新しい ID には時刻（36進数）を混ぜています。
別の端末と同じ番号にならないよう、乱数も足しています。

## 3.8 保存の形

### ログインして使うとき（今の形）

データは Supabase の表にあります。アプリの中の形（`AppState`）は変えず、`lib/supabase/shared.ts` で表の列と読み替えます。

| `AppState` | Supabase の表 |
|---|---|
| `products`（`quote`・`fav` を除く） | `products` |
| `products[].quote` | `product_quotes` |
| `products[].fav` | `favorites`（人ごと） |
| `lots` `orders` `moves` | 同じ名前の表 |
| `categories` `wholesalers` | 同じ名前の表 |
| `users` | `staff` |
| `settings`・`quoteName` | `settings` |
| `lastExport` `quoteLog` `noteCodes` `purchases` | `export_marks` `quote_logs` `note_codes` `purchases` |

### ログインを使わないとき（公開鍵が空）

localStorage に、次の形で1つのかたまりとして保存します（`lib/store/store.tsx`）。

```json
{
  "v": 1,
  "userId": "u1",
  "state": { "settings": {…}, "users": […], "products": […], "lots": […], "moves": […], "orders": […] }
}
```

- 保存する場所の名前（キー）は `saito-zaiko-web`。元のアプリ（`saito-zaiko-proto-v2`）とは別なので、**同じブラウザで両方を開いてもデータは混ざりません**。
- `v` は形の版です。形を変えたら番号を上げ、古い形は読まずに例のデータから始めます（読み違いで壊れたデータを使わないため）。
- 物品の写真をアプリで撮り直すと、写真は文字（data URL）にして同じ所に入ります（ログインして使うときは `products.img`）。localStorage では容量（数 MB）を超えることがあり、そのときは**保存をあきらめ、画面はそのまま使えます**。写真を Supabase Storage に移すのはこれからです（[07-roadmap.md](07-roadmap.md)）。

## 3.9 例のデータ

| ファイル | 中身 |
|---|---|
| `lib/demo/demo-state.json` | 元のアプリの `seed()` をそのまま実行した結果（2026-12-05 時点）に、確認用の例を少し足した物（期限が近いロット、一部納品の発注など） |
| `lib/demo/state.ts` | 上の JSON を読み、お気に入りを3品入れて、最初のデータ（`demoState`）にする |
| `lib/demo/purchase-history.json` | 購入の統計に使う購入の記録（今の発注管理の Excel の購入履歴から） |

ログインして使うときの例のデータの役目は、**空の台帳に最初の中身を入れること**だけです（[10-supabase.md](10-supabase.md) §10.7）。
日時は作った時点からの相対の値なので、日がたつと「あと○日」はずれていきます。
ログインを使わないときは、「その他 > 例のデータに戻す」（管理者）で最初の状態に戻せます。
