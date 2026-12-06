import clsx from 'clsx'
import Image from 'next/image'
import Label from '../label'

export function GridTileImage({
  isInteractive = true,
  active,
  label,
  src,
  ...props
}: {
  src?: string
  isInteractive?: boolean
  active?: boolean
  label?: {
    title: string
    amount: string | number
    currencyCode: string
    position?: 'bottom' | 'center'
  }
} & React.ComponentProps<typeof Image>) {
  return (
    <div
      className={clsx(
        'group flex h-full w-full items-center justify-center overflow-hidden rounded-none border bg-white hover:border-cta dark:bg-cta',
        {
          relative: label,
          'border-2 border-cta': active,
          'border-border dark:border-dana-gray': !active,
        },
      )}
    >
      {src ? (
        <Image
          className={clsx('relative h-full w-full object-contain', {
            'transition duration-300 ease-in-out group-hover:scale-105': isInteractive,
          })}
          src={src}
          {...props}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-muted dark:bg-dana-dark">
          <div className="text-center">
            <div className="text-2xl text-muted-foreground">📷</div>
          </div>
        </div>
      )}
      {label ? (
        <Label
          title={label.title}
          amount={label.amount}
          currencyCode={label.currencyCode}
          position={label.position}
        />
      ) : null}
    </div>
  )
}
