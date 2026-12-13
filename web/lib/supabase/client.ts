import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config"

let client: SupabaseClient | null = null

/** ブラウザの中で使う接続。LOGIN_ENABLED のときだけ呼ぶ */
export function getSupabase(): SupabaseClient {
  client ??= createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  return client
}
