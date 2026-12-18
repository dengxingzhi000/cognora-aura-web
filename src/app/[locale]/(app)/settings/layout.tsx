import { SettingsNav } from '@/components/ui/settings-nav'

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
      <aside className="shrink-0 lg:sticky lg:top-0 lg:w-48 lg:self-start">
        <p className="mb-2 px-2.5 text-xs font-medium text-[var(--color-text-tertiary)]">设置</p>
        <SettingsNav />
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
