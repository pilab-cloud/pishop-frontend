import * as React from 'react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { Textarea } from './textarea'

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const FloatingInput = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return <Input ref={ref} className={cn('peer', className)} {...props} />
  },
)

FloatingInput.displayName = 'FloatingInput'

const FloatingLabel = React.forwardRef<
  React.ElementRef<typeof Label>,
  React.ComponentPropsWithoutRef<typeof Label>
>(({ className, ...props }, ref) => {
  return (
    <Label
      ref={ref}
      className={cn(
        'pointer-events-none absolute start-3 top-1/2 z-10 origin-left -translate-y-1/2 cursor-text bg-background px-1 text-base text-muted-foreground transition-[transform,top] duration-150',
        'peer-focus:top-0 peer-focus:-translate-y-1/2 peer-focus:scale-75 peer-focus:text-foreground',
        'peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:-translate-y-1/2 peer-[:not(:placeholder-shown)]:scale-75',
        'peer-aria-[invalid=true]:text-destructive',
        className,
      )}
      {...props}
    />
  )
})

FloatingLabel.displayName = 'FloatingLabel'

type FloatingLabelInputProps = InputProps & {
  label?: string
  icon?: React.ReactNode
  onIconClick?: () => void
}

const FloatingLabelInput = React.forwardRef<
  React.ElementRef<typeof FloatingInput>,
  React.PropsWithoutRef<FloatingLabelInputProps>
>(({ id, label, icon, onIconClick, className, ...props }, ref) => {
  return (
    <div className={cn('relative w-full', className)}>
      <FloatingInput ref={ref} id={id} {...props} placeholder=" " />
      <FloatingLabel htmlFor={id}>{label}</FloatingLabel>
      {icon && (
        <button
          type="button"
          onClick={onIconClick}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
        >
          {icon}
        </button>
      )}
    </div>
  )
})

FloatingLabelInput.displayName = 'FloatingLabelInput'

type FloatingLabelTextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: string
  icon?: React.ReactNode
  onIconClick?: () => void
}

const FloatingTextarea = React.forwardRef<
  React.ElementRef<typeof Textarea>,
  React.PropsWithoutRef<FloatingLabelTextareaProps>
>(({ id, label, icon, onIconClick, className, ...props }, ref) => {
  return (
    <div className={cn('relative w-full', className)}>
      <Textarea ref={ref} id={id} className="peer" placeholder=" " {...props} />
      <FloatingLabel htmlFor={id}>{label}</FloatingLabel>
      {icon && (
        <button
          type="button"
          onClick={onIconClick}
          className="absolute right-3 top-3 z-20 p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors"
        >
          {icon}
        </button>
      )}
    </div>
  )
})

FloatingTextarea.displayName = 'FloatingTextarea'

export { FloatingInput, FloatingLabel, FloatingLabelInput, FloatingTextarea }
