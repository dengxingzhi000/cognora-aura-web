import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/analytics', label: '分析查询' },
  { href: '/analytics/datasets', label: '数据集' },
  { href: '/analytics/catalog', label: '指标与维度' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
