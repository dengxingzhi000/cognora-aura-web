'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useLocale } from 'next-intl'
import { Drawer, Layout, Menu } from 'antd'
import { useUIStore } from '@/stores/ui-store'
import { usePermission } from '@/hooks/use-permission'
import {
  appMenuItems,
  filterMenuItems,
  getParentGroupKey,
  matchMenuKey,
  stripLocale,
  toAntdMenuItems,
} from './menu-config'

const { Sider } = Layout

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div
      suppressHydrationWarning
      style={{
        height: 'var(--header-height)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'flex-start',
        gap: 12,
        padding: collapsed ? 0 : '0 var(--spacing-md)',
        borderBottom: '1px solid var(--color-border)',
        flexShrink: 0,
        background: 'var(--color-bg-sider)',
      }}
    >
      <div
        suppressHydrationWarning
        style={{
          width: 30,
          height: 30,
          borderRadius: 'var(--rounding-sm)',
          background: 'var(--auth-brand-bg)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--brand-tile-ink)',
          fontFamily: 'var(--font-family-serif)',
          fontWeight: 500,
          fontSize: 17,
          lineHeight: 1,
          flexShrink: 0,
        }}
      >
        S
      </div>
      {!collapsed && (
        <div
          suppressHydrationWarning
          style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}
        >
          <span
            suppressHydrationWarning
            style={{
              color: 'var(--color-text)',
              fontFamily: 'var(--font-family-serif)',
              fontWeight: 500,
              fontSize: 17,
              letterSpacing: '-0.011em',
            }}
          >
            SCM Platform
          </span>
          <span
            suppressHydrationWarning
            style={{
              color: 'var(--color-text-tertiary)',
              fontSize: 11,
              letterSpacing: '0.04em',
            }}
          >
            供应链管理中台
          </span>
        </div>
      )}
    </div>
  )
}

export default function AppSidebar() {
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const { hasPermission, permissions } = usePermission()
  const { sidebarCollapsed, mobileSidebarOpen, setMobileSidebarOpen } =
    useUIStore()

  const getOpenKeys = () => {
    const groupKey = getParentGroupKey(pathname)
    return groupKey ? [groupKey] : []
  }

  const [openKeys, setOpenKeys] = useState<string[]>(getOpenKeys)
  const [lastNavigation, setLastNavigation] = useState({
    pathname,
    sidebarCollapsed,
  })

  // 路由或展开状态变化时，把菜单展开项重置到当前路由所属分组。
  // 在渲染期做条件同步，避免 effect 里同步 setState 多触发一次渲染。
  if (
    lastNavigation.pathname !== pathname ||
    lastNavigation.sidebarCollapsed !== sidebarCollapsed
  ) {
    setLastNavigation({ pathname, sidebarCollapsed })
    if (!sidebarCollapsed) setOpenKeys(getOpenKeys())
  }

  // 移动端抽屉在路由变化后收起，面包屑/通知跳转也不会把它留在屏幕上。
  useEffect(() => {
    setMobileSidebarOpen(false)
  }, [pathname, setMobileSidebarOpen])

  // 权限尚未加载（如首次刷新）时先展示完整菜单，避免侧边栏闪空；
  // 加载完成后按 menu:* 权限裁剪，空分组自动隐藏。
  const visibleItems =
    permissions.length > 0
      ? filterMenuItems(appMenuItems, hasPermission)
      : appMenuItems
  const items = toAntdMenuItems(visibleItems)

  const handleOpenChange = (keys: string[]) => {
    setOpenKeys(keys.slice(-1))
  }

  const handleNavigate = ({ key }: { key: string }) => {
    setMobileSidebarOpen(false)
    router.push(`/${locale}${key}`)
  }

  const renderMenu = (collapsed: boolean) => (
    <Menu
      className="sidebar-menu"
      mode="inline"
      inlineIndent={20}
      selectedKeys={[matchMenuKey(pathname) ?? stripLocale(pathname)]}
      openKeys={collapsed ? undefined : openKeys}
      onOpenChange={handleOpenChange}
      items={items}
      onClick={handleNavigate}
      style={{ borderInlineEnd: 'none', fontSize: 13, paddingTop: 6 }}
    />
  )

  return (
    <>
      <Sider
        className="hidden lg:block"
        trigger={null}
        collapsible
        collapsed={sidebarCollapsed}
        width={236}
        collapsedWidth={80}
        /* Dark Reader 等浏览器扩展会在水合前改写内联样式，这里容忍属性差异 */
        suppressHydrationWarning
        style={{
          height: '100vh',
          position: 'sticky',
          top: 0,
          overflow: 'hidden',
          borderRight: '1px solid var(--color-border)',
          background: 'var(--color-bg-sider)',
        }}
      >
        {/* AntD wraps Sider children in .ant-layout-sider-children (a block element),
            so the flex column has to live one level below it. */}
        <div className="sidebar-shell">
          <Brand collapsed={sidebarCollapsed} />
          <div
            className="sidebar-scroll"
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}
          >
            {renderMenu(sidebarCollapsed)}
          </div>
        </div>
      </Sider>

      <Drawer
        open={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        placement="left"
        width={236}
        closable={false}
        styles={{
          body: {
            padding: 0,
            background: 'var(--color-bg-sider)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          },
        }}
      >
        <Brand collapsed={false} />
        <div
          className="sidebar-scroll"
          style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}
        >
          {renderMenu(false)}
        </div>
      </Drawer>
    </>
  )
}