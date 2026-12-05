// 絞り込みの札（ToggleGroupItem）の形。ホームの分類・履歴の期間と種類・棚卸しの分類・管理の絞り込みで同じ物を使う。
// 選んでいる札は primary の淡い面＋緑の線＋太字（この札だけ色を上書きしてよい）
export const CHIP =
  "h-8 rounded-full bg-card px-3 text-sm data-[state=on]:border-primary/40 data-[state=on]:bg-primary/10 data-[state=on]:font-bold data-[state=on]:text-primary"

/** 札を並べる ToggleGroup：スマホは横に流して1行、タブレット・PC は折り返す */
export const CHIP_ROW = "w-full flex-nowrap overflow-x-auto py-0.5 [scrollbar-width:none] md:flex-wrap"

/**
 * PC のサイドバーで札を縦の一覧にするときの追加（ホームの分類と同じ形）。
 * 左にアイコン、右に名前、線・面なし。選んでいる行は primary の淡い面
 */
export const CHIP_ROW_SIDEBAR = "lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible"
export const CHIP_SIDEBAR =
  "lg:h-9 lg:w-full lg:justify-start lg:rounded-md lg:border-transparent lg:bg-transparent lg:px-3 lg:font-normal lg:data-[state=on]:border-transparent lg:data-[state=on]:bg-primary/10 lg:data-[state=on]:font-semibold"
