'use client'

import { Users } from 'lucide-react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useTenantStore } from '@/stores/tenant-store'

export default function TenantSwitcher() {
  const { currentTenant, tenantList, setTenant } = useTenantStore()

  if (tenantList.length <= 1) {
    return null
  }

  return (
    <Select
      value={currentTenant?.id}
      onValueChange={(tenantId) => {
        const tenant = tenantList.find((item) => item.id === tenantId)
        if (tenant) setTenant(tenant)
      }}
    >
      <SelectTrigger
        aria-label="切换租户"
        className="h-8 w-[180px] border-0 bg-transparent shadow-none hover:bg-[var(--color-bg-sunken)]"
      >
        <span className="flex min-w-0 items-center gap-2">
          <Users className="size-3.5 shrink-0 opacity-70" />
          <SelectValue placeholder="选择租户" />
        </span>
      </SelectTrigger>
      <SelectContent>
        {tenantList.map((tenant) => (
          <SelectItem key={tenant.id} value={tenant.id}>
            {tenant.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
