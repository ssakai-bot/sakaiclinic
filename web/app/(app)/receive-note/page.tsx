import { AppPage } from "@/components/app/app-page"
import { RoleGate } from "@/components/app/role-gate"

import { ReceiveNoteScreen } from "./_components/receive-note-screen"

export default function ReceiveNotePage() {
  return (
    <AppPage title="伝票で入荷を登録">
      <RoleGate who="stock" what="伝票で入荷の登録">
        <ReceiveNoteScreen />
      </RoleGate>
    </AppPage>
  )
}
