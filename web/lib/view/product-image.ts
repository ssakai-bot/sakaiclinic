// 物品の写真の場所。元のデータは "img/P-001.jpg"（public の中）、アプリで撮り直した写真は data URL のまま持つ
import type { Product } from "@/lib/domain/types"

export function productImageSrc(img: string): string | null {
  if (!img) return null
  return img.startsWith("data:") ? img : `/${img}`
}

/** 一覧・行の写真に渡す形（ProductTile）。少ないかどうかは呼ぶ側で決める */
export function productTile(p: Pick<Product, "id" | "name" | "img" | "cat">, low = false) {
  return { id: p.id, name: p.name, img: productImageSrc(p.img), cat: p.cat, low }
}
