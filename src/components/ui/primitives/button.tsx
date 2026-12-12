import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/utils/id"

const buttonVariants = cva(
  // Base styles with improved transitions and hover feedback
  "cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all duration-200 ease-out disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:shadow-md hover:scale-[1.02]",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 hover:shadow-md hover:scale-[1.02] focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground hover:border-primary/30 hover:shadow-md dark:bg-input/30 dark:border-input dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80 hover:shadow-md",
        ghost:
          "hover:bg-accent hover:text-accent-foreground hover:scale-[1.05] dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        // AI variant — flat teal, used ONLY on AI surfaces (mic, chat toggle, suggestion cards)
        ai:
          "bg-[color:var(--ai)] text-[color:var(--ai-foreground)] shadow-sm hover:bg-[color:var(--ai-strong)] hover:shadow-md hover:scale-[1.02]",
      },
      size: {
        // Fixed sizes - consistent across all screen sizes
        sm: "h-8 px-3 py-1.5 text-xs gap-1.5 has-[>svg]:px-2.5",
        md: "h-9 px-4 py-2 text-sm gap-2 has-[>svg]:px-3",
        lg: "h-10 px-6 py-2.5 text-base gap-2 has-[>svg]:px-4",
        xl: "h-11 px-8 py-3 text-lg gap-2.5 has-[>svg]:px-5",

        // Responsive sizes - adapt to screen size
        "responsive-sm": "h-8 sm:h-9 px-3 py-1.5 text-xs sm:text-sm gap-1.5 has-[>svg]:px-2.5",
        "responsive-md": "h-9 sm:h-10 px-4 py-2 text-sm sm:text-base gap-2 has-[>svg]:px-3",
        "responsive-lg": "h-10 sm:h-11 md:h-12 px-6 py-2.5 text-base sm:text-lg gap-2 has-[>svg]:px-4",

        // Icon buttons - fixed
        icon: "size-9 hover:scale-110",
        "icon-sm": "size-8 hover:scale-110",
        "icon-lg": "size-10 hover:scale-110",
        "icon-xl": "size-11 hover:scale-110",

        // Icon buttons - responsive
        "icon-responsive": "size-9 sm:size-10 hover:scale-110",
        "icon-responsive-sm": "size-8 sm:size-9 hover:scale-110",
        "icon-responsive-lg": "size-10 sm:size-11 md:size-12 hover:scale-110",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
