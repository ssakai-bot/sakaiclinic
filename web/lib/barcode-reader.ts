"use client"

// 箱のバーコードの写真から JAN コードを読む。写真は端末の中で読み、どこにも送らない。
// 読む部品（zxing-wasm）は大きいので、使うときにだけ読み込む。本体（wasm）もアプリに入れて配る（外のサイトから取らない）
import { janFromBarcode } from "@/lib/domain/barcode"

// 同じ設定を渡し続けると、本体の読み込みは1回で済む
const wasm = new URL(
  "../node_modules/zxing-wasm/dist/reader/zxing_reader.wasm",
  import.meta.url
).toString()
const overrides = {
  locateFile: (path: string, prefix: string) =>
    path.endsWith(".wasm") ? wasm : prefix + path,
}

/** 写真の中のバーコードから JAN を返す。見つからなければ null */
export async function readJanFromPhoto(file: Blob): Promise<string | null> {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader")
  prepareZXingModule({ overrides })
  const found = await readBarcodes(file, {
    formats: [
      "EAN13",
      "UPCA",
      "Code128",
      "DataBar",
      "DataBarLtd",
      "DataBarExp",
      "DataBarExpStk",
    ],
    tryHarder: true,
    maxNumberOfSymbols: 8,
  })
  // 1枚の写真に何本か写ることがある（ロット番号など）。JAN になる物を選ぶ
  for (const r of found) {
    const jan = janFromBarcode(r.text)
    if (jan) return jan
  }
  return null
}
