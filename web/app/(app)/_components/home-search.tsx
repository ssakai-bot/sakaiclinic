"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { Search01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/components/ui/button"

/**
 * ホームの検索。上の帯のボタン（HomeSearchButton）と、中身の検索欄（HomeScreen）で状態を分け合う。
 * スマホ：検索欄はふだん隠し、帯の虫眼鏡ボタンで出し入れする。
 * タブレット・PC：検索欄はいつも出す（虫眼鏡ボタンは出さない）。
 * 検索欄の下の分類の札（すべて・お気に入り・分類）も、検索欄と一緒に出し入れする。
 */
interface HomeSearchState {
  /** スマホで検索欄を出しているか */
  open: boolean
  query: string
  setQuery: (q: string) => void
  /** 選んでいる分類の札（"all"＝すべて、"fav"＝お気に入り、ほかは Category.id）。複数選べる */
  cats: string[]
  setCats: (cats: string[]) => void
  toggle: () => void
  inputRef: React.RefObject<HTMLInputElement | null>
}

const HomeSearchContext = React.createContext<HomeSearchState | null>(null)

export const HOME_SEARCH_ID = "home-search"

export function HomeSearchProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [cats, setCats] = React.useState<string[]>([])
  const inputRef = React.useRef<HTMLInputElement | null>(null)

  const toggle = React.useCallback(() => {
    if (open) {
      // 閉じるときは文字も分類の札も消して、ふだんの一覧に戻す
      setOpen(false)
      setQuery("")
      setCats([])
      return
    }
    // 開いたらすぐ打てるように入力欄へ。iOS は押した処理の中で focus しないとキーボードが出ないので、
    // 先に描き終えて（flushSync）から同じ処理の中で focus する。入力欄は 16px なので拡大はされない
    flushSync(() => setOpen(true))
    inputRef.current?.focus()
  }, [open])

  const value = React.useMemo(
    () => ({ open, query, setQuery, cats, setCats, toggle, inputRef }),
    [open, query, cats, toggle]
  )
  return (
    <HomeSearchContext.Provider value={value}>
      {children}
    </HomeSearchContext.Provider>
  )
}

export function useHomeSearch(): HomeSearchState {
  const ctx = React.useContext(HomeSearchContext)
  if (!ctx) throw new Error("useHomeSearch は HomeSearchProvider の中で使う")
  return ctx
}

/** 上の帯の虫眼鏡ボタン（スマホだけ）。押すたびに検索欄を出す・隠す */
export function HomeSearchButton() {
  const { open, toggle } = useHomeSearch()
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      className="md:hidden"
      aria-label={open ? "検索を閉じる" : "物品を探す"}
      aria-expanded={open}
      aria-controls={HOME_SEARCH_ID}
      onClick={toggle}
    >
      {/* 帯の主なボタンなので、ふつうのアイコン（16px）より大きい 24px */}
      <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-6" />
    </Button>
  )
}

