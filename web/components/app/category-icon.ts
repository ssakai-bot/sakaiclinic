import {
  BandageIcon,
  HandSanitizerIcon,
  InjectionIcon,
  PackageIcon,
  StethoscopeIcon,
  TestTube01Icon,
  VaccineIcon,
} from "@hugeicons/core-free-icons"

type IconData = typeof PackageIcon

// 分類（Category.id）ごとのアイコン。写真がない物品の目印に使う
const CATEGORY_ICON: Record<string, IconData> = {
  c1: InjectionIcon, // 注射・点滴
  c2: TestTube01Icon, // 採血・検査
  c3: StethoscopeIcon, // 内視鏡
  c4: BandageIcon, // 処置・衛生材料
  c5: HandSanitizerIcon, // 消毒・感染対策
  c6: VaccineIcon, // ワクチン・院内調剤
  c7: PackageIcon, // 文具・日用品・その他
}

export function categoryIcon(cat: string): IconData {
  return CATEGORY_ICON[cat] ?? PackageIcon
}
