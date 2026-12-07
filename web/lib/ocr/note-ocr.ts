"use client"

// 伝票の写真を、端末の中で文字にする（OCR。無料の Tesseract）。写真はどこにも送らない。
// 最初の1回だけ、読み取り用のデータ（日本語と英語。数MB）をインターネットから読み込む（ブラウザが覚えておく）。
// 伝票は横長なので、縦向きで撮った写真は90°回して読む。回す向き（右・左）は分からないので、
// 1つ目の向きで物品が見つからなければ、反対の向きでも読んで、よく読めた方を使う
import type { Worker } from "tesseract.js"

export interface OcrProgress {
  /** 画面に出す今の段階 */
  stage: string
  /** 0〜1。分からないときは null */
  ratio: number | null
}

export interface OcrResult {
  text: string
  confidence: number
}

/** 読み取りに使う写真の長い辺（px）。大きいほど細かい文字が読めるが遅い。4枚の伝票で試して決めた */
const LONG_SIDE = 3000

let workerPromise: Promise<Worker> | null = null
let report: (p: OcrProgress) => void = () => {}

function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import("tesseract.js").then(({ createWorker }) =>
      createWorker(["jpn", "eng"], 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === "recognizing text")
            report({ stage: "文字を読んでいます", ratio: m.progress })
          else
            report({
              stage: "読み取りの準備をしています（初回は少し時間がかかります）",
              ratio: null,
            })
        },
      })
    )
    // 失敗したら次にもう一度作れるように
    workerPromise.catch(() => {
      workerPromise = null
    })
  }
  return workerPromise
}

/** 写真を、長い辺 LONG_SIDE の大きさで、deg 度（時計回り）回した画像にする。スマホの写真の向き（EXIF）は先に直す */
function drawRotated(
  img: ImageBitmap,
  deg: 0 | 90 | 180 | 270
): HTMLCanvasElement {
  const k = Math.min(1, LONG_SIDE / Math.max(img.width, img.height))
  const w = Math.round(img.width * k)
  const h = Math.round(img.height * k)
  const turn = deg === 90 || deg === 270
  const c = document.createElement("canvas")
  c.width = turn ? h : w
  c.height = turn ? w : h
  const g = c.getContext("2d")!
  g.fillStyle = "#fff"
  g.fillRect(0, 0, c.width, c.height)
  g.translate(c.width / 2, c.height / 2)
  g.rotate((deg * Math.PI) / 180)
  g.drawImage(img, -w / 2, -h / 2, w, h)
  return c
}

/**
 * 写真を読む。score は読み取った文字から「どれだけ物品が見つかったか」を返す関数（向きを決めるのに使う）。
 * 1つ目の向きで物品が1つも見つからないときだけ、反対の向きでも読む
 */
export async function readNoteImage(
  file: File,
  score: (r: OcrResult) => number,
  onProgress: (p: OcrProgress) => void
): Promise<OcrResult> {
  report = onProgress
  onProgress({ stage: "写真を開いています", ratio: null })
  const img = await createImageBitmap(file, { imageOrientation: "from-image" })
  try {
    const worker = await getWorker()
    // 縦長の写真は、伝票が横に寝ている。まず右に回し、だめなら左に。横長なら、そのまま → 逆さま
    const tries: (0 | 90 | 180 | 270)[] =
      img.height > img.width ? [90, 270] : [0, 180]
    let best: { r: OcrResult; s: number } | null = null
    for (const [i, deg] of tries.entries()) {
      onProgress({
        stage:
          i === 0 ? "文字を読んでいます" : "向きを変えて、もう一度読んでいます",
        ratio: 0,
      })
      const { data } = await worker.recognize(drawRotated(img, deg))
      const r = { text: data.text, confidence: data.confidence }
      const s = score(r)
      if (!best || s > best.s) best = { r, s }
      // 物品が1つでも見つかれば（点数10以上）、この向きで当たり
      if (s >= 10) break
    }
    return best!.r
  } finally {
    img.close()
  }
}
