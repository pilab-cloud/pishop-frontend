import Link from 'next/link'
import { FC } from 'react'
import { FaChevronRight } from 'react-icons/fa'

interface Segment {
  name: string
  href: string
}

/**
 * BreadcrumbBar component is used to display the breadcrumb bar.
 */
type BreadcrumbBarProps = {
  segments: Segment[]
}

export const BreadcrumbBar: FC<BreadcrumbBarProps> = ({ segments }) => {
  return (
    // <!-- Breadcrumb -->
    <div className="bg-dana-light-gray py-3">
      <div className="mx-auto max-w-[1280px] px-4">
        <nav className="flex" aria-label="Breadcrumb">
          <ol className="flex min-w-0 flex-wrap items-center gap-x-1 gap-y-1 text-sm md:gap-x-2 rtl:space-x-reverse">
            <li className="inline-flex shrink-0 items-center">
              <Link
                href="/"
                className="inline-flex items-center font-medium text-foreground transition-colors duration-150 hover:underline"
              >
                Home
              </Link>
            </li>
            {segments.map((segment, index) => {
              const isLast = index === segments.length - 1
              return (
                <li key={index} className={isLast ? 'min-w-0 max-w-full' : 'shrink-0'}>
                  <div className="flex min-w-0 items-center">
                    <FaChevronRight
                      className="mx-1 h-2 w-2 shrink-0 text-muted-foreground rtl:rotate-180"
                      aria-hidden="true"
                    />
                    {isLast ? (
                      <span
                        className="line-clamp-1 min-w-0 break-words font-bold text-foreground"
                        aria-current="page"
                      >
                        {segment.name}
                      </span>
                    ) : (
                      <Link
                        href={segment.href}
                        className="font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground hover:underline"
                      >
                        {segment.name}
                      </Link>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </nav>
      </div>
    </div>
  )
}
