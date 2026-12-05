# さいとう内科クリニック 在庫管理（新しいアプリ）

医療材料・消耗品の在庫を、スマホ・タブレット・PC で管理するアプリです。
リポジトリの一番上にある元のアプリ（`zaiko.html`）の決まりをそのまま受け継ぎ、
Next.js ＋ TypeScript で作り直しました。

- 仕組みの解説（教材）：[docs/README.md](docs/README.md) ← **はじめての方はここから**
- 見た目の決まり：[DESIGN.md](DESIGN.md)

## できること

| 画面 | できること | 使える人 |
|---|---|---|
| 今日の在庫（ホーム） | 定数以下・発注済み・期限間近をひと目で。品名・分類で探す。QR を読んで「使った」 | 全員 |
| 物品の詳細 | 在庫・定数・期限ごとの数・発注中・最近の出入り。使った・発注・入荷の入口 | 全員（単価などは在庫担当・管理者） |
| 使った・発注 | 数を決めて記録。7秒間は取り消せる | 全員 |
| 納品・入荷の登録、使用期限の登録 | 届いた数と使用期限を記録 | 在庫担当・管理者 |
| 履歴 | いつ・だれが・何を・いくつ。自分の操作を取り消せる | 在庫担当・管理者 |
| 棚卸し | 数えた数を入れて、アプリの数を直す | 在庫担当・管理者 |
| QRラベルの印刷 | 物品ごとの QR を A4 に印刷（スマホで読むと「使った」） | 在庫担当・管理者 |
| 管理 | 物品・分類・卸業者・使う人・設定、購入の統計 | 管理者 |
| 見積依頼データの出力・見積の取り込み | 卸業者とやりとりする CSV。一番安い卸を発注先に | 管理者 |

## 動かし方

必要な物：[Node.js](https://nodejs.org/)（20 以上）

```bash
cd web
npm install        # 初回だけ。使う部品をダウンロードする
npm run dev        # 開発用のサーバーを起動する
```

ブラウザで `http://localhost:3000` を開きます。最初は例のデータ（元のアプリの `seed()` の結果）で動きます。

- 役割を試すには：右上のメニュー →「使う人の切り替え（試作用）」
- 最初の状態に戻すには：管理者でメニュー →「例のデータに戻す」
- データはその端末のブラウザ（localStorage）に保存されます。ほかの端末とは共有されません（[docs/07-roadmap.md](docs/07-roadmap.md)）

## よく使う命令

| 命令 | すること |
|---|---|
| `npm run dev` | 開発用のサーバーを起動（保存すると画面が自動で変わる） |
| `npm run build` | 本番用に組み立てる |
| `npm run start` | 組み立てた物を動かす |
| `npm run typecheck` | データの形の誤りがないか確かめる（TypeScript） |
| `npm run lint` | 書き方の誤りがないか確かめる（ESLint） |
| `npm run format` | コードの書き方（空白・改行）をそろえる（Prettier） |

## フォルダの地図（くわしくは [docs/02-architecture.md](docs/02-architecture.md)）

```text
app/            画面（フォルダ名がアドレス）
components/ui/  shadcn/ui の基本の部品
components/app/ このアプリ専用の部品・作業のシート
lib/domain/     在庫の決まり（計算だけ）
lib/view/       画面に出す形を作る
lib/store/      データの置き場所（localStorage）
lib/demo/       例のデータ
public/img/     物品の写真
docs/           仕組みの解説
```

## 使っている主な技術

Next.js 16 ／ React 19 ／ TypeScript ／ Tailwind CSS v4 ／ shadcn/ui（Radix、style Mira）／ Hugeicons ／ sonner ／ qrcode-generator ／ jsQR

## 開発の決まり

- コードのコメント・文書は日本語で書く。
- 在庫の決まりを変えるときは `lib/domain/` を直し、元のアプリとの違いを [docs/08-decisions.md](docs/08-decisions.md) に書く。
- 見た目を変えるときは [DESIGN.md](DESIGN.md) も直す。
- `components/ui/` の shadcn の部品は、なるべく直接直さない（更新を受け取れるように）。
- キー・パスワードは `.env.local` に書き、GitHub には上げない。
