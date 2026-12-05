import { AppPage } from "@/components/app/app-page"
import { RoleGate } from "@/components/app/role-gate"

import { ExportScreen } from "./_components/export-screen"

export default function ExportPage() {
  return (
    <AppPage title="見積依頼データの出力">
      <RoleGate who="admin" what="見積依頼データの出力">
        <ExportScreen />
      </RoleGate>
    </AppPage>
  )
}
