import { demoCurrentUserId, demoState } from "@/lib/demo/state"

import { MoreScreen } from "./_components/more-screen"

export default function MorePage() {
  const me = demoState.users.find((u) => u.id === demoCurrentUserId) ?? demoState.users[0]
  return <MoreScreen role={me.role} />
}
