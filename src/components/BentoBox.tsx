import React from 'react'
import { cn } from '@/lib/utils'

const BentoBox = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      className={cn('grid grid-cols-1 md:grid-cols-3 auto-rows-[200px] gap-4 my-8', className)}
      {...props}
    >
      {children}
    </div>
  )
}

const BentoBoxItem = ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => {
  return (
    <div
      className={cn(
        'bg-muted dark:bg-dana-dark rounded-none p-6 shadow-popover flex justify-center items-center',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { BentoBox, BentoBoxItem }
