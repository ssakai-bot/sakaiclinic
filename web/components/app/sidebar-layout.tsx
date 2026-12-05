import { cn } from "cn"

/**
 * PC（1024px〜）で、左に止めておくサイドバー（13rem）＋右に本文1列にする画面の外枠（ホームと同じ形）。
 * スマホ・タブレットはサイドバーの中身が本文の上に来る。
 * サイドバーの上端は、本文の上端（上の帯 64px ＋ 本文の上の余白 8px）に止める。
 * それより下に止めると、スクロールしていないときもサイドバーが下にずれる
 */
export function SidebarLayout({
  top,
  aside,
  children,
  className,
}: {
  /**
   * 本文の上に置く物（検索欄など。ホームと同じ置き方）。
   * スマホ・タブレットは一番上（サイドバーの中身より上）、PC は本文の列の一番上で、サイドバーはその行から始まる
   */
  top?: React.ReactNode
  aside: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-(--page-gap) lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start",
        top != null && "lg:grid-rows-[auto_1fr]",
        className
      )}
    >
      {top != null ? <div className="min-w-0 lg:col-start-2 lg:row-start-1">{top}</div> : null}
      <aside
        className={cn(
          "flex min-w-0 flex-col gap-(--page-gap) lg:sticky lg:top-[calc(4.5rem+env(safe-area-inset-top))] lg:col-start-1 lg:row-start-1 lg:gap-6",
          top != null && "lg:row-span-2"
        )}
      >
        {aside}
      </aside>
      <div className={cn("flex min-w-0 flex-col gap-(--page-gap) lg:col-start-2", top != null ? "lg:row-start-2" : "lg:row-start-1")}>
        {children}
      </div>
    </div>
  )
}

/** サイドバーの中の小見出し（「分類で絞り込む」など）。PC だけ出す */
export function SidebarCaption({ children }: { children: React.ReactNode }) {
  return <p className="type-caption hidden px-1 lg:block">{children}</p>
}
