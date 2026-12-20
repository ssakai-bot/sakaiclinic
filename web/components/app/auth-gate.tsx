"use client"

// ログイン。Supabase のメール＋パスワードでログインし、職員の表（staff）に載っている人だけを通す。
// 鍵を設定していないあいだ（LOGIN_ENABLED が false）は、何もしないで中身を出す。
// 注意：これは画面の入口の鍵。物品などの例のデータは公開のファイルに入っているので、守れない。
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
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

/** パスワードの長さの下限（画面で確かめる。Supabase 側の下限は別に効く） */
const MIN_PASSWORD = 8

/**
 * 再設定のメールのリンクから開いたかどうか。リンクの # 以降に目印が入っている。
 * Supabase の部品が読み取って # を消す前に、このファイルを読み込んだ時点で控えておく
 * （画面を描くときには使わない。サーバーで描いた画面とずれないように、読み込み後の通知で使う）
 */
const OPENED_FROM_LINK =
  typeof window === "undefined"
    ? { recovery: false, failed: false }
    : {
        recovery: /[#&]type=recovery/.test(window.location.hash) && window.location.hash.includes("access_token"),
        failed: /[#&]error_code=/.test(window.location.hash),
      }

export function AuthGate({ children }: { children: React.ReactNode }) {
  // undefined＝まだ分からない、null＝ログインしていない
  const [userId, setUserId] = React.useState<string | null | undefined>(undefined)
  const [result, setResult] = React.useState<{ userId: string; status: Status } | null>(null)
  const [retry, setRetry] = React.useState(0)
  // 再設定のメールのリンクから開いた：新しいパスワードを入れるまで、ほかの画面は出さない
  const [recovery, setRecovery] = React.useState(false)
  // 再設定のリンクが古い・使用済みだった
  const [linkFailed, setLinkFailed] = React.useState(false)

  React.useEffect(() => {
    if (!LOGIN_ENABLED) return
    const { data } = getSupabase().auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "INITIAL_SESSION" && OPENED_FROM_LINK.recovery)) {
        setRecovery(true)
      }
      if (event === "INITIAL_SESSION" && OPENED_FROM_LINK.failed) setLinkFailed(true)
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

  if (status.step === "ok" && !recovery) {
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="type-caption">さいとう内科クリニック</p>
            <h1 className="text-xl font-bold">発注と入荷</h1>
          </div>
          {recovery ? (
            <NewPasswordForm
              onDone={() => setRecovery(false)}
              onCancel={() => {
                signOut()
                setRecovery(false)
              }}
            />
          ) : status.step === "loading" ? (
            <p className="flex items-center gap-2">
              <Spinner /> 確認しています
            </p>
          ) : status.step === "login" ? (
            <LoginArea linkFailed={linkFailed} />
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

/** ログインの欄。「パスワードを忘れたとき」を押すと、再設定のメールを頼む欄に変わる */
function LoginArea({ linkFailed }: { linkFailed: boolean }) {
  const [forgot, setForgot] = React.useState(false)
  return forgot ? (
    <ForgotForm onBack={() => setForgot(false)} />
  ) : (
    <LoginForm linkFailed={linkFailed} onForgot={() => setForgot(true)} />
  )
}

/** 再設定のメールを送ってもらう。メールアドレスが登録されているかは、画面には出さない */
function ForgotForm({ onBack }: { onBack: () => void }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [sent, setSent] = React.useState(false)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError(null)
    const { error } = await getSupabase().auth.resetPasswordForEmail(String(form.get("email")).trim(), {
      // メールのリンクを開いたら、このアプリのトップに戻る（Supabase の Redirect URLs に入れてある場所）
      redirectTo: `${window.location.origin}/`,
    })
    setBusy(false)
    if (!error) {
      setSent(true)
      return
    }
    setError(
      error.code === "over_email_send_rate_limit"
        ? "短い時間にメールを送りすぎました。しばらく待ってから、もう一度お試しください"
        : "送れませんでした。通信を確認して、少し待ってからお試しください"
    )
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <p>
          メールを送りました。届いたメールのリンクを開いて、新しいパスワードを決めてください。
          <br />
          届かないときは、迷惑メールの箱を見てください。それでも届かないときは、管理者に伝えてください。
        </p>
        <Button variant="outline" onClick={onBack}>
          ログインに戻る
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="forgot-email">メールアドレス</FieldLabel>
          <Input id="forgot-email" name="email" type="email" autoComplete="username" required />
          <FieldDescription>パスワードを決め直すためのメールを送ります</FieldDescription>
        </Field>
        {error ? <FieldError>{error}</FieldError> : null}
        <Button type="submit" disabled={busy}>
          {busy ? <Spinner /> : null}
          メールを送る
        </Button>
        <Button type="button" variant="outline" onClick={onBack}>
          ログインに戻る
        </Button>
      </FieldGroup>
    </form>
  )
}

/** メールのリンクから開いたとき：新しいパスワードを決める。決めたら、そのままログインした状態で進む */
function NewPasswordForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const password = String(form.get("password"))
    if (password.length < MIN_PASSWORD) {
      setError(`パスワードは${MIN_PASSWORD}文字以上にしてください`)
      return
    }
    if (password !== String(form.get("confirm"))) {
      setError("2つのパスワードが同じではありません")
      return
    }
    setBusy(true)
    setError(null)
    const { error } = await getSupabase().auth.updateUser({ password })
    setBusy(false)
    if (!error) {
      onDone()
      return
    }
    setError(
      error.code === "same_password"
        ? "今までと違うパスワードにしてください"
        : error.code === "weak_password"
          ? "推測されやすいパスワードです。ほかの文字や数字も混ぜてください"
          : "変えられませんでした。通信を確認して、もう一度お試しください"
    )
  }

  return (
    <form onSubmit={submit}>
      <FieldGroup>
        <p className="font-bold">新しいパスワードを決めてください</p>
        <Field>
          <FieldLabel htmlFor="new-password">新しいパスワード</FieldLabel>
          <Input
            id="new-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD}
            required
          />
          <FieldDescription>{MIN_PASSWORD}文字以上</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="new-password-confirm">もう一度入れてください</FieldLabel>
          <Input id="new-password-confirm" name="confirm" type="password" autoComplete="new-password" required />
        </Field>
        {error ? <FieldError>{error}</FieldError> : null}
        <Button type="submit" disabled={busy}>
          {busy ? <Spinner /> : null}
          パスワードを変える
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          やめる
        </Button>
      </FieldGroup>
    </form>
  )
}

function LoginForm({ linkFailed, onForgot }: { linkFailed: boolean; onForgot: () => void }) {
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
        {linkFailed && !error ? (
          <FieldError>メールのリンクが古いか、すでに使われています。もう一度、メールを送ってください</FieldError>
        ) : null}
        {error ? <FieldError>{error}</FieldError> : null}
        <Button type="submit" disabled={busy}>
          {busy ? <Spinner /> : null}
          ログイン
        </Button>
        <Button type="button" variant="link" onClick={onForgot}>
          パスワードを忘れたとき
        </Button>
      </FieldGroup>
    </form>
  )
}
