'use client'

import { useSyncExternalStore } from 'react'
import { WifiOff } from 'lucide-react'

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange)
  window.addEventListener('offline', onChange)
  return () => {
    window.removeEventListener('online', onChange)
    window.removeEventListener('offline', onChange)
  }
}

const getSnapshot = () => navigator.onLine
// SSR 阶段没有 navigator，先按在线渲染，水合后切换到真实状态。
const getServerSnapshot = () => true

export default function OfflineBanner() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  if (isOnline) return null

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-[9999] flex h-9 items-center justify-center gap-2 border-b border-[var(--color-warning)]/30 bg-[var(--color-warning-soft)] px-4 text-xs font-medium text-[var(--color-warning-text)] backdrop-blur"
    >
      <WifiOff className="size-3.5" />
      网络连接已断开，请检查您的网络设置
    </div>
  )
}
