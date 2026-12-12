"use client"

import * as React from "react"
import * as AvatarPrimitive from "@radix-ui/react-avatar"

import { cn } from "@/utils/id"
import { cva, type VariantProps } from "class-variance-authority"

const avatarVariants = cva(
  "relative flex shrink-0 overflow-hidden rounded-full transition-all duration-200",
  {
    variants: {
      size: {
        // Fixed sizes - consistent across all screen sizes
        xs: "size-6",
        sm: "size-8",
        md: "size-10",
        lg: "size-12",
        xl: "size-16",
        "2xl": "size-20",

        // Responsive sizes - adapt to screen size
        "responsive-sm": "size-8 sm:size-10",
        "responsive-md": "size-10 sm:size-12",
        "responsive-lg": "size-12 sm:size-14 md:size-16",
        "responsive-xl": "size-16 sm:size-20 md:size-24",
      },
      interactive: {
        true: "cursor-pointer hover:scale-105 hover:ring-2 hover:ring-primary/50 hover:ring-offset-2 hover:ring-offset-background active:scale-100",
        false: "",
      }
    },
    defaultVariants: {
      size: "md",
      interactive: false,
    }
  }
)

const avatarFallbackVariants = cva(
  "bg-muted flex size-full items-center justify-center rounded-full",
  {
    variants: {
      size: {
        // Fixed sizes
        xs: "text-[10px]",
        sm: "text-xs",
        md: "text-sm",
        lg: "text-base",
        xl: "text-lg",
        "2xl": "text-xl",

        // Responsive sizes
        "responsive-sm": "text-xs sm:text-sm",
        "responsive-md": "text-sm sm:text-base",
        "responsive-lg": "text-base sm:text-lg",
        "responsive-xl": "text-lg sm:text-xl",
      }
    },
    defaultVariants: {
      size: "md"
    }
  }
)

function Avatar({
  className,
  size,
  interactive,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Root> &
  VariantProps<typeof avatarVariants>) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(avatarVariants({ size, interactive, className }))}
      {...props}
    />
  )
}

function AvatarImage({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn("aspect-square size-full", className)}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  size,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Fallback> &
  VariantProps<typeof avatarFallbackVariants>) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(avatarFallbackVariants({ size, className }))}
      {...props}
    />
  )
}

export { Avatar, AvatarImage, AvatarFallback, avatarVariants }
