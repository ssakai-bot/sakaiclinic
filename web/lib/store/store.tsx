"use client"

// データの置き場所。「使った」などの操作で中身が変わる。
// ログインしているときは、全部（物品・発注・入荷・出入り・設定・使う人）を Supabase で全員と共有する（lib/supabase/shared.ts）。
// この端末に残すのは、ログインの状態と画面の明るさだけ。
// ログインを使わないとき（公開鍵が空）は今までどおり、例のデータから始めてこの端末の localStorage に保存する。
// 画面は useStore を使うだけなので、置き場所を変えるときはこのファイルの中だけを直す
import * as React from "react"
import { toast } from "sonner"

import { useAuth } from "@/components/app/auth-gate"
import { MasterStatus } from "@/components/app/master-status"

import {
  addToCart,
  cancelGroup,
  cancelOrder,
  editCartItem,
  placeCart,
  removeFromCart,
  recordExpiryOps,
  recordReceive,
  recordUse,
  recordUsedUp,
  toggleFavorite,
  recordStocktake,
  type ActionContext,
  type ExpiryOp,
  type StocktakeChange,
} from "@/lib/domain/actions"
import { saveProduct as saveProductTo, type ProductFields } from "@/lib/domain/master"
import { isSimple } from "@/lib/domain/simple"
import type { AppState, User } from "@/lib/domain/types"
import { PHOTO_IDS } from "@/lib/demo/photo-ids"
import { demoCurrentUserId, demoState } from "@/lib/demo/state"
import { LOGIN_ENABLED } from "@/lib/supabase/config"
import { applyChanges, diffShared, importMaster, importPurchases, loadShared, watchShared } from "@/lib/supabase/shared"

interface Store {
  state: AppState
  /** いま使っている人 */
  me: User
  /** 使った分を記録する。戻り値は取り消しに使う操作の番号（名前を use にしないのは、React の use フックと見分けるため） */
  addUse: (pid: string, n: number) => string
  /** 一度の操作を取り消す */
  cancel: (group: string) => void
  /** カゴに入れる（同じ物がカゴにあれば数が増える）。qty が負なら引く（「取り消す」） */
  addToCart: (o: { pid: string; wid: string; qty: number; note: string }) => void
  /** カゴの中の数・卸業者・メモを直す */
  editCart: (pid: string, fields: { wid?: string; qty?: number; note?: string }) => void
  /** カゴから外す */
  removeFromCart: (pid: string) => void
  /** カゴの物を発注にする（午前・午後の発注。在庫担当・管理者） */
  /** 戻り値は、この回の発注の時刻（発注文をこの回の分だけにするのに使う） */
  placeCart: (pids: string[]) => string
  /** 発注を取り消す */
  cancelOrder: (orderId: string) => void
  /** 届いた分を記録する（発注から届いたときは orderId）。戻り値は取り消しに使う操作の番号 */
  addReceive: (r: { pid: string; n: number; exp: string | null; orderId: string | null }) => string
  /** 使用期限の登録（棚卸し調整として記録）。戻り値は取り消しに使う操作の番号 */
  addExpiryEdit: (pid: string, ops: ExpiryOp[]) => string
  /** 期限間近の物を使い切った（その期限の残りを0にする）。戻り値は取り消しに使う操作の番号 */
  addUsedUp: (lotId: string) => string
  /** お気に入りに入れる・外す */
  toggleFav: (pid: string) => void
  /** 使う人を切り替える（ログインを使わないときだけ。ログインしているときは本人のまま） */
  setUser: (userId: string) => void
  /** 例のデータに戻す（この画面で登録した内容を消す。使っている人はそのまま） */
  reset: () => void
  /** 棚卸しを確定する（ずれを「棚卸し調整」として物品ごとに記録）。戻り値は記録した物品の数 */
  addStocktake: (changes: StocktakeChange[]) => number
  /** 物品を保存する（id が null なら追加）。戻り値は物品の ID */
  saveProduct: (r: { id: string | null; newId: string; fields: ProductFields; photo: string | null }) => string
  /**
   * マスタ（物品の使う・使わない、分類・卸業者・使う人・設定、見積）を直す。
   * 中身の計算は lib/domain/master.ts の関数を渡す。newId は分類・使う人を足すときの ID
   */
  edit: (recipe: (s: AppState, newId: (prefix: string) => string) => AppState) => void
  /** この端末に保存した中身を読み終えたか（読む前に記録すると、読んだ中身で消えてしまう） */
  loaded: boolean
}

/** 保存する場所の名前。形を変えたら番号を上げる（古い保存は読まずに例のデータから始める） */
const STORAGE_KEY = "saito-zaiko-web"
const STORAGE_VERSION = 1
/** 例のデータの「使う・使わない」の版。直したら上げる */
const DEMO_REV = 14
/** DEMO_REV 9 で規格・JAN を直した物品。保存済みの端末にも一度だけ反映する */
const RESPEC_IDS: ReadonlySet<string> = new Set(["P-047", "P-132", "P-133", "P-210"])
/** DEMO_REV 3 で名前を表（発注先リスト）に合わせた物品。保存済みの端末にも一度だけ反映する */
const RENAMED_IDS: ReadonlySet<string> = new Set(["P-003", "P-009", "P-047", "P-052", "P-057", "P-058", "P-104", "P-210"])

interface Saved {
  v: number
  rev?: number
  state: AppState
  userId: string
}

function loadSaved(): Saved | null {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    if (!text) return null
    const saved = JSON.parse(text) as Saved
    return saved?.v === STORAGE_VERSION && saved.state ? saved : null
  } catch {
    return null
  }
}

const StoreContext = React.createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<AppState>(demoState)
  // いま使っている人。サーバーで描くときも最初は同じ人（demoCurrentUserId）なので、描いた中身がずれない
  const [userId, setUserId] = React.useState(demoCurrentUserId)
  // 記録に残す「操作した人」。関数を作り直さずに最新の人を読むため ref にも持つ
  const userRef = React.useRef(userId)
  // 新しい ID の通し番号。元のデータの ID（M12 など）と重ならないよう、時刻を混ぜる
  const seq = React.useRef(0)
  // 保存した中身を読み終えたか。読む前に書くと、保存した中身を例のデータで上書きしてしまう
  const [loaded, setLoaded] = React.useState(false)

  // ここから、ログインしているときのデータの共有
  const { account } = useAuth()
  const accountId = account?.id
  const accountRole = account?.role
  const [shared, setShared] = React.useState<"loading" | "empty" | "error" | "ready">("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [importing, setImporting] = React.useState(false)
  // Supabase にある内容。state がこれと変わったら、変わったぶんを書き込む
  const synced = React.useRef<AppState | null>(null)
  // 書き込みは順番に（前の書き込みが終わってから次を送る）
  const queue = React.useRef<Promise<void>>(Promise.resolve())
  const writes = React.useRef(0)

  const applyShared = React.useCallback((next: AppState) => {
    synced.current = next
    setState(next)
    setShared("ready")
  }, [])

  React.useEffect(() => {
    if (!accountId) return
    let stale = false
    void (async () => {
      try {
        let next = await loadShared()
        if (stale) return
        if (!next.products.length) {
          setShared("empty")
          return
        }
        if (accountRole === "admin" && !next.purchases) {
          // 入れられなくても、アプリに入っている購入履歴で統計は出る
          await importPurchases().catch(() => {})
          next = await loadShared()
        }
        if (!stale) applyShared(next)
      } catch {
        if (!stale) setShared("error")
      }
    })()
    return () => {
      stale = true
    }
  }, [accountId, accountRole, attempt, applyShared])

  React.useEffect(() => {
    const prev = synced.current
    if (!prev || shared !== "ready" || prev === state) return
    synced.current = state
    const payload = diffShared(prev, state)
    if (!payload) return
    writes.current += 1
    queue.current = queue.current
      .then(() => applyChanges(payload))
      .catch(async () => {
        toast.error("保存できませんでした", { description: "通信と権限を確認してください。最新の内容に戻します。" })
        // 画面と Supabase が食い違ったままにしないよう、読み直す
        await loadShared().then(applyShared, () => setShared("error"))
      })
  }, [shared, state, applyShared])

  // ほかの端末で変わったら読み直す。自分の書き込みが残っているときは、終わってから
  React.useEffect(() => {
    if (shared !== "ready") return
    let timer: ReturnType<typeof setTimeout> | undefined
    const refresh = async () => {
      const before = writes.current
      await queue.current
      const next = await loadShared().catch(() => null)
      // 読んでいるあいだに自分が書いたら捨てる（その書き込みの知らせで、もう一度読む）
      if (next && before === writes.current) applyShared(next)
    }
    const stop = watchShared(() => {
      clearTimeout(timer)
      timer = setTimeout(() => void refresh(), 400)
    })
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [shared, applyShared])

  const importToRemote = async () => {
    setImporting(true)
    try {
      await importMaster(demoState)
      setShared("loading")
      setAttempt((n) => n + 1)
    } catch {
      toast.error("台帳に入れられませんでした", { description: "通信を確認して、もう一度お試しください。" })
    }
    setImporting(false)
  }

  // 開いたときに、この端末に保存した中身を読む。サーバーで描いた最初の画面（例のデータ）と食い違わないよう、
  // 描いたあと（effect）で読み込む。読み込みは外の保存場所との同期なので、ここで state を入れ替える
  React.useEffect(() => {
    const saved = LOGIN_ENABLED ? null : loadSaved()
    if (saved) {
      /* eslint-disable react-hooks/set-state-in-effect -- 外の保存場所（localStorage）から一度だけ読み込む */
      // あとから足した写真（public/img）を、保存済みの物品にも出す。物品の写真が空のときだけ入れる（自分で撮った写真は上書きしない）
      // 例のデータの「使う・使わない」を直したときは DEMO_REV を上げる。その1回だけ、保存済みの端末にも反映する
      const applyActive = saved.rev !== DEMO_REV
      const demoActive = new Map(demoState.products.map((p) => [p.id, p.active]))
      const demoTrack = new Map(demoState.products.map((p) => [p.id, p.track]))
      const demoName = new Map(demoState.products.map((p) => [p.id, p.name]))
      const demoById = new Map(demoState.products.map((p) => [p.id, p]))
      setState({
        ...saved.state,
        products: saved.state.products.map((p) => {
          let q = !p.img && PHOTO_IDS.has(p.id) ? { ...p, img: `img/${p.id}.jpg` } : p
          if (applyActive && demoActive.has(q.id)) q = { ...q, active: demoActive.get(q.id) as boolean }
          if (applyActive && demoTrack.has(q.id)) q = { ...q, track: demoTrack.get(q.id) as boolean }
          if (applyActive && RENAMED_IDS.has(q.id)) q = { ...q, name: demoName.get(q.id) as string }
          const d = applyActive && RESPEC_IDS.has(q.id) ? demoById.get(q.id) : undefined
          if (d) q = { ...q, spec: d.spec, jan: d.jan, note: d.note }
          return q
        }).concat(
          // 例のデータにあとから足した物品を、保存済みの端末にも出す（ID で見て、まだ無いものだけ足す）
          demoState.products.filter((d) => !saved.state.products.some((p) => p.id === d.id))
        ),
      })
      if (saved.state.users.some((u) => u.id === saved.userId)) {
        userRef.current = saved.userId
        setUserId(saved.userId)
      }
    }
    setLoaded(true)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  // 中身が変わるたびに保存する（写真が多くて入りきらないときは保存をあきらめ、画面はそのまま使える）
  React.useEffect(() => {
    if (!loaded || LOGIN_ENABLED) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: STORAGE_VERSION, rev: DEMO_REV, state, userId } satisfies Saved))
    } catch {
      // 容量いっぱいなど。保存できなくても操作は続けられる
    }
  }, [loaded, state, userId])

  const context = React.useCallback(
    (): ActionContext => ({
      userId: accountId ?? userRef.current,
      now: new Date().toISOString(),
      // 別の端末と同じ番号にならないよう、時刻と通し番号に乱数も混ぜる
      newId: (prefix) =>
        `${prefix}-${Date.now().toString(36)}${(++seq.current).toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    }),
    [accountId]
  )

  const addUse = React.useCallback(
    (pid: string, n: number) => {
      const ctx = context()
      // 取り消しの単位は先に決める（state の更新はあとで走るので、中で作った値は返せない）
      const group = ctx.newId("G")
      setState((s) => recordUse(s, pid, n, group, ctx))
      return group
    },
    [context]
  )

  const cancel = React.useCallback(
    (group: string) => {
      const ctx = context()
      setState((s) => cancelGroup(s, group, ctx))
    },
    [context]
  )

  const addToCartTo = React.useCallback(
    (o: { pid: string; wid: string; qty: number; note: string }) => {
      const ctx = context()
      setState((s) => addToCart(s, o, ctx))
    },
    [context]
  )

  const editCart = React.useCallback(
    (pid: string, fields: { wid?: string; qty?: number; note?: string }) =>
      setState((s) => editCartItem(s, pid, fields)),
    []
  )

  const removeCart = React.useCallback((pid: string) => setState((s) => removeFromCart(s, pid)), [])

  const placeCartItems = React.useCallback(
    (pids: string[]) => {
      const ctx = context()
      setState((s) => placeCart(s, pids, ctx))
      return ctx.now
    },
    [context]
  )

  const cancelOrderById = React.useCallback(
    (orderId: string) => {
      const ctx = context()
      setState((s) => cancelOrder(s, orderId, ctx))
    },
    [context]
  )

  const addReceive = React.useCallback(
    (r: { pid: string; n: number; exp: string | null; orderId: string | null }) => {
      const ctx = context()
      const group = ctx.newId("G")
      setState((s) => recordReceive(s, { ...r, group }, ctx))
      return group
    },
    [context]
  )

  const addExpiryEdit = React.useCallback(
    (pid: string, ops: ExpiryOp[]) => {
      const ctx = context()
      const group = ctx.newId("G")
      setState((s) => recordExpiryOps(s, pid, ops, group, ctx))
      return group
    },
    [context]
  )

  const addUsedUp = React.useCallback(
    (lotId: string) => {
      const ctx = context()
      const group = ctx.newId("G")
      setState((s) => recordUsedUp(s, lotId, group, ctx))
      return group
    },
    [context]
  )

  const toggleFav = React.useCallback((pid: string) => setState((s) => toggleFavorite(s, pid)), [])

  const setUser = React.useCallback((id: string) => {
    userRef.current = id
    setUserId(id)
  }, [])

  // ログインしているときは、みんなで使うデータを例のデータに戻さない（メニューにも出さない）
  const reset = React.useCallback(() => {
    if (!LOGIN_ENABLED) setState(demoState)
  }, [])

  const addStocktake = React.useCallback(
    (changes: StocktakeChange[]) => {
      const ctx = context()
      // 物品ごとに取り消しの単位を作る（履歴で物品ごとに1行・物品ごとに取り消せる）
      const groups = new Map<string, string>()
      const groupOf = (pid: string) => {
        let g = groups.get(pid)
        if (!g) {
          g = ctx.newId("G")
          groups.set(pid, g)
        }
        return g
      }
      for (const c of changes) if (c.diff) groupOf(c.pid)
      setState((s) => recordStocktake(s, changes, groupOf, ctx))
      return groups.size
    },
    [context]
  )

  const saveProduct = React.useCallback(
    (r: { id: string | null; newId: string; fields: ProductFields; photo: string | null }) => {
      const now = new Date().toISOString()
      setState((s) => saveProductTo(s, { ...r, now }))
      return r.id ?? r.newId
    },
    []
  )

  const edit = React.useCallback(
    (recipe: (s: AppState, newId: (prefix: string) => string) => AppState) => {
      const ctx = context()
      setState((s) => recipe(s, ctx.newId))
    },
    [context]
  )

  const me = React.useMemo<User>(
    () =>
      account
        ? (state.users.find((u) => u.id === account.id) ?? { ...account, active: true })
        : (state.users.find((u) => u.id === userId) ?? state.users[0]),
    [account, state.users, userId]
  )

  const value = React.useMemo(
    () => ({
      state,
      me,
      addUse,
      cancel,
      addToCart: addToCartTo,
      editCart,
      removeFromCart: removeCart,
      placeCart: placeCartItems,
      cancelOrder: cancelOrderById,
      addReceive,
      addExpiryEdit,
      addUsedUp,
      toggleFav,
      setUser,
      reset,
      addStocktake,
      saveProduct,
      edit,
      loaded,
    }),
    [
      state,
      me,
      addUse,
      cancel,
      addToCartTo,
      editCart,
      removeCart,
      placeCartItems,
      cancelOrderById,
      addReceive,
      addExpiryEdit,
      addUsedUp,
      toggleFav,
      setUser,
      reset,
      addStocktake,
      saveProduct,
      edit,
      loaded,
    ]
  )
  // 読めるまでは画面を出さない（例のデータを直してしまわないように）
  if (account && shared !== "ready") {
    return (
      <MasterStatus
        step={shared}
        canImport={account.role === "admin"}
        count={demoState.products.length}
        busy={importing}
        onImport={() => void importToRemote()}
        onRetry={() => {
          setShared("loading")
          setAttempt((n) => n + 1)
        }}
      />
    )
  }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = React.useContext(StoreContext)
  if (!store) throw new Error("useStore は StoreProvider の中で使う")
  return store
}

/** シンプル表示（発注と入荷だけ）か。管理 > 設定 で切り替える（lib/domain/simple.ts） */
export function useSimple(): boolean {
  return isSimple(useStore().state.settings)
}
