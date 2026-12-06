// 卸業者を見分ける色（globals.css の tone-1〜5）を、画面の部品で使うクラス名にしたもの。
// 卸業者の名前を出すところ（発注済みのカード・納品済みの行など）は、どこでもここから色を取る。
// Tailwind はクラス名を文字のまま探すので、番号から組み立てずに全部書いておく
import type { Tone } from "@/lib/view/home"

export const TONE: Record<
  Tone,
  {
    ring: string
    text: string
    /** 小さな丸の印（卸ごとの商品の切り替え） */
    dot: string
    /** 選んでいる切り替えボタンの淡い面と下の線（卸ごとの商品） */
    selected: string
  }
> = {
  1: { ring: "ring-tone-1", text: "text-tone-1", dot: "bg-tone-1", selected: "data-[state=on]:bg-tone-1/12 data-[state=on]:border-tone-1" },
  2: { ring: "ring-tone-2", text: "text-tone-2", dot: "bg-tone-2", selected: "data-[state=on]:bg-tone-2/12 data-[state=on]:border-tone-2" },
  3: { ring: "ring-tone-3", text: "text-tone-3", dot: "bg-tone-3", selected: "data-[state=on]:bg-tone-3/12 data-[state=on]:border-tone-3" },
  4: { ring: "ring-tone-4", text: "text-tone-4", dot: "bg-tone-4", selected: "data-[state=on]:bg-tone-4/12 data-[state=on]:border-tone-4" },
  5: { ring: "ring-tone-5", text: "text-tone-5", dot: "bg-tone-5", selected: "data-[state=on]:bg-tone-5/12 data-[state=on]:border-tone-5" },
}
