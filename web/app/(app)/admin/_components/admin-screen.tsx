"use client"

// 管理（元のアプリの vAdmin の9つの画面に、見積の出力・取り込みを加えた11の画面）。管理者だけ。
// 札は用途ごとの4つの見出し（物品・見る・見積・卸・使う人・設定）に分け、見出しを押すと札が開く
// スマホ・タブレットは上に札を横に流し、PC は左のサイドバーに縦の一覧（ホーム・棚卸しと同じ形）。
// 物品・分類・卸業者・使う人・設定は、変えたその場で保存する（文字は欄を離れたとき）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Calendar03Icon,
  ChartHistogramIcon,
  CheckListIcon,
  Clock01Icon,
  DeliveryTruck01Icon,
  Download04Icon,
  LeftToRightListBulletIcon,
  PackageIcon,
  Settings01Icon,
  Upload04Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { CHIP, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { SidebarCaption, SidebarLayout } from "@/components/app/sidebar-layout"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { ExportScreen } from "./admin-export"
import { ImportScreen } from "./admin-import"
import { CategoriesTab, SettingsTab, UsersTab, WholesalersTab } from "./admin-master"
import { ActiveTab, ExpiryListTab, ProductsTab, TrackTab } from "./admin-products"
import { StatsFilters, StatsTab, type StatsQuery } from "./admin-stats"

const TABS = [
  { key: "products", label: "品物", icon: PackageIcon },
  { key: "active", label: "使う品", icon: CheckListIcon },
  { key: "track", label: "期限", icon: Clock01Icon },
  { key: "expiry", label: "期限一覧", icon: Calendar03Icon },
  { key: "stats", label: "分析", icon: ChartHistogramIcon },
  { key: "export", label: "見積依頼", icon: Download04Icon },
  { key: "import", label: "見積取込", icon: Upload04Icon },
  { key: "categories", label: "分類", icon: LeftToRightListBulletIcon },
  { key: "wholesalers", label: "卸", icon: DeliveryTruck01Icon },
  { key: "users", label: "使う人", icon: UserGroupIcon },
  { key: "settings", label: "設定", icon: Settings01Icon },
] as const

type TabKey = (typeof TABS)[number]["key"]

/** 選んでいる札は、淡い緑の面＋緑の線＋緑の太字（濃い塗りにしない） */
const SELECTED =
  "data-[state=on]:border-primary/50 data-[state=on]:bg-primary/10 data-[state=on]:text-primary lg:data-[state=on]:border-primary/40 lg:data-[state=on]:bg-primary/10 lg:data-[state=on]:font-bold lg:data-[state=on]:text-primary"

/** 用途ごとの見出し。よく使う物品の作業を先頭に置く */
const GROUPS: { label: string; keys: readonly TabKey[] }[] = [
  { label: "品物", keys: ["products", "active", "categories", "track"] },
  { label: "見る", keys: ["stats", "expiry"] },
  { label: "見積と卸", keys: ["export", "import", "wholesalers"] },
  { label: "人と設定", keys: ["users", "settings"] },
]

export function AdminScreen() {
  const [tab, setTab] = React.useState<TabKey>("products")
  // 開いている見出し（はじめは全部とじて、見出しだけ見せる。1つ開くと、ほかはとじる）
  const [openGroup, setOpenGroup] = React.useState<string | null>(null)
  // 購入の統計の年度・見たいこと（札はサイドバー、中身は本文。別の画面に移っても覚えておく）
  const [stats, setStats] = React.useState<StatsQuery>({ year: null, view: "money", sort: "n" })

  return (
    <SidebarLayout
      aside={
        <>
          {/* 見出しを横に1列に並べる。押すと、その見出しの札が下に開く。いま見ている画面がある見出しは、緑の字にする */}
          <div className="flex min-w-0 flex-col gap-1.5 lg:hidden">
            <div className="flex min-w-0 gap-1 rounded-xl bg-muted p-1">
              {GROUPS.map((g) => {
                const open = openGroup === g.label
                const here = g.keys.includes(tab)
                return (
                  <button
                    key={g.label}
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenGroup(open ? null : g.label)}
                    className={cn(
                      "flex min-h-9 min-w-0 flex-1 items-center justify-center rounded-lg px-1 py-1 text-[13px] font-semibold whitespace-nowrap transition-colors",
                      open ? "bg-card shadow-sm" : "hover:bg-card/60",
                      here ? "text-primary" : open ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {g.label}
                  </button>
                )
              })}
            </div>
            {GROUPS.filter((g) => g.label === openGroup).map((g) => (
              <ToggleGroup
                key={g.label}
                type="single"
                variant="outline"
                aria-label={`管理の画面（${g.label}）`}
                value={g.keys.includes(tab) ? tab : ""}
                onValueChange={(v) => {
                  if (!v) return
                  setTab(v as TabKey)
                  setOpenGroup(null)
                }}
                className={cn("w-full flex-nowrap gap-1 rounded-xl bg-card p-2 shadow-sm ring-1 ring-foreground/10", CHIP_ROW_SIDEBAR)}
              >
                {g.keys.map((key) => {
                  const t = TABS.find((x) => x.key === key)!
                  return (
                    <ToggleGroupItem key={t.key} value={t.key} className={cn(CHIP, "h-7 min-w-0 flex-1 px-1.5", CHIP_SIDEBAR, SELECTED)}>
                      <HugeiconsIcon icon={t.icon} strokeWidth={2} data-icon="inline-start" />
                      {t.label}
                    </ToggleGroupItem>
                  )
                })}
              </ToggleGroup>
            ))}
          </div>
          {/* PC：見出しごとに、札を縦に全部出す（ホームの分類の並びと同じ形） */}
          <div className="hidden min-w-0 flex-col gap-4 lg:flex">
            {GROUPS.map((g) => (
              <div key={g.label} className="flex min-w-0 flex-col gap-1">
                <SidebarCaption>{g.label}</SidebarCaption>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  aria-label={`管理の画面（${g.label}・PC）`}
                  value={g.keys.includes(tab) ? tab : ""}
                  onValueChange={(v) => v && setTab(v as TabKey)}
                  className={cn("w-full", CHIP_ROW_SIDEBAR)}
                >
                  {g.keys.map((key) => {
                    const t = TABS.find((x) => x.key === key)!
                    return (
                      <ToggleGroupItem key={t.key} value={t.key} className={cn(CHIP, CHIP_SIDEBAR, SELECTED)}>
                        <HugeiconsIcon icon={t.icon} strokeWidth={2} data-icon="inline-start" />
                        {t.label}
                      </ToggleGroupItem>
                    )
                  })}
                </ToggleGroup>
              </div>
            ))}
          </div>
          {tab === "stats" ? <StatsFilters query={stats} onChange={setStats} /> : null}
        </>
      }
    >
      {tab === "products" ? <ProductsTab /> : null}
      {tab === "active" ? <ActiveTab /> : null}
      {tab === "track" ? <TrackTab /> : null}
      {tab === "expiry" ? <ExpiryListTab /> : null}
      {tab === "stats" ? <StatsTab query={stats} onChange={setStats} /> : null}
      {tab === "export" ? <ExportScreen embedded /> : null}
      {tab === "import" ? <ImportScreen /> : null}
      {tab === "categories" ? <CategoriesTab /> : null}
      {tab === "wholesalers" ? <WholesalersTab /> : null}
      {tab === "users" ? <UsersTab /> : null}
      {tab === "settings" ? <SettingsTab /> : null}
    </SidebarLayout>
  )
}
