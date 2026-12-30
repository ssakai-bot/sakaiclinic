// 在庫管理のデータの形。元のアプリ（index.html）の localStorage の中身と同じ形にしてある。
// Supabase に移すときも、この形をテーブルの基準にする。

/** 現場看護師／在庫担当／管理者 */
export type Role = "staff" | "buyer" | "admin"

/** 役割の呼び名（画面に出す） */
/** 発注にできる人：在庫担当・管理者と、代理に指定した現場看護師（データベースの決まりと同じ） */
export function canPlaceOrder(u: { role: Role; canOrder?: boolean }): boolean {
  return u.role !== "staff" || u.canOrder === true
}

export const ROLE_LABEL: Record<Role, string> = { staff: "現場看護師", buyer: "在庫担当", admin: "管理者" }

export interface User {
  id: string
  name: string
  role: Role
  active: boolean
  /** 現場看護師のうち、代理で発注できる人（在庫担当・管理者が不在のとき）。管理者が「使う人」で指定する */
  canOrder?: boolean
  /** 引き継ぎ用の仮の使う人（AppSheet）。一覧には出さない */
  system?: boolean
}

export interface Category {
  id: string
  name: string
  /** 写真がないときの色味（元のアプリの名残。新しい画面では使わない） */
  hue: number
  sort: number
}

export interface Wholesaler {
  id: string
  name: string
  contact: string
  active: boolean
}

export interface Product {
  id: string
  jan: string
  name: string
  spec: string
  maker: string
  /** Category.id */
  cat: string
  /** いつもの卸業者 Wholesaler.id */
  wh: string
  /** 数える単位（箱・本） */
  unit: string
  /** 卸業者ごとの見積単価（円） */
  quote: Record<string, number>
  /** 定数。この数を下回ったら「少ない」。null は目安なし */
  par: number | null
  /** 通常の発注数 */
  oqd: number | null
  /** 使用期限を管理する物品か */
  track: boolean
  /** 使っている物品か（外すと一覧から隠れる） */
  active: boolean
  note: string
  /** 写真のパス（"img/P-001.jpg"）。ないときは空文字 */
  img: string
  /** お気に入り（ホームの「お気に入り」で絞り込める）。元のデータには無いことがある */
  fav?: boolean
  /** アプリで追加した日時（見積依頼の「新規」に使う）。元のデータの物品には無い */
  addedAt?: string
}

/** 同じ物品・同じ使用期限の在庫のまとまり */
export interface Lot {
  id: string
  pid: string
  /** "YYYY-MM-DD"。期限を管理しない物品は null */
  exp: string | null
}

export type MoveType = "使用" | "入荷" | "棚卸し調整" | "取り消し"

/** 在庫の出入り。消さずに積み上げ、取り消しは逆の数の記録で表す */
export interface Move {
  id: string
  at: string
  user: string
  note: string
  orderId: string | null
  /** 取り消した Move.id */
  cancelsId: string | null
  pid: string
  lotId: string
  type: MoveType
  /** 増えたら正、減ったら負 */
  qty: number
  /** 一度の操作でまとめて記録した Move の組（取り消しの単位） */
  g: string
}

export type OrderStatus = "発注済み" | "一部納品" | "納品済み" | "取り消し"

export interface Order {
  id: string
  pid: string
  wid: string
  qty: number
  status: OrderStatus
  /** 届いた数 */
  rec: number
  reqBy: string
  reqAt: string
  ordBy: string
  ordAt: string
  note: string
  doneAt?: string | null
  canBy?: string
  canAt?: string
}

export interface Settings {
  /** ホームの「期限が○日以内」 */
  expiryDays: number
  /** QRラベルに入れるアプリのアドレス。無いときは、いま開いているアドレス */
  appUrl?: string
  /**
   * シンプル表示（発注と入荷だけ）。在庫の数・定数・使った・棚卸し・QR を隠す（データは消さない）。
   * 元のアプリと同じく、項目が無い（undefined）ときは「オン」。false のときだけ在庫の管理も見せる
   */
  simple?: boolean
}

/** 見積の取り込みの記録（その他 > 見積の取り込み の「これまでの取り込み」） */
export interface QuoteLogEntry {
  name: string
  at: string
  /** User.id */
  by: string
  items: number
  whChanged: number
}

/** 購入の記録（管理 > 購入の統計） */
export interface PurchaseHistory {
  quoteName: string
  names: Record<string, string>
  /** [日付 "2025-04-03", JAN（JAN の無い物品は物品ID）, 数, 卸 "A"＝アルフレッサ／"M"＝メディセオ] */
  rows: [string, string, number, string][]
}

/**
 * 発注のカゴ。現場看護師・在庫担当・管理者が「必要な物」を入れておき、
 * 午前・午後の発注の時間に、在庫担当か管理者（または代理の現場看護師）がまとめて発注する。物品ごとに1行（同じ物をもう一度入れると数が増える）
 */
export interface CartItem {
  pid: string
  /** 発注する卸業者 */
  wid: string
  qty: number
  note: string
  /** 最後にカゴへ入れた人と時刻 */
  by: string
  at: string
}

export interface AppState {
  /** Supabase にある購入の記録。無いときはアプリに入っている物を使う */
  purchases?: PurchaseHistory
  settings: Settings
  users: User[]
  categories: Category[]
  wholesalers: Wholesaler[]
  products: Product[]
  lots: Lot[]
  moves: Move[]
  orders: Order[]
  /** 発注のカゴ（まだ発注していない）。ログインを使わない保存や、古い保存には無い */
  cart?: CartItem[]
  /** 見積依頼データを出力した日時（出力先ごと。"all" は3社まとめて） */
  lastExport?: Record<string, string>
  /** いまの見積単価の名前（「2026年 内科見積」など） */
  quoteName?: string
  quoteLog?: QuoteLogEntry[]
  /**
   * 納品書の写真で覚えた番号 → 物品（Product.id）。JAN の無い卸の商品コード（メディセオなど）を、
   * 一度手で物品を選ぶと覚えて、次から自動で見つける（lib/domain/delivery-note.ts）
   */
  noteCodes?: Record<string, string>
}
