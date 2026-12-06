export function AboutLoading() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="animate-pulse">
        <div className="h-16 bg-muted rounded-sm w-1/2 mx-auto mb-4" />
        <div className="h-8 bg-muted rounded-sm w-3/4 mx-auto mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-32 bg-muted rounded-sm" />
          <div className="h-32 bg-muted rounded-sm" />
        </div>
      </div>
    </div>
  )
}
