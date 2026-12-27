'use client'

import Link from 'next/link'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { buttonVariants } from '@/components/ui/button'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from '@/components/ui/pagination'
import {
  buildCatalogUrl,
  getPaginationRange,
  type CatalogQueryState,
} from '@/lib/catalog-filters'
import { cn } from '@/lib/utils'

type CatalogPaginationProps = {
  basePath: string
  state: CatalogQueryState
  totalPages: number
  className?: string
}

export function CatalogPagination({
  basePath,
  state,
  totalPages,
  className,
}: CatalogPaginationProps) {
  const { t } = useTranslation('catalog')

  if (totalPages <= 1) return null

  const currentPage = Math.min(Math.max(1, state.page), totalPages)
  const tokens = getPaginationRange(currentPage, totalPages)
  const hasPrev = currentPage > 1
  const hasNext = currentPage < totalPages

  return (
    <Pagination
      aria-label={t('pagination.page', { page: currentPage, total: totalPages })}
      className={cn('mt-10 mb-4', className)}
    >
      <PaginationContent className="flex-wrap justify-center gap-1">
        <PaginationItem>
          {hasPrev ? (
            <Link
              href={buildCatalogUrl(basePath, state, { page: currentPage - 1 })}
              rel="prev"
              aria-label={t('pagination.previous')}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'default' }),
                'gap-1 px-2.5 sm:pl-2.5',
              )}
            >
              <ChevronLeftIcon className="size-4" />
              <span className="hidden sm:inline">{t('pagination.previous')}</span>
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'default' }),
                'pointer-events-none gap-1 px-2.5 opacity-40 sm:pl-2.5',
              )}
            >
              <ChevronLeftIcon className="size-4" />
              <span className="hidden sm:inline">{t('pagination.previous')}</span>
            </span>
          )}
        </PaginationItem>

        {tokens.map((token, idx) =>
          token === 'ellipsis' ? (
            <PaginationItem key={`ellipsis-${idx}`}>
              <PaginationEllipsis aria-label={t('pagination.morePages')} />
            </PaginationItem>
          ) : (
            <PaginationItem key={token}>
              <Link
                href={buildCatalogUrl(basePath, state, { page: token })}
                aria-current={token === currentPage ? 'page' : undefined}
                aria-label={t('pagination.goToPage', { page: token })}
                className={cn(
                  buttonVariants({
                    variant: token === currentPage ? 'outline' : 'ghost',
                    size: 'icon',
                  }),
                  token === currentPage && 'border-foreground font-bold',
                )}
              >
                {token}
              </Link>
            </PaginationItem>
          ),
        )}

        <PaginationItem>
          {hasNext ? (
            <Link
              href={buildCatalogUrl(basePath, state, { page: currentPage + 1 })}
              rel="next"
              aria-label={t('pagination.next')}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'default' }),
                'gap-1 px-2.5 sm:pr-2.5',
              )}
            >
              <span className="hidden sm:inline">{t('pagination.next')}</span>
              <ChevronRightIcon className="size-4" />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'default' }),
                'pointer-events-none gap-1 px-2.5 opacity-40 sm:pr-2.5',
              )}
            >
              <span className="hidden sm:inline">{t('pagination.next')}</span>
              <ChevronRightIcon className="size-4" />
            </span>
          )}
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
