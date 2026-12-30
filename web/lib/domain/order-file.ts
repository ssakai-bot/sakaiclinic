// 卸業者へ送る発注データ（GTINフォーマット 発注データ用 4.00版）を作る。まだ送信はしない（docs/11-ordering.md）。
// 1ファイル＝1つの卸業者あて。S（開始）・D（明細）・E（終了）の行を、どれも128バイトにして CR+LF で区切る。
// 品名は空欄にする（JAN があればよい、と卸業者に確認した）。そのため中身は半角の英数字と空白だけで、
// Shift_JIS（センターの指定）にしても同じバイト列になる。
// ほかのファイルを読み込まないのは、あとでサーバー側（Supabase の Edge Function）でもそのまま使うため

export interface OrderFileLine {
  /** JAN コード（13桁） */
  jan: string
  /** 発注する数（箱、または本。JAN の付いている包装の数） */
  qty: number
}

export interface OrderFileInput {
  /** 当院の医療機関コード（10桁まで。MEDICODE から受け取る） */
  clinicCode: string
  /** 送り先の卸コード（10桁まで） */
  wholesalerCode: string
  /** 発注 No.（半角の英数字10桁まで）。電話で問い合わせるときに使う */
  orderNo: string
  /** ファイルを作る時刻。日付と時刻は日本時間で書く（サーバーが外国にあっても変わらない） */
  now: Date
  lines: readonly OrderFileLine[]
}

const RECORD = 128
/** 発注データのデータ識別 */
const DATA_KIND = "15"
/** 商品コード区分：JAN */
const CODE_JAN = "1"

/** 文字の項目：左に詰めて、残りは空白 */
const text = (value: string, width: number) => value.padEnd(width, " ")
/** 数の項目：右に詰めて、残りはゼロ */
const digits = (value: number | string, width: number) => String(value).padStart(width, "0")

/** 日本時間の "YYMMDD" と "HHMMSS" */
function japanTime(now: Date): { date: string; time: string } {
  const iso = new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString()
  return {
    date: iso.slice(2, 4) + iso.slice(5, 7) + iso.slice(8, 10),
    time: iso.slice(11, 13) + iso.slice(14, 16) + iso.slice(17, 19),
  }
}

/** JAN の形（13桁の数字で、最後の確認用の数字が合う） */
export function isJan(jan: string): boolean {
  if (!/^\d{13}$/.test(jan)) return false
  const sum = [...jan.slice(0, 12)].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10 === Number(jan[12])
}

function record(fields: string[]): string {
  const line = fields.join("")
  if (line.length !== RECORD) throw new Error(`発注データの1行が${RECORD}桁になりません（${line.length}桁）`)
  return `${line}\r\n`
}

/**
 * 発注データ1ファイル分の文字列。足りない・形が違う値があれば、作らずにエラーにする
 * （一部だけ抜けた注文や、違う数の注文を送らないため）
 */
export function buildOrderFile({ clinicCode, wholesalerCode, orderNo, now, lines }: OrderFileInput): string {
  if (!/^\d{1,10}$/.test(clinicCode)) throw new Error("医療機関コードは、数字10桁までです")
  if (!/^[0-9A-Za-z]{1,10}$/.test(wholesalerCode)) throw new Error("卸コードは、半角の英数字10桁までです")
  if (!/^[0-9A-Za-z-]{0,10}$/.test(orderNo)) throw new Error("発注 No. は、半角の英数字10桁までです")
  if (!lines.length) throw new Error("発注する物がありません")
  for (const { jan, qty } of lines) {
    if (!isJan(jan)) throw new Error(`JAN コードが正しくありません：「${jan}」`)
    if (!Number.isInteger(qty) || qty < 1 || qty > 99999) throw new Error(`発注数は1〜99999の整数です（JAN ${jan}：${qty}）`)
  }

  const { date, time } = japanTime(now)
  const clinic = digits(clinicCode, 10)

  const start = record([
    "S",
    DATA_KIND,
    clinic,
    text(wholesalerCode, 10),
    digits(1, 4), // このファイルの中の何番目のまとまりか（1つだけ）
    date,
    time,
    digits(RECORD, 3),
    digits(RECORD, 3),
    text(orderNo, 10),
    text("", 10), // 副送信元コード（複数の医療機関をまとめて送るときだけ）
    text("", 63),
  ])

  const details = lines.map(({ jan, qty }) =>
    record([
      "D",
      DATA_KIND,
      clinic,
      date, // 発注日
      CODE_JAN,
      text(jan, 14),
      text("", 40), // 品名・規格・容量
      digits(qty, 5),
      digits(0, 6), // 納品指定日（指定しない）
      digits(0, 2), // 納品指定場所（指定しない）
      text(orderNo, 10),
      text("", 31),
    ])
  )

  const end = record([
    "E",
    DATA_KIND,
    digits(details.length + 2, 6), // このまとまりの行数（S と E も数える）
    digits(details.length, 6), // 明細の件数
    text("", 113),
  ])

  return start + details.join("") + end
}
