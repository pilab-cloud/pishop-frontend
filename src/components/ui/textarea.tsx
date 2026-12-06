import * as React from 'react'

import { cn } from '@/lib/utils'
import { inputVariants } from './input'

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<'textarea'> & {
    variant?: 'default' | 'dark'
  }
>(({ className, variant = 'default', ...props }, ref) => {
  return (
    <textarea
      className={cn(inputVariants({ variant }), 'h-auto min-h-24 py-3', className)}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = 'Textarea'

export { Textarea }
