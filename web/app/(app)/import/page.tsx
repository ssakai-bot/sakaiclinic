import { AppPage } from "@/components/app/app-page"
import { RoleGate } from "@/components/app/role-gate"

import { ImportScreen } from "./_components/import-screen"

export default function ImportPage() {
  return (
    <AppPage title="見積の取り込み">
      <RoleGate who="admin" what="見積の取り込み">
        <ImportScreen />
      </RoleGate>
    </AppPage>
  )
}
