"use client"

// ログイン。Supabase のメール＋パスワードでログインし、職員の表（staff）に載っている人だけを通す。
// 鍵を設定していないあいだ（LOGIN_ENABLED が false）は、何もしないで中身を出す。
// 注意：これは画面の入口の鍵。物品などの例のデータは公開のファイルに入っているので、守れない。
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import type { Role } from "@/lib/domain/types"
import { getSupabase } from "@/lib/supabase/client"
import { LOGIN_ENABLED } from "@/lib/supabase/config"

export interface Account {
  id: string
  name: string
  role: Role
}

interface Auth {
  /** ログインしている人。ログインを使わないときは null */
  account: Account | null
  signOut: () => void
}

const AuthContext = React.createContext<Auth>({ account: null, signOut: () => {} })

export const useAuth = () => React.useContext(AuthContext)

type Status =
  | { step: "loading" }
  | { step: "login" }
  | { step: "denied" }
  | { step: "error" }
  | { step: "ok"; account: Account }

function signOut() {
  // この端末のログインだけを消す（ほかの端末はそのまま）
  void getSupabase().auth.signOut({ scope: "local" })
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  // undefined＝まだ分からない、null＝ログインしていない
  const [userId, setUserId] = React.useState<string | null | undefined>(undefined)
  const [result, setResult] = React.useState<{ userId: string; status: Status } | null>(null)
  const [retry, setRetry] = React.useState(0)

  React.useEffect(() => {
    if (!LOGIN_ENABLED) return
    const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  React.useEffect(() => {
    if (!userId) return
    let stale = false
    void (async () => {
      const { data, error } = await getSupabase()
        .from("staff")
        .select("name, role, active")
        .eq("user_id", userId)
        .maybeSingle()
      if (stale) return
      const status: Status = error
        ? { step: "error" }
        : data?.active
          ? { step: "ok", account: { id: userId, name: data.name, role: data.role as Role } }
          : { step: "denied" }
      setResult({ userId, status })
    })()
    return () => {
      stale = true
    }
  }, [userId, retry])

  const status: Status =
    userId === null ? { step: "login" } : result && result.userId === userId ? result.status : { step: "loading" }
  const account = status.step === "ok" ? status.account : null
  const value = React.useMemo(() => ({ account, signOut }), [account])

  if (!LOGIN_ENABLED) return children

  if (status.step === "ok") return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="type-caption">さいとう内科クリニック</p>
            <h1 className="text-xl font-bold">発注と入荷</h1>
          </div>
          {status.step === "loading" ? (
            <p className="flex items-center gap-2">
              <Spinner /> 確認しています
            </p>
          ) : status.step === "login" ? (
            <LoginForm />
          ) : (
            <>
              <p>
                {status.step === "denied"
                  ? "このアカウントは、まだ使えるように登録されていません。管理者に伝えてください。"
                  : "職員の情報を読めませんでした。通信を確認して、もう一度お試しください。"}
              </p>
              {status.step === "error" ? (
                <Button
                  onClick={() => {
                    setResult(null)
                    setRetry((n) => n + 1)
                  }}
                >
                  もう一度
                </Button>
              ) : null}
              <Button variant="outline" onClick={signOut}>
                ログアウト
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  )
}

function LoginForm() {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError(null)
    const { error } = await getSupabase().auth.signInWithPassword({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    })
    setBusy(false)
    if (error) {
      setError(
        error.code === "invalid_credentials"
          ? "メールアドレスかパスワードが違います"
          : "ログインできませんでした。通信を確認して、少し待ってからお試しください"
      )
    }
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="login-email">メールアドレス</FieldLabel>
          <Input id="login-email" name="email" type="email" autoComplete="username" required />
        </Field>
        <Field>
          <FieldLabel htmlFor="login-password">パスワード</FieldLabel>
          <Input id="login-password" name="password" type="password" autoComplete="current-password" required />
        </Field>
        {error ? <FieldError>{error}</FieldError> : null}
        <Button type="submit" disabled={busy}>
          {busy ? <Spinner /> : null}
          ログイン
        </Button>
      </FieldGroup>
    </form>
  )
}
