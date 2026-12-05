import { AppPage } from "@/components/app/app-page"
import { RoleGate } from "@/components/app/role-gate"

import { AdminScreen } from "./_components/admin-screen"

export default function AdminPage() {
  return (
    <AppPage title="管理">
      <RoleGate who="admin" what="管理">
        <AdminScreen />
      </RoleGate>
    </AppPage>
  )
}
