// 卸業者を見分ける色（globals.css の tone-1〜5）を、画面の部品で使うクラス名にしたもの。
// 卸業者の名前を出すところ（発注済みのカード・納品済みの行など）は、どこでもここから色を取る。
// Tailwind はクラス名を文字のまま探すので、番号から組み立てずに全部書いておく
import type { Tone } from "@/lib/view/home"

export const TONE: Record<Tone, { ring: string; text: string }> = {
  1: { ring: "ring-tone-1", text: "text-tone-1" },
  2: { ring: "ring-tone-2", text: "text-tone-2" },
  3: { ring: "ring-tone-3", text: "text-tone-3" },
  4: { ring: "ring-tone-4", text: "text-tone-4" },
  5: { ring: "ring-tone-5", text: "text-tone-5" },
}
