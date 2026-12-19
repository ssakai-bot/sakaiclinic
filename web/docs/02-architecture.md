# 2. システムの仕組み

この章では、新しいアプリが**どんな部分からできていて、それぞれが何をしているか**を図で説明します。
むずかしい言葉は、出てきたところで説明します（まとめは [09-glossary.md](09-glossary.md)）。

## 2.1 全体の図 — どこで何が動いているか

アプリは大きく3つの場所にまたがって動いています。

```mermaid
flowchart TB
  subgraph DEV["① 作る人の PC（開発）"]
    SRC["ソースコード<br/>web/ の中のファイル"]
    BUILD["ビルド<br/>npm run build<br/>（ブラウザが読める形に組み立てる）"]
    SRC --> BUILD
  end
  subgraph SERVER["② 公開する所（Vercel）"]
    NEXT["組み立て済みのページ（web/out）<br/>ビルドのときに描いておいた最初の画面"]
    IMG["物品の写真<br/>public/img/P-001.jpg …"]
    LEG["元のアプリ（予備）<br/>/legacy/"]
  end
  subgraph PHONE["③ 使う人の端末（スマホ・タブレット・PC）"]
    BROWSER["ブラウザ<br/>画面を表示し、ボタンの操作を受け付ける"]
    CAM["カメラ<br/>QR を読む"]
    CAM --> BROWSER
  end
  subgraph SUPA["④ Supabase"]
    AUTH["ログイン"]
    DB[("データベース")]
  end
  BUILD -- "公開（デプロイ）" --> SERVER
  BROWSER -- "① 画面をください" --> NEXT
  NEXT -- "② 描いておいた画面とプログラム" --> BROWSER
  BROWSER -- "写真をください" --> IMG
  BROWSER -- "③ ログイン" --> AUTH
  BROWSER <-- "④ データを読み書き" --> DB
```

ポイントは3つです。

1. **公開する所（Vercel）は、画面のプログラムと写真を渡すだけ**です。アプリはビルドのときに**静的なファイル**（HTML・JS・CSS）として書き出してあります（`next.config.ts` の `output: "export"`、[08-decisions.md](08-decisions.md) D21）。
2. **データは Supabase にあります。** ブラウザはログインしたあと、Supabase から直接読み込みます（[10-supabase.md](10-supabase.md)）。
3. 「使った」などの操作は**ブラウザの中で計算して、変わったぶんを Supabase に書き込みます**。だれが何を読み書きできるかは、データベースが確かめます。

> **静的なファイルと同梱データ**：アプリのファイルに同梱している例のデータは、ログインでは守れません。
> 本番運用の前に整理します（[issue #4](https://github.com/ssakai-bot/sakaiclinic/issues/4)）。

## 2.2 アプリの中の4つの層

新しいアプリのいちばん大事な考え方は、**役目ごとに4つの層に分けた**ことです。
元のアプリでは、1つの関数の中で「計算して、画面の HTML を作って、保存する」をまとめて行っていました。
新しいアプリでは、それぞれを別の場所に分けています。

```mermaid
flowchart TB
  UI["<b>① 画面</b><br/>app/ ・ components/<br/>ボタン・一覧・シートを描く<br/>押されたら②や④に頼む"]
  VIEW["<b>② 画面用の形を作る</b><br/>lib/view/<br/>データから、画面に出す形を作る<br/>（例：ホームの「定数以下」の一覧）"]
  DOMAIN["<b>③ 在庫の決まり</b><br/>lib/domain/<br/>在庫の数え方・発注の状態・CSV など<br/>計算だけ。画面も保存も知らない"]
  STORE["<b>④ データの置き場所</b><br/>lib/store/store.tsx<br/>データを持ち、操作を受け付け、保存する"]
  SAVE[("Supabase<br/>（lib/supabase/shared.ts）")]

  UI -- "画面に出す形をください" --> VIEW
  VIEW -- "在庫の数は？" --> DOMAIN
  UI -- "使った を記録して" --> STORE
  STORE -- "新しいデータを計算して" --> DOMAIN
  STORE -- "保存" --> SAVE
  STORE -- "データが変わりました" --> UI
```

| 層 | 場所 | 役目 | たとえるなら |
|---|---|---|---|
| ① 画面 | `app/`、`components/` | ボタン・一覧・シートを描く。押されたら④に頼む | お店の売り場 |
| ② 画面用の形 | `lib/view/` | データから「画面に出す形」を作る | 売り場に並べる前の値札づけ |
| ③ 在庫の決まり | `lib/domain/` | 在庫の数え方、発注の状態、CSV の読み書きなど。**計算だけ** | 店のルールブック |
| ④ データの置き場所 | `lib/store/store.tsx` | データを1つ持ち、操作を受け付け、保存する | 倉庫と帳簿 |

### なぜ分けるのか

- **③ 在庫の決まり** は、画面にも保存場所にも関係しません。だから、保存場所を localStorage から Supabase に変えたときも、**決まりのコードはそのまま使えました**。
- **① 画面** は、データを直接読まず、② が作った形だけを受け取ります。だから、**データの形が変わっても、画面のコードはあまり変わりません**。
- **④ 置き場所** は `lib/store/store.tsx` が受け持ち、表との読み替えは `lib/supabase/shared.ts` にまとめています。置き場所を変えるときに直す場所が決まっています。

## 2.3 フォルダの地図

```text
web/
├── app/                         ← 画面（ページ）。フォルダ名がそのままアドレスになる
│   ├── layout.tsx               ← すべての画面の外枠（書体・トースト・ダークモード）
│   ├── globals.css              ← 色・文字の大きさ・印刷などの決まり（CSS）
│   ├── (app)/                   ← アプリの画面のまとまり（かっこの名前はアドレスに出ない）
│   │   ├── layout.tsx           ← アプリの外枠（データの置き場所・シートを用意）
│   │   ├── page.tsx             ← ホーム「今日の在庫」  … /
│   │   ├── _components/         ← ホームの中身（_ が付くフォルダはアドレスにならない）
│   │   ├── history/             ← 履歴                 … /history
│   │   ├── stocktake/           ← 棚卸し               … /stocktake
│   │   ├── admin/               ← 管理（9つのタブ）     … /admin
│   │   ├── export/              ← 見積依頼データの出力   … /export
│   │   ├── import/              ← 見積の取り込み        … /import
│   │   ├── qr/                  ← QRラベルの印刷        … /qr
│   │   └── more/                ← その他のメニュー      … /more
│   └── design-system/           ← 見た目の決まりの確認ページ … /design-system
│
├── components/
│   ├── ui/                      ← shadcn/ui の基本の部品（ボタン・入力欄など）。なるべく手を入れない
│   └── app/                     ← このアプリ専用の部品（上の帯・写真・QR など）
│       └── sheets/              ← 作業のシート（詳細・使った・発注・納品 …）
│
├── lib/
│   ├── domain/                  ← ③ 在庫の決まり（計算だけ）
│   │   ├── types.ts             ←   データの形（物品・ロット・出入り・発注 …）
│   │   ├── stock.ts             ←   在庫の数・状態の計算
│   │   ├── actions.ts           ←   使った・入荷・取り消し・発注・棚卸しの計算
│   │   ├── master.ts            ←   物品・分類・卸業者・使う人・設定を直す計算
│   │   ├── quote.ts             ←   見積の CSV の出力・読み込み
│   │   ├── qr.ts                ←   QR のアドレスの作り方・読み方
│   │   └── dates.ts             ←   日本時間の日付の計算
│   ├── view/                    ← ② 画面用の形を作る（画面ごとに1ファイル）
│   ├── store/store.tsx          ← ④ データの置き場所
│   ├── supabase/                ← Supabase の接続先（config.ts）と読み書き（shared.ts）
│   └── demo/                    ← 例のデータ（元のアプリの seed() の結果など）
│
├── supabase/                    ← データベースの表と権限を作る SQL
├── public/img/                  ← 物品の写真（P-001.jpg …）
├── docs/                        ← この解説
├── DESIGN.md                    ← 見た目の決まり
└── package.json                 ← 使う部品（ライブラリ）の一覧と、起動の命令
```

## 2.4 画面はどう組み立てられているか

Next.js では、**外側の枠（layout）の中に、内側の枠や画面がはめ込まれる**形で画面ができます。
ホームを開いたときの組み立ては、次のようになっています。

```mermaid
flowchart TB
  A["app/layout.tsx<br/>html・書体・ダークモード・トーストの置き場所"]
  B["app/(app)/layout.tsx → AppProviders<br/>アプリ全体で使う物を用意する"]
  G0["AuthGate<br/>ログインした職員だけを通す"]
  C["StoreProvider<br/>④ データの置き場所"]
  D["SheetsProvider<br/>作業のシートを出す場所（1つだけ）"]
  E["app/(app)/page.tsx<br/>ホームのページ"]
  F["AppPage<br/>上の帯（題・メニュー）＋本文"]
  G["HomeScreen<br/>今日の在庫の中身"]
  H["QrUseHandler<br/>QR から開いたときの ?use= を受け取る"]
  A --> B --> G0 --> C --> D
  D --> E --> F --> G
  D --> H
```

- **Provider（プロバイダー）** とは：中にあるすべての部品に、同じデータや機能を渡すための React の部品です。
  `StoreProvider` の中にある部品は、どこからでも `useStore()` と書くだけでデータを使えます。
- **シートは1か所だけ**（`SheetsProvider`）で描きます。どの画面からでも `useSheets().openDetail("P-001")` のように頼むと、
  そこにシートが出ます。シートの中から別のシートを重ねて開くこともできます（左上の ‹ で戻る）。

## 2.5 画面を開いたときに起きること

新しいアプリは、ビルドのときに静的なファイルとして書き出してあります。
開くと、まずログインを確かめ、Supabase のデータを読み終えてから画面を出します。

```mermaid
sequenceDiagram
  participant U as 使う人
  participant B as ブラウザ
  participant S as Vercel
  participant D as Supabase
  U->>B: アドレスを開く
  B->>S: 画面をください
  S-->>B: 画面とプログラム
  B->>D: ログインしている？
  D-->>B: していなければ、ログインの画面
  B->>D: 職員の表にある？
  B->>D: 全部のデータを読む
  D-->>B: 役割で読める物だけ
  B->>U: 画面を表示
```

> データを読み終える前は画面を出しません。例のデータを直してしまわないためです。
> QR から開いたとき（`?use=`）も、読み終えてから記録します（`components/app/qr-use-handler.tsx`）。

## 2.6 使っている技術と、その役目

| 名前 | 何か | このアプリでの役目 |
|---|---|---|
| **Next.js** 16 | React を使ってウェブアプリを作る枠組み | ページの道（アドレス）、最初の画面を描いておくこと（今はビルドのとき。D21）、ビルド |
| **React** 19 | 画面を「部品（コンポーネント）」の組み合わせで作る仕組み | すべての画面と部品 |
| **TypeScript** | JavaScript に「データの形のチェック」を足した言葉 | 書いた時点で、データの形の誤りを見つける |
| **Tailwind CSS** v4 | クラス名で見た目を決める CSS の道具 | 余白・配置・色 |
| **shadcn/ui**（Radix） | よく使う部品（ボタン・シート・タブ…）の型紙 | `components/ui/` の部品。キーボード操作・読み上げにも対応 |
| **Hugeicons** | アイコンの集まり | ボタン・一覧のアイコン |
| **sonner** | 画面の下に出るお知らせ（トースト） | 「取り消す」付きのお知らせ |
| **qrcode-generator** | QR の絵を作る | QRラベルの印刷（元のアプリと同じ部品） |
| **jsQR** | カメラの映像から QR を読む | ブラウザに読む機能（BarcodeDetector）がないときだけ使う（元のアプリと同じ部品） |
| **zxing-wasm** | 箱のバーコードの写真から JAN を読む | 使うときだけ読み込む。本体（wasm）もアプリに入れて配る |
| **Supabase**（supabase-js） | データベース・ログインのサービスと、その部品 | ログイン、データの読み書き、ほかの端末の変更の知らせ |
| **next-themes** | ライト／ダークの切り替え | 端末の設定に合わせる |
| **Noto Sans JP**（fontsource） | 日本語の書体 | アプリに同梱（インターネットから取りに行かない） |

元のアプリは qrcode-generator と jsQR をインターネット（CDN）から読み込んでいましたが、
新しいアプリでは**アプリに同梱**しています。通信が不安定でも動くようにするためです。

## 2.7 役割（現場看護師・在庫担当・管理者）による違い

使う人の役割は、データの中の `User.role` に入っています。画面は役割を見て、出す物を変えます。

```mermaid
flowchart LR
  STAFF["現場看護師<br/>staff"]
  BUYER["在庫担当<br/>buyer"]
  ADMIN["管理者<br/>admin"]
  HOME["ホーム・詳細<br/>使った・発注"]
  RECV["入荷・納品の登録<br/>使用期限の登録"]
  HIST["履歴・棚卸し<br/>QRラベルの印刷"]
  MASTER["管理（9タブ）<br/>見積の出力・取り込み"]
  STAFF --> HOME
  BUYER --> HOME
  BUYER --> RECV
  BUYER --> HIST
  ADMIN --> HOME
  ADMIN --> RECV
  ADMIN --> HIST
  ADMIN --> MASTER
```

- メニューの項目と、それを使える役割は `components/app/more-menu.ts` の1か所で決めています。
- アドレスを直接開いたときのために、各ページは `RoleGate`（`components/app/role-gate.tsx`）で守っています。
- 使う人は**ログインした本人**です。役割は職員の表（`staff`）で決まります。「使う人の切り替え」は、ログインを使わないときだけ出ます。

> 画面の出し分けに加えて、**データベース（RLS）も役割を確かめます**。画面をいじっても、決まりに合わない読み書きは断られます。
> 役割ごとの表は [10-supabase.md](10-supabase.md) §10.5 にあります。

## 2.8 画面の幅による違い

| 幅 | 端末 | 主な違い |
|---|---|---|
| 〜767px | スマホ | 1列。シートは下から出る。検索欄は虫眼鏡で開く |
| 768〜1023px | タブレット | 広く使う。シートは右から出る |
| 1024px〜 | PC | 左にサイドバー（絞り込み）、右に本文 |

くわしくは [../DESIGN.md](../DESIGN.md) の §1.1 を見てください。
