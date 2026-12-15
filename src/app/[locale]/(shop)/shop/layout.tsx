import { ReactNode } from 'react'

import '@/features/shop/shop-theme.css'
import ShopShell from '@/features/shop/components/shop-shell'

export default function ShopLayout({ children }: { children: ReactNode }) {
  return <ShopShell>{children}</ShopShell>
}
