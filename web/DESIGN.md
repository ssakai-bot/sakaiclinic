# 디자인 규칙 — さいとう内科 在庫管理

확인 페이지: `/design-system` (개발 서버에서 열면 아래 규칙이 실제로 어떻게 보이는지 확인할 수 있다)

## 1. 기준

| 항목 | 값 |
|---|---|
| shadcn 프리셋 | `bkqrQnrua` — style **Mira**, baseColor olive, theme emerald, radius default, menu subtle |
| 컴포넌트 라이브러리 | **Radix** (`components.json` 의 `base`) |
| 아이콘 | **Hugeicons** (`@hugeicons/react` + `@hugeicons/core-free-icons`) |
| 글꼴 | **Noto Sans JP** 하나 (제목·본문·숫자 공통) |
| 화면 기준 | **모바일 중심 + 화면 폭에 따라 바뀜**. 폭 구간은 아래 §1.1 |
| 라이트/다크 | **기기 설정을 따름** (`system`) |
| 날짜 입력 | 브라우저 **기본 날짜 입력** (`<input type="date">`). iOS 는 휠로 고름. 달력 팝업(Calendar)은 쓰지 않음 |

### 1.1 화면 폭 구간

| 구간 | 폭 | 화면 전환 | 내용 폭 | 홈 |
|---|---|---|---|---|
| 모바일 | ~767px | 아래 탭 (`BottomNav`) | 512px 까지 1열, 좌우 16px | 요약 탭으로 3개 전환, 사진 3열 |
| 태블릿 | 768~1023px | 왼쪽 사이드바, **아이콘만**(접힘) | 1152px 까지, 좌우 24px | 요약 탭으로 전환, 사진 5열 |
| PC | 1024px~ | 왼쪽 사이드바, **펼침** | 1152px 까지, 좌우 32px | 탭 없이 **3:2 두 단**: 왼쪽 少ない物(사진 4열, 1536px~ 5열), 오른쪽 発注済み·期限間近 |

- 내용 폭은 `components/app/page-width.ts` 의 `PAGE_WIDTH` 하나. 위 띠와 본문이 같은 값을 써서 좌우 끝이 맞는다.
- 사이드바를 손으로 열고 닫으면 그 구간 안에서는 그대로 두고, 구간이 바뀌면 자동(태블릿 접힘·PC 펼침)으로 돌아간다. 서버는 폭을 모르므로 펼친 상태로 그리고, 태블릿에서는 읽은 직후 접힌다.
- 다른 화면도 PC 에서 1열이 너무 길어지면 같은 3:2 두 단을 쓴다 (예: その他 = 왼쪽 메뉴, 오른쪽 안내).
- 현장 간호사(화면 전환 없음)는 사이드바·아래 탭 둘 다 없다.

**원칙: Mira 규칙을 그대로 따른다.** 아래 §2 의 항목만, Mira 와 앱 요구가 정면으로 부딪혀서 조정했다. 그 밖의 것(모서리, 여백 밀도, 테두리, 색 역할, 메뉴 스타일)은 Mira 기본값을 바꾸지 않는다.

## 2. Mira 에서 조정한 것 (전부)

| # | Mira 기본값 | 조정 | 이유 (모순 판정) |
|---|---|---|---|
| 1 | 글꼴 Inter(본문) + Noto Sans(제목). 둘 다 라틴 문자만 | **Noto Sans JP** 하나로 통일. `@fontsource-variable/noto-sans-jp` 로 앱에 포함 | 일본어 앱인데 일본어 글자가 없음. Google Fonts 를 빌드 때 받아오는 `next/font/google` 은 Vercel 빌드가 가끔 실패하는 문제가 있어 쓰지 않음 |
| 2 | 버튼·입력칸 높이 28px, 글자 12px | **휴대폰·태블릿(`pointer: coarse`)에서만** 누르는 요소 44px 이상, 버튼 글자 14px, 목록의 품명(`item-title`)·카드 제목 14px | 간호사가 장갑·한 손으로 누름. 44px 은 Apple HIG / WCAG 2.5.5 기준. PC(마우스)에서는 Mira 그대로 |
| 3 | 입력칸 글자 14px(모바일)·12px(PC) | 휴대폰·태블릿에서 **16px** | 16px 미만이면 iOS Safari 가 입력칸을 누를 때 화면을 확대함 |
| 4 | 상태 배지 글자 10px | 휴대폰·태블릿에서 **12px** | 10px 일본어(한자)는 판독이 어려움. 상태는 이 앱의 핵심 정보 |
| 5 | 보조 텍스트색 `--muted-foreground` oklch(0.58…) | oklch(**0.54**…) | 흰 바탕 4.26:1 로 WCAG AA(4.5:1) 미달. 규격·메이커 등 읽어야 하는 정보에 씀 |
| 6 | 상태색 없음(`destructive` 하나) | **상태색 4종 추가** (§3.2) | 재고 상태(少ない·足りている·発注中·期限)가 앱의 중심 정보 |
| 7 | 입력칸 높이 하나(28px, 터치 44px) | **화면의 주인공인 검색 칸만** `InputGroup size="lg"`(추가한 변형): PC **36px**·글자 14px·아이콘 18px, 터치 **56px** (globals.css). 다른 입력칸은 그대로 | 홈에서 가장 먼저·가장 자주 쓰는 입력. 44px 은 다른 컨트롤과 같은 무게라 눈에 띄지 않음 → 약 3할 키워 첫 동작으로 보이게 |

- 2~4 는 `app/globals.css` 맨 아래 `@media (pointer: coarse)` 블록 **한 곳**에서만 덮어쓴다. `components/ui/*` 의 cva 는 shadcn 원본 그대로 둔다 → `npx shadcn@latest add <name> --diff` 로 업데이트를 받을 수 있다.
- 앱 코드에서 터치 기기만 따로 다루려면 `touch:` 변형을 쓴다 (예: `touch:gap-3`).

## 3. 토큰

### 3.1 색 역할 (shadcn 표준)
`background` `foreground` `card` `popover` `primary`(emerald) `secondary` `muted` `accent` `destructive` `border` `input` `ring` — 값은 Mira 프리셋 그대로(§2-5 제외). **원색 클래스(`bg-red-500` 등)와 `dark:` 색 덮어쓰기 금지.** 항상 역할 토큰을 쓴다.

### 3.2 상태색 (추가)

| 토큰 | 뜻 | 문자/옅은 배경 대비 (라이트 · 다크) |
|---|---|---|
| `status-low` / `status-low-soft` | 少ない (정수 미만) | 5.00 · 6.17 |
| `status-ok` / `status-ok-soft` | 足りている | 5.06 · 7.25 |
| `status-req` / `status-req-soft` | 発注中, 入荷 | 5.31 · 6.59 |
| `status-warn` / `status-warn-soft` | 期限が近い, 使った | 5.04 · 7.51 |

- 사용: `<Badge variant="low">少ない</Badge>` 처럼 **Badge 변형**으로. 직접 `text-status-low` 를 쓰는 것은 큰 숫자(재고 수량 강조) 정도로 한정.
- **색만으로 구분하지 않는다.** 상태는 반드시 글자(少ない 등)와 함께 표시 (색각 이상 대응).
- `destructive` 는 오류·삭제용. 「少ない」에 쓰지 않는다 (재고 부족은 오류가 아님).

### 3.3 글자 단계

| 유틸리티 | 크기/굵기/행간 | 쓰는 곳 |
|---|---|---|
| `type-title` | 20 / 700 / 1.4 | 화면 제목 (今日の在庫) |
| `type-section` | 15 / 700 / 1.5 | 구역 제목 (少ない物, 発注済み) |
| `type-body` | 14 / 400 / 1.7 | 본문, 설명 |
| `type-label` | 12 / 500 / 1.6 | 표 머리, 작은 라벨 |
| `type-caption` | 12 / 400 / 1.6 · muted | 규격·메이커·날짜 등 보조 정보 |
| `type-figure` | 28 / 700 / 1.1 · 등폭 숫자 | 재고 수량, 요약 숫자 |
| `type-num` | 등폭 숫자만 | 표·목록 안의 숫자 |

- 일본어는 라틴 문자보다 빽빽해 보이므로 행간 1.6 이상.
- 크기는 `text-*` 테마 키로 만들지 않는다 (`cn()` 이 `text-muted-foreground` 와 충돌해 지움). 위 `type-*` 만 쓴다.
- 컴포넌트(버튼·입력칸 등) 안의 글자 크기는 컴포넌트가 정한다. className 으로 덮어쓰지 않는다.

### 3.4 모서리·그림자
Mira 그대로 (`--radius` 0.625rem 기준 배수). 카드는 테두리선 위주, 그림자를 새로 만들지 않는다.

### 3.5 도매상 구분색 (추가)

| 토큰 | 원래 앱의 배정 | 카드 위 글자 대비 (라이트 · 다크) |
|---|---|---|
| `tone-1` 파랑 | アルフレッサ | 6.12 · 7.89 |
| `tone-2` 초록 | メディセオ | 5.69 · 8.87 |
| `tone-3` 주황 | スズケン | 5.32 · 8.20 |
| `tone-4` 보라 | 그 밖 | 6.46 · 7.55 |

- 도매상 목록의 순서로 정한다(`wholesalers` 의 n번째 → `tone-(n%4+1)`). 카드 왼쪽 띠 + 도매상 이름 글자에만 쓴다.
- 상태색(§3.2)과는 따로다. 도매상 색으로 상태를 나타내지 않는다.

## 4. 컴포넌트 선택 규칙

| 필요 | 사용 | 비고 |
|---|---|---|
| 아래에서 올라오는 작업 화면 (使った・発注・入荷・詳細) | `Sheet side="bottom"` | `Drawer`(vaul)는 쓰지 않음 — 의존성 추가·유지보수 상태 불확실, Sheet 로 충분 |
| 확인 (발주 취소, 재고 조사 확정) | `AlertDialog` | |
| 재고 상태 표시 | `Badge` `low` `ok` `req` `warn` | |
| 「使った」「入荷」 버튼 | `Button variant="use"` / `variant="receive"` | 색 + 동사로 구분. 서로 같은 색 금지 |
| 화면의 주 행동 (発注する, 確定する) | `Button` 기본(primary) | **한 묶음에 primary 1개** |
| 2~5개 중 하나 고르기 (少ない/全部, 분류) | `ToggleGroup` | Button 을 반복하며 직접 active 상태 만들지 않기 |
| 선택 목록 | `Select` | 네이티브 `<select>` 금지 (Tailwind v4 환경에서 열리지 않는 문제) |
| 폼 | `FieldGroup` + `Field` + `FieldLabel` | 오류는 `Field data-invalid` + 컨트롤 `aria-invalid` |
| 품목 한 줄 | `Item` (+ `ItemMedia` 사진) | |
| 빈 목록 | `Empty` | |
| 안내·경고 상자 | `Alert` | |
| 조작 결과 알림 | `toast()` (`sonner`) | §4.1 참고. `<Toaster>` 는 `app/layout.tsx` 에 하나만 |
| 아이콘 | Hugeicons 를 `HugeiconsIcon icon={…}` 로. 버튼 안에서는 `data-icon="inline-start"`, 크기 클래스 붙이지 않기 | |

### 4.1 토스트 규칙 (원래 앱의 동작을 그대로 옮김)

| 경우 | 쓰는 법 | 표시 시간 |
|---|---|---|
| 저장·전환 등 결과 알림 | `toast("○○ を保存しました")` | 3초 (Toaster 기본값) |
| 재고가 움직이는 조작 (使った·発注·入荷) | `toast(msg, { duration: 7000, action: { label: "取り消す", onClick } })` | **7초** — 누를 시간을 준다 |
| 실패 | `toast.error(제목, { description: 다음에 할 일 })` | 3초 |

- 위치는 화면 아래 가운데 (`position="bottom-center"`). 하단 탭(56px) 위에 뜨도록 `offset`·`mobileOffset` 의 bottom 을 `4.5rem + 안전 영역` 으로 둔다.
- 남아 있어야 하는 경고(재고 0인데 사용 등록 등)는 토스트가 아니라 `Alert`. 토스트는 사라진다.
- 휴대폰·태블릿에서는 「取り消す」 버튼 44px·글자 14px (globals.css 의 터치 블록). sonner 는 자기 CSS 를 실행 중에 `<head>` 끝에 넣으므로, 덮어쓰는 셀렉터는 `[data-sonner-toaster]` 를 앞에 붙여 우선순위를 한 단계 올려 둠.

### 4.2 앱 전용 부품 (`components/app/`)

shadcn 부품을 조합해 만든, 이 앱에만 있는 패턴. 화면은 데이터(AppState)를 직접 읽지 않고 `lib/view/*` 가 만든 **화면용 형태**만 받는다 → 데이터 저장소(localStorage → Supabase)를 바꿔도 화면 코드는 그대로.

| 부품 | 쓰는 곳 | 규칙 |
|---|---|---|
| `AppPage` | 모든 앱 화면 | 위 띠 + `<main>`. 화면마다 제목(`title`)·띠 오른쪽 버튼(`actions`)을 넘긴다 |
| `AppHeader` | 모든 앱 화면 위 | 병원 이름(작게, caption) 위에 화면 제목(h1) + 오른쪽에 화면별 버튼(`actions`, 홈은 QR·돋보기 — 둘 다 아이콘만, 같은 크기 `icon-lg`·24px). 쓰는 사람 이름은 띠에 안 쓴다(전환은 その他 메뉴). 태블릿·PC 는 왼쪽에 사이드바 열고 닫기. 안전 영역(노치) 만큼 위를 띄움 |
| `AppShell` (사이드바) | 재고 담당·관리자, 768px~ | shadcn `Sidebar` `collapsible="icon"`. 위에 앱 이름·병원 이름, 아래에 `NAV_ITEMS`(아래 탭과 같은 목록). 접으면 이름은 툴팁. 터치 기기에서는 접힌 폭 64px·버튼 44px (globals.css) |
| `BottomNav` | 재고 담당·관리자, ~767px | ホーム / その他 (`nav-items.ts`). 현장 간호사는 홈 한 화면이라 숨김. 선택된 탭은 색 + 위쪽 선 둘 다로 표시. 높이 56px |
| `ProductThumb` `tile` | 사진 격자(열 수는 §1.1) | 정사각형. 사진은 흰 바탕(다크에서도), 사진이 없으면 분류 아이콘 + 품명. 「少ない」 배지는 모든 품목이 섞인 목록에서만 |
| `ProductThumb` `row` | 목록 행의 왼쪽 | 48px. 사진이 없으면 분류 아이콘 |
| 요약 탭 (홈) | 定数以下·発注済み·期限間近 | `Tabs` 로 만든다(누르면 아래 내용이 바뀌므로 탭). 숫자는 상태색을 쓰지 않는다. 고르지 않은 탭: 숫자 검정·이름 흐리게. **고른 탭: 숫자·이름 `primary`(초록) + 이름 굵게 + 흰 면에 옅은 그림자·초록 가는 테두리**. 트리거 높이를 `h-auto` 로 바꾸는 것은 **이 패턴에서만** 허용. 내용 3개는 `forceMount` 로 늘 그리고, 고르지 않은 것은 PC 외에서 숨김 → PC 는 탭을 숨기고 3개를 동시에 표시. 탭 안 내용에는 **구획 제목을 두지 않는다**(요약 탭 이름이 제목 역할) |
| `OrderedGroupCard` | 발주済み(未納品) | 도매상별 카드. 왼쪽 띠·이름에 구분색(§3.5). 행 버튼은 `receive`(納品を登録) |
| `DeliveredList` / `ExpiringList` | 納品済み / 使用期限 | 행 = `Item`. 기한 배지는 7일 이내·기한 지남 `low`, 그 밖 `warn` |
| `notYet()` | 아직 안 만든 화면으로 가는 버튼 | 「…は、これから作ります」 토스트. 화면을 만들면 호출을 지운다 (`grep notYet` 으로 남은 것 확인) |

- 홈 검색 칸은 **모바일에서 평소 숨기고**, 위 띠의 돋보기 버튼(`HomeSearchButton`, 모바일만)으로 열고 닫는다. 열면 바로 입력칸에 포커스, 닫으면 입력도 지운다. 태블릿·PC 는 항상 보이고 돋보기 버튼은 없다. 상태는 `HomeSearchProvider` 가 띠와 본문에 나눠 준다.
- 검색 칸은 `InputGroup` + `type="search"`. 크기는 `size="lg"`(§2 #7). QR 버튼은 검색 칸 안이 아니라 위 띠(돋보기 왼쪽, 모든 폭에서 표시). 태블릿·PC 는 폭 576px 까지. 브라우저가 붙이는 × 는 지우고(globals.css) 직접 만든 지우기 버튼 하나만 둔다.
- 날짜는 일본 시간으로 계산한다 (`lib/domain/dates.ts`). 서버(Vercel)는 UTC 라 그대로 쓰면 오전 9시 전에는 전날이 된다.

### 4.3 마우스를 올렸을 때 (hover)

`hover:` 는 globals.css 에서 **`@media (hover: hover)` 안에서만** 걸리게 바꿔 두었다 → 휴대폰·태블릿에서 누른 뒤 색이 남지 않는다. 누를 수 있는 것은 모두 올렸을 때 반응한다.

| 대상 | 올렸을 때 | 어디서 |
|---|---|---|
| 사진 칸 (`ProductThumb` tile, 누를 수 있는 격자) | 테두리 진하게 + **안의 사진·이름만 1.08배 확대**(칸은 그대로, 300ms). 동작 줄이기 설정이면 확대 없음 | 버튼에 `group/tile`, `ProductThumb` 의 `ZOOM` |
| 누를 수 있는 목록 행 (`Item asChild` + `<button>`) | 배경 `muted` | `item.tsx` 에 `[button]:enabled:hover:bg-muted` 추가 (shadcn 은 `<a>` 만) |
| 요약 탭의 고르지 않은 탭 | 옅은 배경 + 글자 진하게 | `tabs.tsx` 에 추가 (`line` 형은 제외) |
| 버튼·사이드바·아래 탭 | shadcn / 각 부품 기본값 그대로 | — |

- 누를 수 없는 행(발주済み 카드의 행 등)에는 hover 를 넣지 않는다 — 눌릴 것처럼 보이면 안 됨.
- 커서는 `button`·`[role=button]` 전부 pointer (globals.css base).

## 5. Do / Don't

- **Do** 한 묶음에 primary 버튼은 하나. 나머지는 `outline`/`ghost`.
- **Do** 상태는 Badge 변형 + 글자. **Don't** 색 점만 찍기.
- **Do** 「使った」= 호박색, 「入荷」= 파랑. **Don't** 둘 다 primary.
- **Don't** 컴포넌트에 className 으로 높이·글자 크기 덮어쓰기 (터치 규칙이 깨짐). 레이아웃(`gap`, `flex`, 폭)만 className 으로.
- **Don't** `space-y-*` — `flex flex-col gap-*` 사용.

## 6. 화면 디자인 진행 상황

예시 데이터(`lib/demo/demo-state.json`, 원래 앱의 seed + 확인용 예시 몇 건)로 모든 화면을 먼저 만들고, 그다음 데이터 계층을 붙인다.

| 단계 | 내용 | 상태 |
|---|---|---|
| 1 | 앱 틀(위 띠·아래 탭·사이드바) + 홈 + その他 메뉴, 모바일/태블릿/PC | 완료 |
| 2 | 작업 시트: 상세·使った·発注·納品·사람 전환·확인 | |
| 3 | 발주·품목 화면 | |
| 4 | 재고 조사·이력 | |
| 5 | 관리·QR 라벨 인쇄·CSV 내보내기/가져오기·QR 스캐너 | |
