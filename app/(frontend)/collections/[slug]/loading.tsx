import React from 'react'

export default function CollectionLoading() {
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-8 md:py-10" aria-busy="true">
      <div className="mb-8 space-y-2">
        <div className="h-9 w-56 animate-pulse rounded-sm bg-muted" />
        <div className="h-4 w-96 max-w-full animate-pulse rounded-sm bg-muted" />
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <aside className="hidden space-y-6 md:col-span-3 md:block">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <div className="h-5 w-32 animate-pulse rounded-sm bg-muted" />
              <div className="space-y-2">
                <div className="h-4 w-full animate-pulse rounded-sm bg-muted" />
                <div className="h-4 w-4/5 animate-pulse rounded-sm bg-muted" />
                <div className="h-4 w-3/4 animate-pulse rounded-sm bg-muted" />
              </div>
            </div>
          ))}
        </aside>

        <div className="md:col-span-9">
          <div className="mb-6 h-12 w-full animate-pulse rounded-sm bg-muted" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="space-y-3 border border-border bg-white p-6">
                <div className="h-5 w-3/4 animate-pulse rounded-sm bg-muted" />
                <div className="h-4 w-1/2 animate-pulse rounded-sm bg-muted" />
                <div className="h-56 w-full animate-pulse rounded-sm bg-muted" />
                <div className="h-4 w-full animate-pulse rounded-sm bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
