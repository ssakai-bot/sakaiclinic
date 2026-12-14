// Excel（.xlsx）の最初に必要な分だけを読む：シートごとの行と、セルの文字。
// .xlsx は XML を zip にまとめた物なので、部品を足さずに、ブラウザの展開機能（DecompressionStream）で読む

export interface Sheet {
  name: string
  /** 行ごとの、列の記号（A, B, …）→ 中身 */
  rows: Record<string, string>[]
}

/** zip の中の、名前 → 中身（文字）。必要な XML だけを取り出す */
async function unzipText(
  buf: ArrayBuffer,
  want: (name: string) => boolean
): Promise<Map<string, string>> {
  const view = new DataView(buf)
  const bytes = new Uint8Array(buf)
  // 終わりの目次（End of central directory）を後ろから探す
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error("Excel のファイルではありません")
  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  const out = new Map<string, string>()
  const decoder = new TextDecoder()
  for (let i = 0; i < count; i++) {
    const method = view.getUint16(at + 10, true)
    const size = view.getUint32(at + 20, true)
    const nameLength = view.getUint16(at + 28, true)
    const skip = view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
    const local = view.getUint32(at + 42, true)
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength))
    at += 46 + nameLength + skip
    if (!want(name)) continue
    const start =
      local +
      30 +
      view.getUint16(local + 26, true) +
      view.getUint16(local + 28, true)
    const data = bytes.slice(start, start + size)
    if (method === 0) out.set(name, decoder.decode(data))
    else {
      const stream = new Blob([data])
        .stream()
        .pipeThrough(new DecompressionStream("deflate-raw"))
      out.set(name, await new Response(stream).text())
    }
  }
  return out
}

const unescapeXml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&")

/** <t> の中の文字をつなげる（ふりがな <rPh> は除く） */
const textOf = (xml: string) =>
  unescapeXml(
    [
      ...xml
        .replace(/<rPh\b[\s\S]*?<\/rPh>/g, "")
        .matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g),
    ]
      .map((m) => m[1])
      .join("")
  )

export async function readXlsx(buf: ArrayBuffer): Promise<Sheet[]> {
  const files = await unzipText(buf, (n) =>
    /^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(
      n
    )
  )
  const workbook = files.get("xl/workbook.xml")
  const rels = files.get("xl/_rels/workbook.xml.rels")
  if (!workbook || !rels) throw new Error("Excel のファイルではありません")
  const shared = [
    ...(files.get("xl/sharedStrings.xml") ?? "").matchAll(
      /<si>([\s\S]*?)<\/si>/g
    ),
  ].map((m) => textOf(m[1]))
  const attr = (tag: string, name: string) =>
    new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? ""
  const targets = new Map(
    [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => [
      attr(m[0], "Id"),
      attr(m[0], "Target"),
    ])
  )

  return [...workbook.matchAll(/<sheet\b[^>]*>/g)].map((m) => {
    const target = targets.get(attr(m[0], "r:id")) ?? ""
    const xml =
      files.get(target.startsWith("/") ? target.slice(1) : `xl/${target}`) ?? ""
    const rows: Record<string, string>[] = []
    for (const r of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const cells: Record<string, string> = {}
      for (const c of (r[1] ?? "").matchAll(
        /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g
      )) {
        const col = /\br="([A-Z]+)/.exec(c[1])?.[1]
        if (!col) continue
        const type = attr(c[1], "t")
        const body = c[2] ?? ""
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
        const value =
          type === "s"
            ? (shared[Number(v)] ?? "")
            : type === "inlineStr"
              ? textOf(body)
              : v === undefined
                ? ""
                : unescapeXml(v)
        if (value !== "") cells[col] = value
      }
      if (Object.keys(cells).length) rows.push(cells)
    }
    return { name: unescapeXml(attr(m[0], "name")), rows }
  })
}
