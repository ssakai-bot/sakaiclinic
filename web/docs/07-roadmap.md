# 7. これからの計画 — 公開（Vercel）とデータの共有（Supabase）

今の新しいアプリは、元のアプリと同じく**データがその端末の中だけ**にあります。
この章では、**クリニックの全員が同じデータを見られる**ようにするまでの道すじを説明します。

> この章は「計画」です。まだ作っていません。金額・無料枠などは 2026年12月 時点で調べた物で、変わることがあります。決める前に公式の料金ページで確かめてください。

## 7.1 ゴールの姿

```mermaid
flowchart TB
  subgraph USERS["クリニックの端末"]
    N1["看護師のスマホ<br/>（QR で使った）"]
    N2["処置室のタブレット"]
    B1["在庫担当の PC<br/>（発注・納品・棚卸し）"]
    A1["管理者の PC<br/>（見積・管理）"]
  end
  subgraph VERCEL["Vercel（アプリを公開する場所）"]
    APP["新しいアプリ<br/>https://（アプリのアドレス）"]
  end
  subgraph SUPA["Supabase（みんなのデータの置き場所）"]
    AUTH["ログイン<br/>Supabase Auth"]
    DB[("データベース<br/>PostgreSQL<br/>物品・ロット・出入り・発注")]
    RLS["行ごとの守り<br/>RLS（役割で読める・書ける物を決める）"]
    STORAGE[("写真の置き場所<br/>Supabase Storage")]
  end
  N1 & N2 & B1 & A1 -- "https" --> APP
  APP -- "ログイン" --> AUTH
  APP -- "読む・書く" --> RLS --> DB
  APP -- "写真" --> STORAGE
```

| 今 | ゴール |
|---|---|
| データはその端末の中だけ | **全員が同じ1つのデータ**を見る。スマホで「使った」を押すと、PC にもすぐ出る |
| 「使う人の切り替え」でだれにでもなれる（試作） | **自分のアカウントでログイン**。役割はサーバーで決まる |
| 役割のチェックは画面だけ | **データベースが役割を確かめる**（RLS）。画面をいじっても見られない・書けない |
| 写真は localStorage（容量が小さい） | 写真は Supabase Storage |
| 公開していない（または元のアプリだけ） | Vercel で https のアドレスに公開。QR のカメラも使える |

## 7.2 進め方（段階）

```mermaid
flowchart LR
  A["段階A<br/>Vercel で公開<br/>（データは今のまま端末の中）"]
  B["段階B<br/>Supabase に<br/>データを移す"]
  C["段階C<br/>ログインと<br/>役割の守り"]
  D["段階D<br/>運用の準備<br/>バックアップ・移行"]
  E["段階E<br/>そのほかの<br/>改善"]
  A --> B --> C --> D --> E
```

1段ずつ進め、各段階で**現場で試してもらってから**次に進む想定です。
段階B と C は、実際には一緒に作ることになります（データを共有するなら、だれが書いたかが要るため）。

---

## 7.3 段階A：Vercel で公開する

### 何をするか

**Vercel**（バーセル）は、Next.js を作っている会社のサービスで、GitHub のリポジトリとつなぐと、
コードを push するたびに自動でアプリを組み立てて公開してくれます。

```mermaid
sequenceDiagram
  actor Dev as 作る人
  participant GH as GitHub
  participant V as Vercel
  actor User as 使う人
  Dev->>GH: コードを push
  GH->>V: 変わりました
  V->>V: npm run build（組み立て）
  alt main ブランチ
    V->>V: 本番のアドレスに公開
  else ほかのブランチ・PR
    V->>V: 確認用のアドレス（プレビュー）に公開
  end
  User->>V: https のアドレスを開く
```

### 手順

1. Vercel で**新しいプロジェクト**を作り、このリポジトリを選ぶ
2. **Root Directory を `web` にする**（リポジトリの一番上には元のアプリがあるため。ここが大事）
3. Framework は Next.js（自動で選ばれる）。ほかは初期値のまま
4. 公開されたアドレスを、QRラベルの印刷の画面の「QRに入れるアプリのアドレス」に使う

### 元のアプリとの関係

- 元のアプリ（今の公開先）は**そのまま**残せます。新しいアプリは**別のプロジェクト・別のアドレス**になります。
- 2つのアプリはアドレスが違うので、localStorage のデータも混ざりません。
- 本番を新しいアプリに切り替えるのは、段階B・C が終わってから決めればよい、という形にできます。

### 気をつけること

- **料金**：Vercel の Hobby（無料）プランは**個人の非商用**のためのものです。クリニックの業務で使うなら **Pro プラン**（有料）が必要です（[Vercel の公正利用の決まり](https://vercel.com/docs/limits/fair-use-guidelines)）。
- **だれでも開ける**：アドレスを知っていればだれでも開けます。段階A のデータは端末の中なので漏れる心配は少ないですが、気になる場合は Vercel の「Deployment Protection」でパスワードをかけられます。
- **日付**：Vercel のサーバーは世界標準時（UTC）で動きます。このアプリは日付をすべて日本時間で計算しているので問題ありません（`lib/domain/dates.ts`）。

### いまの Vercel の状態（2026年12月に確かめたこと）

この PR を出したときに分かった、**今の公開の状態**と、**公開までにすること**をまとめます。

#### (1) リポジトリと Vercel はつながっている

- GitHub のリポジトリには Vercel のアプリが入っていて、push するたびに Vercel が組み立てを試みます（PR に「Vercel」というチェックが自動で付きます）。
- 今の Vercel のプロジェクトは、リポジトリの**一番上**（`zaiko.html` がある所）を公開しています。新しいアプリ（`web/`）は、まだどこにも公開されていません。

#### (2) `https://sakaiclinic.vercel.app/` を開くと「404 NOT_FOUND」になる

| アドレス | 結果 |
|---|---|
| `https://sakaiclinic.vercel.app/` | **404 NOT_FOUND**（「This page doesn't exist」） |
| `https://sakaiclinic.vercel.app/zaiko.html` | 正しく開く |

- **原因**：Vercel は、アドレスの最後が `/` のとき **`index.html`** を探します。リポジトリの一番上には `zaiko.html` しかなく `index.html` がないので、一番上のアドレスだけ「ない」と答えています。公開そのものは正常です。
- 404 の画面の下の `icn1::…` は Vercel の受付番号です（`icn1` はソウルの拠点という意味で、原因とは関係ありません）。
- **直し方（おすすめ）**：リポジトリの一番上に `vercel.json` を置き、`/` を `zaiko.html` につなぎます。`zaiko.html` は変えず、今の `/zaiko.html` のアドレス（ブックマーク・QR）もそのまま使えます。

```json
{
  "rewrites": [{ "source": "/", "destination": "/zaiko.html" }]
}
```

- ほかの直し方：`index.html` を作って `zaiko.html` へ移動させる（アドレス欄に `/zaiko.html` が出る）、`zaiko.html` の名前を `index.html` に変える（今の `/zaiko.html` のアドレスが使えなくなる）。

#### (3) 協力者のコミットは、Vercel の無料プランでは公開されない

PR の「Vercel」のチェックは、次の理由で失敗しています。

> Git author hsu3046 must have access to the project on Vercel to create deployments.

- Vercel の **Hobby（無料）プランは、非公開（private）のリポジトリでの共同作業に対応していません**。Hobby では、**コミットを書いた人がその Vercel のチームの持ち主のときだけ**公開されます（[Vercel の説明](https://vercel.com/docs/deployments/troubleshoot-project-collaboration)）。
- このリポジトリは今 **非公開**です。そのため、持ち主（`ssakai-bot`）以外が書いたコミットは、組み立ての前に止められます。コードの誤りではありません。

```mermaid
flowchart TB
  P["GitHub に push"] --> Q1{"リポジトリは<br/>公開？"}
  Q1 -- "はい" --> OK["Vercel が組み立てて公開"]
  Q1 -- "いいえ（非公開）" --> Q2{"Vercel のプランは？"}
  Q2 -- "Pro（有料）" --> OK
  Q2 -- "Hobby（無料）" --> Q3{"コミットを書いたのは<br/>チームの持ち主？"}
  Q3 -- "はい" --> OK
  Q3 -- "いいえ（協力者）" --> NG["止められる<br/>Git author … must have access"]
```

#### (4) 決めたこと：今はデモの段階なので、リポジトリを公開にする

協力者のコミットも公開できるようにする方法は、「Vercel を Pro にする」か「リポジトリを公開にする」の2つです。
**今はデモの段階**で、クリニックの大事なデータは段階B で Supabase（データベース）に移すので、**リポジトリを公開にする**ことにしました（[08-decisions.md](08-decisions.md) D18）。

公開にすると、**今までのすべてのファイルとコミットの記録**が、だれでも見られるようになります。

| 公開されるもの | 中身 | 考え方 |
|---|---|---|
| `products.json`・`img/` | 物品の名前・規格・メーカー・卸業者・写真 | 問題なし |
| `web/lib/demo/purchase-history.json` | 発注管理の Excel から作った購入の記録（日付・JAN・数・卸業者） | デモ用。本物のデータは Supabase に移す |
| `web/lib/demo/demo-state.json` | 卸業者ごとの見積単価 | デモ用。本物のデータは Supabase に移す |
| コミットの記録 | 書いた人の名前とメールアドレス | 問題なし |
| API キー・パスワード | **記録の中に1つもない**ことを確かめた | — |
| 患者さんの情報 | もともと入っていない | — |

気をつけること：

- **あとでファイルを消しても、過去のコミットには残ります。** 公開にするときは「この中身なら見られてもよい」と決めてから行います。
- **商用の利用の決まりは変わりません。** 公開のリポジトリでも、Hobby（無料）は非商用のためのものです。クリニックで毎日使う本番にするときは **Pro** にします。
- **これから、本物のデータ・キー・パスワードは、絶対にリポジトリに入れません。** データは Supabase、キーは Vercel の環境変数と `.env.local` に置きます（[7.5 安全のための決まり](#安全のための決まり作るときに必ず守る)）。
- 公開のリポジトリに知らない人が PR を送っても、Vercel は持ち主が認めるまで公開しません。

#### (5) 持ち主（`ssakai-bot`）がすること

協力者のアカウントでは、次の設定は変えられません（リポジトリの「書き込み」の権限では足りないため）。

| 順番 | すること | 場所 |
|---|---|---|
| 1 | リポジトリを公開にする | GitHub → Settings → General → Danger Zone → Change repository visibility |
| 2 | 一番上の 404 を直す（上の `vercel.json` を置く） | 持ち主のコミットで入れると確実 |
| 3 | 新しいアプリ用の Vercel プロジェクトを作る（**Root Directory = `web`**） | Vercel → Add New → Project（[手順](#手順)） |
| 4 | 本番で使い始めるときに、Vercel を Pro にする | Vercel → Settings → Billing |

---

## 7.4 段階B：Supabase にデータを移す

### Supabase とは

**Supabase**（スーパベース）は、インターネット上のデータベース（PostgreSQL）を、ログイン・写真の置き場所・権限の仕組みと一緒に貸してくれるサービスです。
自分でサーバーを用意しなくても、アプリから直接データを読み書きできます。

### データの形をそのまま表（テーブル）にする

今の `AppState`（[03-data.md](03-data.md)）の一覧が、そのままデータベースの表になります。
**データの形は最初から Supabase に移すことを考えて作ってあります**（`lib/domain/types.ts` の最初のコメント）。

| 今の一覧 | Supabase の表 | 補足 |
|---|---|---|
| `products` | `products` | 卸業者ごとの単価（`quote`）は別の表 `product_quotes` に分けるか、JSON の列のまま持つかを決める |
| `lots` | `lots` | |
| `moves` | `moves` | **足すだけ（消さない・書き換えない）**。この形のおかげで、同時に記録してもぶつからない |
| `orders` | `orders` | |
| `categories` `wholesalers` | 同じ名前の表 | |
| `users` | `profiles` | ログインのアカウント（Supabase Auth）にひも付け、役割（`role`）を持つ |
| `settings` `quoteLog` など | `settings` `quote_logs` | |

### アプリの中で直す所 — ほぼ1ファイル

[02-architecture.md](02-architecture.md) の「4つの層」のおかげで、**直すのは主に ④ データの置き場所（`lib/store/store.tsx`）**です。

```mermaid
flowchart TB
  subgraph NOWS["今"]
    UI1["① 画面"] --> ST1["④ store.tsx"]
    ST1 --> D1["③ 在庫の決まり"]
    ST1 --> LS1[("localStorage")]
  end
  subgraph NEXTS["Supabase のあと"]
    UI2["① 画面<br/>（変えない）"] --> ST2["④ store.tsx<br/>（ここを書き換える）"]
    ST2 --> D2["③ 在庫の決まり<br/>（そのまま使う）"]
    ST2 --> SB[("Supabase")]
    SB -- "ほかの端末の変化を<br/>知らせる（Realtime）" --> ST2
  end
```

| 層 | Supabase に移すとき |
|---|---|
| ① 画面（`app/`・`components/`） | ほぼ変えない。`useStore()` の使い方は同じ |
| ② 画面用の形（`lib/view/`） | 変えない |
| ③ 在庫の決まり（`lib/domain/`） | 変えない（計算はそのまま使える） |
| ④ データの置き場所（`lib/store/store.tsx`） | **ここを書き換える**：読み込みを Supabase から、操作を Supabase への書き込みに |

例として、「使った」は次のように変わります（考え方を示す例で、実際のコードではありません）。

```ts
// 今：計算した新しいデータに入れ替え、localStorage に保存
setState((s) => recordUse(s, pid, n, group, ctx))

// Supabase のあと（例）：
// 1. 今と同じ recordUse で、足す Move を計算する
// 2. 足す Move だけを Supabase の moves 表に書き込む
// 3. 書き込めたら画面のデータにも足す（ほかの端末には Realtime で届く）
const added = newMoves(recordUse(s, pid, n, group, ctx), s)
await supabase.from("moves").insert(added)
```

### 考えておくこと

| 項目 | 内容 |
|---|---|
| **通信できないとき** | 処置室で電波が弱いと書き込みに失敗する。失敗したら「保存できませんでした」と出して、もう一度送れるようにする（最初は「電波のある所で使う」でもよい） |
| **同時に操作したとき** | 出入りは「足すだけ」なので、2人が同時に「使った」を押しても両方残る。物品の台帳（名前・定数）を同時に直したときは、あとの保存が勝つ（管理者は少人数なので、まずはこれで足りる） |
| **在庫の計算の速さ** | 今は全部の出入りを毎回足している。出入りが何万件にもなったら、データベース側で足し算する（集計の view・関数）に移す |
| **写真** | localStorage の data URL から Supabase Storage に移す。今の `public/img/` の写真もそこに上げる |
| **場所** | Supabase のデータベースは**東京リージョン**を選ぶ（近いほど速い） |

---

## 7.5 段階C：ログインと役割の守り

### ログイン

**Supabase Auth** を使います。方法は次の中から、現場の使い方に合わせて選びます。

| 方法 | 向いている場面 | 気をつけること |
|---|---|---|
| メールアドレス＋パスワード | 自分のスマホ・PC で使う人 | パスワードを忘れたときの手順 |
| メールのリンクでログイン | パスワードを覚えたくない人 | メールを見られる端末が要る |
| 共用のタブレットは「その場で人を選ぶ」＋短い番号（PIN） | 処置室の共用端末 | 作り込みが要る。最初は1つのアカウントを共用し、記録に人を選ぶ形でもよい |

ログインを作ったら、**「使う人の切り替え（試作用）」を消します**（`components/app/sheets/users-sheet.tsx`）。

### 役割の守り（RLS）

今の役割のチェックは「画面に出さない」だけです。
Supabase では **RLS（Row Level Security：行ごとの守り）** を使い、**データベース自身が**「この人はこの表を読める・書けるか」を確かめます。

```mermaid
flowchart LR
  REQ["アプリからの書き込み<br/>（ログインした人の証明付き）"] --> RLS{"RLS の決まり<br/>この人の役割は？"}
  RLS -- "看護師が moves に「使用」を足す" --> OK1["許す"]
  RLS -- "看護師が products の単価を書き換える" --> NG1["断る"]
  RLS -- "管理者が products を書き換える" --> OK2["許す"]
```

| 表 | 現場看護師 | 在庫担当 | 管理者 |
|---|---|---|---|
| `products`（台帳）を読む | ○（単価の列は見せない形にする） | ○ | ○ |
| `products` を書く | — | — | ○ |
| `moves` に「使用」を足す | ○ | ○ | ○ |
| `moves` に「入荷」「棚卸し調整」を足す | — | ○ | ○ |
| `orders` を足す | ○ | ○ | ○ |
| `profiles`（使う人）を書く | — | — | ○ |

### 安全のための決まり（作るときに必ず守る）

- データベースの**全部の表で RLS を有効にする**。有効にし忘れた表は、だれでも読み書きできてしまう。
- アプリに入れてよいのは**公開用のキー（publishable key）だけ**。何でもできる**秘密のキー（secret / service role key）はブラウザに絶対に出さない**（使うならサーバーの中だけ）。
- キーは `.env.local` に書き、**GitHub には上げない**。Vercel には「Environment Variables」で登録する。
- 患者さんの名前・カルテ番号は**どこにも入れない**（今もメモ欄の横に注意を出している）。在庫のデータだけを扱うことで、医療情報としての重い管理を避けられる。

---

## 7.6 段階D：運用の準備

### 今のデータを移す

各端末の localStorage にあるデータは、そのままでは Supabase に行きません。移す手順の案です。

```mermaid
sequenceDiagram
  actor A as 管理者
  participant Old as 今のアプリ（端末の中のデータ）
  participant New as Supabase 版のアプリ
  participant DB as Supabase
  A->>Old: 「データを書き出す」（JSON ファイル）※これから作る
  Old-->>A: zaiko-backup.json
  A->>New: 「データを読み込む」（管理者だけ）※これから作る
  New->>DB: 物品・ロット・出入り・発注を表に入れる
  A->>New: 在庫の数が同じか、画面で見比べる
```

- 代表の1台（在庫担当の PC など）のデータを正とし、ほかの端末のデータは移さない（ばらばらだと合わせられないため）。
- 移したあとに**1回棚卸し**をして、実物とアプリの数をそろえるのが確実です。
- 元のアプリ（`zaiko.html`）のデータも、形が同じなので同じ手順で移せます。

### バックアップと費用

| 項目 | 内容 |
|---|---|
| バックアップ | Supabase の有料プラン（Pro）は毎日のバックアップがある。無料プランにはないので、定期的に JSON で書き出す仕組みが要る |
| Supabase の無料プランの注意 | **7日間あまり使われないと止まる**（再開はできる）。データベースは 0.5 GB まで（[Supabase：Project Pausing](https://supabase.com/docs/guides/platform/free-project-pausing)）。業務で毎日使うなら止まる心配は少ないが、休みが続くと止まりうる |
| 費用の目安 | Vercel Pro ＋ Supabase Pro で、月に数千円〜（最新の金額は [Vercel の料金](https://vercel.com/pricing)・[Supabase の料金](https://supabase.com/pricing) で確認） |

---

## 7.7 段階E：そのほかの改善の候補

決まっていない物も含めた候補です。現場の声を聞いて順番を決めます。

| 候補 | 内容 |
|---|---|
| 発注・物品の画面 | 元のアプリの「物品」「発注」タブのような独立した画面が要るか（[../DESIGN.md](../DESIGN.md) §6 の段階3） |
| ホーム画面に追加（PWA） | スマホのホーム画面にアイコンを置き、アプリのように開く |
| 自動テスト | `lib/domain/` の決まり（在庫の数え方・取り消し・CSV）を自動で確かめるテスト。決まりを直すときの安心のため |
| データの書き出し | 履歴・在庫の一覧を CSV で書き出す（月の報告など） |
| 通知 | 定数以下になった物・期限が近い物を、まとめて知らせる |

## 7.8 まとめ — 今の作りが、なぜ移しやすいのか

1. **データの形**は、最初から表にしやすい形（`lib/domain/types.ts`）
2. **在庫の決まり**は計算だけで、保存場所を知らない（`lib/domain/`）→ そのまま使える
3. **保存場所**は1つのファイルに閉じ込めてある（`lib/store/store.tsx`）→ 直す所が決まっている
4. **出入りは足すだけ**の形 → みんなで同時に使っても、記録がぶつからない
