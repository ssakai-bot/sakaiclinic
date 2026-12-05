/**
 * 中身の幅と左右の余白。上の帯（AppHeader）と中身（AppPage）で同じ物を使い、左右の端をそろえる。
 * スマホは1列（512px まで）。タブレット・PC は画面いっぱいに使い（決まった最大幅で左右に大きな空きを作らない）、
 * とても広い画面（1920px 超）だけ止める。左右の余白は --page-gap（globals.css。上下の間隔と同じ値で、幅に合わせて伸び縮み）
 */
export const PAGE_WIDTH = "mx-auto w-full max-w-lg px-(--page-gap) md:max-w-[120rem]"
