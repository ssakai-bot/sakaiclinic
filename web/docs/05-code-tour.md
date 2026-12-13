# 5. コードを読んでみる

この章では、**「使った」ボタンを押してから、ホームの在庫の数が変わるまで**を、実際のファイルで順にたどります。
1つの流れを追うと、[02-architecture.md](02-architecture.md) の「4つの層」がどうつながっているかが分かります。

## 5.0 その前に — React の考え方を3つだけ

元のアプリは「データを変えたら、`render()` を呼んで HTML を作り直す」作りでした。
React（新しいアプリの土台）は、考え方が少し違います。

| 考え方 | 意味 | 元のアプリでいうと |
|---|---|---|
| **部品（コンポーネント）** | 画面の一部を作る関数。`function UseSheet() { return <form>…</form> }` | `shUse()` などの、HTML を作る関数 |
| **状態（state）** | 部品が覚えている値。**変わると React が自動で描き直す** | グローバル変数 `S` ＋ `render()` の呼び出し |
| **Context（コンテキスト）** | 離れた部品どうしで同じ値を使う仕組み。`useStore()` で取り出す | どこからでも読めるグローバル変数 `S` |

いちばん大きな違いは、**「描き直しを自分で呼ばない」**ことです。
データ（state）を新しい物に入れ替えると、そのデータを使っている部品だけを React が描き直します。

## 5.1 全体の流れ

```mermaid
sequenceDiagram
  participant U as UseSheet<br/>（components/app/sheets/use-sheet.tsx）
  participant S as StoreProvider<br/>（lib/store/store.tsx）
  participant A as recordUse<br/>（lib/domain/actions.ts）
  participant L as Supabase
  participant V as buildHomeView<br/>（lib/view/home.ts）
  participant H as HomeScreen<br/>（app/(app)/_components/home-screen.tsx）
  U->>S: ① addUse("P-001", 1)
  S->>A: ② recordUse(今のデータ, "P-001", 1, g, ctx)
  A-->>S: ③ 新しいデータ（Move が1つ増えた）
  S->>S: ④ setState（データを入れ替える）
  S->>L: ⑤ 変わったぶんを書き込む
  S-->>H: ⑥ データが変わった
  H->>V: ⑦ buildHomeView(新しいデータ)
  V-->>H: ⑧ 画面用の形（定数以下の一覧など）
  H->>H: ⑨ 描き直す
  U->>U: ⑩ シートを閉じてトースト［取り消す］
```

## 5.2 ① 画面：ボタンが押される

`components/app/sheets/use-sheet.tsx`（短くしたもの）

```tsx
export function UseSheet({ pid }: { pid: string }) {
  const { state, addUse, cancel } = useStore()   // データの置き場所から、データと操作を受け取る
  const { close } = useSheets()                  // シートを閉じる操作
  const [qty, setQty] = React.useState("1")      // 入力中の数（この部品だけの状態）

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const group = addUse(p.id, n)                // ← ここで記録を頼む。戻り値は取り消しに使う番号
    close()
    toast(`${p.name} ${n}${p.unit} 使用を登録しました`, {
      duration: 7000,                            // 7秒（元のアプリと同じ）
      action: { label: "取り消す", onClick: () => cancel(group) },
    })
  }
  return <form onSubmit={submit}>…</form>
}
```

ポイント：

- 画面は**在庫の計算をしていません**。`addUse()` に「P-001 を 1つ」と頼むだけです。
- `addUse()` は「取り消しに使う番号（group）」を返します。トーストの「取り消す」はこの番号を `cancel()` に渡します。

## 5.3 ②〜⑤ データの置き場所：計算を頼み、入れ替えて、保存する

`lib/store/store.tsx`（短くしたもの）

```tsx
const addUse = React.useCallback((pid: string, n: number) => {
  const ctx = context()              // 操作した人・時刻・新しい ID の作り方
  const group = ctx.newId("G")       // 取り消しの単位を先に決める
  setState((s) => recordUse(s, pid, n, group, ctx))   // 計算は domain に任せ、結果に入れ替える
  return group
}, [context])

// データが変わるたびに、Supabase にある内容との違いを書き込む
React.useEffect(() => {
  const prev = synced.current        // Supabase にある内容
  if (!prev || shared !== "ready" || prev === state) return
  synced.current = state
  const payload = diffShared(prev, state)   // 足した物・直した物だけ
  if (!payload) return
  queue.current = queue.current
    .then(() => applyChanges(payload))      // 順番に書き込む
    .catch(async () => { /* 「保存できませんでした」と出して、読み直す */ })
}, [shared, state, applyShared])
```

ポイント：

- `setState(新しいデータ)` で**データを丸ごと入れ替え**ます。React はこれを合図に、データを使う部品を描き直します。
- 保存は「データが変わったら、違いを書き込む」という**決まりを1つ書いておくだけ**です。操作ごとに保存を書く必要はありません。
- 表の列との読み替えは `lib/supabase/shared.ts` にあります（[10-supabase.md](10-supabase.md) §10.4）。ログインを使わないときは、同じ場所で localStorage に保存します。
- **データに項目を足すときは、表（`supabase/` の SQL）と `shared.ts` も直します。**直し忘れると、画面には出ても保存されません。

## 5.4 ②〜③ 在庫の決まり：新しいデータを計算する

`lib/domain/actions.ts`（短くしたもの）

```ts
export function recordUse(s: AppState, pid: string, n: number, group: string, ctx: ActionContext): AppState {
  const { byLot } = totals(s.moves)                              // 今のロットごとの数
  const lots = s.lots.filter((l) => l.pid === pid).sort(byExpiry) // 期限の近い順
  const added: Move[] = []
  let rest = n
  for (const l of lots) {
    const have = byLot.get(l.id) ?? 0
    if (have <= 0 || rest <= 0) continue
    const take = Math.min(have, rest)
    added.push(makeMove(ctx, { pid, lotId: l.id, type: "使用", qty: -take, g: group }))
    rest -= take
  }
  // （在庫より多いときは、残りを最初のロットからマイナスで記録する）
  return { ...s, moves: [...s.moves, ...added] }                // 元のデータは変えず、新しいデータを返す
}
```

ポイント：

- この関数は**画面も保存場所も知りません**。「今のデータ」を受け取って「新しいデータ」を返すだけです。
  こういう関数を**純粋な関数**と呼びます。同じ入力なら、いつでも同じ答えを返します。
- **元のデータを書き換えません**（`{ ...s, moves: [...] }` で新しいかたまりを作る）。
  React は「データが別の物に入れ替わった」ことで変化に気づくので、書き換えてしまうと描き直されません。
- 元のアプリの `doUse()` と同じ決まりです。

## 5.5 ⑦〜⑨ 画面用の形を作り、描き直す

`app/(app)/_components/home-screen.tsx`

```tsx
const { state } = useStore()
const view = React.useMemo(() => buildHomeView(state, new Date(now)), [state, now])
// view.low（定数以下）、view.ordered（発注済み）、view.expiring（期限間近）… を描く
```

`lib/view/home.ts` の `buildHomeView()` は、データから**ホームに出す形**を作ります。

```ts
const { byLot, byProduct } = totals(s.moves)                  // 在庫の数
const openPids = new Set(s.orders.filter(isOpen).map((o) => o.pid))  // まだ届いていない発注がある物品
// → 定数を下回っていて、まだ発注していない物を「定数以下」に …
```

ポイント：

- `useMemo` は「データが変わったときだけ計算し直す」ための仕組みです（関係のない描き直しでは計算しない）。
- 画面（HomeScreen）は `AppState` の中身を直接いじらず、`view` だけを見て描きます。

## 5.6 取り消しはどう動くか

トーストの「取り消す」を押すと、`cancel(group)` → `cancelGroup()`（`lib/domain/actions.ts`）が呼ばれます。

```ts
// group の Move ごとに、逆の数の「取り消し」を足す（記録は消さない）
const added = targets.map((m) =>
  makeMove(ctx, { pid: m.pid, lotId: m.lotId, type: "取り消し", qty: -m.qty, cancelsId: m.id, g: newGroup })
)
```

流れは「使った」とまったく同じです（置き場所が計算を頼む → 入れ替える → 保存 → 描き直し）。

## 5.7 自分で何か変えるときの道しるべ

| やりたいこと | 直す所 |
|---|---|
| 在庫の決まりを変える（例：使う順番） | `lib/domain/actions.ts`、`lib/domain/stock.ts` |
| 画面に出す内容を変える（例：ホームの「定数以下」の条件） | `lib/view/home.ts` など、画面ごとの `lib/view/*.ts` |
| 見た目を変える | その画面の `_components/*.tsx`、共通の部品は `components/app/` |
| データの形に項目を足す | `lib/domain/types.ts` → 使う所（TypeScript が足りない所を教えてくれる）→ `supabase/` の SQL と `lib/supabase/shared.ts`（ここは教えてくれない） |
| 新しい画面を足す | `app/(app)/新しい名前/page.tsx` を作る → `components/app/more-menu.ts` にメニューを足す |
| 新しいシートを足す | `components/app/sheets/` に部品を作る → `sheet-host.tsx` と `sheets-context.ts` に登録 |
| 色・文字の大きさの決まりを変える | `app/globals.css` と [../DESIGN.md](../DESIGN.md) |

### 新しい画面を足す例

```tsx
// app/(app)/report/page.tsx を作るだけで、/report というアドレスの画面になる
import { AppPage } from "@/components/app/app-page"

export default function ReportPage() {
  return <AppPage title="月の報告">…</AppPage>
}
```

## 5.8 直したら確かめること

```bash
cd web
npm run typecheck   # データの形の誤りがないか（TypeScript）
npm run lint        # 書き方の誤り・React の決まり違反がないか（ESLint）
npm run build       # 本番と同じ組み立てができるか
npm run dev         # 実際に画面で操作して確かめる
```

`typecheck` は、たとえば「`Product` に `price` という項目はありません」のような誤りを、**動かす前に**見つけてくれます。
元のアプリでは、動かしてその画面を開くまで気づけなかった種類の誤りです。
