// 物品を並べるだけの画面（よく注文・卸ごとの商品）に渡す形。ホームと同じく、画面は AppState を直接読まない
import { isSimple } from "@/lib/domain/simple"
import { isOpen, stockState, totals } from "@/lib/domain/stock"
import type { AppState, Product, Role } from "@/lib/domain/types"

import { wholesalerTone, type ProductTile, type Tone } from "./home"
import { makerYomi } from "./maker-yomi"
import { productImageSrc } from "./product-image"

/** 使っている物品を、分類の並び順・物品ID順に */
function activeSorted(s: AppState): Product[] {
  const catSort = new Map(s.categories.map((c) => [c.id, c.sort]))
  return s.products
    .filter((p) => p.active)
    .sort((a, b) => (catSort.get(a.cat) ?? 99) - (catSort.get(b.cat) ?? 99) || a.id.localeCompare(b.id))
}

/** 写真の枠の1品（「少ない」の印はホームと同じ決まり。シンプル表示では付かない） */
function tileMaker(s: AppState): (p: Product) => ProductTile {
  const { byProduct } = totals(s.moves)
  const openPids = new Set(s.orders.filter(isOpen).map((o) => o.pid))
  const simple = isSimple(s.settings)
  return (p) => ({
    id: p.id,
    name: p.name,
    img: productImageSrc(p.img),
    cat: p.cat,
    low: stockState(p, byProduct.get(p.id) ?? 0, openPids.has(p.id), simple) === "low",
  })
}

/** よく注文：お気に入り（物品の詳細の ★）に入れた、使っている物品（元のアプリの vFav） */
export function buildFavorites(s: AppState): ProductTile[] {
  const tile = tileMaker(s)
  return activeSorted(s).filter((p) => p.fav).map(tile)
}

export interface WholesalerTab {
  id: string
  name: string
  tone: Tone
  /** この卸がいつもの卸業者になっている、使っている物品の数 */
  count: number
}

export interface WholesalerRow {
  product: ProductTile
  spec: string
  /** メーカー（空のことがある） */
  maker: string
  /** この卸の見積単価（円）。現場看護師と未登録は null */
  price: number | null
}

export interface WholesalerSection {
  categoryId: string
  category: string
  rows: WholesalerRow[]
}

/** 選んでいる卸業者のメーカー1社ぶん（発注先リスト：この卸で、どのメーカーの何を買っているか） */
export interface MakerSection {
  maker: string
  rows: WholesalerRow[]
}

export interface ByWholesalerView {
  wholesalers: WholesalerTab[]
  /** 選んでいる卸業者（見つからなければ先頭） */
  current: string | null
  /** 選んでいる卸業者の物品を、分類ごとに（物品のない分類は入れない） */
  sections: WholesalerSection[]
  /** 同じ物品を、メーカーごとに（五十音順。メーカーが空の物は最後の「メーカー不明」） */
  makers: MakerSection[]
  /** 単価を見せる人か（現場看護師は見ない） */
  showPrice: boolean
}

/**
 * 卸ごとの商品：物品の「いつもの卸業者」で分けて、分類の順に並べる（使っている物品だけ。元のアプリの vByWh）。
 * 出す卸業者は、使っている卸業者と、使っていなくても物品が残っている卸業者
 */
export function buildByWholesaler(s: AppState, selected: string | null, role: Role): ByWholesalerView {
  const active = activeSorted(s)
  const tile = tileMaker(s)
  const showPrice = role !== "staff"
  const wholesalers = s.wholesalers
    .filter((w) => w.active || active.some((p) => p.wh === w.id))
    .map((w) => ({ id: w.id, name: w.name, tone: wholesalerTone(s, w.id), count: active.filter((p) => p.wh === w.id).length }))
  const current = wholesalers.find((w) => w.id === selected)?.id ?? wholesalers[0]?.id ?? null
  const mine = active.filter((p) => p.wh === current)
  const rowOf = (p: Product): WholesalerRow => ({
    product: tile(p),
    spec: p.spec,
    maker: p.maker,
    price: showPrice ? (p.quote[p.wh] ?? null) : null,
  })
  const byMaker = new Map<string, Product[]>()
  for (const p of mine) byMaker.set(p.maker, [...(byMaker.get(p.maker) ?? []), p])
  const makers: MakerSection[] = [...byMaker.entries()]
    .sort(([a], [b]) => Number(a === "") - Number(b === "") || makerYomi(a).localeCompare(makerYomi(b), "ja"))
    .map(([maker, ps]) => ({ maker: maker || "メーカー不明", rows: ps.map(rowOf) }))
  const sections = [...s.categories]
    .sort((a, b) => a.sort - b.sort)
    .map((c) => ({
      categoryId: c.id,
      category: c.name,
      rows: mine
        .filter((p) => p.cat === c.id)
        .map(rowOf),
    }))
    .filter((sec) => sec.rows.length)
  return { wholesalers, current, sections, makers, showPrice }
}
