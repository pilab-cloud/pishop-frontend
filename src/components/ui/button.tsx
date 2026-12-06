import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none font-heading text-sm font-bold uppercase tracking-wide transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Primary action: checkout, submit, add to cart
        default: 'bg-cta text-cta-foreground hover:bg-cta-hover',
        // Accent action, mostly on dark surfaces
        gold: 'bg-primary text-primary-foreground hover:bg-brand-600',
        outline:
          'border border-cta bg-transparent text-foreground hover:bg-cta hover:text-cta-foreground',
        'outline-dark':
          'border border-white bg-transparent text-white hover:bg-white hover:text-dana-dark focus-visible:ring-offset-dana-dark',
        destructive: 'bg-destructive text-white hover:bg-destructive/90',
        secondary: 'bg-muted text-foreground hover:bg-border',
        ghost: 'hover:bg-muted',
        link: 'normal-case font-sans font-normal text-foreground underline underline-offset-4 hover:text-primary',
      },
      size: {
        default: 'h-10 px-6',
        clear: 'h-10 px-4',
        sm: 'h-8 px-4 text-xs',
        lg: 'h-12 px-8',
        pill: 'h-12 px-10 rounded-full',
        icon: 'size-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
