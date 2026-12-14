// 箱のバーコードから読んだ文字を、JAN コード（13けた）にする。
// - 一般の品：JAN（EAN-13）がそのまま読める
// - 医薬品や一部の医療材料：GS1 のバーコード（14けたの GTIN）。先頭の1けた（包装の段階）と最後の検査用の数字を除いた
//   12けたに、検査用の数字を付け直すと JAN になる

/** 検査用の数字（JAN は12けた、GTIN は13けたの後ろに付く）。右端から 3、1、3… の重みをかける */
export function eanCheckDigit(digits: string): string {
  const sum = [...digits].reduce(
    (a, d, i) => a + Number(d) * ((digits.length - i) % 2 ? 3 : 1),
    0
  )
  return String((10 - (sum % 10)) % 10)
}

export function isJan(s: string): boolean {
  return /^\d{13}$/.test(s) && eanCheckDigit(s.slice(0, 12)) === s[12]
}

/** 読んだ文字から JAN を作る。JAN にならないバーコード（社内の番号など）は null */
export function janFromBarcode(text: string): string | null {
  const s = text.replace(/[()\s\u001d]/g, "")
  if (isJan(s)) return s
  // UPC（12けた）は先頭に 0 を足すと JAN と同じ並びになる
  if (/^\d{12}$/.test(s) && isJan(`0${s}`)) return `0${s}`
  // GS1：「01」のあとの14けた。14けただけが読めることもある（GS1 データバー）
  const gtin = /^01(\d{14})/.exec(s)?.[1] ?? (/^\d{14}$/.test(s) ? s : null)
  if (!gtin || eanCheckDigit(gtin.slice(0, 13)) !== gtin[13]) return null
  const body = gtin.slice(1, 13)
  return body + eanCheckDigit(body)
}
