export function LoginLoading() {
  return (
    <div className="flex flex-col items-center justify-center h-screen">
      <div className="animate-pulse">
        <div className="h-8 bg-muted rounded-sm w-64 mb-4" />
        <div className="h-32 bg-muted rounded-sm w-80" />
      </div>
    </div>
  )
}
