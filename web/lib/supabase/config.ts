// Supabase の接続先。どちらもブラウザに配る前提の公開用の値（中身は Supabase 側の権限の設定で守る）。
// 秘密の鍵（secret key / service_role）は、ここにもほかのファイルにも絶対に書かない。
export const SUPABASE_URL = "https://cjtjqvpfyiipvrabzkzh.supabase.co"

/** 公開用の鍵（sb_publishable_ で始まる）。空のあいだはログインを使わず、今までどおり開ける */
export const SUPABASE_PUBLISHABLE_KEY: string = "sb_publishable_-rIhL-f8DOf7Q6nzTviY6A_62vxV9hv"

export const LOGIN_ENABLED = SUPABASE_PUBLISHABLE_KEY !== ""
