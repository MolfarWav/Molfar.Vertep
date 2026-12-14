// Card-grid popups (redesign A7): a dialog whose body is a grid of cards, each card a section with its
// current value, and a card opens its editor as a nested popup with a back button. Under 768 px both open
// as bottom sheets. Back and Esc close the top popup only (the nested one is a child dialog).
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { ArrowLeft, CaretRight } from "@phosphor-icons/react"
import type { ComponentProps, ReactNode } from "react"

/** "1 note", "3 notes". */
export const plural = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`

/** A dialog that opens as a bottom sheet on a phone. */
export const SHEET =
  "max-md:top-auto max-md:bottom-0 max-md:left-0 max-md:max-h-[92dvh] max-md:max-w-full max-md:translate-x-0 max-md:translate-y-0 max-md:rounded-b-none max-md:p-4"

export function CardGrid({ className, ...rest }: ComponentProps<"div">): ReactNode {
  return <div className={cn("grid gap-2 sm:grid-cols-2", className)} {...rest} />
}

/** One card: icon, title, and a value line that says what is there now. */
export function GridCard({ icon, title, value, onClick, className, ...rest }: {
  icon: ReactNode
  title: string
  value: ReactNode
  onClick: () => void
} & Omit<ComponentProps<"button">, "title" | "value" | "onClick">): ReactNode {
  return (
    <button
      type="button"
      className={cn(
        "bg-card hover:bg-muted/50 focus-visible:ring-ring/50 flex min-h-16 w-full min-w-0 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-start outline-none transition-colors focus-visible:ring-2",
        className,
      )}
      onClick={onClick}
      {...rest}
    >
      <span className="text-brand/80 shrink-0 [&_svg]:size-5">{icon}</span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-muted-foreground truncate text-xs">{value}</span>
      </span>
      <CaretRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
    </button>
  )
}

/** The editor a card opens: a child dialog with a back button. Render it inside the parent's content,
 *  so it nests (Esc and Back close this one only). `wide` is for long text (instructions). */
export function NestedDialog({ open, onClose, title, description, wide = false, children }: {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  wide?: boolean
  children: ReactNode
}): ReactNode {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className={cn("content-start sm:max-w-2xl", wide && "sm:max-w-4xl md:min-h-[70dvh]", SHEET)} showCloseButton={false}>
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon-sm" aria-label="Back" title="Back" onClick={onClose}>
            <ArrowLeft />
          </Button>
          <DialogTitle className="font-heading min-w-0 flex-1 truncate text-base font-normal">{title}</DialogTitle>
        </div>
        {description ? <DialogDescription>{description}</DialogDescription> : null}
        <div className="min-w-0">{children}</div>
      </DialogContent>
    </Dialog>
  )
}
