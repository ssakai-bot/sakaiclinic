// 日付はすべて日本時間で扱う。サーバー（Vercel）は UTC で動くので、
// new Date() の getDate() などをそのまま使うと、朝9時より前は前の日になってしまう。

const TZ = "Asia/Tokyo"

// en-CA は "2026-12-05" の形で出る
const ymdFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })

/** 日本時間の日付 "YYYY-MM-DD" */
export function toYmd(d: Date): string {
  return ymdFormat.format(d)
}

function ymdToUtc(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number)
  return Date.UTC(y, m - 1, d)
}

/** from から to まで何日か（to が過去なら負） */
export function daysBetween(fromYmd: string, toYmd: string): number {
  return Math.round((ymdToUtc(toYmd) - ymdToUtc(fromYmd)) / 86_400_000)
}

/** "YYYY-MM-DD" から何日ずらした日 */
export function addDays(ymd: string, days: number): string {
  const d = new Date(ymdToUtc(ymd) + days * 86_400_000)
  return d.toISOString().slice(0, 10)
}

/** "12月5日（土）" */
export function todayLabel(ymd: string): string {
  const [, m, d] = ymd.split("-").map(Number)
  const wd = "日月火水木金土"[new Date(ymdToUtc(ymd)).getUTCDay()]
  return `${m}月${d}日（${wd}）`
}

/** ISO の日時 → 日本時間で "12月3日" */
export function monthDayJa(iso: string): string {
  const [, m, d] = toYmd(new Date(iso)).split("-").map(Number)
  return `${m}月${d}日`
}

/** 使用期限 "2026-12-10" → "2026/12/10" */
export function expiryLabel(ymd: string | null): string {
  if (!ymd) return "期限なし"
  const [y, m, d] = ymd.split("-").map(Number)
  return `${y}/${m}/${d}`
}
