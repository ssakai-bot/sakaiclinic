import { AppPage } from "@/components/app/app-page"
import { demoCurrentUser } from "@/lib/demo/state"

import { MoreScreen } from "./_components/more-screen"

export default function MorePage() {
  return (
    <AppPage title="その他">
      <MoreScreen role={demoCurrentUser().role} />
    </AppPage>
  )
}
