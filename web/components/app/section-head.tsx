import { cn } from "cn"

/** 本文のまとまりの題（左）と件数など（右） */
export function SectionHead({ title, note, className }: { title: string; note?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3 px-1", className)}>
      <h2 className="type-section">{title}</h2>
      {note ? <p className="type-caption">{note}</p> : null}
    </div>
  )
}
