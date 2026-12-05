// 物品の QR（元のアプリと同じ決まり）。
// 今の QR はアプリのアドレス：https://…/?use=P-001（スマホの標準カメラでも、アプリの「QRを読む」でも読める）。
// 古い形式の QR（SAITO-ZAIKO:P-001）も読める

const QR_PREFIX = "SAITO-ZAIKO:"

/**
 * QR に入れるアプリのアドレス。設定（appUrl）が無ければ、いま開いているサイトのホーム（「?use=」はホームで受け取る）。
 * ? や # 以降は外す
 */
export function appBase(appUrl: string | undefined, origin: string): string {
  return (appUrl || `${origin}/`).replace(/[?#].*$/, "")
}

export function qrUrl(base: string, pid: string): string {
  return `${base}?use=${encodeURIComponent(pid)}`
}

/** スマホから開ける https のアドレスか（localhost や社内の IP のままでは印刷させない） */
export function qrAddrOk(base: string): boolean {
  return /^https:\/\//i.test(base) && !/^https:\/\/(localhost|127\.|192\.168\.|10\.|[^/]*\.local[:/])/i.test(base)
}

/** 読んだ QR の文字 → 物品 ID（アドレスの ?use=、古い形式、ID そのもの） */
export function qrToId(text: string): string {
  const t = String(text).trim()
  const m = t.match(/[?&]use=([^&#\s]+)/)
  if (m) {
    try {
      return decodeURIComponent(m[1]).toUpperCase()
    } catch {
      return m[1].toUpperCase()
    }
  }
  return (t.startsWith(QR_PREFIX) ? t.slice(QR_PREFIX.length) : t).toUpperCase()
}
