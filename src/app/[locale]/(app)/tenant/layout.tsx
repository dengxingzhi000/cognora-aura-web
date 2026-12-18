import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/tenant', label: '租户' },
  { href: '/tenant/package', label: '套餐' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
