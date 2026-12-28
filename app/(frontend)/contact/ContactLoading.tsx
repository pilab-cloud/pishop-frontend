export function ContactLoading() {
  return (
    <div className="w-full bg-dana-light-gray">
      <div className="w-full bg-dana-darker py-12">
        <div className="mx-auto max-w-[1280px] animate-pulse px-5">
          <div className="h-3 w-32 bg-dana-gray" />
          <div className="mt-3 h-9 w-72 bg-dana-gray" />
          <div className="mt-4 h-4 w-full max-w-xl bg-dana-gray" />
        </div>
      </div>

      <div className="mx-auto max-w-[1280px] px-5 py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="border border-border bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="animate-pulse space-y-5">
              <div className="h-7 w-48 bg-muted" />
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="h-12 bg-muted" />
                <div className="h-12 bg-muted" />
              </div>
              <div className="h-12 bg-muted" />
              <div className="h-40 bg-muted" />
            </div>
          </div>
          <div className="flex flex-col gap-6 lg:col-span-5">
            <div className="border border-border bg-white p-6 sm:p-7">
              <div className="animate-pulse space-y-4">
                <div className="h-6 w-40 bg-muted" />
                <div className="h-10 bg-muted" />
                <div className="h-10 bg-muted" />
                <div className="h-10 bg-muted" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
