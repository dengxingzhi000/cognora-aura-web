import { Skeleton } from '@/components/ui/skeleton'

/** Route-transition skeleton for every app page. */
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="页面加载中">
      <div className="space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-9 w-80 max-w-full" />
      <div className="rounded-lg border border-[var(--color-border)] p-4">
        <Skeleton className="h-4 w-full" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}
