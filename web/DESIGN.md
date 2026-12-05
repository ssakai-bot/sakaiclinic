# 디자인 규칙 — さいとう内科 在庫管理

확인 페이지: `/design-system` (개발 서버에서 열면 아래 규칙이 실제로 어떻게 보이는지 확인할 수 있다)

## 1. 기준

| 항목 | 값 |
|---|---|
| shadcn 프리셋 | `bkqrQnrua` — style **Mira**, baseColor olive, theme emerald, radius default, menu subtle |
| 컴포넌트 라이브러리 | **Radix** (`components.json` 의 `base`) |
| 아이콘 | **Hugeicons** (`@hugeicons/react` + `@hugeicons/core-free-icons`) |
| 글꼴 | **Noto Sans JP** 하나 (제목·본문·숫자 공통) |

**원칙: Mira 규칙을 그대로 따른다.** 아래 §2 의 항목만, Mira 와 앱 요구가 정면으로 부딪혀서 조정했다. 그 밖의 것(모서리, 여백 밀도, 테두리, 색 역할, 메뉴 스타일)은 Mira 기본값을 바꾸지 않는다.

## 2. Mira 에서 조정한 것 (전부)

| # | Mira 기본값 | 조정 | 이유 (모순 판정) |
|---|---|---|---|
| 1 | 글꼴 Inter(본문) + Noto Sans(제목). 둘 다 라틴 문자만 | **Noto Sans JP** 하나로 통일. `@fontsource-variable/noto-sans-jp` 로 앱에 포함 | 일본어 앱인데 일본어 글자가 없음. Google Fonts 를 빌드 때 받아오는 `next/font/google` 은 Vercel 빌드가 가끔 실패하는 문제가 있어 쓰지 않음 |
| 2 | 버튼·입력칸 높이 28px, 글자 12px | **휴대폰·태블릿(`pointer: coarse`)에서만** 누르는 요소 44px 이상, 버튼 글자 14px | 간호사가 장갑·한 손으로 누름. 44px 은 Apple HIG / WCAG 2.5.5 기준. PC(마우스)에서는 Mira 그대로 |
| 3 | 입력칸 글자 14px(모바일)·12px(PC) | 휴대폰·태블릿에서 **16px** | 16px 미만이면 iOS Safari 가 입력칸을 누를 때 화면을 확대함 |
| 4 | 상태 배지 글자 10px | 휴대폰·태블릿에서 **12px** | 10px 일본어(한자)는 판독이 어려움. 상태는 이 앱의 핵심 정보 |
| 5 | 보조 텍스트색 `--muted-foreground` oklch(0.58…) | oklch(**0.54**…) | 흰 바탕 4.26:1 로 WCAG AA(4.5:1) 미달. 규격·메이커 등 읽어야 하는 정보에 씀 |
| 6 | 상태색 없음(`destructive` 하나) | **상태색 4종 추가** (§3.2) | 재고 상태(少ない·足りている·発注中·期限)가 앱의 중심 정보 |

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

- 위치는 화면 아래 가운데 (`position="bottom-center"`). 하단 내비게이션이 생기면 `mobileOffset` 으로 그 위로 올린다.
- 남아 있어야 하는 경고(재고 0인데 사용 등록 등)는 토스트가 아니라 `Alert`. 토스트는 사라진다.
- 휴대폰·태블릿에서는 「取り消す」 버튼 44px·글자 14px (globals.css 의 터치 블록). sonner 는 자기 CSS 를 실행 중에 `<head>` 끝에 넣으므로, 덮어쓰는 셀렉터는 `[data-sonner-toaster]` 를 앞에 붙여 우선순위를 한 단계 올려 둠.

## 5. Do / Don't

- **Do** 한 묶음에 primary 버튼은 하나. 나머지는 `outline`/`ghost`.
- **Do** 상태는 Badge 변형 + 글자. **Don't** 색 점만 찍기.
- **Do** 「使った」= 호박색, 「入荷」= 파랑. **Don't** 둘 다 primary.
- **Don't** 컴포넌트에 className 으로 높이·글자 크기 덮어쓰기 (터치 규칙이 깨짐). 레이아웃(`gap`, `flex`, 폭)만 className 으로.
- **Don't** `space-y-*` — `flex flex-col gap-*` 사용.

## 6. 미결

- 다크 모드 기본값: 현재 기기 설정을 따름(`system`). 개발 중 `d` 키로 전환.
