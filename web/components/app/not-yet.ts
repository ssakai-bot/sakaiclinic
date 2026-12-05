import { toast } from "sonner"

// デザインの段階で、まだ作っていない画面へのボタンを押したときの知らせ。
// 画面を作ったら呼び出しを消す（grep notYet で残りがわかる）
export function notYet(what: string) {
  toast(`「${what}」は、これから作ります`)
}
