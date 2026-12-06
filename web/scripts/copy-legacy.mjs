// 元のアプリ（リポジトリの一番上の index.html と img/）を、書き出した web/out/legacy/ に写す。
// 公開すると https://sakaiclinic.vercel.app/legacy/ で元のアプリ（予備）が開く。
// 元のファイルは動かさず・書き換えず、ビルドのたびに写すだけ（npm run build の後に自動で動く：postbuild）
import { cpSync, existsSync, mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const web = join(dirname(fileURLToPath(import.meta.url)), "..")
const root = join(web, "..")
const out = join(web, "out")
const dest = join(out, "legacy")

if (!existsSync(out)) {
  console.error("web/out がありません。先に next build（output: export）を実行してください")
  process.exit(1)
}
const src = join(root, "index.html")
if (!existsSync(src)) {
  console.error("リポジトリの一番上に index.html（元のアプリ）がありません")
  process.exit(1)
}

mkdirSync(dest, { recursive: true })
cpSync(src, join(dest, "index.html"))
cpSync(join(root, "img"), join(dest, "img"), { recursive: true })
console.log("元のアプリを web/out/legacy/ に写しました")
