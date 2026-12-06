import { AppPage } from "@/components/app/app-page"
import { RoleGate } from "@/components/app/role-gate"

import { QrScreen } from "./_components/qr-screen"

export default function QrPage() {
  return (
    <AppPage title="QRラベルの印刷">
      <RoleGate who="stock" what="QRラベルの印刷" hideInSimple>
        <QrScreen />
      </RoleGate>
    </AppPage>
  )
}
