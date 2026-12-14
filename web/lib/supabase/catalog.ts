"use client"

// 発注先リスト（catalog の表）の読み書き。管理者だけが使える（supabase/catalog.sql）
import type { CatalogItem } from "@/lib/domain/catalog"

import { getSupabase } from "./client"

export async function findInCatalog(jan: string): Promise<CatalogItem | null> {
  const { data, error } = await getSupabase()
    .from("catalog")
    .select("jan, name, spec, maker, wholesaler_id, quotes")
    .eq("jan", jan)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return {
    jan: data.jan as string,
    name: data.name as string,
    spec: data.spec as string,
    maker: data.maker as string,
    wh: data.wholesaler_id as string | null,
    quote: data.quotes as Record<string, number>,
  }
}

/** 一覧を入れ替える。先に全部を書き、うまくいったら今回の一覧にない行を消す（途中で失敗しても、前の中身が残る） */
export async function replaceCatalog(
  items: readonly CatalogItem[]
): Promise<void> {
  const db = getSupabase()
  const importedAt = new Date().toISOString()
  for (let i = 0; i < items.length; i += 200) {
    const { error } = await db.from("catalog").upsert(
      items.slice(i, i + 200).map((c) => ({
        jan: c.jan,
        name: c.name,
        spec: c.spec,
        maker: c.maker,
        wholesaler_id: c.wh,
        quotes: c.quote,
        imported_at: importedAt,
      }))
    )
    if (error) throw error
  }
  const { error } = await db
    .from("catalog")
    .delete()
    .lt("imported_at", importedAt)
  if (error) throw error
}
