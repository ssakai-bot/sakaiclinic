"use client"

// 管理 > 分類・卸業者・使う人・設定。変えたその場で保存する（文字の欄は、欄を離れたとき・Enter のとき）
import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { PlusSignIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { categoryIcon } from "@/components/app/category-icon"
import { SectionHead } from "@/components/app/section-head"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Item, ItemActions, ItemContent, ItemMedia } from "@/components/ui/item"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  addCategory,
  addUser,
  addWholesaler,
  patchCategory,
  patchSettings,
  patchUser,
  patchWholesaler,
} from "@/lib/domain/master"
import { LOGIN_ENABLED } from "@/lib/supabase/config"
import { ROLE_LABEL, type AppState, type Role } from "@/lib/domain/types"
import { useSimple, useStore } from "@/lib/store/store"

import { AdminNote, RowCard } from "@/components/app/list-rows"

const saved = () => toast("保存しました")

/**
 * 欄を離れたとき（Enter でも）に保存する文字の欄。保存した値が変わったら（取り消し・別の画面）入れ直す。
 * 空にした名前は保存しない（元に戻す）
 */
function CommitInput({
  value,
  onCommit,
  allowEmpty = false,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "onBlur"> & {
  value: string
  onCommit: (v: string) => void
  allowEmpty?: boolean
}) {
  const [draft, setDraft] = React.useState(value)
  const [base, setBase] = React.useState(value)
  // 保存した値が外から変わったら、入力中の文字もそれに合わせる（レンダー中に合わせる React の決まった書き方）
  if (base !== value) {
    setBase(value)
    setDraft(value)
  }
  const commit = () => {
    const v = draft.trim()
    if (v === value) return
    if (!v && !allowEmpty) {
      setDraft(value)
      return
    }
    onCommit(v)
  }
  return (
    <Input
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur()
      }}
    />
  )
}

function useSave() {
  const { edit } = useStore()
  return (recipe: (s: AppState, newId: (prefix: string) => string) => AppState) => {
    edit(recipe)
    saved()
  }
}

/** ---- 分類：名前を直す・足す（右に物品の数） ---- */
export function CategoriesTab() {
  const { state } = useStore()
  const save = useSave()
  const cats = [...state.categories].sort((a, b) => a.sort - b.sort)
  return (
    <section className="flex flex-col gap-3">
      <SectionHead title="分類" note={`${cats.length}つ`} />
      <RowCard>
        {cats.map((c) => (
          <Item key={c.id} size="sm">
            <ItemMedia variant="icon">
              <HugeiconsIcon icon={categoryIcon(c.id)} strokeWidth={2} />
            </ItemMedia>
            <ItemContent className="min-w-0">
              <CommitInput
                value={c.name}
                aria-label="分類名"
                onCommit={(v) => save((s) => patchCategory(s, c.id, { name: v }))}
              />
            </ItemContent>
            <ItemActions className="type-caption">
              <span className="type-num">{state.products.filter((p) => p.cat === c.id).length}</span>品
            </ItemActions>
          </Item>
        ))}
      </RowCard>
      <Button variant="outline" className="self-start" onClick={() => save((s, newId) => addCategory(s, newId("c")))}>
        <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
        分類を追加
      </Button>
    </section>
  )
}

/** ---- 卸業者：使う・名前・連絡先 ---- */
export function WholesalersTab() {
  const { state } = useStore()
  const save = useSave()
  return (
    <section className="flex flex-col gap-3">
      <SectionHead title="卸業者" note={`${state.wholesalers.length}社`} />
      {state.wholesalers.map((w) => (
        <Card key={w.id} size="sm">
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="flex items-center justify-between gap-3">
                <span className="type-num type-caption">{w.id}</span>
                <Field orientation="horizontal" className="w-auto">
                  <Checkbox
                    id={`wh-active-${w.id}`}
                    checked={w.active}
                    onCheckedChange={(v) => save((s) => patchWholesaler(s, w.id, { active: v === true }))}
                  />
                  <FieldLabel htmlFor={`wh-active-${w.id}`}>使う</FieldLabel>
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor={`wh-name-${w.id}`}>名前</FieldLabel>
                <CommitInput
                  id={`wh-name-${w.id}`}
                  value={w.name}
                  onCommit={(v) => save((s) => patchWholesaler(s, w.id, { name: v }))}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`wh-contact-${w.id}`}>発注先の連絡先（メール・FAXなど）</FieldLabel>
                <CommitInput
                  id={`wh-contact-${w.id}`}
                  value={w.contact}
                  placeholder="未登録"
                  allowEmpty
                  onCommit={(v) => save((s) => patchWholesaler(s, w.id, { contact: v }))}
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" className="self-start" onClick={() => save((s) => addWholesaler(s))}>
        <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
        卸業者を追加
      </Button>
    </section>
  )
}

/** ---- 使う人：名前・権限・使える。今の使う人は「使える」を外せない ---- */
export function UsersTab() {
  const { state, me } = useStore()
  const save = useSave()
  const users = state.users.filter((u) => !u.system)
  return (
    <section className="flex flex-col gap-3">
      <AdminNote>
        {LOGIN_ENABLED
          ? "人を足すときは、Supabase でアカウントを作り、職員の表に登録します。自分の権限は変えられません。"
          : "本番では、管理者が追加した人だけがログインできます（自分で登録はできません）。"}
      </AdminNote>
      <SectionHead title="使う人" note={`${users.filter((u) => u.active).length}／${users.length}人`} />
      {users.map((u) => (
        <Card key={u.id} size="sm">
          <CardContent>
            <FieldGroup className="gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor={`user-name-${u.id}`}>名前</FieldLabel>
                  <CommitInput
                    id={`user-name-${u.id}`}
                    value={u.name}
                    onCommit={(v) => save((s) => patchUser(s, u.id, { name: v }))}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`user-role-${u.id}`}>権限</FieldLabel>
                  <Select
                    value={u.role}
                    disabled={LOGIN_ENABLED && u.id === me.id}
                    onValueChange={(v) => save((s) => patchUser(s, u.id, { role: v as Role }))}>
                    <SelectTrigger id={`user-role-${u.id}`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABEL[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field orientation="horizontal" data-disabled={u.id === me.id || undefined}>
                <Checkbox
                  id={`user-active-${u.id}`}
                  checked={u.active}
                  disabled={u.id === me.id}
                  onCheckedChange={(v) => save((s) => patchUser(s, u.id, { active: v === true }))}
                />
                <FieldLabel htmlFor={`user-active-${u.id}`}>使える</FieldLabel>
                {u.id === me.id ? <FieldDescription className="ml-auto">今の使う人</FieldDescription> : null}
              </Field>
              {/* 在庫担当・管理者はもともと発注できるので、現場看護師にだけ出す */}
              {u.role === "staff" ? (
                <Field orientation="horizontal">
                  <Checkbox
                    id={`user-order-${u.id}`}
                    checked={u.canOrder === true}
                    onCheckedChange={(v) => save((s) => patchUser(s, u.id, { canOrder: v === true }))}
                  />
                  <FieldLabel htmlFor={`user-order-${u.id}`}>代理で発注できる</FieldLabel>
                </Field>
              ) : null}
            </FieldGroup>
          </CardContent>
        </Card>
      ))}
      {LOGIN_ENABLED ? null : (
        <Button variant="outline" className="self-start" onClick={() => save((s, newId) => addUser(s, newId("U")))}>
          <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2} data-icon="inline-start" />
          使う人を追加
        </Button>
      )}
    </section>
  )
}

/** ---- 設定：シンプル表示、「期限が近い」とする日数（1〜365） ---- */
export function SettingsTab() {
  const { state } = useStore()
  const simple = useSimple()
  const save = useSave()
  return (
    <section className="flex flex-col gap-3">
      <SectionHead title="設定" />
      {/* シンプル表示（元のアプリと同じ。最初はオン）：在庫の数の管理を隠して「発注と入荷」だけにする */}
      <Card size="sm">
        <CardContent>
          <Field orientation="horizontal">
            <Checkbox
              id="set-simple"
              checked={simple}
              onCheckedChange={(v) => save((s) => patchSettings(s, { simple: v === true }))}
            />
            <FieldContent>
              <FieldLabel htmlFor="set-simple">シンプル表示（発注と入荷だけ）</FieldLabel>
              <FieldDescription>
                はずすと、在庫の数・定数・使った・棚卸し・QRが戻ります。データは消えません。
              </FieldDescription>
            </FieldContent>
          </Field>
        </CardContent>
      </Card>
      <Card size="sm">
        <CardContent>
          <Field>
            <FieldLabel htmlFor="set-expiry-days">「期限が近い」とする日数</FieldLabel>
            <CommitInput
              id="set-expiry-days"
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              className="type-num w-28"
              value={String(state.settings.expiryDays)}
              onCommit={(v) => {
                const n = Math.round(Number(v))
                if (!Number.isFinite(n) || n < 1 || n > 365) {
                  toast.error("1〜365 の数を入れてください")
                  return
                }
                save((s) => patchSettings(s, { expiryDays: n }))
              }}
            />
            <FieldDescription>ホームの「期限が○日以内」に使います</FieldDescription>
          </Field>
        </CardContent>
      </Card>
    </section>
  )
}
