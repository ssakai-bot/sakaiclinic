// 納品書（仕切書）の写真を文字にしたもの（OCR の結果）から、届いた物品を見つける。計算だけで、画面や OCR とは関係ない。
//
// 無料の OCR（端末の中で動く Tesseract）は、納品書の品名（細い点の文字・半角カタカナ）と数量はほとんど読めないが、
// 数字と英字はかなり読める。そこで品名ではなく、次の「番号」で物品を見つける（2026-12 にアルフレッサ・メディセオ・スズケンの
// 納品書4枚で試した結果）。
//   1. JAN（13桁）・GTIN（14桁。先頭の1桁を落とすと JAN）… アルフレッサ・スズケンの納品書に載っている
//   2. 型番（MEK-640 など。物品の名前・規格にあるもの）
//   3. 前に手で選んで覚えた番号（noteCodes）… メディセオは独自の8桁の商品コードしか無いので、一度選ぶと覚える
// 使用期限は、番号が見つかった行と、その前後2行から探す（「29/03」「2028.06」「2029. 08」の形）。
// 数量は読まず、発注した数（まだ届いていない数）を最初に入れておく（無ければ1）。確認の画面で直してから登録する
import type { AppState, Order } from "./types"

/** 見つかった物品の1行（確認の画面で直せる下書き） */
export interface NoteRow {
  /** 行を見分ける印（React の key） */
  key: string
  /** 物品（候補が複数あるときは最初の物。画面で選び直せる） */
  pid: string
  /** 同じ番号に当てはまる物品（同じ型番の物が2つあるときなど） */
  candidates: string[]
  /** 見つけた番号 */
  code: string
  how: "jan" | "model" | "learned" | "manual"
  /** 使用期限 "YYYY-MM-DD"。読めなかったら null */
  exp: string | null
  /** 届いた数の最初の値（発注のまだ届いていない数、無ければ1） */
  qty: number
  /** 結びつける発注（無ければ発注によらない入荷） */
  orderId: string | null
  /** 最近（RECENT_DAYS 日以内）に登録した、この物品の入荷（手動の納品登録も納品書も。取り消した物は除く） */
  recent: RecentReceipt[]
  /**
   * 登録しない（二重登録を防ぐ）。最近入荷を登録していて、まだ届いていない発注も無い物は、最初から true。
   * 本当にもう一度届いたときは、確認の画面で「登録する」に戻す
   */
  skip: boolean
}

/** 最近の入荷1回分（一度の操作でまとめた記録） */
export interface RecentReceipt {
  /** 登録した日時（ISO） */
  at: string
  qty: number
  /** 登録した人 User.id */
  by: string
  orderId: string | null
}

/** 二重登録の注意を出す日数（納品書が品物と一緒でも、数日遅れて来ても気づけるように） */
export const RECENT_DAYS = 7

/** この物品の、最近 days 日以内の入荷（新しい順）。取り消した入荷は除く */
export function recentReceipts(
  s: AppState,
  pid: string,
  now: Date,
  days = RECENT_DAYS
): RecentReceipt[] {
  const since = new Date(
    now.getTime() - days * 24 * 60 * 60 * 1000
  ).toISOString()
  const cancelled = new Set(
    s.moves.map((m) => m.cancelsId).filter((id): id is string => id != null)
  )
  const byGroup = new Map<string, RecentReceipt>()
  for (const m of s.moves) {
    if (
      m.pid !== pid ||
      m.type !== "入荷" ||
      m.at < since ||
      cancelled.has(m.id)
    )
      continue
    const r = byGroup.get(m.g)
    if (r) r.qty += m.qty
    else
      byGroup.set(m.g, { at: m.at, qty: m.qty, by: m.user, orderId: m.orderId })
  }
  return [...byGroup.values()].sort((a, b) => b.at.localeCompare(a.at))
}

/** 読めたが、物品が分からない番号（アプリに無い JAN・初めての商品コード） */
export interface NoteUnknown {
  code: string
  kind: "jan" | "code"
  exp: string | null
}

export interface NoteRead {
  /** 納品書の卸業者（Wholesaler.id）。分からなければ null */
  wid: string | null
  rows: NoteRow[]
  unknown: NoteUnknown[]
}

/** 全角を半角に、英字を大文字に（OCR の結果は全角・半角が混ざる） */
function normalize(s: string): string {
  return s.normalize("NFKC").toUpperCase()
}

/** GTIN（JAN を含む）の最後の1桁（チェックデジット）。body は最後の1桁を除いた数字 */
function checkDigit(body: string): number {
  let sum = 0
  for (let i = 0; i < body.length; i++) {
    // 右から数えて奇数番目に3を掛ける
    const fromRight = body.length - i
    sum += Number(body[i]) * (fromRight % 2 === 1 ? 3 : 1)
  }
  return (10 - (sum % 10)) % 10
}

function validGtin(d: string): boolean {
  return checkDigit(d.slice(0, -1)) === Number(d[d.length - 1])
}

/** 14桁の GTIN → 13桁の JAN（先頭の1桁を落とし、チェックデジットを付け直す） */
function gtin14ToJan(d: string): string {
  const body = d.slice(1, 13)
  return body + String(checkDigit(body))
}

/** 1行の中の JAN（日本の 45・49 で始まる物）。ハイフン・空白で区切られていても読む */
function jansIn(line: string): string[] {
  const out: string[] = []
  for (const run of line.match(/\d(?:[\d-]|\s(?=\d))*\d/g) ?? []) {
    const d = run.replace(/\D/g, "")
    for (let i = 0; i + 13 <= d.length; i++) {
      const g14 = d.slice(i, i + 14)
      if (g14.length === 14 && /^[1-9]4[59]/.test(g14) && validGtin(g14)) {
        out.push(gtin14ToJan(g14))
        i += 13
        continue
      }
      const j = d.slice(i, i + 13)
      if (/^4[59]/.test(j) && validGtin(j)) {
        out.push(j)
        i += 12
      }
    }
  }
  return out
}

/** 1行の中の、ほかの数字・英字とつながっていない8桁の番号（卸独自の商品コードの候補。MW03005120 の一部などは除く） */
function codesIn(line: string): string[] {
  return line.match(/(?<![\dA-Z./-])\d{8}(?![\dA-Z./-])/g) ?? []
}

/** 型番を比べるときの形。OCR は英字の O と数字の 0 を取り違えるので、どちらも 0 にそろえる */
function modelKey(s: string): string {
  return s.replace(/O/g, "0")
}

/** 物品の名前・規格にある型番（MEK-640・SS-05LZ・MK-710W など。5文字以上でハイフンと数字を含む） */
function modelsOf(text: string): string[] {
  return (
    normalize(text).match(/[A-Z]{1,5}-[A-Z0-9]{2,10}(?:-[A-Z0-9]{1,6})?/g) ?? []
  )
    .filter((m) => m.length >= 5 && /\d/.test(m))
    .map(modelKey)
}

function lastDay(y: number, m: number): number {
  return new Date(y, m, 0).getDate()
}

/** 1行の中の使用期限。「2028.06」「2029. 08」「2029/08/31」「29/03」の形。年はいまの年の前年〜10年先だけ */
function expiryIn(line: string, today: Date): string | null {
  const thisYear = today.getFullYear()
  const ok = (y: number, m: number) =>
    m >= 1 && m <= 12 && y >= thisYear - 1 && y <= thisYear + 10
  const ymd = (y: number, m: number, d: number | null) =>
    `${y}-${String(m).padStart(2, "0")}-${String(d && d >= 1 && d <= lastDay(y, m) ? d : lastDay(y, m)).padStart(2, "0")}`
  const s = normalize(line)
  const long = s.match(
    /(?<!\d)(20\d{2})\s*[./年-]\s*(\d{1,2})(?:\s*[./月-]\s*(\d{1,2}))?(?!\d)/
  )
  if (long && ok(Number(long[1]), Number(long[2])))
    return ymd(
      Number(long[1]),
      Number(long[2]),
      long[3] ? Number(long[3]) : null
    )
  // 「29/03」（年の下2桁/月）。「26/11/28」のような年月日（伝票の日付）は除く
  const short = s.match(
    /(?<![\d./])(\d{2})\s*[/.]\s*(0[1-9]|1[0-2])(?!\d)(?!\s*[/.]\s*\d)/
  )
  if (short && ok(2000 + Number(short[1]), Number(short[2])))
    return ymd(2000 + Number(short[1]), Number(short[2]), null)
  return null
}

/** 番号が見つかった行の近く（同じ行 → 次の行 → 前の行 → 2つ先 → 2つ前）から使用期限を探す */
function expiryNear(lines: string[], i: number, today: Date): string | null {
  for (const k of [i, i + 1, i - 1, i + 2, i - 2]) {
    if (k < 0 || k >= lines.length) continue
    const e = expiryIn(lines[k], today)
    if (e) return e
  }
  return null
}

/**
 * 納品書の卸業者。社名は崩れて読めることが多いので、崩れ方と、所沢の支店の住所（町名）も手がかりにする。
 * 「小手指町」はクリニックの住所なので使わない（スズケンは「小手指南」）
 */
const WHOLESALER_PATTERNS: { name: string; re: RegExp }[] = [
  {
    name: "アルフレッサ",
    re: /ALFRESA|ALFIESA|ALFRES|アルフレッ|ルフレッ|アルレッ|北原町/,
  },
  { name: "メディセオ", re: /MEDICEO|メディセオ|ディセオ|メデイセオ|美原町/ },
  {
    name: "スズケン",
    re: /SUZUKEN|スズケン|ズケン|ススグン|スズグン|小手指南/,
  },
]

export function detectWholesaler(s: AppState, text: string): string | null {
  const t = normalize(text).replace(/\s+/g, "")
  for (const w of WHOLESALER_PATTERNS) {
    if (!w.re.test(t)) continue
    const found = s.wholesalers.find((x) => x.name.includes(w.name))
    if (found) return found.id
  }
  return null
}

/** 物品のまだ届いていない発注（その卸業者の物を先に、古い順）。無ければ null */
export function openOrderFor(
  s: AppState,
  pid: string,
  wid: string | null
): Order | null {
  const open = s.orders
    .filter(
      (o) =>
        o.pid === pid &&
        (o.status === "発注済み" || o.status === "一部納品") &&
        o.qty > o.rec
    )
    .sort(
      (a, b) =>
        Number(b.wid === wid) - Number(a.wid === wid) ||
        a.ordAt.localeCompare(b.ordAt)
    )
  return open[0] ?? null
}

/** 物品の1行を作る（発注があれば、まだ届いていない数を最初の値に） */
export function makeRow(
  s: AppState,
  r: {
    pid: string
    candidates?: string[]
    code: string
    how: NoteRow["how"]
    exp: string | null
  },
  wid: string | null,
  key: string,
  now: Date
): NoteRow {
  const o = openOrderFor(s, r.pid, wid)
  const recent = recentReceipts(s, r.pid, now)
  return {
    recent,
    // まだ届いていない発注が残っていれば、もう一度届くのが正しいことが多いので登録する
    skip: recent.length > 0 && !o,
    key,
    pid: r.pid,
    candidates: r.candidates ?? [r.pid],
    code: r.code,
    how: r.how,
    exp: r.exp,
    qty: o ? o.qty - o.rec : 1,
    orderId: o?.id ?? null,
  }
}

/** OCR の結果（行ごとの文字）から、届いた物品の下書きを作る */
export function readNote(s: AppState, text: string, today: Date): NoteRead {
  const lines = text.split(/\r?\n/).map(normalize)
  const wid = detectWholesaler(s, text)
  const products = s.products.filter((p) => p.active)
  const byJan = new Map<string, string>()
  for (const p of s.products) if (p.jan) byJan.set(p.jan, p.id)
  const models = products.flatMap((p) =>
    modelsOf(`${p.name} ${p.spec}`).map((m) => ({ m, pid: p.id }))
  )
  const learned = s.noteCodes ?? {}

  const rows: NoteRow[] = []
  const unknown: NoteUnknown[] = []
  const seenPid = new Set<string>()
  const seenCode = new Set<string>()
  const add = (r: {
    pids: string[]
    code: string
    how: NoteRow["how"]
    exp: string | null
  }) => {
    const pids = r.pids.filter((x) => !seenPid.has(x))
    if (!pids.length) return
    pids.forEach((x) => seenPid.add(x))
    rows.push(
      makeRow(
        s,
        {
          pid: pids[0],
          candidates: pids,
          code: r.code,
          how: r.how,
          exp: r.exp,
        },
        wid,
        `r${rows.length}`,
        today
      )
    )
  }

  lines.forEach((line, i) => {
    for (const jan of jansIn(line)) {
      if (seenCode.has(jan)) continue
      seenCode.add(jan)
      // JAN が完全に同じ物 → 無ければ最後の1桁（読み違えやすい）を除いて同じ物
      const pid =
        byJan.get(jan) ??
        s.products.find((p) => p.jan && p.jan.slice(0, 12) === jan.slice(0, 12))
          ?.id
      const exp = expiryNear(lines, i, today)
      if (pid) add({ pids: [pid], code: jan, how: "jan", exp })
      else if (learned[jan])
        add({ pids: [learned[jan]], code: jan, how: "learned", exp })
      else unknown.push({ code: jan, kind: "jan", exp })
    }
    const flat = modelKey(line.replace(/\s+/g, ""))
    const hit = models.filter((x) => flat.includes(x.m))
    if (hit.length) {
      // 長い型番ほど確か（MEK-640-TO と MEK-640 なら長い方）。同じ長さの物はまとめて候補にする
      const best = Math.max(...hit.map((x) => x.m.length))
      const top = hit.filter((x) => x.m.length === best)
      const code = top[0].m
      // 次の行の「MEK-640 18L」のように、もう見つけた長い型番（MEK-640-T0）の一部なら同じ品の続き
      if (![...seenCode].some((c) => c.includes(code))) {
        seenCode.add(code)
        add({
          pids: [...new Set(top.map((x) => x.pid))],
          code,
          how: "model",
          exp: expiryNear(lines, i, today),
        })
      }
    }
    for (const code of codesIn(line)) {
      if (seenCode.has(code)) continue
      seenCode.add(code)
      const exp = expiryNear(lines, i, today)
      if (learned[code])
        add({ pids: [learned[code]], code, how: "learned", exp })
      else unknown.push({ code, kind: "code", exp })
    }
  })
  return { wid, rows, unknown }
}

/** 向きの違う読み取りのうち、どれが当たりかを決める点数（見つかった物品が多いほど高い） */
export function noteScore(r: NoteRead, confidence: number): number {
  return (
    r.rows.length * 10 +
    r.unknown.filter((u) => u.kind === "jan").length * 5 +
    (r.wid ? 5 : 0) +
    confidence / 20
  )
}
