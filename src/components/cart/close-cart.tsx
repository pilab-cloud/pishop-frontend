import clsx from 'clsx'
import { X } from 'lucide-react'

export default function CloseCart({ className }: { className?: string }) {
  return (
    <div className="relative flex h-11 w-11 items-center justify-center rounded-none border border-border text-black transition-colors dark:border-dana-gray dark:text-white">
      <X className={clsx('h-6 transition-all ease-in-out hover:scale-110', className)} />
    </div>
  )
}
