import * as React from 'react'

import { cn } from '@/lib/utils'
import { cva } from 'class-variance-authority'

export const inputVariants = cva(
  'h-12 w-full rounded-none border px-3 text-base outline-none transition-colors duration-150 focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/30',
  {
    variants: {
      variant: {
        default:
          'border-input bg-background text-foreground placeholder:text-muted-foreground hover:border-foreground focus-visible:border-primary focus-visible:ring-primary/30 disabled:bg-muted',
        dark: 'border-transparent bg-dana-gray text-dana-on-dark placeholder:text-dana-on-dark-muted focus-visible:border-primary focus-visible:ring-primary/30',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

const Input = React.forwardRef<
  HTMLInputElement,
  React.ComponentProps<'input'> & {
    variant?: 'default' | 'dark'
  }
>(({ className, type, variant = 'default', ...props }, ref) => {
  return (
    <input type={type} className={cn(inputVariants({ variant }), className)} ref={ref} {...props} />
  )
})
Input.displayName = 'Input'

export { Input }
