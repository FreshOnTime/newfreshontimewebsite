import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 min-w-0 max-w-full whitespace-normal break-words text-center rounded-xl text-sm font-semibold leading-snug ring-offset-background transition-[transform,background-color,border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 duration-200 ease-out",
  {
    variants: {
      variant: {
        default: "bg-brand-action text-brand-action-ink hover:bg-brand-action-hover",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm",
        outline:
          "border border-brand-green/20 bg-white text-brand-green-deep hover:border-brand-green/40 hover:bg-brand-cream",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-secondary hover:text-brand-green",
        link: "text-primary underline-offset-4 hover:underline",
        "elite": "bg-brand-action text-brand-action-ink hover:bg-brand-action-hover",
        "luxury": "bg-brand-ink text-brand-cream hover:bg-brand-ink/90",
      },
      size: {
        default: "min-h-12 h-auto px-6 py-2 text-base",
        sm: "min-h-11 h-auto rounded-md px-4 py-2 text-sm",
        lg: "min-h-12 h-auto rounded-xl px-7 py-2 text-sm font-semibold",
        icon: "h-12 w-12 shrink-0 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
  VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
