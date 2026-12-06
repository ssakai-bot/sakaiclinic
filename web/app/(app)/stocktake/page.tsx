import { AppPage } from "@/components/app/app-page"
import { RoleGate } from "@/components/app/role-gate"

import { StocktakeScreen } from "./_components/stocktake-screen"

export default function StocktakePage() {
  return (
    <AppPage title="棚卸し">
      <RoleGate who="stock" what="棚卸しの登録" hideInSimple>
        <StocktakeScreen />
      </RoleGate>
    </AppPage>
  )
}
