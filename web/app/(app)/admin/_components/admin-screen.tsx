"use client"

// 管理（元のアプリの vAdmin と同じ9つの画面）。管理者だけ。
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
  LeftToRightListBulletIcon,
  PackageIcon,
  Settings01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import { cn } from "cn"

import { CHIP, CHIP_ROW, CHIP_ROW_SIDEBAR, CHIP_SIDEBAR } from "@/components/app/chip"
import { SidebarCaption, SidebarLayout } from "@/components/app/sidebar-layout"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

import { CategoriesTab, SettingsTab, UsersTab, WholesalersTab } from "./admin-master"
import { ActiveTab, ExpiryListTab, ProductsTab, TrackTab } from "./admin-products"
import { StatsFilters, StatsTab, type StatsQuery } from "./admin-stats"

const TABS = [
  { key: "products", label: "物品", icon: PackageIcon },
  { key: "active", label: "使う物品", icon: CheckListIcon },
  { key: "track", label: "期限の対象", icon: Clock01Icon },
  { key: "expiry", label: "期限の一覧", icon: Calendar03Icon },
  { key: "stats", label: "購入の統計", icon: ChartHistogramIcon },
  { key: "categories", label: "分類", icon: LeftToRightListBulletIcon },
  { key: "wholesalers", label: "卸業者", icon: DeliveryTruck01Icon },
  { key: "users", label: "使う人", icon: UserGroupIcon },
  { key: "settings", label: "設定", icon: Settings01Icon },
] as const

type TabKey = (typeof TABS)[number]["key"]

export function AdminScreen() {
  const [tab, setTab] = React.useState<TabKey>("products")
  // 購入の統計の年度・見たいこと（札はサイドバー、中身は本文。別の画面に移っても覚えておく）
  const [stats, setStats] = React.useState<StatsQuery>({ year: null, view: "money", sort: "n" })

  return (
    <SidebarLayout
      aside={
        <>
          <div className="flex min-w-0 flex-col gap-2">
            <SidebarCaption>管理</SidebarCaption>
            <ToggleGroup
              type="single"
              variant="outline"
              aria-label="管理の画面"
              value={tab}
              onValueChange={(v) => v && setTab(v as TabKey)}
              className={cn(CHIP_ROW, CHIP_ROW_SIDEBAR)}
            >
              {TABS.map((t) => (
                <ToggleGroupItem key={t.key} value={t.key} className={cn(CHIP, CHIP_SIDEBAR)}>
                  <HugeiconsIcon icon={t.icon} strokeWidth={2} data-icon="inline-start" />
                  {t.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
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
      {tab === "categories" ? <CategoriesTab /> : null}
      {tab === "wholesalers" ? <WholesalersTab /> : null}
      {tab === "users" ? <UsersTab /> : null}
      {tab === "settings" ? <SettingsTab /> : null}
    </SidebarLayout>
  )
}
