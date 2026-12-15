import { ModuleTabs } from '@/components/ui/module-tabs'

const TABS = [
  { href: '/system/user', label: '用户' },
  { href: '/system/role', label: '角色' },
  { href: '/system/permission', label: '权限' },
  { href: '/system/dept', label: '部门' },
  { href: '/system/dictionary', label: '字典' },
  { href: '/system/status', label: '状态字典' },
  { href: '/system/decision', label: '决策矩阵' },
]

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <div className="mt-6">{children}</div>
    </div>
  )
}
