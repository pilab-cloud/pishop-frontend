'use client'

import { ReactNode, useState } from 'react'
import { cn } from '@/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

interface AnimatedPopoverProps {
  trigger: ReactNode
  children: ReactNode
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export const AnimatedPopover = ({
  trigger,
  children,
  align = 'end',
  side = 'bottom',
  sideOffset = 10,
  className = 'w-80 p-0 rounded-none border border-border shadow-none',
  open: controlledOpen,
  onOpenChange,
}: AnimatedPopoverProps) => {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = onOpenChange ?? setInternalOpen

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align={align}
        side={side}
        sideOffset={sideOffset}
        className={cn('bg-background text-foreground p-0', className)}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
